// concepts.js — '핵심 개념' 버튼들. 누르면 버튼 바로 위에 팝오버가 열린다.
// 위쪽 자리가 모자라면(맨 위 메뉴 밑에 가려지면) 버튼 아래에 열고, 화면 옆으로 넘치면 안쪽으로 당긴다.
// 내용은 index.html의 .concept-pop 안에 있으므로 글 수정은 HTML에서 하면 된다.

// 위에 열었을 때 메뉴에 가려지고 아래가 더 넓으면 아래로 연다.
// top·bottom: 버튼의 화면 자리, height: 팝오버 높이
export function opensBelow({ top, bottom, height, navBottom, viewHeight, gap = 14 }) {
  const above = top - gap - navBottom;
  const below = viewHeight - bottom - gap;
  return above < height && below > above;
}

// 화면 왼쪽·오른쪽으로 넘치는 만큼 안쪽으로 당길 px (오른쪽으로 옮기면 +)
export function shiftInside({ left, right, viewWidth, margin = 12 }) {
  if (left < margin) return margin - left;
  if (right > viewWidth - margin) return viewWidth - margin - right;
  return 0;
}

export function initConcepts(root) {
  const items = [...root.querySelectorAll('.concept')];

  function closeAll() {
    items.forEach((item) => {
      item.querySelector('.concept-pop').hidden = true;
      const btn = item.querySelector('.concept-btn');
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  items.forEach((item) => {
    const btn = item.querySelector('.concept-btn');
    const pop = item.querySelector('.concept-pop');

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const opening = pop.hidden;
      closeAll();
      if (opening) {
        pop.classList.remove('below');
        pop.style.setProperty('--pop-shift', '0px');
        pop.hidden = false;
        const { top, bottom } = btn.getBoundingClientRect();
        const nav = document.querySelector('.site-nav')?.getBoundingClientRect();
        pop.classList.toggle('below', opensBelow({
          top, bottom,
          height: pop.offsetHeight,
          navBottom: Math.max(0, nav?.bottom ?? 0),
          viewHeight: window.innerHeight,
        }));
        const { left, right } = pop.getBoundingClientRect();
        const shift = shiftInside({ left, right, viewWidth: document.documentElement.clientWidth });
        pop.style.setProperty('--pop-shift', `${shift}px`);
        btn.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });

    // 팝오버 내부 클릭으로는 닫히지 않게
    pop.addEventListener('click', (e) => e.stopPropagation());
  });

  // 바깥을 클릭하면 닫힘
  document.addEventListener('click', closeAll);
}
