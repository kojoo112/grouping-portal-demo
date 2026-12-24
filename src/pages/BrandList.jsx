import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FUNCS, funcsFor } from '../data/flow.js'
import { isManager, visibleBrands } from '../domain.js'
import { useStore } from '../store.jsx'
import BrandLogo from '../ui/BrandLogo.jsx'
import BrandPanel from './BrandPanel.jsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const HEAD = 'h-auto py-2.5 pr-3 pl-0 text-[13px] font-medium text-muted-foreground'
const CELL = 'py-3 pr-3 pl-0'

export default function BrandList() {
  const { state, me } = useStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const manager = isManager(me)
  const all = visibleBrands(state, me)
  const nameOf = (id) => state.people.find((p) => p.id === id)?.name
  const list = all.filter((b) => [b.name, b.service, b.category, ...b.channels.map((c) => c.name), ...Object.values(b.owners).map(nameOf)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-5 flex flex-wrap items-center gap-x-3.5 gap-y-2.5"><h1 className="mr-2 text-2xl font-extrabold tracking-tight">{manager ? '업체' : '담당 업체'}</h1>
        <Input type="search" aria-label="업체 검색" placeholder="업체, 채널, 담당자" value={query} onChange={(e) => setQuery(e.target.value)} className="order-5 h-9 w-full md:order-none md:w-[260px]" />
        <Button size="lg" className="ml-auto" onClick={() => setAdding(true)}>업체 등록</Button></div>
      <div className="border-t-2 border-foreground">
        <Table className="min-w-[860px] text-[15px]">
          <TableHeader className="[&_tr]:border-b-0"><TableRow className="hover:bg-transparent"><TableHead className={HEAD}>업체</TableHead><TableHead className={HEAD}>맡은 일</TableHead>{FUNCS.map((f) => <TableHead key={f} className={HEAD}>{f} 담당</TableHead>)}<TableHead className={HEAD}>판매 채널</TableHead><TableHead className={`${HEAD} pr-6 text-right`}>진행 중</TableHead></TableRow></TableHeader>
          <TableBody className="[&_tr:last-child]:border-y">
            {list.map((b) => (
              <TableRow key={b.id} className="cursor-pointer border-t border-b-0 hover:bg-muted/60" onClick={(e) => { if (!e.target.closest('a') && !window.getSelection().toString()) navigate(`/brands/${b.id}`) }}>
                <TableHead scope="row" className={`${CELL} h-auto font-normal`}><div className="flex items-center gap-3"><BrandLogo brand={b} /><div><Link to={`/brands/${b.id}`} className="text-base font-bold hover:underline">{b.name}</Link><small className="block text-sm text-muted-foreground">{b.category}</small></div></div></TableHead>
                <TableCell className={CELL}>{b.service}</TableCell>
                {FUNCS.map((f) => <TableCell key={f} className={CELL}>{!funcsFor(b.service).includes(f) ? <span className="text-muted-foreground">해당 없음</span> : nameOf(b.owners[f]) ?? <b className="font-bold text-brand-strong">지정 필요</b>}</TableCell>)}
                <TableCell className={`${CELL} whitespace-normal`}>{b.channels.slice(0, 3).map((c) => c.name).join(', ')}{b.channels.length > 3 && ` 외 ${b.channels.length - 3}`}</TableCell>
                <TableCell className={`${CELL} pr-6 text-right`}>{state.works.filter((w) => w.brandId === b.id && !w.done).length}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!list.length && <p className="py-5 text-muted-foreground">{query ? '검색 결과가 없습니다.' : manager ? '등록된 업체가 없습니다. 첫 업체를 등록해 주세요.' : '담당 업체가 없습니다. 업체를 등록하거나 담당자로 지정되면 여기에 보입니다.'}</p>}
      </div>
      {adding && <BrandPanel onClose={() => setAdding(false)} />}
    </main>
  )
}
