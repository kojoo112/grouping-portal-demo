import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { publicTextFor, resultsFor } from '../data/flow.js'
import { assigneeOf, byDue, canAct, isBlocked, isManager, stageOf, stalledDays, statusOf, visibleWorks } from '../domain.js'
import { useStore } from '../store.jsx'
import { Answer, BOX, BOX_TITLE, Logs, Original, Status, Thread } from '../ui/Card.jsx'
import { CardFields, EditableTitle, Row as Prop, useCardEdit } from '../ui/CardFields.jsx'
import Flat from '../ui/Flat.jsx'
import { ConfirmDelete, Due, Field, MiniRelay, Option, Select } from '../ui/parts.jsx'
import NewWork from './NewWork.jsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export default function WorkPage() {
  const { state, me, brands } = useStore()
  const { id } = useParams()
  const { state: from } = useLocation()
  const [picked, setTab] = useState(from?.query ? 'open' : null)
  const [query, setQuery] = useState(from?.query ?? '')
  const [channel, setChannel] = useState('')
  const [adding, setAdding] = useState(false)

  const manager = isManager(me)
  const visible = visibleWorks(state, me)
  const groups = {
    mine: visible.filter((w) => (manager ? isBlocked(state, w) : !w.done && assigneeOf(state, w)?.id === me.id)),
    open: visible.filter((w) => !w.done),
    done: visible.filter((w) => w.done),
  }
  const tab = picked ?? (manager ? 'open' : 'mine')
  const brandOf = (w) => brands.find((b) => b.id === w.brandId)
  const channels = [...new Set(visible.map((w) => w.channel).filter(Boolean))].toSorted()
  const list = groups[tab]
    .filter((w) => !channel || w.channel === channel)
    .filter((w) => [w.title, w.body, w.channel, w.type, brandOf(w).name, assigneeOf(state, w)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .toSorted(byDue)
  // 넓은 화면에서는 첫 업무를 바로 펼쳐 둔다
  const work = id ? visible.find((w) => w.id === id) : window.innerWidth > 820 ? list[0] : undefined
  if (id && !work) return <Navigate to="/work" replace />

  const tabs = manager ? [['open', '진행 중'], ['mine', '막힌 업무'], ['done', '완료']] : [['mine', '내 차례'], ['open', '담당 업체 전체'], ['done', '완료']]
  return (
    <main className="min-w-0 flex-1 md:grid md:grid-cols-[372px_minmax(0,1fr)]">
      <section className={cn('pt-[26px] pb-10 md:border-r', id && 'hidden md:block')} aria-label="업무 목록">
        <div className="flex items-center gap-2 px-4 md:pr-5 md:pl-7"><h1 className="mr-auto text-2xl font-extrabold tracking-tight">업무</h1><Button asChild variant="outline" size="lg"><Link to="/work/table">표로 보기</Link></Button><Button size="lg" onClick={() => setAdding(true)}>업무 등록</Button></div>
        <Tabs value={tab} onValueChange={setTab} className="px-4 pt-3.5 pb-3 md:px-7">
          <TabsList variant="line" aria-label="목록 구분" className="gap-4">
            {tabs.map(([key, label]) => <TabsTrigger key={key} value={key} className="flex-none px-0 text-[15px]">{label} <b className="text-brand-strong">{groups[key].length}</b></TabsTrigger>)}
          </TabsList>
        </Tabs>
        <div className="grid grid-cols-[minmax(0,1fr)_122px] gap-1.5 px-4 pb-3 md:pr-5 md:pl-7">
          <Input type="search" aria-label="업무 검색" placeholder="업체, 제목, 담당자" value={query} onChange={(e) => setQuery(e.target.value)} />
          <Select aria-label="판매 채널" value={channel} onChange={setChannel}><Option value="">모든 채널</Option>{channels.map((c) => <Option key={c}>{c}</Option>)}</Select>
        </div>
        <ul className="[&>li:last-child>a]:border-b">{list.map((w) => <Row key={w.id} work={w} brand={brandOf(w)} active={w.id === work?.id} />)}</ul>
        {!list.length && <p className="px-4 py-5 text-muted-foreground md:px-7">{query || channel ? '조건에 맞는 업무가 없습니다.' : tab === 'mine' ? (manager ? '막힌 업무가 없습니다.' : '지금 처리할 업무가 없습니다.') : '업무가 없습니다.'}</p>}
      </section>
      {work ? <Detail key={work.id} work={work} brand={brandOf(work)} /> : <section className="hidden place-items-center text-muted-foreground md:grid"><p>왼쪽에서 업무를 선택하면 진행 상황이 보입니다.</p></section>}
      {adding && <NewWork onClose={() => setAdding(false)} />}
    </main>
  )
}

function Row({ work: w, brand, active }) {
  const { state } = useStore()
  const who = assigneeOf(state, w)
  return (
    <li><Link to={`/work/${w.id}`} className="block border-t px-4 pt-3.5 pb-[15px] no-underline hover:bg-muted/60 focus-visible:-outline-offset-2 aria-[current=true]:bg-muted md:pr-5 md:pl-7" aria-current={active ? 'true' : undefined}>
      <span className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground"><span><b className="text-foreground">{w.channel || '채널 없음'}</b> {brand.name}</span><Due work={w} /></span>
      <strong className="mt-[3px] mb-[7px] block leading-[1.4] font-semibold">{w.urgent && !w.done && <em className="mr-1.5 font-extrabold text-brand-strong not-italic">긴급</em>}{w.title}</strong>
      <span className="flex items-center gap-2.5 text-[13px] text-muted-foreground"><MiniRelay work={w} />{w.done ? '완료' : <>{who?.name ?? <b className="font-bold text-brand-strong">담당자 없음</b>} · {w.ask || w.wait ? statusOf(w) : stageOf(w).label}</>}</span>
    </Link></li>
  )
}

function Detail({ work: w, brand }) {
  const { state, me, updateWithUndo, notis, readNotis } = useStore()
  const navigate = useNavigate()
  const unread = notis.some((n) => n.to === me.id && n.workId === w.id && !n.read)
  useEffect(() => { if (unread) readNotis(w.id) }, [unread, w.id, readNotis])
  const edit = useCardEdit(w)
  const [asking, setAsking] = useState(false)
  const product = brand.products.find((p) => p.id === w.productId)
  const manager = isManager(me)
  const who = assigneeOf(state, w)
  const showQc = product?.qc.length > 0 && w.stages.some((s) => s.dept === '검품')
  const act = canAct(state, me, w)
  const editable = !w.done && (manager || act)
  const stuck = stalledDays(w)
  return (
    <section className="min-w-0 max-w-[1120px] px-4 pt-[18px] pb-[60px] md:px-7 md:pt-[30px] md:pb-[70px] xl:px-11" aria-label="업무 상세">
      <Link to="/work" className="mb-4 inline-block text-muted-foreground md:hidden">목록으로</Link>
      <header>
        <p className="flex flex-wrap items-center gap-3.5 text-muted-foreground"><Status work={w} /><b className="font-bold text-foreground">{w.channel || '채널 없음'}</b><Link to={`/brands/${brand.id}`}>{brand.name}</Link><span>{w.type}</span></p>
        <EditableTitle as="h2" className="mt-1.5 text-[23px] font-extrabold tracking-tight md:text-[28px]" value={w.title} editable={editable} onSave={(title) => edit.save({ title })} />
      </header>
      <ol className="mt-[22px] mb-[26px] flex md:mt-[30px] md:mb-9" aria-label="진행 단계">
        {w.stages.map((s, i) => {
          const cls = w.done || i < w.step ? 'past' : i === w.step ? 'now' : ''
          const name = state.people.find((p) => p.id === (w.override?.[s.dept] || brand.owners[s.dept]))?.name
          const doer = w.logs.findLast((l) => l.dept === s.dept && l.stage === s.label)?.who
          return (
            <li key={i} className={cn('min-w-0 flex-1 border-t-[6px] border-[#dedede] pt-[11px] pr-1.5 text-[#757575] md:pr-2.5', cls === 'past' && 'border-foreground text-foreground', cls === 'now' && 'border-brand text-brand-strong')} aria-current={cls === 'now' ? 'step' : undefined}>
              <b className="block text-[15px] leading-[1.3] md:text-[17px]">{s.dept}</b><span className="block text-[12.5px] leading-[1.35] md:inline md:text-sm md:leading-normal">{s.label}</span>
              <small className={cn('block text-[13px] text-muted-foreground', cls === 'now' && 'text-foreground/75')}>{(cls === 'past' && doer) || name || '담당자 없음'}</small>
            </li>
          )
        })}
      </ol>
      <div className="grid items-start gap-[34px] xl:grid-cols-[minmax(0,1fr)_232px] xl:gap-12">
        <div>
          {w.done && w.result && <p className="mb-[34px] rounded-md bg-muted px-[22px] py-4">처리 결과 <b className="ml-2">{w.result}</b></p>}
          <Original work={w} onSave={editable ? edit.save : undefined} />
          {!w.done && (act ? (w.ask || w.wait ? <Answer work={w} /> : <Act work={w} who={who} />) : (
            <div className="mb-[34px] grid gap-1.5 rounded-md bg-muted px-[22px] py-5"><h3 className="text-base font-bold">{who ? `${who.name} 님이 처리할 차례입니다` : '담당자가 정해지지 않았습니다'}</h3>
              <p className="text-foreground/75">{w.ask ? `업체 답변을 기다리고 있습니다. ${w.ask.q}` : w.wait ? '소비자 답변을 기다리고 있습니다.' : who ? `‘${stageOf(w).label}’ 단계${stuck >= 2 ? `가 ${stuck}일째 멈춰 있습니다.` : '를 진행하고 있습니다.'}` : '관리자가 담당자를 지정하면 업무가 이어집니다.'}</p></div>
          ))}
          <Conversation work={w} />
          <Logs work={w} showMemo />
        </div>
        <aside className="max-w-[420px] xl:max-w-none">
          <div>
            <CardFields card={edit.card} brand={brand} func={edit.func} onChange={edit.save} editable={editable} typeLocked={edit.typeLocked} />
            <Prop label="요청자"><span className="px-2">{state.clients.find((c) => c.id === w.requesterId)?.name ?? '그루핑 등록'}</span></Prop>
          </div>
          {product && <figure className="mt-6"><div className="w-[150px] xl:w-full"><Flat product={product} /></div><figcaption className="mt-2.5"><strong className="block">{product.name}</strong><span className="block text-sm text-muted-foreground">{w.option || product.options}</span></figcaption></figure>}
          {showQc && <div className="mt-5"><h3 className="text-sm font-bold">검품 기준</h3><ul>{product.qc.map((q) => <li key={q} className="border-b py-1.5 text-sm">{q}</li>)}</ul></div>}
          {manager && <div className="mt-[18px]"><ConfirmDelete open={asking} setOpen={setAsking} message="진행 기록도 함께 삭제됩니다. 이 업무를 삭제할까요?" label="업무 삭제"
            onConfirm={() => { updateWithUndo('업무를 삭제했습니다.', (s) => { s.works = s.works.filter((x) => x.id !== w.id); s.handovers.forEach((h) => { h.workIds = h.workIds.filter((x) => x !== w.id) }) }); navigate('/work') }} /></div>}
        </aside>
      </div>
    </section>
  )
}

// 고객사와 나누는 댓글과 직원끼리 보는 메모는 탭과 버튼 이름을 나눠 잘못 보내지 않게 한다
function Conversation({ work: w }) {
  const [tab, setTab] = useState('comments')
  return (
    <section className="mb-[34px]">
      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList variant="line" aria-label="대화 구분" className="gap-4">
          <TabsTrigger value="comments" className="flex-none px-0 text-base font-bold">고객사 댓글 <b className="text-brand-strong">{w.comments.length}</b></TabsTrigger>
          <TabsTrigger value="memos" className="flex-none px-0 text-base font-bold">내부 메모 <b className="text-brand-strong">{w.memos.length}</b></TabsTrigger>
        </TabsList>
      </Tabs>
      <Thread key={tab} work={w} memo={tab === 'memos'} />
    </section>
  )
}

function Act({ work: w, who }) {
  const { state, me, updateWithUndo } = useStore()
  const navigate = useNavigate()
  const stage = stageOf(w)
  const next = w.stages[w.step + 1]
  const [text, setText] = useState(null)
  const [memo, setMemo] = useState('')
  const [question, setQuestion] = useState(null)
  const [result, setResult] = useState('')
  const value = text ?? publicTextFor(stage)
  const mine = who?.id === me.id
  const nextWho = next && assigneeOf(state, { ...w, step: w.step + 1, override: who ? w.override : { ...w.override, [stage.dept]: me.id } })
  const target = !next ? '' : nextWho ? (nextWho.id === (who?.id ?? me.id) ? '다음 단계로' : `${nextWho.name} 님에게 넘기기`) : `${next.dept} 단계로 넘기기`

  const submit = (e) => {
    e.preventDefault()
    updateWithUndo(!next ? '업무를 완료했습니다.' : nextWho ? `${nextWho.name} 님의 ‘${next.label}’ 단계로 넘겼습니다.` : `넘겼습니다. ${next.dept} 담당자를 지정해 주세요.`, (s) => {
      const t = s.works.find((x) => x.id === w.id)
      if (!who) t.override = { ...t.override, [stage.dept]: me.id }
      t.logs.push({ at: new Date().toISOString(), who: me.name, dept: stage.dept, stage: stage.label, text: value.trim(), memo: memo.trim() })
      if (next) t.step += 1
      else Object.assign(t, { done: true, result })
    })
    navigate(`/work/${w.id}`) // 넘긴 뒤에도 같은 업무에 머물러 진행선이 이어지는 것을 보여 준다
    setText(null)
    setMemo('')
  }
  const ask = (e) => {
    e.preventDefault()
    updateWithUndo('업체 답변 대기로 바꿨습니다.', (s) => { s.works.find((x) => x.id === w.id).ask = { q: question.trim() } })
  }
  const waitConsumer = () => updateWithUndo('소비자 답변 대기로 바꿨습니다.', (s) => {
    const t = s.works.find((x) => x.id === w.id)
    const at = new Date().toISOString()
    t.wait = { at }
    t.logs.push({ at, who: me.name, dept: stage.dept, stage: '소비자 답변 대기', text: '소비자에게 안내하고 답변을 기다리고 있습니다.', memo: memo.trim() })
    setMemo('')
  })
  if (question !== null) {
    return (
      <form className={BOX} onSubmit={ask}>
        <h3 className={BOX_TITLE}>업체에 확인할 내용</h3>
        <Field label="질문"><Textarea required rows="3" value={question} onChange={(e) => setQuestion(e.target.value)} /></Field>
        <div className="flex flex-wrap gap-2"><Button size="lg" disabled={!question.trim()}>답변 대기로 바꾸기</Button><Button variant="outline" size="lg" type="button" onClick={() => setQuestion(null)}>취소</Button></div>
      </form>
    )
  }
  return (
    <form className={BOX} onSubmit={submit}>
      <h3 className={BOX_TITLE}><span className="mb-0.5 block text-sm font-semibold tracking-normal text-brand-strong">{mine ? '내 차례' : who ? `${who.name} 님 차례` : '담당자 없음'}</span>{stage.label}</h3>
      {!who && <p className="text-foreground/75">처리하면 {me.name} 님이 담당자가 됩니다. 다른 사람에게 맡기려면 담당자를 골라 주세요.</p>}
      {who && !mine && <p className="text-foreground/75">관리자 권한으로 대신 처리할 수 있습니다. 기록에는 {me.name} 님 이름이 남습니다.</p>}
      {!next && <Field label="처리 결과"><Select value={result} required onChange={setResult} placeholder="결과를 골라 주세요">{resultsFor(w.type).map((r) => <Option key={r}>{r}</Option>)}</Select></Field>}
      <Field label="처리 내용" hint="고객사도 봅니다"><Textarea required rows="2" value={value} onChange={(e) => setText(e.target.value)} /></Field>
      <Field label="내부 메모" hint="그루핑 직원만 봅니다"><Textarea rows="2" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="다음 담당자가 알아야 할 내용" /></Field>
      <div className="flex flex-wrap gap-2"><Button size="lg" disabled={!value.trim() || (!next && !result)}>{next ? target : '업무 완료'}</Button><Button variant="outline" size="lg" type="button" onClick={() => setQuestion('')}>업체에 확인 필요</Button>{stage.dept === 'CX' && <Button variant="outline" size="lg" type="button" onClick={waitConsumer}>소비자 답변 대기</Button>}</div>
    </form>
  )
}
