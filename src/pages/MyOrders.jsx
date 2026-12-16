import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button, Empty, Page, Segmented, itemVariants, listVariants } from '../components/ui.jsx'
import { OrderCard } from '../components/orders.jsx'
import { isActive, useStore } from '../data/store.jsx'

export default function MyOrders() {
  const { orders, me } = useStore()
  const nav = useNavigate()
  const [tab, setTab] = useState('active')
  const mine = orders.filter((o) => o.bakeryId === me.bakeryId)
  const list = mine.filter((o) => (tab === 'active' ? isActive(o) : !isActive(o)))

  return (
    <Page title="My orders">
      <Segmented className="md:max-w-sm" id="mo" value={tab} onChange={setTab} options={[{ value: 'active', label: 'Active' }, { value: 'past', label: 'Past' }]} />
      <motion.div key={tab} variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start mt-4">
        {list.map((o) => <motion.div key={o.id} variants={itemVariants}><OrderCard o={o} /></motion.div>)}
      </motion.div>
      {list.length === 0 && (
        <>
          <Empty icon="clipboard" title={tab === 'active' ? 'No active orders' : 'No past orders'} />
          <Button className="w-full" onClick={() => nav('/')}>Browse menu</Button>
        </>
      )}
    </Page>
  )
}
