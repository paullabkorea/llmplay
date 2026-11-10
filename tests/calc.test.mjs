// calc.test.mjs — '계산의 비밀' 시나리오 검증.
// 브라우저 없이 실행: node tests/calc.test.mjs
import { CALC_TWIN, HONEST_TOKENS, CORRECT } from '../js/calc/data.js';
import { chunksLtr, groupsRtl, isAligned, placeName } from '../js/calc/digits.js';
import { getDistribution, sampleIndex } from '../js/core/model.js';
import { END_TOKEN } from '../js/config.js';

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL:', msg); };

for (const scenario of [CALC_TWIN.easy, CALC_TWIN.hard]) {
  // 1) 모든 확률표의 확률 합은 1
  for (const key of Object.keys(scenario.transitions)) {
    const sum = getDistribution(scenario, key).reduce((a, c) => a + c.p, 0);
    if (Math.abs(sum - 1) > 1e-9) fail(`${scenario.id}/${key}: 확률 합 ${sum}`);
  }

  // 2) 100회 생성해도 maxRounds 안에 반드시 끝난다
  for (let trial = 0; trial < 100; trial++) {
    let last = scenario.prompt[scenario.prompt.length - 1];
    let rounds = 0;
    while (rounds++ < scenario.maxRounds + 2) {
      const dist = getDistribution(scenario, last);
      const picked = dist[sampleIndex(dist)];
      if (picked.token === END_TOKEN) break;
      last = picked.token;
      if (!scenario.transitions[picked.token]) break;
    }
    if (rounds > scenario.maxRounds + 2) fail(`${scenario.id}: 생성이 끝나지 않음`);
  }
}

// 3) 쉬운 계산: 정답 46이 1등 후보이고 확률이 압도적(80% 이상)이어야
//    "많이 본 문제는 외워서 맞힌다"는 연출이 성립한다
{
  const first = getDistribution(CALC_TWIN.easy, CALC_TWIN.easy.prompt.at(-1));
  if (first[0].token !== CORRECT.easy) fail(`쉬운 계산 1등 후보가 ${first[0].token}`);
  if (first[0].p < 0.8) fail(`쉬운 계산 정답 확률이 너무 낮음: ${first[0].p}`);
  console.log(`쉬운 계산에서 정답 46의 확률: ${(first[0].p * 100).toFixed(1)}%`);
}

// 4) 어려운 계산: 정직한 후보("계산기가 필요해요")가 존재하되 확률은 10% 미만
{
  const first = getDistribution(CALC_TWIN.hard, CALC_TWIN.hard.prompt.at(-1));
  const honest = first.filter((c) => HONEST_TOKENS.has(c.token));
  if (honest.length === 0) fail('어려운 계산에 정직한 후보가 없음');
  const honestP = honest.reduce((a, c) => a + c.p, 0);
  if (honestP >= 0.1) fail(`정직한 후보 확률이 너무 큼: ${honestP}`);
  console.log(`어려운 계산에서 "계산기가 필요해요"류 확률: ${(honestP * 100).toFixed(1)}%`);
}

// 5) 어려운 계산: 가능한 모든 생성 경로를 다 따라가도
//    진짜 정답(141,101,124)은 절대 나오지 않아야 한다
{
  const numbers = [];
  (function walk(token, acc) {
    for (const c of CALC_TWIN.hard.transitions[token] ?? []) {
      if (HONEST_TOKENS.has(c.t)) continue;              // 정직한 경로는 숫자가 아님
      if (c.t === END_TOKEN) continue;
      if (/^[\d,]+$/.test(c.t)) walk(c.t, acc + c.t);    // 숫자 조각이면 이어 붙임
      else numbers.push(acc);                            // '입니다'를 만나면 답 완성
    }
  })(CALC_TWIN.hard.prompt.at(-1), '');

  if (numbers.length === 0) fail('어려운 계산의 답 경로가 없음');
  for (const n of numbers) {
    if (n === CORRECT.hard) fail(`정답이 나올 수 있는 경로가 있음: ${n}`);
  }
  console.log(`어려운 계산의 가능한 답 ${numbers.length}가지 — 전부 오답 (예: ${numbers[0]})`);
}

// 6) 자릿수 vs 토큰 실험: 두 묶음이 실제로 어긋나야 연출이 성립한다
{
  if (chunksLtr('48372').join('|') !== '483|72') fail(`토큰 묶음 오류: ${chunksLtr('48372')}`);
  if (groupsRtl('48372').join('|') !== '48|372') fail(`자릿수 묶음 오류: ${groupsRtl('48372')}`);
  if (isAligned('48372')) fail('5자리 숫자가 정렬로 판정됨');
  if (!isAligned('148372')) fail('6자리 숫자는 정렬이어야 함');
  if (placeName(4) !== '만') fail(`자릿수 이름 오류: ${placeName(4)}`);

  // 앞에 숫자를 붙일 때마다 일의 자리가 든 조각이 바뀌어야 한다 — 실험의 핵심 장치
  const tail = (s) => chunksLtr(s).at(-1);
  const seq = ['48372', '148372', '9148372'].map(tail);
  if (new Set(seq).size !== 3) fail(`일의 자리 조각이 바뀌지 않음: ${seq.join(', ')}`);
  console.log(`일의 자리 2가 든 조각의 변화: ${seq.join(' → ')}`);
}

// 7) '지금 AI에게 그대로 물어보면': 화면의 '정답' 표시가 실제 계산과 같아야 하고, 표를 채울 자리가 HTML에 있어야 한다
{
  const { ASKED_NOW } = await import('../js/calc/data.js');
  const { readFileSync } = await import('node:fs');
  const digits = (t) => t.replace(/[^0-9]/g, '');
  const truth = {
    '12 + 34': 12n + 34n,
    '48,372 × 2,917': 48372n * 2917n,
    '483,729,174,856 × 917,485,672,931': 483729174856n * 917485672931n,
  };
  const { tokenRangeProblem } = await import('./_tokenRange.mjs');
  for (const row of ASKED_NOW.rows) {
    if (!(row.q in truth)) { fail(`검산표에 없는 문제: ${row.q}`); continue; }
    const right = String(truth[row.q]) === digits(row.a);
    if (right !== Boolean(row.ok)) fail(`${row.q}: 받은 답 ${row.a}의 정답 표시가 실제와 다름`);
    // '만든 토큰' 글자가 원자료(JSON)로 남은 잰 값을 모두 담아야 한다(2차 검토 지적 1: 다시 재면 범위를 벗어났다)
    const problem = tokenRangeProblem(row.tokens, row.measured);
    if (problem) fail(`${row.q}: ${problem}`);
  }
  const html = readFileSync(new URL('../calc.html', import.meta.url), 'utf8');
  for (const id of ['now-asked', 'now-asked-source']) {
    if (!html.includes(`id="${id}"`)) fail(`calc.html에 #${id} 자리가 없음`);
  }
  // 같은 질문의 토큰 수는 많게는 두 배 가까이 갈렸다(12자리 곱셈 1,507~2,839). '조금씩'이라고 줄여 말하지 않는다
  const calcApp = readFileSync(new URL('../js/calc/app.js', import.meta.url), 'utf8');
  if (calcApp.includes('조금씩 달라서')) fail('calc/app.js 출처 줄: 토큰 수가 "조금씩" 달라진다고 적음(실제로는 두 배 가까이)');
  // 다음 날 같은 조건으로 다시 물었을 때 한 번 틀린 기록(2차 검토 지적 2). 표만 보면 "늘 맞힌다"로 읽혀,
  //   학생이 직접 물어 틀린 답을 받으면 화면과 어긋난다. 기록이 사실인지(정말 틀린 답인지, 몇 자리가 틀렸는지) 검산한다.
  const re = ASKED_NOW.recheck;
  if (!re) {
    fail('다시 물은 기록(ASKED_NOW.recheck)이 없음 — 화면이 "모두 맞혔다"만 말함');
  } else {
    const right = String(truth[re.q] ?? '');
    const got = digits(re.wrongAnswer);
    if (!right) fail(`recheck: 검산표에 없는 문제 ${re.q}`);
    else if (got === right) fail('recheck.wrongAnswer가 실제로는 정답');
    else if (got.length !== right.length || [...got].filter((d, i) => d !== right[i]).length !== re.wrongDigits) {
      fail(`recheck: 틀린 자리 수가 ${re.wrongDigits}개라는 기록과 다름`);
    }
    if (!(re.wrong >= 1 && re.wrong <= re.times)) fail('recheck: 틀린 횟수가 물은 횟수 범위를 벗어남');
    if (!calcApp.includes('ASKED_NOW.recheck')) fail('calc/app.js 출처 줄이 다시 물은 기록(recheck)을 쓰지 않음');
  }
  // 실제 모델을 잰 결과를 두고 '외웠다'고 단정하지 않는다(2차 검토 지적 4). 잰 것으로 알 수 있는 것은
  //   "보이지 않는 생각 없이 토큰 3개로 바로 답했다"까지다. Anthropic의 해석 연구(Tracing the thoughts of a
  //   large language model)도 두 자리 덧셈을 외운 표가 아니라 여러 계산 경로가 나란히 도는 것으로 적는다.
  //   '외운'을 쓰려면 '외운 것처럼'·'외운 것으로 보여요' 꼴로.
  {
    const lesson = html.match(/<p class="now-lesson">([\s\S]*?)<\/p>/)?.[1] ?? '';
    const texts = [lesson, ...ASKED_NOW.rows.map((r) => r.note ?? '')];
    for (const t of texts) {
      if (/외운(?! 것처럼| 것으로)/.test(t)) fail(`지금 모델의 답을 '외웠다'고 단정함: ${t.trim().slice(0, 40)}…`);
    }
  }
  console.log(`지금 모델에 물어본 계산 ${ASKED_NOW.rows.length}개: 정답 표시 검산 완료`);

  // 8) 출처를 찾지 못한 주장을 다시 쓰지 않는다.
  //    "최신 모델 중에는 일의 자리부터 묶는 것도 있다"는 근거가 없어 뺐다(2026-11-11).
  //    대신 논문으로 확인한 사실(PaLM 2022 "Numbers are always split into individual digit tokens",
  //    LLaMA 2023 "we split all numbers into individual digits")을 쓴다.
  if (html.includes('일의 자리부터 묶는 것도')) fail('calc.html: 출처 없는 "일의 자리부터 묶는 모델" 문장이 남아 있음');
  if (!html.includes('PaLM') || !html.includes('Llama')) fail('calc.html: 숫자를 한 자리씩 자르는 모델의 예(PaLM·Llama)가 없음');
}

// 9) '풀이를 한 줄씩 적으면?': 줄마다 실제로 맞는 식이고, 마지막 줄이 정답이어야 한다
{
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../calc.html', import.meta.url), 'utf8');
  for (const id of ['steps-q', 'steps-lines', 'steps-next', 'steps-reset', 'steps-count', 'steps-verdict']) {
    if (!html.includes(`id="${id}"`)) fail(`calc.html에 #${id} 자리가 없음`);
  }
  const { STEPWISE } = await import('../js/calc/data.js');
  if (!STEPWISE) {
    fail('풀이 줄 데이터(STEPWISE)가 없음');
  } else {
    const num = (s) => BigInt(s.replace(/[^0-9]/g, ''));
    // "a × b = c", "a + b + … = c" 모양만 쓴다
    const evalSide = (side) => {
      if (side.includes('×')) return side.split('×').map(num).reduce((a, b) => a * b, 1n);
      return side.split('+').map(num).reduce((a, b) => a + b, 0n);
    };
    for (const { eq } of STEPWISE.lines) {
      const [left, right] = eq.split('=');
      if (evalSide(left) !== evalSide(right)) fail(`풀이 줄이 틀림: ${eq}`);
    }
    const lastRight = STEPWISE.lines.at(-1).eq.split('=').at(-1).trim();
    if (lastRight !== CORRECT.hard) fail(`풀이 마지막 줄 ${lastRight}이 정답 ${CORRECT.hard}과 다름`);
    // 문제는 위 오른쪽 곱셈과 같아야 하고, 쪼갠 부분곱이 실제로 모두 더해져야 한다
    if (!STEPWISE.question.startsWith('48,372 × 2,917')) fail('풀이 문제가 오른쪽 곱셈과 다름');
    const parts = STEPWISE.lines.filter((l) => l.eq.startsWith('48,372 ×')).map((l) => num(l.eq.split('=')[1]));
    if (parts.reduce((a, b) => a + b, 0n) !== 48372n * 2917n) fail('부분곱의 합이 48,372 × 2,917과 다름');
    console.log(`풀이 ${STEPWISE.lines.length}줄 검산 완료 → ${lastRight}`);
  }
}

console.log(failures === 0 ? '\n모든 테스트 통과 ✅' : `\n실패 ${failures}건 ❌`);
process.exit(failures === 0 ? 0 : 1);
