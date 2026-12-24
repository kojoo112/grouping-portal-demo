import { useState } from 'react'
import { funcsFor } from '../../data/flow.js'
import { CLIENT_ROLES } from '../../domain.js'
import { useStore } from '../../store.jsx'
import BrandLogo from '../../ui/BrandLogo.jsx'
import { Field } from '../../ui/parts.jsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const H2 = 'mb-4 border-t-2 border-foreground pt-4 text-lg font-extrabold tracking-tight'

export default function ProfilePage() {
  const { client, brands, people, updateWithUndo } = useStore()
  const brand = brands.find((b) => b.id === client.brandId)
  if (!brand) return null
  const manager = client.role === 'manager'
  const mine = { name: client.name, title: client.title ?? '', phone: client.phone ?? '', email: client.email ?? '' }
  const company = { contact: brand.contact ?? '', phone: brand.phone ?? '' }
  const saveMine = (form) => updateWithUndo('내 정보를 저장했습니다.', (s) => { Object.assign(s.clients.find((c) => c.id === client.id), form) })
  const saveCompany = (form) => updateWithUndo('회사 정보를 저장했습니다.', (s) => { Object.assign(s.brands.find((b) => b.id === brand.id), form) })
  const facts = [
    ...funcsFor(brand.service).map((f) => [`${f} 담당`, people.find((p) => p.id === brand.owners[f])?.name ?? '배정 중']),
  ]
  return (
    <main className="mx-auto w-full max-w-[1000px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <p className="text-muted-foreground">{brand.name} · {CLIENT_ROLES[client.role]}</p>
      <h1 className="mb-7 text-[22px] font-extrabold tracking-tight md:text-[28px]">내 정보</h1>
      <div className="grid items-start gap-x-12 gap-y-11 md:grid-cols-2">
        <section><h2 className={H2}>개인 정보</h2>
          {/* 저장·되돌리기·다른 창의 변경 뒤에는 저장된 값으로 다시 채운다 */}
          <Form key={JSON.stringify(mine)} value={mine} onSave={saveMine} fields={[
            ['name', '이름', { required: true, autoComplete: 'name' }], ['title', '직책', { autoComplete: 'organization-title' }],
            ['phone', '연락처', { type: 'tel', autoComplete: 'tel' }], ['email', '이메일', { type: 'email', autoComplete: 'email' }],
          ]} />
        </section>
        <section><h2 className={H2}>회사</h2>
          <div className="mb-5 flex items-center gap-4"><BrandLogo brand={brand} className="size-16 text-2xl" /><div><strong className="block text-lg">{brand.name}</strong><span className="text-sm text-muted-foreground">{brand.service}</span></div></div>
          <Form key={JSON.stringify(company)} value={company} onSave={saveCompany} disabled={!manager} fields={[['contact', '대표 담당자', {}], ['phone', '대표 연락처', { type: 'tel' }]]} />
          {!manager && <p className="mt-4 text-sm text-muted-foreground">회사 정보는 고객사 관리자만 고칠 수 있습니다.</p>}
        </section>
        <section className="md:col-span-2"><h2 className={H2}>그루핑 담당자</h2>
          <dl className="flex flex-wrap gap-x-12 gap-y-4">{facts.map(([k, v]) => <div key={k}><dt className="text-[13px] text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          <p className="mt-4 text-sm text-muted-foreground">그루핑에서 관리하는 정보입니다. 바꿔야 하면 새 요청으로 알려 주세요.</p>
        </section>
      </div>
    </main>
  )
}

function Form({ value, fields, onSave, disabled }) {
  const [form, setForm] = useState(value)
  const next = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]))
  const changed = Object.keys(value).some((k) => next[k] !== value[k])
  const blank = fields.some(([k, , more]) => more.required && !next[k])
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(next) }}>
      <fieldset disabled={disabled} className="grid min-w-0 gap-4">
        {fields.map(([k, label, more]) => <Field key={k} label={label} hint={more.required && '필수'}><Input className="h-9" {...more} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} /></Field>)}
        {!disabled && <Button size="lg" className="w-fit" disabled={!changed || blank}>저장</Button>}
      </fieldset>
    </form>
  )
}
