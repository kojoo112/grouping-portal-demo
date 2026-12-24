import { useState } from 'react'
import { ExternalLink, Menu } from 'lucide-react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { CLIENT_ROLES, clientWorks, isManager, personFunc, ROLES } from './domain.js'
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
import WorkTablePage from './pages/WorkTablePage.jsx'
import StatsPage from './pages/StatsPage.jsx'
import RequestList from './pages/client/RequestList.jsx'
import RequestPage from './pages/client/RequestPage.jsx'
import ProductsPage from './pages/client/ProductsPage.jsx'
import ProfilePage from './pages/client/ProfilePage.jsx'
import Bell from './ui/Bell.jsx'
import BrandLogo from './ui/BrandLogo.jsx'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

const logo = `${import.meta.env.BASE_URL}logo.png`

export default function App() {
  const { me, side, client, brands } = useStore()
  if (side === 'client') {
    if (!brands.some((b) => b.id === client.brandId)) return <p className="grid min-h-dvh place-items-center px-6 text-center text-muted-foreground">등록된 업체 정보가 없습니다. 그루핑 담당자에게 문의해 주세요.</p>
    return (
      <div className="flex min-h-dvh flex-col">
        <ClientHeader />
        <Routes>
          <Route path="/client" element={<RequestList />} />
          <Route path="/client/stats" element={<StatsPage />} />
          <Route path="/client/products" element={<ProductsPage />} />
          <Route path="/client/me" element={<ProfilePage />} />
          <Route path="/client/:id" element={<RequestPage />} />
          <Route path="*" element={<Navigate to="/client" replace />} />
        </Routes>
      </div>
    )
  }
  return (
    <div className="flex min-h-dvh flex-col">
      <StaffHeader />
      <Routes key={me.id}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/work/table" element={<WorkTablePage />} />
        <Route path="/stats" element={<StatsPage />} />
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

function StaffHeader() {
  const { state, me, handovers, vocs } = useStore()
  const pending = handovers.filter((h) => h.toId === me.id && !h.ack).length
  const newVoc = vocs.filter((v) => v.status === '접수' && v.ownerId === me.id).length
  const items = [
    ['/', '대시보드'], ['/work', '업무'], ['/calendar', '일정'], ['/brands', '업체'],
    ...(isManager(me) ? [['/team', '조직·현황']] : []),
    ['/notices', '공지사항'],
    ['/handover', '인수인계', <Count key="c" n={pending} label={`확인할 인수인계 ${pending}건`} />],
    ['/voc', 'VOC', <Count key="c" n={newVoc} label={`새로 배정된 VOC ${newVoc}건`} />],
    ['/stats', '통계'],
  ]
  const tag = me.role === 'staff' ? personFunc(state, me) || '직원' : ROLES[me.role]
  return <Header items={items} tag={tag} name={me.name} other={['/client', '고객사 화면']} />
}

function ClientHeader() {
  const { state, client, brands } = useStore()
  const asks = clientWorks(state, client).filter((w) => w.ask && !w.done).length
  const items = [['/client', '요청', <Count key="c" n={asks} label={`답변할 요청 ${asks}건`} />], ['/client/products', '판매 상품'], ['/client/stats', '처리 현황'], ['/client/me', '내 정보']]
  return <Header items={items} brand={brands.find((b) => b.id === client.brandId)} name={client.name} title={CLIENT_ROLES[client.role]} other={['/', '그루핑 화면']} />
}

function Header({ items, tag, brand, name, title, other }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [seen, setSeen] = useState(pathname)
  if (seen !== pathname) { setSeen(pathname); setOpen(false) } // 메뉴를 고르면 모바일 메뉴를 닫는다
  const home = items[0][0]
  // 고객사 화면은 BI와 브랜드 이름을, 직원 화면은 부서를 이름 앞에 보여 준다
  const who = brand
    ? <><BrandLogo brand={brand} className="size-8 rounded-md text-sm" /><strong className="max-w-[9rem] truncate">{brand.name}</strong></>
    : <span className="text-sm text-muted-foreground">{tag}</span>
  // 시연용: 상대방 화면을 새 창으로 열어 나란히 볼 수 있다
  const swap = <a href={`${import.meta.env.BASE_URL.replace(/\/$/, '')}${other[0]}`} target="_blank" rel="noreferrer" className="flex w-fit items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[13px] whitespace-nowrap text-foreground/75 hover:bg-muted">{other[1]} <ExternalLink className="size-3.5" /></a>
  const desktop = ({ isActive }) => cn('flex items-center border-y-[3px] border-transparent font-semibold whitespace-nowrap text-foreground/80 hover:text-foreground', isActive && 'border-b-brand text-foreground')
  const mobile = ({ isActive }) => cn('flex items-center rounded-md px-3 py-2.5 font-semibold text-foreground/80 hover:bg-muted', isActive && 'bg-brand-soft text-brand-strong')
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-6 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:gap-10 md:px-7">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="-ml-2 xl:hidden" aria-label="메뉴 열기"><Menu className="size-5" /></Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 gap-0">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle><img src={logo} alt="그루핑" className="h-[22px]" /></SheetTitle>
            <SheetDescription asChild><div className="flex items-center gap-2 pt-1 text-sm text-foreground">{who}<span className="text-muted-foreground">{name}{title && ` · ${title}`}</span></div></SheetDescription>
          </SheetHeader>
          <nav aria-label="주 메뉴" className="grid gap-0.5 p-3">
            {items.map(([to, label, count]) => <NavLink key={to} to={to} end={to === home} className={mobile}>{label}{count}</NavLink>)}
          </nav>
          <div className="px-6 py-2">{swap}</div>
        </SheetContent>
      </Sheet>
      <Link to={home} className="flex flex-none"><img src={logo} alt="그루핑" className="h-[25px]" /></Link>
      <nav aria-label="주 메뉴" className="hidden gap-6 self-stretch xl:flex">
        {items.map(([to, label, count]) => <NavLink key={to} to={to} end={to === home} className={desktop}>{label}{count}</NavLink>)}
      </nav>
      <div className="ml-auto flex items-center gap-3 whitespace-nowrap"><div className="hidden xl:block">{swap}</div><Bell /><div className="flex min-w-0 items-center gap-2">{who}{brand ? <span className="text-sm text-muted-foreground max-sm:hidden">{name}</span> : <strong>{name}</strong>}</div></div>
    </header>
  )
}
