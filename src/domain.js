// 권한, 조직, 담당자 계산. 화면은 여기 함수만 쓰고, 나중에 서버로 옮길 규칙도 여기 모아 둔다.
export const KEY = 'grouping-portal-staff-v2' // 브라우저 저장 이름. v2: 일정에 기간·종일·시각 추가
export const ROLES = { super: '슈퍼계정', admin: '관리자', staff: '직원' }

export const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromISO = (v) => new Date(`${v.slice(0, 10)}T00:00:00`)
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const today = () => toISO(new Date())
export const daysUntil = (v) => Math.round((fromISO(v) - fromISO(today())) / 86400000)
export const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7))
export const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const isManager = (p) => p.role !== 'staff'
// 관리자 계정은 슈퍼계정만 고칠 수 있다
export const canEditPerson = (me, p) => me.role === 'super' || (me.role === 'admin' && p.role === 'staff')

// 담당 업무(CX·물류·검품)는 최상위 부서에 정하고 하위 팀이 물려받는다
export function funcOf(s, deptId) {
  const dept = s.depts.find((d) => d.id === deptId)
  if (!dept) return ''
  return dept.parentId ? funcOf(s, dept.parentId) : dept.func
}
export const personFunc = (s, p) => funcOf(s, p.deptId)
export const peopleIn = (s, func) => s.people.filter((p) => personFunc(s, p) === func)

export const NOBODY = 'none' // 업체 담당자가 있어도 이 업무만 담당자 미선택으로 둔다
export const stageOf = (w) => w.stages[w.step]
export function assigneeOf(s, w) {
  const func = stageOf(w).dept
  const id = w.override?.[func] || s.brands.find((b) => b.id === w.brandId)?.owners[func]
  return s.people.find((p) => p.id === id)
}
export const ownedBrands = (s, id) => s.brands.filter((b) => Object.values(b.owners).includes(id))
export const openWorksOf = (s, id) => s.works.filter((w) => !w.done && assigneeOf(s, w)?.id === id)

export function visibleBrands(s, me) {
  if (isManager(me)) return s.brands
  const extra = new Set(openWorksOf(s, me.id).map((w) => w.brandId))
  return s.brands.filter((b) => Object.values(b.owners).includes(me.id) || extra.has(b.id))
}
export const visibleWorks = (s, me) => {
  const ids = new Set(visibleBrands(s, me).map((b) => b.id))
  return s.works.filter((w) => ids.has(w.brandId))
}
export const visibleNotices = (s, me) => {
  const ids = new Set(visibleBrands(s, me).map((b) => b.id))
  return s.notices.filter((n) => !n.brandId || ids.has(n.brandId)).toSorted((a, b) => b.at.localeCompare(a.at))
}
// 담당자가 미선택이면 그 단계의 업체 담당자가 처리하거나 담당자를 정할 수 있다
export function canAct(s, me, w) {
  if (w.done) return false
  const who = assigneeOf(s, w)
  return isManager(me) || (who ? who.id === me.id : s.brands.find((b) => b.id === w.brandId)?.owners[stageOf(w).dept] === me.id)
}
// 업체 정보·담당자·채널·상품을 고치고 업체를 지울 수 있는 사람: 관리자와 그 업체 담당자. 등록은 직원 누구나 한다.
export const ownsBrand = (me, b) => isManager(me) || Object.values(b.owners).includes(me.id)

export const isLate = (w) => !w.done && !!w.due && daysUntil(w.due) < 0
export const isDueToday = (w) => !w.done && w.due === today()
export const stalledDays = (w) => (w.done ? 0 : Math.max(0, -daysUntil(toISO(new Date(w.logs.at(-1)?.at ?? w.createdAt)))))
// 관리자가 들여다봐야 하는 업무
export const isBlocked = (s, w) => !w.done && (isLate(w) || stalledDays(w) >= 2 || !assigneeOf(s, w))
export const byDue = (a, b) => Number(b.urgent) - Number(a.urgent) || (a.due || '9999').localeCompare(b.due || '9999')

// 한 사람이 맡던 업체와 업무를 다른 사람에게 넘긴다 (draft를 직접 수정)
export function handOff(s, fromId, toId) {
  for (const b of s.brands) for (const f of Object.keys(b.owners)) if (b.owners[f] === fromId) b.owners[f] = toId
  for (const w of s.works) for (const f of Object.keys(w.override ?? {})) if (w.override[f] === fromId) w.override[f] = toId
}
export const hasDuties = (s, id) => ownedBrands(s, id).length > 0 || openWorksOf(s, id).length > 0

// ── 고객사와 함께 보는 업무 카드 ──
export const CLIENT_ROLES = { manager: '고객사 관리자', member: '고객사 담당자' }
export const isClient = (p) => !!p.brandId

export function statusOf(w) {
  if (w.done) return '완료'
  if (w.ask) return '업체 답변 대기'
  if (w.wait) return '소비자 답변 대기'
  return w.step === 0 && !w.logs.length ? '접수' : '처리 중'
}
// 고객사는 자기 업체의 업무만 본다
export const clientWorks = (s, client) => s.works.filter((w) => w.brandId === client.brandId)
// 그루핑이 손대기 전까지만 고객사가 요청을 취소할 수 있다
export const canCancel = (client, w) => w.brandId === client.brandId && w.requesterId === client.id && statusOf(w) === '접수'

// 붙여넣은 글의 첫 줄로 제목을 만든다. 메신저 복사본 앞의 [이름] [오후 5:41]은 뺀다.
export function titleFrom(text) {
  const line = text.split('\n').map((l) => l.replace(/^\[[^\]]+\]\s*\[(오전|오후)\s*\d{1,2}:\d{2}\]\s*/, '').trim()).find(Boolean) ?? ''
  return line.length > 40 ? `${line.slice(0, 40)}…` : line
}

// 알림 받을 사람. 고객사는 요청한 사람과 댓글을 쓴 사람, 그루핑은 지금 담당자와 댓글을 쓴 사람이다.
function clientAudience(s, w) {
  const requester = w.requesterId || s.clients.find((c) => c.brandId === w.brandId)?.id
  return [requester, ...w.comments.filter((c) => c.side === 'client').map((c) => c.byId)]
}
function staffAudience(s, w) {
  const who = assigneeOf(s, w)
  const func = stageOf(w).dept
  // 담당자가 없으면 업체 담당자와 부서 관리자가 받아서 정한다
  const owners = who ? [who.id] : [s.brands.find((b) => b.id === w.brandId)?.owners[func], ...s.people.filter((p) => isManager(p) && personFunc(s, p) === func).map((p) => p.id)]
  return [...owners, ...w.comments.filter((c) => c.side === 'staff').map((c) => c.byId)]
}

// 변경 전후를 비교해 알림을 만든다. 어느 화면에서 바꾸든 이 규칙 하나를 지난다.
// 한 번에 바뀐 내용은 한 건으로 묶고, 바꾼 본인에게는 보내지 않는다. 내부 메모는 비교하지 않는다.
// push: 바로 알려야 하는 알림(새 요청, 내 차례, 댓글, 확인 요청, 완료). 나머지는 종 아이콘에만 쌓인다.
export function addNotices(prev, next, actor) {
  const at = new Date().toISOString()
  const send = (ids, w, text, push) => {
    for (const to of new Set(ids)) if (to && to !== actor.id) next.notis.unshift({ id: uid('k'), to, workId: w.id, title: w.title, text, push, at, read: false })
  }
  for (const w of next.works) {
    const old = prev.works.find((x) => x.id === w.id)
    if (!old) { send(staffAudience(next, w), w, !assigneeOf(next, w) ? '담당자를 정해 주세요. 새 업무가 등록됐습니다.' : isClient(actor) ? '새 요청이 등록됐습니다.' : '새 업무를 맡았습니다.', true); continue }
    const comment = w.comments.length > old.comments.length ? w.comments.at(-1) : null
    const said = comment && `${comment.who}: ${comment.text || '파일을 보냈습니다.'}`
    const who = assigneeOf(next, w)
    const before = assigneeOf(prev, old)
    const status = statusOf(w)
    const rewritten = isClient(actor) && (w.title !== old.title || w.body !== old.body || w.due !== old.due || w.urgent !== old.urgent)

    // 고객사에 보내는 알림
    if (w.done && !old.done) send(clientAudience(next, w), w, `완료했습니다. ${w.result ?? ''}`.trim(), true)
    else if (w.ask && !old.ask) send(clientAudience(next, w), w, `확인이 필요합니다. ${w.ask.q}`, true)
    else if (comment?.side === 'staff') send(clientAudience(next, w), w, said, true)
    else if (!w.done) {
      const parts = []
      if (status !== statusOf(old)) parts.push(`상태: ${status}`)
      if (w.step !== old.step) parts.push(`진행: ${stageOf(w).label}`)
      if (who?.id !== before?.id) parts.push(`담당자: ${who?.name ?? '미선택'}`)
      if (parts.length) send(clientAudience(next, w), w, parts.join(' · '), false)
    }

    // 그루핑 직원에게 보내는 알림
    if (isClient(actor) && w.done && !old.done) send(staffAudience(next, w), w, '고객사가 요청을 취소했습니다.', true)
    else if (isClient(actor) && old.ask && !w.ask) send(staffAudience(next, w), w, '고객사가 답변했습니다.', true)
    else if (comment?.side === 'client') send(staffAudience(next, w), w, said, true)
    else if (!w.done && who && (who.id !== before?.id || w.step !== old.step)) send([who.id], w, `내 차례입니다: ${stageOf(w).label}`, true)
    else if (comment?.side === 'staff') send(staffAudience(next, w), w, said, true)
    else if (rewritten) send(staffAudience(next, w), w, '고객사가 카드 내용을 수정했습니다.', true)
  }
  next.notis = next.notis.slice(0, 200)
}
