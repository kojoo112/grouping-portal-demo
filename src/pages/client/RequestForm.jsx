import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { stagesFor, TYPES } from '../../data/flow.js'
import { titleFrom, today, uid } from '../../domain.js'
import { saveFiles } from '../../files.js'
import { useStore } from '../../store.jsx'
import Dialog from '../../ui/Dialog.jsx'
import { AttachPicker, useAttach } from '../../ui/Files.jsx'
import { Field, Option, Select } from '../../ui/parts.jsx'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const BLANK = { body: '', title: '', type: '', channel: '', productId: '', option: '', due: '', urgent: false }
// 버전업 기능(AI 정리)을 보여 주는 정해 둔 예시. 실제로 AI를 호출하지 않는다.
const SAMPLE = {
  body: '[최서연] [오후 2:41] 스마트스토어 주문 고객님 안내 부탁드려요\n울 크루넥 니트 차콜 S 받으셨는데 목둘레가 늘어나 있다고 하세요\n같은 걸로 교환 가능한지, 안 되면 환불 원하신대요. 오늘 중으로 부탁드려요!',
  title: '울 크루넥 니트 목둘레 늘어남, 교환 또는 환불', type: '교환', channel: '스마트스토어', productId: 'p3', option: '차콜 / S',
}

// 필수는 내용 하나뿐이다. 나머지는 비워 두면 그루핑이 채운다.
export default function RequestForm({ onClose }) {
  const { client, brands, update, notify } = useStore()
  const navigate = useNavigate()
  const brand = brands.find((b) => b.id === client.brandId)
  const [form, setForm] = useState(BLANK)
  const [example, setExample] = useState(false)
  const [busy, setBusy] = useState(false)
  const attach = useAttach()
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const showExample = () => { set({ ...SAMPLE, productId: brand.products.some((p) => p.id === SAMPLE.productId) ? SAMPLE.productId : '', due: today() }); setExample(true) }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const files = await saveFiles(attach.picked)
      const id = uid('w')
      const type = form.type || '기타'
      update((s) => {
        s.works.push({
          id, brandId: brand.id, requesterId: client.id, title: form.title.trim() || titleFrom(form.body), body: form.body.trim(), type, channel: form.channel, productId: form.productId, option: form.option.trim(), due: form.due, urgent: form.urgent,
          files, comments: [], memos: [], logs: [], step: 0, done: false, result: '', ask: null, wait: null, override: {}, createdAt: new Date().toISOString(), stages: stagesFor(type, brand.service),
        })
      })
      onClose()
      navigate(`/client/${id}`)
      notify('요청을 등록했습니다. 담당자에게 알림을 보냈습니다.')
    } catch {
      attach.setError('등록하지 못했습니다. 쓰신 내용은 그대로 있으니 다시 시도해 주세요.')
      setBusy(false)
    }
  }
  return (
    <Dialog title="새 요청" wide onClose={onClose}>
      <form className="grid gap-4" onSubmit={submit}>
        <Field label="요청 내용" hint="카카오톡 내용이나 화면 캡처를 그대로 붙여넣어도 됩니다"><Textarea required autoFocus rows="6" value={form.body} onChange={(e) => set({ body: e.target.value })} onPaste={attach.onPasteFiles} /></Field>
        <div className="flex flex-wrap items-start justify-between gap-2"><AttachPicker attach={attach} />{!form.body && <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={showExample}>AI 자동 정리 예시 보기</Button>}</div>
        {example && <p className="rounded-md bg-brand-soft px-4 py-3 text-sm"><b className="mr-1.5 text-brand-strong">예시</b>붙여넣은 글을 AI가 읽고 아래 칸을 채우는 추가 기능입니다. 지금은 정해 둔 예시만 보여 주며, 다른 글은 자동으로 채워지지 않습니다.</p>}
        <fieldset className="grid gap-4 border-t pt-4 sm:grid-cols-2">
          <legend className="sr-only">선택 입력</legend>
          <p className="text-sm text-muted-foreground sm:col-span-2">아래는 비워 두셔도 됩니다. 그루핑에서 확인해 채웁니다.</p>
          <Field label="제목" className="sm:col-span-2"><Input value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={titleFrom(form.body) || '비워 두면 첫 줄로 만듭니다'} /></Field>
          <Field label="유형"><Select value={form.type} onChange={(type) => set({ type })}><Option value="">잘 모르겠음</Option>{TYPES.map((t) => <Option key={t}>{t}</Option>)}</Select></Field>
          <Field label="판매 채널"><Select value={form.channel} onChange={(channel) => set({ channel })}><Option value="">선택 안 함</Option>{brand.channels.filter((c) => c.name).map((c) => <Option key={c.id}>{c.name}</Option>)}</Select></Field>
          <Field label="상품"><Select value={form.productId} disabled={!brand.products.length} onChange={(productId) => set({ productId })}><Option value="">선택 안 함</Option>{brand.products.map((p) => <Option key={p.id} value={p.id}>{p.name}</Option>)}</Select></Field>
          <Field label="희망 기한"><Input className="h-9" type="date" min={today()} value={form.due} onChange={(e) => set({ due: e.target.value })} /></Field>
          <Label className="w-fit"><Checkbox checked={form.urgent} onCheckedChange={(v) => set({ urgent: v === true })} />긴급</Label>
        </fieldset>
        <div><Button size="lg" disabled={busy || !form.body.trim()}>{busy ? '등록하는 중' : '요청 등록'}</Button></div>
      </form>
    </Dialog>
  )
}
