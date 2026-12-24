import { useEffect, useRef, useState } from 'react'
import { Paperclip, X } from 'lucide-react'
import { fileSize, MAX_FILE, readFile } from '../files.js'
import Dialog from './Dialog.jsx'
import { Button } from '@/components/ui/button'

function useFileUrl(id) {
  const [url, setUrl] = useState(null) // null 불러오는 중, '' 찾을 수 없음
  useEffect(() => {
    let live = true
    let made = ''
    readFile(id).then((blob) => {
      if (!live) return
      made = blob ? URL.createObjectURL(blob) : ''
      setUrl(made)
    }).catch(() => { if (live) setUrl('') })
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [id])
  return url
}

// 사진과 영상은 바로 보여 주고, 나머지는 내려받는다
export function FileList({ files }) {
  if (!files?.length) return null
  return <ul className="mt-2.5 flex flex-wrap items-start gap-2">{files.map((f) => <li key={f.id} className="max-w-full"><FileItem file={f} /></li>)}</ul>
}
function FileItem({ file: f }) {
  const url = useFileUrl(f.id)
  const [open, setOpen] = useState(false)
  const [broken, setBroken] = useState(false) // 브라우저가 열지 못하는 형식(HEIC 등)은 내려받게 한다
  if (url === null) return <span className="text-sm text-muted-foreground">{f.name} 불러오는 중</span>
  if (url === '') return <span className="text-sm text-muted-foreground">{f.name} (파일을 찾을 수 없습니다)</span>
  if (!broken && f.type.startsWith('image/')) {
    return (
      <>
        <button type="button" className="block overflow-hidden rounded-md border" onClick={() => setOpen(true)} aria-label={`${f.name} 크게 보기`}><img src={url} alt={f.name} className="h-28 max-w-[220px] object-cover" onError={() => setBroken(true)} /></button>
        {open && <Dialog title={f.name} wide onClose={() => setOpen(false)}><img src={url} alt={f.name} className="mx-auto max-h-[70dvh] rounded-md" /><Button asChild variant="outline" size="lg" className="w-fit"><a href={url} download={f.name}>내려받기</a></Button></Dialog>}
      </>
    )
  }
  if (!broken && f.type.startsWith('video/')) return <video src={url} controls preload="metadata" className="max-h-60 max-w-full rounded-md border bg-black" aria-label={f.name} onError={() => setBroken(true)} />
  return <a href={url} download={f.name} className="flex max-w-full items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm hover:bg-muted"><Paperclip className="size-4 flex-none text-muted-foreground" /><span className="truncate">{f.name}</span><span className="flex-none text-muted-foreground">{fileSize(f.size)} 내려받기</span></a>
}

// 보내기 전 첨부 목록. 화면 캡처를 입력칸에 붙여넣으면 onPasteFiles로 받는다.
export function useAttach() {
  const [picked, setPicked] = useState([])
  const [error, setError] = useState('')
  const add = (list) => {
    const files = [...list]
    const big = files.filter((f) => f.size > MAX_FILE)
    setError(big.length ? `${big.map((f) => f.name).join(', ')}: 50MB가 넘어 첨부하지 못했습니다.` : '')
    setPicked((p) => [...p, ...files.filter((f) => f.size <= MAX_FILE)])
  }
  const onPasteFiles = (e) => {
    // 엑셀에서 복사한 글은 그림도 함께 들어 있으므로 글이 있으면 글만 붙인다
    if (!e.clipboardData.files.length || e.clipboardData.getData('text/plain')) return
    e.preventDefault()
    add(e.clipboardData.files)
  }
  return { picked, error, setError, add, onPasteFiles, remove: (i) => setPicked((p) => p.filter((_, j) => j !== i)), clear: () => { setPicked([]); setError('') } }
}
export function AttachPicker({ attach }) {
  const input = useRef(null)
  return (
    <div>
      <input ref={input} type="file" multiple className="sr-only" tabIndex={-1} aria-label="첨부할 파일" onChange={(e) => { attach.add(e.target.files); e.target.value = '' }} />
      <Button type="button" variant="outline" size="sm" onClick={() => input.current.click()}><Paperclip /> 파일 첨부</Button>
      {attach.picked.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">{attach.picked.map((f, i) => <li key={i} className="flex max-w-full items-center gap-1.5 rounded-md bg-muted py-1 pr-1 pl-2.5 text-[13px]"><span className="truncate">{f.name || '붙여넣은 이미지'}</span><span className="flex-none text-muted-foreground">{fileSize(f.size)}</span><button type="button" className="rounded p-1 hover:bg-foreground/10" aria-label={`${f.name || '이미지'} 빼기`} onClick={() => attach.remove(i)}><X className="size-3.5" /></button></li>)}</ul>}
      {attach.error && <p role="alert" className="mt-2 text-sm font-semibold text-brand-strong">{attach.error}</p>}
    </div>
  )
}
