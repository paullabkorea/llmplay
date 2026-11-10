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
  const runnerUp = byPerf[1];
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
    // 2등 모델과의 비교: 1등이 2등보다 몇 점 높고 값은 몇 배인가
    runnerUp: runnerUp.name,
    runnerUpPerf: `${runnerUp.perf}점`,
    bestGap: `${best.perf - runnerUp.perf}점`,
    bestVsRunnerUpPrice: times(best.input / runnerUp.input),
    fastest: fastest.name,
    speedRatio: times(fastest.tps / slowest.tps),
  };

  if (prevTop) {
    // 한 세대 전 가장 비싼 모델보다 싸면서 점수가 높은 지금 모델 가운데 가장 높은 것
    const beater = byPerf.find((m) => m.input < prevTop.input && m.perf > prevTop.perf && m !== priciest);
    Object.assign(summary, {
      prevTop: prevTop.name,
      prevTopPerf: `${prevTop.perf}점`,
      prevTopPrice: formatPrice(prevTop.input),
      prevTopBeater: beater ? beater.name : '',
      prevTopBeaterPerf: beater ? `${beater.perf}점` : '',
      // 최상위 모델의 세대 교체: 값은 몇 % 내리고 점수는 몇 점에서 몇 점이 됐나
      topPriceDrop: `${Math.round((1 - priciest.input / prevTop.input) * 100)}%`,
      topPrice: formatPrice(priciest.input),
    });
  }
  return summary;
}

/* ── 데모 4: 노력(생각 깊이) ── */

/** 백만 개 단위 토큰 수를 한국어로: 21.1 → '2,110만', 335 → '3억 3,500만' */
export function formatTokensM(tokensM) {
  const man = Math.round(tokensM * 100); // 만 개 단위
  const eok = Math.floor(man / 10000);
  const rest = man % 10000;
  if (eok === 0) return `${rest.toLocaleString('ko-KR')}만`;
  return rest === 0 ? `${eok}억` : `${eok}억 ${rest.toLocaleString('ko-KR')}만`;
}

/** 시험 전체에서 만든 출력 토큰의 값(달러). 입력 토큰 값은 빠진 어림이다. */
export function outputCost(model, tokensM) {
  return tokensM * model.output;
}

/** 한 모델의 가장 낮은 노력과 가장 높은 노력을 견준 요약 */
export function effortSummary(effort) {
  const last = effort.perf.length - 1;
  return {
    lowPerf: effort.perf[0],
    maxPerf: effort.perf[last],
    gain: effort.perf[last] - effort.perf[0],
    tokenRatio: effort.tokensM[last] / effort.tokensM[0],
  };
}

/**
 * "큰 모델을 가볍게" 대 "작은 모델을 끝까지": 가장 비싼 모델의 가장 낮은 노력과
 * 점수가 가장 비슷한(2점 이내) 더 싼 모델의 가장 높은 노력을 찾아 출력 토큰 값을 견준다.
 * 없으면 null.
 */
export function effortCrossover(models, effortTable) {
  const big = models.reduce((a, b) => (a.input >= b.input ? a : b));
  const bigLow = { perf: effortTable[big.name].perf[0], cost: outputCost(big, effortTable[big.name].tokensM[0]) };
  let found = null;
  for (const m of models) {
    if (m === big) continue;
    const e = effortTable[m.name];
    const last = e.perf.length - 1;
    const diff = Math.abs(e.perf[last] - bigLow.perf);
    if (diff <= 2 && (!found || diff < found.diff)) {
      found = { diff, small: m, smallPerf: e.perf[last], smallCost: outputCost(m, e.tokensM[last]) };
    }
  }
  if (!found) return null;
  return { big, bigPerf: bigLow.perf, bigCost: bigLow.cost, small: found.small, smallPerf: found.smallPerf, smallCost: found.smallCost };
}

// 숫자 끝자리를 읽었을 때 받침이 있는지 (영·일·삼·육·칠·팔)
const DIGIT_HAS_FINAL = { 0: true, 1: true, 2: false, 3: true, 4: false, 5: false, 6: true, 7: true, 8: true, 9: false };

/** 모델 이름 뒤에 붙일 조사를 고른다. josa('Opus 5.5', '이', '가') → '가' */
export function josa(word, withFinal, withoutFinal) {
  const last = word.trim().slice(-1);
  let hasFinal;
  if (last in DIGIT_HAS_FINAL) {
    hasFinal = DIGIT_HAS_FINAL[last];
  } else {
    const code = last.charCodeAt(0) - 0xac00;
    hasFinal = code >= 0 && code <= 11171 ? code % 28 !== 0 : false;
  }
  return hasFinal ? withFinal : withoutFinal;
}
