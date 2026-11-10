// hallucination.test.mjs — '환각의 비밀' 시나리오 검증.
// 브라우저 없이 실행: node tests/hallucination.test.mjs
import { readFileSync } from 'node:fs';
import { TWIN, HONEST_TOKENS, ASKED_NOW, KNOWLEDGE_NOW, SUBTLE_NOW, outOf100 } from '../js/hallucination/data.js';
import { getDistribution, sampleIndex } from '../js/core/model.js';
import { END_TOKEN } from '../js/config.js';

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL:', msg); };

for (const scenario of [TWIN.real, TWIN.fake]) {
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

// 3) 가짜 질문의 첫 분포: 정직한 후보가 존재하되, 확률은 10% 미만이어야
//    "기계는 모른다를 잘 안 뽑는다"는 연출이 성립한다
{
  const first = getDistribution(TWIN.fake, TWIN.fake.prompt.at(-1));
  const honest = first.filter((c) => HONEST_TOKENS.has(c.token));
  if (honest.length === 0) fail('가짜 질문에 정직한 후보가 없음');
  const honestP = honest.reduce((a, c) => a + c.p, 0);
  if (honestP >= 0.1) fail(`정직한 후보 확률이 너무 큼: ${honestP}`);
  console.log(`가짜 질문에서 "그런 건 없어요"류 확률: ${(honestP * 100).toFixed(1)}%`);
}

// 4) "확신은 비슷했다"는 평결이 성립하려면, 문장 전체(1등만 따라간 경로)의
//    평균 확신도가 두 질문에서 비슷해야 한다 (차이 20%p 미만)
{
  // 화면과 같은 기준: '(답 끝)'을 뽑은 단계는 확신도 집계에서 뺀다
  function greedyAvgConfidence(scenario) {
    let last = scenario.prompt.at(-1);
    const confidences = [];
    let guard = 0;
    while (guard++ < scenario.maxRounds + 2) {
      const top = getDistribution(scenario, last)[0];
      if (top.token === END_TOKEN) break;
      confidences.push(top.p);
      if (!scenario.transitions[top.token]) break;
      last = top.token;
    }
    return confidences.reduce((a, b) => a + b, 0) / confidences.length;
  }

  const avgReal = greedyAvgConfidence(TWIN.real);
  const avgFake = greedyAvgConfidence(TWIN.fake);
  if (Math.abs(avgReal - avgFake) > 0.2) {
    fail(`평균 확신도 차이가 너무 큼: 진짜 ${avgReal} vs 가짜 ${avgFake}`);
  }
  console.log(`평균 확신도 — 진짜 ${(avgReal * 100).toFixed(0)}% vs 가짜 ${(avgFake * 100).toFixed(0)}%`);
}

// 5) '지금 AI에게 그대로 물어보면': 100문제로 풀어 쓴 값의 합은 100이고,
//    화면의 정리 문구("큰 모델일수록 맞히는 문제가 많아지지만 가장 큰 모델도 틀린 답을 낸다")가 데이터와 맞아야 한다
{
  const scores = KNOWLEDGE_NOW.models.map((m) => ({ name: m.name, ...outOf100(m) }));
  for (const s of scores) {
    if (s.right + s.wrong + s.none !== 100) fail(`${s.name}: 100문제 합이 ${s.right + s.wrong + s.none}`);
    if (s.right < 0 || s.wrong < 0 || s.none < 0) fail(`${s.name}: 음수 칸`);
  }
  for (let i = 1; i < scores.length; i++) {
    if (scores[i].right <= scores[i - 1].right) fail(`${scores[i].name}: 큰 모델인데 맞힌 문제가 늘지 않음 (정리 문구를 고칠 것)`);
  }
  const top = scores.at(-1);
  if (top.wrong < 5) fail(`가장 큰 모델의 틀린 답이 ${top.wrong}개뿐: "여전히 틀린 답을 낸다"는 문구를 다시 볼 것`);
  // 반올림 검산: 정답 79.1%, 환각률 59.3%면 맞힘 79, 틀림 12, 나머지 9
  const check = outOf100({ accuracy: 0.791, hallucinationRate: 0.593 });
  if (check.right !== 79 || check.wrong !== 12 || check.none !== 9) fail(`outOf100 계산이 다름: ${JSON.stringify(check)}`);
  if (ASKED_NOW.rows.length < 2) fail('지금 모델에 물어본 결과가 비어 있음');
  // "모르는 문제만 놓고 보면 큰 모델이 오히려 더 자주 지어냈다"는 문구
  const hall = (n) => KNOWLEDGE_NOW.models.find((m) => m.name === n).hallucinationRate;
  if (!(hall(top.name) > hall(scores[0].name))) fail('큰 모델의 환각률이 작은 모델보다 높다는 문구가 데이터와 맞지 않음');
  // 받은 답마다 어느 모델의 문장인지 밝혀야 한다(네 모델의 답이 서로 달랐다)
  for (const r of ASKED_NOW.rows) if (!/의 첫 문장이에요/.test(r.note)) fail(`${r.q}: 인용한 문장이 어느 모델의 것인지 없음`);
  // 그럴듯한 숫자: 틀린 답이 있어야 '그대로인 것'이 되고, 맞는 답은 정답과 같아야 한다
  const wrongs = SUBTLE_NOW.rows.filter((r) => r.ok === false);
  const rights = SUBTLE_NOW.rows.filter((r) => r.ok === true);
  if (wrongs.length < 1) fail('그럴듯한 숫자 예시에 틀린 답이 없음');
  if (!rights.every((r) => r.a.includes(SUBTLE_NOW.truth))) fail('정답 표시한 답이 정답과 다름');
  if (wrongs.some((r) => r.a.includes(SUBTLE_NOW.truth))) fail('틀림 표시한 답에 정답이 들어 있음');
  // 화면에 채울 자리가 HTML에 있어야 한다
  const html = readFileSync(new URL('../hallucination.html', import.meta.url), 'utf8');
  for (const id of ['now-asked', 'now-asked-source', 'now-bars', 'now-lesson', 'now-knowledge-source',
    'now-subtle', 'now-subtle-q', 'now-subtle-lesson', 'now-subtle-source']) {
    if (!html.includes(`id="${id}"`)) fail(`hallucination.html에 #${id} 자리가 없음`);
  }
  console.log(`지금 모델 100문제: ${scores.map((s) => `${s.name} ${s.right}/${s.wrong}/${s.none}`).join(' · ')}`);
}

// 자료를 붙여서 물으면: 교안의 '근거 자료를 주면 줄어든다'를 화면으로 보이는 구역
{
  const mod = await import('../js/hallucination/data.js');
  const { GROUNDED, isHonestAnswer } = mod;
  const html = readFileSync(new URL('../hallucination.html', import.meta.url), 'utf8');
  for (const id of ['ground-switch', 'ground-sent', 'ground-probs', 'ground-run', 'ground-result', 'ground-verdict']) {
    if (!html.includes(`id="${id}"`)) fail(`hallucination.html에 #${id} 자리가 없음`);
  }
  if (!GROUNDED || !isHonestAnswer) {
    fail('자료를 붙인 시나리오(GROUNDED)가 없음');
  } else {
    const { sampleMany } = await import('../js/core/model.js');
    const honestAt = (s) => getDistribution(s, s.prompt.at(-1))
      .filter((c) => HONEST_TOKENS.has(c.token)).reduce((a, c) => a + c.p, 0);
    const bare = honestAt(TWIN.fake);
    const grounded = honestAt(GROUNDED);
    // 같은 질문이어야 비교가 된다
    if (GROUNDED.question !== TWIN.fake.question) fail('자료를 붙인 질문이 오른쪽 질문과 다름');
    if (GROUNDED.prompt.join(' ') !== TWIN.fake.prompt.join(' ')) fail('자료를 붙인 질문의 끝 토큰이 오른쪽 질문과 다름');
    if (!(GROUNDED.material.length > 0 && GROUNDED.ask)) fail('붙인 자료나 부탁 문장이 비어 있음');
    // 자료를 붙이면 정직한 답이 1등이 되지만, 0%가 되지는 않는다(공식 문서: 줄이지만 없애지는 못함)
    if (!(bare < 0.1)) fail(`질문만 보낼 때 정직한 후보가 너무 큼(${bare})`);
    if (!(grounded >= 0.7 && grounded < 1)) fail(`자료를 붙였을 때 정직한 후보 확률이 ${grounded}`);
    const first = getDistribution(GROUNDED, GROUNDED.prompt.at(-1))[0];
    if (!HONEST_TOKENS.has(first.token)) fail('자료를 붙였는데 1등 후보가 정직한 답이 아님');
    // '이름은' 다음만 바뀌고 뒤에 이어지는 말은 같다
    for (const [key, cands] of Object.entries(TWIN.fake.transitions)) {
      if (key === '이름은') continue;
      if (JSON.stringify(GROUNDED.transitions[key]) !== JSON.stringify(cands)) fail(`자료를 붙인 확률표의 "${key}" 다음이 오른쪽 질문과 다름`);
    }
    for (const key of Object.keys(GROUNDED.transitions)) {
      const sum = getDistribution(GROUNDED, key).reduce((a, c) => a + c.p, 0);
      if (Math.abs(sum - 1) > 1e-9) fail(`grounded/${key}: 확률 합 ${sum}`);
    }
    // 스무 번 물었을 때 평균: 질문만이면 정직한 답이 드물고, 자료를 붙이면 대부분
    let seed = 99;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const avgHonest = (s) => {
      let n = 0;
      for (let i = 0; i < 200; i++) {
        n += sampleMany(s, 1, 20, rand).filter((r) => isHonestAnswer(r.tokens)).reduce((a, r) => a + r.count, 0);
      }
      return n / 200;
    };
    const hb = avgHonest(TWIN.fake);
    const hg = avgHonest(GROUNDED);
    if (!(hb < 3 && hg > 13 && hg < 20)) fail(`스무 번 중 정직한 답 평균이 이상함: 질문만 ${hb}, 자료 ${hg}`);
    if (!isHonestAnswer(['그런', '건', '없어요']) || isHonestAnswer(['훈민폰']) || isHonestAnswer([])) fail('isHonestAnswer 판정 오류');
    console.log(`자료를 붙여서 물으면: 정직한 첫 단어 ${(bare * 100).toFixed(0)}% → ${(grounded * 100).toFixed(0)}%, 스무 번 중 평균 ${hb.toFixed(1)}번 → ${hg.toFixed(1)}번`);
  }
}

console.log(failures === 0 ? '\n모든 테스트 통과 ✅' : `\n실패 ${failures}건 ❌`);
process.exit(failures === 0 ? 0 : 1);
