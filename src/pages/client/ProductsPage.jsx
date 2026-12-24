import { useState } from 'react'
import { useStore } from '../../store.jsx'
import ProductGrid from '../../ui/ProductGrid.jsx'
import ProductPanel from '../ProductPanel.jsx'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function ProductsPage() {
  const { client, brands } = useStore()
  const [editing, setEditing] = useState(null)
  const [query, setQuery] = useState('')
  const brand = brands.find((b) => b.id === client.brandId)
  if (!brand) return null
  const list = brand.products.filter((p) => `${p.name} ${p.options}`.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div><p className="text-muted-foreground">{brand.name}</p>
          <h1 className="text-[22px] font-extrabold tracking-tight md:text-[28px]">판매 상품 <span className="text-brand-strong">{brand.products.length}</span></h1></div>
        <Button size="lg" onClick={() => setEditing({})}>상품 등록</Button>
      </div>
      <Input type="search" className="mb-6 h-9 md:max-w-[360px]" aria-label="상품 검색" placeholder="상품명, 옵션" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ProductGrid brand={brand} products={list} editable onPick={setEditing} />
      {!list.length && <p className="py-5 text-muted-foreground">{brand.products.length ? '조건에 맞는 상품이 없습니다.' : '등록된 상품이 없습니다. 상품을 등록하면 요청할 때 고를 수 있습니다.'}</p>}
      {editing && <ProductPanel brand={brand} product={editing} onClose={() => setEditing(null)} />}
    </main>
  )
}
