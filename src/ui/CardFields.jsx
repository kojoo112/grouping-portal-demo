// 업무 카드의 속성과 제목·내용. 새 카드 창과 상세 화면이 같은 칸을 쓴다.
import { useState } from 'react'
import { stagesFor, TYPES } from '../data/flow.js'
import { NOBODY, peopleIn } from '../domain.js'
import { useStore } from '../store.jsx'
import DatePicker from './DatePicker.jsx'
import { Due, Option, Select } from './parts.jsx'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const PLAIN = 'h-9 border-transparent bg-transparent px-2 shadow-none hover:bg-muted focus-visible:bg-background'
export function Row({ label, children }) {
  return <div className="grid min-h-9 grid-cols-[68px_minmax(0,1fr)] items-center gap-1 text-sm"><span className="text-muted-foreground">{label}</span><div className="min-w-0">{children}</div></div>
}
const Text = ({ children }) => <span className="block px-2">{children}</span>

// 쓰는 동안에는 저장하지 않고 칸을 벗어날 때 한 번 저장한다
function LazyInput({ value, onSave, ...props }) {
  return <Input key={value} defaultValue={value} className={PLAIN} onBlur={(e) => { if (e.target.value.trim() !== value) onSave(e.target.value.trim()) }}
    onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur() } }} {...props} />
}

// card.ownerId는 이 카드에 직접 정한 담당자, 비어 있으면 업체 담당자가 맡고, NOBODY면 미선택이다
export function CardFields({ card, brand, func, onChange, editable = true, canAssign = editable, typeLocked, wide }) {
  const { state } = useStore()
  const people = peopleIn(state, func)
  const auto = state.people.find((p) => p.id === brand?.owners[func])
  const owner = card.ownerId === NOBODY ? null : state.people.find((p) => p.id === card.ownerId) ?? auto
  const channels = [...new Set([card.channel, ...(brand?.channels ?? []).map((c) => c.name)].filter(Boolean))]
  const product = brand?.products.find((p) => p.id === card.productId)
  return (
    <div className={cn('grid gap-x-8', wide && 'sm:grid-cols-2')}>
      <Row label="담당자">{canAssign && people.length ? (
        <Select aria-label="담당자" className={PLAIN} value={owner?.id ?? ''} onChange={(ownerId) => onChange({ ownerId: ownerId || NOBODY })}>
          <Option value="">미선택</Option>
          {people.map((p) => <Option key={p.id} value={p.id}>{`${p.name} ${p.title}`}</Option>)}
        </Select>) : <Text>{owner ? `${owner.name} ${owner.title}` : '미선택'}</Text>}</Row>
      <Row label="유형">{editable && !typeLocked ? <Select aria-label="유형" className={PLAIN} value={card.type} onChange={(type) => onChange({ type })}>{TYPES.map((t) => <Option key={t}>{t}</Option>)}</Select> : <Text>{card.type}</Text>}</Row>
      <Row label="기한">{editable ? <DatePicker clearable aria-label="기한" className={PLAIN} value={card.due} onChange={(due) => onChange({ due })} /> : <Text><Due work={card} /></Text>}</Row>
      <Row label="채널">{editable ? <Select aria-label="판매 채널" className={PLAIN} value={card.channel} onChange={(channel) => onChange({ channel })}><Option value="">없음</Option>{channels.map((c) => <Option key={c}>{c}</Option>)}</Select> : <Text>{card.channel || '없음'}</Text>}</Row>
      <Row label="상품">{editable && brand?.products.length ? <Select aria-label="상품" className={PLAIN} value={card.productId} onChange={(productId) => onChange({ productId })}><Option value="">없음</Option>{brand.products.map((p) => <Option key={p.id} value={p.id}>{p.name}</Option>)}</Select> : <Text>{product?.name ?? '없음'}</Text>}</Row>
      <Row label="옵션">{editable ? <LazyInput aria-label="옵션" placeholder="블랙 / M" value={card.option} onSave={(option) => onChange({ option })} /> : <Text>{card.option || '없음'}</Text>}</Row>
      <Row label="긴급">{editable ? <span className="flex px-2"><Checkbox aria-label="긴급" checked={card.urgent} onCheckedChange={(v) => onChange({ urgent: v === true })} /></span> : <Text>{card.urgent ? '긴급' : '아니요'}</Text>}</Row>
    </div>
  )
}

// 상세 화면에서 고친 속성을 저장한다. 유형은 처리 전에만 바꿀 수 있고 진행 단계를 다시 만든다.
export function useCardEdit(w) {
  const { brands, updateWithUndo } = useStore()
  const func = w.stages[w.step].dept
  const save = ({ ownerId, ...patch }) => updateWithUndo('카드를 수정했습니다.', (s) => {
    const t = s.works.find((x) => x.id === w.id)
    if (ownerId) t.override = { ...t.override, [func]: ownerId }
    if (patch.type) patch.stages = stagesFor(patch.type, brands.find((b) => b.id === w.brandId).service)
    Object.assign(t, patch)
  })
  return { func, save, card: { ...w, ownerId: w.override?.[func] ?? '' }, typeLocked: w.step > 0 || w.logs.length > 0 }
}

// 제목을 누르면 그 자리에서 고친다
export function EditableTitle({ as: Tag, value, editable, onSave, className }) {
  const [text, setText] = useState(null)
  if (text === null) {
    return <Tag className={className}>{editable ? <button className="-mx-2 rounded-md px-2 text-left text-balance hover:bg-muted" title="눌러서 제목 수정" onClick={() => setText(value)}>{value}</button> : value}</Tag>
  }
  const done = () => { const next = text.trim(); setText(null); if (next && next !== value) onSave(next) }
  return <Tag className={className}><Input autoFocus aria-label="제목" className="-mx-2 h-auto px-2 py-0.5 text-[length:inherit] font-[inherit] md:text-[length:inherit]" value={text} onChange={(e) => setText(e.target.value)} onBlur={done}
    onKeyDown={(e) => { if (e.nativeEvent.isComposing) return; if (e.key === 'Enter') done(); if (e.key === 'Escape') setText(null) }} /></Tag>
}

export function EditableBody({ value, editable, onSave }) {
  const [text, setText] = useState(null)
  if (text !== null) {
    return (
      <form className="mt-2 grid gap-2" onSubmit={(e) => { e.preventDefault(); setText(null); if (text.trim() !== value) onSave(text.trim()) }}>
        <Textarea autoFocus rows="6" aria-label="내용" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2"><Button>저장</Button><Button type="button" variant="outline" onClick={() => setText(null)}>취소</Button></div>
      </form>
    )
  }
  return (
    <div className="mt-2">
      {value ? <p className="whitespace-pre-line">{value}</p> : <p className="text-muted-foreground">내용이 없습니다.</p>}
      {editable && <Button variant="outline" size="sm" className="mt-2.5" onClick={() => setText(value)}>{value ? '내용 수정' : '내용 쓰기'}</Button>}
    </div>
  )
}
