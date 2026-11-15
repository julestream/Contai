'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/Button'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLang } from '@/i18n/LanguageProvider'
import { useCurrency, Currency } from '@/currency/CurrencyProvider'
import { resizeImage } from '@/lib/resizeImage'
import { COUNTRIES, cityNames, hasCityList, OTHER_CITY } from '@/lib/locations'

const MEDIUMS = ['Oil', 'Acrylic', 'Watercolour', 'Drawing', 'Print', 'Linocut', 'Mixed Media', 'Sculpture', 'Photography', 'Other']
const TYPES = ['Painting', 'Sculpture', 'Print', 'Photography', 'Decorative Arts']
const MOODS = ['Joy', 'Harmony', 'Self-reflection', 'Inspiration', 'Intrigue']
const STYLES = ['Abstract', 'Figurative', 'Landscape', 'Portrait', 'Still Life', 'Minimalist', 'Expressionist', 'Geometric', 'Surrealist', 'Street Art']
// Must stay in step with the list in FilterPanel, or a buyer's filter will
// silently miss work tagged with something the panel does not offer.
const MATERIALS = ['Canvas', 'Paper', 'Cardboard', 'Wood', 'Panel', 'Metal', 'Glass', 'Ceramic', 'Fabric', 'Stone']
const COLOURS = [
  { name: 'Black', hex: '#0a0a0a' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Grey', hex: '#9ca3af' },
  { name: 'Beige', hex: '#e7dcc8' },
  { name: 'Brown', hex: '#8b5e34' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Orange', hex: '#ea580c' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Green', hex: '#16a34a' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Navy', hex: '#1e293b' },
  { name: 'Purple', hex: '#7c3aed' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Gold', hex: '#c8a24a' },
  { name: 'Silver', hex: '#c0c5cc' },
]

// Minimum reservation fee, per currency. Roughly equivalent values.
const MIN_FEE: Record<Currency, number> = { HUF: 500, EUR: 2, RON: 10 }
const CURRENCIES: { value: Currency; label: string }[] = [
  { value: 'HUF', label: 'Ft' },
  { value: 'RON', label: 'lei' },
  { value: 'EUR', label: '€' },
]

// Photos per artwork. Ten is plenty for a listing and keeps storage sane.
const MAX_IMAGES = 10

type PickupLocation = {
  id: string
  label: string
  country: string | null
  city: string | null
  pickup_area: string | null
  pickup_address: string | null
  pickup_method: string
  travels_for_handoff: boolean
  is_default: boolean
}

export default function UploadPage() {
  const router = useRouter()
  const { t } = useLang()
  const { toHuf } = useCurrency()
  const u = (k: string) => t(`upload.${k}`)
  const c = (k: string) => t(`common.${k}`)
  const pl = (k: string) => t(`pickupLocations.${k}`)
  const labels = (map: string, key: string) => {
    const m = t(`upload.${map}`) as any
    return (m && m[key]) || key
  }
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [hasId, setHasId] = useState<boolean | null>(null)
  const [images, setImages] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [title, setTitle] = useState('')
  const [artistName, setArtistName] = useState('')
  const [description, setDescription] = useState('')
  const [typeOfArt, setTypeOfArt] = useState('')
  const [medium, setMedium] = useState('')
  const [year, setYear] = useState('')
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [depth, setDepth] = useState('')
  const [framed, setFramed] = useState(false)
  const [signed, setSigned] = useState(false)
  const [originalOrPrint, setOriginalOrPrint] = useState<'original' | 'print'>('original')
  const [price, setPrice] = useState('')
  const [priceCurrency, setPriceCurrency] = useState<Currency>('HUF')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')
  // True when the city is not one of the listed ones for this country.
  const [cityOther, setCityOther] = useState(false)
  const [pickupArea, setPickupArea] = useState('')
  const [pickupAddress, setPickupAddress] = useState('')
  const [pickupMethod, setPickupMethod] = useState<'in_person' | 'local_delivery'>('in_person')
  const [travelsForHandoff, setTravelsForHandoff] = useState(false)
  // Saved locations are a shortcut for filling the fields below — the values
  // are still copied onto the artwork, so editing a saved location later
  // never rewrites a piece that is already listed.
  const [savedLocations, setSavedLocations] = useState<PickupLocation[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [colours, setColours] = useState<string[]>([])
  const [multicolour, setMulticolour] = useState(false)
  const [materials, setMaterials] = useState<string[]>([])
  const [mood, setMood] = useState<string[]>([])
  // Styles are not mutually exclusive — a work can be figurative and
  // expressionist at once.
  const [styles, setStyles] = useState<string[]>([])
  const [certificatePath, setCertificatePath] = useState('')
  const [certUploading, setCertUploading] = useState(false)

  const priceNum = price ? parseFloat(price) : 0
  const reservationFee = priceNum > 0
    ? Math.max(MIN_FEE[priceCurrency], Math.round(priceNum * 0.08))
    : 0

  function money(n: number) {
    const s = Math.round(n).toLocaleString()
    if (priceCurrency === 'EUR') return `€${s}`
    if (priceCurrency === 'RON') return `${s} lei`
    return `${s} Ft`
  }

  useEffect(() => {
    async function checkId() {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setHasId(false); return }
      const { data } = await supabase
        .from('verification_documents')
        .select('id')
        .eq('profile_id', session.user.id)
        .eq('document_type', 'id')
        .limit(1)
      setHasId(!!(data && data.length > 0))
    }
    checkId()
  }, [])

  useEffect(() => {
    async function loadLocations() {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const { data } = await supabase
        .from('pickup_locations')
        .select('*')
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: true })
      if (!data || data.length === 0) return
      setSavedLocations(data)
      // Prefill from the default straight away, so an artist with one saved
      // location never has to touch step 4 again.
      const preset = data.find(l => l.is_default) || null
      if (preset) applyLocation(preset)
    }
    loadLocations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function applyLocation(loc: PickupLocation) {
    setCountry(loc.country || '')
    setCity(loc.city || '')
    setCityOther(!!loc.city && !cityNames(loc.country || '').includes(loc.city))
    setPickupArea(loc.pickup_area || '')
    setPickupAddress(loc.pickup_address || '')
    setPickupMethod(loc.pickup_method === 'local_delivery' ? 'local_delivery' : 'in_person')
    setTravelsForHandoff(loc.travels_for_handoff)
    setSelectedLocationId(loc.id)
  }

  function toggleColour(name: string) {
    setColours(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])
  }

  function toggleStyle(name: string) {
    setStyles(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])
  }

  function toggleMaterial(name: string) {
    setMaterials(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])
  }

  function next() {
    setError('')
    if (step === 1 && images.length === 0) { setError(u('errPhoto')); return }
    if (step === 2) {
      if (!title.trim()) { setError(u('errTitle')); return }
      if (!medium) { setError(u('errMedium')); return }
      // Browse is built entirely on this field — a work without one appears
      // in no category at all, which is worse than being in the wrong one.
      if (!typeOfArt) { setError(u('errType')); return }
    }
    if (step === 3 && (!price.trim() || isNaN(parseFloat(price)))) { setError(u('errPrice')); return }
    if (step === 4) {
      if (!country) { setError(u('errCountry')); return }
      if (!city) { setError(u('errCity')); return }
      if (!pickupArea.trim() || !pickupAddress.trim()) { setError(u('errPickup')); return }
    }
    setStep(s => s + 1)
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setError('')
    setUploading(true)
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setError(u('errNotSignedIn')); setUploading(false); return }

    // Only take as many as we have room for.
    const room = MAX_IMAGES - images.length
    const picked = Array.from(files).slice(0, Math.max(0, room))
    if (picked.length === 0) { setUploading(false); return }

    const newImages: string[] = []
    for (const file of picked) {
      // Shrink in the browser first. A 6MB phone photo becomes ~400KB,
      // which is indistinguishable on screen but far cheaper to serve.
      const resized = await resizeImage(file, 1600, 0.82)
      const safeName = resized.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `artworks/${session.user.id}/${Date.now()}-${safeName}`
      const { error: upErr } = await supabase.storage
        .from('artwork-images')
        .upload(path, resized, {
          upsert: true,
          contentType: resized.type,
          // Filenames are unique, so these can be cached forever.
          cacheControl: '31536000',
        })
      if (upErr) {
        setError(u('errPhotoUpload') + ' ' + upErr.message)
        setUploading(false)
        return
      }
      const { data } = supabase.storage.from('artwork-images').getPublicUrl(path)
      newImages.push(data.publicUrl)
    }
    setImages(prev => [...prev, ...newImages])
    setUploading(false)
    // Let the same file be picked again if the artist re-selects it.
    e.target.value = ''
  }

  function removeImage(index: number) {
    setImages(prev => prev.filter((_, i) => i !== index))
  }

  async function handleCertUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setCertUploading(true)
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setError(u('errNotSignedIn')); setCertUploading(false); return }
    // Certificates need to stay readable, so a higher ceiling than artwork
    // photos. PDFs pass through untouched.
    const prepared = await resizeImage(file, 2000, 0.85)
    const safeName = prepared.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${session.user.id}/certificates/${Date.now()}-${safeName}`
    const { error: upErr } = await supabase.storage
      .from('verification-docs')
      .upload(path, prepared, { upsert: true, contentType: prepared.type })
    if (upErr) {
      setError(u('errCertUpload') + ' ' + upErr.message)
      setCertUploading(false)
      return
    }
    setCertificatePath(path)
    setCertUploading(false)
  }

  async function handleSubmit() {
    setError('')
    if (!hasId) { setError(u('errId')); return }
    setLoading(true)
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setError(u('errNotSignedIn')); setLoading(false); return }
    const colourValue = multicolour ? ['Multicolour', ...colours] : colours

    // The exact address is deliberately NOT stored on `artworks` —
    // that table is publicly readable, and row-level security can't hide a column.
    const { data: created, error: insertError } = await supabase.from('artworks').insert({
      artist_id: session.user.id,
      artist_name: artistName.trim() || null,
      title,
      description: description.trim() || null,
      medium,
      year: year ? parseInt(year) : null,
      width_cm: width ? parseFloat(width) : null,
      height_cm: height ? parseFloat(height) : null,
      depth_cm: depth ? parseFloat(depth) : null,
      framed,
      signed,
      original_or_print: originalOrPrint,
      // Authoritative: what the artist asked for, in their currency
      price_amount: priceNum,
      price_currency: priceCurrency,
      reservation_fee_amount: reservationFee,
      // Approximate, for browse filtering and sorting only
      price_huf: toHuf(priceNum, priceCurrency),
      reservation_fee_huf: toHuf(reservationFee, priceCurrency),
      images: images,
      country,
      city,
      pickup_area: pickupArea,
      pickup_method: pickupMethod,
      travels_for_handoff: travelsForHandoff,
      type_of_art: typeOfArt,
      colours: colourValue,
      materials,
      mood,
      style: styles,
      certificate_path: certificatePath || null,
      certificate_status: certificatePath ? 'pending' : 'none',
      status: 'under_review',
    }).select('id').single()

    if (insertError) { setError(insertError.message); setLoading(false); return }

    // Private address goes to its own table, readable only by this artist and admins
    if (created?.id && pickupAddress.trim()) {
      const { error: addrError } = await supabase.from('artwork_addresses').insert({
        artwork_id: created.id,
        pickup_address: pickupAddress.trim(),
      })
      if (addrError) { setError(addrError.message); setLoading(false); return }
    }

    router.push('/dashboard')
  }

  const steps = [u('stepPhotos'), u('stepDetails'), u('stepPricing'), u('stepLocation'), u('stepColours')]
  const inputStyle: React.CSSProperties = { padding: '12px', borderRadius: '8px', border: '1px solid #e8e8e8', fontSize: '16px', outline: 'none' }
  const chip = (active: boolean): React.CSSProperties => ({
    padding: '8px 16px', borderRadius: '999px',
    border: active ? '2px solid #0a0a0a' : '1px solid #e8e8e8',
    background: active ? '#0a0a0a' : 'white',
    color: active ? 'white' : '#0a0a0a',
    cursor: 'pointer', fontSize: '14px',
  })

  const atLimit = images.length >= MAX_IMAGES

  return (
    <div style={{ padding: '2rem', maxWidth: '430px', margin: '0 auto', paddingBottom: '6rem' }}>
      <h1 style={{ fontFamily: 'var(--font-fraunces), Georgia, serif', fontSize: '24px', marginBottom: '1rem' }}>{u('listArtwork')}</h1>
      {hasId === false && (
        <div style={{ padding: '14px 16px', backgroundColor: '#fdf0f0', border: '1px solid #f0d0d0', borderRadius: '10px', marginBottom: '1.5rem' }}>
          <p style={{ color: '#b94040', fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>{u('idRequired')}</p>
          <p style={{ color: '#7a4a4a', fontSize: '13px' }}>
            {u('idRequiredHelp')}{' '}
            <Link href="/dashboard/verification" style={{ color: '#b94040', textDecoration: 'underline', fontWeight: 600 }}>{u('uploadYourId')}</Link>
          </p>
        </div>
      )}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '2rem' }}>
        {steps.map((s, i) => (
          <div key={s} style={{ flex: 1, height: '4px', borderRadius: '2px', backgroundColor: i + 1 <= step ? '#0a0a0a' : '#e8e8e8' }} />
        ))}
      </div>
      <h2 style={{ fontFamily: 'var(--font-fraunces), Georgia, serif', fontSize: '20px', marginBottom: '1.5rem' }}>{steps[step - 1]}</h2>
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Said before they pick, not after — an artist uploading a whole
              portfolio finds out here rather than at the review step. */}
          <div style={{ padding: '13px 15px', background: '#f5f3ef', borderRadius: '10px' }}>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#0a0a0a', marginBottom: '5px' }}>
              {u('onePerListingTitle')}
            </p>
            <p style={{ fontSize: '13px', lineHeight: 1.6, color: '#5a5246', margin: 0 }}>
              {u('onePerListingBody')}
            </p>
          </div>

          <label style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px dashed #e8e8e8', borderRadius: '12px', padding: '2rem',
            cursor: atLimit ? 'default' : 'pointer', color: '#999',
            opacity: atLimit ? 0.5 : 1,
          }}>
            <input type="file" accept="image/*" multiple disabled={atLimit || uploading} onChange={handleImageUpload} style={{ display: 'none' }} />
            {uploading ? u('uploading') : u('addPhotos')}
          </label>
          <p style={{ fontSize: '12px', color: '#999', textAlign: 'center' }}>
            {images.length} / {MAX_IMAGES}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {images.map((url, i) => (
              <div key={i} style={{ position: 'relative' }}>
                <img src={url} style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                <button
                  onClick={() => removeImage(i)}
                  aria-label="remove"
                  style={{
                    position: 'absolute', top: '-6px', right: '-6px',
                    width: '22px', height: '22px', borderRadius: '999px',
                    border: 'none', background: '#0a0a0a', color: '#fff',
                    fontSize: '13px', lineHeight: '22px', padding: 0, cursor: 'pointer',
                  }}
                >×</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input placeholder={u('title')} value={title} onChange={e => setTitle(e.target.value)} style={inputStyle} />
          <div>
            <input placeholder={u('artistName')} value={artistName} onChange={e => setArtistName(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
            <p style={{ fontSize: '12px', color: '#999', marginTop: '6px' }}>{u('artistNameHelp')}</p>
          </div>
          <div>
            <textarea
              placeholder={u('descriptionPlaceholder')}
              value={description}
              onChange={e => setDescription(e.target.value.slice(0, 2000))}
              rows={4}
              style={{ ...inputStyle, width: '100%', resize: 'vertical', fontFamily: 'var(--font-instrument), sans-serif' }}
            />
            <p style={{ fontSize: '12px', color: '#999', marginTop: '6px', textAlign: 'right' }}>{description.length}/2000</p>
          </div>
          <select value={medium} onChange={e => setMedium(e.target.value)} style={inputStyle}>
            <option value="">{u('selectMedium')}</option>
            {MEDIUMS.map(m => <option key={m} value={m}>{labels('mediumLabels', m)}</option>)}
          </select>
          <div>
            <p style={{ fontWeight: 600, marginBottom: '4px', fontSize: '14px' }}>{u('artType')}</p>
            <p style={{ fontSize: '12px', color: '#999', marginBottom: '10px', lineHeight: 1.5 }}>{u('artTypeHelp')}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {TYPES.map(ty => (
                <button key={ty} onClick={() => setTypeOfArt(typeOfArt === ty ? '' : ty)} style={chip(typeOfArt === ty)}>{labels('typeLabels', ty)}</button>
              ))}
            </div>
            {/* Only the chosen category explains itself — five descriptions
                at once is a wall of text nobody reads. */}
            {typeOfArt && (
              <p style={{
                fontSize: '12.5px', color: '#5a5246', lineHeight: 1.55,
                marginTop: '10px', padding: '10px 12px',
                background: '#f5f3ef', borderRadius: '8px',
              }}>
                {labels('typeHelp', typeOfArt)}
              </p>
            )}
          </div>
          <input placeholder={u('year')} value={year} onChange={e => setYear(e.target.value)} style={inputStyle} />
          <div>
            <p style={{ fontSize: '13px', color: '#999', marginBottom: '6px' }}>{u('dimensions')}</p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input placeholder={u('wCm')} value={width} onChange={e => setWidth(e.target.value)} style={{ ...inputStyle, flex: 1, minWidth: 0 }} />
              <input placeholder={u('hCm')} value={height} onChange={e => setHeight(e.target.value)} style={{ ...inputStyle, flex: 1, minWidth: 0 }} />
              <input placeholder={u('dCm')} value={depth} onChange={e => setDepth(e.target.value)} style={{ ...inputStyle, flex: 1, minWidth: 0 }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {(['original', 'print'] as const).map(o => (
              <button key={o} onClick={() => setOriginalOrPrint(o)} style={{ ...chip(originalOrPrint === o), flex: 1 }}>{u(o)}</button>
            ))}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={framed} onChange={e => setFramed(e.target.checked)} />
            {u('framed')}
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={signed} onChange={e => setSigned(e.target.checked)} />
            {u('signedByArtist')}
          </label>
        </div>
      )}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '8px' }}>{c('currency')}</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {CURRENCIES.map(o => (
                <button key={o.value} onClick={() => setPriceCurrency(o.value)}
                  style={{ ...chip(priceCurrency === o.value), flex: 1 }}>
                  {o.label}
                </button>
              ))}
            </div>
            <p style={{ fontSize: '12px', color: '#999', marginTop: '6px' }}>{c('currencyHelp')}</p>
          </div>
          <div>
            <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '6px' }}>{c('priceLabel')}</label>
            <input placeholder={c('priceLabel')} value={price} onChange={e => setPrice(e.target.value)} style={{ ...inputStyle, width: '100%' }} inputMode="numeric" />
          </div>
          {priceNum > 0 && (
            <div style={{ padding: '16px', backgroundColor: '#f5f3ef', borderRadius: '8px', fontSize: '14px' }}>
              <p>{u('artworkPriceLine')}: {money(priceNum)}</p>
              <p>{u('reservationFeeLine')}: {money(reservationFee)}</p>
              <p style={{ color: '#999', marginTop: '8px' }}>{u('feeExplain')}</p>
            </div>
          )}
        </div>
      )}
      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* The whole point of saved locations: tap once instead of
              retyping five fields for every piece. */}
          {savedLocations.length > 0 && (
            <div style={{ padding: '13px 15px', background: '#f5f3ef', borderRadius: '10px' }}>
              <p style={{ fontSize: '13px', fontWeight: 600, marginBottom: '9px' }}>{pl('useSaved')}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {savedLocations.map(loc => (
                  <button
                    key={loc.id}
                    onClick={() => applyLocation(loc)}
                    style={{ ...chip(selectedLocationId === loc.id), fontSize: '13px', padding: '7px 14px' }}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>
              <Link href="/dashboard/pickup-locations" style={{ fontSize: '12px', color: '#5a5246', textDecoration: 'underline', display: 'inline-block', marginTop: '10px' }}>
                {pl('manageLink')}
              </Link>
            </div>
          )}
          {savedLocations.length === 0 && (
            <p style={{ fontSize: '12.5px', color: '#5a5246', lineHeight: 1.55, padding: '11px 13px', background: '#f5f3ef', borderRadius: '8px' }}>
              {pl('intro')}{' '}
              <Link href="/dashboard/pickup-locations" style={{ color: '#0a0a0a', textDecoration: 'underline' }}>
                {pl('addNew')}
              </Link>
            </p>
          )}
          <div>
            <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '6px' }}>{u('country')}</label>
            <select value={country} onChange={e => { setCountry(e.target.value); setCity(''); setCityOther(false); setSelectedLocationId(null) }} style={{ ...inputStyle, width: '100%' }}>
              <option value="">{u('selectCountry')}</option>
              {COUNTRIES.map(x => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>
          {country && (
            <div>
              <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '6px' }}>{u('city')}</label>
              {hasCityList(country) && (
                <select
                  value={cityOther ? OTHER_CITY : city}
                  onChange={e => {
                    const v = e.target.value
                    if (v === OTHER_CITY) { setCityOther(true); setCity('') }
                    else { setCityOther(false); setCity(v) }
                    setSelectedLocationId(null)
                  }}
                  style={{ ...inputStyle, width: '100%' }}
                >
                  <option value="">{u('selectCity')}</option>
                  {cityNames(country).map(x => <option key={x} value={x}>{x}</option>)}
                </select>
              )}
              {(cityOther || !hasCityList(country)) && (
                <input
                  value={city}
                  onChange={e => { setCity(e.target.value); setSelectedLocationId(null) }}
                  style={{ ...inputStyle, width: '100%', marginTop: hasCityList(country) ? '8px' : 0 }}
                  placeholder={u('city')}
                />
              )}
            </div>
          )}
          <div>
            <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '6px' }}>{u('pickupAreaLabel')}</label>
            <input placeholder={u('pickupAreaPlaceholder')} value={pickupArea} onChange={e => { setPickupArea(e.target.value); setSelectedLocationId(null) }} style={{ ...inputStyle, width: '100%' }} />
            <p style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>{u('pickupAreaHelp')}</p>
          </div>
          <div>
            <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '6px' }}>{u('pickupAddressLabel')}</label>
            <input placeholder={u('pickupAddressPlaceholder')} value={pickupAddress} onChange={e => { setPickupAddress(e.target.value); setSelectedLocationId(null) }} style={{ ...inputStyle, width: '100%' }} />
            <p style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>{u('pickupAddressHelp')}</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {(['in_person', 'local_delivery'] as const).map(m => (
              <button key={m} onClick={() => { setPickupMethod(m); setSelectedLocationId(null) }} style={{ ...chip(pickupMethod === m), flex: 1 }}>{m === 'in_person' ? u('inPerson') : u('localDelivery')}</button>
            ))}
          </div>

          {/* A real commitment to a stranger, so the wording is deliberately plain. */}
          <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', cursor: 'pointer', marginTop: '4px' }}>
            <input
              type="checkbox"
              checked={travelsForHandoff}
              onChange={e => { setTravelsForHandoff(e.target.checked); setSelectedLocationId(null) }}
              style={{ marginTop: '3px', width: '18px', height: '18px', flexShrink: 0, cursor: 'pointer' }}
            />
            <span style={{ fontSize: '14px', lineHeight: 1.5, color: '#0a0a0a' }}>{u('travelsLabel')}</span>
          </label>
          <p style={{ fontSize: '12px', color: '#999', lineHeight: 1.55, marginTop: '-6px', paddingLeft: '28px' }}>
            {u('travelsHelp')}
          </p>
        </div>
      )}
      {step === 5 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Material has been filterable on Browse all along, but nothing
              ever asked for it — so no artwork had any and the filter found
              nothing. */}
          <div>
            <p style={{ fontWeight: 600, marginBottom: '4px' }}>{u('materialLabel')} <span style={{ color: '#999', fontWeight: 400 }}>{u('optional')}</span></p>
            <p style={{ fontSize: '12px', color: '#999', marginBottom: '10px' }}>{u('materialHelp')}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {MATERIALS.map(m => (
                <button key={m} onClick={() => toggleMaterial(m)} style={chip(materials.includes(m))}>{labels('materialLabels', m)}</button>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontWeight: 600, marginBottom: '8px' }}>{u('colours')} <span style={{ color: '#999', fontWeight: 400 }}>{u('optional')}</span></p>
            <p style={{ fontSize: '12px', color: '#999', marginBottom: '10px' }}>{u('coloursHelp')}</p>
            <button onClick={() => setMulticolour(v => !v)} style={{ ...chip(multicolour), marginBottom: '12px' }}>{u('multicolour')}</button>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {COLOURS.map(col => {
                const active = colours.includes(col.name)
                return (
                  <button key={col.name} onClick={() => toggleColour(col.name)} title={labels('colourLabels', col.name)}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', background: 'none', border: 'none', cursor: 'pointer' }}>
                    <span style={{ width: '34px', height: '34px', borderRadius: '999px', backgroundColor: col.hex, border: active ? '3px solid #0a0a0a' : '1px solid #d8d4cc' }} />
                    <span style={{ fontSize: '10px', color: active ? '#0a0a0a' : '#999' }}>{labels('colourLabels', col.name)}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <p style={{ fontWeight: 600, marginBottom: '8px' }}>{u('moodLabel')}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {MOODS.map(m => (
                <button key={m} onClick={() => setMood(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m])} style={chip(mood.includes(m))}>{t(`mood.${m}`)}</button>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontWeight: 600, marginBottom: '8px' }}>{u('styleLabel')}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {STYLES.map(s => (
                <button key={s} onClick={() => toggleStyle(s)} style={chip(styles.includes(s))}>{labels('styleLabels', s)}</button>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontWeight: 600, marginBottom: '4px' }}>{u('certificate')} <span style={{ color: '#999', fontWeight: 400 }}>{u('optional')}</span></p>
            <p style={{ fontSize: '12px', color: '#999', marginBottom: '10px' }}>{u('certHelp')}</p>
            <label style={{ display: 'inline-block', cursor: 'pointer' }}>
              <input type="file" accept="image/jpeg,image/jpg,application/pdf" onChange={handleCertUpload} style={{ display: 'none' }} />
              <span style={{ padding: '8px 16px', borderRadius: '999px', border: '1px solid #0a0a0a', fontSize: '14px' }}>
                {certUploading ? u('uploading') : certificatePath ? u('certificateAdded') : u('addCertificate')}
              </span>
            </label>
          </div>
        </div>
      )}
      {error && <p style={{ color: '#b94040', fontSize: '14px', marginTop: '1rem' }}>{error}</p>}
      <div style={{ display: 'flex', gap: '12px', marginTop: '2rem' }}>
        {step > 1 && <Button variant="secondary" onClick={() => { setError(''); setStep(s => s - 1) }}>{u('back')}</Button>}
        {step < 5
          ? <Button full onClick={next}>{u('continue')}</Button>
          : <Button full onClick={handleSubmit} loading={loading} disabled={!hasId}>{u('submitForReview')}</Button>
        }
      </div>
    </div>
  )
}