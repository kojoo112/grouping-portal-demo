import { useStore } from '../store.jsx'
import { assigneeOf, peopleIn, stageOf } from '../domain.js'
import { dueLabel } from './format.js'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Children, isValidElement } from 'react'
import { Select as UiSelect, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

// 업무 단계 진행을 짧은 막대로 보여 준다
export function MiniRelay({ work: w }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden="true">
      {w.stages.map((_, i) => (
        <i key={i} className={cn('h-[3px] w-3.5 bg-neutral-300', (w.done || i < w.step) && 'bg-foreground', !w.done && i === w.step && 'bg-brand')} />
      ))}
    </span>
  )
}

export function Due({ work, className }) {
  const d = dueLabel(work.due, work.done)
  return <span className={cn(d.late && 'font-bold text-brand-strong', className)}>{d.text}</span>
}

// 입력칸 하나와 이름표. hint는 이름표 옆에 작게 붙는다.
export function Field({ label, hint, className, children }) {
  return (
    <Label className={cn('flex-col items-stretch gap-1.5 text-sm leading-normal font-normal', className)}>
      <span className="font-semibold">{label}{hint && <span className="ml-1.5 text-[13px] font-normal text-foreground/65">{hint}</span>}</span>
      {children}
    </Label>
  )
}

// shadcn Select. 쓰는 쪽은 기존처럼 <Select><Option/><OptGroup/></Select>로 적고, onChange는 값만 넘긴다.
// Option·OptGroup은 목록을 적는 표시일 뿐이고 실제 그리기는 Select가 한다.
export function Option() { return null }
export function OptGroup() { return null }
const NONE = '__none__' // Radix는 빈 문자열 값을 받지 않아서 '' 대신 쓴다
const textOf = (c) => Children.toArray(c).filter((x) => typeof x === 'string' || typeof x === 'number').join('')
const toItem = (el) => {
  const v = el.props.value ?? textOf(el.props.children)
  return { value: v === '' ? NONE : String(v), label: el.props.children }
}
function parse(children) {
  const out = []
  Children.forEach(children, (el) => {
    if (!isValidElement(el)) return
    if (el.type === Option) out.push(toItem(el))
    else if (el.type === OptGroup) out.push({ group: el.props.label, items: parse(el.props.children) })
    else if (el.props?.children) out.push(...parse(el.props.children))
  })
  return out
}
export function Select({ value, onChange, children, className, disabled, required, placeholder = '선택', 'aria-label': ariaLabel, id }) {
  const list = parse(children)
  const flat = list.flatMap((x) => x.items ?? [x])
  const v = value === '' || value == null ? (flat.some((x) => x.value === NONE) ? NONE : undefined) : String(value)
  const row = (x) => <SelectItem key={x.value} value={x.value}>{x.label}</SelectItem>
  return (
    <UiSelect value={v} onValueChange={(next) => onChange(next === NONE ? '' : next)} disabled={disabled} required={required}>
      <SelectTrigger id={id} aria-label={ariaLabel} className={cn('h-9 w-full bg-background', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {list.map((x, i) => x.items
          ? <SelectGroup key={`g${i}`}><SelectLabel>{x.group}</SelectLabel>{x.items.map(row)}</SelectGroup>
          : row(x))}
      </SelectContent>
    </UiSelect>
  )
}

// 해당 부서 업무를 하는 직원만 고를 수 있다
export function PersonSelect({ func, value, onChange, label, exclude, required, empty = '지정 안 함', className }) {
  const { state } = useStore()
  return (
    <Select aria-label={label} value={value} required={required} onChange={onChange} className={className}>
      <Option value="">{empty}</Option>
      {peopleIn(state, func).filter((p) => p.id !== exclude).map((p) => <Option key={p.id} value={p.id}>{p.name} {p.title}</Option>)}
    </Select>
  )
}

// 이 업무의 지금 단계만 다른 사람에게 맡긴다
export function Reassign({ work: w, className }) {
  const { state, updateWithUndo } = useStore()
  const func = stageOf(w).dept
  const change = (id) => {
    if (!id) return
    const name = state.people.find((p) => p.id === id).name
    updateWithUndo(`${name} 님에게 맡겼습니다.`, (s) => {
      const t = s.works.find((x) => x.id === w.id)
      t.override = { ...t.override, [func]: id }
    })
  }
  return <PersonSelect func={func} label={`${w.title} 담당자`} value={assigneeOf(state, w)?.id} onChange={change} empty="담당자 지정" className={className} />
}

export function BrandSelect({ brands, value, onChange, empty, required, className }) {
  return (
    <Select value={value} required={required} onChange={onChange} className={className}>
      {empty !== undefined && <Option value="">{empty}</Option>}
      {brands.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
    </Select>
  )
}

// 삭제처럼 되돌리기 어려운 동작 앞에 한 번 더 묻는다
export function ConfirmDelete({ message, label, onConfirm, open, setOpen, trigger = '삭제' }) {
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" size="lg">{trigger}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{label}</AlertDialogTitle>
          <AlertDialogDescription>{message}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>{label}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
