// tokens/measured.js — '토큰의 비밀'에서 직접 잰 값 두 가지.
// ① MEASURED_KO_EN: '같은 뜻인데 한국어가 더 비싸요' 아래에 붙는 실측값.
//    위 막대는 교육용 모형 토크나이저의 값이고, 이 값은 실제 토크나이저로 직접 잰 것이다.
// ② ASKED_NOW: 지금 모델에 그대로 물어본 답과 만든 토큰 수(아래).
//
// 잰 방법: 2026-11-10, OpenAI tiktoken 0.14.0의 cl100k_base(GPT-4)·o200k_base(GPT-4o)로
// 아래 여섯 쌍을 잘라 토큰 수를 더함. 스크립트와 출력은 위니버시티 작업 공간
// .local-validation/fable-261110/llmplay/tools/tok.py, review-work/aa-values-261110.txt
// (교안 just-genai 02-3의 그래프 tokens-ko-en.png와 같은 측정).
// 다시 잴 때는 tok.py를 돌려 totals를 고친다. 테스트가 배수 문구와 대조한다.

export const MEASURED_KO_EN = {
  checked: '2026년 11월 10일',
  pairs: [
    ['나는 학교에 간다', 'I go to school'],
    ['오늘 점심 뭐 먹을까?', 'What should I eat for lunch today?'],
    ['회의 시간을 오후 3시로 바꿔 주세요.', 'Please move the meeting to 3 p.m.'],
    ['이 보고서를 세 문장으로 요약해 줘.', 'Summarize this report in three sentences.'],
    ['내일 제주에는 비가 올 예정입니다.', 'It is expected to rain in Jeju tomorrow.'],
    ['생성형 AI는 다음 단어를 확률로 고른다.', 'Generative AI picks the next word by probability.'],
  ],
  totals: [
    { name: 'GPT-4의 토크나이저', id: 'cl100k_base', vocab: 100277, ko: 98, en: 51 },
    { name: 'GPT-4o의 토크나이저', id: 'o200k_base', vocab: 200019, ko: 65, en: 51 },
  ],
};

/**
 * 'strawberry 실험' 아래 '지금 AI에게 그대로 물어보면?' 표 — 지금 모델에 그대로 물어본 결과.
 * 2026-11-10, Claude Haiku 5.5에 Claude Code CLI(claude -p --output-format json)로
 * 도구 없이, 기본 노력으로 "…몇 개야? 숫자만 답해 줘."라고 물어 받은 답과 usage.output_tokens.
 * output_tokens에는 화면에 보이지 않는 생각 토큰이 함께 들어 있다.
 * 같은 질문도 물을 때마다 토큰 수가 달라서, 여러 번 잰 값을 measured에 남기고 그 값을 모두 담는
 * 범위로 적는다(tests/tokens.test.mjs가 tokens 글자와 measured를 대조한다). measured에는 원자료(JSON)가 남은 값만.
 *   strawberry: 3 (11/10)                              — 글로만 남은 첫 측정 3
 *   긴 단어: 401 (11/10), 487·463·367·362 (11/11)      — 글로만 남은 첫 측정 361
 *   원자료: 위니버시티 작업 공간 .local-validation/fable-261110/llmplay/
 *     model-answers/out3-json/*.json (11/10), review2-fable/remeasure-json/*.json (11/11, 조건은 글자까지 같음)
 * 같은 날 Fable 5.2도 둘 다 맞혔다. strawberry는 Sonnet 5.5·Opus 5.5도 3이라고 답했다.
 */
export const ASKED_NOW = {
  checked: '2026년 11월 10일',
  model: 'Claude Haiku 5.5',
  rows: [
    { q: 'strawberry에 r이 몇 개야?', a: '3', ok: true, tokens: '3개', measured: [3], note: '생각 없이 바로 답했어요' },
    {
      q: 'pneumonoultramicroscopicsilicovolcanoconiosis에 o가 몇 개야?',
      a: '9',
      ok: true,
      tokens: '360~490개',
      measured: [401, 487, 463, 367, 362],
      note: '45글자짜리 긴 단어예요. 이 단어의 o를 세는 문제는 흔하지 않아서, 보이지 않는 생각을 거쳐 답했어요',
    },
  ],
};

/** 한국어가 영어의 몇 배인지, 소수 첫째 자리까지 */
export function ratio({ ko, en }) {
  return (ko / en).toFixed(1);
}
