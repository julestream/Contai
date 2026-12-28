import { createAdminClient } from '@/lib/supabase/admin'
import { notifyArtistOfReservation, notifyBuyerOfReservation } from '@/lib/notify'
import { invoiceReservationFee } from '@/lib/invoice'
import Stripe from 'stripe'
import { NextResponse } from 'next/server'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-04-22.dahlia',
})

export const maxDuration = 60

function generateHandoffCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const part1 = Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  const part2 = Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  return `${part1}·${part2}`
}

export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')!

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 })
  }

  const adminSupabase = createAdminClient()

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const { reservationId, artworkId } = session.metadata || {}

    // The Stripe account is shared with lala.cards. Anything without our
    // own metadata is not a Contai reservation.
    if (!reservationId || !artworkId) {
      return NextResponse.json({ received: true, ignored: 'not_contai' })
    }

    const handoffCode = generateHandoffCode()
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()

    // Only an unpaid reservation can become paid. If Stripe delivers the same
    // event twice, the second one changes nothing and sends no more emails.
    const { data: paid, error } = await adminSupabase
      .from('reservations')
      .update({
        status: 'reservation_paid',
        stripe_payment_intent_id: session.payment_intent as string,
        handoff_code: handoffCode,
        reservation_expires_at: expiresAt,
      })
      .eq('id', reservationId)
      .eq('status', 'reserved')
      .select('id')

    if (error) {
      // A non-200 answer makes Stripe try again later.
      console.error('[webhook/stripe] could not mark as paid:', error.message)
      return NextResponse.json({ error: 'update failed' }, { status: 500 })
    }

    await adminSupabase
      .from('artworks')
      .update({ status: 'reserved' })
      .eq('id', artworkId)
      .eq('status', 'live')

    if (paid && paid.length > 0) {
      // Failures are logged, never thrown — a broken email must not stop
      // Stripe's webhook from succeeding, or it will retry forever.
      await notifyArtistOfReservation(reservationId)

      // Thank the buyer. This also sends the admin copy.
      await notifyBuyerOfReservation(reservationId)

      // Invoice the reservation fee. Inside this block, so a repeated Stripe
      // event can never create a second invoice.
      const { data: artwork } = await adminSupabase
        .from('artworks')
        .select('title')
        .eq('id', artworkId)
        .single()
      await invoiceReservationFee(session, artwork?.title || '')
    }
  }

  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session
    const { reservationId } = session.metadata || {}

    if (!reservationId) {
      return NextResponse.json({ received: true, ignored: 'not_contai' })
    }

    // Someone opened the payment page and never paid. The artwork itself is
    // left alone: opening the page never takes it off Browse, and by now it
    // may be reserved by another buyer who did pay.
    await adminSupabase
      .from('reservations')
      .update({ status: 'reservation_expired' })
      .eq('id', reservationId)
      .eq('status', 'reserved')
  }

  return NextResponse.json({ received: true })
}