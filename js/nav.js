// nav.js — 상단 내비게이션 공통 동작 (모든 페이지에서 로드).
// 페이지 탭을 한 줄로 나열하지 않고,
// 1) 페이지 탭 전체를 '현재 페이지 이름 ▾' 드롭다운 하나로 접고, 양옆에 이전·다음 화살표를 둔다.
//    수업용 도구(이 페이지 차례, 학생 QR, 크게 보기)는 ui/classroom.js가 만든다.
// 2) 드롭다운(페이지 메뉴, '위니브 서비스')을 바깥 클릭이나 Esc 키로 닫는다.
// HTML의 .nav-links는 그대로 두어 자바스크립트가 꺼진 환경에서도 탭이 보이게 한다.

// 드롭다운 안에서 각 페이지 아래에 붙는 한 줄 소개
const PAGE_INTROS = {
  'index.html': 'AI가 다음 단어를 맞히는 원리',
  'tokens.html': 'AI가 글을 자르는 단위',
  'hallucination.html': 'AI는 왜 그럴듯한 거짓말을 할까',
  'calc.html': 'AI는 왜 계산 실수를 할까',
  'prompt.html': '질문이 달라지면 답이 달라져요',
  'context.html': 'AI는 대화를 어떻게 기억할까',
  'training.html': '다이얼을 돌려 맞추는 과정',
  'multimodal.html': 'AI는 사진과 소리를 어떻게 읽을까',
  'models.html': '크기, 가격, 속도 비교해 고르기',
  'agent.html': 'AI의 시대에서 Agent의 시대로',
  'usage.html': '세계는 AI를 얼마나 쓸까',
};

import { initClassroom } from './ui/classroom.js';

const links = document.querySelector('.nav-links');

// 페이지 순서 (이전·다음 화살표, 본문 끝의 이동 줄, 크게 보기의 '다음'이 함께 쓴다)
const pages = links ? [...links.querySelectorAll('a')].map((a) => ({
  href: a.getAttribute('href'),
  name: a.textContent.trim(),
  active: a.classList.contains('active'),
})) : [];
const here = pages.findIndex((p) => p.active);
const prevPage = here > 0 ? pages[here - 1] : null;
const nextPage = here >= 0 ? pages[here + 1] ?? null : null;

const services = document.querySelector('.nav-more');
services?.classList.add('nav-services');

if (links) {
  const menu = document.createElement('details');
  menu.className = 'nav-more nav-pages';
  menu.innerHTML = '<summary></summary><div class="nav-more-menu"></div>';

  // 버튼 라벨은 현재 페이지 이름 — 어디에 와 있는지도 함께 보여준다
  const active = links.querySelector('a.active');
  menu.querySelector('summary').textContent = active ? active.textContent : '메뉴';

  const box = menu.querySelector('.nav-more-menu');
  while (links.firstElementChild) {
    const a = links.firstElementChild;
    box.appendChild(a);
    const intro = PAGE_INTROS[a.getAttribute('href')];
    if (intro) {
      const span = document.createElement('span');
      span.textContent = intro;
      a.appendChild(span);
    }
  }
  // 휴대폰에서는 '위니브 서비스' 단추 대신 이 메뉴 끝에 두 링크를 붙인다
  services?.querySelectorAll('.nav-more-menu a').forEach((a) => {
    const copy = a.cloneNode(true);
    copy.classList.add('nav-only-narrow');
    box.appendChild(copy);
  });

  // 이전·다음 페이지는 메뉴를 열지 않고 화살표 한 번으로
  const arrow = (page, mark, label) => {
    const a = document.createElement('a');
    a.className = 'nav-step';
    a.textContent = mark;
    if (page) {
      a.href = page.href;
      a.title = page.name;
      a.setAttribute('aria-label', `${label}: ${page.name}`);
    } else {
      a.setAttribute('aria-hidden', 'true');
    }
    return a;
  };
  const group = document.createElement('div');
  group.className = 'nav-group';
  group.append(arrow(prevPage, '‹', '이전 페이지'), menu, arrow(nextPage, '›', '다음 페이지'));
  links.replaceWith(group);

  const { toc, tools } = initClassroom({
    pageName: here >= 0 ? pages[here].name : document.title,
    next: nextPage,
    prev: prevPage,
  });
  const inner = group.parentElement;
  if (toc) group.after(toc);
  if (services) services.before(...tools);
  else inner.append(...tools);
}

const dropdowns = document.querySelectorAll('.nav-more');

document.addEventListener('click', (e) => {
  dropdowns.forEach((d) => {
    if (d.open && !d.contains(e.target)) d.open = false;
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') dropdowns.forEach((d) => (d.open = false));
});

// ── 다음·이전 페이지 이동 줄 (본문 맨 아래) ──
// 강의 중에 메뉴를 열어 고르지 않고, 페이지 끝에서 바로 다음 페이지로 넘어가게 한다.
// 순서는 위 메뉴의 순서와 같다. 새 단추는 눈에 띄게 하되 주소는 건드리지 않는다.
{
  const main = document.querySelector('main');
  if (main && here >= 0 && !document.querySelector('.page-pager')) {
    const pager = document.createElement('nav');
    pager.className = 'page-pager';
    pager.setAttribute('aria-label', '이전·다음 페이지');
    const make = (item, dir) => {
      const a = document.createElement('a');
      a.href = item.href;
      a.className = 'pager-' + dir;
      const small = document.createElement('small');
      small.textContent = dir === 'prev' ? '← 이전 페이지' : '다음 페이지 →';
      const strong = document.createElement('strong');
      strong.textContent = item.name;
      a.append(small, strong);
      return a;
    };
    if (prevPage) pager.appendChild(make(prevPage, 'prev'));
    else pager.appendChild(document.createElement('span'));
    if (nextPage) pager.appendChild(make(nextPage, 'next'));
    main.appendChild(pager);
  }
}

// ── 조작부가 화면 아래에 붙어 있을 때, 좁은 화면에서는 재생 단추만 남기고
//    나머지 설정(문장 고르기·속도·온도·표시)은 '설정' 단추로 펼친다 ──
{
  document.querySelectorAll('.controls').forEach((bar) => {
    const groups = [...bar.querySelectorAll(':scope > .control-group')];
    const extra = groups.filter((g) => !g.querySelector('.btn-group'));
    if (!extra.length) return;
    groups.filter((g) => !extra.includes(g)).forEach((g) => g.classList.add('control-main'));
    extra.forEach((g) => g.classList.add('control-extra'));
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn controls-toggle';
    toggle.textContent = '설정';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      const open = bar.classList.toggle('controls-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '접기' : '설정';
    });
    bar.appendChild(toggle);
  });
}

// ── 고른 재생 속도를 기억해 다른 페이지에서도 같은 속도로 시작한다 ──
{
  const speed = document.querySelector('#speed-select');
  const KEY = 'llmplay-speed';
  if (speed) {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { /* 저장소를 막아 둔 브라우저 */ }
    if (saved && [...speed.options].some((o) => o.value === saved)) speed.value = saved;
    speed.addEventListener('change', () => {
      try { localStorage.setItem(KEY, speed.value); } catch { /* 기억하지 않아도 재생은 된다 */ }
    });
  }
}

// ── 좁은 화면(패널이 세로로 쌓임)에서 재생할 때, 설명이 뜨는 패널로 화면을 따라 굴린다 ──
// 재생 단추는 맨 아래에 붙어 있고 신경망·확률 패널은 한참 아래라서, 굴려 주지 않으면
// 단추를 누르고도 첫 패널만 보게 된다. 에이전트 페이지는 자체 처리가 있어 제외.
{
  const tips = document.querySelectorAll('.panel-tip');
  const bar = document.querySelector('.controls');
  const narrow = window.matchMedia('(max-width: 1024px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (tips.length && bar && !bar.classList.contains('ag-controls')) {
    let started = false;
    bar.addEventListener('click', (e) => { if (e.target.closest('.btn')) started = true; });
    const seen = new MutationObserver((list) => {
      if (!started || !narrow.matches) return;
      for (const m of list) {
        const tip = m.target;
        if (tip.hidden) continue;
        const panel = tip.closest('.panel');
        if (panel) panel.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' });
      }
    });
    tips.forEach((t) => seen.observe(t, { attributes: true, attributeFilter: ['hidden'] }));
  }
}
