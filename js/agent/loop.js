// agent/loop.js — 'Agent 안에서는 무슨 일이 벌어질까요?' 구역.
// 데모 1의 '모아줘'를 안에서 본다. 버튼을 누를 때마다 한 바퀴:
//   ① 모델이 글을 쓴다(도구 호출문) → ② Agent 프로그램이 실제로 실행한다 → ③ 결과를 묶음에 붙여 다시 보낸다.
// 호출문이 없는 글이 나오면 끝난다. 오른쪽 묶음은 바퀴마다 처음부터 전부 다시 보내는 양을 보여 준다.
// 재료(바퀴, 토큰 어림값)는 data.js의 AGENT_LOOP, 토큰 계산은 loopTokens.

import { $, el, formatNumber } from '../utils.js';
import { fileBadge } from '../ui/icons.js';
import { AGENT_LOOP, DISTRACTOR_FILE, loopTokens } from './data.js';

const VIA = {
  builtin: { text: '기본 도구', title: 'Agent 프로그램에 처음부터 들어 있는 도구' },
  mcp: { text: 'MCP 도구', title: 'MCP로 연결한 다른 프로그램의 도구' },
};

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
const tokensText = (n) => `${formatNumber(n)}토큰`;

/** 결과에 나온 파일 이름 칩. 관계없는 파일은 점선으로 */
function fileChips(names) {
  const row = el('div', 'ag-loop-files');
  names.forEach((n) => {
    const chip = el('span', `ag-loop-file${n === DISTRACTOR_FILE ? ' ag-loop-file-off' : ''}`);
    chip.append(fileBadge(n), el('span', '', n));
    row.append(chip);
  });
  return row;
}

/** 한 칸: 번호, 제목, 내용 */
function cell(no, title, ...children) {
  const box = el('div', 'ag-loop-cell');
  const head = el('p', 'ag-loop-cell-head');
  head.append(el('span', 'ag-loop-no', no), el('span', '', title));
  box.append(head, ...children);
  return box;
}

/** 한 바퀴를 그린다 */
function turnItem(turn, i, sent) {
  const li = el('li', 'ag-turn');
  const head = el('p', 'ag-turn-head');
  head.append(el('strong', '', `${i + 1}바퀴`), el('span', '', `묶음 ${tokensText(sent)}을 읽고 다음 토큰을 골라 썼어요`));
  li.append(head);

  const row = el('div', 'ag-turn-row');
  const thought = el('p', 'ag-loop-thought', `속으로: ${turn.thought}`);

  if (turn.calls.length) {
    const writes = turn.calls.map((c) => el('code', 'ag-loop-call', c.call));
    row.append(cell('①', '모델이 쓴 글', thought, ...writes));

    const runs = turn.calls.map((c) => {
      const p = el('p', 'ag-loop-run');
      const tag = el('span', `ag-via ag-via-${c.via}`, VIA[c.via].text);
      tag.title = VIA[c.via].title;
      p.append(tag, el('span', '', c.run));
      return p;
    });
    row.append(cell('②', 'Agent 프로그램이 실행', ...runs));

    const results = turn.calls.flatMap((c) => {
      const parts = [el('p', 'ag-loop-result', c.result)];
      if (c.found.length) parts.push(fileChips(c.found));
      if (c.moved) parts.push(fileChips(c.moved));
      parts.push(el('p', 'ag-loop-plus', `묶음에 +${tokensText(c.callTokens + c.resultTokens)}`));
      return parts;
    });
    row.append(cell('③', '결과를 묶음에 붙여 다시 보냄', ...results));
  } else {
    row.classList.add('ag-turn-row-end');
    row.append(cell('①', '모델이 쓴 글', thought, el('p', 'ag-loop-answer', turn.answer)));
    row.append(cell('②', 'Agent 프로그램', el('p', 'ag-loop-run', '도구 호출문이 없어요. 여기서 멈추고 이 글을 나에게 보여 줘요.')));
  }
  li.append(row);
  return li;
}

/** 오른쪽 묶음: 지금 모델에게 보내는 것 전부 */
function bundleItems(upto) {
  const items = AGENT_LOOP.base.map((b) => ({ label: b.label, tokens: b.tokens, kind: 'base' }));
  AGENT_LOOP.turns.slice(0, upto).forEach((t, i) => {
    t.calls.forEach((c) => {
      items.push({ label: `${i + 1}바퀴 호출: ${c.call.split('(')[0]}`, tokens: c.callTokens, kind: 'call', turn: i });
      items.push({ label: `${i + 1}바퀴 결과: ${c.result}`, tokens: c.resultTokens, kind: 'result', turn: i });
    });
  });
  return items;
}

export function initAgentLoop() {
  const turnsBox = $('#loop-turns');
  const bundleBox = $('#loop-bundle');
  const sentTitle = $('#loop-sent-title');
  const sentLabel = $('#loop-sent');
  const sumLabel = $('#loop-sum');
  const verdict = $('#loop-verdict');
  const progress = $('#loop-progress');
  const btnNext = $('#loop-next');
  const btnReset = $('#loop-reset');
  if (!turnsBox) return;

  const total = AGENT_LOOP.turns.length;
  const { sent, totalSent, written } = loopTokens();
  let done = 0; // 지금까지 돈 바퀴 수

  function render(animateLast) {
    turnsBox.replaceChildren();
    if (done === 0) {
      turnsBox.append(el('li', 'ag-ghost', '아직 한 바퀴도 돌지 않았어요. 위 단추를 눌러 보세요'));
    }
    AGENT_LOOP.turns.slice(0, done).forEach((t, i) => {
      const li = turnItem(t, i, sent[i]);
      if (animateLast && i === done - 1) li.classList.add('ag-turn-new');
      turnsBox.append(li);
    });

    // 묶음: 다음 바퀴에 보낼 것(끝났으면 마지막 바퀴에 보낸 것)
    const finished = done >= total;
    const shownTurns = Math.min(done, total - 1);
    bundleBox.replaceChildren();
    bundleItems(shownTurns).forEach((it) => {
      const fresh = animateLast && !finished && it.turn === done - 1;
      const row = el('div', `ag-bundle-item ag-bundle-${it.kind}${fresh ? ' ag-bundle-new' : ''}`);
      row.append(el('span', 'ag-bundle-label', it.label), el('span', 'ag-bundle-tokens', formatNumber(it.tokens)));
      bundleBox.append(row);
    });
    sentTitle.textContent = finished ? '마지막 바퀴에 보낸 묶음' : `${done + 1}바퀴에 보낼 묶음`;
    sentLabel.textContent = tokensText(sent[shownTurns]);
    const sumSoFar = sent.slice(0, done).reduce((a, b) => a + b, 0);
    sumLabel.textContent = done === 0 ? '아직 보내지 않았어요' : `${done}번 보낸 합계 ${tokensText(sumSoFar)}`;

    progress.textContent = `${done} / ${total}바퀴`;
    btnNext.disabled = done >= total;
    btnNext.textContent = done >= total ? '끝났어요' : done === 0 ? '한 바퀴 돌리기' : '한 바퀴 더';
    btnReset.disabled = done === 0;

    if (finished) {
      verdict.hidden = false;
      verdict.innerHTML =
        `${total}바퀴 동안 모델이 호출문과 답으로 쓴 글은 <strong>${tokensText(written)}</strong>쯤인데, ` +
        `모델이 읽은 묶음은 모두 합쳐 <strong>${tokensText(totalSent)}</strong>이에요. ` +
        '바퀴를 돌 때마다 <strong>묶음 전체를 처음부터 다시 보내기</strong> 때문이에요. ' +
        '그래서 오래 걸리는 일을 맡길수록 토큰을 많이 쓰고, 앱에서는 사용량 한도가 빨리 차요.';
    } else {
      verdict.hidden = true;
    }
  }

  btnNext.addEventListener('click', () => {
    if (done >= total) return;
    done++;
    render(true);
    const last = turnsBox.lastElementChild;
    if (last) last.scrollIntoView({ block: 'nearest', behavior: REDUCED.matches ? 'auto' : 'smooth' });
  });
  btnReset.addEventListener('click', () => {
    done = 0;
    render(false);
  });

  render(false);
}
