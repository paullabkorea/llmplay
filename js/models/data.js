// models/data.js — '모델의 비밀' 페이지의 모델·작업 데이터.
// 가격이나 성능 지수가 바뀌면 이 파일만 고치면 된다. 페이지 문구 속 숫자
// (가격 차이 배수, 점수 범위 등)는 logic.js가 이 데이터에서 계산해 채운다.
// 고친 뒤에는 node tests/models.test.mjs로 데이터가 데모와 맞는지 확인한다.
//
// 데이터 출처 (페이지 하단 '자료 출처와 기준일' 섹션과 함께 관리):
// - 가격·상대 속도 등급: Anthropic 공식 문서 Models overview / Pricing, 2026-12-24 확인
//   https://platform.claude.com/docs/en/about-claude/models/overview
//   https://platform.claude.com/docs/en/about-claude/pricing
// - 성능 지수·출력 속도·과제당 토큰과 비용: Artificial Analysis Intelligence Index v5.1, 2026-12-24 확인
//   https://artificialanalysis.ai/models/claude-fable-5-2 처럼 모델별 페이지에서 읽는다.
//   한 페이지에 노력 다섯 단계의 값이 모두 들어 있다.
//   지수 판이 바뀌면(v5.0.x → v5.1) 점수를 서로 견줄 수 없으니, 옮길 때는 한꺼번에 옮긴다.
//   이전 세대(Fable 5.1 등)는 v5.1 점수가 실려 있지 않아 점수 비교에 쓰지 않는다.

export const USD_TO_KRW = 1400; // 원화 어림 환산용. 출처 섹션에 명시된 가정값.

// 출처 섹션과 그래프 설명에 함께 쓰는 기준 정보
export const SOURCE = {
  checked: '2026년 12월 24일',
  indexVersion: 'v5.1',
};

// 가격: 100만 토큰당 미국 달러, 정가 기준.
//   Haiku 5.5는 프롬프트 10만 토큰 이하 가격이다(넘으면 $0.50 / $2.50).
//   데모 5의 작업은 모두 10만 토큰 이하라 이 가격만 쓴다.
// perf: Intelligence Index v5.1에서 각 모델의 가장 높은 노력 설정(최대) 점수.
// tps: 같은 곳에서 잰 출력 속도(초당 토큰 수). 데모 3의 경주가 이 값으로 달린다.
// speed: Anthropic 공식 문서의 상대 속도 등급(Fastest / Fast / Moderate)을 옮긴 말.
// dials: 데모 1의 다이얼 판에 그릴 개수. 실제 파라미터 수는 비공개라서
//   가격 순서를 따라 "작은 모델일수록 다이얼이 적다"는 상대 크기만 나타내는
//   교육용 어림 모형이다.
export const MODELS = [
  { name: 'Haiku 5.5', input: 0.1, output: 0.5, perf: 34, tps: 257, speed: '가장 빠름', dials: 100, mult: '1배' },
  { name: 'Sonnet 5.6', input: 2, output: 10, perf: 59, tps: 170, speed: '빠름', dials: 1000, mult: '10배' },
  { name: 'Opus 5.6', input: 4, output: 20, perf: 65, tps: 128, speed: '보통', dials: 10000, mult: '100배' },
  { name: 'Fable 5.2', input: 8, output: 40, perf: 62, tps: 109, speed: '보통', dials: 100000, mult: '1,000배' },
];

// 한 세대 전의 가장 비싼 모델. '새 모델이 나오면 더 비싸질까' 카드에서 값만 견준다.
export const PREVIOUS_TOP = { name: 'Fable 5.1', input: 10, output: 50 };

// 데모 4: 같은 모델도 '노력'(답하기 전에 얼마나 깊이 생각할지)에 따라 점수와 쓰는 토큰이 달라진다.
// 단계 이름은 Claude 앱의 노력 메뉴 표기(낮음·중간·높음·엑스트라·최대), API 값은 low·medium·high·xhigh·max.
// perf: 그 노력 단계의 Intelligence Index v5.1 점수.
// tokensK: 시험 과제 하나를 푸는 동안 만든 출력 토큰 수(천 개).
//   모델 페이지의 "generated 333k output tokens (max), 199k (xhigh) … per task".
// cost: 시험 과제 하나를 푸는 데 든 값(달러, 입력과 출력을 모두 더한 값).
//   모델 페이지의 "On average, it costs $32.63 per task".
export const EFFORT_LEVELS = ['낮음', '중간', '높음', '엑스트라', '최대'];
export const EFFORT = {
  'Haiku 5.5': { perf: [17, 22, 26, 31, 34], tokensK: [39.8, 70.2, 109, 164, 281], cost: [0.18, 0.46, 0.84, 1.33, 2.28] },
  'Sonnet 5.6': { perf: [46, 49, 54, 57, 59], tokensK: [24.6, 32.1, 56.7, 100, 221], cost: [0.56, 0.74, 1.42, 2.83, 7.89] },
  'Opus 5.6': { perf: [59, 59, 61, 62, 65], tokensK: [30.9, 34.4, 44.8, 68.2, 199], cost: [1.44, 1.62, 2.2, 3.48, 11.56] },
  'Fable 5.2': { perf: [51, 54, 58, 59, 62], tokensK: [45.8, 55.1, 122, 199, 333], cost: [3.74, 4.61, 11, 18.26, 32.63] },
};

// 데모 5의 작업 목록. inTok/outTok은 1회 실행에 드는 대략적인 토큰 수,
// need는 결과 품질이 괜찮으려면 필요한 최소 성능 지수(교육용 어림값).
// 쉬운 작업은 작은 모델, 어려운 작업은 큰 모델이 추천되도록 잡았다(테스트가 확인한다).
// 추천은 "점수가 충분한 모델 중 가장 싼 것"이라, 값이 절반이고 점수도 높은 Opus 5.6이 있는 동안
// Fable 5.2는 추천되지 않는다. 공식 문서가 적은 Fable 5.2의 쓰임새는 데모 5 아래 안내 글에 따로 적었다.
export const TASKS = [
  {
    label: '맞춤법 고치기',
    desc: '짧은 글의 맞춤법과 띄어쓰기를 고쳐요. 1회에 대략 입력 600 + 출력 600 토큰.',
    inTok: 600, outTok: 600, need: 30,
  },
  {
    label: '기사 3줄 요약',
    desc: '뉴스 기사 한 편을 3줄로 줄여요. 1회에 대략 입력 2,000 + 출력 200 토큰.',
    inTok: 2000, outTok: 200, need: 30,
  },
  {
    label: '보고서 초안 쓰기',
    desc: '주제와 개요를 주면 수행평가 보고서 초안을 써요. 1회에 대략 입력 800 + 출력 2,500 토큰.',
    inTok: 800, outTok: 2500, need: 45,
  },
  {
    label: '코드 버그 찾기',
    desc: '꽤 긴 코드를 읽고 숨은 버그를 찾아 고쳐요. 1회에 대략 입력 6,000 + 출력 2,500 토큰.',
    inTok: 6000, outTok: 2500, need: 60,
  },
  {
    label: '긴 자동화 작업',
    desc: '자료 조사부터 정리까지 여러 단계를 혼자 이어 가는 어려운 작업이에요. 1회에 대략 입력 30,000 + 출력 10,000 토큰.',
    inTok: 30000, outTok: 10000, need: 62,
  },
];
