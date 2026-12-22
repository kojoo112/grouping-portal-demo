import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { byDue, isDueToday, isLate, openWorksOf, ownedBrands, personFunc, stageOf, stalledDays } from '../domain.js'
import { useStore } from '../store.jsx'
import { Due, MiniRelay, Reassign } from './parts.jsx'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

const head = 'h-auto py-2.5 pr-3 pl-0 text-[13px] font-medium text-muted-foreground'
const cell = 'py-3.5 pr-3 pl-0 text-[15px] whitespace-normal'
const num = 'pr-6 text-right tabular-nums'

// 처리 건수 순위가 아니라 어디서 막혔는지를 보여 준다
export default function StatusTable({ people, onEdit }) {
  const { state } = useStore()
  const [open, setOpen] = useState(null)
  const cols = onEdit ? 7 : 6
  return (
    <div className="border-t-2 border-foreground">
      <Table className="min-w-[860px]">
        <TableHeader><TableRow className="hover:bg-transparent"><TableHead className={head}>직원</TableHead><TableHead className={head}>담당 업체</TableHead><TableHead className={cn(head, num)}>진행</TableHead><TableHead className={cn(head, num)}>오늘 마감</TableHead><TableHead className={cn(head, num)}>기한 지남</TableHead><TableHead className={head}>지금 하는 일</TableHead>{onEdit && <TableHead className={head}><span className="sr-only">수정</span></TableHead>}</TableRow></TableHeader>
        <TableBody>
          {people.map((p) => {
            const works = openWorksOf(state, p.id).toSorted(byDue)
            const top = works[0]
            const late = works.filter(isLate).length
            const stuck = Math.max(0, ...works.map(stalledDays))
            return (
              <Fragment key={p.id}>
                <TableRow className={cn(open === p.id && 'border-b-0')}>
                  <TableHead scope="row" className={cn(cell, 'h-auto font-normal')}><button className="text-left before:inline-block before:w-4 before:content-['›'] aria-expanded:before:content-['⌄']" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}><b className="text-base">{p.name}</b> <span className="text-muted-foreground">{personFunc(state, p) || p.title}</span></button></TableHead>
                  <TableCell className={cell}>{ownedBrands(state, p.id).map((b) => b.name).join(', ') || '없음'}</TableCell>
                  <TableCell className={cn(cell, num)}>{works.length}</TableCell><TableCell className={cn(cell, num)}>{works.filter(isDueToday).length}</TableCell><TableCell className={cn(cell, num, late && 'font-bold text-brand-strong')}>{late}</TableCell>
                  <TableCell className={cell}>{top ? <>{top.title}{stuck >= 2 && <b className="font-bold text-brand-strong"> · {stuck}일째 멈춘 업무 있음</b>}</> : <span className="text-muted-foreground">맡은 업무 없음</span>}</TableCell>
                  {onEdit && <TableCell className={cell}><Button variant="ghost" size="sm" aria-label={`${p.name} 정보 수정`} onClick={() => onEdit(p)}>수정</Button></TableCell>}
                </TableRow>
                {open === p.id && (
                  <TableRow className="hover:bg-transparent"><TableCell colSpan={cols} className="p-0 pb-3.5 whitespace-normal md:pl-4">
                    {works.map((w) => (
                      <div key={w.id} className="mb-0.5 grid grid-cols-[minmax(0,1fr)_230px_80px_150px] items-center gap-3.5 bg-muted px-3.5 py-2 text-sm">
                        <Link to={`/work/${w.id}`} className="no-underline hover:underline"><b>{w.channel || '채널 없음'}</b> {w.title}</Link>
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-foreground/75"><MiniRelay work={w} />{stageOf(w).label}{stalledDays(w) >= 2 && <b className="font-bold text-brand-strong">{stalledDays(w)}일째 멈춤</b>}</span>
                        <Due work={w} /><Reassign work={w} />
                      </div>
                    ))}
                    {!works.length && <p className="py-5 text-muted-foreground">진행 중인 업무가 없습니다.</p>}
                  </TableCell></TableRow>
                )}
              </Fragment>
            )
          })}
        </TableBody>
      </Table>
      {!people.length && <p className="py-5 text-muted-foreground">직원이 없습니다.</p>}
    </div>
  )
}
