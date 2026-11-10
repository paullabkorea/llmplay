// usage.test.mjs — '사용 통계' 데이터 검증.
// 브라우저 없이 실행: node tests/usage.test.mjs
// js/usage/data.js는 원자료(Anthropic Economic Index, aei_raw_claude_ai_2025-11-13_to_2025-11-20.csv)에서
// 스크립트로 뽑은 값이다. 생성 스크립트가 저장소에 없어서, 나중에 자료를 바꿀 때 합계가 깨지거나
// 교안(just-genai 02-11)이 인용하는 숫자가 조용히 달라지지 않게 여기서 지킨다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLOBAL, COUNTRIES, REQUEST_LABELS, DATA_PERIOD } from '../js/usage/data.js';

const near = (a, b, tol = 0.25) => Math.abs(a - b) <= tol;

// 1) 업무·학업·개인은 합이 100%(반올림 오차 안). 협업 방식은 다섯 가지만 보여 주고
//    원자료의 나머지(분류되지 않은 대화)는 빼서 합이 100% 이하다(세계 97%).
//    대화가 1,000건이 안 되는 나라는 원자료의 표본이 작아 값이 비거나(0) 합이 들쭉날쭉해서 빼고 본다.
for (const [code, c] of [['GLOBAL', GLOBAL], ...Object.entries(COUNTRIES)]) {
  if (c.count < 1000) continue;
  const use = c.use.reduce((a, b) => a + b, 0);
  const collab = c.collab.reduce((a, b) => a + b, 0);
  assert.ok(near(use, 100, 0.5), `${code}: 업무·학업·개인 합이 ${use}`);
  assert.ok(collab <= 100.5 && collab >= 80, `${code}: 협업 방식 다섯 가지 합이 ${collab}`);
  for (const [label, pct] of c.top) {
    assert.ok(Number.isInteger(label) && label >= 0 && label < REQUEST_LABELS.length, `${code}: 요청 라벨 번호 ${label}`);
    assert.ok(pct > 0 && pct < 100, `${code}: 요청 비율 ${pct}`);
  }
  for (let i = 1; i < c.top.length; i++) assert.ok(c.top[i - 1][1] >= c.top[i][1], `${code}: 상위 요청이 큰 순서가 아님`);
}

// 2) 나라별 사용량 비중의 합은 100% 이하, 건수와 비중이 서로 맞음
{
  const shares = Object.values(COUNTRIES).map((c) => c.p);
  assert.ok(shares.reduce((a, b) => a + b, 0) <= 100.01, '나라별 비중 합이 100%를 넘음');
  for (const [code, c] of Object.entries(COUNTRIES)) {
    assert.ok(near((c.count / GLOBAL.count) * 100, c.p, 0.01), `${code}: 건수 ${c.count}와 비중 ${c.p}%가 어긋남`);
  }
}

// 3) 교안 just-genai 02-11이 인용하는 숫자
{
  const ranked = Object.entries(COUNTRIES).sort((a, b) => b[1].p - a[1].p).map(([code]) => code);
  assert.equal(ranked[0], 'US', '1위가 미국이 아님');
  assert.equal(Math.round(COUNTRIES.US.p), 22, '미국 비중이 22%가 아님');
  assert.equal(ranked.indexOf('KR') + 1, 5, '한국이 다섯 번째가 아님');
  assert.equal(COUNTRIES.KR.p.toFixed(1), '3.1', '한국 비중이 3.1%가 아님');
  assert.equal(REQUEST_LABELS[COUNTRIES.KR.top[0][0]], '멀티미디어 콘텐츠 제작', '한국 1위 요청');
  assert.equal(COUNTRIES.KR.top[0][1], 11.6, '한국 1위 요청 비율');
  assert.equal(REQUEST_LABELS[GLOBAL.top[0][0]], '소프트웨어 개발과 디버깅', '세계 1위 요청');
  assert.equal(GLOBAL.top[0][1], 14.8, '세계 1위 요청 비율');
  assert.equal(COUNTRIES.KR.collab[1], 35.1, '한국 작업 반복 비율');
  assert.equal(GLOBAL.collab[1], 27.2, '세계 작업 반복 비율');
  assert.equal(DATA_PERIOD, '2025년 11월 13일 ~ 20일');
}

// 4) 화면의 '숫자를 볼 때 조심할 점': 자료 시점과 더 새 보고서 안내
{
  const html = readFileSync(new URL('../usage.html', import.meta.url), 'utf8');
  assert.ok(html.includes('2025년 11월의 모습'), 'usage.html에 자료 시점 안내가 없음');
  assert.ok(html.includes('https://www.anthropic.com/economic-index'), 'usage.html에 Economic Index 주소가 없음');
  // 가장 최근 보고서: economic-index 허브의 'Read the report'가 economic-index-june-2026-report(2026-06-26),
  // 2026-11-11 확인. 교안 02-11 개정판도 "가장 최근은 6월 보고서". 새 보고서가 나오면 둘을 함께 고친다.
  assert.ok(html.includes('가장 최근은 6월 보고서'), 'usage.html의 최근 보고서 안내가 교안·허브와 다름');
  assert.ok(!html.includes('2026년 3월 보고서는'), 'usage.html에 3월 보고서를 최신처럼 읽히게 하는 안내가 남아 있음');
}

console.log('사용 통계: 모든 테스트 통과');
