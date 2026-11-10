// _tokenRange.mjs — '지금 AI에게 그대로 물어보면?' 표의 '만든 토큰' 글자가
// 실제로 잰 값(data의 measured)을 모두 담는지 본다. calc·tokens 테스트가 함께 쓴다.
// (이름이 .test.mjs로 끝나지 않아 `node --test tests/*.test.mjs`가 따로 돌리지 않는다)
//
// 쓰는 꼴: '3개'(잰 값이 모두 3), '360~490개'(모두 범위 안), '200개 안팎'(모두 ±20% 안).
// 범위가 잰 값보다 지나치게 넓어도(아래로 20%, 위로 25% 넘게) 문제로 본다 — '1~100,000개'처럼
// 무엇이든 담는 범위로 테스트만 통과시키지 않게.

const num = (s) => Number(s.replace(/,/g, ''));

/** 문제가 없으면 null, 있으면 무엇이 문제인지 글로 돌려준다 */
export function tokenRangeProblem(text, measured) {
  if (!Array.isArray(measured) || measured.length === 0) return `'${text}': 잰 값(measured)이 없음`;
  let lo;
  let hi;
  let m;
  if ((m = /^([\d,]+)~([\d,]+)개$/.exec(text))) {
    lo = num(m[1]);
    hi = num(m[2]);
  } else if ((m = /^([\d,]+)개 안팎$/.exec(text))) {
    lo = num(m[1]) * 0.8;
    hi = num(m[1]) * 1.2;
  } else if ((m = /^([\d,]+)개$/.exec(text))) {
    lo = num(m[1]);
    hi = lo;
  } else {
    return `'${text}': 알 수 없는 꼴`;
  }
  const outside = measured.filter((v) => v < lo || v > hi);
  if (outside.length) return `'${text}'에 들지 않는 잰 값: ${outside.join(', ')}`;
  const min = Math.min(...measured);
  const max = Math.max(...measured);
  if (lo < min * 0.8 || hi > max * 1.25) return `'${text}'가 잰 값(${min}~${max})보다 지나치게 넓음`;
  return null;
}
