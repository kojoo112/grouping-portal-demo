import { useState } from 'react'
import { Link } from 'react-router-dom'
import { assigneeOf, byDue, isDueToday, isLate, isManager, openWorksOf, stageOf, statusOf, today, visibleNotices, visibleWorks } from '../domain.js'
import { useStore } from '../store.jsx'
import Calendar from '../ui/Calendar.jsx'
import { Due, MiniRelay } from '../ui/parts.jsx'
import NewWork from './NewWork.jsx'
import { NoticeDialog, unreadClass } from './NoticePage.jsx'
import { VocDialog, VocStatus } from './VocPage.jsx'
import { InquiryStats } from '../ui/Stats.jsx'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const sectionHead = 'mb-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5'
const h2 = 'text-lg font-extrabold'
const more = 'ml-auto text-sm text-muted-foreground hover:text-foreground hover:underline'
const empty = 'py-5 text-muted-foreground'
const kpi = 'group flex flex-wrap items-baseline gap-x-3 border-l px-3.5 py-3 max-md:odd:border-l-0 max-md:odd:pl-0 max-md:nth-[n+3]:border-t md:px-5 md:pt-4 md:pb-4 md:first:border-l-0 md:first:pl-0'
const kpiLabel = 'w-full text-sm text-foreground/75'
const kpiNum = 'text-[28px] leading-tight font-extrabold tracking-tight decoration-2 underline-offset-4 group-hover:underline md:text-[34px]'

export default function Dashboard() {
  const { state, me, events, handovers, vocs, stats } = useStore()
  const [vocOpen, setVocOpen] = useState(null)
  const [adding, setAdding] = useState(false)
  const manager = isManager(me)
  const mine = (manager ? visibleWorks(state, me).filter((w) => !w.done) : openWorksOf(state, me.id)).toSorted(byDue)
  const late = mine.filter(isLate).length
  const due = mine.filter(isDueToday).length
  const myEvents = events // 공유 캘린더: 모두 같은 일정을 본다
  const openVoc = vocs.filter((v) => v.status !== '완료').toSorted((a, b) => b.at.localeCompare(a.at))
  const unread = visibleNotices(state, me).filter((n) => !n.readBy.includes(me.id)).length
  const waiting = handovers.filter((h) => !h.ack && (manager || h.toId === me.id))
  const nameOf = (id) => state.people.find((p) => p.id === id)?.name ?? '퇴사한 직원'
  const d = new Date()

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="flex items-start justify-between gap-4 md:items-end">
        <div><p className="text-muted-foreground">{d.getMonth() + 1}월 {d.getDate()}일 {'일월화수목금토'[d.getDay()]}요일</p>
          <h1 className="text-[22px] font-extrabold tracking-tight text-balance md:text-[28px]">{me.name} 님, {due ? `오늘 마감할 업무가 ${due}건 있습니다` : mine.length ? '오늘 마감할 업무는 없습니다' : '지금 맡은 업무가 없습니다'}</h1></div>
        <Button size="lg" onClick={() => setAdding(true)}>업무 등록</Button>
      </div>

      <div className="mt-6 mb-9 grid grid-cols-2 border-t-2 border-b border-t-foreground md:grid-cols-4">
        <Link to="/voc" className={kpi}><span className={kpiLabel}>처리 전 VOC</span><b className={kpiNum}>{openVoc.length}</b></Link>
        <Link to="/calendar" className={kpi}><span className={kpiLabel}>오늘 일정</span><b className={kpiNum}>{myEvents.filter((e) => e.date <= today() && (e.end || e.date) >= today()).length}</b></Link>
        <Link to="/work" className={kpi}><span className={kpiLabel}>{manager ? '미완료 업무' : '내 차례 업무'}</span><b className={kpiNum}>{mine.length}</b>{late > 0 && <em className="text-sm font-bold text-brand-strong not-italic">{late}건 기한 지남</em>}</Link>
        <Link to="/notices" className={kpi}><span className={kpiLabel}>안 읽은 공지</span><b className={kpiNum}>{unread}</b></Link>
      </div>

      <div className="grid grid-cols-1 items-start xl:grid-cols-[minmax(0,1fr)_316px] xl:gap-13">
        <div className="min-w-0">
          <section className="mb-11"><h2 className={cn(h2, 'mb-3')}>공유 일정</h2><Calendar /></section>
          <section className="mb-11"><InquiryStats daily={stats.daily} /></section>
          {!manager && (
            <section className="mb-11"><div className={sectionHead}><h2 className={h2}>내 차례 업무 <span className="text-brand-strong">{mine.length}</span></h2><Link to="/work" className={more}>전체 보기</Link></div>
              {mine.length ? <WorkRows works={mine} /> : <p className={empty}>지금 처리할 업무가 없습니다.</p>}</section>
          )}
        </div>
        <aside className="min-w-0">
          <Notices />
          <section className="mb-11"><div className={cn(sectionHead, 'mb-2')}><h2 className={h2}>VOC <span className="text-brand-strong">{openVoc.length}</span></h2><Link to="/voc" className={more}>전체 보기</Link></div>
            <ul>{openVoc.slice(0, 4).map((v) => <li key={v.id} className="flex items-baseline gap-3 border-t py-2.5 last:border-b"><VocStatus value={v.status} /><button className="text-left hover:underline" onClick={() => setVocOpen(v)}>{v.text}</button></li>)}</ul>
            {!openVoc.length && <p className={empty}>처리할 VOC가 없습니다.</p>}
          </section>
          <section className="mb-11"><div className={cn(sectionHead, 'mb-2')}><h2 className={h2}>인수인계</h2><Link to="/handover" className={more}>전체 보기</Link></div>
            {waiting.map((h) => <Link key={h.id} to="/handover" className="mb-2 block rounded-md bg-brand-soft px-4 py-3.5 text-sm hover:bg-brand-soft/70"><strong className="block text-[15px]">{nameOf(h.fromId)} → {nameOf(h.toId)}</strong><span className="mt-0.5 mb-1.5 block text-foreground/75">{h.note}</span><em className="block font-bold text-brand-strong not-italic">{h.toId === me.id ? '확인이 필요합니다' : '아직 확인하지 않았습니다'}</em></Link>)}
            {!waiting.length && <p className={empty}>확인할 인수인계가 없습니다.</p>}
          </section>
        </aside>
      </div>
      {adding && <NewWork onClose={() => setAdding(false)} />}
      {vocOpen && <VocDialog voc={vocOpen} onClose={() => setVocOpen(null)} />}
    </main>
  )
}

function WorkRows({ works, showOwner }) {
  const { state } = useStore()
  return (
    <ul>
      {works.map((w) => (
        <WorkRow key={w.id} work={w} title={<>{w.urgent && <em className="mr-1.5 font-extrabold text-brand-strong not-italic">긴급</em>}{w.title}</>}
          brand={state.brands.find((b) => b.id === w.brandId).name}
          stage={showOwner ? assigneeOf(state, w)?.name ?? <b className="font-bold text-brand-strong">담당자 없음</b> : w.ask || w.wait ? statusOf(w) : stageOf(w).label} />
      ))}
    </ul>
  )
}

// 업무 한 줄: 채널 | 제목·업체 | 진행 | 기한. 모바일에서는 채널·기한 / 제목 / 진행 3줄로 쌓인다. 인수인계 화면도 쓴다.
export function WorkRow({ work: w, title, brand, stage }) {
  return (
    <li className="border-t last:border-b">
      <Link to={`/work/${w.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-1 py-3 hover:bg-muted/60 md:grid-cols-[116px_minmax(0,1fr)_190px_74px] md:gap-3.5">
        <b className="text-sm">{w.channel || '채널 없음'}</b>
        <span className="col-span-full row-start-2 font-semibold md:col-span-1 md:row-start-auto">{title}<small className="ml-2 text-[13px] font-normal text-muted-foreground">{brand}</small></span>
        <span className="col-span-full row-start-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-foreground/75 md:col-span-1 md:row-start-auto"><MiniRelay work={w} />{stage}</span>
        <Due work={w} className="col-start-2 row-start-1 text-right text-sm md:col-start-auto md:row-start-auto" />
      </Link>
    </li>
  )
}

function Notices() {
  const { state, me } = useStore()
  const [tab, setTab] = useState('brand')
  const [open, setOpen] = useState(null)
  const list = visibleNotices(state, me).filter((n) => (tab === 'brand') === !!n.brandId).slice(0, 4)
  return (
    <section className="mb-11"><div className={cn(sectionHead, 'mb-2')}><h2 className={h2}>공지사항</h2><Link to="/notices" className={more}>전체 보기</Link></div>
      <Tabs value={tab} onValueChange={setTab} className="mb-1.5">
        <TabsList variant="line" aria-label="공지 구분"><TabsTrigger value="brand">업체 공지</TabsTrigger><TabsTrigger value="all">그루핑 공지</TabsTrigger></TabsList>
      </Tabs>
      <ul>{list.map((n) => <li key={n.id} className="flex flex-wrap items-baseline gap-3 border-t py-2.5 last:border-b"><button className={cn('text-left hover:underline', !n.readBy.includes(me.id) && unreadClass)} onClick={() => setOpen(n.id)}>{n.brandId && <span className="mr-2 font-normal text-muted-foreground">{state.brands.find((b) => b.id === n.brandId)?.name}</span>}{n.title}</button><time className="ml-auto text-[13px] whitespace-nowrap text-muted-foreground">{Number(n.at.slice(5, 7))}.{Number(n.at.slice(8, 10))}</time></li>)}</ul>
      {!list.length && <p className={empty}>공지가 없습니다.</p>}
      {open && <NoticeDialog id={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
