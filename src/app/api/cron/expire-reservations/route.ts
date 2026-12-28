import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAdminOverdue } from '@/lib/notify'
import { NextResponse } from 'next/server'

// Runs once a day (see vercel.json). Finds PAID reservations whose 48-hour
// window has passed without a completed handover, and tells the admin.
//
// It never cancels a paid reservation. The buyer's money has been taken, so
// putting the work back on sale, or refunding, is a decision for a person.
// Unpaid checkouts are closed separately, by Stripe's webhook.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const PAID_AND_OPEN = ['reservation_paid', 'scheduling_in_progress', 'ready_for_pickup']

export async function GET(request: Request) {
  // Vercel Cron sends a bearer token. Anyone else gets nothing.
  const secret = process.env.CRON_SECRET
  const auth = request.headers.get('authorization')
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  const now = new Date().toISOString()

  const { data: due, error: findErr } = await admin
    .from('reservations')
    .select('id, meeting_at, meeting_confirmed_at')
    .in('status', PAID_AND_OPEN)
    .lt('reservation_expires_at', now)
    .not('reservation_expires_at', 'is', null)

  if (findErr) {
    console.error('[cron/overdue] lookup failed:', findErr.message)
    return NextResponse.json({ error: findErr.message }, { status: 500 })
  }

  const alerted: string[] = []
  const failed: string[] = []

  for (const res of due || []) {
    // They have agreed a time and it is still ahead: all is well.
    if (
      res.meeting_confirmed_at &&
      res.meeting_at &&
      new Date(res.meeting_at).getTime() > Date.now()
    ) continue

    // If the alert could not be sent, leave the date alone so that tomorrow's
    // run tries again.
    if (!(await notifyAdminOverdue(res.id))) {
      failed.push(res.id)
      continue
    }

    // Clearing the date means one alert per reservation, not one every day.
    const { error: updErr } = await admin
      .from('reservations')
      .update({ reservation_expires_at: null })
      .eq('id', res.id)

    if (updErr) console.error(`[cron/overdue] ${res.id} update failed:`, updErr.message)
    alerted.push(res.id)
  }

  if (failed.length) console.error(`[cron/overdue] alert not sent for: ${failed.join(', ')}`)

  return NextResponse.json({ ok: failed.length === 0, alerted: alerted.length, failed: failed.length })
}
