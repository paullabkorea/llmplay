// classroom.js — 수업에서 쓰는 공용 기능 (nav.js가 모든 페이지에서 부른다).
//
// 1) 이 페이지 차례 : 구역(section[data-toc])을 메뉴로 모아 바로 간다. 주소 뒤에 #price처럼 붙여도 된다.
// 2) 크게 보기      : 한 구역씩 화면에 꽉 차게 키운다. 발표용 리모컨·키보드로 넘긴다.
// 3) 학생 화면(QR)  : 학생이 휴대폰으로 같은 페이지를 열게 큰 QR과 주소를 띄운다.
// 4) 키보드         : → 다음 단계, ← 이전 단계, F 크게 보기 (크게 볼 때 Space 재생, PageDown·PageUp 구역)
//
// 구역 이름과 순서는 각 HTML의 <section id data-toc>가 정한다.
// data-big="no"인 구역(데모 고르기 카드, 자료 출처)은 크게 보기에서 건너뛴다.

const SITE = 'llmplay.weniv.co.kr';
const BAR_H = 56;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

const make = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  if (tag === 'button') node.type = 'button';
  return node;
};

const fileName = () => location.pathname.split('/').pop() || 'index.html';

export function initClassroom({ pageName, next, prev }) {
  const main = document.querySelector('main');
  const sections = [...document.querySelectorAll('main > section[data-toc]')];
  if (!main || !sections.length) return { toc: null, tools: [] };

  // ── 1) 이 페이지 차례 ──────────────────────────────────
  const toc = make('details', 'nav-more nav-toc');
  const summary = make('summary', '', '이 페이지 차례');
  const list = make('div', 'nav-more-menu');
  sections.forEach((sec) => {
    const a = make('a', '', sec.dataset.toc);
    a.href = `#${sec.id}`;
    a.addEventListener('click', () => { toc.open = false; });
    list.append(a);
  });
  toc.append(summary, list);

  // ── 2) 크게 보기 ───────────────────────────────────────
  const scenes = sections.filter((s) => s.dataset.big !== 'no');
  let big = false;
  let at = 0;

  const bar = make('div', 'big-bar');
  bar.hidden = true;
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', '크게 보기 조작');
  const chips = make('div', 'big-chips');
  scenes.forEach((sec, i) => {
    const b = make('button', 'big-chip');
    b.append(make('span', 'big-num', String(i + 1)), make('span', 'big-name', sec.dataset.toc));
    b.title = sec.dataset.toc;
    b.setAttribute('aria-label', `${i + 1}. ${sec.dataset.toc}`);
    b.addEventListener('click', () => show(i));
    chips.append(b);
  });
  const right = make('div', 'big-right');
  const keys = make('span', 'big-keys', '→ 다음 단계 · Space 재생 · PageDown 다음 구역');
  const full = make('button', 'btn', '전체 화면');
  full.title = '페이지를 넘기면 브라우저가 전체 화면을 풀어요. F11로 켜면 풀리지 않아요';
  full.addEventListener('click', goFull);
  const qrBig = make('button', 'btn', 'QR');
  qrBig.addEventListener('click', openQr);
  const close = make('button', 'btn', '닫기');
  close.title = 'Esc';
  close.addEventListener('click', leave);
  right.append(keys);
  if (next) {
    const a = make('a', 'big-next', `다음: ${next.name} →`);
    a.href = `${next.href}?big`;
    right.append(a);
  }
  right.append(full, qrBig, close);
  bar.append(make('strong', 'big-page', pageName), chips, right);
  document.body.append(bar);

  /**
   * 지금 구역이 한 화면에 들어오는 가장 큰 배율을 찾는다.
   * 눌러 보는 시뮬레이션은 결과까지 한눈에 보여야 하므로 조금 줄여서라도 맞추고,
   * 읽는 구역(실측 표, 연구 결과)은 한 화면에 안 들어오면 읽기 좋은 크기로 키워 굴려 본다.
   */
  function fit() {
    if (!big) return;
    const sec = scenes[at];
    const room = window.innerHeight - BAR_H - 24;
    // 세 패널짜리는 안쪽 폭이 1060px보다 좁아지면 글이 꺾이므로 그 아래로는 키우지 않는다
    const isSim = sec.classList.contains('sim') || sec.classList.contains('learn-sim');
    const max = Math.max(1, Math.min(2.4, main.clientWidth / (isSim ? 1060 : 960)));
    const min = isSim ? 0.8 : 1.1;
    let z = max;
    let fits = false;
    for (; z >= min; z -= 0.04) {
      sec.style.zoom = String(z);
      fits = sec.getBoundingClientRect().height <= room && main.scrollWidth <= main.clientWidth;
      if (fits) break;
    }
    if (!fits) sec.style.zoom = String(isSim ? min : Math.min(max, 1.5));
  }

  /** 단추를 눌러 내용이 길어졌을 때: 더 줄여서 한 화면에 들어오면 줄이고, 아니면 지금 크기로 두고 굴려 본다. */
  function refit() {
    if (!big || main.scrollHeight - main.clientHeight <= 4) return;
    const sec = scenes[at];
    const now = Number(sec.style.zoom) || 1;
    for (let z = now - 0.04; z >= 1.1; z -= 0.04) {
      sec.style.zoom = String(z);
      if (main.scrollHeight - main.clientHeight <= 4) return;
    }
    sec.style.zoom = String(now);
  }
  main.addEventListener('click', () => { if (big) setTimeout(refit, 350); });

  function show(i) {
    at = Math.min(scenes.length - 1, Math.max(0, i));
    scenes.forEach((s, k) => {
      s.classList.toggle('big-on', k === at);
      if (k !== at) s.style.zoom = '';
    });
    [...chips.children].forEach((c, k) => {
      c.classList.toggle('on', k === at);
      if (k === at) c.setAttribute('aria-current', 'true');
      else c.removeAttribute('aria-current');
    });
    main.scrollTop = 0;
    fit();
    main.focus({ preventScroll: true }); // ↑·↓로 바로 굴릴 수 있게
  }

  function goFull() {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }

  /** 화면 가운데에 있는 구역 (보통 보기에서 키보드와 '크게 보기'가 가리키는 곳) */
  function sectionInView() {
    const mid = window.innerHeight / 2;
    return sections.find((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    }) ?? sections[0];
  }

  function enter({ fullscreen = true, scene } = {}) {
    if (big) return;
    const start = Math.max(0, scenes.indexOf(scene ?? sectionInView()));
    big = true;
    document.body.classList.add('big');
    main.tabIndex = -1;
    bar.hidden = false;
    show(start);
    if (fullscreen) goFull();
  }

  function leave() {
    if (!big) return;
    big = false;
    const here = scenes[at];
    scenes.forEach((s) => { s.classList.remove('big-on'); s.style.zoom = ''; });
    document.body.classList.remove('big');
    bar.hidden = true;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    here.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  let wasFull = false;
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    full.hidden = on;
    if (wasFull && !on) leave(); // 전체 화면에서 Esc를 누르면 한 번에 보통 화면으로
    wasFull = on;
    fit();
  });
  window.addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  // 그림이 늦게 오면 높이가 달라지므로 다시 맞춘다 (load는 거품이 없어 capture로 받는다)
  main.addEventListener('load', fit, true);

  // 데모 카드처럼 다른 구역으로 굴려 가는 링크를 크게 보기에서도 따라간다
  window.addEventListener('hashchange', () => {
    const i = scenes.findIndex((s) => `#${s.id}` === location.hash);
    if (big && i >= 0) show(i);
  });

  // ── 3) 학생 화면(QR) ───────────────────────────────────
  const page = fileName();
  const address = page === 'index.html' ? SITE : `${SITE}/${page}`;
  let dialog = null;
  function openQr() {
    if (!dialog) {
      dialog = make('dialog', 'qr-dialog');
      dialog.setAttribute('aria-label', '학생 화면 열기');
      const img = make('img', 'qr-img');
      img.src = `assets/qr/${page.replace('.html', '')}.svg`;
      img.alt = `${address} QR 코드`;
      const copy = make('button', 'btn', '주소 복사');
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(`https://${address}`);
          copy.textContent = '복사했어요';
        } catch {
          copy.textContent = '주소를 직접 입력해 주세요';
        }
        setTimeout(() => { copy.textContent = '주소 복사'; }, 1600);
      });
      const shut = make('button', 'btn btn-primary', '닫기');
      shut.addEventListener('click', () => dialog.close());
      const row = make('div', 'qr-row');
      row.append(copy, shut);
      dialog.append(make('p', 'qr-title', `휴대폰으로 '${pageName}' 열기`), img, make('p', 'qr-address', address), row);
      dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
      document.body.append(dialog);
    }
    dialog.showModal();
  }

  // ── 4) 키보드 ──────────────────────────────────────────
  const inScene = (selector) => (big ? scenes[at] : sectionInView()).querySelector(selector);

  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || dialog?.open) return;
    if (e.target.closest('input, select, textarea, [contenteditable]')) return;

    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      if (!big) enter();
      else if (document.fullscreenElement) leave();
      else goFull();
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const forward = e.key === 'ArrowRight';
      const btn = inScene(forward ? '#btn-step, #btn-send, [data-key-step]' : '#btn-prev');
      if (btn) {
        e.preventDefault();
        if (!btn.disabled) btn.click();
      } else if (big) {
        e.preventDefault();
        show(at + (forward ? 1 : -1));
      }
      return;
    }
    if (!big) return;
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault();
      const to = at + (e.key === 'PageDown' ? 1 : -1);
      if (to >= scenes.length && next) location.href = `${next.href}?big`;
      else if (to < 0 && prev) location.href = `${prev.href}?big`;
      else show(to);
    } else if (e.key === ' ') {
      // 탭 키로 고른 단추는 그대로 눌리게 두고, 마우스로 눌러 남은 초점은 재생으로 받는다
      if (e.target.closest('button, a, summary') && e.target.matches(':focus-visible')) return;
      const play = inScene('#btn-play, #btn-auto');
      if (play) { e.preventDefault(); play.click(); }
    } else if (e.key === 'Escape') {
      leave();
    }
  });

  // ── 재생을 누르면 조작부에 가린 아래쪽까지 보이게 굴린다 (넓은 화면, 보통 보기) ──
  document.querySelectorAll('.sim .controls').forEach((dock) => {
    dock.addEventListener('click', (e) => {
      if (big || window.innerWidth <= 1024 || !e.target.closest('.btn-group .btn')) return;
      const sim = dock.closest('.sim');
      const stage = sim.firstElementChild.getBoundingClientRect();
      const hidden = stage.bottom + dock.offsetHeight + 24 - window.innerHeight;
      const navH = document.querySelector('.site-nav')?.offsetHeight ?? 0;
      const tipRoom = sim.querySelector('.panel-tip') ? 150 : 12;
      const move = Math.min(hidden, stage.top - navH - tipRoom);
      if (move > 8) window.scrollBy({ top: move, behavior: reduced.matches ? 'auto' : 'smooth' });
    });
  });

  // ── 메뉴에 놓을 단추 ───────────────────────────────────
  const qrBtn = make('button', 'nav-tool', '학생 QR');
  qrBtn.title = '학생이 휴대폰으로 이 페이지를 열 수 있게 QR을 크게 띄워요';
  qrBtn.addEventListener('click', openQr);
  const bigBtn = make('button', 'nav-tool nav-tool-main', '크게 보기');
  bigBtn.title = '한 구역씩 화면에 꽉 차게 봐요 (키보드 F)';
  bigBtn.addEventListener('click', () => enter());

  // '크게 보기'인 채로 다음 페이지에 넘어온 경우. 브라우저가 전체 화면은 풀기 때문에 단추로 다시 켠다.
  if (new URLSearchParams(location.search).has('big')) {
    history.replaceState(null, '', location.pathname + location.hash);
    const target = scenes.find((s) => `#${s.id}` === location.hash) ?? scenes[0];
    requestAnimationFrame(() => enter({ fullscreen: false, scene: target }));
  }

  return { toc, tools: [qrBtn, bigBtn] };
}
