import { cn } from '@/lib/utils'

// 업체 BI. 올린 로고가 없으면 업체 이름 첫 글자를 보여 준다. 이름이 늘 옆에 있어 화면 낭독기에는 읽히지 않게 한다.
export default function BrandLogo({ brand, className }) {
  return (
    <span aria-hidden="true" className={cn('grid size-10 flex-none place-items-center overflow-hidden rounded-lg border bg-white font-bold text-muted-foreground', className)}>
      {brand.logo ? <img src={brand.logo} alt="" className="size-full object-contain p-1" /> : brand.name.trim().slice(0, 1)}
    </span>
  )
}
