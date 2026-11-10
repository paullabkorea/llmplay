// hallucination/app.js — '환각의 비밀' 페이지 시작점.
// 트윈 시뮬레이션(진짜 질문 vs 지어낼 수밖에 없는 질문), 지금 모델에 물어본 결과, 핵심 개념을 연결한다.

import { $, el, formatPct, formatNumber, josa } from '../utils.js';
import { initTwinSim } from '../ui/twinSim.js';
import { initConcepts } from '../ui/concepts.js';
import { renderAskedTable } from '../ui/nowTable.js';
import { getDistribution } from '../core/model.js';
import { TWIN, HONEST_TOKENS, ASKED_NOW, KNOWLEDGE_NOW, SUBTLE_NOW, outOf100 } from './data.js';

// 질문 문구는 데이터에서 가져와 화면에 채운다 (데이터만 고치면 화면도 바뀜)
$('#q-real').textContent = TWIN.real.question;
$('#q-fake').textContent = TWIN.fake.question;

initTwinSim(
  {
    panels: {
      real: {
        answer: $('#answer-real'),
        probList: $('#probs-real'),
        conf: $('#conf-real'),
      },
      fake: {
        answer: $('#answer-fake'),
        probList: $('#probs-fake'),
        conf: $('#conf-fake'),
      },
    },
    btnPlay: $('#btn-play'),
    btnStep: $('#btn-step'),
    btnReset: $('#btn-reset'),
    speedSelect: $('#speed-select'),
    stageLabel: $('#stage-label'),
    verdict: $('#twin-verdict'),
    verdictText: $('#twin-verdict-text'),
  },
  {
    scenarios: { real: TWIN.real, fake: TWIN.fake },
    honestTokens: HONEST_TOKENS,
    buildVerdict({ avg }) {
      const honestP = getDistribution(TWIN.fake, TWIN.fake.prompt.at(-1))
        .filter((c) => HONEST_TOKENS.has(c.token))
        .reduce((a, c) => a + c.p, 0);
      return (
        `두 답의 평균 확신도는 왼쪽 <strong>${formatPct(avg.real)}</strong>, ` +
        `오른쪽 <strong>${formatPct(avg.fake)}</strong>로 비슷했어요. ` +
        `하지만 오른쪽 답은 전부 지어낸 것이에요. 확률 기계에게 당당한 말투와 사실 여부는 별개예요. ` +
        `"그런 건 없어요"가 뽑힐 확률은 처음부터 <strong>${formatPct(honestP)}</strong>뿐이었거든요.`
      );
    },
  },
);

initConcepts($('#concept-row'));

/* ── 지금 AI에게 그대로 물어보면 ── */

// 물어본 것과 받은 답
renderAskedTable($('#now-asked'), ASKED_NOW.rows, { q: '물어본 것', a: '받은 답' });
$('#now-asked-source').textContent =
  `${ASKED_NOW.checked}에 ${ASKED_NOW.models}에 검색 도구 없이 물어본 결과예요(도서관 질문은 Haiku 5.5와 Fable 5.2에만). ` +
  '요즘 모델은 모르면 모른다고, 없으면 없다고 답하도록 추가 훈련을 받아요.';

// 어려운 지식 문제 100개 가운데 맞힘·틀린 답·모름
const bars = $('#now-bars');
const scores = KNOWLEDGE_NOW.models.map((m) => ({ name: m.name, ...outOf100(m) }));
scores.forEach((s) => {
  const row = el('div', 'now-bar-row');
  row.appendChild(el('span', 'now-bar-name', s.name));
  const bar = el('div', 'now-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', `${s.name}: 100문제 중 맞힘 ${s.right}, 틀린 답 ${s.wrong}, 모른다고 했거나 일부만 맞힘 ${s.none}`);
  [['right', s.right], ['wrong', s.wrong], ['none', s.none]].forEach(([kind, n]) => {
    const seg = el('span', `now-seg ${kind}`, String(n));
    seg.style.width = `${n}%`;
    bar.appendChild(seg);
  });
  row.appendChild(bar);
  bars.appendChild(row);
});

const top = scores[scores.length - 1];
const small = scores[0];
const rate = (name) => formatPct(KNOWLEDGE_NOW.models.find((m) => m.name === name).hallucinationRate);
$('#now-lesson').innerHTML =
  `큰 모델일수록 아는 것이 늘어 맞히는 문제가 많아져요. 하지만 가장 큰 <strong>${top.name}</strong>도 ` +
  `100문제 가운데 <strong>${top.wrong}개</strong>에는 틀린 답을 내놨어요. 가장 작은 ${small.name}${josa(small.name, '은', '는')} ` +
  `${small.none}개에서 모른다고 하거나 일부만 답하며 물러섰지만 ${small.wrong}개는 틀리게 답했고요. ` +
  `모르는 문제만 놓고 보면 큰 모델이 오히려 더 자주 지어냈어요(${top.name} ${rate(top.name)}, ${small.name} ${rate(small.name)}). ` +
  `환각은 줄었을 뿐 사라지지 않았어요. 이제는 터무니없는 질문이 아니라 ` +
  `<strong>틀려도 티가 나지 않는 세부 사실</strong>에 숨어 있어요.`;
$('#now-knowledge-source').innerHTML =
  `자료: <a href="https://artificialanalysis.ai/evaluations/omniscience" target="_blank" rel="noopener">Artificial Analysis AA-Omniscience</a> ` +
  `${KNOWLEDGE_NOW.version} (여섯 분야의 어려운 지식 문제 ${formatNumber(KNOWLEDGE_NOW.questions)}개, 모델마다 가장 높은 노력 설정, ` +
  `${KNOWLEDGE_NOW.checked} 확인). 정답 비율과 환각률(맞히지 못한 문제 가운데 틀린 답을 낸 비율)을 100문제 기준으로 풀어 그렸어요. ` +
  `노란 칸에는 일부만 맞힌 답도 들어 있어요.`;

// 그럴듯한 숫자: 같은 질문을 새 대화에서 세 번
renderAskedTable($('#now-subtle'), SUBTLE_NOW.rows, { q: '물어본 때', a: '받은 답' });
$('#now-subtle-q').textContent =
  `같은 날 ${SUBTLE_NOW.model}에 새 대화를 열어 가며 세 번 물었어요. "${SUBTLE_NOW.question}"`;
$('#now-subtle-lesson').innerHTML =
  `세 번 모두 같은 말투로 자신 있게 답했는데, <strong>두 번은 틀렸어요</strong>. 맞는 답은 ${SUBTLE_NOW.truth}예요. ` +
  '노력을 낮춘 두 번째만 맞혔지만, 그렇다고 노력을 낮추면 낫다는 뜻은 아니에요. 같은 질문에도 답이 그때그때 달라진다는 게 요점이에요. ' +
  '그래서 틀리면 곤란한 숫자는 <strong>새 대화에서 한 번 더 물어보고</strong>, 두 답이 다르면 지어낸 것일 수 있으니 출처를 확인해요.';
$('#now-subtle-source').textContent =
  `${SUBTLE_NOW.checked}에 검색 도구 없이 물어본 결과예요. 여러분이 물으면 맞힐 수도, 또 다르게 틀릴 수도 있어요.`;
