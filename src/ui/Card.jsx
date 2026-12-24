// 고객사와 그루핑이 함께 쓰는 업무 카드 조각: 상태, 요청 원문, 댓글, 답변, 진행 기록
import { useState } from 'react'
import { statusOf, uid } from '../domain.js'
import { saveFiles } from '../files.js'
import { useStore } from '../store.jsx'
import { EditableBody } from './CardFields.jsx'
import { AttachPicker, FileList, useAttach } from './Files.jsx'
import { timeLabel } from './format.js'
import { Field } from './parts.jsx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const TONE = {
  접수: 'bg-foreground text-background',
  '처리 중': 'bg-[#e8edfb] text-[#2a4596]',
  '업체 답변 대기': 'bg-brand-soft text-brand-strong',
  '소비자 답변 대기': 'bg-[#fff1c9] text-[#6b4a00]',
  완료: 'bg-muted text-muted-foreground',
}
export function Status({ work }) {
  const { side } = useStore()
  const status = statusOf(work)
  return <Badge className={cn('shrink-0 rounded-sm text-[13px] font-bold', TONE[status])}>{work.result === '요청 취소' ? '취소' : side === 'client' && status === '업체 답변 대기' ? '답변 필요' : status}</Badge>
}

const FAILED = '저장하지 못했습니다. 쓰신 내용은 그대로 있으니 다시 시도해 주세요.'

// 고객사가 쓴 내용은 고객사만, 직원이 만든 카드의 내용은 직원만 고친다
export function Original({ work: w, onSave }) {
  const { clients, side } = useStore()
  const editable = !w.done && !!onSave && (side === 'client') === !!w.requesterId
  const who = clients.find((c) => c.id === w.requesterId)
  return (
    <section className="mb-[34px]">
      <h3 className="flex items-baseline gap-2.5 text-base font-bold">내용<span className="text-sm font-normal text-muted-foreground">{who && `${who.name} ${who.title} · `}{timeLabel(w.createdAt)}</span></h3>
      <EditableBody value={w.body} editable={editable} onSave={(body) => onSave({ body })} />
      <FileList files={w.files} />
    </section>
  )
}

// 댓글은 고객사와 그루핑이 함께 본다. 내부 메모는 직원 화면에만 있고 보관하는 곳도 따로다.
export function Thread({ work: w, memo }) {
  const { side, viewer, update } = useStore()
  const list = memo ? w.memos : w.comments
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const attach = useAttach()
  const send = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const files = await saveFiles(attach.picked)
      const item = { id: uid('m'), at: new Date().toISOString(), side, byId: viewer.id, who: viewer.name, text: text.trim(), files }
      update((s) => { s.works.find((x) => x.id === w.id)[memo ? 'memos' : 'comments'].push(item) })
      setText('')
      attach.clear()
    } catch {
      attach.setError(FAILED)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <ul className="grid gap-4">
        {list.map((c) => (
          <li key={c.id} className={cn('rounded-md px-4 py-3', memo ? 'bg-[#fff8e1]' : c.side === side ? 'bg-muted' : 'border')}>
            <p className="mb-0.5 flex items-baseline gap-2 text-sm"><b>{c.who}</b><span className="text-muted-foreground">{memo ? '내부 메모' : c.side === 'staff' ? '그루핑' : '고객사'}</span><time className="ml-auto text-[13px] text-muted-foreground" dateTime={c.at}>{timeLabel(c.at)}</time></p>
            {c.text && <p className="whitespace-pre-line">{c.text}</p>}
            <FileList files={c.files} />
          </li>
        ))}
      </ul>
      {!list.length && <p className="text-muted-foreground">{memo ? '직원끼리 볼 내용을 남기세요. 고객사에는 보이지 않습니다.' : side === 'client' ? '궁금한 점이나 추가할 내용을 남겨 주세요.' : '고객사에 전할 내용을 남기면 바로 알림이 갑니다.'}</p>}
      <form className="mt-4 grid gap-2.5" onSubmit={send}>
        <Textarea rows="2" aria-label={memo ? '내부 메모' : '댓글'} value={text} onChange={(e) => setText(e.target.value)} onPaste={attach.onPasteFiles} placeholder={memo ? '그루핑 직원만 봅니다' : '댓글 쓰기'} className={cn(memo && 'bg-[#fffdf5]')} />
        <div className="flex flex-wrap items-start justify-between gap-2"><AttachPicker attach={attach} /><Button size="lg" variant={memo ? 'outline' : 'default'} disabled={busy || (!text.trim() && !attach.picked.length)}>{busy ? '올리는 중' : memo ? '내부 메모 남기기' : side === 'client' ? '댓글 보내기' : '고객사에 보내기'}</Button></div>
      </form>
    </div>
  )
}

// 업체나 소비자의 답변을 받아 업무를 이어 간다. 고객사 화면에서는 업체가 직접 답한다.
// 테두리 대신 옅은 바탕을 깔고 입력칸만 희게 두어 쓸 곳이 먼저 보이게 한다
export const BOX = 'mb-[34px] grid gap-5 rounded-lg bg-muted px-4 py-5 md:px-6 md:py-6 [&_textarea]:bg-background [&_textarea]:px-3 [&_textarea]:py-2.5 [&_textarea]:leading-relaxed md:[&_textarea]:text-[15px]'
export const BOX_TITLE = 'text-lg leading-snug font-bold tracking-tight'
export function Answer({ work: w }) {
  const { side, viewer, updateWithUndo } = useStore()
  const [answer, setAnswer] = useState('')
  const mine = side === 'client'
  const save = (e) => {
    e.preventDefault()
    updateWithUndo(mine ? '답변을 보냈습니다.' : '답변을 기록했습니다.', (s) => {
      const t = s.works.find((x) => x.id === w.id)
      t.logs.push({ at: new Date().toISOString(), who: viewer.name, dept: w.ask ? '업체' : '소비자', stage: '답변', text: w.ask ? `${w.ask.q}\n→ ${answer.trim()}` : answer.trim(), memo: '' })
      if (w.ask) t.ask = null
      else t.wait = null
    })
  }
  return (
    <form className={cn(BOX, mine && 'bg-brand-soft')} onSubmit={save}>
      <h3 className={BOX_TITLE}>{mine ? '답변이 필요합니다' : w.ask ? '업체 답변을 기다리고 있습니다' : '소비자 답변을 기다리고 있습니다'}</h3>
      {w.ask && <p className="whitespace-pre-line">{w.ask.q}</p>}
      <Field label={mine ? '답변' : '받은 답변'}><Textarea required rows="2" value={answer} onChange={(e) => setAnswer(e.target.value)} /></Field>
      <div className="flex flex-wrap gap-2"><Button size="lg" disabled={!answer.trim()}>{mine ? '답변 보내기' : '답변 기록하고 이어가기'}</Button></div>
    </form>
  )
}

export function Logs({ work: w, showMemo }) {
  return (
    <section>
      <h3 className="text-base font-bold">진행 기록</h3>
      <ol className="mt-1.5">
        {w.logs.toReversed().map((l, i) => (
          <li key={i} className="border-b py-4"><p className="mb-[3px] flex gap-2.5 text-sm text-muted-foreground"><b className="text-foreground">{l.dept} {l.stage}</b><span>{l.who}</span><time className="ml-auto" dateTime={l.at}>{timeLabel(l.at)}</time></p>
            <p className="whitespace-pre-line">{l.text}</p>{showMemo && l.memo && <p className="mt-2 rounded bg-[#fff8e1] px-3 py-[9px] text-sm"><b className="mr-2">내부 메모</b>{l.memo}</p>}</li>
        ))}
      </ol>
      {!w.logs.length && <p className="py-5 text-muted-foreground">아직 처리된 단계가 없습니다.</p>}
    </section>
  )
}
