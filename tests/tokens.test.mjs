// tokens.test.mjs — '토큰의 비밀' 모형 토크나이저 검증.
// 브라우저 없이 실행: node tests/tokens.test.mjs
import { tokenize, tokenId } from '../js/tokens/tokenizer.js';

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL:', msg); };

// 1) strawberry는 유명한 예시 그대로 st / raw / berry 세 조각이어야 한다
{
  const pieces = tokenize('strawberry').map((t) => t.text);
  if (pieces.join('/') !== 'st/raw/berry') {
    fail(`strawberry → ${pieces.join('/')} (기대: st/raw/berry)`);
  }
}

// 2) 같은 뜻의 문장 쌍: 한국어가 영어보다 토큰을 더 써야 이야기가 성립한다
for (const [ko, en] of [
  ['나는 학교에 간다', 'I go to school'],
  ['안녕하세요', 'hello'],
]) {
  const koCount = tokenize(ko).length;
  const enCount = tokenize(en).length;
  if (koCount <= enCount) fail(`"${ko}"(${koCount}) ≤ "${en}"(${enCount})`);
  console.log(`"${ko}" ${koCount}토큰 vs "${en}" ${enCount}토큰`);
}

// 3) 결정성: 같은 입력은 언제나 같은 조각·같은 번호
{
  const a = JSON.stringify(tokenize('위니브에서 만나요!'));
  const b = JSON.stringify(tokenize('위니브에서 만나요!'));
  if (a !== b) fail('같은 입력에 다른 결과');
}

// 4) 번호는 0 이상 50000 미만의 정수
for (const t of tokenize('AI가 문장을 123개로 잘라요, 진짜로!')) {
  if (!Number.isInteger(t.id) || t.id < 0 || t.id >= 50000) {
    fail(`"${t.text}" 번호 이상: ${t.id}`);
  }
  if (t.id !== tokenId(t.text)) fail(`"${t.text}" 번호 불일치`);
}

// 5) 빈 입력과 공백은 조용히 빈 목록
if (tokenize('').length !== 0) fail('빈 문자열이 토큰을 만듦');
if (tokenize('   ').length !== 0) fail('공백이 토큰을 만듦');

// 6) 조각을 이어 붙이면 (공백 제외) 원문이 복원돼야 한다 — 글자를 잃어버리면 안 됨
{
  const src = '안녕하세요, 저는 위니브에 다녀요';
  const joined = tokenize(src).map((t) => t.text).join('');
  if (joined !== src.replace(/\s/g, '')) fail(`복원 실패: ${joined}`);
}

// 7) '지금 AI에게 그대로 물어보면' 표가 들어갈 자리와, 화면에 적은 낯선 단어의 글자 수가 맞는지
{
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../tokens.html', import.meta.url), 'utf8');
  for (const id of ['now-asked', 'now-asked-source']) {
    if (!html.includes(`id="${id}"`)) fail(`tokens.html에 #${id} 자리가 없음`);
  }
  const { ASKED_NOW } = await import('../js/tokens/measured.js');
  const word = 'pneumonoultramicroscopicsilicovolcanoconiosis';
  if (!ASKED_NOW?.rows.some((r) => r.q.includes(word))) fail('낯선 긴 단어 예시가 ASKED_NOW(js/tokens/measured.js)에 없음');
  // '만든 토큰' 글자가 원자료(JSON)로 남은 잰 값을 모두 담아야 한다(2차 검토 지적 1: 다시 재면 범위를 벗어났다)
  const { tokenRangeProblem } = await import('./_tokenRange.mjs');
  for (const row of ASKED_NOW?.rows ?? []) {
    const problem = tokenRangeProblem(row.tokens, row.measured);
    if (problem) fail(`${row.q}: ${problem}`);
  }
  if (word.length !== 45 || [...word].filter((c) => c === 'o').length !== 9) fail('낯선 단어의 글자 수(45)나 o의 개수(9)가 화면 문구와 다름');
  if ([...'strawberry'].filter((c) => c === 'r').length !== 3) fail('strawberry의 r 개수');
}

// 8) 모형 막대 아래의 실측값: 화면 자리, 측정값(2026-11-10 tiktoken 0.14.0), 배수 문구가 개념 카드와 같아야 한다
{
  const { readFileSync } = await import('node:fs');
  const { MEASURED_KO_EN, ratio } = await import('../js/tokens/measured.js').catch(() => ({ MEASURED_KO_EN: null }));
  const html = readFileSync(new URL('../tokens.html', import.meta.url), 'utf8');
  if (!html.includes('id="compare-measured"')) fail('tokens.html에 #compare-measured 자리가 없음');
  if (!MEASURED_KO_EN) {
    fail('js/tokens/measured.js(실측값)가 없음');
  } else {
    const [gpt4, gpt4o] = MEASURED_KO_EN.totals;
    if (gpt4.ko !== 98 || gpt4.en !== 51 || gpt4o.ko !== 65 || gpt4o.en !== 51) fail('실측 합계가 측정 기록(98·51, 65·51)과 다름');
    if (MEASURED_KO_EN.pairs.length !== 6) fail('잰 문장 쌍이 여섯이 아님');
    for (const t of MEASURED_KO_EN.totals) {
      if (t.ko <= t.en) fail(`${t.id}: 한국어가 영어보다 적게 씀 — 페이지 이야기와 어긋남`);
      if (!html.includes(`${ratio(t)}배`)) fail(`${t.id}: 개념 카드에 ${ratio(t)}배가 없음(실측과 카드가 따로 놂)`);
    }
    // "토큰 수는 모델마다 다르다"의 Claude 쪽 근거: 가격 문서 "Claude 4.7 and later models … approximately 30% more tokens"
    const app = readFileSync(new URL('../js/tokens/app.js', import.meta.url), 'utf8');
    if (!app.includes('4.7 이후 모델은 새 토크나이저') || !app.includes('약 30%')) fail('Claude 새 토크나이저(약 30% 더) 안내가 없음');
  }
}

console.log(failures === 0 ? '\n모든 테스트 통과 ✅' : `\n실패 ${failures}건 ❌`);
process.exit(failures === 0 ? 0 : 1);
