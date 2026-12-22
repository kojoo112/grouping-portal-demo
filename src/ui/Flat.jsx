// 패션 작업지시서의 도식화처럼 그린 상품 그림. 사진이 있으면 사진을 쓴다.
const SHAPES = {
  coat: (
    <>
      <path d="M44 18 30 26v102h60V26L76 18" /><path d="M30 26 17 40l-5 62 13 2 5-44M90 26l13 14 5 62-13 2-5-44" />
      <path d="M44 18q16 9 32 0M44 18l-6 18 8 5-4 7 18 20 18-20-4-7 8-5-6-18M60 68v60" />
      <path d="M35 90h16v5H35zM69 90h16v5H69z" /><path className="fill-none [stroke-dasharray:2_1.6] [stroke-width:.6]" d="M32 124h56M13 97l13 2M107 97l-13 2" />
      <circle cx="64.500" cy="75" r="1.800" /><circle cx="64.500" cy="88" r="1.800" /><circle cx="64.500" cy="101" r="1.800" /><circle cx="64.500" cy="114" r="1.800" />
    </>
  ),
  bag: (
    <>
      <path d="M28 56h64l6 68H22z" /><path d="M43 56c0-46 34-46 34 0M48 56c0-38 24-38 24 0" />
      <path className="fill-none [stroke-dasharray:2_1.6] [stroke-width:.6]" d="M28 61h64M23 119h74" /><path d="M43 56v12h5V56M72 56v12h5V56" />
    </>
  ),
  knit: (
    <>
      <path d="M43 26 28 33v79h64V33l-15-7q-17 13-34 0z" /><path d="M47 24.500q13 5 26 0" /><path d="M39 28q21 17 42 0" /><path d="M28 33 15 48l-3 58h13l3-46M92 33l13 15 3 58H95l-3-46" />
      <path className="fill-none [stroke-dasharray:2_1.6] [stroke-width:.6]" d="M28 104h64M12 99h13M95 99h13" /><path d="M36 104v8M44 104v8M52 104v8M60 104v8M68 104v8M76 104v8M84 104v8" />
    </>
  ),
  pants: (
    <>
      <path d="M40 16h40l10 110H66L60 56l-6 70H30z" /><path d="M39.300 24h41.400M60 24v32M60 24q5 13 0 19" /><path d="M41 26q0 12-4 17M79 26q0 12 4 17M50 24l-3 34M70 24l3 34" />
      <path className="fill-none [stroke-dasharray:2_1.6] [stroke-width:.6]" d="M31 121h23M66 121h23" />
    </>
  ),
  shirt: (
    <>
      <path d="M46 24 30 31v83q30 7 60 0V31l-16-7" /><path d="M30 31 16 46l-3 54 13 2 4-42M90 31l14 15 3 54-13 2-4-42" />
      <path d="M46 24q14 7 28 0l3 9-10 7-7-10-7 10-10-7zM57 34v83M63 34v83M69 54h14v15l-7 4-7-4z" /><circle cx="60" cy="50" r="1.300" /><circle cx="60" cy="67" r="1.300" /><circle cx="60" cy="84" r="1.300" /><circle cx="60" cy="101" r="1.300" />
    </>
  ),
}
const BOX = 'block aspect-[6/7] w-full rounded-md bg-muted object-cover'
export default function Flat({ product, className = '' }) {
  if (product?.photo) return <img className={`${BOX} ${className}`} src={product.photo} alt={product.name} />
  if (!product) return null
  return (
    <svg className={`${BOX} fill-white stroke-foreground p-[9%] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.1] ${className}`} viewBox="0 0 120 140" role="img" aria-label={`${product.name} 도식`}>
      {SHAPES[product.flat] ?? <path d="M32 46h56v56H32zM32 88l18-18 14 14 9-8 15 14" />}
    </svg>
  )
}
