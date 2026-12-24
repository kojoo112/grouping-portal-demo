import { useState } from 'react'
import { Link } from 'react-router-dom'
import { assigneeOf, statusOf, visibleBrands, visibleWorks } from '../domain.js'
import { useStore } from '../store.jsx'
import { BrandSelect, Option, Select } from '../ui/parts.jsx'
import WorkTable, { ExportButton } from '../ui/WorkTable.jsx'
import { Input } from '@/components/ui/input'

const STATUSES = ['접수', '처리 중', '업체 답변 대기', '소비자 답변 대기', '완료']

export default function WorkTablePage() {
  const { state, me } = useStore()
  const [query, setQuery] = useState('')
  const [brandId, setBrandId] = useState('')
  const [status, setStatus] = useState('')
  const list = visibleWorks(state, me)
    .filter((w) => (!brandId || w.brandId === brandId) && (!status || statusOf(w) === status))
    .filter((w) => [w.title, w.body, w.channel, w.type, w.result, state.brands.find((b) => b.id === w.brandId)?.name, assigneeOf(state, w)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .toSorted((a, b) => Number(a.done) - Number(b.done) || new Date(b.createdAt) - new Date(a.createdAt))
  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <Link to="/work" className="text-sm text-muted-foreground hover:text-foreground hover:underline">업무로 돌아가기</Link>
      <h1 className="mt-1 mb-5 text-2xl font-extrabold tracking-tight">업무 표 <span className="text-brand-strong">{list.length}</span></h1>
      <div className="mb-3.5 grid grid-cols-2 gap-1.5 md:grid-cols-[minmax(0,320px)_150px_170px_1fr]">
        <Input type="search" className="h-9 max-md:col-span-2" aria-label="업무 검색" placeholder="제목, 내용, 채널, 담당자" value={query} onChange={(e) => setQuery(e.target.value)} />
        <BrandSelect brands={visibleBrands(state, me)} value={brandId} onChange={setBrandId} empty="모든 업체" />
        <Select aria-label="상태" value={status} onChange={setStatus}><Option value="">모든 상태</Option>{STATUSES.map((s) => <Option key={s}>{s}</Option>)}</Select>
        <div className="flex justify-end max-md:col-span-2"><ExportButton works={list} /></div>
      </div>
      <WorkTable works={list} />
      {!list.length && <p className="py-5 text-muted-foreground">조건에 맞는 업무가 없습니다.</p>}
    </main>
  )
}
