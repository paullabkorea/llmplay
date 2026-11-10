// nowTable.js — '지금 AI에게 그대로 물어보면?' 구역의 표 (여러 페이지 공용).
// 시뮬레이션은 원리를 보여 주는 모형이고, 이 표는 지금 모델에 실제로 물어본 결과다.
// 무엇을 물었고 무엇을 받았는지는 각 페이지의 data.js(ASKED_NOW)에 있다.

import { el } from '../utils.js';

/**
 * @param tbody  채울 <tbody>
 * @param rows   [{ q, a, note?, ok?, tokens? }]
 *               q 물어본 것, a 받은 답, note 답 아래 작은 설명,
 *               ok 참이면 답 옆에 '정답', 거짓(false)이면 '틀림' 표시(없으면 표시 안 함),
 *               tokens 답을 내려고 만든 토큰(글자)
 * @param labels { q, a, tokens? } 좁은 화면에서 칸 앞에 붙는 이름. tokens가 있으면 토큰 칸도 그린다.
 */
export function renderAskedTable(tbody, rows, labels) {
  tbody.replaceChildren();
  rows.forEach((row) => {
    const tr = el('tr');

    const q = el('td', 'now-q', row.q);
    q.dataset.label = labels.q;
    tr.appendChild(q);

    const a = el('td', 'now-a', row.a);
    a.dataset.label = labels.a;
    if (row.ok === true) a.appendChild(el('span', 'now-ok', '정답'));
    else if (row.ok === false) a.appendChild(el('span', 'now-ok now-bad', '틀림'));
    if (row.note) a.appendChild(el('small', '', row.note));
    tr.appendChild(a);

    if (labels.tokens) {
      const t = el('td', 'now-num', row.tokens);
      t.dataset.label = labels.tokens;
      tr.appendChild(t);
    }
    tbody.appendChild(tr);
  });
}
