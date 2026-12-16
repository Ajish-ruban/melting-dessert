import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button, Card, Empty, Icon, Page, itemVariants, listVariants, useToast } from '../components/ui.jsx'
import { openTarget } from '../components/live.jsx'
import { timeAgo, useStore } from '../data/store.jsx'

export default function Notifications() {
  const { myNotifications, me, markRead } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'))
  const unreadIds = myNotifications.filter((n) => !n.readBy.includes(me.id)).map((n) => n.id)
  const startOfToday = new Date().setHours(0, 0, 0, 0)
  const groups = [
    ['Today', myNotifications.filter((n) => n.at >= startOfToday)],
    ['Earlier', myNotifications.filter((n) => n.at < startOfToday)],
  ].filter(([, l]) => l.length)

  const enable = async () => {
    const p = await Notification.requestPermission()
    setPerm(p)
    if (p === 'granted') toast('Phone alerts on')
  }

  return (
    <Page narrow title="Notifications" bell={false}
      action={unreadIds.length > 0 && <button onClick={() => markRead(unreadIds)} className="text-sm font-semibold px-3 h-11">Mark all read</button>}>
      {perm === 'default' && (
        <Card className="p-4 mb-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-lime text-tile-fg grid place-items-center shrink-0"><Icon name="bell" size={20} /></span>
          <p className="flex-1 text-sm">Get alerts even when this tab is in the background</p>
          <Button className="!h-10 !px-4 !text-sm" onClick={enable}>Enable</Button>
        </Card>
      )}
      {groups.map(([label, list]) => (
        <section key={label} className="mb-5">
          <h2 className="text-sm font-semibold text-muted mb-2 px-1">{label}</h2>
          <Card className="p-1.5">
            <motion.ul variants={listVariants} initial="hidden" animate="show">
              {list.map((n) => {
                const unread = !n.readBy.includes(me.id)
                return (
                  <motion.li key={n.id} variants={itemVariants}>
                    <button onClick={() => { markRead([n.id]); nav(openTarget(n)) }} className="w-full flex items-start gap-3 p-3 rounded-2xl text-left active:bg-surface-2">
                      <span className={`w-10 h-10 rounded-full grid place-items-center shrink-0 ${unread ? 'bg-salmon text-tile-fg' : 'bg-surface-2'}`}><Icon name="bell" size={18} /></span>
                      <div className="flex-1 min-w-0">
                        <p className={`truncate ${unread ? 'font-semibold' : 'font-medium'}`}>{n.title}</p>
                        <p className="text-sm text-muted line-clamp-2">{n.body}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="text-xs text-muted">{timeAgo(n.at)}</span>
                        {unread && <span className="w-2.5 h-2.5 rounded-full bg-salmon" />}
                      </div>
                    </button>
                  </motion.li>
                )
              })}
            </motion.ul>
          </Card>
        </section>
      ))}
      {myNotifications.length === 0 && <Empty icon="bell" title="No notifications yet" text="Updates about orders and payments show up here" />}
    </Page>
  )
}
