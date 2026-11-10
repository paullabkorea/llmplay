// tokens/app.js — '토큰의 비밀' 페이지 시작점.
// ① 토크나이저 놀이터  ② strawberry 실험  ③ 한국어 vs 영어 토큰 비용 비교

import { $, el, tokenHue, formatNumber } from '../utils.js';
import { tokenize } from './tokenizer.js';
import { initConcepts } from '../ui/concepts.js';
import { renderAskedTable } from '../ui/nowTable.js';
import { MEASURED_KO_EN, ratio } from './measured.js';

/**
 * 지금 모델에 그대로 물어본 결과.
 * 2026-11-10, Claude Haiku 5.5에 Claude Code CLI(claude -p --output-format json)로
 * 도구 없이, 기본 노력으로 "…몇 개야? 숫자만 답해 줘."라고 한 번씩 물어 받은 답과 usage.output_tokens.
 * output_tokens에는 화면에 보이지 않는 생각 토큰이 함께 들어 있다.
 *   strawberry: 3개(두 번 모두) · 긴 단어: 361·401개. 원자료: 위니버시티 작업 공간
 *   .local-validation/fable-261110/llmplay/model-answers/out3-json/*.json
 * 같은 날 Fable 5.2도 둘 다 맞혔다. strawberry는 Sonnet 5.5·Opus 5.5도 3이라고 답했다.
 */
const ASKED_NOW = {
  checked: '2026년 11월 10일',
  model: 'Claude Haiku 5.5',
  rows: [
    { q: 'strawberry에 r이 몇 개야?', a: '3', ok: true, tokens: '3개', note: '생각 없이 바로 답했어요' },
    {
      q: 'pneumonoultramicroscopicsilicovolcanoconiosis에 o가 몇 개야?',
      a: '9',
      ok: true,
      tokens: '360~400개',
      note: '45글자짜리 긴 단어예요. 이 단어의 o를 세는 문제는 흔하지 않아서, 보이지 않는 생각을 거쳐 답했어요',
    },
  ],
};

/** 입력창에 바로 넣어 볼 수 있는 예시 문장들 */
const PRESETS = [
  '안녕하세요, 저는 위니브에 다녀요',
  'strawberry',
  '나는 학교에 간다',
  'I go to school',
];

/** 한국어 vs 영어 비교에 쓰는 같은 뜻 문장 쌍 */
const PAIRS = [
  { ko: '나는 학교에 간다', en: 'I go to school' },
  { ko: '안녕하세요', en: 'hello' },
];

/** 토큰 조각 칩(글자 + 어휘표 번호) 하나를 만든다 */
function pieceChip(piece, index) {
  const chip = el('span', 'tok-piece');
  chip.style.setProperty('--tok-color', `hsl(${tokenHue(piece.text)} 70% 45%)`);
  chip.style.animationDelay = `${index * 0.06}s`;
  chip.appendChild(el('span', 'tok-text', piece.text));
  chip.appendChild(el('span', 'tok-id', `#${formatNumber(piece.id)}`));
  return chip;
}

// ── ① 토크나이저 놀이터 ──────────────────────────────
function initPlayground() {
  const input = $('#tok-input');
  const output = $('#tok-output');
  const counter = $('#tok-counter');

  function run() {
    const text = input.value.trim();
    const tokens = tokenize(text);
    output.replaceChildren();
    if (tokens.length === 0) {
      output.appendChild(el('p', 'tok-placeholder', '문장을 입력하고 "잘라 보기"를 눌러 보세요'));
      counter.textContent = '';
      return;
    }
    tokens.forEach((t, i) => output.appendChild(pieceChip(t, i)));
    const chars = text.replace(/\s/g, '').length;
    counter.textContent = `글자 ${chars}개 → 토큰 ${tokens.length}개`;
  }

  $('#tok-run').addEventListener('click', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') run();
  });

  const presetRow = $('#tok-presets');
  PRESETS.forEach((p) => {
    const btn = el('button', 'preset-chip', p);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      input.value = p;
      run();
    });
    presetRow.appendChild(btn);
  });

  input.value = PRESETS[0];
  run();
}

// ── ② strawberry 실험 ────────────────────────────────
function initStrawberry() {
  // 사람이 보는 것: 글자 하나하나, r은 강조
  const human = $('#straw-human');
  for (const ch of 'strawberry') {
    human.appendChild(el('span', `letter${ch === 'r' ? ' letter-r' : ''}`, ch));
  }

  // AI가 보는 것: 토큰 조각과 번호
  const aiView = $('#straw-ai');
  tokenize('strawberry').forEach((t, i) => aiView.appendChild(pieceChip(t, i)));

  // 버튼을 누르면 AI의 (틀린) 대답 공개
  const btn = $('#straw-ask');
  const answer = $('#straw-answer');
  btn.addEventListener('click', () => {
    answer.hidden = false;
    btn.disabled = true;
  });
}

// ── ③ 한국어 vs 영어 비용 비교 ───────────────────────
function initCompare() {
  const table = $('#compare-rows');
  const maxCount = Math.max(
    ...PAIRS.flatMap((p) => [tokenize(p.ko).length, tokenize(p.en).length]),
  );

  for (const pair of PAIRS) {
    for (const [lang, text] of [['ko', pair.ko], ['en', pair.en]]) {
      const count = tokenize(text).length;
      const row = el('div', 'compare-row');
      row.appendChild(el('span', 'compare-text', `"${text}"`));
      const track = el('div', 'compare-track');
      const bar = el('div', `compare-bar bar-${lang}`);
      bar.style.width = `${(count / maxCount) * 100}%`;
      track.appendChild(bar);
      row.appendChild(track);
      row.appendChild(el('span', 'compare-count', `${count}토큰`));
      table.appendChild(row);
    }
    table.appendChild(el('div', 'compare-gap'));
  }

  initMeasured();
}

// ── ③ 아래: 실제 토크나이저로 잰 값 ──────────────────
// 위 막대는 모형이라, 실제로도 그런지 같은 자리에서 바로 보이게 한다.
function initMeasured() {
  const box = $('#compare-measured');
  const { totals, pairs, checked } = MEASURED_KO_EN;
  const max = Math.max(...totals.flatMap((t) => [t.ko, t.en]));

  box.appendChild(el('h3', 'measured-title', `실제 토크나이저로 재 보면: 같은 뜻 문장 ${pairs.length}쌍의 합계`));
  for (const t of totals) {
    const group = el('div', 'measured-group');
    group.appendChild(el('p', 'measured-name', `${t.name} (어휘표 약 ${Math.round(t.vocab / 10000)}만 개)`));
    for (const [lang, label] of [['ko', '한국어'], ['en', '영어']]) {
      const row = el('div', 'compare-row');
      row.appendChild(el('span', 'compare-text', label));
      const track = el('div', 'compare-track');
      const bar = el('div', `compare-bar bar-${lang}`);
      bar.style.width = `${(t[lang] / max) * 100}%`;
      track.appendChild(bar);
      row.appendChild(track);
      row.appendChild(el('span', 'compare-count', `${t[lang]}토큰`));
      group.appendChild(row);
    }
    group.appendChild(el('p', 'measured-ratio', `한국어가 ${ratio(t)}배`));
    box.appendChild(group);
  }

  const [older, newer] = totals;
  box.appendChild(el('p', 'measured-lesson',
    `어휘표가 커지면서 ${ratio(older)}배가 ${ratio(newer)}배로 줄었지만, 한국어가 더 쓰는 방향은 그대로예요. ` +
    '위 막대의 숫자는 모형의 값이고, 실제 수는 모델마다 달라요. ' +
    'Claude도 4.7 이후 모델은 새 토크나이저를 써서 같은 글이 토큰으로 약 30% 더 나온다고 공식 문서가 밝혀요.'));

  const details = el('details', 'measured-pairs');
  details.appendChild(el('summary', '', '어떤 문장으로 쟀나요?'));
  const list = el('ul');
  for (const [ko, en] of pairs) list.appendChild(el('li', '', `${ko} / ${en}`));
  details.appendChild(list);
  details.appendChild(el('p', 'measured-source',
    `${checked}, OpenAI가 공개한 토크나이저(cl100k_base, o200k_base)로 직접 잘라 센 값이에요.`));
  box.appendChild(details);
}

// ── 지금 AI에게 그대로 물어보면 (strawberry 실험 아래) ──
function initAskedNow() {
  renderAskedTable($('#now-asked'), ASKED_NOW.rows, { q: '물어본 것', a: '받은 답', tokens: '만든 토큰' });
  $('#now-asked-source').textContent =
    `${ASKED_NOW.checked}에 ${ASKED_NOW.model}에 도구 없이 "숫자만 답해 줘"라고 물어 잰 값이에요. ` +
    '토큰 수는 답으로 내보낸 것과 화면에 보이지 않는 생각을 합친 수예요.';
}

initPlayground();
initStrawberry();
initAskedNow();
initCompare();
initConcepts($('#concept-row'));
