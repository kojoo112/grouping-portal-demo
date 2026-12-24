// 업무 유형별 진행 단계. dept가 그 단계를 처리할 부서다.
export const FUNCS = ['CX', '물류', '검품']
export const SERVICES = ['풀필먼트', 'CX', '풀필먼트 + CX', '보관']
export const hasCx = (service) => service.includes('CX')
export const hasLogistics = (service) => service !== 'CX'

const cx = (label) => ({ dept: 'CX', label })
const wh = (label) => ({ dept: '물류', label })
const qc = (label) => ({ dept: '검품', label })

const FLOWS = {
  교환: [cx('접수'), wh('회수'), qc('상태 확인'), wh('교환품 출고'), cx('고객 안내')],
  반품: [cx('접수'), wh('회수'), qc('상태 확인'), cx('환불 안내')],
  배송: [cx('접수'), wh('출고 확인'), cx('고객 안내')],
  입고: [wh('입고 확인'), qc('입고 상태 확인'), wh('입고 완료')],
  품절: [cx('접수'), cx('안내 문구 반영')],
  기타: [cx('접수'), cx('처리')],
}
export const TYPES = Object.keys(FLOWS)

// CX만 이용하는 고객사는 물류·검품 단계가, 물류만 이용하는 고객사는 CX 단계가 없다.
export function stagesFor(type, service) {
  const stages = FLOWS[type].filter((s) => (s.dept === 'CX' ? hasCx(service) : hasLogistics(service)))
  return stages.length ? stages : [hasCx(service) ? cx('처리') : wh('처리')]
}

const PUBLIC_TEXT = {
  접수: '접수했습니다. 확인 후 진행하겠습니다.',
  회수: '택배사에 회수를 접수했습니다.',
  '상태 확인': '상품 상태를 확인했습니다.',
  '교환품 출고': '교환 상품을 출고했습니다.',
  '고객 안내': '고객님께 처리 결과를 안내했습니다.',
  '환불 안내': '환불 처리하고 고객님께 안내했습니다.',
  '출고 확인': '출고 상태를 확인했습니다.',
  '입고 확인': '상품이 센터에 도착했습니다.',
  '입고 상태 확인': '검품을 마쳤습니다.',
  '입고 완료': '입고를 완료했습니다. 판매 가능한 상태입니다.',
  '안내 문구 반영': '판매 채널에 안내 문구를 반영했습니다.',
  처리: '요청하신 내용을 처리했습니다.',
}
export const publicTextFor = (stage) => PUBLIC_TEXT[stage.label] ?? ''

export const CHANNELS = [
  '무신사', '29CM', 'W컨셉', '스마트스토어', '카페24', '쿠팡', '에이블리', '카카오 선물하기',
  '카카오 메이커스', '11번가', '식스샵', '텐바이텐', '한섬 EQL', '더현대Hi', 'SI빌리지', 'ZVZO', '쇼피파이',
]

// 이 서비스를 맡으면 담당자가 필요한 부서
export const funcsFor = (service) => FUNCS.filter((f) => (f === 'CX' ? hasCx(service) : hasLogistics(service)))

// 업무를 완료할 때 고르는 처리 결과
const RESULTS = {
  교환: ['교환 완료', '색상·옵션 변경', '취소·환불', '교환 철회'],
  반품: ['환불 완료', '교환으로 변경', '반품 철회', '반품 불가'],
  배송: ['배송 확인', '재발송', '취소·환불'],
  입고: ['정상 입고', '수량 차이 있음', '불량 있음'],
  품절: ['안내 반영', '색상·옵션 변경', '취소·환불', '재입고 대기'],
  기타: ['처리 완료', '취소·환불', '처리 불가'],
}
export const resultsFor = (type) => RESULTS[type] ?? RESULTS.기타
