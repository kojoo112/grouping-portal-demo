import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { makeSeed } from './data/seed.js'

const KEY = 'grouping-portal-staff-v2' // v2: 일정에 기간·종일·시각 추가
const Ctx = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      // 나중에 추가된 데이터(VOC, 문의 통계)는 기본값으로 채우고, 일정의 업체 구분은 없앤다
      const saved = JSON.parse(raw)
      const seed = makeSeed()
      const brandName = (id) => saved.brands?.find((b) => b.id === id)?.name
      return {
        ...seed,
        ...saved,
        viewerId: seed.viewerId, // 시연은 CX 김차올 한 사람의 화면으로만 보여 준다
        stats: seed.stats, // 통계는 편집하지 않는 시연용 수치라 늘 새로 만든다
        events: (saved.events ?? seed.events).map(({ brandId, ...e }) =>
          brandId && brandName(brandId) && !e.title.includes(brandName(brandId)) ? { ...e, title: `${brandName(brandId)} ${e.title}` } : e,
        ),
      }
    }
  } catch { /* 저장본이 손상됐으면 기본 데이터로 시작한다 */ }
  return makeSeed()
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  const [toast, setToast] = useState(null)
  const timer = useRef(0)

  const notify = useCallback((text, undo) => {
    clearTimeout(timer.current)
    setToast({ text, undo })
    timer.current = setTimeout(() => setToast(null), undo ? 7000 : 3000)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      notify('브라우저 저장 공간이 가득 차 이번 변경은 새로고침하면 사라집니다.')
    }
  }, [state, notify])

  const update = useCallback((fn) => {
    setToast(null) // 이후 변경까지 되돌려지지 않도록 이전 되돌리기는 닫는다
    setState((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }, [])

  // 되돌리기가 가능한 변경
  const updateWithUndo = (text, fn) => {
    const before = state
    update(fn)
    notify(text, () => {
      setState((now) => ({ ...before, viewerId: now.viewerId }))
      setToast(null)
    })
  }

  const me = state.people.find((p) => p.id === state.viewerId) ?? state.people[0]

  return (
    <Ctx.Provider value={{ ...state, state, me, update, updateWithUndo, notify, reset: () => { setToast(null); setState(makeSeed()) } }}>
      {children}
      <div className="fixed bottom-6 left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2" role="status">
        {toast && (
          <div className="flex items-center gap-4 rounded-lg bg-neutral-900 px-4.5 py-3 text-sm text-white shadow-lg">
            {toast.text}
            {toast.undo && <button className="font-bold text-[#ffa36f] hover:underline" onClick={toast.undo}>되돌리기</button>}
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}
export const useStore = () => useContext(Ctx)
