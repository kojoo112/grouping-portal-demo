import { useState } from 'react'
import { Bell as BellIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { timeLabel } from './format.js'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export default function Bell() {
  const { notis, viewer, workPath, readNotis, works, notify } = useStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [pc, setPc] = useState(() => ('Notification' in window ? Notification.permission : 'denied'))
  const mine = notis.filter((n) => n.to === viewer.id && works.some((w) => w.id === n.workId))
  const unread = mine.filter((n) => !n.read).length
  const go = (n) => { setOpen(false); readNotis(n.workId); navigate(workPath(n.workId)) }
  const allowPc = async () => {
    const result = await Notification.requestPermission()
    setPc(result)
    notify(result === 'granted' ? '이 창이 뒤에 있어도 PC 알림으로 알려 드립니다.' : '브라우저 설정에서 알림이 막혀 있습니다.')
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `알림, 안 읽음 ${unread}건` : '알림'}>
          <BellIcon className="size-5" />
          {unread > 0 && <b className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-strong px-1 text-[11px] text-white" aria-hidden="true">{unread > 99 ? '99+' : unread}</b>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(380px,calc(100vw-1.5rem))] gap-0 p-0">
        <div className="flex h-12 items-center justify-between border-b px-4"><b className="text-[15px]">알림</b>{unread > 0 && <button className="text-[13px] text-muted-foreground hover:underline" onClick={() => readNotis()}>모두 읽음</button>}</div>
        <ul className="max-h-[min(420px,60dvh)] overflow-y-auto">
          {mine.slice(0, 30).map((n) => (
            <li key={n.id} className="border-b last:border-b-0">
              <button className={cn('block w-full px-4 py-3 text-left hover:bg-muted', n.read ? 'text-muted-foreground' : 'bg-brand-soft/60')} onClick={() => go(n)}>
                <span className="flex items-baseline gap-3"><b className={cn('min-w-0 flex-1 truncate', n.read ? 'font-medium' : 'font-bold')}>{n.title}</b><time className="flex-none text-xs text-muted-foreground" dateTime={n.at}>{timeLabel(n.at)}</time></span>
                <span className="mt-0.5 line-clamp-2">{n.text}</span>
              </button>
            </li>
          ))}
        </ul>
        {!mine.length && <p className="px-4 py-6 text-muted-foreground">받은 알림이 없습니다.</p>}
        {pc === 'default' && <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[13px]"><span className="text-muted-foreground">다른 일을 하는 중에도 알려 드릴까요?</span><Button variant="outline" size="sm" onClick={allowPc}>PC 알림 켜기</Button></div>}
      </PopoverContent>
    </Popover>
  )
}
