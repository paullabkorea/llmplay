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

/** 페이지 문구에 채워 넣을 요약 수치. 키는 HTML의 data-fill 값과 같다. */
export function summarize(models) {
  const byInput = [...models].sort((a, b) => a.input - b.input);
  const cheapest = byInput[0];
  const priciest = byInput[byInput.length - 1];
  const best = models.reduce((a, b) => (a.perf >= b.perf ? a : b));
  const worst = models.reduce((a, b) => (a.perf <= b.perf ? a : b));
  const fastest = models.reduce((a, b) => (a.tps >= b.tps ? a : b));
  const slowest = models.reduce((a, b) => (a.tps <= b.tps ? a : b));

  return {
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
    fastest: fastest.name,
    speedRatio: times(fastest.tps / slowest.tps),
  };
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
