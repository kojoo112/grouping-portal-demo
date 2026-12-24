import { hasLogistics } from '../data/flow.js'
import Flat from './Flat.jsx'
import { won } from './format.js'

// 상품 카드 목록. 직원의 업체 화면과 고객사의 판매 상품 화면이 같이 쓴다.
export default function ProductGrid({ brand, products = brand.products, editable, onPick }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
      {products.map((p) => (
        <li key={p.id}><button disabled={!editable} onClick={() => onPick(p)} className="group/product block w-full rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer">
          <Flat product={p} />
          <strong className="mt-2.5 block group-hover/product:underline">{p.name}</strong><span className="block">{won(p.price)}</span><small className="block text-sm text-muted-foreground">{p.options}</small>
          {hasLogistics(brand.service) && <small className="block text-sm text-muted-foreground">검품 기준 {p.qc.length}개</small>}
        </button></li>
      ))}
    </ul>
  )
}
