import { useState } from 'react'
import { Download } from 'lucide-react'
import { TYPES } from '../data/flow.js'
import { addDays, clientWorks, isLate, toISO, today, visibleBrands, visibleWorks } from '../domain.js'
import { downloadCsv } from '../files.js'
import { useStore } from '../store.jsx'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const RANGES = [['7', '최근 7일'], ['30', '최근 1개월'], ['90', '최근 3개월']]
const hoursLabel = (h) => (h == null ? '-' : h < 24 ? `${Math.round(h)}시간` : `${(h / 24).toFixed(1)}일`)
const average = (rows) => (rows.length ? rows.reduce((n, r) => n + r.hours, 0) / rows.length : null)

// 직원은 담당 업체를, 고객사는 자기 업체만 본다
export default function StatsPage() {
  const { state, me, client, side, stats } = useStore()
  const [range, setRange] = useState('30')
  const staff = side === 'staff'
  const brands = staff ? visibleBrands(state, me) : state.brands.filter((b) => b.id === client.brandId)
  const works = staff ? visibleWorks(state, me) : clientWorks(state, client)
  const ids = new Set(brands.map((b) => b.id))
  const from = toISO(addDays(new Date(), 1 - Number(range)))
  const finished = works.filter((w) => w.done && w.result !== '요청 취소').map((w) => {
    const end = new Date(w.logs.at(-1)?.at ?? w.createdAt)
    return { brandId: w.brandId, type: w.type, doneOn: toISO(end), hours: Math.max(0, (end - new Date(w.createdAt)) / 3600000) }
  })
  const rows = [...stats.past.filter((r) => ids.has(r.brandId)), ...finished].filter((r) => r.doneOn >= from && r.doneOn <= today())
  const open = works.filter((w) => !w.done)
  const group = (list) => list.map(([key, label, test]) => { const r = rows.filter(test); return { key, label, count: r.length, hours: average(r) } }).filter((r) => r.count).toSorted((a, b) => b.count - a.count)
  const byBrand = group(brands.map((b) => [b.id, b.name, (r) => r.brandId === b.id]))
  const byType = group(TYPES.map((t) => [t, t, (r) => r.type === t]))
  const save = () => downloadCsv(`그루핑_통계_${today()}.csv`, [
    ['구분', '이름', '완료 건수', '평균 처리 시간(시간)'],
    ...(staff ? byBrand.map((r) => ['업체', r.label, r.count, r.hours.toFixed(1)]) : []), ...byType.map((r) => ['유형', r.label, r.count, r.hours.toFixed(1)]),
  ])
  const tiles = [['완료한 업무', `${rows.length}건`], ['평균 처리 시간', hoursLabel(average(rows))], ['지금 진행 중', `${open.length}건`], ['기한 지남', `${open.filter(isLate).length}건`]]
  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-extrabold tracking-tight">{staff ? '업무 통계' : '처리 현황'}</h1>
        <ToggleGroup type="single" spacing={1} aria-label="기간" value={range} onValueChange={(v) => v && setRange(v)} className="rounded-lg bg-muted p-1">
          {RANGES.map(([v, l]) => <ToggleGroupItem key={v} value={v} className="h-8 px-3 text-[13px] data-[state=on]:bg-background data-[state=on]:font-bold data-[state=on]:shadow-sm">{l}</ToggleGroupItem>)}
        </ToggleGroup>
        <Button variant="outline" className="h-9" disabled={!rows.length} onClick={save}><Download /> 엑셀 파일로 받기</Button>
      </div>
      <dl className="mb-11 grid grid-cols-2 border-t-2 border-b border-t-foreground md:grid-cols-4">
        {tiles.map(([l, v]) => <div key={l} className="border-l px-3.5 py-4 max-md:odd:border-l-0 max-md:odd:pl-0 max-md:nth-[n+3]:border-t md:px-5 md:first:border-l-0 md:first:pl-0"><dt className="text-sm text-foreground/75">{l}</dt><dd className="text-[28px] leading-tight font-extrabold tracking-tight md:text-[34px]">{v}</dd></div>)}
      </dl>
      <div className={staff ? 'grid gap-11 lg:grid-cols-2 lg:gap-13' : 'max-w-[720px]'}>
        {staff && <Bars title="업체별" rows={byBrand} />}
        <Bars title="유형별" rows={byType} />
      </div>
      <p className="mt-8 text-sm text-muted-foreground">지난 기록은 시연용 가상 수치입니다. 이 데모에서 완료한 업무는 실제로 더해집니다.</p>
    </main>
  )
}

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <section>
      <h2 className="mb-3 text-lg font-extrabold">{title}</h2>
      <table className="w-full border-t-2 border-foreground">
        <thead><tr className="text-left text-[13px] text-muted-foreground [&_th]:py-2 [&_th]:font-medium"><th className="w-[84px]">이름</th><th>완료 건수</th><th className="w-[96px] text-right">평균 처리</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.key} className="border-t last:border-b"><th scope="row" className="py-2.5 pr-2 text-left font-semibold">{r.label}</th>
            <td><span className="flex items-center gap-2.5 pr-12"><i className="h-3 min-w-1 rounded-r-[4px] bg-chart-1" style={{ width: `${(r.count / max) * 100}%` }} /><b className="-mr-12 w-9">{r.count}</b></span></td>
            <td className="text-right">{hoursLabel(r.hours)}</td></tr>
        ))}</tbody>
      </table>
      {!rows.length && <p className="py-5 text-muted-foreground">이 기간에 완료한 업무가 없습니다.</p>}
    </section>
  )
}
