// 첨부파일 보관. localStorage는 5MB 안팎이라 파일 본문은 IndexedDB에 두고, 업무 카드에는 이름과 크기만 적는다.
import { uid } from './domain.js'

export const MAX_FILE = 50 * 1024 * 1024
let opening
function db() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('grouping-portal-files', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('files')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => { opening = undefined; reject(req.error) }
  })
  return opening
}

// 모두 저장되거나 하나도 저장되지 않는다
export async function saveFiles(list) {
  if (!list.length) return []
  const conn = await db()
  const metas = list.map((f) => ({ id: uid('f'), name: f.name || '붙여넣은 이미지.png', type: f.type, size: f.size }))
  await new Promise((resolve, reject) => {
    const tx = conn.transaction('files', 'readwrite')
    metas.forEach((m, i) => tx.objectStore('files').put(list[i], m.id))
    tx.oncomplete = resolve
    tx.onerror = tx.onabort = () => reject(tx.error)
  })
  return metas
}
export async function readFile(id) {
  const conn = await db()
  return new Promise((resolve, reject) => {
    const req = conn.transaction('files').objectStore('files').get(id)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
export async function clearFiles() {
  const conn = await db()
  conn.transaction('files', 'readwrite').objectStore('files').clear()
}

export const fileSize = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))}KB` : `${(n / 1024 / 1024).toFixed(1)}MB`)

// 엑셀에서 바로 열리는 CSV. 수식으로 읽힐 수 있는 값은 앞에 '를 붙인다.
export function downloadCsv(name, rows) {
  const cell = (v) => {
    const text = String(v ?? '')
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
  }
  const url = URL.createObjectURL(new Blob([`\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
