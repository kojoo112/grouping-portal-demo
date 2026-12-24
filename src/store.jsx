import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { makeSeed } from './data/seed.js'
import { addNotices, KEY } from './domain.js'

const Ctx = createContext(null)
// 고객사 화면이 생기며 업무에 추가된 항목
const CARD = { wait: null, result: '', requesterId: '', body: '', files: [], comments: [], memos: [] }

function load() {
  const seed = makeSeed()
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      // 나중에 추가된 데이터(VOC, 문의 통계, 고객사)는 기본값으로 채우고, 일정의 업체 구분은 없앤다
      const saved = JSON.parse(raw)
      const brandName = (id) => saved.brands?.find((b) => b.id === id)?.name
      const works = (saved.works ?? seed.works).map((w) => {
        const base = seed.works.find((x) => x.id === w.id) ?? CARD
        return { ...Object.fromEntries(Object.keys(CARD).map((k) => [k, base[k]])), ...w }
      })
      if (!saved.clients) works.unshift(...seed.works.filter((w) => ['w15', 'w16'].includes(w.id)))
      return {
        ...seed,
        ...saved,
        works,
        clients: (saved.clients ?? seed.clients).map((c) => ({ ...seed.clients.find((x) => x.id === c.id), ...c })),
        viewerId: seed.viewerId, // 시연은 CX 김차올 한 사람의 화면으로만 보여 준다
        clientId: seed.clientId, // 고객사 화면은 오드베일 최서연 실장으로 보여 준다
        stats: seed.stats, // 통계는 편집하지 않는 시연용 수치라 늘 새로 만든다
        events: (saved.events ?? seed.events).map(({ brandId, ...e }) =>
          brandId && brandName(brandId) && !e.title.includes(brandName(brandId)) ? { ...e, title: `${brandName(brandId)} ${e.title}` } : e,
        ),
      }
    }
  } catch { /* 저장본이 손상됐으면 기본 데이터로 시작한다 */ }
  return seed
}

// 다른 창을 보고 있을 때만 PC 알림을 띄운다
function pcAlert(n, open) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || document.hasFocus()) return
  try {
    const alert = new Notification(n.title, { body: n.text, tag: n.id, icon: `${import.meta.env.BASE_URL}favicon.ico` })
    alert.onclick = () => { window.focus(); open(); alert.close() }
  } catch { /* 모바일 브라우저는 이 방식을 지원하지 않는다 */ }
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  const [toast, setToast] = useState(null)
  const timer = useRef(0)
  const saved = useRef('')
  const navigate = useNavigate()
  const side = /^\/client(\/|$)/.test(useLocation().pathname) ? 'client' : 'staff'

  const me = state.people.find((p) => p.id === state.viewerId) ?? state.people[0]
  const client = state.clients.find((c) => c.id === state.clientId) ?? state.clients[0]
  const viewer = side === 'client' ? client : me
  const workPath = useCallback((id) => (side === 'client' ? `/client/${id}` : `/work/${id}`), [side])

  const notify = useCallback((text, undo, open) => {
    clearTimeout(timer.current)
    setToast({ text, undo, open })
    timer.current = setTimeout(() => setToast(null), undo || open ? 7000 : 3000)
  }, [])

  useEffect(() => {
    const raw = JSON.stringify(state)
    if (raw === saved.current) return // 다른 창에서 받은 내용은 다시 쓰지 않는다
    try {
      localStorage.setItem(KEY, raw)
      saved.current = raw
    } catch {
      notify('브라우저 저장 공간이 가득 차 이번 변경은 새로고침하면 사라집니다.')
    }
  }, [state, notify])

  // 같은 브라우저의 다른 창(고객사 화면, 직원 화면)에서 바꾼 내용을 바로 받는다
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return
      const next = JSON.parse(e.newValue)
      const known = new Set(JSON.parse(saved.current || '{}').notis?.map((n) => n.id))
      saved.current = e.newValue
      setState(next)
      setToast(null) // 되돌리기가 상대방의 변경까지 지우지 않도록 닫는다
      const fresh = next.notis.find((n) => n.to === viewer.id && n.push && !n.read && !known.has(n.id))
      if (!fresh) return
      const open = () => { setToast(null); navigate(workPath(fresh.workId)) }
      notify(`${fresh.title}: ${fresh.text}`, null, open)
      pcAlert(fresh, open)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [viewer.id, notify, navigate, workPath])

  const update = useCallback((fn) => {
    setToast(null) // 이후 변경까지 되돌려지지 않도록 이전 되돌리기는 닫는다
    setState((prev) => {
      const next = structuredClone(prev)
      fn(next)
      addNotices(prev, next, viewer)
      return next
    })
  }, [viewer])

  // 되돌리기가 가능한 변경
  const updateWithUndo = (text, fn) => {
    const before = state
    update(fn)
    notify(text, () => {
      setState((now) => ({ ...before, viewerId: now.viewerId }))
      setToast(null)
    })
  }

  const readNotis = useCallback((workId) => {
    setState((s) => ({ ...s, notis: s.notis.map((n) => (n.to === viewer.id && !n.read && (!workId || n.workId === workId) ? { ...n, read: true } : n)) }))
  }, [viewer.id])

  return (
    <Ctx.Provider value={{ ...state, state, me, client, viewer, side, workPath, update, updateWithUndo, notify, readNotis }}>
      {children}
      <div className="fixed bottom-6 left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 md:max-w-[560px]" role="status">
        {toast && (
          <div className="flex items-center gap-4 rounded-lg bg-neutral-900 px-4.5 py-3 text-sm text-white shadow-lg">
            <span className="line-clamp-2">{toast.text}</span>
            {toast.undo && <button className="flex-none font-bold text-[#ffa36f] hover:underline" onClick={toast.undo}>되돌리기</button>}
            {toast.open && <button className="flex-none font-bold text-[#ffa36f] hover:underline" onClick={toast.open}>열기</button>}
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}
export const useStore = () => useContext(Ctx)
