// agent.test.mjs — '에이전트의 비밀' 페이지의 재료와 각본 검증.
// 브라우저 없이 실행: node tests/agent.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DESK_FILES, GATHER, OUTPUTS, FILES_DIR, REQUESTS, PIPELINE, WENIV_SKILLS, THEN_NOW,
  AGENT_LOOP, DISTRACTOR_FILE, loopTokens,
} from '../js/agent/data.js';
import { SCENARIOS } from '../js/agent/scenarios.js';
import { StepPlayer } from '../js/core/stepPlayer.js';

const asset = (name) => fileURLToPath(new URL(`../assets/agent/${name}.webp`, import.meta.url));

// 1) 결과물 그림과 실제 파일이 있어야 화면에 깨진 이미지·죽은 링크가 뜨지 않는다.
const real = (name) => fileURLToPath(new URL(`../${FILES_DIR}${name}`, import.meta.url));
for (const [key, out] of Object.entries(OUTPUTS)) {
  assert.ok(existsSync(asset(out.img)), `${key}: assets/agent/${out.img}.webp 가 없음`);
  assert.ok(out.files.length > 0, `${key}: 실제 파일이 없음`);
  out.files.forEach((f) => {
    assert.ok(existsSync(real(f.file)), `${key}: ${FILES_DIR}${f.file} 가 없음`);
    assert.ok(/(열기|받기)$/.test(f.label), `${key}: 링크 이름은 '열기'나 '받기'로 끝나야 한다 (${f.label})`);
    if (f.download) assert.ok(!/\.(pdf|html)$/.test(f.file), `${key}: PDF·HTML은 받지 말고 열어야 한다`);
  });
}
assert.ok(existsSync(asset('phone')), '휴대폰 화면 사진이 없음');

// 2) 질문지: 아이디가 겹치지 않고, 고른 결과물이 모두 OUTPUTS에 있어야 한다.
const ids = REQUESTS.map((r) => r.id);
assert.equal(new Set(ids).size, ids.length, '질문지 아이디가 겹침');
assert.equal(REQUESTS[0].id, 'edu', '처음 보이는 명령은 교육 자료 요청이어야 한다');
assert.ok(REQUESTS[0].text.includes('제주 AX 교육 자료'), '첫 명령 문구가 바뀜');
for (const r of REQUESTS) {
  assert.ok(r.outputs.length > 0, `${r.id}: 결과물이 없음`);
  r.outputs.forEach((k) => assert.ok(OUTPUTS[k], `${r.id}: 모르는 결과물 ${k}`));
  // 읽는 파일은 폴더에 모은 파일 중 하나여야 한다
  const inFolder = new Set(DESK_FILES.map((f) => f.name));
  r.reads.forEach((n) => assert.ok(inFolder.has(n), `${r.id}: 폴더에 없는 파일 ${n}`));
  // Skill 없이 끝내는 요청은 그 이유가 적혀 있어야 한다
  if (r.skills.length === 0) assert.ok(r.noSkillNote, `${r.id}: Skill을 안 쓰는 이유가 없음`);
  assert.ok(r.minutes > 0 && r.then, `${r.id}: 걸린 시간 표시가 없음`);
}

// 3) 흩어진 파일(폭 40%)은 책상 밖으로 나가지 않고, 아래쪽 폴더 자리도 비워 둬야 한다.
//    파일마다 원래 있던 자리가 있어야 'Agent가 찾아 모은다'는 장면이 선다.
assert.ok(GATHER.text.includes('모아줘') && GATHER.log.length >= 2, '첫 명령(모아줘)과 작업 기록이 있어야 한다');
for (const f of DESK_FILES) {
  assert.ok(f.where, `${f.name}: 원래 있던 자리(where)가 없음`);
  assert.ok(f.x >= 0 && f.x <= 60, `${f.name}: 가로 위치 ${f.x}%가 책상 밖`);
  assert.ok(f.y >= 0 && f.y <= 55, `${f.name}: 세로 위치 ${f.y}%가 폴더 자리를 침범`);
}

// 4) 파이프라인: 결과물과 Skill 이름이 실제로 있는 것이어야 한다.
const skillTags = new Set(WENIV_SKILLS.map((s) => s.tag));
for (const p of PIPELINE) {
  assert.ok(OUTPUTS[p.key], `파이프라인: 모르는 결과물 ${p.key}`);
  assert.ok(skillTags.has(p.tag), `파이프라인: 목록에 없는 Skill ${p.tag}`);
}
REQUESTS.flatMap((r) => r.skills).forEach((s) => {
  assert.ok(skillTags.has(s.tag), `질문지: 목록에 없는 Skill ${s.tag}`);
});
assert.equal(WENIV_SKILLS.length, 9, '위니브 Skill은 아홉 가지');

// 5) 각본: 단계마다 패널, 배지, 설명, 시간이 있어야 한다.
const PANELS = new Set(['left', 'mid', 'right']);
for (const s of SCENARIOS) {
  assert.equal(s.panels.length, 3, `${s.id}: 패널 제목이 3개가 아님`);
  assert.ok(s.steps.length >= 6, `${s.id}: 단계가 너무 적음`);
  s.steps.forEach((step, i) => {
    assert.ok(PANELS.has(step.panel), `${s.id} ${i + 1}단계: 모르는 패널 ${step.panel}`);
    assert.ok(step.badge && step.tip, `${s.id} ${i + 1}단계: 배지나 설명이 없음`);
    assert.ok(step.duration >= 2000, `${s.id} ${i + 1}단계: 너무 빨리 넘어감`);
  });
  // 첫 단계는 왼쪽(재료)에서 시작해 오른쪽(결과)에서 끝난다
  assert.equal(s.steps[0].panel, 'left', `${s.id}: 첫 단계는 왼쪽이어야 한다`);
  assert.equal(s.steps.at(-1).panel, 'right', `${s.id}: 마지막 단계는 오른쪽이어야 한다`);
}

// 데모 1은 '모아줘'가 사람의 드래그가 아니라 명령으로 나와야 한다: 2단계는 가운데(명령), 3단계는 왼쪽(모임)
const gather = SCENARIOS.find((s) => s.id === 'gather');
assert.deepEqual([gather.steps[1].panel, gather.steps[2].panel], ['mid', 'left'], '모아줘 명령 다음에 파일이 모여야 한다');
assert.ok(gather.steps[1].tip.includes('모아줘'), '2단계 설명에 모아줘가 있어야 한다');

// 파이프라인 데모는 결과물 하나마다 단계 하나가 필요하다 (시작 1 + 결과물 N + 정리 1)
const pipeline = SCENARIOS.find((s) => s.id === 'pipeline');
assert.equal(pipeline.steps.length, PIPELINE.length + 2, '파이프라인 단계 수가 결과물 수와 맞지 않음');

// 6) 단계 재생기: 앞으로 갔다가 뒤로 돌아올 수 있고, 처음까지 돌아가면 reset이 난다.
{
  const p = new StepPlayer();
  const events = [];
  ['reset', 'step', 'done'].forEach((t) => p.addEventListener(t, () => events.push(t)));
  p.reset(SCENARIOS[0]);
  p.next(); p.next(); p.prev();
  assert.equal(p.index, 1, '두 번 가고 한 번 돌아오면 1단계');
  p.prev();
  assert.equal(p.index, 0);
  assert.deepEqual(events, ['reset', 'step', 'step', 'step', 'reset'], '처음까지 돌아가면 step 대신 reset');
  p.prev();
  assert.equal(events.length, 5, '0단계에서 이전은 아무 일도 없어야 한다');
  while (!p.done) p.next();
  assert.equal(events.at(-1), 'done');
  assert.equal(p.index, SCENARIOS[0].steps.length);
}

// 7) 그때와 지금: 지금이 더 빨라야 말이 된다.
for (const row of THEN_NOW) {
  assert.ok(row.thenH > row.nowH, `${row.job}: 지금이 더 느리게 적혀 있음`);
  assert.ok(row.nowH > 0, `${row.job}: 지금 시간이 0`);
}

// 8) Agent 안에서 벌어지는 일: 쓰고 → 실행하고 → 붙이는 반복
{
  const turns = AGENT_LOOP.turns;
  assert.equal(AGENT_LOOP.request, GATHER.text, '안에서 보는 요청은 데모 1의 "모아줘"와 같아야 한다');
  // 마지막 바퀴만 호출문이 없고(그래서 끝난다), 나머지는 모두 호출문이 있다
  turns.slice(0, -1).forEach((t, i) => assert.ok(t.calls.length > 0, `${i + 1}바퀴: 호출문이 없는데 끝나지 않음`));
  assert.equal(turns.at(-1).calls.length, 0, '마지막 바퀴는 호출문 없이 답만 있어야 한다');
  assert.ok(turns.at(-1).answer, '마지막 답이 없음');
  assert.ok(turns.length >= 4, '반복이 보이려면 바퀴가 넷 이상이어야 한다');
  const calls = turns.flatMap((t) => t.calls);
  calls.forEach((c) => {
    assert.ok(['builtin', 'mcp'].includes(c.via), `${c.call}: 도구가 어디서 왔는지 모름`);
    assert.ok(c.callTokens > 0 && c.resultTokens > 0, `${c.call}: 토큰 어림값이 없음`);
  });
  assert.ok(calls.some((c) => c.via === 'mcp'), 'MCP로 연결한 도구가 한 번은 나와야 MCP 카드와 이어진다');
  // 찾은 파일 = 모은 파일 6개 + 관계없는 파일 1개, 옮긴 파일 = 데모 1의 폴더와 같다
  const found = new Set(calls.flatMap((c) => c.found));
  const desk = DESK_FILES.map((f) => f.name);
  desk.forEach((n) => assert.ok(found.has(n), `찾은 파일에 ${n}이 없음`));
  assert.ok(found.has(DISTRACTOR_FILE) && !desk.includes(DISTRACTOR_FILE), '관계없는 파일을 걸러 내는 장면이 없음');
  assert.equal(found.size, desk.length + 1, '찾은 파일 수가 맞지 않음');
  const moved = calls.find((c) => c.moved).moved;
  assert.deepEqual([...moved].sort(), [...desk].sort(), '옮긴 파일이 데모 1의 폴더와 다름');
  assert.ok(turns.at(-1).answer.includes(`${desk.length}개`), '마지막 답의 파일 수가 다름');

  // 묶음: 바퀴마다 앞의 것을 전부 다시 보내니 보낸 양은 줄지 않고, 합계는 모델이 쓴 양보다 훨씬 크다
  const { sent, totalSent, written } = loopTokens();
  assert.equal(sent.length, turns.length);
  for (let i = 1; i < sent.length; i++) assert.ok(sent[i] > sent[i - 1], `${i + 1}바퀴: 묶음이 커지지 않음`);
  assert.equal(totalSent, sent.reduce((a, b) => a + b, 0));
  assert.ok(totalSent > 50 * written, '읽은 양이 쓴 양보다 훨씬 크다는 평결이 맞지 않음');
  // written은 호출문과 마지막 답만 센다. '① 모델이 쓴 글' 칸에 함께 보이는 '속으로:' 생각은 들어 있지 않으니
  // 평결이 "모델이 직접 쓴 글"이라고 부르면 화면과 어긋난다(2차 검토 지적 6).
  const loopSrc = readFileSync(new URL('../js/agent/loop.js', import.meta.url), 'utf8');
  assert.ok(!loopSrc.includes('모델이 직접 쓴 글은'), "loop.js 평결: '모델이 직접 쓴 글'은 화면의 '속으로' 생각까지 든 것으로 읽힘");
  assert.ok(loopSrc.includes('호출문과 답으로 쓴 글은'), "loop.js 평결: 센 것이 호출문과 답이라는 말이 없음");
  // HTML에 미리 적은 첫 묶음 크기가 데이터와 같아야 한다(스크립트가 돌기 전 화면)
  const html = readFileSync(new URL('../agent.html', import.meta.url), 'utf8');
  assert.ok(html.includes(`id="loop-sent">${sent[0].toLocaleString('ko-KR')}토큰<`), 'agent.html의 첫 묶음 토큰 수가 데이터와 다름');
  for (const id of ['loop-turns', 'loop-bundle', 'loop-next', 'loop-reset', 'loop-verdict', 'loop-sent-title', 'loop-sum', 'loop-progress']) {
    assert.ok(html.includes(`id="${id}"`), `agent.html에 #${id} 자리가 없음`);
  }
  // 핵심 개념: 교안(lec-ditonic-ai-ethics 04-3)이 가르치는 도구 호출·MCP 카드
  assert.ok(html.includes('도구 호출 (Tool call)') && html.includes('MCP (커넥터)'), '도구 호출·MCP 개념 카드가 없음');
}

// 9) 화면에 이모지를 쓰지 않는다(위니브 규칙). 파일 종류는 글자 배지, 뜻은 선 아이콘으로.
//    에이전트·이미지 페이지에서 걷어낸 뒤 시작한 검사라 처음에는 그 파일만 봤다. 다른 페이지에 새로 들어와도
//    잡히게 화면 파일 전체(맨 위 *.html, js/·css/ 아래 모든 .js·.css, assets/ 아래 .svg)를 본다(2차 검토 지적 8).
{
  // 기본으로 그림처럼 그려지는 글자(Emoji_Presentation)와 그림 모양 선택자(FE0F)를 찾는다.
  // ✓ ✗ ↗ 같은 글자 기호는 걸리지 않는다. 테스트 파일(콘솔 출력의 표시)은 화면이 아니라 보지 않는다.
  const { readdirSync, statSync } = await import('node:fs');
  const { join, relative, extname } = await import('node:path');
  const EMOJI = /[\p{Emoji_Presentation}\u{FE0F}]/u;
  const root = fileURLToPath(new URL('..', import.meta.url));
  const walk = (dir, exts) => readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p, exts);
    return exts.includes(extname(name)) ? [p] : [];
  });
  const files = [
    ...readdirSync(root).filter((n) => n.endsWith('.html')).map((n) => join(root, n)),
    ...walk(join(root, 'js'), ['.js']),
    ...walk(join(root, 'css'), ['.css']),
    ...walk(join(root, 'assets'), ['.svg']),
  ];
  assert.ok(files.length >= 70, `검사한 화면 파일이 너무 적음(${files.length}개) — 경로를 다시 볼 것`);
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    const hit = text.split('\n').findIndex((line) => EMOJI.test(line));
    assert.equal(hit, -1, `${relative(root, f)} ${hit + 1}행에 이모지가 있음`);
  }
}

const lt = loopTokens();
console.log(`통과: 결과물 ${Object.keys(OUTPUTS).length}종, 질문지 ${REQUESTS.length}개, 데모 ${SCENARIOS.length}개, ` +
  `안에서 보기 ${AGENT_LOOP.turns.length}바퀴(쓴 ${lt.written}토큰 · 읽은 ${lt.totalSent}토큰)`);
