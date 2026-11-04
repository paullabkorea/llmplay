import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODELS, TASKS } from '../js/models/data.js';
import { costPer1000, recommend, summarize, times, formatPrice, josa } from '../js/models/logic.js';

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

// 속도 경주 배지: 빠른 순서와 tps 순서가 맞아야 한다(가격 순이면 점점 느려짐).
for (let i = 1; i < MODELS.length; i++) {
  assert.ok(MODELS[i].tps < MODELS[i - 1].tps, `${MODELS[i].name}: 속도 순서가 배지와 다름`);
}

// '비싼 모델이 항상 정답일까' 카드: 가장 비싼 모델이 점수 1등이 아니라고 말한다.
const s = summarize(MODELS);
assert.notEqual(s.priciest, s.best, '가장 비싼 모델이 1등이 됐다면 models.html의 개념 카드 문구를 고칠 것');

// 데모 4: 쉬운 작업은 가장 싼 모델, 어려울수록 추천 모델이 같거나 비싸진다.
const recos = TASKS.map((t) => recommend(MODELS, t));
assert.equal(recos[0], MODELS[0], '가장 쉬운 작업은 가장 싼 모델이 추천되어야 함');
for (let i = 1; i < TASKS.length; i++) {
  assert.ok(recos[i].input >= recos[i - 1].input, `${TASKS[i].label}: 앞 작업보다 싼 모델이 추천됨`);
}
// '보고서 초안'과 '코드 버그 찾기'의 추천이 겹치지 않아야 두 작업을 비교하는 의미가 있다.
const label = (l) => TASKS.findIndex((t) => t.label === l);
assert.notEqual(recos[label('보고서 초안 쓰기')], recos[label('코드 버그 찾기')]);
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
assert.equal(josa('모델', '은', '는'), '은');

// HTML의 data-fill 키는 모두 채울 값이 있어야 한다(오타로 빈칸이 남지 않게).
const html = readFileSync(new URL('../models.html', import.meta.url), 'utf8');
const keys = [...html.matchAll(/data-fill="([^"]+)"/g)].map((m) => m[1]);
const known = new Set([...Object.keys(s), 'checked', 'indexVersion']);
for (const k of keys) assert.ok(known.has(k), `models.html의 data-fill="${k}"에 채울 값이 없음`);

console.log(`models: 모델 ${MODELS.length}개 · 작업 ${TASKS.length}개 · 추천 ${recos.map((m) => m.name).join(' / ')} · 통과`);
