import type Stripe from 'stripe'
import { notifyAdmin } from '@/lib/notify'

// Invoices the reservation fee through Számlázz.hu (Számla Agent) once Stripe
// says it is paid. Számlázz.hu emails the invoice to the buyer itself.
// Needs SZAMLAZZ_AGENT_KEY in Vercel. VAT is 27% unless INVOICE_VAT says otherwise.
//
// Never throws. If an invoice cannot be made, the admin is told to do it by hand.

const esc = (v: unknown) =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const round2 = (n: number) => Math.round(n * 100) / 100

function countryName(code?: string | null) {
  if (!code) return ''
  try { return new Intl.DisplayNames(['hu'], { type: 'region' }).of(code) || code } catch { return code }
}

export function buildInvoiceXml(
  session: Stripe.Checkout.Session, artworkTitle: string, key: string, vat = '27', now = new Date()
) {
  const customer = session.customer_details
  const address = customer?.address
  const currency = (session.currency || 'huf').toUpperCase()
  const gross = (session.amount_total || 0) / 100
  const rate = /^\d+$/.test(vat) ? Number(vat) / 100 : 0
  const net = round2(gross / (1 + rate))
  const day = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Budapest' })

  return `<?xml version="1.0" encoding="UTF-8"?>
<xmlszamla xmlns="http://www.szamlazz.hu/xmlszamla" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.szamlazz.hu/xmlszamla https://www.szamlazz.hu/szamla/docs/xsds/agent/xmlszamla.xsd">
<beallitasok><szamlaagentkulcs>${esc(key)}</szamlaagentkulcs><eszamla>true</eszamla><szamlaLetoltes>false</szamlaLetoltes><valaszVerzio>1</valaszVerzio></beallitasok>
<fejlec><keltDatum>${day}</keltDatum><teljesitesDatum>${day}</teljesitesDatum><fizetesiHataridoDatum>${day}</fizetesiHataridoDatum><fizmod>bankkártya</fizmod><penznem>${currency}</penznem><szamlaNyelve>hu</szamlaNyelve>${currency === 'HUF' ? '' : '<arfolyamBank>MNB</arfolyamBank><arfolyam>0</arfolyam>'}<rendelesSzam>${esc(session.id.slice(-24))}</rendelesSzam><fizetve>true</fizetve></fejlec>
<elado><emailReplyto>hello@contai.market</emailReplyto><emailTargy>Contai Market – számla a foglalási díjról</emailTargy></elado>
<vevo><nev>${esc(customer?.name)}</nev><orszag>${esc(countryName(address?.country))}</orszag><irsz>${esc(address?.postal_code)}</irsz><telepules>${esc(address?.city)}</telepules><cim>${esc([address?.line1, address?.line2].filter(Boolean).join(' '))}</cim><email>${esc(customer?.email)}</email><sendEmail>true</sendEmail></vevo>
<tetelek><tetel><megnevezes>${esc(`Foglalási díj – ${artworkTitle}`)}</megnevezes><mennyiseg>1</mennyiseg><mennyisegiEgyseg>db</mennyisegiEgyseg><nettoEgysegar>${net}</nettoEgysegar><afakulcs>${esc(vat)}</afakulcs><nettoErtek>${net}</nettoErtek><afaErtek>${round2(gross - net)}</afaErtek><bruttoErtek>${gross}</bruttoErtek></tetel></tetelek></xmlszamla>`
}

export async function invoiceReservationFee(session: Stripe.Checkout.Session, artworkTitle: string): Promise<string | null> {
  let reason = ''
  try {
    const key = process.env.SZAMLAZZ_AGENT_KEY
    const c = session.customer_details
    if (!key) reason = 'SZAMLAZZ_AGENT_KEY is not set in Vercel.'
    else if (session.payment_status !== 'paid') reason = `Stripe payment status is "${session.payment_status}".`
    else if (!c?.name || !c.address?.line1 || !c.address.city || !c.address.postal_code) reason = 'The billing name or address is incomplete.'
    else {
      const form = new FormData()
      form.append('action-xmlagentxmlfile',
        new Blob([buildInvoiceXml(session, artworkTitle, key, process.env.INVOICE_VAT || '27')], { type: 'application/xml' }), 'szamla.xml')
      const res = await fetch('https://www.szamlazz.hu/szamla/', {
        method: 'POST', body: form, cache: 'no-store', signal: AbortSignal.timeout(20000),
      })
      const number = res.headers.get('szlahu_szamlaszam')
      const code = res.headers.get('szlahu_error_code')
      if (res.ok && number && !code) return decodeURIComponent(number)
      reason = code ? `Számlázz.hu error ${code}.` : `Számlázz.hu gave no invoice number (HTTP ${res.status}).`
    }
  } catch (err: any) {
    reason = `Számlázz.hu could not be reached: ${err?.message || err}`
  }

  console.error(`[invoice] ${session.id}: ${reason}`)
  await notifyAdmin(`Invoice needed: ${artworkTitle}`, [
    'The reservation fee is paid, but the invoice was not confirmed.',
    esc(reason),
    `Payment: ${session.payment_intent}`,
    '',
    '<strong>Check in Számlázz.hu that it does not exist yet, then make it by hand.</strong>',
  ], '/admin/handovers')
  return null
}
