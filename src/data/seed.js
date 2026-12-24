// 모두 가상 데이터. 날짜는 처음 연 날을 기준으로 계산해 언제 시연해도 어색하지 않게 한다.
import { stagesFor } from './flow.js'
import { addDays, mondayOf, toISO } from '../domain.js'

const day = (n) => toISO(addDays(new Date(), n))
const wk = (n) => toISO(addDays(mondayOf(new Date()), n))
const at = (n, time) => `${day(n)}T${time}:00`
const ch = (name, returnFee, exchangeFee, cutoff, note = '') => ({ id: name, name, returnFee, exchangeFee, cutoff, note })
const pr = (id, name, flat, price, options, qc = []) => ({ id, name, flat, price, options, qc })

const templates = () => [
  { id: 't1', title: '교환 접수', body: '안녕하세요, {브랜드}입니다.\n교환 접수가 완료되었습니다. {채널} 구매 건의 교환 배송비는 {교환비}이며, 상품에 이상이 있는 경우에는 저희가 부담합니다.\n회수 기사님이 1~2일 안에 방문할 예정입니다.' },
  { id: 't2', title: '반품 접수', body: '안녕하세요, {브랜드}입니다.\n반품 접수가 완료되었습니다. {채널} 구매 건의 반품 배송비는 {반품비}입니다.\n상품이 도착하면 상태를 확인한 뒤 환불을 진행하겠습니다.' },
  { id: 't3', title: '당일 출고 문의', body: '안녕하세요, {브랜드}입니다.\n{마감} 이전에 결제하신 주문은 당일 출고됩니다. 이후 주문은 다음 영업일에 출고되는 점 양해 부탁드립니다.' },
]

export function makeSeed() {
  const depts = [
    { id: 'd0', name: '경영지원', parentId: null, func: '' },
    { id: 'd1', name: 'CX본부', parentId: null, func: 'CX' },
    { id: 'd11', name: '상담 1팀', parentId: 'd1', func: '' },
    { id: 'd12', name: '상담 2팀', parentId: 'd1', func: '' },
    { id: 'd2', name: '물류본부', parentId: null, func: '물류' },
    { id: 'd21', name: '양주 센터', parentId: 'd2', func: '' },
    { id: 'd22', name: '고양 센터', parentId: 'd2', func: '' },
    { id: 'd3', name: '품질관리팀', parentId: null, func: '검품' },
  ]
  const who = (id, name, title, deptId, role = 'staff') => ({ id, name, title, deptId, role })
  const people = [
    who('u1', '한재경', '이사', 'd0', 'super'),
    who('u2', '정해린', '본부장', 'd1', 'admin'),
    who('u3', '오민석', '본부장', 'd2', 'admin'),
    who('s1', '김차올', '프로', 'd11'),
    who('s4', '윤아름', '프로', 'd11'),
    who('s5', '서동현', '팀장', 'd12'),
    who('s2', '박지훈', '팀장', 'd21'),
    who('s6', '강태오', '프로', 'd22'),
    who('s3', '이수민', '팀장', 'd3'),
    who('s7', '문가은', '프로', 'd3'),
  ]
  const brands = [
    {
      id: 'b1', name: '오드베일', service: '풀필먼트 + CX', category: '의류 / 잡화', center: '양주 1 센터', contact: '최서연 실장', phone: '010-0000-0101',
      owners: { CX: 's1', 물류: 's2', 검품: 's3' },
      channels: [
        ch('무신사', '무료', '5,000원', '14:00', '무료 반품은 첫 1회만'), ch('29CM', '3,000원', '6,000원', '13:00', '선물 포장 주문은 다음 날 출고'),
        ch('W컨셉', '3,000원', '6,000원', '14:00'), ch('스마트스토어', '3,500원', '7,000원', '15:00', '톡톡 문의는 17시까지'), ch('카페24', '3,000원', '6,000원', '15:00', '회원 등급별 쿠폰 확인'),
      ],
      products: [
        pr('p1', '하프 카 코트', 'coat', 248000, '페이디드 블랙, 오트 / 1, 2', ['단추 4개 고정 상태', '안감 올풀림', '주머니 좌우 높이']),
        pr('p2', '나일론 토트백', 'bag', 89000, '블랙 / 원사이즈', ['손잡이 박음질', '바닥면 오염']),
        pr('p3', '울 크루넥 니트', 'knit', 118000, '차콜, 아이보리 / S, M', ['보풀', '목둘레 늘어남', '실밥 제거']),
        pr('p4', '와이드 턱 팬츠', 'pants', 132000, '그레이, 블랙 / 1, 2, 3', ['지퍼 작동', '밑단 길이 좌우 차이']),
      ],
    },
    {
      id: 'b2', name: '린넨하루', service: 'CX', category: '의류 / 잡화', center: '', contact: '윤지호 대표', phone: '010-0000-0202', owners: { CX: 's1', 물류: '', 검품: '' },
      channels: [ch('카페24', '3,000원', '6,000원', '12:00'), ch('에이블리', '3,000원', '6,000원', '12:00', '판매자 채팅으로만 응대'), ch('카카오 선물하기', '3,500원', '7,000원', '11:00', '받는 분께 직접 연락하지 않기')],
      products: [pr('p5', '워시드 린넨 셔츠', 'shirt', 69000, '화이트, 세이지 / Free'), pr('p6', '린넨 밴딩 팬츠', 'pants', 59000, '내추럴 / S, M, L')],
    },
    {
      id: 'b3', name: '포우테일', service: '풀필먼트', category: '생활 / 건강', center: '고양 센터', contact: '한도윤 팀장', phone: '010-0000-0303', owners: { CX: '', 물류: 's2', 검품: 's7' },
      channels: [ch('쿠팡', '5,000원', '10,000원', '16:00'), ch('스마트스토어', '3,000원', '6,000원', '16:00')],
      products: [pr('p7', '산책용 숄더백', 'bag', 42000, '카키, 베이지', ['버클 잠김', '원단 오염'])],
    },
    {
      id: 'b4', name: '노스헬름', service: '풀필먼트 + CX', category: '의류 / 잡화', center: '고양 센터', contact: '배준영 과장', phone: '010-0000-0404', owners: { CX: 's4', 물류: 's6', 검품: '' },
      channels: [ch('무신사', '무료', '5,000원', '15:00'), ch('29CM', '3,000원', '6,000원', '14:00'), ch('카카오 메이커스', '4,000원', '8,000원', '11:00', '공동 제작 상품은 교환 불가')],
      products: [pr('p8', '윈드 셸 셔츠', 'shirt', 156000, '슬레이트 / M, L, XL', ['봉제선 방수 테이프']), pr('p9', '플리스 니트', 'knit', 98000, '크림, 네이비 / M, L', ['보풀', '지퍼 작동'])],
    },
    {
      id: 'b5', name: '글로우담', service: 'CX', category: '뷰티 / 미용', center: '', contact: '송하은 대리', phone: '010-0000-0505', owners: { CX: 's5', 물류: '', 검품: '' },
      channels: [ch('카카오 선물하기', '3,000원', '6,000원', '12:00', '개봉한 상품은 반품 불가'), ch('쿠팡', '5,000원', '10,000원', '16:00'), ch('스마트스토어', '3,000원', '6,000원', '15:00')],
      products: [],
    },
    {
      id: 'b6', name: '홈앤결', service: '보관', category: '생활 / 건강', center: '양주 2 센터', contact: '임채원 대표', phone: '010-0000-0606', owners: { CX: '', 물류: 's2', 검품: 's7' },
      channels: [ch('텐바이텐', '3,000원', '6,000원', '14:00')], products: [],
    },
  ].map((b) => ({ ...b, templates: templates() }))
  const byId = Object.fromEntries(brands.map((b) => [b.id, b]))
  const work = (w) => ({ urgent: false, productId: '', option: '', done: false, ask: null, override: {}, step: 0, logs: [], wait: null, result: '', requesterId: '', body: '', files: [], comments: [], memos: [], createdAt: at(0, '09:00'), ...w, stages: stagesFor(w.type, byId[w.brandId].service) })
  const log = (when, name, dept, stage, text, memo = '') => ({ at: when, who: name, dept, stage, text, memo })

  const say = (id, when, side, byId, who, text) => ({ id, at: when, side, byId, who, text, files: [] })
  const clients = [
    { id: 'c1', brandId: 'b1', name: '최서연', title: '실장', role: 'manager', phone: '010-0000-1001', email: 'seoyeon@example.com' },
    { id: 'c2', brandId: 'b1', name: '한소미', title: '대리', role: 'member' },
    { id: 'c3', brandId: 'b2', name: '윤지호', title: '대표', role: 'manager' },
    { id: 'c4', brandId: 'b3', name: '한도윤', title: '팀장', role: 'manager' },
    { id: 'c5', brandId: 'b4', name: '배준영', title: '과장', role: 'manager' },
    { id: 'c6', brandId: 'b5', name: '송하은', title: '대리', role: 'manager' },
    { id: 'c7', brandId: 'b6', name: '임채원', title: '대표', role: 'manager' },
  ]

  const works = [
    work({ id: 'w15', brandId: 'b1', channel: '29CM', type: '품절', title: '하프 카 코트 오트 품절, 색상 변경 또는 환불 확인', productId: 'p1', option: '오트 / 1', due: day(0), createdAt: at(0, '08:55'), requesterId: 'c1',
      body: '29CM 주문 건 고객님께 안내 부탁드려요.\n주문하신 하프 카 코트 오트 1 사이즈가 품절이라, 페이디드 블랙으로 변경 가능하신지 아니면 취소·환불을 원하시는지 여쭤봐 주세요.\n오늘 중으로 부탁드립니다.' }),
    work({ id: 'w16', brandId: 'b1', channel: '무신사', type: '배송', title: '나일론 토트백 배송지 변경 확인', productId: 'p2', option: '블랙', due: day(1), createdAt: at(-1, '16:20'), requesterId: 'c2', wait: { at: at(-1, '17:05') },
      body: '무신사 주문 고객님이 배송지를 바꾸고 싶다고 하셨는데 새 주소가 빠져 있어요. 확인 부탁드립니다.',
      logs: [log(at(-1, '17:05'), '김차올', 'CX', '소비자 답변 대기', '고객님께 새 배송지를 여쭤보고 답변을 기다리고 있습니다.')],
      comments: [say('m1', at(-1, '17:06'), 'staff', 's1', '김차올', '고객님께 문자로 여쭤봤습니다. 답변이 오면 바로 반영하겠습니다.'), say('m2', at(-1, '17:20'), 'client', 'c2', '한소미', '감사합니다. 출고 전이면 됩니다!')],
      memos: [{ id: 'mm1', at: at(-1, '17:08'), byId: 's1', who: '김차올', text: '오전에 전화 한 번 더 드리기. 문자 확인이 늦는 고객.' }] }),
    work({ id: 'w1', brandId: 'b1', channel: '무신사', type: '교환', title: '하프 카 코트 단추 불량, 교환 요청', productId: 'p1', option: '페이디드 블랙 / 2', due: day(0), step: 2, createdAt: at(-2, '10:05'), requesterId: 'c1', body: '무신사 고객님이 단추가 떨어진 채로 받으셨대요. 교환 진행 부탁드립니다.\n주말에 입으신다고 해서 조금 서둘러 주시면 좋겠습니다.', comments: [say('m3', at(-1, '15:50'), 'staff', 's1', '김차올', '회수한 상품이 센터에 도착했습니다. 상태 확인 후 바로 교환품을 보내겠습니다.')], logs: [
      log(at(-2, '10:12'), '김차올', 'CX', '접수', '두 번째 단추가 떨어진 상태로 받으셨다고 합니다. 사진을 확인하고 교환으로 접수했습니다.', '고객이 주말 전 수령을 원함. 진행 상황 먼저 알려드리기로 함.'),
      log(at(-1, '15:40'), '박지훈', '물류', '회수', '회수한 상품이 양주 1 센터에 도착했습니다.', '포장 훼손 없음. 검품대 2번에 전달.')] }),
    work({ id: 'w2', brandId: 'b1', channel: '29CM', type: '입고', title: '울 크루넥 니트 재입고 120장', productId: 'p3', option: '차콜, 아이보리', urgent: true, due: day(0), step: 1, logs: [
      log(at(0, '08:50'), '박지훈', '물류', '입고 확인', '120장이 도착했습니다. 수량이 맞습니다.', '29CM 기획전 물량. 검품 먼저 부탁드립니다.')] }),
    work({ id: 'w3', brandId: 'b1', channel: 'W컨셉', type: '교환', title: '와이드 턱 팬츠 사이즈 교환, 재고 없음', productId: 'p4', option: '그레이 / 2 → 3', due: day(1), createdAt: at(-1, '11:10'), requesterId: 'c1', body: '그레이 2 사이즈를 3으로 교환하고 싶다는 고객님입니다.', ask: { q: '그레이 3 사이즈 재고가 없습니다. 재입고까지 기다릴지, 환불로 안내할지 알려 주세요.' } }),
    work({ id: 'w4', brandId: 'b2', channel: '에이블리', type: '품절', title: '세이지 색상 품절 안내 문구 변경', productId: 'p5', option: '세이지', due: day(1), step: 1, logs: [log(at(0, '09:20'), '김차올', 'CX', '접수', '변경할 문구를 확인했습니다. 오늘 중 반영하겠습니다.')] }),
    work({ id: 'w5', brandId: 'b3', channel: '쿠팡', type: '배송', title: '송장은 나왔는데 이틀째 이동이 없어요', productId: 'p7', option: '카키', due: day(-1), createdAt: at(-2, '14:10') }),
    work({ id: 'w6', brandId: 'b1', channel: '스마트스토어', type: '반품', title: '나일론 토트백 단순 변심 반품', productId: 'p2', option: '블랙', due: day(2), step: 1, requesterId: 'c2', body: '스마트스토어 단순 변심 반품입니다. 접수 부탁드려요.', logs: [log(at(0, '09:05'), '김차올', 'CX', '접수', '반품 배송비 3,500원을 안내하고 접수했습니다.')] }),
    work({ id: 'w8', brandId: 'b1', channel: '스마트스토어', type: '교환', title: '울 니트 보풀, 새 상품으로 교환', productId: 'p3', option: '아이보리 / S', due: day(0), step: 4, createdAt: at(-4, '13:00'), logs: [
      log(at(-4, '13:15'), '김차올', 'CX', '접수', '사진으로 보풀을 확인하고 교환으로 접수했습니다.', '배송비는 저희 부담으로 안내함.'),
      log(at(-3, '16:10'), '박지훈', '물류', '회수', '회수한 상품이 양주 1 센터에 도착했습니다.'),
      log(at(-1, '10:30'), '이수민', '검품', '상태 확인', '소매 안쪽 보풀을 확인했습니다. 교환 상품은 보풀 제거까지 마쳤습니다.', '같은 입고분 12장도 같이 확인함. 3장에서 보풀 나옴.'),
      log(at(0, '09:40'), '박지훈', '물류', '교환품 출고', '교환 상품을 출고했습니다. 내일 도착 예정입니다.')] }),
    work({ id: 'w9', brandId: 'b2', channel: '카페24', type: '기타', title: '연말 휴무 안내를 상담 답변에 추가', due: day(3) }),
    work({ id: 'w10', brandId: 'b4', channel: '무신사', type: '입고', title: '윈드 셸 셔츠 1차 입고 80장', productId: 'p8', due: day(0), step: 1, createdAt: at(-1, '11:00'), logs: [log(at(-1, '11:30'), '강태오', '물류', '입고 확인', '80장이 도착했습니다. 슬레이트 L 사이즈가 2장 부족합니다.', '거래처에 부족분 확인 요청함.')] }),
    work({ id: 'w11', brandId: 'b4', channel: '29CM', type: '반품', title: '플리스 니트 색상이 화면과 달라 반품', productId: 'p9', option: '크림 / M', due: day(1) }),
    work({ id: 'w12', brandId: 'b5', channel: '카카오 선물하기', type: '기타', title: '받는 분이 주소를 잘못 입력, 변경 요청', due: day(0), createdAt: at(0, '08:40') }),
    work({ id: 'w13', brandId: 'b5', channel: '쿠팡', type: '품절', title: '립밤 세트 품절 표시 요청', due: day(2), step: 1, createdAt: at(-3, '16:00'), logs: [log(at(-3, '16:20'), '서동현', 'CX', '접수', '품절 수량을 확인했습니다.')] }),
    work({ id: 'w14', brandId: 'b6', channel: '텐바이텐', type: '입고', title: '머그 세트 보관 입고 40박스', due: day(2) }),
    work({ id: 'w7', brandId: 'b1', channel: '카페24', type: '배송', title: '선물용 코트, 금요일까지 도착 가능한지', productId: 'p1', option: '오트 / 1', due: day(-2), step: 2, done: true, result: '배송 확인', createdAt: at(-3, '10:55'), requesterId: 'c1', body: '선물용이라 금요일까지 꼭 도착해야 한다고 하세요. 가능한지 확인 부탁드립니다.', logs: [
      log(at(-3, '11:02'), '김차올', 'CX', '접수', '도착 가능 여부를 물류팀에 확인하고 있습니다.'), log(at(-3, '11:20'), '박지훈', '물류', '출고 확인', '오늘 마감 전에 출고했습니다.'), log(at(-3, '11:34'), '김차올', 'CX', '고객 안내', '다음 날 도착 예정이라고 안내했습니다.')] }),
  ]
  // 일정은 업체 구분 없이 모두가 함께 보는 공유 캘린더다.
  // date~end 기간, allDay가 false면 startTime~endTime 시각이 있다.
  const ev = (id, date, kind, title, by, more = {}) => ({ id, date, end: date, allDay: true, startTime: '', endTime: '', kind, title, by, memo: '', ...more })
  const timed = (startTime, endTime) => ({ allDay: false, startTime, endTime })
  const events = [
    ev('e1', wk(0), '입고', '오드베일 니트 120장 입고', '박지훈'), ev('e2', wk(2), '행사', '29CM 오드베일 기획전', '김차올', { end: wk(6) }), ev('e3', wk(4), '행사', '무신사 오드베일 할인 종료', '김차올'),
    ev('e4', wk(1), '기타', '린넨하루 신상품 상세 문구 전달', '김차올', timed('15:00', '16:00')), ev('e5', wk(3), '행사', '카카오 선물하기 노출 (린넨하루)', '김차올', { end: wk(9) }), ev('e6', wk(2), '입고', '포우테일 숄더백 200개 입고', '박지훈'),
    ev('e7', wk(1), '기타', '노스헬름 룩북 촬영 샘플 반출', '강태오'), ev('e8', wk(4), '입고', '노스헬름 플리스 2차 입고', '강태오'), ev('e9', wk(3), '행사', '글로우담 연말 세트 판매', '서동현', { end: wk(5) }),
    ev('e10', wk(2), '입고', '홈앤결 머그 세트 40박스', '박지훈'), ev('e11', wk(4), '휴무', '택배사 휴무', '정해린'), ev('e12', wk(8), '입고', '오드베일 카 코트 재입고', '박지훈'), ev('e13', wk(9), '행사', '쿠팡 특가 (포우테일)', '오민석', { end: wk(11) }),
    ev('e14', wk(1), '회의', 'CX본부 주간 회의', '정해린', timed('10:00', '11:00')), ev('e15', wk(3), '교육', '신규 입사자 상담 시스템 교육', '서동현', timed('14:00', '16:00')), ev('e16', wk(8), '회의', 'CX본부 주간 회의', '정해린', timed('10:00', '11:00')),
  ]
  const nt = (id, brandId, when, by, title, body, readBy = []) => ({ id, brandId, at: when, by, title, body, readBy })
  const notices = [
    nt('n1', '', at(0, '08:30'), '정해린', '연말 택배 마감 일정 안내', '이번 주 금요일은 택배사 휴무입니다.\n목요일 출고 마감 이후 주문은 다음 주 월요일에 출고됩니다. 고객 안내에 반영해 주세요.'),
    nt('n2', 'b1', at(0, '09:10'), '김차올', '29CM 기획전 기간 선물 포장 안내', '기획전 기간에는 선물 포장 문의가 늘어납니다.\n포장 주문은 다음 날 출고된다고 먼저 안내해 주세요.', ['s1']),
    nt('n3', 'b4', at(-1, '15:00'), '윤아름', '카카오 메이커스 교환 불가 상품', '공동 제작 상품은 단순 변심 교환이 되지 않습니다. 불량은 사진 확인 후 접수합니다.', ['s4']),
    nt('n4', '', at(-2, '10:00'), '오민석', '고양 센터 검품대 위치 변경', '검품대가 2층으로 옮겨졌습니다. 회수 상품은 2층 엘리베이터 앞에 전달해 주세요.', ['s2', 's3', 'u2']),
    nt('n5', 'b2', at(-3, '14:00'), '김차올', '에이블리 상담은 판매자 채팅으로만', '에이블리 주문은 전화 안내를 하지 않습니다. 판매자 채팅에 남겨 주세요.', ['s1', 'u2']),
  ]
  const handovers = [
    { id: 'h1', fromId: 's4', toId: 's1', start: day(1), end: day(2), note: '플리스 반품 고객은 오후에 통화가 가능하다고 합니다. 회수 접수까지 부탁드립니다.', workIds: ['w11'], ack: false, at: at(0, '09:30') },
  ]
  const vc = (id, n, time, channel, type, status, ownerId, text, action = '') => ({ id, at: at(n, time), channel, type, status, ownerId, text, action })
  const vocs = [
    vc('v1', 0, '09:12', '무신사', '교환·반품', '처리 중', 's1', '회수 기사님이 약속한 날 오지 않았다는 불만. 두 번째 문의입니다.', '양주 1 센터에 재접수했고 내일 오전 회수 예정이라고 안내했습니다.'),
    vc('v2', 0, '10:40', '카카오 선물하기', '배송', '접수', 's5', '선물 받는 분 주소가 바뀌었는데 이미 출고됐는지 확인해 달라는 요청.'),
    vc('v3', -1, '14:05', '29CM', '상품', '완료', 's4', '플리스 니트 색상이 상세페이지 사진보다 노랗게 보인다는 의견.', '업체에 전달했고 상세 사진 보정 예정이라고 안내했습니다.'),
    vc('v4', -1, '16:30', '스마트스토어', '결제·환불', '접수', 's1', '부분 취소 후 환불 금액이 예상보다 적다는 문의.'),
    vc('v5', -2, '11:20', '에이블리', '상담 태도', '완료', 's1', '채팅 답변이 늦었다는 불만. 점심시간 대기 2시간.', '점심시간 응대 순번을 조정했습니다. 고객께 사과 안내 완료.'),
    vc('v6', -3, '13:50', '쿠팡', '배송', '완료', 's5', '송장 등록 후 이틀째 이동이 없다는 문의.', '택배사 확인 결과 집하 누락. 재집하 후 다음 날 도착.'),
    vc('v7', -4, '15:15', 'W컨셉', '제안', '완료', 's4', '사이즈 표에 실측 어깨너비도 넣어 달라는 제안.', '업체에 전달, 다음 시즌부터 반영 예정.'),
  ]

  // 문의 통계 (시연용 가상 수치). 최근 90일, 주말은 적게 들어온다.
  let seedN = 7
  const rnd = () => ((seedN = (seedN * 16807) % 2147483647) - 1) / 2147483646
  const daily = Array.from({ length: 90 }, (_, i) => {
    const d = addDays(new Date(), i - 89)
    const k = (d.getDay() % 6 === 0 ? 0.5 : 1) * (1 + 0.15 * Math.sin(i / 8))
    return { date: toISO(d), 배송: Math.round((72 + rnd() * 26) * k), 교환: Math.round((46 + rnd() * 18) * k), 반품: Math.round((24 + rnd() * 14) * k) }
  })
  // 처리 통계용 지난 업무 (가상 수치): 업체, 유형, 완료한 날, 걸린 시간
  const mix = { b1: ['교환', '반품', '배송', '입고', '품절', '교환'], b2: ['교환', '품절', '기타', '반품'], b3: ['배송', '입고'], b4: ['반품', '입고', '교환', '배송'], b5: ['기타', '품절', '배송'], b6: ['입고'] }
  const base = { 교환: 52, 반품: 44, 배송: 9, 입고: 20, 품절: 5, 기타: 7 }
  const pickBrand = ['b1', 'b1', 'b1', 'b2', 'b2', 'b3', 'b4', 'b4', 'b5', 'b6']
  const past = Array.from({ length: 420 }, () => {
    const brandId = pickBrand[Math.floor(rnd() * pickBrand.length)]
    const type = mix[brandId][Math.floor(rnd() * mix[brandId].length)]
    return { brandId, type, doneOn: day(-Math.floor(rnd() * 90)), hours: Math.round(base[type] * (0.6 + rnd() * 0.8) * 10) / 10 }
  })
  const stats = { daily, past }

  const nk = (id, to, workId, title, text, push, when, read = false) => ({ id, to, workId, title, text, push, at: when, read })
  const title = (id) => works.find((w) => w.id === id).title
  const notis = [
    nk('k1', 's1', 'w15', title('w15'), '새 요청이 등록됐습니다.', true, at(0, '08:55')),
    nk('k2', 's1', 'w16', title('w16'), '한소미: 감사합니다. 출고 전이면 됩니다!', true, at(-1, '17:20')),
    nk('k3', 'c1', 'w3', title('w3'), '확인이 필요합니다. 그레이 3 사이즈 재고가 없습니다.', true, at(-1, '11:40')),
    nk('k4', 'c1', 'w1', title('w1'), '김차올: 회수한 상품이 센터에 도착했습니다.', true, at(-1, '15:50')),
    nk('k5', 'c1', 'w1', title('w1'), '진행: 상태 확인 · 담당자: 이수민', false, at(-1, '15:40'), true),
  ]

  return { viewerId: 's1', depts, people, brands, works, events, notices, handovers, vocs, stats, clients, notis, clientId: 'c1' }
}
