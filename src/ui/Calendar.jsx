import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, isLate, mondayOf, today, toISO, uid } from '../domain.js'
import { useStore } from '../store.jsx'
import DatePicker from './DatePicker.jsx'
import Dialog from './Dialog.jsx'
import { ConfirmDelete, Field, Option, Select } from './parts.jsx'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

const DAYS = '월화수목금토일'
export const KINDS = ['회의', '입고', '행사', '교육', '휴무', '기타']
// 일정 종류별 색. 칩·막대·범례가 같이 쓴다.
const KIND_CLASS = {
  회의: 'bg-[#e7eefc] text-[#143d8f]',
  입고: 'bg-foreground text-white',
  행사: 'bg-[#ffdcc7] text-[#6d2600]',
  교육: 'bg-[#ece8fb] text-[#44309c]',
  휴무: 'bg-[repeating-linear-gradient(135deg,#ededed_0_5px,#fafafa_5px_10px)] text-foreground/75',
  기타: 'bg-[#ececec]',
}
const WORK_CLASS = 'border-[#c4c4c4] bg-white'
// 모바일 월간의 점 색 (칩 색과 같은 계열을 진하게)
const DOT_CLASS = { 회의: 'bg-[#4f74d0]', 입고: 'bg-foreground', 행사: 'bg-[#ef7d3c]', 교육: 'bg-[#7560d6]', 휴무: 'bg-[#b5b5b5]', 기타: 'bg-[#9a9a9a]' }
const LEGEND = 'size-[13px] rounded-[2px] border border-transparent'
const CHIP = 'mb-[3px] w-full rounded-[3px] border border-transparent text-left text-[13px] leading-[1.35] font-medium whitespace-normal no-underline hover:border-foreground'
const CHIP_SIZE = {
  week: 'line-clamp-2 px-[7px] py-1',
  month: 'block truncate whitespace-nowrap px-1.5 py-0.5',
  list: 'block px-3 py-[9px] text-[15px]',
}

const pad = (n) => String(n).padStart(2, '0')
const md = (iso) => `${Number(iso.slice(5, 7))}.${Number(iso.slice(8))}`
const dayName = (iso) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8))}일`
const endOf = (e) => (e.end && e.end > e.date ? e.end : e.date)
const isMulti = (e) => !e.work && endOf(e) > e.date
const timed = (e) => e.allDay === false && !!e.startTime
const label = (e) => (timed(e) ? `${e.startTime} ${e.title}` : e.title)
// 새 일정의 기본 시각: 다음 정시부터 1시간
const nextHour = () => {
  const h = Math.min(new Date().getHours() + 1, 22)
  return { startTime: `${pad(h)}:00`, endTime: `${pad(h + 1)}:00` }
}
// 30분 단위 시각 목록
const TIMES = Array.from({ length: 48 }, (_, i) => `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`)

// 업체 구분 없이 모든 직원이 같은 일정을 보는 공유 캘린더
export default function Calendar({ initial = 'month' }) {
  const { state, me, events } = useStore()
  const [mode, setMode] = useState(initial)
  const [base, setBase] = useState(() => new Date())
  const [editing, setEditing] = useState(null)
  const [dayOpen, setDayOpen] = useState(null)
  const [showWorks, setShowWorks] = useState(true)
  const [picked, setPicked] = useState(today)
  const [drag, setDrag] = useState(null) // PC에서 날짜를 끌어 기간을 고르는 중 { a, b, active }
  const [quick, setQuick] = useState(null) // 끌기를 마친 자리에 뜨는 빠른 등록 { x, y }

  const items = [
    ...events,
    ...(showWorks ? state.works.filter((w) => !w.done && w.due).map((w) => ({ id: w.id, date: w.due, title: w.title, work: w })) : []),
  ]
  // 여러 날 일정 → 종일 → 시각순 → 업무 기한
  const rank = (i) => (i.work ? 3 : isMulti(i) ? 0 : timed(i) ? 2 : 1)
  const on = (iso) => items
    .filter((i) => i.date <= iso && endOf(i) >= iso)
    .toSorted((a, b) => rank(a) - rank(b) || (a.startTime ?? '').localeCompare(b.startTime ?? '') || a.title.localeCompare(b.title))

  const now = today()
  const monday = mondayOf(base)
  const week = [...DAYS].map((_, i) => addDays(monday, i))
  const first = mondayOf(new Date(base.getFullYear(), base.getMonth(), 1))
  const last = new Date(base.getFullYear(), base.getMonth() + 1, 0)
  const weeks = Math.ceil((Math.round((last - first) / 86400000) + 1) / 7)
  const month = Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i))
  const move = (n) => setBase(mode === 'week' ? addDays(base, n * 7) : new Date(base.getFullYear(), base.getMonth() + n, 1))
  const title = mode === 'week'
    ? `${monday.getMonth() + 1}월 ${monday.getDate()}일 – ${week[6].getMonth() + 1}월 ${week[6].getDate()}일`
    : `${base.getFullYear()}년 ${base.getMonth() + 1}월`

  // 끌기: 마우스를 놓으면 그 기간으로 빠른 등록 창을 연다
  const range = drag && (drag.a <= drag.b ? [drag.a, drag.b] : [drag.b, drag.a])
  const inRange = (iso) => range && iso >= range[0] && iso <= range[1]
  useEffect(() => {
    if (!drag?.active) return
    const up = (e) => {
      setDrag((d) => d && { ...d, active: false })
      setQuick({ x: e.clientX, y: e.clientY })
    }
    window.addEventListener('mouseup', up)
    return () => window.removeEventListener('mouseup', up)
  }, [drag?.active])
  const closeQuick = () => { setQuick(null); setDrag(null) }
  const newEvent = (more) => ({ date: now, end: now, allDay: false, ...nextHour(), by: me.name, ...more })

  const item = (i, size) => {
    const span = size === 'list' && isMulti(i) ? <span className="ml-2 text-xs font-normal opacity-70">{md(i.date)}–{md(endOf(i))}</span> : null
    return i.work
      ? <Link key={i.id} className={cn(CHIP, CHIP_SIZE[size], WORK_CLASS, isLate(i.work) && 'border-brand-strong')} to={`/work/${i.id}`} title={`업무 기한: ${i.title}`}>{i.title}</Link>
      : <button key={i.id} className={cn(CHIP, CHIP_SIZE[size], KIND_CLASS[i.kind] ?? KIND_CLASS.기타, 'cursor-pointer')} onClick={() => setEditing(i)} title={`${i.kind} · ${label(i)}${i.by ? ` · 등록 ${i.by}` : ''}`}>{label(i)}{span}</button>
  }

  // PC 한 주(7칸). 여러 날 일정은 칸을 가로지르는 막대로, 나머지는 칸 안 칩으로 그린다.
  const weekRow = (dates, kind) => {
    const days = dates.map(toISO)
    const [ws, we] = [days[0], days[6]]
    const segs = items
      .filter((e) => isMulti(e) && e.date <= we && endOf(e) >= ws)
      .map((e) => ({ e, s: days.indexOf(e.date < ws ? ws : e.date), t: days.indexOf(endOf(e) > we ? we : endOf(e)), cutL: e.date < ws, cutR: endOf(e) > we }))
      .toSorted((a, b) => a.s - b.s || (b.t - b.s) - (a.t - a.s))
    const lanes = []
    for (const g of segs) {
      let l = lanes.findIndex((end) => end < g.s)
      if (l < 0) { l = lanes.length; lanes.push(-1) }
      lanes[l] = g.t
      g.lane = l
    }
    const head = kind === 'month' ? 1 : 0
    // 월간은 날짜마다 막대·칩을 합쳐 3줄까지만 보이고, 나머지는 4번째 줄의 +N으로 모은다
    const SLOTS = kind === 'month' ? 3 : Infinity
    const shown = segs.filter((g) => g.lane < SLOTS)
    const rows = kind === 'month' ? `repeat(${SLOTS + 1}, auto) ` : lanes.length ? `repeat(${lanes.length}, auto) ` : ''
    const extend = (e) => {
      if (!drag?.active) return
      const r = e.currentTarget.getBoundingClientRect()
      const col = Math.min(6, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 7)))
      if (days[col] !== drag.b) setDrag({ ...drag, b: days[col] })
    }
    return (
      <div key={ws} onMouseMove={extend} className={cn('relative grid grid-cols-7 select-none', kind === 'month' ? 'min-h-[124px]' : 'min-h-[200px]')}
        style={{ gridTemplateRows: `${head ? 'auto ' : ''}${rows}1fr` }}>
        {dates.map((d, c) => {
          const iso = days[c]
          return (
            <div key={`bg${iso}`} style={{ gridColumn: c + 1, gridRow: '1 / -1' }}
              onMouseDown={(e) => { if (e.button === 0) { e.preventDefault(); setQuick(null); setDrag({ a: iso, b: iso, active: true }) } }}
              className={cn('cursor-cell border-t', c > 0 && 'border-l border-l-[#f0f0f0]', kind === 'month' && d.getMonth() !== base.getMonth() && 'bg-[#fafafa]', iso === now && 'bg-[#fffaf7]', inRange(iso) && 'bg-brand-soft')} />
          )
        })}
        {head > 0 && dates.map((d, c) => {
          const iso = days[c]
          return (
            <div key={`d${iso}`} style={{ gridColumn: c + 1, gridRow: 1 }} className="pointer-events-none relative px-[5px] pt-[5px]">
              <button className={cn('pointer-events-auto mb-[3px] cursor-pointer rounded-[3px] px-[7px] py-px font-semibold hover:bg-muted', d.getMonth() !== base.getMonth() && 'text-[#767676]', iso === now && 'bg-brand-strong text-white hover:bg-brand-strong')}
                aria-label={`${dayName(iso)} 일정 ${on(iso).length}건`} onClick={() => setDayOpen(iso)}>{d.getDate()}</button>
            </div>
          )
        })}
        {shown.map((g) => (
          <button key={`${g.e.id}${ws}`} style={{ gridColumn: `${g.s + 1} / ${g.t + 2}`, gridRow: head + g.lane + 1 }}
            onClick={() => setEditing(g.e)} title={`${g.e.kind} · ${label(g.e)} · ${md(g.e.date)}–${md(endOf(g.e))}`}
            className={cn('relative mx-[5px] mt-[3px] cursor-pointer truncate rounded-[3px] border border-transparent px-1.5 py-0.5 text-left text-[13px] font-medium hover:border-foreground', kind === 'week' && g.lane === 0 && 'mt-[7px]', KIND_CLASS[g.e.kind] ?? KIND_CLASS.기타, g.cutL && 'ml-0 rounded-l-none', g.cutR && 'mr-0 rounded-r-none')}>
            {g.cutL ? '◂ ' : ''}{label(g.e)}
          </button>
        ))}
        {dates.map((d, c) => {
          const iso = days[c]
          const singles = on(iso).filter((i) => !isMulti(i))
          const bars = segs.filter((g) => g.s <= c && g.t >= c)
          if (kind === 'week') {
            // 주간은 막대 바로 아래부터 칩을 모두 보여 준다
            const top = Math.max(-1, ...bars.map((g) => g.lane)) + 1
            return (
              <div key={`s${iso}`} style={{ gridColumn: c + 1, gridRow: `${top + 1} / -1` }} className={cn('pointer-events-none relative min-w-0 px-[5px] pb-2 [&>*]:pointer-events-auto', top ? 'pt-[3px]' : 'pt-[7px]')}>
                {singles.map((i) => item(i, kind))}
              </div>
            )
          }
          // 월간: 막대가 비워 둔 줄부터 차례로 칩을 채운다
          const taken = new Set(bars.map((g) => g.lane))
          const free = Array.from({ length: SLOTS }, (_, l) => l).filter((l) => !taken.has(l))
          const fit = singles.slice(0, free.length)
          const more = bars.filter((g) => g.lane >= SLOTS).length + singles.length - fit.length
          return [
            ...fit.map((i, n) => (
              <div key={`s${iso}${i.id}`} style={{ gridColumn: c + 1, gridRow: head + free[n] + 1 }} className="pointer-events-none relative min-w-0 px-[5px] pt-[3px] [&>*]:pointer-events-auto [&>*]:mb-0">{item(i, kind)}</div>
            )),
            more > 0 && (
              <div key={`m${iso}`} style={{ gridColumn: c + 1, gridRow: head + SLOTS + 1 }} className="pointer-events-none relative px-[5px] pt-[3px] pb-1 [&>*]:pointer-events-auto">
                <Button variant="ghost" size="xs" className="px-1.5 text-[13px] text-muted-foreground" onClick={() => setDayOpen(iso)} aria-label={`${more}건 더 보기`}>+{more}</Button>
              </div>
            ),
          ]
        })}
      </div>
    )
  }

  // 모바일: 주간은 날짜별 세로 목록, 월간은 점만 찍고 고른 날의 일정을 아래에 보여 준다
  const mobile = () => mode === 'week' ? (
    <ol className="border-t-2 border-foreground">
      {week.map((d, i) => {
        const iso = toISO(d)
        const list = on(iso)
        return (
          <li key={iso} className={cn('grid grid-cols-[52px_minmax(0,1fr)] gap-3 border-b py-3', iso === now && 'bg-[#fffaf7]')}>
            <div className={cn('text-center leading-tight', i > 4 && 'text-muted-foreground', iso === now && 'text-brand-strong')}>
              <b className="block text-xl font-extrabold">{d.getDate()}</b>
              <span className="text-xs">{DAYS[i]}{iso === now && ' · 오늘'}</span>
            </div>
            <div className="min-w-0 pr-1">
              {list.map((it) => item(it, 'list'))}
              {!list.length && <p className="py-1.5 text-sm text-muted-foreground">일정 없음</p>}
              <button className="mt-0.5 text-[13px] text-muted-foreground hover:text-foreground" onClick={() => setEditing(newEvent({ date: iso, end: iso, allDay: true }))} aria-label={`${dayName(iso)} 일정 등록`}>+ 등록</button>
            </div>
          </li>
        )
      })}
    </ol>
  ) : (
    <div className="border-t-2 border-foreground">
      <div className="grid grid-cols-7">
        {[...DAYS].map((d) => <b key={d} className="py-1.5 text-center text-xs font-medium text-muted-foreground">{d}</b>)}
        {month.map((d) => {
          const iso = toISO(d)
          const list = on(iso)
          const sel = picked === iso
          return (
            <button key={iso} onClick={() => setPicked(iso)} aria-pressed={sel} aria-label={`${dayName(iso)} 일정 ${list.length}건`}
              className={cn('flex h-14 flex-col items-center gap-1 border-t pt-1.5', d.getMonth() !== base.getMonth() && 'text-[#9a9a9a]')}>
              <span className={cn('grid size-7 place-items-center rounded-full text-sm font-semibold', iso === now && 'text-brand-strong', sel && 'bg-foreground text-white', sel && iso === now && 'bg-brand-strong')}>{d.getDate()}</span>
              <span className="flex gap-[3px]">
                {list.slice(0, 4).map((it) => <i key={it.id} className={cn('size-[5px] rounded-full', it.work ? 'border border-foreground/50' : DOT_CLASS[it.kind] ?? DOT_CLASS.기타)} />)}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 border-t pt-3">
        <div className="mb-2 flex items-center justify-between">
          <b>{dayName(picked)}</b>
          <button className="text-[13px] text-muted-foreground hover:text-foreground" onClick={() => setEditing(newEvent({ date: picked, end: picked, allDay: true }))}>+ 등록</button>
        </div>
        {on(picked).map((it) => item(it, 'list'))}
        {!on(picked).length && <p className="py-3 text-sm text-muted-foreground">일정이 없습니다.</p>}
      </div>
    </div>
  )

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label="이전" onClick={() => move(-1)}><ChevronLeft /></Button>
          <strong className="min-w-[172px] text-center text-base" aria-live="polite">{title}</strong>
          <Button variant="outline" size="icon" aria-label="다음" onClick={() => move(1)}><ChevronRight /></Button>
          <Button variant="outline" onClick={() => setBase(new Date())}>오늘</Button>
        </div>
        <ToggleGroup type="single" variant="outline" spacing={0} value={mode} onValueChange={(v) => v && setMode(v)} aria-label="보기 방식">
          <ToggleGroupItem value="week" className="px-3.5 data-[state=on]:font-bold">주간</ToggleGroupItem>
          <ToggleGroupItem value="month" className="px-3.5 data-[state=on]:font-bold">월간</ToggleGroupItem>
        </ToggleGroup>
        <Label className="text-sm font-medium text-foreground/75"><Checkbox checked={showWorks} onCheckedChange={(checked) => setShowWorks(checked === true)} />업무 기한 같이 보기</Label>
        <Button variant="outline" size="lg" className="md:ml-auto" onClick={() => setEditing(newEvent())}>일정 등록</Button>
      </div>

      <div className="hidden md:block">
        <div className="overflow-x-auto border-t-2 border-foreground">
          <div className="min-w-[760px]">
            {mode === 'week' ? (
              <>
                <div className="grid grid-cols-7">
                  {week.map((d, i) => (
                    <b key={i} className={cn('px-2 py-[9px] text-[15px] font-semibold', toISO(d) === now && 'text-brand-strong shadow-[inset_0_-3px_var(--color-brand)]')}>
                      {d.getDate()} <span className="font-normal text-muted-foreground">{DAYS[i]}</span>
                    </b>
                  ))}
                </div>
                <div className="border-b">{weekRow(week, 'week')}</div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-7">{[...DAYS].map((d) => <b key={d} className="p-2 text-[13px] font-medium text-muted-foreground">{d}</b>)}</div>
                {Array.from({ length: weeks }, (_, w) => weekRow(month.slice(w * 7, w * 7 + 7), 'month'))}
              </>
            )}
          </div>
        </div>
      </div>
      <div className="md:hidden">{mobile()}</div>

      <p className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
        {KINDS.map((k) => <span key={k} className="mr-2.5 inline-flex items-center gap-1.5"><i className={cn(LEGEND, KIND_CLASS[k])} />{k}</span>)}
        {showWorks && <span className="mr-2.5 inline-flex items-center gap-1.5"><i className={cn(LEGEND, WORK_CLASS)} />업무 기한</span>}
        <span className="ml-auto hidden md:inline">빈 칸을 누르거나 여러 날을 끌어서 일정을 만들 수 있습니다</span>
      </p>

      {quick && range && (
        <QuickCreate from={range[0]} to={range[1]} x={quick.x} y={quick.y} onClose={closeQuick}
          onMore={(form) => { closeQuick(); setEditing({ ...form, by: me.name }) }} />
      )}
      {dayOpen && (
        <Dialog title={dayName(dayOpen)} onClose={() => setDayOpen(null)}>
          <div>{on(dayOpen).map((i) => item(i, 'list'))}{!on(dayOpen).length && <p className="py-5 text-muted-foreground">일정이 없습니다.</p>}</div>
          <div className="flex flex-wrap gap-2"><Button size="lg" onClick={() => { setEditing(newEvent({ date: dayOpen, end: dayOpen, allDay: true })); setDayOpen(null) }}>일정 등록</Button></div>
        </Dialog>
      )}
      {editing && <EventDialog event={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

// 종일 / 시각 입력. 빠른 등록과 전체 창이 같이 쓴다.
function TimeFields({ form, set, dates = true }) {
  const setStart = (date) => set({ date, end: form.end < date ? date : form.end })
  const time = (key) => (
    <Select aria-label={key === 'startTime' ? '시작 시각' : '종료 시각'} className="w-28 shrink-0" value={form[key]} onChange={(v) => set({ [key]: v })}>
      {TIMES.map((t) => <Option key={t}>{t}</Option>)}
    </Select>
  )
  return (
    <div className="grid gap-3">
      <Label className="w-fit text-sm font-medium"><Checkbox checked={form.allDay} onCheckedChange={(c) => set({ allDay: c === true })} />종일</Label>
      {dates ? (
        <div className="grid gap-2">
          <div className="flex items-center gap-2"><span className="w-8 shrink-0 text-sm text-muted-foreground">시작</span><DatePicker aria-label="시작 날짜" value={form.date} onChange={setStart} />{!form.allDay && time('startTime')}</div>
          <div className="flex items-center gap-2"><span className="w-8 shrink-0 text-sm text-muted-foreground">종료</span><DatePicker aria-label="종료 날짜" min={form.date} value={form.end} onChange={(end) => set({ end })} />{!form.allDay && time('endTime')}</div>
        </div>
      ) : !form.allDay && (
        <div className="flex items-center gap-2">{time('startTime')}<span className="text-muted-foreground">–</span>{time('endTime')}</div>
      )}
    </div>
  )
}
const badTime = (f) => !f.allDay && f.date === f.end && f.endTime <= f.startTime
const toEvent = (f, id, by) => ({
  id, date: f.date, end: f.end < f.date ? f.date : f.end, allDay: f.allDay,
  startTime: f.allDay ? '' : f.startTime, endTime: f.allDay ? '' : f.endTime,
  kind: f.kind, title: f.title.trim(), memo: (f.memo ?? '').trim(), by,
})

// 구글 캘린더처럼 끈 자리에 바로 뜨는 작은 등록 창
function QuickCreate({ from, to, x, y, onClose, onMore }) {
  const { me, updateWithUndo } = useStore()
  const [form, setForm] = useState({ title: '', kind: '회의', date: from, end: to, allDay: true, memo: '', ...nextHour() })
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const save = (e) => {
    e.preventDefault()
    updateWithUndo('일정을 등록했습니다.', (s) => { s.events.push(toEvent(form, uid('e'), me.name)) })
    onClose()
  }
  const left = Math.min(x + 8, window.innerWidth - 336)
  const top = Math.min(y + 8, window.innerHeight - 300)
  return (
    <>
      <div className="fixed inset-0 z-40" onMouseDown={onClose} />
      <form onSubmit={save} onKeyDown={(e) => e.key === 'Escape' && onClose()} style={{ left: Math.max(8, left), top: Math.max(8, top) }}
        className="fixed z-50 grid w-80 gap-3 rounded-xl border bg-popover p-4 text-sm shadow-lg" aria-label="빠른 일정 등록">
        <p className="font-semibold">{from === to ? dayName(from) : `${dayName(from)} – ${dayName(to)}`}</p>
        <Input autoFocus required placeholder="일정 이름" value={form.title} onChange={(e) => set({ title: e.target.value })} />
        <Select aria-label="종류" value={form.kind} onChange={(kind) => set({ kind })}>{KINDS.map((k) => <Option key={k}>{k}</Option>)}</Select>
        <TimeFields form={form} set={set} dates={false} />
        {badTime(form) && <p className="text-xs text-destructive">종료 시각이 시작보다 늦어야 합니다.</p>}
        <div className="flex gap-2">
          <Button disabled={!form.title.trim() || badTime(form)}>저장</Button>
          <Button type="button" variant="ghost" onClick={() => onMore(form)}>자세히</Button>
        </div>
      </form>
    </>
  )
}

function EventDialog({ event, onClose }) {
  const { me, updateWithUndo } = useStore()
  const isNew = !event.id
  const [form, setForm] = useState({ title: '', kind: '회의', memo: '', allDay: true, ...nextHour(), ...event, end: event.end || event.date, startTime: event.startTime || nextHour().startTime, endTime: event.endTime || nextHour().endTime })
  const [asking, setAsking] = useState(false)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const save = (e) => {
    e.preventDefault()
    const next = toEvent(form, event.id ?? uid('e'), form.by || me.name)
    updateWithUndo(isNew ? '일정을 등록했습니다.' : '일정을 저장했습니다.', (s) => { s.events = isNew ? [...s.events, next] : s.events.map((x) => (x.id === next.id ? next : x)) })
    onClose()
  }
  return (
    <Dialog title={isNew ? '일정 등록' : '일정 수정'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        <p className="text-muted-foreground">모든 직원이 함께 보는 일정입니다.{!isNew && form.by ? ` 등록: ${form.by}` : ''}</p>
        <Field label="일정 이름"><Input required value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="CX본부 주간 회의" /></Field>
        <Field label="종류"><Select value={form.kind} onChange={(kind) => set({ kind })}>{KINDS.map((k) => <Option key={k}>{k}</Option>)}</Select></Field>
        <TimeFields form={form} set={set} />
        {badTime(form) && <p className="text-sm text-destructive">같은 날이면 종료 시각이 시작보다 늦어야 합니다.</p>}
        <Field label="메모" hint="선택"><Textarea rows="3" value={form.memo} onChange={(e) => set({ memo: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-2"><Button size="lg" disabled={badTime(form)}>{isNew ? '등록' : '저장'}</Button>
          {!isNew && <ConfirmDelete open={asking} setOpen={setAsking} message="이 일정을 삭제할까요?" label="일정 삭제" onConfirm={() => { updateWithUndo('일정을 삭제했습니다.', (s) => { s.events = s.events.filter((x) => x.id !== event.id) }); onClose() }} />}</div>
      </form>
    </Dialog>
  )
}
