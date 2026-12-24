import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CHANNELS, stagesFor, TYPES } from '../data/flow.js'
import { today, uid, visibleBrands } from '../domain.js'
import { useStore } from '../store.jsx'
import Dialog from '../ui/Dialog.jsx'
import { BrandSelect, Field, Option, Select } from '../ui/parts.jsx'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

// 업무 등록과 수정. 진행 순서가 바뀌면 기록이 어긋나므로 업체는 고정하고, 유형은 처리를 시작하기 전까지만 바꾼다.
export default function NewWork({ work, onClose }) {
  const { state, me, update, updateWithUndo, notify } = useStore()
  const navigate = useNavigate()
  const brands = visibleBrands(state, me)
  const [form, setForm] = useState({ title: '', body: '', brandId: brands.length === 1 ? brands[0].id : '', productId: '', option: '', channel: '', type: '교환', due: today(), urgent: false, ...work })
  const brand = state.brands.find((b) => b.id === form.brandId)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const channels = [...new Set([form.channel, ...(brand ? brand.channels.map((c) => c.name) : CHANNELS)].filter(Boolean))]
  const typeLocked = !!work && (work.step > 0 || work.logs.length > 0)
  const stages = typeLocked ? work.stages : brand && stagesFor(form.type, brand.service)

  const submit = (e) => {
    e.preventDefault()
    const { title, channel, productId, option, due, urgent } = form
    const fields = { title: title.trim(), channel, productId, option: option.trim(), due, urgent }
    if (work) updateWithUndo('업무를 수정했습니다.', (s) => { Object.assign(s.works.find((w) => w.id === work.id), fields, typeLocked ? {} : { type: form.type, stages }) })
    else {
      const id = uid('w')
      update((s) => { s.works.push({ ...fields, body: form.body.trim(), files: [], comments: [], memos: [], result: '', wait: null, requesterId: '', id, brandId: brand.id, type: form.type, step: 0, done: false, logs: [], ask: null, override: {}, createdAt: new Date().toISOString(), stages }) })
      notify('업무를 등록했습니다.')
      navigate(`/work/${id}`)
    }
    onClose()
  }
  return (
    <Dialog title={work ? '업무 수정' : '업무 등록'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        {!typeLocked && <div className="grid gap-4 sm:grid-cols-2">
          {!work && <Field label="업체"><BrandSelect brands={brands} required value={form.brandId} empty="선택" onChange={(brandId) => set({ brandId, productId: '', channel: '' })} /></Field>}
          <Field label="유형"><Select value={form.type} onChange={(type) => set({ type })}>{TYPES.map((t) => <Option key={t}>{t}</Option>)}</Select></Field>
        </div>}
        <Field label="제목"><Input required value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="코트 단추 불량, 교환 요청" /></Field>
        {!work && <Field label="요청 내용" hint="고객사도 봅니다"><Textarea rows="3" value={form.body} onChange={(e) => set({ body: e.target.value })} /></Field>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="판매 채널"><Select value={form.channel} onChange={(channel) => set({ channel })}><Option value="">해당 없음</Option>{channels.map((c) => <Option key={c}>{c}</Option>)}</Select></Field>
          <Field label="기한"><Input type="date" value={form.due} onChange={(e) => set({ due: e.target.value })} /></Field>
          <Field label="상품"><Select value={form.productId} disabled={!brand?.products.length} onChange={(productId) => set({ productId })}><Option value="">해당 없음</Option>{brand?.products.map((p) => <Option key={p.id} value={p.id}>{p.name}</Option>)}</Select></Field>
          <Field label="옵션"><Input value={form.option} onChange={(e) => set({ option: e.target.value })} placeholder="블랙 / M" /></Field>
        </div>
        <Label className="w-fit"><Checkbox checked={form.urgent} onCheckedChange={(checked) => set({ urgent: checked === true })} />긴급</Label>
        {!typeLocked && stages && <ol className="flex flex-wrap gap-2 text-sm text-muted-foreground" aria-label="진행 순서">{stages.map((s, i) => <li key={i} className="min-w-[78px] flex-1 border-t-4 border-foreground pt-1.5"><b className="block text-foreground">{s.label}</b><span>{state.people.find((p) => p.id === brand.owners[s.dept])?.name ?? `${s.dept} 담당자 없음`}</span></li>)}</ol>}
        <div className="flex flex-wrap gap-2"><Button size="lg">{work ? '저장' : '등록'}</Button></div>
      </form>
    </Dialog>
  )
}
