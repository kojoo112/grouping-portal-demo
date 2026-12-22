import { useState } from 'react'
import { FUNCS } from '../data/flow.js'
import { canEditPerson, funcOf, handOff, hasDuties, isManager, openWorksOf, ownedBrands, personFunc, ROLES, uid } from '../domain.js'
import { useStore } from '../store.jsx'
import Dialog from '../ui/Dialog.jsx'
import { ConfirmDelete, Field, OptGroup, Option, PersonSelect, Select } from '../ui/parts.jsx'
import StatusTable from '../ui/StatusTable.jsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const hintCls = 'text-xs font-normal text-muted-foreground'

export default function TeamPage() {
  const { depts, people } = useStore()
  const [view, setView] = useState('status')
  const [deptId, setDeptId] = useState('')
  const [person, setPerson] = useState(null)
  const [dept, setDept] = useState(null)
  const inDept = (id) => people.filter((p) => p.deptId === id || depts.find((d) => d.id === p.deptId)?.parentId === id)
  const ordered = depts.filter((d) => !d.parentId).flatMap((d) => [d, ...depts.filter((c) => c.parentId === d.id)])
  const picked = deptId && depts.some((d) => d.id === deptId) ? inDept(deptId) : people
  const shown = picked.toSorted((a, b) => Number(isManager(a)) - Number(isManager(b))) // 실무 직원을 먼저 보여 준다
  const choice = 'rounded-full font-medium aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:font-bold aria-pressed:text-background aria-pressed:hover:bg-foreground/90'
  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-5 flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
        <h1 className="mr-2 text-2xl font-extrabold tracking-tight">조직·현황</h1>
        <Tabs value={view} onValueChange={setView}>
          <TabsList aria-label="보기">
            <TabsTrigger value="status" className="px-3.5">직원 현황</TabsTrigger>
            <TabsTrigger value="chart" className="px-3.5">조직도</TabsTrigger>
          </TabsList>
        </Tabs>
        <span className="flex-1" />
        <Button variant="outline" size="lg" onClick={() => setDept({})}>부서 추가</Button>
        <Button size="lg" onClick={() => setPerson({})}>직원 등록</Button>
      </div>
      {view === 'status' ? (
        <>
          <div className="mb-3.5 flex flex-wrap gap-1.5" role="group" aria-label="부서">
            <Button variant="outline" className={choice} aria-pressed={!deptId} onClick={() => setDeptId('')}>전체 {people.length}</Button>
            {ordered.map((d) => <Button key={d.id} variant="outline" className={choice} aria-pressed={deptId === d.id} onClick={() => setDeptId(d.id)}>{d.name} {inDept(d.id).length}</Button>)}
          </div>
          <StatusTable people={shown} onEdit={setPerson} />
        </>
      ) : <Chart onPerson={setPerson} onDept={setDept} />}
      {person && <PersonPanel person={person} onClose={() => setPerson(null)} />}
      {dept && <DeptPanel dept={dept} onClose={() => setDept(null)} />}
    </main>
  )
}

function Chart({ onPerson, onDept }) {
  const { state, me, depts, people, updateWithUndo } = useStore()
  const [over, setOver] = useState('')
  const drop = (e, d) => {
    e.preventDefault()
    setOver('')
    const p = people.find((x) => x.id === e.dataTransfer.getData('text/plain'))
    if (!p || p.deptId === d.id || !canEditPerson(me, p)) return
    // 하던 일이 달라지는 이동은 후임자를 정해야 하므로 정보 창에서 이어서 처리한다
    if (funcOf(state, d.id) !== personFunc(state, p) && hasDuties(state, p.id)) return onPerson({ ...p, deptId: d.id })
    updateWithUndo(`${p.name} 님을 ${d.name}(으)로 옮겼습니다.`, (s) => { s.people.find((x) => x.id === p.id).deptId = d.id })
  }
  const card = (d) => (
    <div className={cn('overflow-hidden rounded-md border border-neutral-300 bg-card', over === d.id && 'border-brand ring-2 ring-brand')} onDragOver={(e) => { e.preventDefault(); setOver(d.id) }} onDragLeave={() => setOver('')} onDrop={(e) => drop(e, d)}>
      <button className="flex w-full flex-wrap justify-between gap-x-2 bg-muted px-3 py-2.5 text-left hover:bg-neutral-200" onClick={() => onDept(d)}><b>{d.name}</b>{!d.parentId && d.func && <span className="text-[13px] text-brand-strong">{d.func} 담당</span>}</button>
      <ul>
        {people.filter((p) => p.deptId === d.id).map((p) => (
          <li key={p.id} className="border-t">
            <button className="flex w-full items-baseline gap-1.5 px-3 py-2 text-left enabled:cursor-grab enabled:hover:bg-brand-soft disabled:cursor-default" disabled={!canEditPerson(me, p)} draggable={canEditPerson(me, p)} onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)} onClick={() => onPerson(p)}>
              <b>{p.name}</b> {p.title}<small className="ml-auto text-[13px] text-muted-foreground">{p.role !== 'staff' ? ROLES[p.role] : `업체 ${ownedBrands(state, p.id).length}`}</small>
            </button>
          </li>
        ))}
      </ul>
      {!people.some((p) => p.deptId === d.id) && !depts.some((c) => c.parentId === d.id) && <p className="px-3 py-2 text-sm text-muted-foreground">직원 없음</p>}
    </div>
  )
  return (
    <>
      <p className="mb-3.5 text-muted-foreground">직원을 다른 부서로 끌어 옮기거나, 이름을 눌러 정보를 고치세요.</p>
      <div className="relative overflow-x-auto">
        <div className="min-w-[980px] pb-2.5">
          <div className="relative mx-auto w-max rounded bg-foreground px-6.5 py-2.5 font-bold text-background after:absolute after:top-full after:left-1/2 after:h-[22px] after:border-l-2 after:border-foreground">그루핑</div>
          <div className="mt-[22px] flex">
            {depts.filter((d) => !d.parentId).map((d) => (
              <div key={d.id} className="relative min-w-[176px] flex-1 px-2 pt-[22px] before:absolute before:inset-x-0 before:top-0 before:border-t-2 before:border-foreground first:before:left-1/2 last:before:right-1/2 after:absolute after:top-0 after:left-1/2 after:h-[22px] after:border-l-2 after:border-foreground">
                {card(d)}
                {depts.some((c) => c.parentId === d.id) && (
                  <div className="ml-3 border-l-2 border-neutral-300 pt-3">
                    {depts.filter((c) => c.parentId === d.id).map((c) => <div key={c.id} className="relative mb-3 pl-[15px] last:mb-0 before:absolute before:top-[21px] before:left-0 before:w-[15px] before:border-t-2 before:border-neutral-300">{card(c)}</div>)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function DeptPanel({ dept, onClose }) {
  const { state, depts, people, updateWithUndo } = useStore()
  const saved = depts.find((d) => d.id === dept.id)
  const [form, setForm] = useState({ name: '', parentId: '', func: '', ...dept })
  const [asking, setAsking] = useState(false)
  const children = saved ? depts.filter((d) => d.parentId === dept.id) : []
  const members = saved ? people.filter((p) => p.deptId === dept.id || children.some((c) => c.id === p.deptId)) : []
  const parentId = form.parentId || null
  const nextFunc = parentId ? funcOf(state, parentId) : form.func
  // 담당 업무가 바뀌면 소속 직원이 맡은 업체의 담당자 자리가 어긋난다
  const busy = saved && nextFunc !== funcOf(state, dept.id) ? members.filter((p) => hasDuties(state, p.id)) : []
  const inUse = members.length > 0 || children.length > 0

  const save = (e) => {
    e.preventDefault()
    const next = { id: saved?.id ?? uid('d'), name: form.name.trim(), parentId, func: parentId ? '' : form.func }
    updateWithUndo(saved ? '부서를 저장했습니다.' : '부서를 추가했습니다.', (s) => { s.depts = saved ? s.depts.map((d) => (d.id === next.id ? next : d)) : [...s.depts, next] })
    onClose()
  }
  const remove = () => {
    updateWithUndo('부서를 삭제했습니다.', (s) => { s.depts = s.depts.filter((d) => d.id !== dept.id) })
    onClose()
  }
  return (
    <Dialog side title={saved ? '부서 정보' : '부서 추가'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        <Field label="부서 이름"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="상위 부서">
          <Select value={form.parentId ?? ''} disabled={children.length > 0} onChange={(v) => setForm({ ...form, parentId: v })}>
            <Option value="">없음 (최상위)</Option>
            {depts.filter((d) => !d.parentId && d.id !== dept.id).map((d) => <Option key={d.id} value={d.id}>{d.name}</Option>)}
          </Select>
          {children.length > 0 && <small className={hintCls}>하위 팀이 있는 부서는 최상위에만 둘 수 있습니다.</small>}
        </Field>
        {parentId ? <p className="text-sm text-muted-foreground">담당 업무는 상위 부서를 따릅니다: {nextFunc || '해당 없음'}</p> : (
          <Field label="담당 업무" hint="업체 담당자를 고를 때 이 기준으로 직원이 나옵니다">
            <Select value={form.func} onChange={(v) => setForm({ ...form, func: v })}><Option value="">해당 없음</Option>{FUNCS.map((f) => <Option key={f}>{f}</Option>)}</Select>
          </Field>
        )}
        {busy.length > 0 && <p className="text-sm text-destructive" role="alert">{busy.map((p) => p.name).join(', ')} 님이 맡은 업체나 업무가 있습니다. 먼저 다른 직원에게 넘겨 주세요.</p>}
        <div className="flex flex-wrap gap-2">
          <Button size="lg" disabled={busy.length > 0}>{saved ? '저장' : '추가'}</Button>
          {saved && !inUse && <ConfirmDelete open={asking} setOpen={setAsking} message="이 부서를 삭제할까요?" label="부서 삭제" onConfirm={remove} />}
        </div>
        {inUse && <p className="text-sm text-muted-foreground">소속 직원과 하위 팀을 모두 옮기면 부서를 삭제할 수 있습니다.</p>}
      </form>
    </Dialog>
  )
}

function PersonPanel({ person, onClose }) {
  const { state, me, depts, updateWithUndo } = useStore()
  const saved = state.people.find((p) => p.id === person.id)
  const [form, setForm] = useState({ name: '', title: '프로', deptId: '', role: 'staff', ...person })
  const [successor, setSuccessor] = useState('')
  const [asking, setAsking] = useState(false)
  if (saved && !canEditPerson(me, saved)) {
    return <Dialog side title="직원 정보" onClose={onClose}><p>{saved.name} 님은 {ROLES[saved.role]}입니다. {ROLES.super}만 수정할 수 있습니다.</p></Dialog>
  }
  const self = saved?.id === me.id
  const oldFunc = saved ? personFunc(state, saved) : ''
  const duties = !!saved && hasDuties(state, saved.id)
  const moving = duties && funcOf(state, form.deptId) !== oldFunc
  const roles = me.role === 'super' ? Object.keys(ROLES) : ['staff']
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = (e) => {
    e.preventDefault()
    if (moving && !successor) return
    const next = { id: saved?.id ?? uid('u'), name: form.name.trim(), title: form.title.trim(), deptId: form.deptId, role: form.role }
    updateWithUndo(saved ? '직원 정보를 저장했습니다.' : `${next.name} 님을 등록했습니다.`, (s) => {
      if (moving) handOff(s, saved.id, successor)
      s.people = saved ? s.people.map((p) => (p.id === next.id ? next : p)) : [...s.people, next]
    })
    onClose()
  }
  const remove = () => {
    updateWithUndo(`${saved.name} 님을 삭제했습니다.`, (s) => {
      handOff(s, saved.id, successor)
      s.people = s.people.filter((p) => p.id !== saved.id)
      s.handovers = s.handovers.filter((h) => h.ack || (h.fromId !== saved.id && h.toId !== saved.id))
    })
    onClose()
  }
  return (
    <Dialog side title={saved ? '직원 정보' : '직원 등록'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="이름"><Input required value={form.name} onChange={set('name')} /></Field>
          <Field label="직급"><Input value={form.title} onChange={set('title')} /></Field>
        </div>
        <Field label="부서">
          <Select required value={form.deptId} onChange={(v) => setForm({ ...form, deptId: v })}>
            <Option value="">선택</Option>
            {depts.filter((d) => !d.parentId).map((d) => (
              <OptGroup key={d.id} label={d.func ? `${d.name} · ${d.func}` : d.name}>
                <Option value={d.id}>{d.name}</Option>
                {depts.filter((c) => c.parentId === d.id).map((c) => <Option key={c.id} value={c.id}>{c.name}</Option>)}
              </OptGroup>
            ))}
          </Select>
        </Field>
        <Field label="권한">
          <Select value={form.role} disabled={self || roles.length === 1} onChange={(v) => setForm({ ...form, role: v })}>{roles.map((r) => <Option key={r} value={r}>{ROLES[r]}</Option>)}</Select>
          {self ? <small className={hintCls}>내 권한은 직접 바꿀 수 없습니다.</small> : me.role !== 'super' && <small className={hintCls}>관리자 권한은 슈퍼계정만 줄 수 있습니다.</small>}
        </Field>
        {duties && <p className="text-sm leading-relaxed">담당 업체 <b>{ownedBrands(state, saved.id).map((b) => b.name).join(', ') || '없음'}</b><br />진행 중 업무 <b>{openWorksOf(state, saved.id).length}건</b></p>}
        {duties && (moving || asking) && (
          <Field label="이어받을 직원" hint="담당 업체와 진행 중 업무를 넘깁니다">
            <PersonSelect func={oldFunc} label="이어받을 직원" value={successor} exclude={saved.id} onChange={setSuccessor} required empty="선택" />
          </Field>
        )}
        {asking ? (
          <div className="rounded-lg bg-muted px-4 py-3.5" role="alert">
            <p className="mb-2.5">{duties ? '이어받을 직원을 고르면 삭제할 수 있습니다.' : `${saved.name} 님을 삭제할까요?`} 지난 업무 기록의 이름은 남습니다.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="destructive" size="lg" disabled={duties && !successor} onClick={remove}>직원 삭제</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setAsking(false)}>취소</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button size="lg" disabled={moving && !successor}>{saved ? '저장' : '등록'}</Button>
            {saved && !self && <Button type="button" variant="outline" size="lg" onClick={() => setAsking(true)}>삭제</Button>}
          </div>
        )}
      </form>
    </Dialog>
  )
}
