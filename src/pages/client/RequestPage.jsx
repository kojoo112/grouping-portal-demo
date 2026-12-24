import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { assigneeOf, canCancel, clientWorks } from '../../domain.js'
import { useStore } from '../../store.jsx'
import { Answer, Logs, Original, Status, Thread } from '../../ui/Card.jsx'
import Flat from '../../ui/Flat.jsx'
import { ConfirmDelete, Due } from '../../ui/parts.jsx'
import { cn } from '@/lib/utils'

export default function RequestPage() {
  const { state, client, readNotis, notis } = useStore()
  const { id } = useParams()
  const w = clientWorks(state, client).find((x) => x.id === id)
  const unread = notis.some((n) => n.to === client.id && n.workId === id && !n.read)
  useEffect(() => { if (unread) readNotis(id) }, [unread, id, readNotis])
  if (!w) return <Navigate to="/client" replace />
  return <Detail key={w.id} work={w} />
}

function Detail({ work: w }) {
  const { state, client, updateWithUndo } = useStore()
  const [asking, setAsking] = useState(false)
  const brand = state.brands.find((b) => b.id === w.brandId)
  const product = brand.products.find((p) => p.id === w.productId)
  const who = assigneeOf(state, w)
  const cancelled = w.result === '요청 취소'
  const cancel = () => updateWithUndo('요청을 취소했습니다.', (s) => {
    const t = s.works.find((x) => x.id === w.id)
    t.logs.push({ at: new Date().toISOString(), who: client.name, dept: '업체', stage: '취소', text: '고객사에서 요청을 취소했습니다.', memo: '' })
    Object.assign(t, { done: true, result: '요청 취소' })
  })
  return (
    <main className="mx-auto w-full max-w-[1080px] px-4 pt-5 pb-20 md:px-10 md:pt-8">
      <Link to="/client" className="text-sm text-muted-foreground hover:text-foreground hover:underline">요청 목록</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-muted-foreground"><Status work={w} />{w.urgent && !w.done && <b className="text-brand-strong">긴급</b>}<span>{w.channel || '채널 없음'}</span><span>{w.type}</span></div>
      <h1 className="mt-2 text-[23px] font-extrabold tracking-tight text-balance md:text-[28px]">{w.title}</h1>

      {!cancelled && <ol className="mt-6 mb-9 flex" aria-label="진행 단계">
        {w.stages.map((s, i) => {
          const past = w.done || i < w.step
          const now = !w.done && i === w.step
          return <li key={i} className={cn('min-w-0 flex-1 border-t-[6px] border-[#dedede] pt-2.5 pr-1.5 text-[13px] text-[#757575] md:text-[15px]', past && 'border-foreground text-foreground', now && 'border-brand font-bold text-brand-strong')} aria-current={now ? 'step' : undefined}>{s.label}</li>
        })}
      </ol>}

      <div className={cn('grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_232px] lg:gap-12', cancelled && 'mt-8')}>
        <div>
          {w.done && <div className="mb-[34px] rounded-md bg-muted px-[22px] py-5"><h2 className="text-base font-bold">{w.result || '완료'}</h2><p className="text-foreground/75">{w.logs.at(-1)?.text ?? '처리를 마쳤습니다.'}</p></div>}
          {!w.done && w.ask && <Answer work={w} />}
          <Original work={w} />
          <section className="mb-[34px]"><h3 className="mb-3 text-base font-bold">댓글 {w.comments.length > 0 && <span className="text-brand-strong">{w.comments.length}</span>}</h3><Thread work={w} /></section>
          <Logs work={w} />
        </div>
        <aside className="max-lg:order-first">
          {product && <figure className="mb-5 max-lg:hidden"><Flat product={product} /><figcaption className="mt-2.5"><strong className="block">{product.name}</strong><span className="text-sm text-muted-foreground">{w.option || product.options}</span></figcaption></figure>}
          <dl className="text-sm [&_dt]:text-muted-foreground [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&>div]:py-1">
            <div><dt>담당자</dt><dd className="font-semibold">{who ? `${who.name} ${who.title}` : '배정 중'}</dd></div>
            {product && <div className="lg:hidden!"><dt>상품</dt><dd>{product.name}</dd></div>}
            {!w.done && <div><dt>기한</dt><dd><Due work={w} /></dd></div>}
            <div><dt>요청한 사람</dt><dd>{state.clients.find((c) => c.id === w.requesterId)?.name ?? '그루핑 등록'}</dd></div>
          </dl>
          {canCancel(client, w) && <div className="mt-4"><ConfirmDelete open={asking} setOpen={setAsking} trigger="요청 취소" label="요청 취소하기" message="아직 처리를 시작하지 않아 취소할 수 있습니다. 이 요청을 취소할까요?" onConfirm={cancel} /></div>}
        </aside>
      </div>
    </main>
  )
}
