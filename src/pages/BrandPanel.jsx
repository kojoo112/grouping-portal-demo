import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { funcsFor, hasLogistics, SERVICES } from '../data/flow.js'
import { isManager, personFunc, uid } from '../domain.js'
import { useStore } from '../store.jsx'
import { shrinkImage } from '../files.js'
import BrandLogo from '../ui/BrandLogo.jsx'
import Dialog from '../ui/Dialog.jsx'
import { ConfirmDelete, Field, Option, PersonSelect, Select } from '../ui/parts.jsx'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const CATEGORIES = ['의류 / 잡화', '뷰티 / 미용', '생활 / 건강', '디지털 / 가전', '기타']
const CENTERS = ['김포 센터', '고양 센터', '양주 1 센터', '양주 2 센터', '이천 센터', '파주 센터']

export default function BrandPanel({ brand, onClose }) {
  const { state, me, updateWithUndo } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', logo: '', service: '풀필먼트 + CX', category: CATEGORIES[0], center: '', contact: '', phone: '', owners: { CX: '', 물류: '', 검품: '', ...(!isManager(me) && { [personFunc(state, me)]: me.id }) }, ...brand })
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  const [logoError, setLogoError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const pick = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const works = brand ? state.works.filter((w) => w.brandId === brand.id).length : 0

  const pickLogo = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const logo = await shrinkImage(file, { max: 320, clear: true })
      setForm((f) => ({ ...f, logo }))
      setLogoError('')
    } catch {
      setLogoError('이 파일은 열 수 없습니다. PNG, JPG, SVG, WebP 이미지를 선택해 주세요.')
    }
  }
  const save = (e) => {
    e.preventDefault()
    const name = form.name.trim()
    if (state.brands.some((b) => b.name === name && b.id !== brand?.id)) return setError('같은 이름의 업체가 이미 있습니다.')
    const { logo, service, category, center, contact, phone, owners } = form
    const fields = { name, logo, service, category, center, contact: contact.trim(), phone: phone.trim(), owners }
    if (brand) updateWithUndo('업체 정보를 저장했습니다.', (s) => { Object.assign(s.brands.find((b) => b.id === brand.id), fields) })
    else {
      const id = uid('b')
      updateWithUndo(`${name} 업체를 등록했습니다.`, (s) => { s.brands.push({ ...fields, id, channels: [], products: [], templates: structuredClone(s.brands[0]?.templates ?? []) }) })
      navigate(`/brands/${id}`)
    }
    onClose()
  }
  const remove = () => {
    updateWithUndo(`${brand.name} 업체를 삭제했습니다.`, (s) => {
      const gone = new Set(s.works.filter((w) => w.brandId === brand.id).map((w) => w.id))
      s.brands = s.brands.filter((b) => b.id !== brand.id)
      for (const k of ['works', 'events', 'notices']) s[k] = s[k].filter((x) => x.brandId !== brand.id)
      s.handovers.forEach((h) => { h.workIds = h.workIds.filter((x) => !gone.has(x)) })
    })
    navigate('/brands')
  }
  return (
    <Dialog side title={brand ? '업체 정보' : '업체 등록'} onClose={onClose}>
      <form className="grid gap-4" onSubmit={save}>
        <div className="flex items-center gap-4">
          <BrandLogo brand={form} className="size-20 text-2xl" />
          <div className="grid justify-items-start gap-1">
            <span className="text-sm font-semibold">BI (로고)</span>
            <div className="flex flex-wrap gap-1">
              <label className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'relative cursor-pointer focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50')}>{form.logo ? '바꾸기' : '이미지 올리기'}<input type="file" accept="image/*" aria-label="BI 이미지" onChange={pickLogo} className="absolute inset-0 cursor-pointer opacity-0" /></label>
              {form.logo && <Button type="button" variant="ghost" size="lg" className="text-muted-foreground" onClick={() => setForm((f) => ({ ...f, logo: '' }))}>빼기</Button>}
            </div>
            {logoError && <p className="text-sm text-destructive" role="alert">{logoError}</p>}
          </div>
        </div>
        <Field label="업체 이름"><Input className="h-9" required value={form.name} onChange={set('name')} />{error && <span className="text-sm font-normal text-destructive" role="alert">{error}</span>}</Field>
        <Field label="맡은 일"><Select value={form.service} onChange={pick('service')}>{SERVICES.map((s) => <Option key={s}>{s}</Option>)}</Select></Field>
        <fieldset className="grid min-w-0 gap-2.5 rounded-lg bg-muted px-4 pt-3 pb-4"><legend className="float-left mb-0.5 text-sm font-bold">부서별 담당자</legend>
          {funcsFor(form.service).map((f) => <Label key={f} className="clear-both grid grid-cols-[52px_1fr] font-semibold">{f}<PersonSelect func={f} label={`${f} 담당자`} value={form.owners[f]} onChange={(id) => setForm((x) => ({ ...x, owners: { ...x.owners, [f]: id } }))} /></Label>)}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="상품군"><Select value={form.category} onChange={pick('category')}>{CATEGORIES.map((c) => <Option key={c}>{c}</Option>)}</Select></Field>
          {hasLogistics(form.service) && <Field label="센터"><Select value={form.center} onChange={pick('center')}><Option value="">미정</Option>{CENTERS.map((c) => <Option key={c}>{c}</Option>)}</Select></Field>}
          <Field label="업체 담당자"><Input className="h-9" value={form.contact} onChange={set('contact')} /></Field>
          <Field label="연락처"><Input className="h-9" type="tel" value={form.phone} onChange={set('phone')} /></Field>
        </div>
        <div className="flex flex-wrap gap-2"><Button size="lg">{brand ? '저장' : '등록'}</Button>
          {brand && <ConfirmDelete open={asking} setOpen={setAsking} label="업체 삭제" onConfirm={remove} message={`상품 ${brand.products.length}개, 업무 ${works}건과 일정, 공지가 함께 삭제됩니다.`} />}</div>
      </form>
    </Dialog>
  )
}
