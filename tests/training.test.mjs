// training.test.mjs — '학습의 비밀' 문구 검증.
// 브라우저 없이 실행: node tests/training.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sim = readFileSync(new URL('../js/training/dialSim.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../training.html', import.meta.url), 'utf8');

// 1) 지금 모델의 파라미터 수는 공개되지 않았다. 카드는 "1조 개가 넘는 것으로 추정"이라고 쓰므로,
//    시뮬레이터 설명이 "수조 개"를 사실처럼 쓰면 같은 페이지 안에서 말이 어긋난다.
assert.ok(!sim.includes('수조 개'), 'dialSim.js가 "수조 개"를 사실처럼 씀(카드는 추정이라고 함)');
assert.ok(html.includes('것으로 추정돼요'), '파라미터 카드의 추정 표현이 사라짐');

// 2) 교안(just-genai 02-8)의 요점: 대화 중 다이얼은 잠겨 있고, 학습은 별도 공정이며,
//    대화는 다음 모델의 재료가 될 수 있다. 학습 모드 설명에서 세 번째가 빠지지 않게 한다.
assert.ok(sim.includes('다음 버전의 모델'), '학습 모드 설명에 "고친 다이얼이 다음 버전의 모델"이 없음');
assert.ok(sim.includes('재료로 쓰일 수는 있어도'), '학습 모드 설명에 "대화가 재료로 쓰일 수 있다"가 없음');
assert.ok(sim.includes('절대 일어나지 않아요'), '학습 모드 설명에 "내 대화창에서는 일어나지 않는다"가 없음');

console.log('학습의 비밀: 모든 테스트 통과');
