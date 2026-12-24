import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { stagesFor } from '../data/flow.js'
import { NOBODY, titleFrom, uid, visibleBrands } from '../domain.js'
import { saveFiles } from '../files.js'
import { useStore } from '../store.jsx'
import { CardFields, Row } from '../ui/CardFields.jsx'
import Dialog from '../ui/Dialog.jsx'
import { AttachPicker, useAttach } from '../ui/Files.jsx'
import { BrandSelect } from '../ui/parts.jsx'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const BARE = 'resize-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-0'

// 새 업무 카드. 고객사와 그루핑 직원이 같은 창을 쓰고, 직원만 업체를 고른다.
export default function NewWork({ onClose }) {
  const { state, me, client, side, workPath, update, notify } = useStore()
  const navigate = useNavigate()
  const staff = side === 'staff'
  const brands = staff ? visibleBrands(state, me) : state.brands.filter((b) => b.id === client.brandId)
  const [form, setForm] = useState({ title: '', body: '', brandId: brands.length === 1 ? brands[0].id : '', ownerId: '', type: '기타', channel: '', productId: '', option: '', due: '', urgent: false })
  const [busy, setBusy] = useState(false)
  const attach = useAttach()
  const brand = brands.find((b) => b.id === form.brandId)
  const stages = brand ? stagesFor(form.type, brand.service) : null
  const func = stages?.[0].dept ?? 'CX'
  // 유형이나 업체가 바뀌어 첫 단계 부서가 달라지면 고른 담당자는 맞지 않으므로 비운다
  const set = (patch) => setForm((f) => {
    const next = { ...f, ...patch }
    const b = brands.find((x) => x.id === next.brandId)
    if (b && next.ownerId !== NOBODY && stagesFor(next.type, b.service)[0].dept !== func) next.ownerId = ''
    return next
  })
  const title = form.title.trim() || titleFrom(form.body)

  const submit = async (e) => {
    e.preventDefault()
    if (busy || !brand || !title) return
    setBusy(true)
    try {
      const files = await saveFiles(attach.picked)
      const id = uid('w')
      const { ownerId, ...fields } = form
      update((s) => {
        s.works.push({
          ...fields, id, title, body: form.body.trim(), requesterId: staff ? '' : client.id, override: ownerId ? { [func]: ownerId } : {},
          files, comments: [], memos: [], logs: [], step: 0, done: false, result: '', ask: null, wait: null, createdAt: new Date().toISOString(), stages,
        })
      })
      onClose()
      navigate(workPath(id))
      notify(staff ? '업무 카드를 만들었습니다.' : '요청을 등록했습니다. 담당자에게 알림을 보냈습니다.')
    } catch {
      attach.setError('등록하지 못했습니다. 쓰신 내용은 그대로 있으니 다시 시도해 주세요.')
      setBusy(false)
    }
  }
  return (
    <Dialog title={staff ? '새 업무 카드' : '새 요청'} wide onClose={onClose}>
      <form className="grid gap-4" onSubmit={submit}>
        <Textarea autoFocus rows="1" aria-label="제목" placeholder="제목" value={form.title} onChange={(e) => set({ title: e.target.value.replace(/\n/g, ' ') })}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); document.getElementById('card-body')?.focus() } }}
          className={`${BARE} min-h-0 py-0 text-2xl leading-tight font-extrabold tracking-tight md:text-2xl`} />
        <div className="border-y py-2">
          {staff && brands.length > 1 && <Row label="업체"><BrandSelect brands={brands} required value={form.brandId} onChange={(brandId) => set({ brandId, ownerId: '', productId: '', channel: '' })} className="h-9 border-transparent bg-transparent px-2 shadow-none hover:bg-muted" /></Row>}
          <CardFields card={form} brand={brand} func={func} canAssign={!!brand} onChange={set} wide />
        </div>
        <Textarea id="card-body" aria-label="내용" placeholder="내용" value={form.body} onChange={(e) => set({ body: e.target.value })} onPaste={attach.onPasteFiles} className={`${BARE} min-h-44 py-0`} />
        <div className="flex flex-wrap items-start justify-between gap-2 border-t pt-4"><AttachPicker attach={attach} /><Button size="lg" disabled={busy || !brand || !title}>{busy ? '올리는 중' : staff ? '카드 만들기' : '요청 등록'}</Button></div>
      </form>
    </Dialog>
  )
}
