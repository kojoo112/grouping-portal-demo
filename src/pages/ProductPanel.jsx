import { useState } from 'react'
import { hasLogistics } from '../data/flow.js'
import { useStore } from '../store.jsx'
import Dialog from '../ui/Dialog.jsx'
import Flat from '../ui/Flat.jsx'
import { Field } from '../ui/parts.jsx'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

// 브라우저 저장 공간이 작아 사진을 줄여서 보관한다
async function shrink(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const g = canvas.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

export default function ProductPanel({ brand, product, onClose }) {
  const { works, updateWithUndo } = useStore()
  const isNew = !product.id
  const [form, setForm] = useState({ name: '', price: '', options: '', flat: '', photo: '', ...product, qc: (product.qc ?? []).join('\n') })
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const linked = works.filter((w) => w.productId === product.id).length
  const edit = (text, fn) => { updateWithUndo(text, (s) => fn(s.brands.find((b) => b.id === brand.id), s)); onClose() }

  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const photo = await shrink(file)
      setForm((f) => ({ ...f, photo }))
      setError('')
    } catch {
      setError('이 파일은 열 수 없습니다. JPG, PNG, WebP 사진을 선택해 주세요.')
    }
  }
  const save = (e) => {
    e.preventDefault()
    const next = { ...form, id: product.id ?? `p${Date.now()}`, name: form.name.trim(), price: Number(form.price), qc: form.qc.split('\n').map((q) => q.trim()).filter(Boolean) }
    edit(isNew ? '상품을 등록했습니다.' : '상품을 저장했습니다.', (b) => {
      if (isNew) b.products.push(next)
      else b.products = b.products.map((p) => (p.id === next.id ? next : p))
    })
  }
  const remove = () => edit(`${product.name} 상품을 삭제했습니다.`, (b, s) => {
    b.products = b.products.filter((p) => p.id !== product.id)
    s.works.forEach((w) => { if (w.productId === product.id) w.productId = '' })
  })

  return (
    <Dialog side title={isNew ? '상품 등록' : '상품 정보'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        <div className="flex items-end gap-4">
          <div className="w-[150px] shrink-0"><Flat product={{ ...form, name: form.name || '상품' }} /></div>
          <div className="grid justify-items-start gap-1">
            <label className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'relative cursor-pointer focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50')}>사진 {form.photo ? '바꾸기' : '올리기'}<input type="file" accept="image/*" onChange={pick} className="absolute inset-0 cursor-pointer opacity-0" /></label>
            {form.photo && <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setForm((f) => ({ ...f, photo: '' }))}>사진 빼기</Button>}
            {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          </div>
        </div>
        <Field label="상품명"><Input className="h-9" required value={form.name} onChange={set('name')} /></Field>
        <Field label="판매가 (원)"><Input className="h-9" required type="number" min="0" inputMode="numeric" value={form.price} onChange={set('price')} /></Field>
        <Field label="옵션"><Input className="h-9" value={form.options} onChange={set('options')} placeholder="블랙, 아이보리 / S, M" /></Field>
        {hasLogistics(brand.service) && <Field label="검품 기준" hint="한 줄에 하나씩"><Textarea rows="4" className="field-sizing-fixed font-normal" value={form.qc} onChange={set('qc')} /></Field>}
        <div className="flex flex-wrap gap-2">
          <Button size="lg">{isNew ? '등록' : '저장'}</Button>
          {!isNew && !confirming && <Button type="button" variant="outline" size="lg" onClick={() => setConfirming(true)}>삭제</Button>}
        </div>
        {confirming && (
          <div className="rounded-lg bg-muted p-4" role="alert">
            <p className="mb-2.5">{linked ? `이 상품이 연결된 업무가 ${linked}건 있습니다. 업무는 남고 상품 연결만 해제됩니다.` : '이 상품을 삭제할까요?'}</p>
            <div className="flex flex-wrap gap-2"><Button type="button" variant="destructive" size="lg" onClick={remove}>상품 삭제</Button><Button type="button" variant="ghost" size="lg" onClick={() => setConfirming(false)}>취소</Button></div>
          </div>
        )}
      </form>
    </Dialog>
  )
}
