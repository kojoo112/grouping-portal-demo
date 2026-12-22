import { useState } from 'react'
import { BarChart3, CalendarDays, Table2 } from 'lucide-react'
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

// 색은 dataviz 검증기를 통과한 3색 (배송·교환·반품 고정 순서). index.css의 --chart-1~3
const TYPES = ['배송', '교환', '반품']
const config = {
  배송: { label: '배송', color: 'var(--chart-1)' },
  교환: { label: '교환', color: 'var(--chart-2)' },
  반품: { label: '반품', color: 'var(--chart-3)' },
}
const RANGES = [['7', '최근 7일'], ['30', '최근 1개월'], ['90', '최근 3개월']]
const ON = 'bg-[#e6e1fd] font-semibold text-[#3d27b0]'
const md = (iso) => `${iso.slice(5, 7)}.${iso.slice(8)}`
const sum = (rows) => Object.fromEntries(TYPES.map((t) => [t, rows.reduce((n, r) => n + r[t], 0)]))

// 31일 이하는 하루 단위, 그보다 길면 주 단위로 묶는다
function bucket(days) {
  if (days.length <= 31) return { unit: '일', rows: days.map((d) => ({ label: md(d.date), ...sum([d]) })) }
  const rows = []
  // 앞쪽에 남는 7일 미만 자투리는 합계가 작아 보이므로 버리고 온전한 주만 쓴다
  for (let end = days.length; end >= 7; end -= 7) {
    const chunk = days.slice(end - 7, end)
    rows.unshift({ label: `${md(chunk[0].date)}~`, ...sum(chunk) })
  }
  return { unit: '주', rows }
}

export function InquiryStats({ daily }) {
  const first = daily[0].date
  const last = daily.at(-1).date
  const [range, setRange] = useState('7')
  const [custom, setCustom] = useState({ from: daily.at(-14).date, to: last })
  const [asTable, setAsTable] = useState(false)

  const days = range === 'custom' ? daily.filter((d) => d.date >= custom.from && d.date <= custom.to) : daily.slice(-Number(range))
  const { unit, rows } = bucket(days)
  const totals = sum(days)
  const total = TYPES.reduce((n, t) => n + totals[t], 0)
  const pie = TYPES.map((t) => ({ type: t, value: totals[t] }))

  return (
    <Card className="gap-4 rounded-2xl py-5 shadow-sm">
      <CardHeader className="flex flex-wrap items-center gap-3 px-6">
        <CardTitle className="flex items-center gap-2.5 text-lg font-bold">
          <span className="grid size-8 place-items-center rounded-lg bg-[#efecfe] text-[#4b32c3]"><BarChart3 className="size-4" /></span>
          문의 유입 통계
        </CardTitle>
        <CardAction className="ml-auto flex flex-wrap items-center gap-1 rounded-xl bg-muted p-1">
          <ToggleGroup type="single" spacing={1} aria-label="기간" value={range === 'custom' ? '' : range} onValueChange={(v) => v && setRange(v)}>
            {RANGES.map(([v, l]) => (
              <ToggleGroupItem key={v} value={v} className="h-8 rounded-lg px-3.5 text-[13px] data-[state=on]:bg-[#e6e1fd] data-[state=on]:font-semibold data-[state=on]:text-[#3d27b0]">{l}</ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className={cn('h-8 rounded-lg px-3 text-[13px] font-medium', range === 'custom' && ON)}>
                <CalendarDays /> {range === 'custom' ? `${md(custom.from)} – ${md(custom.to)}` : '직접 설정'}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72">
              <p className="mb-3 text-sm font-semibold">기간 직접 설정 <span className="font-normal text-muted-foreground">최근 90일 안에서</span></p>
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">시작
                  <Input type="date" min={first} max={custom.to} value={custom.from} onChange={(e) => { setCustom((c) => ({ ...c, from: e.target.value })); setRange('custom') }} /></label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">끝
                  <Input type="date" min={custom.from} max={last} value={custom.to} onChange={(e) => { setCustom((c) => ({ ...c, to: e.target.value })); setRange('custom') }} /></label>
              </div>
            </PopoverContent>
          </Popover>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-6 border-t px-6 pt-4 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0 xl:border-r xl:pr-6">
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <ul className="flex gap-4 text-[13px] font-medium">{TYPES.map((t) => <li key={t} className="flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: config[t].color }} />{t}</li>)}</ul>
            <p className="ml-auto text-xs text-muted-foreground">{unit === '주' ? '주 단위 합계' : '일 단위'} · 시연용 수치</p>
            <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setAsTable((v) => !v)}>
              <Table2 /> {asTable ? '차트로 보기' : '표로 보기'}
            </Button>
          </div>
          {asTable ? (
            <div className="max-h-[240px] overflow-auto">
              <table className="w-full text-sm tabular-nums">
                <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
                  <tr><th className="py-1.5 text-left font-medium">{unit === '주' ? '주 시작' : '날짜'}</th>{TYPES.map((t) => <th key={t} className="py-1.5 text-right font-medium">{t}</th>)}<th className="py-1.5 text-right font-medium">합계</th></tr>
                </thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.label} className="border-t"><td className="py-1.5">{r.label}</td>{TYPES.map((t) => <td key={t} className="py-1.5 text-right">{r[t].toLocaleString()}</td>)}<td className="py-1.5 text-right font-semibold">{TYPES.reduce((n, t) => n + r[t], 0).toLocaleString()}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : (
            <ChartContainer config={config} className="aspect-auto h-[250px] w-full">
              <LineChart data={rows} margin={{ top: 4, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid vertical horizontal={false} stroke="var(--border)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} minTickGap={16} />
                <YAxis tickLine={false} axisLine={false} width={44} tickCount={4} />
                <ChartTooltip isAnimationActive={false} cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.35 }} content={<ChartTooltipContent indicator="dot" />} />
                {TYPES.map((t) => (
                  <Line key={t} isAnimationActive={false} dataKey={t} type="monotone" stroke={`var(--color-${t})`} strokeWidth={2}
                    dot={rows.length <= 14 ? { r: 4, fill: `var(--color-${t})`, stroke: 'var(--card)', strokeWidth: 2 } : false}
                    activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }} />
                ))}
              </LineChart>
            </ChartContainer>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 xl:pl-2">
          <div className="relative size-[176px]">
            <ChartContainer config={config} className="aspect-square size-full">
              <PieChart>
                <ChartTooltip isAnimationActive={false} content={<ChartTooltipContent nameKey="type" hideLabel />} />
                <Pie isAnimationActive={false} data={pie} dataKey="value" nameKey="type" innerRadius={60} outerRadius={84} startAngle={90} endAngle={-270} stroke="var(--card)" strokeWidth={2}>
                  {pie.map((p) => <Cell key={p.type} fill={`var(--color-${p.type})`} />)}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <span className="text-xs text-muted-foreground">총 문의수</span>
              <strong className="text-2xl font-extrabold tracking-tight tabular-nums">{total.toLocaleString()}건</strong>
            </div>
          </div>
          <ul className="grid gap-3 text-sm tabular-nums">
            {TYPES.map((t) => (
              <li key={t} className="grid grid-cols-[auto_3rem_2.5rem_4.5rem] items-center gap-2">
                <i className="size-2.5 rounded-full" style={{ background: config[t].color }} />
                <span className="font-medium">{t}</span>
                <span className="text-right text-muted-foreground">{total ? Math.round((totals[t] / total) * 100) : 0}%</span>
                <span className="text-right font-semibold">{totals[t].toLocaleString()}건</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
