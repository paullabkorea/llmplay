import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODELS, TASKS, SOURCE, PREVIOUS_TOP, EFFORT, EFFORT_LEVELS } from '../js/models/data.js';
import {
  costPer1000, recommend, summarize, times, formatPrice, josa,
  formatTokensK, formatTaskCost, effortSummary, effortCrossover,
} from '../js/models/logic.js';

// 그래프와 다이얼 판은 MODELS가 가격 순(싼 것부터)이라고 가정한다.
for (let i = 1; i < MODELS.length; i++) {
  assert.ok(MODELS[i].input > MODELS[i - 1].input, `${MODELS[i].name}: 가격 순서가 아님`);
  assert.ok(MODELS[i].dials > MODELS[i - 1].dials, `${MODELS[i].name}: 다이얼 순서가 아님`);
}

// '출력은 왜 더 비쌀까' 카드와 데모 2 문구: 모든 모델에서 출력이 입력의 같은 배수여야 한다.
const outMult = MODELS[0].output / MODELS[0].input;
for (const m of MODELS) {
  assert.equal(m.output / m.input, outMult, `${m.name}: 출력/입력 배수가 다름`);
}

// 속도 경주: 가격 순이면 점점 느려져야 한다(배지는 공식 등급이라 같은 등급이 이어질 수 있다).
for (let i = 1; i < MODELS.length; i++) {
  assert.ok(MODELS[i].tps < MODELS[i - 1].tps, `${MODELS[i].name}: 속도 순서가 가격 순서와 다름`);
}

const s = summarize(MODELS, PREVIOUS_TOP);

// '비싼 모델이 항상 정답일까' 카드와 데모 3·5 설명은 다음 세 가지를 말한다.
// 하나라도 깨지면 models.html의 그 문구를 데이터에 맞게 다시 써야 한다.
const priciest = MODELS[MODELS.length - 1];
const best = MODELS.find((m) => m.name === s.best);
// 1) 점수 1등은 가장 비싼 모델이 아니라 값이 그 절반인 모델이다.
assert.notEqual(s.priciest, s.best, '가장 비싼 모델이 1등이 됐다면 models.html의 개념 카드와 데모 3·5 설명을 고칠 것');
assert.equal(priciest.input / best.input, 2, '"값이 그 절반"이라는 문구가 맞지 않음');
// 2) 값이 뛰는 만큼 점수가 오르지는 않는다(값 배수가 점수 배수보다 훨씬 크다).
assert.ok(priciest.input / MODELS[0].input > 10 * (priciest.perf / MODELS[0].perf), '값 차이가 점수 차이보다 훨씬 크다는 문구가 맞지 않음');
// 3) '새 모델이 나오면 더 비싸질까' 카드: 최상위 모델은 바로 전 세대보다 싸다.
assert.ok(PREVIOUS_TOP.input > priciest.input, '한 세대 전 최상위 모델이 지금보다 비쌌다는 문구가 맞지 않음');

// 데모 4(노력): 모든 모델에 다섯 단계 값이 있고, 노력을 올리면 점수는 내려가지 않고 토큰은 늘어난다.
for (const m of MODELS) {
  const e = EFFORT[m.name];
  assert.ok(e, `${m.name}: 노력 데이터 없음`);
  assert.equal(e.perf.length, EFFORT_LEVELS.length, `${m.name}: 노력 점수 개수`);
  assert.equal(e.tokensK.length, EFFORT_LEVELS.length, `${m.name}: 노력 토큰 개수`);
  assert.equal(e.cost.length, EFFORT_LEVELS.length, `${m.name}: 노력 값 개수`);
  for (let i = 1; i < e.perf.length; i++) {
    assert.ok(e.perf[i] >= e.perf[i - 1], `${m.name}: 노력을 올렸는데 점수가 내려감`);
    assert.ok(e.tokensK[i] > e.tokensK[i - 1], `${m.name}: 노력을 올렸는데 토큰이 줄어듦`);
    assert.ok(e.cost[i] > e.cost[i - 1], `${m.name}: 노력을 올렸는데 값이 줄어듦`);
  }
  // 데모 3과 데모 5의 점수는 '최대' 노력 점수와 같아야 한다.
  assert.equal(e.perf[e.perf.length - 1], m.perf, `${m.name}: 최대 노력 점수가 perf와 다름`);
  // 평결 문구: 토큰은 점수보다 훨씬 가파르게 는다.
  const es = effortSummary(e);
  assert.ok(es.tokenRatio > es.maxPerf / es.lowPerf, `${m.name}: 토큰이 점수보다 가파르게 는다는 문구가 맞지 않음`);
}
// '눈여겨볼 점' 한 줄: 점수 1등 모델의 가장 낮은 노력과 점수가 비슷한, 더 싼 모델의 최대 노력이 있다.
const cross = effortCrossover(MODELS, EFFORT);
assert.ok(cross, '점수가 비슷한 조합이 없으면 데모 4의 눈여겨볼 점 문구가 숨겨진다');
assert.ok(Math.abs(cross.bigPerf - cross.smallPerf) <= 2);
assert.equal(cross.big, best);
assert.ok(cross.small.input < cross.big.input);
assert.equal(cross.bigCost, EFFORT[cross.big.name].cost[0]);

// 데모 5: 쉬운 작업은 가장 싼 모델, 어려울수록 추천 모델이 같거나 비싸진다.
const recos = TASKS.map((t) => recommend(MODELS, t));
assert.equal(recos[0], MODELS[0], '가장 쉬운 작업은 가장 싼 모델이 추천되어야 함');
for (let i = 1; i < TASKS.length; i++) {
  assert.ok(recos[i].input >= recos[i - 1].input, `${TASKS[i].label}: 앞 작업보다 싼 모델이 추천됨`);
}
// '보고서 초안'과 '코드 버그 찾기'의 추천이 겹치지 않아야 두 작업을 비교하는 의미가 있다.
const label = (l) => TASKS.findIndex((t) => t.label === l);
assert.notEqual(recos[label('보고서 초안 쓰기')], recos[label('코드 버그 찾기')]);
// 가장 어려운 작업은 점수 1등 모델이 추천되고, 가장 비싼 모델은 추천되지 않는다(데모 5 아래 안내 글이 그 까닭을 말한다).
assert.equal(recos[recos.length - 1], best, '가장 어려운 작업은 점수 1등 모델이 추천되어야 함');
assert.ok(!recos.includes(priciest), `${priciest.name}이 추천된다면 데모 5 아래 안내 글을 고칠 것`);
for (const m of MODELS) if (m !== priciest) assert.ok(recos.includes(m), `${m.name}: 어떤 작업에도 추천되지 않음`);
// 모든 작업에서 성능이 충분한 모델이 최소 하나는 있어야 한다.
for (const t of TASKS) assert.ok(MODELS.some((m) => m.perf >= t.need), `${t.label}: 통과하는 모델 없음`);

// 비용 계산: 맞춤법 고치기를 Haiku 5.5로 1,000회 = (600×0.1 + 600×0.5) / 1,000달러
assert.equal(Math.round(costPer1000(MODELS[0], TASKS[0]) * 1000) / 1000, 0.36);

// 충분한 모델이 없을 때도 터지지 않고 점수가 가장 높은 모델을 고른다.
assert.equal(recommend(MODELS, { inTok: 1, outTok: 1, need: 999 }).perf, Math.max(...MODELS.map((m) => m.perf)));

// 표시 도우미
assert.equal(times(59 / 36), '1.6배');
assert.equal(times(100), '100배');
assert.equal(formatPrice(0.1), '$0.10');
assert.equal(formatPrice(50), '$50');
assert.equal(josa('Opus 5.5', '이', '가'), '가');
assert.equal(josa('Fable 5.1', '이면', '면'), '이면');
assert.equal(josa('Fable 5.2', '을', '를'), '를');
assert.equal(josa('모델', '은', '는'), '은');
assert.equal(josa('낮음', '으로', '로'), '으로');
assert.equal(josa('최대', '으로', '로'), '로');
assert.equal(formatTokensK(24.6), '2.5만');
assert.equal(formatTokensK(221), '22.1만');
assert.equal(formatTokensK(100), '10만');
assert.equal(formatTaskCost(1.44), '1.44달러');
assert.equal(formatTaskCost(11), '11달러');

// HTML의 data-fill 키는 모두 채울 값이 있어야 하고(오타로 빈칸이 남지 않게),
// HTML에 미리 적어 둔 글자도 지금 데이터와 같아야 한다(스크립트가 돌기 전 화면과 검색 엔진이 읽는 글).
const html = readFileSync(new URL('../models.html', import.meta.url), 'utf8');
const fill = { ...s, checked: SOURCE.checked, indexVersion: SOURCE.indexVersion };
const spans = [...html.matchAll(/data-fill="([^"]+)">([^<]*)</g)];
assert.ok(spans.length > 20, 'models.html에서 data-fill 자리를 찾지 못함');
for (const [, key, text] of spans) {
  assert.ok(key in fill, `models.html의 data-fill="${key}"에 채울 값이 없음`);
  assert.equal(text, fill[key], `models.html의 data-fill="${key}" 자리에 적힌 "${text}"가 데이터(${fill[key]})와 다름`);
}

// 페이지에 박아 둔 모델 이름이 지금 라인업과 어긋나지 않는지: 지난 최상위 모델 이름은 data-fill 자리에만 나온다.
const withoutFill = html.replace(/<span data-fill="[^"]+">[^<]*<\/span>/g, '');
assert.ok(!withoutFill.includes(PREVIOUS_TOP.name), `models.html 본문에 ${PREVIOUS_TOP.name}이 글자로 박혀 있음`);

console.log(`models: 모델 ${MODELS.length}개 · 작업 ${TASKS.length}개 · 추천 ${recos.map((m) => m.name).join(' / ')} · 통과`);
