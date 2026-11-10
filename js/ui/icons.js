// icons.js — 화면에 쓰는 작은 선 아이콘(여러 페이지 공용).
// 위니브 규칙상 화면에 이모지를 쓰지 않는다. 파일 종류는 글자 배지(fileBadge),
// 폴더·위치·그림·소리 같은 뜻은 아래 선 아이콘으로 나타낸다.
// 모양은 Heroicons(MIT, outline 24px)의 경로이고, 선 굵기는 위니브 기준 1.8.
// 색은 글자색(currentColor)을 따른다.

const PATHS = {
  folder: [
    'M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z',
  ],
  pin: [
    'M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    'M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z',
  ],
  photo: [
    'm2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z',
  ],
  sound: [
    'M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z',
  ],
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/** 선 아이콘 하나. icon('folder', 'my-class') → <svg class="ic my-class">… */
export function icon(name, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', `ic${className ? ` ${className}` : ''}`);
  PATHS[name].forEach((d) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });
  return svg;
}

/** 아이콘 이름 목록(테스트용) */
export const ICON_NAMES = Object.keys(PATHS);

/** 파일 이름 → 확장자 글자 배지에 쓸 글자와 종류. '강의_단가표.xlsx' → { text: 'XLSX', kind: 'xlsx' } */
export function fileKind(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  return { text: ext.toUpperCase(), kind: ext };
}

/** 확장자 글자 배지. 색은 css/components.css의 .file-badge-<확장자> */
export function fileBadge(name) {
  const { text, kind } = fileKind(name);
  const badge = document.createElement('span');
  badge.className = `file-badge file-badge-${kind}`;
  badge.textContent = text;
  badge.setAttribute('aria-hidden', 'true');
  return badge;
}
