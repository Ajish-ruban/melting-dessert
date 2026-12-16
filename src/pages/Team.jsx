import { useState } from 'react'
import { motion } from 'framer-motion'
import { Button, Card, Chip, Field, Icon, IconButton, Page, RolePill, Sheet, inputCls, useToast } from '../components/ui.jsx'
import { ROLES, useStore } from '../data/store.jsx'

const blank = { name: '', phone: '', role: 'delivery', bakeryId: '' }

export default function Team() {
  const { users, bakeries, saveUser } = useStore()
  const toast = useToast()
  const [edit, setEdit] = useState(null)
  const set = (k, v) => setEdit({ ...edit, [k]: v })
  const valid = edit?.name.trim() && (edit.role !== 'user' || edit.bakeryId)

  const save = () => {
    saveUser({ ...edit, name: edit.name.trim(), bakeryId: edit.role === 'user' ? edit.bakeryId : undefined })
    toast(edit.id ? 'Member updated' : 'Member added')
    setEdit(null)
  }

  return (
    <Page narrow title="Team & roles" back action={<IconButton variant="lavender" label="Add member" onClick={() => setEdit(blank)}><Icon name="plus" size={22} stroke={2.2} /></IconButton>}>
      {Object.entries(ROLES).map(([role, r]) => {
        const list = users.filter((u) => u.role === role)
        if (!list.length) return null
        return (
          <section key={role} className="mb-5">
            <h2 className="text-sm font-semibold text-muted mb-2 px-1">{r.label} · {list.length}</h2>
            <Card className="p-1.5">
              {list.map((u) => (
                <motion.button key={u.id} whileTap={{ scale: 0.98 }} onClick={() => setEdit({ ...blank, ...u })} className="w-full flex items-center gap-3 p-3 rounded-2xl text-left active:bg-surface-2">
                  <span className="w-10 h-10 rounded-full bg-lavender text-tile-fg grid place-items-center font-bold">{u.name[0]}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-sm text-muted truncate">{u.bakeryId ? bakeries.find((b) => b.id === u.bakeryId)?.name : u.phone}</p>
                  </div>
                  <Icon name="edit" size={18} className="text-muted" />
                </motion.button>
              ))}
            </Card>
          </section>
        )
      })}

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit member' : 'New member'}>
        {edit && (
          <div className="space-y-5">
            <Field label="Name"><input className={inputCls} value={edit.name} onChange={(e) => set('name', e.target.value)} placeholder="Full name" /></Field>
            <Field label="Phone"><input type="tel" className={inputCls} value={edit.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98765 43210" /></Field>
            <Field label="Role">
              <div className="flex gap-2 flex-wrap">
                {Object.entries(ROLES).map(([v, r]) => <Chip key={v} active={edit.role === v} onClick={() => set('role', v)}>{r.label}</Chip>)}
              </div>
            </Field>
            {edit.role === 'user' && (
              <Field label="Bakery">
                <select className={inputCls} value={edit.bakeryId} onChange={(e) => set('bakeryId', e.target.value)}>
                  <option value="">Choose bakery…</option>
                  {bakeries.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </Field>
            )}
            <div className="flex items-center gap-2 px-1"><span className="text-sm text-muted">Preview</span><RolePill role={edit.role} /></div>
            <Button className="w-full" disabled={!valid} onClick={save}>{edit.id ? 'Save changes' : 'Add member'}</Button>
          </div>
        )}
      </Sheet>
    </Page>
  )
}
