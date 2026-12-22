import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { isManager, uid, visibleBrands, visibleNotices } from '../domain.js'
import { useStore } from '../store.jsx'
import Dialog from '../ui/Dialog.jsx'
import { timeLabel } from '../ui/format.js'
import { BrandSelect, ConfirmDelete, Field } from '../ui/parts.jsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

// 안 읽은 공지는 굵게 + 주황 점
export const unreadClass = 'font-bold after:ml-1.5 after:inline-block after:size-1.5 after:rounded-full after:bg-brand after:align-middle'

export default function NoticePage() {
  const { state, me } = useStore()
  const { state: from } = useLocation()
  const [tab, setTab] = useState('all')
  const [open, setOpen] = useState(from?.open ?? null)
  const [adding, setAdding] = useState(false)
  const all = visibleNotices(state, me)
  const groups = { all, brand: all.filter((n) => n.brandId), company: all.filter((n) => !n.brandId) }
  return (
    <main className="mx-auto w-full max-w-[960px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-5 flex flex-wrap items-center gap-x-3.5 gap-y-2.5"><h1 className="mr-2 text-2xl font-extrabold tracking-tight">공지사항</h1><span className="flex-1" /><Button size="lg" onClick={() => setAdding(true)}>공지 작성</Button></div>
      <Tabs value={tab} onValueChange={setTab} className="mb-3">
        <TabsList variant="line" aria-label="공지 구분">
          {[['all', '전체'], ['brand', '업체 공지'], ['company', '그루핑 공지']].map(([k, l]) => <TabsTrigger key={k} value={k}>{l} <b className="text-brand-strong">{groups[k].length}</b></TabsTrigger>)}
        </TabsList>
      </Tabs>
      <ul>
        {groups[tab].map((n) => (
          <li key={n.id} className="flex flex-wrap items-baseline gap-x-3 border-t py-4 last:border-b md:flex-nowrap">
            <button className={cn('w-full text-left hover:underline md:w-auto', !n.readBy.includes(me.id) && unreadClass)} onClick={() => setOpen(n.id)}><span className="mr-2 font-normal text-muted-foreground">{state.brands.find((b) => b.id === n.brandId)?.name ?? '그루핑'}</span>{n.title}</button>
            <small className="ml-auto text-[13px] whitespace-nowrap text-muted-foreground">{n.by}</small><time className="min-w-[84px] text-right text-[13px] whitespace-nowrap text-muted-foreground">{timeLabel(n.at)}</time>
          </li>
        ))}
      </ul>
      {!groups[tab].length && <p className="py-5 text-muted-foreground">공지가 없습니다.</p>}
      {open && <NoticeDialog id={open} onClose={() => setOpen(null)} />}
      {adding && <NoticeForm onClose={() => setAdding(false)} />}
    </main>
  )
}

export function NoticeDialog({ id, onClose }) {
  const { state, me, notices, people, update, updateWithUndo } = useStore()
  const [editing, setEditing] = useState(false)
  const [asking, setAsking] = useState(false)
  const n = notices.find((x) => x.id === id)
  const unread = !!n && !n.readBy.includes(me.id)
  useEffect(() => {
    if (unread) update((s) => {
      const t = s.notices.find((x) => x.id === id)
      if (t && !t.readBy.includes(me.id)) t.readBy.push(me.id)
    })
  }, [unread, id, me.id, update])
  if (!n) return null
  if (editing) return <NoticeForm notice={n} onClose={onClose} />
  const canEdit = isManager(me) || n.by === me.name
  const remove = () => {
    onClose()
    updateWithUndo('공지를 삭제했습니다.', (s) => { s.notices = s.notices.filter((x) => x.id !== id) })
  }
  return (
    <Dialog title={n.title} onClose={onClose}>
      <p className="text-sm text-muted-foreground">{state.brands.find((b) => b.id === n.brandId)?.name ?? '그루핑'} · {n.by} · {timeLabel(n.at)}</p>
      <p className="text-base whitespace-pre-line">{n.body}</p>
      {canEdit && <p className="text-sm text-muted-foreground">읽은 직원: {n.readBy.map((r) => people.find((p) => p.id === r)?.name).filter(Boolean).join(', ') || '없음'}</p>}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="lg" onClick={() => setEditing(true)}>수정</Button>
          <ConfirmDelete open={asking} setOpen={setAsking} message="이 공지를 삭제할까요?" label="공지 삭제" onConfirm={remove} />
        </div>
      )}
    </Dialog>
  )
}

function NoticeForm({ notice, onClose }) {
  const { state, me, updateWithUndo } = useStore()
  const manager = isManager(me)
  const brands = visibleBrands(state, me)
  const [form, setForm] = useState({ title: '', body: '', brandId: manager ? '' : brands[0]?.id ?? '', ...notice })
  const save = (e) => {
    e.preventDefault()
    const fields = { title: form.title.trim(), body: form.body.trim(), brandId: form.brandId }
    updateWithUndo(notice ? '공지를 저장했습니다.' : '공지를 올렸습니다.', (s) => {
      if (notice) Object.assign(s.notices.find((x) => x.id === notice.id), fields)
      else s.notices.push({ ...fields, id: uid('n'), at: new Date().toISOString(), by: me.name, readBy: [me.id] })
    })
    onClose()
  }
  return (
    <Dialog title={notice ? '공지 수정' : '공지 작성'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        <Field label="대상" hint={!manager && '전체 공지는 관리자가 작성합니다'}>
          <BrandSelect brands={brands} required={!manager} value={form.brandId} empty={manager ? '그루핑 전체' : '선택'} onChange={(brandId) => setForm({ ...form, brandId })} />
        </Field>
        <Field label="제목"><Input className="h-9" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="내용"><Textarea required rows="7" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-2"><Button size="lg">{notice ? '저장' : '올리기'}</Button></div>
      </form>
    </Dialog>
  )
}
