// calc/app.js — '계산의 비밀' 페이지 시작점.
// 트윈 시뮬레이션(외운 계산 vs 처음 보는 계산), 자릿수 실험, 풀이를 한 줄씩 적으면,
// 지금 모델에 물어본 결과, 핵심 개념을 연결한다.

import { $, el, formatPct } from '../utils.js';
import { initTwinSim } from '../ui/twinSim.js';
import { initConcepts } from '../ui/concepts.js';
import { renderAskedTable } from '../ui/nowTable.js';
import { initDigitSim } from './digits.js';
import { getDistribution } from '../core/model.js';
import { CALC_TWIN, HONEST_TOKENS, CORRECT, ASKED_NOW, STEPWISE } from './data.js';

// 질문 문구는 데이터에서 가져와 화면에 채운다 (데이터만 고치면 화면도 바뀜)
$('#q-easy').textContent = CALC_TWIN.easy.question;
$('#q-hard').textContent = CALC_TWIN.hard.question;

/** 생성된 토큰에서 숫자 조각만 이어 붙여 답 숫자를 만든다 ('입니다' 등 제외) */
function joinNumber(generated) {
  return generated.filter((t) => /^[\d,]+$/.test(t)).join('');
}

initTwinSim(
  {
    panels: {
      easy: {
        answer: $('#answer-easy'),
        probList: $('#probs-easy'),
        conf: $('#conf-easy'),
      },
      hard: {
        answer: $('#answer-hard'),
        probList: $('#probs-hard'),
        conf: $('#conf-hard'),
      },
    },
    btnPlay: $('#btn-play'),
    btnStep: $('#btn-step'),
    btnPrev: $('#btn-prev'),
    btnReset: $('#btn-reset'),
    speedSelect: $('#speed-select'),
    stageLabel: $('#stage-label'),
    verdict: $('#twin-verdict'),
    verdictText: $('#twin-verdict-text'),
  },
  {
    scenarios: { easy: CALC_TWIN.easy, hard: CALC_TWIN.hard },
    honestTokens: HONEST_TOKENS,
    stageLabels: {
      bars: '1단계: 두 계산 모두, 다음 숫자 조각 후보의 확률을 계산해요',
      pick: '2단계: 확률 룰렛을 돌려 조각 하나를 뽑아 답에 붙여요',
      done: '끝! 두 답을 진짜 정답과 비교해 보세요',
    },
    buildVerdict({ states }) {
      const easyAnswer = joinNumber(states.easy.generated);
      const hardHonest = states.hard.generated.some((t) => HONEST_TOKENS.has(t));
      const hardAnswer = joinNumber(states.hard.generated);

      const easyPart = easyAnswer === CORRECT.easy
        ? `왼쪽 답 <strong>${easyAnswer}</strong>은 정답이에요. 하지만 계산해서 맞힌 게 아니라, ` +
          `훈련 데이터에서 수없이 본 문제라 "46"의 확률이 ${formatPct(getEasyP())}로 높았을 뿐이에요. 사실상 <strong>암기</strong>인 거예요.`
        : `왼쪽 답 <strong>${easyAnswer}</strong>은 틀렸어요! 정답 후보(46)의 확률이 압도적이어도 ` +
          `룰렛이라 아주 가끔 다른 숫자가 뽑혀요. 쉬운 계산조차 <strong>계산이 아니라 확률 뽑기</strong>라는 증거예요.`;

      const hardPart = hardHonest
        ? `오른쪽은 운 좋게 <strong>"계산기가 필요해요"</strong>가 뽑혔네요! 하지만 처음 확률표에서 이 후보는 ` +
          `${formatPct(getHonestP())}뿐이었어요. '처음부터'를 눌러 다시 돌리면 대부분 그럴듯한 가짜 숫자가 나와요.`
        : `오른쪽 답 <strong>${hardAnswer}</strong>는 자릿수 느낌만 그럴듯할 뿐, ` +
          `진짜 정답 <strong>${CORRECT.hard}</strong>가 아니에요. 그런데도 자신 없다는 말 한마디 없이 답을 끝냈어요. 당당하게 틀린 거예요.`;

      return `${easyPart}<br />${hardPart}`;
    },
  },
);

// 왼쪽 첫 확률표에서 정답이 차지한 몫(답 끝까지 평균 낸 avg.easy와 다르다)
function getEasyP() {
  const first = CALC_TWIN.easy.transitions['='];
  return first.find((c) => c.t === CORRECT.easy).w / first.reduce((n, c) => n + c.w, 0);
}

function getHonestP() {
  return getDistribution(CALC_TWIN.hard, CALC_TWIN.hard.prompt.at(-1))
    .filter((c) => HONEST_TOKENS.has(c.token))
    .reduce((a, c) => a + c.p, 0);
}

initDigitSim({
  grid: $('#digit-grid'),
  verdict: $('#digit-verdict'),
  trace: $('#digit-trace'),
  btnGrow: $('#digit-grow'),
  btnReset: $('#digit-reset'),
});

// ── 풀이를 한 줄씩 적으면 ──
// 버튼을 누를 때마다 한 줄. 줄마다 왜 쉬운지 붙이고, 끝나면 한 번에 뽑을 때와 비교한다.
{
  const list = $('#steps-lines');
  const next = $('#steps-next');
  const count = $('#steps-count');
  const verdict = $('#steps-verdict');
  const total = STEPWISE.lines.length;
  let shown = 0;

  $('#steps-q').textContent = STEPWISE.question;

  function draw() {
    count.textContent = `${shown} / ${total}줄`;
    next.disabled = shown >= total;
    verdict.hidden = shown < total;
  }

  next.addEventListener('click', () => {
    if (shown >= total) return;
    const { eq, why } = STEPWISE.lines[shown];
    const li = el('li', 'steps-line');
    li.append(el('code', 'steps-eq', eq), el('span', 'steps-why', why));
    list.append(li);
    shown += 1;
    draw();
  });

  $('#steps-reset').addEventListener('click', () => {
    shown = 0;
    list.replaceChildren();
    draw();
  });

  // 아래 '지금 AI에게…' 표에서 같은 곱셈에 실제로 쓴 토큰 수(측정값)를 그대로 가져온다
  const measured = ASKED_NOW.rows.find((r) => r.q === '48,372 × 2,917')?.tokens;
  verdict.innerHTML =
    `정답 <strong>${CORRECT.hard}</strong>에 닿았어요. 위에서 한 번에 뽑을 때는 나오지 않던 답이에요. ` +
    '줄 하나하나도 여전히 다음 조각을 뽑아 쓴 글이지만, 작게 쪼갠 쉬운 예측이라 틀릴 일이 줄어요. ' +
    '대신 적은 만큼 토큰과 시간이 들어요. ' +
    (measured ? `아래 표에서 지금 모델이 답 하나를 내려고 만든 토큰 <strong>${measured}</strong>도 화면에 보이지 않는 이런 풀이에 쓴 것으로 보여요. ` : '') +
    '그래도 한 줄이 틀리면 답이 틀리니, 틀리면 곤란한 숫자는 계산 도구로 검산해요.';
  draw();
}

// ── 지금 AI에게 그대로 물어보면 ──
/** 1~5는 '한·두·세·네·다섯'으로 읽고(한 번, 한 자리), 그 밖은 숫자로 */
const count = (n) => ['', '한', '두', '세', '네', '다섯'][n] ?? String(n);
renderAskedTable($('#now-asked'), ASKED_NOW.rows, { q: '문제', a: '받은 답', tokens: '만든 토큰' });
{
  const re = ASKED_NOW.recheck;
  const answerDigits = re.wrongAnswer.replace(/[^0-9]/g, '').length;
  $('#now-asked-source').textContent =
    `${ASKED_NOW.checked}에 ${ASKED_NOW.model}에 계산 도구 없이 "답만 숫자로"라고 물어 잰 값이에요. ` +
    '같은 날 Sonnet 5.5, Opus 5.5, Fable 5.2도 두 곱셈을 모두 맞혔어요. ' +
    '토큰 수는 답으로 내보낸 것과 화면에 보이지 않는 생각을 합친 수이고, 물을 때마다 달라서(많게는 두 배 가까이) ' +
    '다음 날까지 여러 번 잰 범위로 적었어요. ' +
    `${re.when} 12자리 곱셈을 ${count(re.times)} 번 더 물었더니 ${count(re.wrong)} 번은 ` +
    `${answerDigits}자리 답 가운데 ${count(re.wrongDigits)} 자리가 틀렸어요. ` +
    '그래서 틀리면 곤란한 숫자는 검산해요.';
}

initConcepts($('#concept-row'));
