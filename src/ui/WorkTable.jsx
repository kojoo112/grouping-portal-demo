import { useNavigate, Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { assigneeOf, statusOf, today } from '../domain.js'
import { downloadCsv } from '../files.js'
import { useStore } from '../store.jsx'
import { Status } from './Card.jsx'
import { timeLabel } from './format.js'
import { Due } from './parts.jsx'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const th = 'h-auto py-2.5 text-[13px] text-muted-foreground'
const small = 'max-md:p-0 max-md:text-[13px] max-md:text-muted-foreground'

// 구글 시트처럼 한 줄에 한 건씩 보는 목록. 모바일에서는 카드로 쌓인다.
export default function WorkTable({ works }) {
  const { state, side, workPath, notis, viewer } = useStore()
  const navigate = useNavigate()
  const staff = side === 'staff'
  const fresh = new Set(notis.filter((n) => n.to === viewer.id && !n.read).map((n) => n.workId))
  return (
    <div className="border-t-2 border-foreground">
      <Table className="max-md:block md:min-w-[900px] md:table-fixed">
        <TableHeader className="max-md:hidden"><TableRow className="hover:bg-transparent">
          <TableHead className={`${th} w-[132px]`}>상태</TableHead>{staff && <TableHead className={`${th} w-[104px]`}>업체</TableHead>}<TableHead className={th}>요청</TableHead><TableHead className={`${th} w-[122px]`}>채널</TableHead>
          <TableHead className={`${th} w-[64px]`}>유형</TableHead><TableHead className={`${th} w-[84px]`}>담당</TableHead><TableHead className={`${th} w-[104px]`}>등록</TableHead><TableHead className={`${th} w-[116px]`}>기한 / 결과</TableHead>
        </TableRow></TableHeader>
        <TableBody className="max-md:block">
          {works.map((w) => (
            <TableRow key={w.id} className="cursor-pointer text-[15px] max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-2.5 max-md:gap-y-1 max-md:py-3.5" onClick={() => navigate(workPath(w.id))}>
              <TableCell className="py-3 max-md:p-0"><Status work={w} /></TableCell>
              {staff && <TableCell className={`py-3 ${small}`}>{state.brands.find((b) => b.id === w.brandId)?.name}</TableCell>}
              <TableCell className="py-3 whitespace-normal max-md:order-first max-md:w-full max-md:p-0">
                <Link to={workPath(w.id)} className="font-semibold hover:underline" onClick={(e) => e.stopPropagation()}>{w.urgent && !w.done && <em className="mr-1.5 font-extrabold text-brand-strong not-italic">긴급</em>}{w.title}</Link>
                {w.comments.length > 0 && <span className="ml-2 text-[13px] whitespace-nowrap text-muted-foreground">댓글 {w.comments.length}</span>}
                {fresh.has(w.id) && <b className="ml-2 inline-block size-2 rounded-full bg-brand align-middle" role="img" aria-label="새 소식 있음" />}
              </TableCell>
              <TableCell className={`py-3 whitespace-normal ${small}`}>{w.channel || '-'}</TableCell>
              <TableCell className={`py-3 ${small}`}>{w.type}</TableCell>
              <TableCell className={`py-3 ${small}`}>{assigneeOf(state, w)?.name ?? '미선택'}</TableCell>
              <TableCell className="py-3 text-muted-foreground max-md:hidden">{timeLabel(w.createdAt)}</TableCell>
              <TableCell className={`py-3 whitespace-normal ${small}`}>{w.done ? w.result || '완료' : <Due work={w} />}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function ExportButton({ works }) {
  const { state } = useStore()
  const save = () => downloadCsv(`그루핑_업무_${today()}.csv`, [
    ['상태', '결과', '업체', '제목', '요청 내용', '채널', '유형', '담당자', '등록', '기한'],
    ...works.map((w) => [statusOf(w), w.result, state.brands.find((b) => b.id === w.brandId)?.name, w.title, w.body, w.channel, w.type, assigneeOf(state, w)?.name, new Date(w.createdAt).toLocaleString('ko-KR'), w.due]),
  ])
  return <Button variant="outline" className="h-9" disabled={!works.length} onClick={save}><Download /> 엑셀 파일로 받기</Button>
}
