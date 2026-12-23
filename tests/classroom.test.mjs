// 수업용 공용 기능(이 페이지 차례 · 크게 보기 · 학생 QR · 이전으로)이 모든 페이지와 맞물려 있는지 확인한다.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { SCENARIOS } from '../js/data/scenarios.js';
import { GenerationEngine } from '../js/core/engine.js';

const root = new URL('../', import.meta.url);
const pages = readdirSync(root).filter((f) => f.endsWith('.html') && readFileSync(new URL(f, root), 'utf8').includes('js/nav.js'));
assert.ok(pages.length >= 11, `페이지 ${pages.length}개만 찾음`);

for (const page of pages) {
  const html = readFileSync(new URL(page, root), 'utf8');
  assert.ok(html.includes('css/classroom.css'), `${page}: classroom.css를 부르지 않음`);
  assert.ok(existsSync(new URL(`assets/qr/${page.replace('.html', '')}.svg`, root)), `${page}: QR 그림이 없음`);

  // main 바로 아래 구역은 모두 차례 이름과 겹치지 않는 id를 가진다
  const sections = [...html.matchAll(/<section\b[^>]*>/g)].map((m) => m[0]);
  const ids = sections.map((s) => s.match(/\bid="([^"]+)"/)?.[1]);
  sections.forEach((s, i) => {
    assert.ok(ids[i], `${page}: id 없는 구역 ${s}`);
    assert.ok(/data-toc="[^"]+"/.test(s), `${page}#${ids[i]}: 차례 이름(data-toc)이 없음`);
  });
  assert.equal(new Set(ids).size, ids.length, `${page}: 구역 id가 겹침`);
  assert.ok(sections.some((s) => !s.includes('data-big="no"')), `${page}: 크게 보기에 띄울 구역이 없음`);

  // 한 단계씩 넘기는 페이지에는 되돌리는 단추도 있다
  if (html.includes('id="btn-step"')) assert.ok(html.includes('id="btn-prev"'), `${page}: '이전으로' 단추가 없음`);
}

// 단어 맞히기: 이전으로 → 다시 한 단계를 가면 같은 자리에 서고, 처음까지 되돌아갈 수 있다
{
  const engine = new GenerationEngine();
  engine.reset(SCENARIOS[0]);
  const state = () => JSON.stringify([engine.generated, engine.round, engine.stageIndex, engine.pickedIndex, engine.done]);
  const trail = [state()];
  let guard = 0;
  while (!engine.done && guard++ < 500) { engine.next(); trail.push(state()); }
  assert.ok(engine.done);
  while (engine.canPrev) { trail.pop(); engine.prev(); assert.equal(state(), trail[trail.length - 1], '이전으로: 직전 상태와 다름'); }
  assert.equal(trail.length, 1, '이전으로: 처음까지 돌아가지 못함');
}

console.log(`수업용 공용 기능: 페이지 ${pages.length}개 통과`);
