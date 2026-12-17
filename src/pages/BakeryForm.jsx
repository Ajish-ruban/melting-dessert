import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button, Empty, Field, Page, PhotoInput, inputCls, itemVariants, listVariants, useToast } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'
import { MapPicker, PickOnMapButton } from '../components/MapPicker.jsx'

export default function BakeryForm() {
  const { id } = useParams()
  const { bakeries, me, addBakery, updateBakery } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const owner = me.role === 'user'
  const existing = bakeries.find((b) => b.id === id)
  const [f, setF] = useState({ name: '', owner: '', phone: '', area: '', address: '', rate: '', photo: '', ...existing })
  if (owner && (!existing || existing.id !== me.bakeryId)) return <Page title="Edit bakery" back><Empty title="Not allowed" /></Page>
  const [map, setMap] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const valid = f.name.trim() && Number(f.rate) > 0

  const save = (e) => {
    e.preventDefault()
    if (!valid) return
    const data = { ...f, name: f.name.trim(), rate: Number(f.rate) }
    existing ? updateBakery(id, data) : addBakery(data)
    toast(existing ? 'Bakery updated' : 'Bakery added')
    nav(-1)
  }

  return (
    <Page narrow title={existing ? 'Edit Bakery' : 'New Bakery'} back>
      <motion.form onSubmit={save} variants={listVariants} initial="hidden" animate="show" className="space-y-5 mt-2">
        <motion.div variants={itemVariants}>
          <PhotoInput value={f.photo} onChange={(v) => setF({ ...f, photo: v })} label="Add shop photo" hint="Helps delivery partners find the shop" />
        </motion.div>
        <motion.div variants={itemVariants}>
          <Field label="Bakery name">
            <input autoFocus={!existing} required className={inputCls} value={f.name} onChange={set('name')} placeholder="Sweet Crumbs" autoCapitalize="words" />
          </Field>
        </motion.div>
        {!owner && (
          <motion.div variants={itemVariants}>
            <Field label="Price per brownie" hint="Filled in automatically on manual deliveries.">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">₹</span>
                <input required type="number" inputMode="numeric" min="1" className={`${inputCls} pl-9 font-semibold`} value={f.rate} onChange={set('rate')} placeholder="40" />
              </div>
            </Field>
          </motion.div>
        )}
        <motion.div variants={itemVariants}>
          <Field label="Full address" hint="Used for directions in Google Maps">
            <textarea rows={3} className={`${inputCls} !h-auto py-3 resize-none`} value={f.address} onChange={set('address')} placeholder="Door no, street, area, city, pincode" />
          </Field>
          <PickOnMapButton picked={!!f.lat} onClick={() => setMap(true)} />
        </motion.div>
        <motion.div variants={itemVariants} className="grid grid-cols-2 gap-3">
          <Field label="Owner"><input className={inputCls} value={f.owner} onChange={set('owner')} placeholder="Name" autoCapitalize="words" /></Field>
          <Field label="Area"><input className={inputCls} value={f.area} onChange={set('area')} placeholder="Locality" autoCapitalize="words" /></Field>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Field label="Phone"><input type="tel" inputMode="tel" className={inputCls} value={f.phone} onChange={set('phone')} placeholder="98765 43210" /></Field>
        </motion.div>
        <div className="sticky bottom-0 pt-4 pb-[calc(env(safe-area-inset-bottom)+12px)] bg-gradient-to-t from-bg via-bg to-transparent">
          <Button type="submit" disabled={!valid} className="w-full">{existing ? 'Save changes' : 'Add bakery'}</Button>
        </div>
      </motion.form>
      <MapPicker open={map} onClose={() => setMap(false)} start={f.lat ? { lat: f.lat, lng: f.lng } : null}
        onPick={(p) => setF((x) => ({ ...x, address: p.address, area: x.area || p.area, lat: p.lat, lng: p.lng }))} />
    </Page>
  )
}
