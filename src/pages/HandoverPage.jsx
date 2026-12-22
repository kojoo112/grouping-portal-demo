import { useState } from 'react'
import { addDays, assigneeOf, isManager, openWorksOf, personFunc, stageOf, today, toISO, uid } from '../domain.js'
import { useStore } from '../store.jsx'
import Dialog from '../ui/Dialog.jsx'
import { ConfirmDelete, Field, PersonSelect } from '../ui/parts.jsx'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { WorkRow } from './Dashboard.jsx'

const short = (v) => `${Number(v.slice(5, 7))}.${Number(v.slice(8, 10))}`

export default function HandoverPage() {
  const { state, me, handovers } = useStore()
  const [adding, setAdding] = useState(false)
  const list = handovers
    .filter((h) => isManager(me) || h.toId === me.id || h.fromId === me.id)
    .toSorted((a, b) => Number(a.ack) - Number(b.ack) || b.at.localeCompare(a.at))
  return (
    <main className="mx-auto w-full max-w-[960px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-5 flex flex-wrap items-center gap-x-3.5 gap-y-2.5"><h1 className="mr-2 text-2xl font-extrabold tracking-tight">인수인계</h1><span className="flex-1" />{personFunc(state, me) && <Button size="lg" onClick={() => setAdding(true)}>인수인계 작성</Button>}</div>
      {list.map((h) => <Card key={h.id} handover={h} />)}
      {!list.length && <p className="py-5 text-muted-foreground">주고받은 인수인계가 없습니다. 자리를 비우기 전에 작성하면 진행 중인 업무를 함께 넘길 수 있습니다.</p>}
      {adding && <Form onClose={() => setAdding(false)} />}
    </main>
  )
}

function Card({ handover: h }) {
  const { state, me, updateWithUndo } = useStore()
  const [asking, setAsking] = useState(false)
  const [editing, setEditing] = useState(false)
  const nameOf = (id) => state.people.find((p) => p.id === id)?.name ?? '퇴사한 직원'
  const works = h.workIds.map((id) => state.works.find((w) => w.id === id)).filter(Boolean)
  const accept = () => updateWithUndo(`업무 ${works.filter((w) => !w.done).length}건을 이어받았습니다.`, (s) => {
    s.handovers.find((x) => x.id === h.id).ack = true
    const func = personFunc(s, s.people.find((p) => p.id === h.toId))
    for (const w of s.works) if (h.workIds.includes(w.id) && !w.done) w.override = { ...w.override, [func]: h.toId }
  })
  const cancel = () => updateWithUndo('인수인계를 취소했습니다.', (s) => { s.handovers = s.handovers.filter((x) => x.id !== h.id) })
  return (
    <article className="border-t-2 border-foreground pt-5 pb-8">
      <header className="flex items-baseline gap-3.5">
        <h2 className="text-lg font-extrabold">{nameOf(h.fromId)} → {nameOf(h.toId)}</h2>
        <span>{h.start === h.end ? short(h.start) : `${short(h.start)} – ${short(h.end)}`}</span>
        <b className={cn('ml-auto', h.ack ? 'font-medium text-muted-foreground' : 'font-bold text-brand-strong')}>{h.ack ? '확인함' : '확인 전'}</b>
      </header>
      <p className="mt-2 mb-3.5 whitespace-pre-line">{h.note}</p>
      <ul>
        {works.map((w) => (
          <WorkRow key={w.id} work={w} title={w.title} brand={state.brands.find((b) => b.id === w.brandId)?.name}
            stage={w.done ? '완료' : `${assigneeOf(state, w)?.name ?? '담당자 없음'} · ${stageOf(w).label}`} />
        ))}
      </ul>
      {!h.ack && (
        <div className="mt-4 flex flex-wrap gap-2">
          {h.toId === me.id && <Button size="lg" onClick={accept}>확인하고 업무 이어받기</Button>}
          {(h.fromId === me.id || isManager(me)) && <Button variant="outline" size="lg" onClick={() => setEditing(true)}>수정</Button>}
          {(h.fromId === me.id || isManager(me)) && <ConfirmDelete open={asking} setOpen={setAsking} message="이 인수인계를 취소할까요? 업무 담당자는 그대로입니다." label="인수인계 취소" onConfirm={cancel} />}
        </div>
      )}
      {editing && <Form handover={h} onClose={() => setEditing(false)} />}
    </article>
  )
}

// 작성과 수정. 수정은 받는 사람이 확인하기 전까지만 할 수 있다.
function Form({ handover, onClose }) {
  const { state, me, updateWithUndo } = useStore()
  const from = handover ? state.people.find((p) => p.id === handover.fromId) ?? me : me
  const own = openWorksOf(state, from.id)
  const works = [...own, ...(handover?.workIds ?? []).map((id) => state.works.find((w) => w.id === id)).filter((w) => w && !w.done && !own.includes(w))]
  const tomorrow = toISO(addDays(new Date(), 1))
  const [form, setForm] = useState(handover
    ? { toId: handover.toId, start: handover.start, end: handover.end, note: handover.note, workIds: handover.workIds }
    : { toId: '', start: tomorrow, end: tomorrow, note: '', workIds: works.map((w) => w.id) })
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const save = (e) => {
    e.preventDefault()
    const fields = { ...form, note: form.note.trim() }
    if (handover) {
      updateWithUndo('인수인계를 수정했습니다.', (s) => { Object.assign(s.handovers.find((x) => x.id === handover.id), fields) })
    } else {
      updateWithUndo('인수인계를 보냈습니다. 받는 사람이 확인하면 업무가 넘어갑니다.', (s) => {
        s.handovers.push({ ...fields, id: uid('h'), fromId: me.id, ack: false, at: new Date().toISOString() })
      })
    }
    onClose()
  }
  return (
    <Dialog title={handover ? '인수인계 수정' : '인수인계 작성'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        <Field label="받는 사람" hint="같은 업무를 하는 직원만 나옵니다">
          <PersonSelect func={personFunc(state, from)} label="받는 사람" exclude={from.id} value={form.toId} onChange={(toId) => set({ toId })} required empty="선택" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="시작"><Input className="h-9" type="date" required min={handover ? undefined : today()} value={form.start} onChange={(e) => set({ start: e.target.value, end: form.end < e.target.value ? e.target.value : form.end })} /></Field>
          <Field label="끝"><Input className="h-9" type="date" required min={form.start} value={form.end} onChange={(e) => set({ end: e.target.value })} /></Field>
        </div>
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-semibold">넘길 업무 <small className="ml-1.5 text-xs font-normal text-muted-foreground">지금 내 차례인 업무입니다</small></legend>
          {works.map((w) => (
            <Label key={w.id} className="flex items-center gap-2 border-t py-2 text-[15px] font-medium">
              <Checkbox checked={form.workIds.includes(w.id)} onCheckedChange={(checked) => set({ workIds: checked === true ? [...form.workIds, w.id] : form.workIds.filter((x) => x !== w.id) })} />
              <span>{w.title} <small className="text-[13px] font-normal text-muted-foreground">{w.channel}</small></span>
            </Label>
          ))}
          {!works.length && <p className="py-5 text-muted-foreground">넘길 업무가 없습니다.</p>}
        </fieldset>
        <Field label="전달할 내용"><Textarea required rows="4" value={form.note} onChange={(e) => set({ note: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-2"><Button size="lg">{handover ? '저장' : '보내기'}</Button></div>
      </form>
    </Dialog>
  )
}
