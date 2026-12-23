// models/logic.js — '모델의 비밀' 페이지의 계산 모음 (DOM을 모른다).
// 비용·추천·요약 수치를 data.js에서 계산한다. 테스트(tests/models.test.mjs)도
// 이 파일을 그대로 불러 쓴다.

/** 작업 1,000회에 드는 비용(달러) */
export function costPer1000(model, task) {
  return ((task.inTok * model.input + task.outTok * model.output) / 1_000_000) * 1000;
}

/** 성능이 충분한 모델 중 가장 저렴한 모델. 충분한 모델이 없으면 점수가 가장 높은 모델. */
export function recommend(models, task) {
  const capable = models.filter((m) => m.perf >= task.need);
  if (capable.length === 0) return models.reduce((a, b) => (a.perf >= b.perf ? a : b));
  return capable.reduce((a, b) => (costPer1000(a, task) <= costPer1000(b, task) ? a : b));
}

/** 소수 첫째 자리까지의 배수 문자열: 1.64 → '1.6배', 100 → '100배' */
export function times(ratio) {
  return `${(Math.round(ratio * 10) / 10).toLocaleString('ko-KR')}배`;
}

/** 100만 토큰당 가격 표시: 0.1 → '$0.10', 2 → '$2' */
export function formatPrice(usd) {
  return usd < 1 ? `$${usd.toFixed(2)}` : `$${usd}`;
}

/** 페이지 문구에 채워 넣을 요약 수치. 키는 HTML의 data-fill 값과 같다.
    prevTop은 한 세대 전의 가장 비싼 모델(data.js의 PREVIOUS_TOP). */
export function summarize(models, prevTop) {
  const byInput = [...models].sort((a, b) => a.input - b.input);
  const cheapest = byInput[0];
  const priciest = byInput[byInput.length - 1];
  const byPerf = [...models].sort((a, b) => b.perf - a.perf);
  const best = byPerf[0];
  const worst = byPerf[byPerf.length - 1];
  const fastest = models.reduce((a, b) => (a.tps >= b.tps ? a : b));
  const slowest = models.reduce((a, b) => (a.tps <= b.tps ? a : b));

  const summary = {
    priceRatio: times(priciest.input / cheapest.input),
    outMult: times(models[0].output / models[0].input),
    perfLow: `${worst.perf}점`,
    perfHigh: `${best.perf}점`,
    perfRatio: times(best.perf / worst.perf),
    cheapest: cheapest.name,
    best: best.name,
    bestPerf: `${best.perf}점`,
    bestPriceRatio: times(best.input / cheapest.input),
    priciest: priciest.name,
    priciestPerf: `${priciest.perf}점`,
    priciestVsBest: times(priciest.input / best.input),
    // 가장 비싼 모델은 가장 싼 모델보다 점수가 몇 배이고, 1등보다는 몇 점 낮은가
    priciestPerfRatio: times(priciest.perf / cheapest.perf),
    priciestGap: `${best.perf - priciest.perf}점`,
    fastest: fastest.name,
    speedRatio: times(fastest.tps / slowest.tps),
  };

  if (prevTop) {
    Object.assign(summary, {
      prevTop: prevTop.name,
      // 최상위 모델의 세대 교체: 값은 몇 % 내렸나
      topPriceDrop: `${Math.round((1 - priciest.input / prevTop.input) * 100)}%`,
    });
  }
  return summary;
}

/* ── 데모 4: 노력(생각 깊이) ── */

/** 천 개 단위 토큰 수를 짧은 한국어로: 24.6 → '2.5만', 221 → '22.1만' */
export function formatTokensK(tokensK) {
  return `${(Math.round(tokensK) / 10).toLocaleString('ko-KR')}만`;
}

/** 과제 하나의 값: 1.44 → '1.44달러', 11 → '11달러' */
export function formatTaskCost(usd) {
  return `${usd.toLocaleString('en-US', { maximumFractionDigits: 2 })}달러`;
}

/** 한 모델의 가장 낮은 노력과 가장 높은 노력을 견준 요약 */
export function effortSummary(effort) {
  const last = effort.perf.length - 1;
  return {
    lowPerf: effort.perf[0],
    maxPerf: effort.perf[last],
    gain: effort.perf[last] - effort.perf[0],
    tokenRatio: effort.tokensK[last] / effort.tokensK[0],
    costRatio: effort.cost[last] / effort.cost[0],
  };
}

/**
 * "똑똑한 모델을 가볍게" 대 "더 싼 모델을 끝까지": 점수 1등 모델의 가장 낮은 노력과
 * 점수가 가장 비슷한(2점 이내) 더 싼 모델의 가장 높은 노력을 찾아 과제당 값을 견준다.
 * 없으면 null.
 */
export function effortCrossover(models, effortTable) {
  const big = models.reduce((a, b) => (a.perf >= b.perf ? a : b));
  const bigEffort = effortTable[big.name];
  let found = null;
  for (const m of models) {
    if (m.input >= big.input) continue;
    const e = effortTable[m.name];
    const last = e.perf.length - 1;
    const diff = Math.abs(e.perf[last] - bigEffort.perf[0]);
    if (diff <= 2 && (!found || diff < found.diff)) {
      found = { diff, small: m, smallPerf: e.perf[last], smallCost: e.cost[last] };
    }
  }
  if (!found) return null;
  return { big, bigPerf: bigEffort.perf[0], bigCost: bigEffort.cost[0], small: found.small, smallPerf: found.smallPerf, smallCost: found.smallCost };
}

// 조사 고르기는 여러 페이지가 함께 쓰므로 utils.js에 있다. 기존 코드와 테스트를 위해 다시 내보낸다.
export { josa } from '../utils.js';
