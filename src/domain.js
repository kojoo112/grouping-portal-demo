// 권한, 조직, 담당자 계산. 화면은 여기 함수만 쓰고, 나중에 서버로 옮길 규칙도 여기 모아 둔다.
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
export const canAct = (s, me, w) => !w.done && (isManager(me) || assigneeOf(s, w)?.id === me.id)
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
