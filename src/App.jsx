import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { isManager, personFunc, ROLES } from './domain.js'
import { useStore } from './store.jsx'
import Dashboard from './pages/Dashboard.jsx'
import WorkPage from './pages/WorkPage.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import BrandList from './pages/BrandList.jsx'
import BrandPage from './pages/BrandPage.jsx'
import TeamPage from './pages/TeamPage.jsx'
import NoticePage from './pages/NoticePage.jsx'
import HandoverPage from './pages/HandoverPage.jsx'
import VocPage from './pages/VocPage.jsx'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

const logo = `${import.meta.env.BASE_URL}logo.png`

export default function App() {
  const { me } = useStore()
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <Routes key={me.id}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/work/:id?" element={<WorkPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/brands" element={<BrandList />} />
        <Route path="/brands/:id" element={<BrandPage />} />
        <Route path="/team" element={isManager(me) ? <TeamPage /> : <Navigate to="/" replace />} />
        <Route path="/notices" element={<NoticePage />} />
        <Route path="/handover" element={<HandoverPage />} />
        <Route path="/voc" element={<VocPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

function Count({ n, label }) {
  if (!n) return null
  return <b className="ml-1.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-strong px-1.5 text-xs text-white" aria-label={label}>{n}</b>
}

function Header() {
  const { state, me, handovers, vocs } = useStore()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [seen, setSeen] = useState(pathname)
  if (seen !== pathname) { setSeen(pathname); setOpen(false) } // 메뉴를 고르면 모바일 메뉴를 닫는다
  const pending = handovers.filter((h) => h.toId === me.id && !h.ack).length
  const newVoc = vocs.filter((v) => v.status === '접수' && v.ownerId === me.id).length
  const items = [
    ['/', '대시보드'], ['/work', '업무'], ['/calendar', '일정'], ['/brands', '업체'],
    ...(isManager(me) ? [['/team', '조직·현황']] : []),
    ['/notices', '공지사항'],
    ['/handover', '인수인계', <Count key="c" n={pending} label={`확인할 인수인계 ${pending}건`} />],
    ['/voc', 'VOC', <Count key="c" n={newVoc} label={`새로 배정된 VOC ${newVoc}건`} />],
  ]
  const tag = me.role === 'staff' ? personFunc(state, me) || '직원' : ROLES[me.role]
  const desktop = ({ isActive }) => cn('flex items-center border-y-[3px] border-transparent font-semibold whitespace-nowrap text-foreground/80 hover:text-foreground', isActive && 'border-b-brand text-foreground')
  const mobile = ({ isActive }) => cn('flex items-center rounded-md px-3 py-2.5 font-semibold text-foreground/80 hover:bg-muted', isActive && 'bg-brand-soft text-brand-strong')
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-6 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:gap-10 md:px-7">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="-ml-2 md:hidden" aria-label="메뉴 열기"><Menu className="size-5" /></Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 gap-0">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle><img src={logo} alt="그루핑" className="h-[22px]" /></SheetTitle>
            <SheetDescription className="text-sm"><span className="text-muted-foreground">{tag}</span> <strong className="text-foreground">{me.name}</strong></SheetDescription>
          </SheetHeader>
          <nav aria-label="주 메뉴" className="grid gap-0.5 p-3">
            {items.map(([to, label, count]) => <NavLink key={to} to={to} end={to === '/'} className={mobile}>{label}{count}</NavLink>)}
          </nav>
        </SheetContent>
      </Sheet>
      <Link to="/" className="flex flex-none"><img src={logo} alt="그루핑" className="h-[25px]" /></Link>
      <nav aria-label="주 메뉴" className="hidden gap-6 self-stretch md:flex">
        {items.map(([to, label, count]) => <NavLink key={to} to={to} end={to === '/'} className={desktop}>{label}{count}</NavLink>)}
      </nav>
      <div className="ml-auto flex items-center gap-1.5 whitespace-nowrap"><span className="text-sm text-muted-foreground">{tag}</span><strong>{me.name}</strong></div>
    </header>
  )
}
