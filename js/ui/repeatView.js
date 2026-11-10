// repeatView.js — '같은 질문을 스무 번 하면?' 구역.
// 위 시뮬레이터에서 고른 문장과 온도로 문장을 처음부터 끝까지 스무 번 이어 쓰고,
// 같은 답끼리 세어 보여 준다. "같은 질문에 다른 답"과 온도의 효과를 한 번에 보게 하려는 것.
// 결과가 떠 있는 동안 온도나 문장을 바꾸면 그 조건으로 바로 다시 뽑는다.

import { el } from '../utils.js';
import { sampleMany } from '../core/model.js';

export const REPEAT_TIMES = 20;
const MAX_ROWS = 8;

/** 온도 빠른 고르기: [값, 이름] */
const TEMP_PRESETS = [
  [0.2, '안정적'],
  [1, '보통'],
  [2, '창의적'],
];

/** 스무 번 결과를 한 문장으로 정리한다 */
export function summarize(results, times = REPEAT_TIMES) {
  const kinds = results.length;
  const top = results[0]?.count ?? 0;
  if (kinds === 1) return `${times}번 모두 같은 답이 나왔어요.`;
  return `${times}번 중 서로 다른 답이 ${kinds}가지 나왔어요. 가장 많이 나온 답은 ${top}번이에요.`;
}

export function initRepeatView(engine, els, { getTemperature, setTemperature }) {
  const { cond, temps, runBtn, list, summary } = els;
  let shown = false;
  let lastScenarioId = null;

  function updateCondition() {
    const s = engine.scenario;
    if (!s) return;
    cond.replaceChildren(
      el('span', 'rep-cond-prompt', `"${s.prompt.join(' ')}"`),
      el('span', 'rep-cond-temp', `온도 ${getTemperature().toFixed(1)}`),
    );
    for (const chip of temps.querySelectorAll('button')) {
      const on = Number(chip.dataset.temp) === getTemperature();
      chip.classList.toggle('active', on);
      chip.setAttribute('aria-pressed', String(on));
    }
  }

  function row(tokens, count) {
    const r = el('div', 'rep-row');
    const text = el('p', 'rep-text');
    if (tokens.length === 0) {
      text.textContent = '(바로 끝)';
    } else {
      // 첫 단어를 굵게: 첫 갈림길(교안의 '꽂힌다 72%')이 어디로 갔는지 보이게.
      // 룰렛은 단어마다 돌아서 첫 단어가 같아도 뒤에서 갈린 답이 함께 나온다(index.html rep-note).
      text.append(el('strong', '', tokens[0]));
      if (tokens.length > 1) text.append(` ${tokens.slice(1).join(' ')}`);
    }
    r.append(text);
    const track = el('div', 'rep-track');
    const bar = el('div', 'rep-bar');
    track.append(bar);
    r.append(track, el('span', 'rep-count', `${count}번`));
    requestAnimationFrame(() => {
      bar.style.width = `${(count / REPEAT_TIMES) * 100}%`;
    });
    return r;
  }

  function run() {
    if (!engine.scenario) return;
    shown = true;
    updateCondition();
    const results = sampleMany(engine.scenario, getTemperature(), REPEAT_TIMES);
    list.replaceChildren(...results.slice(0, MAX_ROWS).map((r) => row(r.tokens, r.count)));
    const rest = results.slice(MAX_ROWS);
    if (rest.length > 0) {
      const restCount = rest.reduce((a, r) => a + r.count, 0);
      list.append(el('p', 'rep-rest', `그 밖의 답 ${rest.length}가지 · 합쳐서 ${restCount}번`));
    }
    summary.textContent = summarize(results);
    runBtn.textContent = '다시 스무 번 뽑기';
  }

  // 온도 빠른 고르기 단추
  for (const [t, name] of TEMP_PRESETS) {
    const chip = el('button', 'rep-chip');
    chip.type = 'button';
    chip.dataset.temp = String(t);
    chip.append(el('strong', '', t.toFixed(1)), ` ${name}`);
    chip.addEventListener('click', () => {
      shown = true; // 위 슬라이더가 바뀌면 아래 리스너가 다시 뽑는다
      setTemperature(t);
    });
    temps.append(chip);
  }

  runBtn.addEventListener('click', run);

  // 위 조작부의 온도 슬라이더가 움직이면(직접 끌거나, 빠른 고르기 단추로) 결과도 그 온도로
  return {
    onTemperatureChange() {
      if (shown) run();
      else updateCondition();
    },
    onScenarioReset() {
      const id = engine.scenario?.id;
      if (id === lastScenarioId) return; // '처음부터'·다시 재생은 결과를 그대로 둔다
      lastScenarioId = id;
      if (shown) run();
      else updateCondition();
    },
  };
}
