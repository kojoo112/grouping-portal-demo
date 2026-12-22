import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { CHANNELS, funcsFor, hasCx, hasLogistics } from '../data/flow.js'
import { isManager, ownsBrand, uid, visibleBrands, visibleNotices } from '../domain.js'
import { useStore } from '../store.jsx'
import { won } from '../ui/format.js'
import Flat from '../ui/Flat.jsx'
import { PersonSelect } from '../ui/parts.jsx'
import BrandPanel from './BrandPanel.jsx'
import ProductPanel from './ProductPanel.jsx'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

// 섹션 제목 줄: 제목, 설명, 오른쪽 끝 버튼
const SECTION = 'mb-13'
const HEAD = 'mb-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5'
const H2 = 'text-xl font-extrabold tracking-tight'
const DESC = 'order-3 w-full text-sm text-muted-foreground md:order-none md:w-auto'

export default function BrandPage() {
  const { state, me, updateWithUndo } = useStore()
  const { id } = useParams()
  const [editing, setEditing] = useState(false)
  const brand = visibleBrands(state, me).find((b) => b.id === id)
  if (!brand) return <Navigate to="/brands" replace />

  const manager = isManager(me)
  const editable = ownsBrand(me, brand)
  const open = state.works.filter((w) => w.brandId === brand.id && !w.done).length
  const notices = visibleNotices(state, me).filter((n) => n.brandId === brand.id)
  const assign = (func, personId) => updateWithUndo(`${func} 담당자를 바꿨습니다. 진행 중인 업무에도 적용됩니다.`, (s) => { s.brands.find((b) => b.id === brand.id).owners[func] = personId })
  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-16 md:px-11 md:pt-8 md:pb-20" key={brand.id}>
      <Link to="/brands" className="text-sm text-muted-foreground hover:text-foreground hover:underline">업체 목록</Link>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-x-12 gap-y-6">
        <div className="mr-auto"><h1 className="text-3xl font-extrabold tracking-tight md:text-[34px]">{brand.name}</h1><p className="font-semibold text-foreground/75">{brand.service}</p></div>
        <dl className="flex flex-wrap gap-x-8 gap-y-3.5">
          <div><dt className="text-[13px] text-muted-foreground">상품군</dt><dd className="font-semibold">{brand.category}</dd></div>
          <div><dt className="text-[13px] text-muted-foreground">업체 담당</dt><dd className="font-semibold">{brand.contact || '미입력'}<br />{brand.phone}</dd></div>
          {hasLogistics(brand.service) && <div><dt className="text-[13px] text-muted-foreground">센터</dt><dd className="font-semibold">{brand.center || '미정'}</dd></div>}
          <div><dt className="text-[13px] text-muted-foreground">진행 중 업무</dt><dd className="font-semibold"><Link to="/work" state={{ query: brand.name }} className="underline underline-offset-2 hover:text-brand-strong">{open}건</Link></dd></div>
        </dl>
        {manager && <Button variant="outline" size="lg" onClick={() => setEditing(true)}>업체 정보 수정</Button>}
      </div>
      <div className="mt-7 mb-11 flex flex-wrap gap-x-10 gap-y-3.5 border-y py-4">
        {funcsFor(brand.service).map((f) => {
          const p = state.people.find((x) => x.id === brand.owners[f])
          return <div key={f} className="flex items-center gap-3"><span className="whitespace-nowrap text-muted-foreground">{f} 담당</span>{manager ? <PersonSelect func={f} label={`${brand.name} ${f} 담당자`} value={brand.owners[f]} onChange={(pid) => assign(f, pid)} empty="지정 필요" className="w-40 [&_select]:font-semibold" /> : <b className={cn(!p && 'font-bold text-brand-strong')}>{p?.name ?? '지정 필요'}</b>}</div>
        })}
      </div>
      {notices.length > 0 && <section className={SECTION}><div className={HEAD}><h2 className={H2}>이 업체 공지</h2></div><ul>{notices.slice(0, 3).map((n) => <li key={n.id} className="flex flex-wrap items-baseline gap-3 border-t py-2.5 last:border-b md:flex-nowrap"><Link to="/notices" state={{ open: n.id }} className="hover:underline">{n.title}</Link><time className="ml-auto text-[13px] whitespace-nowrap text-muted-foreground">{Number(n.at.slice(5, 7))}.{Number(n.at.slice(8, 10))}</time></li>)}</ul></section>}
      <fieldset disabled={!editable} className="group min-w-0">
        <Channels brand={brand} />
      </fieldset>
      {hasCx(brand.service) && brand.templates.length > 0 && <Templates brand={brand} />}
      <Products brand={brand} editable={editable} />
      {editing && <BrandPanel brand={brand} onClose={() => setEditing(false)} />}
    </main>
  )
}

const COLS = [['name', '채널'], ['returnFee', '반품비'], ['exchangeFee', '교환비'], ['cutoff', '출고 마감'], ['note', '주의할 점']]
const WIDTH = { name: 'w-[19%]', returnFee: 'w-[13%]', exchangeFee: 'w-[13%]', cutoff: 'w-[13%]', note: '' }
const blank = () => ({ id: uid('c'), name: '', returnFee: '', exchangeFee: '', cutoff: '', note: '' })

function Channels({ brand }) {
  const { update, updateWithUndo } = useStore()
  const find = (s) => s.brands.find((b) => b.id === brand.id).channels
  const focus = (r, c) => document.getElementById(`cell-${r}-${c}`)?.focus()

  const onKeyDown = (e, r, c) => {
    if (e.nativeEvent.isComposing) return
    const move = { ArrowUp: -1, ArrowDown: 1, Enter: 1 }[e.key]
    if (!move) return
    e.preventDefault()
    focus(r + move, c)
  }
  // 구글 시트에서 여러 칸을 복사해 오면 현재 칸부터 채운다
  const onPaste = (e, r, c) => {
    const text = e.clipboardData.getData('text/plain').replace(/\r/g, '').replace(/\n$/, '')
    if (!/[\t\n]/.test(text)) return
    e.preventDefault()
    const rows = text.split('\n').map((l) => l.split('\t'))
    updateWithUndo(`${rows.length}행을 붙여넣었습니다.`, (s) => {
      const list = find(s)
      rows.forEach((cells, i) => {
        if (!list[r + i]) list[r + i] = blank()
        cells.forEach((v, j) => { if (COLS[c + j]) list[r + i][COLS[c + j][0]] = v.trim() })
      })
    })
  }
  return (
    <section className={SECTION}>
      <div className={HEAD}><h2 className={H2}>채널별 운영 기준</h2><p className={DESC}>칸을 눌러 바로 고치세요. 구글 시트에서 복사한 표도 붙여넣을 수 있습니다.</p>
        <Button variant="outline" size="lg" className="ml-auto group-disabled:invisible" onClick={() => { update((s) => { find(s).push(blank()) }); setTimeout(() => focus(brand.channels.length, 0), 50) }}>채널 추가</Button></div>
      <div className="border-t-2 border-foreground">
        <Table className="min-w-[800px] table-fixed border-collapse text-[15px]">
          <TableHeader className="[&_tr]:border-b-0"><TableRow className="hover:bg-transparent">{COLS.map(([k, l]) => <TableHead key={k} className={cn('h-auto px-[11px] py-2 text-[13px] font-medium text-muted-foreground', WIDTH[k])}>{l}</TableHead>)}<TableHead className="h-auto w-[62px] px-0 py-2"><span className="sr-only">삭제</span></TableHead></TableRow></TableHeader>
          <TableBody className="[&_tr:last-child]:border-y">
            {brand.channels.map((row, r) => (
              <TableRow key={row.id} className="border-t border-b-0 hover:bg-transparent">
                {COLS.map(([k, l], c) => (
                  <TableCell key={k} className="p-0"><input id={`cell-${r}-${c}`} aria-label={`${row.name || '새 채널'} ${l}`} list={k === 'name' ? 'channels' : undefined} value={row[k]}
                    className={cn('w-full bg-transparent px-[11px] py-3 outline-none hover:bg-muted focus:bg-background focus:ring-1 focus:ring-foreground focus:ring-inset disabled:cursor-default disabled:hover:bg-transparent', c === 0 && 'font-bold')}
                    onChange={(e) => { const v = e.target.value; update((s) => { find(s)[r][k] = v }) }} onKeyDown={(e) => onKeyDown(e, r, c)} onPaste={(e) => onPaste(e, r, c)} /></TableCell>
                ))}
                <TableCell className="p-0 text-center"><Button variant="ghost" size="sm" className="text-muted-foreground group-disabled:invisible" aria-label={`${row.name || '빈 채널'} 삭제`} onClick={() => updateWithUndo(`${row.name || '빈 행'}을(를) 삭제했습니다.`, (s) => { find(s).splice(r, 1) })}>삭제</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!brand.channels.length && <p className="py-5 text-muted-foreground">등록된 채널이 없습니다. 채널을 추가하면 상담 답변에 기준이 채워집니다.</p>}
      </div>
      <datalist id="channels">{CHANNELS.map((c) => <option key={c} value={c} />)}</datalist>
    </section>
  )
}

// 눌린 선택지는 검게 채운다
const CHOICE = 'font-medium aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:font-bold aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background'

function Templates({ brand }) {
  const { notify } = useStore()
  const [channelId, setChannelId] = useState(brand.channels[0]?.id)
  const [templateId, setTemplateId] = useState(brand.templates[0].id)
  const channel = brand.channels.find((c) => c.id === channelId) ?? brand.channels[0]
  if (!channel) return null
  const values = { 브랜드: brand.name, 채널: channel.name, 반품비: channel.returnFee, 교환비: channel.exchangeFee, 마감: channel.cutoff }
  const body = brand.templates.find((t) => t.id === templateId).body.replace(/\{(.+?)\}/g, (_, k) => values[k] || `(${k} 미입력)`)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body)
      notify('답변을 복사했습니다.')
    } catch {
      notify('복사하지 못했습니다. 답변을 직접 선택해 복사해 주세요.')
    }
  }
  return (
    <section className={SECTION}>
      <div className={HEAD}><h2 className={H2}>상담 답변</h2><p className={DESC}>고른 채널의 기준이 답변에 채워집니다.</p></div>
      <div className="grid gap-3.5 border-t-2 border-foreground pt-4.5 md:grid-cols-2 md:gap-9">
        <div>
          <div className="mb-3.5 flex flex-wrap gap-1.5" role="group" aria-label="채널">{brand.channels.filter((c) => c.name).map((c) => <Button key={c.id} variant="outline" size="lg" className={CHOICE} aria-pressed={c.id === channel.id} onClick={() => setChannelId(c.id)}>{c.name}</Button>)}</div>
          <div className="mb-3.5 flex flex-wrap gap-1.5" role="group" aria-label="답변 종류">{brand.templates.map((t) => <Button key={t.id} variant="outline" size="lg" className={CHOICE} aria-pressed={t.id === templateId} onClick={() => setTemplateId(t.id)}>{t.title}</Button>)}</div>
          {channel.note && <p className="text-sm"><b className="mr-1.5">{channel.name}</b> {channel.note}</p>}
        </div>
        <div className="rounded-lg bg-muted px-5.5 py-5"><p className="mb-4 whitespace-pre-line">{body}</p><Button size="lg" onClick={copy}>답변 복사</Button></div>
      </div>
    </section>
  )
}

function Products({ brand, editable }) {
  const [editing, setEditing] = useState(null)
  return (
    <section className={SECTION}>
      <div className={HEAD}><h2 className={H2}>상품 <span className="text-brand-strong">{brand.products.length}</span></h2>{editable && <Button variant="outline" size="lg" className="ml-auto" onClick={() => setEditing({})}>상품 등록</Button>}</div>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
        {brand.products.map((p) => (
          <li key={p.id}><button disabled={!editable} onClick={() => setEditing(p)} className="group/product block w-full rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer">
            <Flat product={p} />
            <strong className="mt-2.5 block group-hover/product:underline">{p.name}</strong><span className="block">{won(p.price)}</span><small className="block text-sm text-muted-foreground">{p.options}</small>
            {hasLogistics(brand.service) && <small className="block text-sm text-muted-foreground">검품 기준 {p.qc.length}개</small>}
          </button></li>
        ))}
      </ul>
      {!brand.products.length && <p className="py-5 text-muted-foreground">등록된 상품이 없습니다.</p>}
      {editing && <ProductPanel brand={brand} product={editing} onClose={() => setEditing(null)} />}
    </section>
  )
}
