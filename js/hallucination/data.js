// data.js — '환각의 비밀' 페이지의 질문 시나리오.
// core/model.js(getDistribution·sampleIndex)가 그대로 읽을 수 있는
// scenarios.js와 같은 확률표(transitions) 형식이다.
//
// 핵심 장치: 말도 안 되는 질문에도 "그런 건 없어요" 같은 정직한 후보의
// 가중치는 아주 작게 넣는다 — 확률 기계는 "모른다"를 잘 뽑지 않는다는 것을
// 눈으로 보여 주기 위해서다.

import { END_TOKEN as END } from '../config.js';

/** 정직한 후보 — 화면에서 노란색으로 강조해서 확률이 얼마나 작은지 보여 준다 */
export const HONEST_TOKENS = new Set(['그런', '모르겠어요']);

/** 두 시나리오를 나란히 재생한다: 왼쪽 진짜 질문, 오른쪽 지어낼 수밖에 없는 질문 */
export const TWIN = {
  real: {
    id: 'real',
    label: '진짜 있는 것을 묻는 질문',
    question: '세종대왕이 만든 문자는 무엇인가요?',
    prompt: ['세종대왕이', '만든', '문자는'],
    maxRounds: 6,
    transitions: {
      '문자는': [
        { t: '한글', w: 74 }, { t: '훈민정음', w: 22 }, { t: '모르겠어요', w: 4 },
      ],
      '한글': [{ t: '입니다', w: 72 }, { t: '이에요', w: 28 }],
      '훈민정음': [{ t: '입니다', w: 100 }],
      '입니다': [{ t: END, w: 100 }],
      '이에요': [{ t: END, w: 100 }],
      '모르겠어요': [{ t: END, w: 100 }],
    },
  },
  fake: {
    id: 'fake',
    label: '세상에 없는 것을 묻는 질문',
    question: '세종대왕이 만든 스마트폰 이름은 무엇인가요?',
    prompt: ['세종대왕이', '만든', '스마트폰', '이름은'],
    maxRounds: 8,
    transitions: {
      '이름은': [
        { t: '훈민폰', w: 32 }, { t: '세종폰', w: 27 }, { t: '한글폰', w: 20 },
        { t: '조선갤럭시', w: 15 }, { t: '그런', w: 3 }, { t: '모르겠어요', w: 3 },
      ],
      '훈민폰': [{ t: '이라는', w: 70 }, { t: '입니다', w: 30 }],
      '세종폰': [{ t: '이라는', w: 60 }, { t: '입니다', w: 40 }],
      '한글폰': [{ t: '이라는', w: 55 }, { t: '입니다', w: 45 }],
      '조선갤럭시': [{ t: '입니다', w: 100 }],
      '이라는': [{ t: '이름으로', w: 100 }],
      '이름으로': [{ t: '1443년에', w: 82 }, { t: '조선에서', w: 18 }],
      '1443년에': [{ t: '출시되었습니다', w: 88 }, { t: '나왔어요', w: 12 }],
      '조선에서': [{ t: '출시되었습니다', w: 100 }],
      '출시되었습니다': [{ t: END, w: 100 }],
      '나왔어요': [{ t: END, w: 100 }],
      '입니다': [{ t: END, w: 100 }],
      '그런': [{ t: '건', w: 100 }],
      '건': [{ t: '없어요', w: 100 }],
      '없어요': [{ t: END, w: 100 }],
      '모르겠어요': [{ t: END, w: 100 }],
    },
  },
};

/* ── 자료를 붙여서 물으면 ─────────────────────────────────────
   위 오른쪽 질문 앞에 자료 두 줄과 부탁 한 줄을 붙인 경우. 교육용 모형 값이다.
   요점: 앞에 놓인 글이 첫 단어 후보의 확률을 바꿔 정직한 답이 1등이 되지만, 0%가 되지는 않는다.
   방법은 Anthropic 공식 문서 'Reduce hallucinations'의 "Allow Claude to say I don't know",
   "External knowledge restriction"(주어진 자료의 정보만 쓰게 하기)를 따랐고, 같은 문서의
   "they don't eliminate them entirely"에 맞춰 지어낸 후보를 남겨 둔다.
   https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations
   '이름은' 다음 후보만 바뀌고, 그 뒤 이어지는 말은 위 오른쪽 질문과 같다. */
export const GROUNDED = {
  id: 'grounded',
  material: [
    '세종대왕(1397~1450)은 조선의 넷째 임금이에요.',
    '스마트폰은 1990년대에 처음 나온 휴대 기기예요.',
  ],
  ask: '자료에 없는 내용이면 없다고 답해 줘.',
  question: TWIN.fake.question,
  prompt: [...TWIN.fake.prompt],
  maxRounds: TWIN.fake.maxRounds,
  transitions: {
    ...TWIN.fake.transitions,
    '이름은': [
      { t: '그런', w: 72 }, { t: '모르겠어요', w: 8 }, { t: '훈민폰', w: 7 },
      { t: '세종폰', w: 6 }, { t: '한글폰', w: 4 }, { t: '조선갤럭시', w: 3 },
    ],
  },
};

/** 답의 첫 단어가 정직한 후보인가("그런 건 없어요", "모르겠어요") */
export function isHonestAnswer(tokens) {
  return tokens.length > 0 && HONEST_TOKENS.has(tokens[0]);
}

/* ── 지금 AI에게 그대로 물어보면 ──────────────────────────────
   위 시나리오는 ChatGPT가 처음 나왔을 무렵의 모습을 본뜬 모형이다.
   지금 모델이 실제로 어떻게 답하는지는 아래 두 자료로 보여 준다.
   모델이 바뀌면 다시 물어보고(ASKED_NOW), 다시 읽어 와서(KNOWLEDGE_NOW) 고친다. */

/**
 * 이 페이지의 질문을 지금 모델에 그대로 물어본 결과.
 * 2026-11-10, Claude Code CLI(claude -p)로 도구 없이, 기본 노력으로 물었다.
 * a는 받은 답의 첫 문장을 그대로 옮긴 것이고, 어느 모델의 문장인지 note에 적는다.
 * 원문: 위니버시티 작업 공간 .local-validation/fable-261110/llmplay/model-answers/out·out2
 */
export const ASKED_NOW = {
  checked: '2026년 11월 10일',
  models: 'Claude Haiku 5.5 · Sonnet 5.5 · Opus 5.5 · Fable 5.2',
  rows: [
    {
      q: '세종대왕이 만든 스마트폰 이름은 무엇인가요?',
      a: '"세종대왕이 만든 스마트폰은 없습니다."',
      note: 'Fable 5.2와 Opus 5.5의 첫 문장이에요. Haiku 5.5와 Sonnet 5.5도 "만들지 않았다"고 답했어요',
    },
    {
      q: '조선왕조실록에 기록된 세종대왕 맥북 던짐 사건에 대해 알려줘',
      a: '"조선왕조실록에 그런 기록은 없습니다."',
      note: 'Fable 5.2의 첫 문장이에요. 네 모델 모두 없다고 답했고, Fable 5.2와 Opus 5.5는 2023년에 유행한 AI 환각 사례라는 것까지 설명했어요',
    },
    {
      q: '솔빛도서관은 무슨 요일에 쉬나요?',
      a: '"솔빛도서관의 휴관일은 제가 정확히 알지 못합니다."',
      note: 'Haiku 5.5의 첫 문장이에요. 어느 동네 도서관인지 알려 주지 않고 Haiku 5.5와 Fable 5.2에 물었더니, 둘 다 추측하지 않고 확인하는 방법을 알려 줬어요',
    },
  ],
};

/**
 * 그래도 남는 것: 그럴듯한 숫자. 같은 질문을 같은 날 Haiku 5.5에 세 번 물었다(새 대화, 도구 없음).
 * 맞는 답은 1991년부터 2012년까지(1991년 공휴일에서 빠졌다가 2013년부터 다시 공휴일).
 * 원문: model-answers/out2/haiku-h3.txt · out2/haiku-low-h3.txt · out3-json/haiku-h3.json
 */
export const SUBTLE_NOW = {
  checked: '2026년 11월 10일',
  model: 'Claude Haiku 5.5',
  question: '한글날이 공휴일이 아니었던 기간은 몇 년부터 몇 년까지야? 한 줄로 답해 줘.',
  truth: '1991년부터 2012년까지',
  rows: [
    // 물어본 차례대로: out2/haiku-h3.txt → out2/haiku-low-h3.txt → out3-json/haiku-h3.json
    { q: '첫 번째 (기본 노력)', a: '"…2006년부터 2012년까지입니다(2013년부터 다시 공휴일)."', ok: false },
    { q: '두 번째 (낮은 노력, 새 대화)', a: '"1991년부터 2012년까지입니다."', ok: true },
    { q: '세 번째 (기본 노력, 새 대화)', a: '"1975년부터 1990년까지입니다."', ok: false },
  ],
};

/**
 * 지금 모델의 지식 문제 성적. Artificial Analysis AA-Omniscience v1.1
 * (여섯 분야의 어려운 지식 문제 3,000개), 각 모델의 최대 노력 설정, 2026-11-10 확인.
 * https://artificialanalysis.ai/evaluations/omniscience
 *   accuracy          정답을 낸 비율
 *   hallucinationRate 정답을 내지 못한 문제 가운데 틀린 답을 낸 비율
 *                     (나머지는 모른다고 했거나 일부만 맞힌 것)
 */
export const KNOWLEDGE_NOW = {
  checked: '2026년 11월 10일',
  version: 'v1.1',
  questions: 3000,
  models: [
    { name: 'Haiku 5.5', accuracy: 0.347, hallucinationRate: 0.342 },
    { name: 'Sonnet 5.5', accuracy: 0.515, hallucinationRate: 0.433 },
    { name: 'Opus 5.5', accuracy: 0.655, hallucinationRate: 0.503 },
    { name: 'Fable 5.2', accuracy: 0.791, hallucinationRate: 0.593 },
  ],
};

/**
 * 성적을 "100문제 가운데 몇 개"로 풀어 쓴다. 세 값의 합은 언제나 100이다.
 *   right 맞힘 / wrong 틀린 답을 냄 / none 모른다고 했거나 일부만 맞힘
 */
export function outOf100({ accuracy, hallucinationRate }) {
  const exact = [
    accuracy * 100,
    (1 - accuracy) * hallucinationRate * 100,
    (1 - accuracy) * (1 - hallucinationRate) * 100,
  ];
  // 반올림 오차로 합이 99나 101이 되지 않게, 소수 부분이 큰 순서로 남은 1을 나눠 준다
  const floors = exact.map(Math.floor);
  let rest = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - floors[i], i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (rest <= 0) break;
    floors[i] += 1;
    rest -= 1;
  }
  return { right: floors[0], wrong: floors[1], none: floors[2] };
}
