const DAYS = '일월화수목금토'
const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const won = (n) => `${Number(n || 0).toLocaleString('ko-KR')}원`

export function dueLabel(value, done) {
  if (!value) return { text: '기한 없음', late: false }
  const d = new Date(`${value}T00:00:00`)
  const diff = Math.round((d - start(new Date())) / 86400000)
  const date = `${d.getMonth() + 1}.${d.getDate()} (${DAYS[d.getDay()]})`
  if (done) return { text: date, late: false }
  if (diff < 0) return { text: `${-diff}일 지남`, late: true }
  if (diff === 0) return { text: '오늘까지', late: true }
  if (diff === 1) return { text: '내일까지', late: false }
  return { text: date, late: false }
}
export function timeLabel(value) {
  const d = new Date(value)
  const diff = Math.round((start(d) - start(new Date())) / 86400000)
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  const date = diff === 0 ? '오늘' : diff === -1 ? '어제' : `${d.getMonth() + 1}.${d.getDate()}`
  return `${date} ${time}`
}
