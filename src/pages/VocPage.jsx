import { useState } from 'react'
import { CHANNELS } from '../data/flow.js'
import { isManager, uid } from '../domain.js'
import { useStore } from '../store.jsx'
import Dialog from '../ui/Dialog.jsx'
import { timeLabel } from '../ui/format.js'
import { ConfirmDelete, Field, Option, PersonSelect, Select } from '../ui/parts.jsx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export const VOC_TYPES = ['배송', '교환·반품', '상품', '결제·환불', '상담 태도', '제안', '기타']
export const VOC_STATUS = ['접수', '처리 중', '완료']
const STATUS_CLASS = {
  접수: 'bg-brand-soft text-brand-strong font-bold',
  '처리 중': 'bg-[#fff1c9] text-[#6b4a00] font-bold',
  완료: 'bg-muted text-muted-foreground',
}

export const VocStatus = ({ value }) => <Badge className={cn('shrink-0 rounded-sm text-[13px]', STATUS_CLASS[value])}>{value}</Badge>

// 고객의 불만·요청·제안(VOC)을 기록하고 조치까지 관리한다
export default function VocPage() {
  const { state, me, vocs } = useStore()
  const [tab, setTab] = useState('open')
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [editing, setEditing] = useState(null)
  const nameOf = (id) => state.people.find((p) => p.id === id)?.name ?? '미지정'

  const groups = {
    open: vocs.filter((v) => v.status !== '완료'),
    mine: vocs.filter((v) => v.status !== '완료' && v.ownerId === me.id),
    done: vocs.filter((v) => v.status === '완료'),
    all: vocs,
  }
  const list = groups[tab]
    .filter((v) => !type || v.type === type)
    .filter((v) => [v.text, v.action, v.channel, v.type, nameOf(v.ownerId)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .toSorted((a, b) => b.at.localeCompare(a.at))

  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-5 flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
        <h1 className="mr-2 text-2xl font-extrabold tracking-tight">VOC</h1>
        <span className="flex-1" />
        <Button size="lg" onClick={() => setEditing({})}>VOC 등록</Button>
      </div>
      <Tabs value={tab} onValueChange={setTab} className="mb-3">
        <TabsList variant="line" aria-label="VOC 구분">
          {[['open', '처리 전'], ['mine', '내 담당'], ['done', '완료'], ['all', '전체']].map(([k, l]) => (
            <TabsTrigger key={k} value={k}>{l} <b className="text-brand-strong">{groups[k].length}</b></TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="mb-3.5 grid gap-1.5 md:grid-cols-[minmax(0,360px)_160px]">
        <Input type="search" className="h-9" aria-label="VOC 검색" placeholder="내용, 조치, 채널, 담당자" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select aria-label="유형" value={type} onChange={setType}><Option value="">모든 유형</Option>{VOC_TYPES.map((t) => <Option key={t}>{t}</Option>)}</Select>
      </div>
      <div className="border-t-2 border-foreground">
        <Table className="max-md:block md:min-w-[860px] md:table-fixed">
          <TableHeader className="max-md:hidden">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[92px] text-[13px] text-muted-foreground">상태</TableHead>
              <TableHead className="text-[13px] text-muted-foreground">고객 의견</TableHead>
              <TableHead className="w-[100px] text-[13px] text-muted-foreground">유형</TableHead>
              <TableHead className="w-[130px] text-[13px] text-muted-foreground">채널</TableHead>
              <TableHead className="w-[84px] text-[13px] text-muted-foreground">담당</TableHead>
              <TableHead className="w-[110px] text-[13px] text-muted-foreground">접수</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="max-md:block">
            {list.map((v) => (
              <TableRow key={v.id} className="cursor-pointer text-[15px] max-md:grid max-md:grid-cols-[auto_1fr] max-md:gap-x-2.5 max-md:gap-y-1 max-md:py-3" onClick={() => setEditing(v)}>
                <TableCell className="py-3 max-md:p-0"><VocStatus value={v.status} /></TableCell>
                <TableCell className="py-3 whitespace-normal max-md:col-span-2 max-md:row-start-2 max-md:p-0">
                  <button className="text-left font-semibold hover:underline" onClick={() => setEditing(v)}>{v.text}</button>
                  {v.action && <small className="mt-0.5 block text-[13px] text-muted-foreground">조치: {v.action}</small>}
                </TableCell>
                <TableCell className="py-3 whitespace-normal max-md:col-start-1 max-md:row-start-3 max-md:p-0 max-md:text-[13px] max-md:text-muted-foreground">{v.type}</TableCell>
                <TableCell className="py-3 whitespace-normal max-md:col-start-2 max-md:row-start-3 max-md:p-0 max-md:text-[13px] max-md:text-muted-foreground">{v.channel || '-'}</TableCell>
                <TableCell className="py-3 max-md:hidden">{nameOf(v.ownerId)}</TableCell>
                <TableCell className="py-3 text-muted-foreground max-md:hidden">{timeLabel(v.at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {!list.length && <p className="py-5 text-muted-foreground">{query || type ? '조건에 맞는 VOC가 없습니다.' : 'VOC가 없습니다.'}</p>}
      {editing && <VocDialog voc={editing} onClose={() => setEditing(null)} />}
    </main>
  )
}

export function VocDialog({ voc, onClose }) {
  const { me, updateWithUndo } = useStore()
  const isNew = !voc.id
  const [asking, setAsking] = useState(false)
  const [form, setForm] = useState({ text: '', action: '', channel: '', type: VOC_TYPES[0], status: '접수', ownerId: me.id, ...voc })
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const save = (e) => {
    e.preventDefault()
    const fields = { text: form.text.trim(), action: form.action.trim(), channel: form.channel, type: form.type, status: form.status, ownerId: form.ownerId }
    updateWithUndo(isNew ? 'VOC를 등록했습니다.' : 'VOC를 저장했습니다.', (s) => {
      if (isNew) s.vocs.push({ ...fields, id: uid('v'), at: new Date().toISOString() })
      else Object.assign(s.vocs.find((x) => x.id === voc.id), fields)
    })
    onClose()
  }
  const remove = () => {
    updateWithUndo('VOC를 삭제했습니다.', (s) => { s.vocs = s.vocs.filter((x) => x.id !== voc.id) })
    onClose()
  }
  return (
    <Dialog title={isNew ? 'VOC 등록' : 'VOC 상세'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        {!isNew && <p className="text-sm text-muted-foreground">접수 {timeLabel(voc.at)}</p>}
        <Field label="고객 의견"><Textarea required rows="3" value={form.text} onChange={(e) => set({ text: e.target.value })} placeholder="고객이 남긴 불만, 요청, 제안" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="유형"><Select value={form.type} onChange={(type) => set({ type })}>{VOC_TYPES.map((t) => <Option key={t}>{t}</Option>)}</Select></Field>
          <Field label="판매 채널"><Select value={form.channel} onChange={(channel) => set({ channel })}><Option value="">해당 없음</Option>{CHANNELS.map((c) => <Option key={c}>{c}</Option>)}</Select></Field>
          <Field label="담당자"><PersonSelect func="CX" label="담당자" value={form.ownerId} onChange={(ownerId) => set({ ownerId })} /></Field>
          <Field label="상태"><Select value={form.status} onChange={(status) => set({ status })}>{VOC_STATUS.map((t) => <Option key={t}>{t}</Option>)}</Select></Field>
        </div>
        <Field label="조치 내용" hint="완료로 바꿀 때 남겨 주세요"><Textarea rows="3" value={form.action} onChange={(e) => set({ action: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-2">
          <Button size="lg">{isNew ? '등록' : '저장'}</Button>
          {!isNew && (isManager(me) || voc.ownerId === me.id) && <ConfirmDelete open={asking} setOpen={setAsking} message="이 VOC를 삭제할까요?" label="VOC 삭제" onConfirm={remove} />}
        </div>
      </form>
    </Dialog>
  )
}
