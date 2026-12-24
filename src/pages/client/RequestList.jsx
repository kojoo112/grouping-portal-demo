import { useState } from 'react'
import { assigneeOf, clientWorks } from '../../domain.js'
import { useStore } from '../../store.jsx'
import { Option, Select } from '../../ui/parts.jsx'
import WorkTable, { ExportButton } from '../../ui/WorkTable.jsx'
import RequestForm from './RequestForm.jsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function RequestList() {
  const { state, client, brands } = useStore()
  const [adding, setAdding] = useState(false)
  const [tab, setTab] = useState('open')
  const [query, setQuery] = useState('')
  const [owner, setOwner] = useState('')
  const all = clientWorks(state, client).toSorted((a, b) => Number(!!b.ask && !b.done) - Number(!!a.ask && !a.done) || new Date(b.createdAt) - new Date(a.createdAt))
  const groups = { open: all.filter((w) => !w.done), ask: all.filter((w) => w.ask && !w.done), done: all.filter((w) => w.done), all }
  const list = groups[tab]
    .filter((w) => !owner || w.requesterId === client.id)
    .filter((w) => [w.title, w.body, w.channel, w.type, w.result, assigneeOf(state, w)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div><p className="text-muted-foreground">{brands.find((b) => b.id === client.brandId)?.name}</p>
          <h1 className="text-[22px] font-extrabold tracking-tight text-balance md:text-[28px]">{groups.ask.length ? `답변을 기다리는 요청이 ${groups.ask.length}건 있습니다` : `진행 중인 요청 ${groups.open.length}건`}</h1></div>
        <Button size="lg" onClick={() => setAdding(true)}>새 요청</Button>
      </div>
      <Tabs value={tab} onValueChange={setTab} className="mb-3">
        <TabsList variant="line" aria-label="요청 구분">{[['open', '진행 중'], ['ask', '답변 필요'], ['done', '완료'], ['all', '전체']].map(([k, l]) => <TabsTrigger key={k} value={k}>{l} <b className="text-brand-strong">{groups[k].length}</b></TabsTrigger>)}</TabsList>
      </Tabs>
      <div className="mb-3.5 grid grid-cols-2 gap-1.5 md:grid-cols-[minmax(0,360px)_170px_1fr]">
        <Input type="search" className="h-9 max-md:col-span-2" aria-label="요청 검색" placeholder="제목, 내용, 채널, 담당자" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select aria-label="요청한 사람" value={owner} onChange={setOwner}><Option value="">우리 회사 전체</Option><Option value="me">내가 올린 요청</Option></Select>
        <div className="flex justify-end"><ExportButton works={list} /></div>
      </div>
      <WorkTable works={list} />
      {!list.length && <p className="py-5 text-muted-foreground">{query || owner ? '조건에 맞는 요청이 없습니다.' : '요청이 없습니다.'}</p>}
      {adding && <RequestForm onClose={() => setAdding(false)} />}
    </main>
  )
}
