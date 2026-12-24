import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, fromISO, mondayOf, today, toISO } from '../domain.js'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

const DAYS = '월화수목금토일'
const text = (iso) => {
  const d = fromISO(iso)
  const year = d.getFullYear() === new Date().getFullYear() ? '' : `${d.getFullYear()}년 `
  return `${year}${d.getMonth() + 1}월 ${d.getDate()}일 (${DAYS[(d.getDay() + 6) % 7]})`
}

// 폼에서 날짜 하나를 고르는 칸. 값은 'YYYY-MM-DD', 비어 있으면 ''.
export default function DatePicker({ value, onChange, min, max, clearable, className, 'aria-label': label }) {
  const [open, setOpen] = useState(false)
  const pick = (iso) => { setOpen(false); if (iso !== value) onChange(iso) }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`${label} ${value ? text(value) : '선택 안 함'}`} data-date={value}
          className={cn('flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-background px-2.5 text-left text-sm font-normal outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50', className)}>
          <span className={cn('truncate', !value && 'text-muted-foreground')}>{value ? text(value) : '날짜 선택'}</span><CalendarDays className="size-4 flex-none text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[284px] gap-0 p-3" onOpenAutoFocus={(e) => { e.preventDefault(); e.currentTarget.querySelector('[data-cursor]')?.focus() }}>
        <Month value={value} min={min} max={max} onPick={pick} />
        <div className="mt-2 flex justify-between border-t pt-2">
          <Button type="button" variant="ghost" size="sm" disabled={(min && today() < min) || (max && today() > max)} onClick={() => pick(today())}>오늘</Button>
          {clearable && value && <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => pick('')}>지우기</Button>}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function Month({ value, min, max, onPick }) {
  const now = today()
  const fits = (iso) => (!min || iso >= min) && (!max || iso <= max)
  // 처음 열면 고른 날짜(없으면 오늘)에 초점을 둔다. 화살표 키로 하루·한 주씩 움직인다.
  const [cursor, setCursor] = useState(() => value || (fits(now) ? now : min || max))
  const [jump, setJump] = useState(null) // 연도·월 고르기: 가운데에 보이는 연도
  const grid = useRef(null)
  const byKey = useRef(false)
  useEffect(() => { if (byKey.current) grid.current.querySelector('[data-cursor]')?.focus(); byKey.current = false }, [cursor])
  const base = fromISO(cursor)
  const first = mondayOf(new Date(base.getFullYear(), base.getMonth(), 1))
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i)) // 늘 6주라 달을 넘겨도 높이가 같다
  const go = (y, m) => setCursor(toISO(new Date(y, m, Math.min(base.getDate(), new Date(y, m + 1, 0).getDate()))))
  const turn = (n) => go(base.getFullYear(), base.getMonth() + n)
  // 고를 수 있는 날이 하루도 없는 달과 연도는 막는다
  const has = (from, to) => (!min || toISO(to) >= min) && (!max || toISO(from) <= max)
  const onKeyDown = (e) => {
    byKey.current = /^(Arrow|Page)/.test(e.key)
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
    if (step) { e.preventDefault(); setCursor(toISO(addDays(base, step))) }
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); turn(e.key === 'PageUp' ? -1 : 1) }
  }
  if (jump !== null) {
    const cell = 'h-9 rounded-lg text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30 aria-pressed:bg-brand-strong aria-pressed:font-bold aria-pressed:text-white'
    return (
      <div className="min-h-[284px]">
        <div className="mb-2 flex items-center justify-between">
          <b className="pl-2 text-[15px]">연도와 월</b>
          <span className="flex"><Button type="button" variant="ghost" size="icon-sm" aria-label="이전 연도들" onClick={() => setJump(jump - 5)}><ChevronLeft /></Button><Button type="button" variant="ghost" size="icon-sm" aria-label="다음 연도들" onClick={() => setJump(jump + 5)}><ChevronRight /></Button></span>
        </div>
        <div className="grid grid-cols-5 gap-1 border-b pb-3" role="group" aria-label="연도">
          {[-2, -1, 0, 1, 2].map((n) => { const y = jump + n; return <button key={y} type="button" className={cell} aria-pressed={y === base.getFullYear()} disabled={!has(new Date(y, 0, 1), new Date(y, 11, 31))} onClick={() => go(y, base.getMonth())}>{y}</button> })}
        </div>
        <div className="grid grid-cols-3 gap-1 pt-3" role="group" aria-label="월">
          {Array.from({ length: 12 }, (_, m) => <button key={m} type="button" className={cell} aria-pressed={m === base.getMonth()} disabled={!has(new Date(base.getFullYear(), m, 1), new Date(base.getFullYear(), m + 1, 0))} onClick={() => { go(base.getFullYear(), m); setJump(null) }}>{m + 1}월</button>)}
        </div>
      </div>
    )
  }
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className="flex items-center gap-1 rounded-md px-2 py-1 text-[15px] font-bold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${base.getFullYear()}년 ${base.getMonth() + 1}월, 연도와 월 고르기`} onClick={() => setJump(base.getFullYear())}>{base.getFullYear()}년 {base.getMonth() + 1}월<ChevronDown className="size-4 text-muted-foreground" /></button>
        <span className="flex"><Button type="button" variant="ghost" size="icon-sm" aria-label="이전 달" onClick={() => turn(-1)}><ChevronLeft /></Button><Button type="button" variant="ghost" size="icon-sm" aria-label="다음 달" onClick={() => turn(1)}><ChevronRight /></Button></span>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-muted-foreground" aria-hidden="true">{[...DAYS].map((d) => <span key={d} className="py-1.5">{d}</span>)}</div>
      <div ref={grid} className="grid grid-cols-7 justify-items-center gap-y-0.5" onKeyDown={onKeyDown}>
        {days.map((d) => {
          const iso = toISO(d)
          return (
            <button key={iso} type="button" tabIndex={iso === cursor ? 0 : -1} data-cursor={iso === cursor || undefined} disabled={!fits(iso)} aria-label={text(iso)} aria-pressed={iso === value} aria-current={iso === now ? 'date' : undefined} onClick={() => onPick(iso)}
              className={cn('grid size-9 place-items-center rounded-full text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30',
                d.getMonth() !== base.getMonth() && 'text-muted-foreground/60', iso === now && 'font-bold text-brand-strong', iso === value && 'bg-brand-strong font-bold text-white hover:bg-brand-strong')}>{d.getDate()}</button>
          )
        })}
      </div>
    </div>
  )
}
