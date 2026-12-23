// '핵심 개념' 팝오버가 메뉴 밑에 가려지지 않게 여는 쪽을 고르는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { opensBelow, shiftInside } from '../js/ui/concepts.js';

const at = (top, height = 230) => opensBelow({ top, bottom: top + 44, height, navBottom: 60, viewHeight: 1000 });

test('위에 자리가 넉넉하면 위로 연다', () => assert.equal(at(500), false));
test('메뉴에 가려질 자리면 아래로 연다', () => assert.equal(at(250), true));
test('아래가 더 좁으면 가려져도 위로 연다', () => assert.equal(at(700, 800), false));

test('화면 옆으로 넘치면 넘친 만큼 안쪽으로 당긴다', () => {
  assert.equal(shiftInside({ left: 400, right: 800, viewWidth: 1280 }), 0);
  assert.equal(shiftInside({ left: -38, right: 362, viewWidth: 1280 }), 50);
  assert.equal(shiftInside({ left: 904, right: 1304, viewWidth: 1280 }), -36);
});
