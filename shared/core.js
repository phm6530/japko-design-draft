/* 잽코 시안 공용 로직 — 서버 없이 동작하는 목업.
 * 요금·규정 숫자는 newFront 의 src/lib/pricing.js, src/data/serviceFacts.js 와 같다.
 * 예약은 localStorage 에만 저장한다(시안 확인용). */
(function () {
  const RATE = { normal: 8640, jumbo: 10940, fourwd: 13640 };
  const VEHICLE = {
    normal: { name: '일반 택시', seats: '4인까지', rate: RATE.normal },
    jumbo: { name: '점보 택시', seats: '5~8인 또는 캐리어', rate: RATE.jumbo },
    fourwd: { name: '사륜구동', seats: '1~3월 시로가네 방면', rate: RATE.fourwd },
  };
  const DEPOSIT = 15000, DEPOSIT_LAST = 20000, MIN_HOURS = 2, MAX_PAX = 8, NO_SHOW_JPY = 13000, REFUND_DAYS = 5;
  const LEG_MIN = 25; // 명소 사이 평균 이동 시간(분). 시안용 가정치.

  const IMG = (f) => '../images/' + f;
  const SPOTS = [
    { id: 'xmas', name: '크리스마스 나무', stay: 20, season: ['winter', 'all'], area: '비에이 언덕', img: IMG('xmas-tree.jpg'), alt: '눈 덮인 언덕 위에 홀로 선 크리스마스 나무', tip: '정면 도로 쪽에서 나무 한 그루만 담기 좋아요.', about: '넓은 밭 한가운데 가문비나무 한 그루가 서 있어 크리스마스트리처럼 보여요. 밭은 사유지라 길가에서만 봐요.', lat: 43.5546, lng: 142.4445 },
    { id: 'mild', name: '마일드세븐 언덕', stay: 20, season: ['winter', 'summer', 'all'], area: '비에이 언덕', img: IMG('mildseven.jpg'), alt: '하얀 설원 언덕 꼭대기의 나무 숲', tip: '언덕 능선이 보이는 높은 곳에서 찍으세요.', about: '담배 광고에 나와 이름이 붙은 언덕이에요. 능선 위 낙엽송 숲이 그림처럼 보여요.', lat: 43.6053, lng: 142.4102 },
    { id: 'kenmary', name: '켄과 메리 나무', stay: 15, season: ['winter', 'summer', 'all'], area: '비에이 언덕', img: IMG('kenmary.jpg'), alt: '들판 길가에 높이 선 켄과 메리 포플러 나무', tip: '길을 앞에 두고 세로로 담으면 나무가 커 보여요.', about: '자동차 광고에 나와 유명해진 큰 포플러 나무예요. 길가에 차를 잠깐 세우고 봐요.', lat: 43.6093, lng: 142.4647 },
    { id: 'seven', name: '세븐스타 나무', stay: 20, season: ['winter', 'summer', 'all'], area: '비에이 언덕', img: IMG('sevenstar.jpg'), alt: '세븐스타 나무 옆 파란 하늘 아래 자작나무 길', tip: '해 지기 전 역광일 때 색이 가장 좋아요.', about: '담배 포장에 실려 이름이 붙은 나무예요. 옆으로 자작나무 길이 이어져요.', lat: 43.5902, lng: 142.4551 },
    { id: 'patch', name: '패치워크의 길', stay: 25, season: ['summer', 'all'], area: '비에이 언덕', img: IMG('patchwork.jpg'), alt: '위에서 내려다본 조각보 같은 비에이 밭', tip: '넓게 찍어야 밭의 무늬가 살아나요.', about: '여러 작물이 자라는 밭이 조각보처럼 이어진 언덕길이에요. 차로 천천히 지나며 봐요.', lat: 43.6308, lng: 142.4292 },
    { id: 'pond', name: '청의 호수', stay: 35, season: ['winter', 'summer', 'all'], area: '시로가네', img: IMG('bluepond.jpg'), imgWinter: IMG('bluepond-winter.jpg'), alt: '하늘색 물 위에 마른 나무들이 선 청의 호수', tip: '산책로 첫 지점에서 물빛이 가장 진해요.', about: '사방 공사로 생긴 연못이에요. 물에 섞인 성분 때문에 날씨에 따라 파란빛이 달라져요.', lat: 43.4936, lng: 142.6149 },
    { id: 'falls', name: '흰수염폭포', stay: 25, season: ['winter', 'summer', 'all'], area: '시로가네', img: IMG('falls.jpg'), alt: '초록 숲 절벽에서 푸른 강으로 떨어지는 흰수염폭포', tip: '다리 가운데에서 폭포 전체가 보여요.', about: '땅속 물이 절벽 틈에서 흘러나와 푸른 비에이강으로 떨어지는 폭포예요.', lat: 43.4754, lng: 142.6395 },
    { id: 'shikisai', name: '사계채언덕', stay: 45, season: ['summer', 'all'], area: '비에이 남쪽', img: IMG('shikisai.jpg'), alt: '언덕을 따라 핀 루피너스 꽃밭', tip: '전망대에서 꽃밭 층을 배경으로 담으세요.', about: '언덕 전체에 계절 꽃이 층층이 피는 꽃 정원이에요.', lat: 43.5293, lng: 142.4659 },
    { id: 'taku', name: '탁신관', stay: 30, season: ['summer', 'all'], area: '비에이 남쪽', img: IMG('takushinkan.jpg'), alt: '탁신관 자작나무 숲길', tip: '자작나무 숲 사이 산책로가 그늘져 시원해요.', about: '비에이 언덕을 찍은 사진가 마에다 신조의 갤러리예요. 뒤편에 자작나무 숲길이 있어요.', lat: 43.53, lng: 142.4894 },
    { id: 'tomita', name: '팜 토미타', stay: 50, season: ['summer'], area: '후라노', img: IMG('tomita.jpg'), alt: '산을 배경으로 펼쳐진 팜 토미타 라벤더 밭', tip: '7월 중순이 라벤더 절정이에요.', about: '후라노 라벤더를 대표하는 농장이에요. 여름엔 언덕마다 보랏빛이에요.', lat: 43.4184, lng: 142.4287 },
    { id: 'ningle', name: '닝구르 테라스', stay: 40, season: ['winter', 'summer', 'all'], area: '후라노', img: IMG('ningle.jpg'), alt: '숲속 통나무 오두막이 모인 닝구르 테라스', tip: '해 질 무렵 오두막에 불이 켜져요.', about: '숲속에 작은 공방 오두막들이 모인 거리예요. 손으로 만든 소품을 팔아요.', lat: 43.3234, lng: 142.3572 },
    { id: 'zoo', name: '아사히야마 동물원', stay: 70, season: ['winter', 'summer', 'all'], area: '아사히카와', img: IMG('zoo.jpg'), alt: '눈길을 걷는 아사히야마 동물원 펭귄들', tip: '겨울엔 펭귄 산책 시간을 맞춰 가세요.', about: '동물이 움직이는 모습을 가까이 보도록 꾸민 동물원이에요. 겨울엔 펭귄이 눈길을 산책해요.', lat: 43.769, lng: 142.4801 },
  ];
  const PLACES = [
    { id: 'asahikawa', name: '아사히카와역', asahikawa: true, lat: 43.7629, lng: 142.3593 },
    { id: 'chiyoga', name: '지요가오카역', asahikawa: true, lat: 43.5695, lng: 142.4886 },
    { id: 'biei', name: '비에이역', asahikawa: false, lat: 43.5913, lng: 142.4622 },
    { id: 'furano', name: '후라노역', asahikawa: false, lat: 43.3471, lng: 142.3917 },
    { id: 'akj', name: '아사히카와 공항', asahikawa: true, lat: 43.6708, lng: 142.4473 },
    { id: 'hotel', name: '숙소에서', asahikawa: false, lat: null, lng: null },
  ];
  const COURSES = [
    { id: 'snow-drive', season: ['winter'], name: '설경 드라이브', hours: 3, from: 'asahikawa', to: 'biei', stops: ['xmas', 'kenmary', 'mild'], line: '눈 덮인 언덕과 나무만 골라 도는 겨울 비에이의 기본.' },
    { id: 'winter-falls', season: ['winter'], name: '얼어붙은 폭포와 호수', hours: 4, from: 'asahikawa', to: 'asahikawa', stops: ['pond', 'falls', 'xmas'], line: '겨울에만 보는 얼음 폭포와 눈 속 청의 호수.' },
    { id: 'lavender', season: ['summer'], name: '라벤더 로드', hours: 4, from: 'chiyoga', to: 'furano', stops: ['tomita', 'ningle', 'patch'], line: '7~8월 라벤더 절정에 맞춘 후라노 꽃길.' },
    { id: 'flower', season: ['summer'], name: '꽃의 언덕 파노라마', hours: 3, from: 'asahikawa', to: 'biei', stops: ['shikisai', 'patch', 'seven'], line: '색색의 꽃밭 언덕을 위에서 내려다보는 코스.' },
    { id: 'standard', season: ['winter', 'summer', 'all'], name: '비에이 대표 명소', hours: 3, from: 'asahikawa', to: 'biei', stops: ['xmas', 'pond', 'falls'], line: '처음 오는 분께. 짧은 시간에 대표 명소만.' },
    { id: 'family', season: ['winter', 'summer', 'all'], name: '아이와 함께', hours: 3, from: 'asahikawa', to: 'asahikawa', stops: ['zoo', 'xmas', 'kenmary'], line: '동물원과 가벼운 언덕 산책을 묶었어요.' },
    { id: 'photo', season: ['winter', 'summer', 'all'], name: '사진 명소만', hours: 5, from: 'asahikawa', to: 'asahikawa', stops: ['seven', 'kenmary', 'mild', 'patch', 'xmas'], line: '사진 찍기 좋은 나무와 언덕만 모았어요.' },
  ];

  const spot = (id) => SPOTS.find((s) => s.id === id);
  const place = (id) => PLACES.find((p) => p.id === id);
  const course = (id) => COURSES.find((c) => c.id === id);
  const yen = (n) => n.toLocaleString('ko-KR') + '엔';
  const won = (n) => n.toLocaleString('ko-KR') + '원';
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const addDays = (n) => { const d = today(); d.setDate(d.getDate() + n); return iso(d); };
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const daysUntil = (s) => Math.round((parse(s) - today()) / 86400000);
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const dateLabel = (s) => { const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`; };
  const dateShort = (s) => { const d = parse(s); return `${d.getMonth() + 1}.${d.getDate()} (${WD[d.getDay()]})`; };
  const relLabel = (s) => { const n = daysUntil(s); return n === 0 ? '오늘' : n === 1 ? '내일' : n === 2 ? '모레' : `${n}일 뒤`; };
  const seasonOf = (s) => { const m = parse(s).getMonth() + 1; return [11, 12, 1, 2, 3].includes(m) ? 'winter' : [6, 7, 8, 9].includes(m) ? 'summer' : 'all'; };
  const SEASON_NAME = { winter: '겨울', summer: '여름', all: '봄·가을' };
  // 받침 유무로 조사 고르기
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); if (c < 0xac00 || c > 0xd7a3) return w + b; return w + ((c - 0xac00) % 28 ? a : b); };

  function defaultState() {
    return { date: addDays(7), time: '10:00', pax: 2, luggage: false, from: 'asahikawa', to: 'biei', stops: ['xmas', 'kenmary', 'mild'], hours: null, courseId: 'snow-drive', name: '', phone: '', request: '' };
  }

  /** 예상 시간: 머무는 시간 + 구간 이동. 최소 2시간, 30분 단위 올림 후 시간 단위로. */
  function estimateHours(st) {
    const stay = st.stops.reduce((m, id) => m + (spot(id) ? spot(id).stay : 0), 0);
    const legs = st.stops.length + 1;
    const total = (stay + legs * LEG_MIN) / 60;
    return Math.max(MIN_HOURS, Math.ceil(total));
  }

  function quote(st) {
    const hours = st.hours || estimateHours(st);
    const vehicleKey = st.pax >= 5 || st.luggage || st.wantJumbo ? 'jumbo' : 'normal';
    const v = VEHICLE[vehicleKey];
    const left = daysUntil(st.date);
    const last = left <= 1;
    return {
      hours, vehicleKey, vehicle: v, rate: v.rate, fare: v.rate * hours,
      deposit: last ? DEPOSIT_LAST : DEPOSIT, lastMinute: last, daysLeft: left,
      jumboNote: vehicleKey === 'jumbo' ? (st.pax >= 5 ? '5인 이상이라 점보 택시예요.' : st.luggage ? '캐리어가 있어 점보 택시예요.' : '점보 택시를 골랐어요.') + ' 점보는 배차가 어려운 날이 있어, 확인 후 확정해 드려요. 안 되면 예약금은 전액 환불해요.' : '',
    };
  }

  /** 운행 규칙 검사. { msg, soft } 목록. soft 는 안내만 하고 진행은 막지 않는다. */
  function problems(st) {
    const out = [];
    const f = place(st.from), t = place(st.to);
    if (st.from === 'biei' && st.to === 'biei') out.push({ msg: '비에이역에서 비에이역으로는 운행할 수 없어요. 두 정거장 옆 지요가오카역을 써 주세요.' });
    else if (!(f && f.asahikawa) && !(t && t.asahikawa)) out.push({ msg: '일본 교통 법규상 출발지나 도착지 중 한 곳은 아사히카와 지역(아사히카와역·지요가오카역·공항)이어야 해요.' });
    if (st.pax > MAX_PAX) out.push({ msg: `사이트 예약은 ${MAX_PAX}인까지예요. 더 많으면 상담으로 문의해 주세요.` });
    if (daysUntil(st.date) < 0) out.push({ msg: '지난 날짜는 고를 수 없어요.' });
    const season = seasonOf(st.date);
    const off = st.stops.map(spot).filter((s) => s && !s.season.includes(season));
    if (off.length) out.push({ soft: true, msg: `${josa(off.map((s) => s.name).join(', '), '은', '는')} ${SEASON_NAME[season]}에는 볼거리가 적어요. 그래도 넣을 수는 있어요.` });
    return out;
  }

  // ---- 예약 저장(시안: localStorage) ----
  const KEY = 'japko-mock-reservations';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const store = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} };
  function createReservation(st, pay) {
    const q = quote(st);
    const code = 'JK' + String(Date.now()).slice(-6);
    const r = { code, createdAt: Date.now(), ...JSON.parse(JSON.stringify(st)), hours: q.hours, vehicleKey: q.vehicleKey, deposit: q.deposit, fare: q.fare, pay, stage: pay === 'naver' ? 'progress' : 'checking' };
    const list = load(); list.unshift(r); store(list);
    return r;
  }
  function findReservation(code, phone) {
    const list = load();
    return list.find((r) => r.code.toUpperCase() === String(code).trim().toUpperCase() && (!phone || r.phone.replace(/\D/g, '').endsWith(String(phone).replace(/\D/g, '').slice(-4)))) || null;
  }
  const STAGES = [
    { key: 'waiting', label: '예약 접수', detail: '예약금 결제를 기다리고 있어요.' },
    { key: 'checking', label: '입금 확인 중', detail: '입금을 확인하고 있어요. 보통 몇 시간 안에 끝나요.' },
    { key: 'progress', label: '배차 조율 중', detail: '결제가 확인됐어요. 현지 배차 담당에게 확인하고 있어요.' },
    { key: 'confirmed', label: '예약 확정', detail: '배차가 확정됐어요. 예약확인서를 보내 드렸어요.' },
    { key: 'done', label: '이용 완료', detail: '투어는 어떠셨어요? 후기를 남겨 주세요.' },
  ];
  const stageIndex = (k) => STAGES.findIndex((s) => s.key === k);

  // ---- 상담(규칙 기반 답변). 실제 서비스의 상담 봇도 규칙 기반이다. ----
  const ANSWERS = [
    { k: ['요금', '얼마', '가격', '비용'], a: `시간당 요금이에요. 일반 택시(4인까지) ${yen(RATE.normal)}, 점보 택시 ${yen(RATE.jumbo)}, 최소 ${MIN_HOURS}시간부터예요. 일반 택시 3시간이면 ${yen(RATE.normal * 3)}이에요.` },
    { k: ['예약금', '결제', '계좌', '스마트스토어'], a: `예약할 때는 예약금 ${won(DEPOSIT)}만 내요(당일·하루 전 예약은 ${won(DEPOSIT_LAST)}). 계좌이체나 네이버 스마트스토어 중 편한 쪽으로 결제하시면 돼요. 택시 요금은 당일 기사님께 현금으로 내요.` },
    { k: ['취소', '환불'], a: `투어 ${REFUND_DAYS}일 전까지 취소하면 예약금을 전액 환불해요. 그 뒤로는 환불되지 않고, 당일 취소·노쇼는 ${yen(NO_SHOW_JPY)}과 송금 수수료가 청구돼요.` },
    { k: ['캐리어', '짐', '점보', '5명', '5인', '6명'], a: '5인 이상이거나, 4인 이하라도 캐리어가 있으면 점보 택시가 필요해요. 점보는 배차가 어려운 날이 있어서 확인 후 확정해 드리고, 안 되면 예약금은 전액 환불해요.' },
    { k: ['출발', '삿포로', '비에이역', '숙소'], a: '출발지나 도착지 중 한 곳은 아사히카와 지역이어야 해요. 이 조건만 맞으면 숙소에서 출발해도 돼요. 비에이역→비에이역은 안 되고, 지요가오카역을 쓰면 돼요. 삿포로 출발은 권하지 않아요.' },
    { k: ['한국어', '기사', '말', '언어'], a: '기사님은 일본분이고 현지에서는 번역기로 소통해요. 예약과 상담은 한국어로 하고, 가고 싶은 곳을 적어 주시면 기사님께 그대로 전달해요.' },
    { k: ['변경', '바꾸', '날짜'], a: `날짜는 투어 ${REFUND_DAYS}일 전까지, 시작 시간은 하루 전까지 예약 조회 화면에서 변경을 요청할 수 있어요.` },
    { k: ['겨울', '눈', '사륜'], a: `현지 기사님이 겨울 눈길을 운전해요. 1~3월에 시로가네 온천 방면을 들르면 사륜구동 차량(${yen(RATE.fourwd)}/시간)으로 배차해요.` },
    { k: ['시간', '추가', '연장'], a: '현지에서 1시간 단위로 추가할 수 있고, 추가 시간도 같은 시간당 요금이에요.' },
  ];
  function answer(text) {
    const hit = ANSWERS.find((x) => x.k.some((k) => text.includes(k)));
    return hit ? hit.a : '그 부분은 상담원이 확인해서 답해 드릴게요. 보통 한두 시간 안에 답장이 가요. 급하면 카카오톡 채널로도 문의할 수 있어요.';
  }
  const QUICK = ['요금이 얼마예요?', '캐리어가 있어요', '취소하면 환불돼요?', '숙소에서 출발해도 돼요?'];

  // 실제 잽코 사이트(newFront src/data/serviceFacts.js FAQ_GROUPS)의 네 분류를 따른다.
  const FAQ_GROUPS = [
    { id: 'pricing', title: '요금·결제', items: [
      { q: '비에이 택시투어 요금은 얼마인가요?', a: `시간당 요금에 이용 시간을 곱해요. 일반 택시(4인까지) 시간당 ${yen(RATE.normal)}, 점보 택시 ${yen(RATE.jumbo)}이고 최소 ${MIN_HOURS}시간이에요.` },
      { q: '예약할 때 결제하는 금액은 얼마인가요?', a: `예약금 ${won(DEPOSIT)}만 내요. 투어 당일이나 하루 전 예약은 ${won(DEPOSIT_LAST)}이에요. 택시 요금은 포함되지 않아요.` },
      { q: '택시 요금은 언제 어떻게 내나요?', a: '투어 당일 현지에서 기사님께 직접 내요. 엔화 현금이 기본이고, 카드는 예약 때 요청하면 가능한지 확인해 드려요.' },
      { q: '예약금은 어떻게 결제하나요?', a: '예약을 마치면 결제 화면으로 넘어가요. 계좌이체나 네이버 스마트스토어 중 편한 방법으로 내면 돼요.' },
      { q: '계절에 따라 요금이 달라지나요?', a: '아니요. 시간당 요금은 겨울과 여름 구분 없이 같아요.' },
      { q: '투어 중에 시간을 더 쓸 수 있나요?', a: '네. 현지에서 1시간 단위로 늘릴 수 있고, 같은 시간당 요금으로 계산해요.' } ] },
    { id: 'booking', title: '예약·변경·취소', items: [
      { q: '예약은 어떻게 하나요?', a: '코스를 고르고 날짜, 시간, 인원, 출발지와 도착지를 입력한 뒤 예약금을 내면 예약 요청이 접수돼요. 배차를 조율한 뒤 확정 안내를 보내 드려요.' },
      { q: '코스를 예약할 때 꼭 정해야 하나요?', a: '아니요. 예약 뒤에 정하거나 현지에서 기사님께 말해도 되고, 투어 중에 바꿔도 돼요.' },
      { q: '예약을 취소하면 환불되나요?', a: `투어 ${REFUND_DAYS}일 전까지 취소하면 예약금을 전액 돌려드려요. 그 뒤로는 환불되지 않고, 당일 취소와 노쇼는 택시 이용요금 ${yen(NO_SHOW_JPY)}과 해외송금 수수료가 청구돼요.` },
      { q: '날짜나 시간을 바꿀 수 있나요?', a: `날짜는 투어 ${REFUND_DAYS}일 전까지, 시작 시간은 하루 전까지 예약 조회에서 변경을 요청할 수 있어요.` },
      { q: '당일이나 내일 투어도 예약할 수 있나요?', a: `네. 배차 조율이 급해서 예약금이 ${won(DEPOSIT_LAST)}이에요.` } ] },
    { id: 'conditions', title: '이용 조건', items: [
      { q: '어디서 출발하고 어디서 끝낼 수 있나요?', a: '출발지나 도착지 중 한 곳은 아사히카와 지역이어야 해요. 이 조건만 맞으면 숙소에서 출발하거나 끝낼 수 있어요.' },
      { q: '비에이역에서 출발해 비에이역으로 돌아올 수 있나요?', a: '비에이역→비에이역은 운행할 수 없어요. 두 정거장 떨어진 지요가오카역을 출발지나 도착지로 쓰면 돼요.' },
      { q: '삿포로에서 출발할 수 있나요?', a: '교통 법규와 통행료, 장거리 이동 비용 때문에 권하지 않아요. 필요하면 상담으로 물어봐 주세요.' },
      { q: '조금 늦을 것 같으면 어떻게 하나요?', a: '가능한 한 빨리 알려 주세요. 연락이 늦으면 그만큼 투어 시간이 줄 수 있어요.' } ] },
    { id: 'vehicle', title: '차량·언어', items: [
      { q: '몇 명까지 탈 수 있나요?', a: `4인까지는 일반 택시, 5인 이상은 점보 택시예요. 점보 택시는 확인 후 확정하고, 배차가 안 되면 예약금을 전액 돌려드려요. 사이트에서는 ${MAX_PAX}인까지 예약할 수 있어요.` },
      { q: '캐리어가 있어도 되나요?', a: `4인 이하라도 캐리어가 있으면 점보 택시(시간당 ${yen(RATE.jumbo)})가 필요해요.` },
      { q: '겨울 눈길에도 다닐 수 있나요?', a: `현지 기사님이 겨울 도로를 운전해요. 1~3월 시로가네 온천 방면은 사륜구동(시간당 ${yen(RATE.fourwd)})으로 배차해요.` },
      { q: '기사님과 한국어로 대화할 수 있나요?', a: '기사님은 일본분이라 번역기로 소통해요. 가고 싶은 곳을 예약 때 적어 두면 그대로 전달해 드려요.' } ] },
  ];
  const FAQ = FAQ_GROUPS.flatMap((g) => g.items);

  // 시안용 예시 후기. 실제 후기가 아니다(화면 확인용).
  const SAMPLE_REVIEWS = [
    { who: '김**', when: '2025년 1월', course: '설경 드라이브', stars: 5, text: '버스 투어였으면 크리스마스 나무 앞에서 5분 만에 떠났을 텐데, 해 질 때까지 기다렸다 찍었어요.' },
    { who: '박**', when: '2025년 7월', course: '라벤더 로드', stars: 5, text: '아이 둘에 캐리어까지 있어서 점보로 갔는데 짐 걱정 없이 다녔어요. 팜 토미타에서 한 시간 더 썼어요.' },
    { who: '이**', when: '2025년 2월', course: '얼어붙은 폭포와 호수', stars: 4, text: '번역기로도 충분히 통했어요. 청의 호수 조명은 꼭 보세요. 현금 챙기는 것만 잊지 마세요.' },
    { who: '최**', when: '2025년 8월', course: '꽃의 언덕 파노라마', stars: 5, text: '사계채언덕에서 카트 타느라 시간이 늘었는데, 기사님이 남은 동선을 바로 다시 짜 주셨어요.' },
    { who: '정**', when: '2024년 12월', course: '비에이 대표 명소', stars: 5, text: '아사히카와역에서 바로 출발해서 짐 맡길 걱정이 없었어요. 차 안이 따뜻해서 눈길도 편했어요.' },
    { who: '한**', when: '2025년 1월', course: '아이와 함께', stars: 4, text: '펭귄 산책 시간에 맞춰 동물원부터 들렀어요. 아이가 지치기 전에 일정을 끝낼 수 있었어요.' },
  ];

  /** 경로를 좌표 그대로 그린 SVG(지도 대신 쓰는 간이 노선도). */
  function routeSVG(st, opt = {}) {
    const W = opt.w || 320, H = opt.h || 360, padd = 28;
    const pts = [];
    const f = place(st.from); if (f && f.lat) pts.push({ ...f, kind: 'end' });
    st.stops.forEach((id) => { const s = spot(id); if (s) pts.push({ ...s, kind: 'stop' }); });
    const t = place(st.to); if (t && t.lat) pts.push({ ...t, kind: 'end' });
    const all = [...SPOTS, ...PLACES.filter((p) => p.lat)];
    const minLat = Math.min(...all.map((p) => p.lat)), maxLat = Math.max(...all.map((p) => p.lat));
    const minLng = Math.min(...all.map((p) => p.lng)), maxLng = Math.max(...all.map((p) => p.lng));
    const x = (lng) => padd + ((lng - minLng) / (maxLng - minLng)) * (W - padd * 2);
    const y = (lat) => padd + ((maxLat - lat) / (maxLat - minLat)) * (H - padd * 2);
    const ink = opt.ink || '#111', faint = opt.faint || 'rgba(0,0,0,.18)', acc = opt.accent || '#ff8a1f';
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="선택한 경로 노선도">`;
    all.forEach((p) => { s += `<circle cx="${x(p.lng).toFixed(1)}" cy="${y(p.lat).toFixed(1)}" r="3" fill="${faint}"/>`; });
    if (pts.length > 1) s += `<polyline points="${pts.map((p) => x(p.lng).toFixed(1) + ',' + y(p.lat).toFixed(1)).join(' ')}" fill="none" stroke="${acc}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    pts.forEach((p, i) => {
      const cx = x(p.lng).toFixed(1), cy = y(p.lat).toFixed(1);
      if (p.kind === 'end') s += `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" fill="${ink}"/>`;
      else s += `<circle cx="${cx}" cy="${cy}" r="9" fill="${acc}"/><text x="${cx}" y="${+cy + 4}" font-size="11" font-weight="700" text-anchor="middle" fill="${opt.onAccent || '#111'}">${pts.slice(0, i).filter((q) => q.kind === 'stop').length + 1}</text>`;
      if (opt.labels !== false) s += `<text x="${+cx + 13}" y="${+cy + 4}" font-size="12" fill="${ink}">${p.name.replace(' (四季彩の丘)', '')}</text>`;
    });
    return s + '</svg>';
  }

  window.J = { RATE, VEHICLE, DEPOSIT, DEPOSIT_LAST, MIN_HOURS, MAX_PAX, NO_SHOW_JPY, REFUND_DAYS, SPOTS, PLACES, COURSES, FAQ, FAQ_GROUPS, SAMPLE_REVIEWS, STAGES, QUICK,
    spot, place, course, yen, won, addDays, daysUntil, dateLabel, dateShort, relLabel, seasonOf, SEASON_NAME, josa, iso, parse,
    defaultState, estimateHours, quote, problems, createReservation, findReservation, loadReservations: load, stageIndex, answer, routeSVG };
})();
