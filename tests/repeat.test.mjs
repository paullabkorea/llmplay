// repeat.test.mjs — '단어 맞히기'의 '같은 질문을 스무 번 하면?' 구역 검증.
// 브라우저 없이 실행: node tests/repeat.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENARIOS } from '../js/data/scenarios.js';
import { GenerationEngine } from '../js/core/engine.js';
import { generateOnce, sampleMany } from '../js/core/model.js';
import { REPEAT_TIMES, summarize } from '../js/ui/repeatView.js';

/** 시드가 같으면 같은 수열을 내는 난수(mulberry32) */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1) 스무 번 이어 쓰기는 위 시뮬레이터(engine)와 같은 규칙이어야 한다.
//    같은 난수를 주면 engine이 끝까지 만든 문장과 generateOnce가 만든 문장이 같아야 한다.
{
  const realRandom = Math.random;
  try {
    for (const s of SCENARIOS) {
      for (const temp of [0.2, 1, 2]) {
        for (let seed = 1; seed <= 40; seed++) {
          Math.random = seeded(seed);
          const engine = new GenerationEngine();
          engine.setTemperature(temp);
          engine.reset(s);
          let guard = 0;
          while (!engine.done && guard++ < 500) engine.next();
          const fromEngine = engine.generated.join(' ');

          const fromRepeat = generateOnce(s, temp, seeded(seed)).join(' ');
          assert.equal(fromRepeat, fromEngine, `${s.id} 온도 ${temp} 시드 ${seed}: 스무 번 구역과 위 시뮬레이터의 문장이 다름`);
        }
      }
    }
  } finally {
    Math.random = realRandom;
  }
}

// 2) 센 결과: 합은 스무 번, 같은 답은 한 줄, 문장은 확률표를 따라간 길, 길이는 maxRounds 이하
for (const s of SCENARIOS) {
  const results = sampleMany(s, 1, REPEAT_TIMES, seeded(7));
  assert.equal(results.reduce((a, r) => a + r.count, 0), REPEAT_TIMES, `${s.id}: 합이 ${REPEAT_TIMES}이 아님`);
  const keys = results.map((r) => r.tokens.join(' '));
  assert.equal(new Set(keys).size, keys.length, `${s.id}: 같은 답이 두 줄로 나뉨`);
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i - 1].count >= results[i].count, `${s.id}: 많이 나온 답부터 정렬되지 않음`);
  }
  for (const { tokens } of results) {
    assert.ok(tokens.length <= s.maxRounds, `${s.id}: maxRounds 초과`);
    let last = s.prompt.at(-1);
    for (const t of tokens) {
      const cands = s.transitions[last] ?? [];
      assert.ok(cands.some((c) => c.t === t), `${s.id}: "${last}" 다음에 "${t}"는 확률표에 없음`);
      last = t;
    }
  }
}

// 3) 온도가 보여야 할 것: 낮으면 거의 한 가지, 높을수록 여러 갈래.
//    교안(just-genai 02-2)이 "처음부터를 몇 번 누르면 '손은'이 뽑히기도 한다"고 한 타짜 문장으로 잰다.
{
  const tajja = SCENARIOS.find((s) => s.id === 'tajja');
  const rand = seeded(2026);
  const avgKinds = (temp) => {
    let sum = 0;
    for (let i = 0; i < 300; i++) sum += sampleMany(tajja, temp, REPEAT_TIMES, rand).length;
    return sum / 300;
  };
  const cold = avgKinds(0.2);
  const base = avgKinds(1);
  const hot = avgKinds(2);
  console.log(`타짜 문장 스무 번에 나온 서로 다른 답(평균): 온도 0.2 → ${cold.toFixed(1)}가지, 1.0 → ${base.toFixed(1)}가지, 2.0 → ${hot.toFixed(1)}가지`);
  assert.ok(cold < 2, `온도 0.2에서도 답이 너무 많이 갈림(${cold})`);
  assert.ok(cold < base && base < hot, '온도가 높을수록 답이 더 많이 갈려야 함');

  // 온도 1.0에서 스무 번을 뽑으면 거의 언제나 두 가지 이상이 나와야 "같은 질문에 다른 답"이 보인다
  let varied = 0;
  for (let i = 0; i < 300; i++) if (sampleMany(tajja, 1, REPEAT_TIMES, rand).length >= 2) varied++;
  assert.ok(varied / 300 >= 0.97, `온도 1.0에서 스무 번 모두 같은 답인 경우가 너무 잦음(${varied}/300)`);
}

// 4) 정리 문장
assert.equal(summarize([{ tokens: ['꽂힌다'], count: 20 }]), '20번 모두 같은 답이 나왔어요.');
assert.equal(
  summarize([{ tokens: ['꽂힌다'], count: 14 }, { tokens: ['손은', '눈보다', '빠르다'], count: 6 }]),
  '20번 중 서로 다른 답이 2가지 나왔어요. 가장 많이 나온 답은 14번이에요.',
);

// 5) 화면 자리: index.html에 구역의 자리와 스타일시트가 있어야 한다
{
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['rep-cond', 'rep-temps', 'rep-run', 'rep-list', 'rep-summary']) {
    assert.ok(html.includes(`id="${id}"`), `index.html에 #${id} 자리가 없음`);
  }
  assert.ok(html.includes('href="css/repeat.css"'), 'index.html이 css/repeat.css를 불러오지 않음');

  // 6) '확률과 온도' 카드: 채팅 앱에는 온도 손잡이가 없고, 지금 Claude 모델은 개발자도 바꿀 수 없다
  //    (Claude 4.7 이후 모델은 기본값이 아닌 temperature를 400으로 거절, API 2026-10-21에서 제거 — 사실기준 1-1)
  assert.ok(html.includes('채팅 앱에는 이 슬라이더가 없어요'), "index.html '확률과 온도' 카드에 채팅 앱 설명이 없음");
  assert.ok(html.includes('온도를 바꿀 수 없어요'), "index.html '확률과 온도' 카드에 지금 Claude 모델의 온도 설명이 없음");
}

// 7) 구역 설명은 화면에 실제로 보이는 것과 맞아야 한다(2차 검토 지적 3).
//    룰렛은 단어마다 돈다. 온도 1.0에서 스무 번을 뽑으면 '첫 단어(굵은 글자)는 같은데 뒤에서 갈린 답'이
//    거의 늘 함께 나온다. 그러니 "첫 단어를 다르게 뽑으면 뒤 문장 전체가 갈린다"만으로는 화면을 설명하지 못한다.
{
  const rand = seeded(1111);
  for (const s of SCENARIOS) {
    let both = 0;
    for (let i = 0; i < 200; i++) {
      const firsts = sampleMany(s, 1, REPEAT_TIMES, rand).map((r) => r.tokens[0]);
      if (new Set(firsts).size < firsts.length) both++;
    }
    assert.ok(both / 200 >= 0.9, `${s.id}: 온도 1.0에서 같은 첫 단어·다른 뒤 답이 드묾(${both}/200) — 설명 문구를 다시 볼 것`);
  }
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const note = html.match(/<p class="rep-note">([\s\S]*?)<\/p>/)?.[1] ?? '';
  assert.ok(note.includes('어느 단어에서든'), 'rep-note: 룰렛이 단어마다 돌아 어느 단어에서든 갈린다는 설명이 없음');
  assert.ok(note.includes('첫 단어(굵은 글자)가 같아도'), 'rep-note: 첫 단어가 같아도 뒤에서 갈린 답이 보인다는 설명이 없음');
}

console.log('같은 질문을 스무 번 하면: 모든 테스트 통과');
