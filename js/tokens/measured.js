// tokens/measured.js — '같은 뜻인데 한국어가 더 비싸요' 아래에 붙는 실측값.
// 위 막대는 교육용 모형 토크나이저의 값이고, 이 값은 실제 토크나이저로 직접 잰 것이다.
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

/** 한국어가 영어의 몇 배인지, 소수 첫째 자리까지 */
export function ratio({ ko, en }) {
  return (ko / en).toFixed(1);
}
