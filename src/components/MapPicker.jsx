import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Button, Icon, Sheet, inputCls } from './ui.jsx'

/*
  Pick a location on a map and get its address back.
  Map tiles: OpenStreetMap. Search: Photon (OSM). Address lookup: Nominatim (free, no key,
  light use only). To switch to Google later, replace `lookup`/`search` and the tile layer.
*/
const NOMINATIM = 'https://nominatim.openstreetmap.org'
const DEFAULT = [11.0168, 76.9558] // Coimbatore

async function lookup(lat, lng) {
  const r = await fetch(`${NOMINATIM}/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lng}`, { headers: { 'Accept-Language': 'en' } })
  if (!r.ok) throw new Error('lookup failed')
  const j = await r.json()
  const a = j.address || {}
  const area = a.suburb || a.neighbourhood || a.quarter || a.city_district || a.village || a.town || ''
  const parts = [[a.house_number, a.road].filter(Boolean).join(', '), area, a.city || a.town || a.county, a.postcode].filter(Boolean)
  return { address: [...new Set(parts)].join(', ') || j.display_name, area }
}
/* Pasted coordinates or a full Google Maps link → [lat, lng] */
export function parseCoords(text) {
  const t = decodeURIComponent(text)
  // the place pin (!3d…!4d) is more exact than the view centre (@lat,lng), so check it first
  const m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/)
    || t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.trim().match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/)
  return m ? [Number(m[1]), Number(m[2])] : null
}

/* Shop/place search. Photon (OpenStreetMap) handles shop names and small typos and
   ranks results near the map first; Nominatim is the fallback for plain addresses. */
const INDIA = '68,6,98,36' // lon/lat bounding box
async function search(q, near) {
  const label = (p) => [p.street && [p.housenumber, p.street].filter(Boolean).join(' '), p.district || p.locality, p.city || p.county, p.state].filter(Boolean)
  try {
    const bias = near ? `&lat=${near.lat}&lon=${near.lng}&location_bias_scale=0.3` : ''
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=en&bbox=${INDIA}${bias}`)
    const j = await r.json()
    const hits = (j.features || []).map((f) => ({
      id: `${f.properties.osm_type}${f.properties.osm_id}`,
      lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0],
      name: f.properties.name || label(f.properties)[0] || q,
      sub: [...new Set(label(f.properties))].filter((x) => x !== f.properties.name).join(', '),
      shop: ['bakery', 'confectionery', 'cafe', 'pastry', 'supermarket', 'convenience', 'restaurant', 'fast_food'].includes(f.properties.osm_value),
    }))
    if (hits.length) return hits.sort((a, b) => b.shop - a.shop)
  } catch { /* fall through */ }
  const r = await fetch(`${NOMINATIM}/search?format=jsonv2&limit=6&countrycodes=in&q=${encodeURIComponent(q)}`, { headers: { 'Accept-Language': 'en' } }).catch(() => null)
  const j = r?.ok ? await r.json() : []
  return j.map((h) => ({ id: h.place_id, lat: +h.lat, lng: +h.lon, name: h.name || h.display_name.split(',')[0], sub: h.display_name.split(',').slice(1, 4).join(','), shop: h.type === 'bakery' }))
}

export function MapPicker({ open, onClose, onPick, start }) {
  const box = useRef(null)
  const map = useRef(null)
  const [place, setPlace] = useState(null) // { lat, lng, address, area }
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [hits, setHits] = useState([])
  const timer = useRef()

  const resolve = (lat, lng) => {
    clearTimeout(timer.current)
    setBusy(true); setErr('')
    timer.current = setTimeout(async () => {
      try { setPlace({ lat, lng, ...(await lookup(lat, lng)) }) }
      catch { setPlace({ lat, lng, address: '', area: '' }); setErr('Couldn’t find the address — check your connection') }
      finally { setBusy(false) }
    }, 500)
  }

  // Create the map once the sheet has opened (needs a sized container)
  useEffect(() => {
    if (!open) return
    const id = setTimeout(() => {
      if (!box.current || map.current) return
      const at = start?.lat ? [start.lat, start.lng] : DEFAULT
      const m = L.map(box.current, { zoomControl: false, attributionControl: true }).setView(at, start?.lat ? 17 : 13)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m)
      m.on('moveend', () => { const c = m.getCenter(); resolve(c.lat, c.lng) })
      map.current = m
      resolve(at[0], at[1])
      if (!start?.lat) locate(true)
    }, 250)
    return () => clearTimeout(id)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { map.current?.remove(); map.current = null }, [])
  useEffect(() => { if (!open && map.current) { map.current.remove(); map.current = null; setPlace(null); setHits([]); setQ('') } }, [open])

  /* Ask for the phone's location. Calling getCurrentPosition is what makes the
     browser show its "Allow location?" pop-up — but only on https pages, and only
     if the user hasn't already blocked it for this site. */
  const [help, setHelp] = useState(null) // 'insecure' | 'blocked' | null
  const locate = async (quiet) => {
    setHelp(null)
    if (!window.isSecureContext) { if (!quiet) setHelp('insecure'); return }
    if (!navigator.geolocation) { if (!quiet) setErr('Location isn’t available on this device'); return }
    try {
      const st = await navigator.permissions?.query({ name: 'geolocation' })
      if (st?.state === 'denied') { if (!quiet) setHelp('blocked'); return }
    } catch { /* Permissions API not supported (older Safari) — just ask */ }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); map.current?.setView([p.coords.latitude, p.coords.longitude], 17) },
      (e) => {
        setLocating(false)
        if (quiet) return
        if (e.code === e.PERMISSION_DENIED) setHelp('blocked')
        else setErr('Couldn’t get your location — try again outdoors or turn on GPS')
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    )
  }
  const [locating, setLocating] = useState(false)
  // Live suggestions while typing (debounced), plus coordinates / Google Maps links.
  const [searching, setSearching] = useState(false)
  const [none, setNone] = useState(false)
  const qTimer = useRef()
  const run = async (text) => {
    const t = text.trim()
    setNone(false)
    if (t.length < 3) { setHits([]); return }
    const c = parseCoords(t)
    if (c) { map.current?.setView(c, 18); setHits([]); return }
    setSearching(true)
    const c0 = map.current?.getCenter()
    const r = await search(t, c0).catch(() => [])
    setSearching(false); setHits(r); setNone(r.length === 0)
  }
  const type = (v) => { setQ(v); clearTimeout(qTimer.current); qTimer.current = setTimeout(() => run(v), 450) }
  const find = (e) => { e.preventDefault(); clearTimeout(qTimer.current); run(q) }
  const go = (h) => { map.current?.setView([h.lat, h.lng], 18); setHits([]); setNone(false) }
  const gmaps = `https://www.google.com/maps/search/${encodeURIComponent(q.trim() + ' Coimbatore')}`

  return (
    <Sheet open={open} onClose={onClose} title="Pick location" footer={
      <Button className="w-full" disabled={!place?.address || busy} onClick={() => { onPick(place); onClose() }}>
        <Icon name="check" size={20} stroke={2.4} /> Use this address
      </Button>
    }>
      <form onSubmit={find} className="relative">
        <Icon name="search" size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => type(e.target.value)} placeholder="Search shop name, street or area…" enterKeyHint="search"
          className={`${inputCls} !h-12 pl-11 pr-11 rounded-full`} />
        {(searching || q) && (
          <button type="button" aria-label="Clear search" onClick={() => { setQ(''); setHits([]); setNone(false) }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full grid place-items-center text-muted">
            {searching ? <span className="w-4 h-4 rounded-full border-2 border-muted border-t-transparent animate-spin" /> : <Icon name="x" size={16} />}
          </button>
        )}
        {hits.length > 0 && (
          <ul className="absolute z-[500] left-0 right-0 top-14 bg-surface rounded-2xl shadow-2xl ring-1 ring-line overflow-hidden max-h-72 overflow-y-auto">
            {hits.map((h) => (
              <li key={h.id}>
                <button type="button" onClick={() => go(h)} className="w-full text-left px-4 py-3 flex gap-3 active:bg-surface-2 hover:bg-surface-2">
                  <span className={`w-8 h-8 rounded-full grid place-items-center shrink-0 ${h.shop ? 'bg-lavender text-tile-fg' : 'bg-surface-2 text-muted'}`}><Icon name={h.shop ? 'store' : 'pin'} size={15} /></span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-[14px] truncate">{h.name}</span>
                    {h.sub && <span className="block text-[12px] text-muted line-clamp-1">{h.sub}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {none && (
          <div className="absolute z-[500] left-0 right-0 top-14 bg-surface rounded-2xl shadow-2xl ring-1 ring-line p-4 text-[13px]">
            <p className="font-semibold text-[14px]">“{q.trim()}” isn’t on the free map yet</p>
            <p className="text-muted mt-1">Small shops are often missing. Search the area instead, or find it on Google Maps, copy its link (or the numbers like <i>11.01, 76.95</i>) and paste it here.</p>
            <a href={gmaps} target="_blank" rel="noreferrer" className="mt-3 h-10 px-4 rounded-full bg-primary text-on-primary font-semibold inline-flex items-center gap-2"><Icon name="search" size={15} />Find on Google Maps</a>
          </div>
        )}
      </form>

      <div className="relative mt-3 h-[46dvh] rounded-[24px] overflow-hidden ring-1 ring-line">
        <div ref={box} className="absolute inset-0 z-0" />
        {/* fixed centre pin: drag the map under it */}
        <div className="pointer-events-none absolute inset-0 z-[400] grid place-items-center">
          <div className="-translate-y-5 flex flex-col items-center">
            <span className="w-10 h-10 rounded-full bg-primary text-on-primary grid place-items-center shadow-lg ring-4 ring-white"><Icon name="store" size={18} /></span>
            <span className="w-1 h-4 bg-primary rounded-b" />
          </div>
        </div>
        <button type="button" onClick={() => locate(false)} aria-label="Use my location"
          className="absolute z-[400] right-3 bottom-3 h-11 px-4 rounded-full bg-surface shadow-lg ring-1 ring-line font-semibold text-[13px] flex items-center gap-2">
          <Icon name="nav" size={16} className={locating ? 'animate-pulse' : ''} /> {locating ? 'Locating…' : 'My location'}
        </button>
      </div>

      {help && (
        <div className="mt-3 p-4 rounded-[18px] bg-[#e0553a]/10 ring-1 ring-[#e0553a]/30 text-[13px]">
          <p className="font-semibold text-[14px] flex items-center gap-2"><Icon name="alert" size={17} className="text-[#c8432b]" />
            {help === 'insecure' ? 'Location needs a secure (https) link' : 'Location is blocked for this site'}</p>
          {help === 'insecure' ? (
            <p className="text-muted mt-1.5">Phones only ask for location on <b>https://</b> pages. Open the app from its https link (the published site), then tap <b>My location</b> again. You can still search or drag the map.</p>
          ) : (
            <ol className="text-muted mt-1.5 list-decimal pl-4 space-y-0.5">
              <li>Tap the <b>lock / ⓘ icon</b> next to the web address</li>
              <li>Open <b>Permissions → Location</b> and choose <b>Allow</b></li>
              <li>Make sure phone <b>Location / GPS</b> is on, then tap <b>Try again</b></li>
            </ol>
          )}
          {help === 'blocked' && <button type="button" onClick={() => locate(false)} className="mt-3 h-10 px-4 rounded-full bg-primary text-on-primary font-semibold text-[13px]">Try again</button>}
        </div>
      )}

      <div className="mt-3 p-3 rounded-[18px] bg-surface-2 flex items-start gap-3 min-h-[64px]">
        <Icon name="pin" size={18} className="mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0 text-[14px]">
          {busy ? <p className="text-muted">Finding address…</p>
            : err ? <p className="text-neg">{err}</p>
            : <p className="font-medium">{place?.address || 'Move the map to place the pin'}</p>}
          <p className="text-[12px] text-muted mt-0.5">Drag the map so the pin sits on the shop</p>
        </div>
      </div>
    </Sheet>
  )
}

/* "Pick on map" button that sits under an address field */
export function PickOnMapButton({ onClick, picked }) {
  return (
    <button type="button" onClick={onClick}
      className="mt-2 w-full h-11 rounded-full bg-surface-2 ring-1 ring-line font-semibold text-[14px] flex items-center justify-center gap-2">
      <Icon name="pin" size={17} /> {picked ? 'Change location on map' : 'Pick on map'}
    </button>
  )
}
