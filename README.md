# llmplay — AI는 어떻게 다음 단어를 맞출까?

> 서비스 주소: https://llmplay.weniv.co.kr (`main`에 push하면 GitHub Pages로 바로 반영)

중학생·고등학생·대학생 비전공자를 위한 **LLM(거대 언어 모델) 원리 시각화 시뮬레이션**입니다.
문장이 토큰으로 잘리고 → 숫자로 바뀌고 → 신경망(수많은 다이얼)을 통과해 → 다음 단어가
**확률로 예측**되고 → 하나가 뽑혀 문장에 붙는 과정을 애니메이션으로 보여줍니다.
위니브 교안(위니버시티 교재)이 수업 중에 이 페이지들을 엽니다.

순수 HTML/CSS/JavaScript(ES 모듈)로만 만들어져 빌드 과정 없이 GitHub Pages에 바로 배포됩니다.

시뮬레이션은 **원리를 보여 주는 모형**입니다. 지금 모델은 시연 속 실수(세종대왕 스마트폰,
strawberry, 큰 수 곱셈)를 그대로 하지 않으므로, 환각·계산·토큰 페이지에는 오늘 모델에 그대로
물어본 결과를 보여 주는 **'지금 AI에게 그대로 물어보면?'** 구역이 붙어 있습니다. 글을 고칠 때도
"한 번에 뽑으면 이렇게 되고, 지금 모델은 이런 요령으로 돌아간다. 원리는 같다"의 꼴을 지킵니다.

## 프로젝트 배경과 목표

- **목표**: 텍스트가 입력되면 엄청나게 많은 계산을 거쳐 다음 단어가 **확률로 예측**되는
  과정을 시각적으로 보여 줘서, 비전공 학생들이 LLM의 작동 원리를 쉽게 이해하게 한다.
- **대상**: 중학생, 고등학생, 대학생 비전공자. 전문 용어와 수식 없이 눈으로 따라갈 수
  있어야 한다.
- **차별점**: [Transformer Explainer](https://poloclub.github.io/transformer-explainer/)
  같은 전문가용 시각화는 학생들에게 너무 어렵다. 이 프로젝트는 정확한 내부 구조 대신
  **직관적인 비유**(다이얼 = 파라미터, 룰렛 = 샘플링)로 원리만 전달한다.
- **화면 모티프**: 유튜브 LLM 해설 영상들의 한 장면 —
  왼쪽에 입력 문장, 가운데에 다이얼이 가득한 신경망 판들의 스택, 오른쪽에 다음 단어
  후보의 확률 막대가 나란히 놓인 구성.

## 페이지 소개

### 수업할 때 쓰는 공용 기능 (모든 페이지)

- **크게 보기**(메뉴 단추 또는 `F` 키): 한 구역씩 화면에 꽉 차게 키웁니다. 위 막대의 번호나
  `PageDown`·`PageUp`(발표용 리모컨)으로 구역을 넘기고, 마지막 구역에서는 다음 페이지로 이어집니다.
  주소 끝에 `?big`을 붙이면 처음부터 크게 열립니다(예: `/tokens.html?big#korean`).
- **학생 QR**: 학생이 휴대폰으로 같은 페이지를 열 수 있게 큰 QR과 주소를 띄웁니다.
- **이 페이지 차례**와 이전·다음 페이지 화살표. 구역 주소(`/models.html#price`)로 바로 들어올 수도 있습니다.
- **키보드**: `→` 다음 단계, `←` 이전 단계(크게 볼 때 `Space` 재생). 고른 재생 속도는 다른 페이지에서도 이어집니다.

동작은 `js/ui/classroom.js`, 모양은 `css/classroom.css`에 있습니다. 구역 이름은 HTML의
`<section id="…" data-toc="…">`가 정하고, 크게 보기에서 뺄 구역에는 `data-big="no"`를 붙입니다.
페이지를 새로 만들면 `assets/qr/<페이지>.svg`도 만들어야 합니다(`node tests/classroom.test.mjs`가 확인합니다).

### 단어 맞히기 (`index.html`)

메인 시뮬레이터입니다.

```
[입력 문장]        [인공 신경망]         [다음 단어 확률]
오늘 점심 뭐    →  다이얼 판 스택      →  떡볶이  ████████ 42%
먹을까?             (계산 애니메이션)      김치찌개 ██ 20%
____                                       비빔밥  █ 14% …
```

단어 하나를 만들 때마다 5단계(토큰화 → 숫자 변환 → 신경망 계산 → 확률 계산 → 단어 뽑기)가
관련 패널 위의 설명 팝업과 함께 진행되고, 뽑힌 단어를 붙인 뒤 문장이 끝날 때까지 반복됩니다.
온도 슬라이더로 "안정적 ↔ 창의적" 차이를 실시간으로 체험할 수 있습니다.

기본 시나리오는 AI와 대화하는 상황("오늘 점심 뭐 먹을까?" → "떡볶이 드세요")이고,
드롭다운에서 영화 명대사("싸늘하다, 가슴에 비수가 날아와…"), 속담, 지식 문답,
이야기 만들기를 골라 볼 수 있습니다. 문장 추가는 `js/data/scenarios.js`에서 합니다.

시뮬레이터 아래 **'같은 질문을 스무 번 하면?'**은 고른 문장과 온도로 문장을 처음부터 끝까지 스무 번
이어 쓰고 같은 답끼리 셉니다(`js/ui/repeatView.js`, 계산은 `js/core/model.js`의 `generateOnce`·`sampleMany`,
엔진과 같은 규칙). 첫 단어를 굵게 보여 룰렛이 단어마다 돌아 어느 단어에서든 갈린다는 것(첫 단어가 같아도
뒤에서 갈린 답이 함께 보임)을, 온도 0.2·1.0·2.0 빠른 고르기(위 슬라이더를 같이 움직임)로 온도가 답의 갈래 수를
바꾼다는 것을 보여 줍니다.

### 토큰의 비밀 (`tokens.html`)

**"AI가 글자를 읽는다"는 착각**을 푸는 페이지입니다. 문장을 직접 입력해
토큰 조각과 어휘표 번호로 잘리는 것을 보는 놀이터, "strawberry의 r 개수"를
틀리는 이유(사람은 글자 10개를 보지만 AI는 번호 3개를 받음), 같은 뜻인데
한국어가 영어보다 토큰을 더 쓰는 비교를 담았습니다. 토크나이저는 실제 BPE가
아니라 `js/tokens/tokenizer.js`의 규칙 기반 교육용 모형입니다.
strawberry 실험 아래 '지금 AI에게 그대로 물어보면?' 표는 지금 모델이 strawberry는 생각 없이
토큰 3개로 맞히고, 흔히 묻지 않는 긴 단어의 글자 세기는 보이지 않는 생각에 수백 토큰을 쓴 뒤 맞힌다는
실측값입니다(`js/tokens/measured.js`의 `ASKED_NOW`, 테스트가 '만든 토큰' 범위를 잰 값과 대조).
한국어·영어 모형 막대 아래에는 실제 토크나이저(tiktoken cl100k_base·o200k_base)로 같은 뜻 문장 여섯 쌍을
잰 합계(98 대 51, 65 대 51)가 붙어 있습니다(`js/tokens/measured.js`).

### 환각의 비밀 (`hallucination.html`)

**"확신 있게 말하면 사실"이라는 착각**을 푸는 페이지입니다. 진짜 질문
("세종대왕이 만든 문자는?")과 세상에 없는 것을 묻는 질문("세종대왕이 만든
스마트폰 이름은?")을 같은 확률 기계에 동시에 넣습니다. 두 쪽 모두 확률
막대가 당당하게 움직이고, "그런 건 없어요"의 확률은 6%뿐이라 기계는 대부분
그럴듯한 이름과 가짜 연도를 지어냅니다. 끝나면 두 답의 평균 확신도가 거의
같았다는 평결이 나옵니다. 시나리오는 `js/hallucination/data.js`에서 수정합니다.

시뮬레이터 아래 **'자료를 붙여서 물으면?'**은 같은 '스마트폰' 질문을 질문만 보낼 때와 자료 두 줄·"없으면 없다고"
부탁을 붙여 보낼 때의 첫 단어 후보를 바꿔 보고(정직한 후보 6% → 80%, 교육용 모형 값), 스무 번 물어
정직한 답 수를 셉니다(`GROUNDED`). 지어내는 후보를 남겨 두어 "줄지만 없어지지는 않는다"를 보입니다
(Anthropic 공식 문서 Reduce hallucinations를 따름).

아래 '지금 AI에게 그대로 물어보면?'은 세 칸입니다. ① 달라진 것: 시뮬레이션의 질문을 지금 Claude
모델에 그대로 물으면 "없다"고 답한다(`ASKED_NOW`, 인용마다 어느 모델의 문장인지 밝힘). ② 그대로인 것:
Artificial Analysis AA-Omniscience의 정답 비율·환각률을 100문제 기준 막대로(`KNOWLEDGE_NOW`).
③ 그럴듯한 숫자: 같은 질문(한글날이 공휴일이 아니었던 기간)을 세 번 물어 두 번 틀린 실제 답(`SUBTLE_NOW`).

### 계산의 비밀 (`calc.html`)

**"AI는 계산기"라는 착각**을 푸는 페이지입니다. 훈련 데이터에 수없이 나온
계산("12 + 34 =")과 세상에 없는 계산("48,372 × 2,917 =")을 같은 확률 기계에
동시에 넣습니다. 왼쪽은 정답 후보의 확률이 88%라 사실상 암기로 맞히고,
오른쪽은 자릿수 느낌만 그럴듯한 숫자 조각들이 확률로 뽑혀 당당하게
틀립니다(어떤 경로로도 정답 141,101,124는 나오지 않음). "계산기가
필요해요"의 확률은 6%뿐입니다. 아래에는 숫자 앞에 자리를 하나씩 붙일 때마다
자릿수 묶음과 토큰 묶음이 어긋나는 것을 보는 실험(`js/calc/digits.js`)이
있습니다. 시나리오는 `js/calc/data.js`에서 수정합니다.
그 아래 **'풀이를 한 줄씩 적으면?'**은 같은 곱셈을 '한 줄 적기'로 여섯 줄(자리별로 나누기 → 부분곱 넷 → 더하기)
적어 가며 정답에 닿는 구역입니다(`STEPWISE`, 테스트가 줄마다 BigInt로 검산).
'지금 AI에게 그대로 물어보면?' 표는 지금 모델이 12 + 34는 토큰 3개로, 큰 곱셈은 보이지 않는 풀이를
수백~수천 토큰 적은 뒤 맞힌다는 실측값입니다(`js/calc/data.js`의 `ASKED_NOW`, 테스트가 정답 표시를 실제 계산으로 검산하고
'만든 토큰' 범위를 잰 값과 대조). 표 아래 출처 줄에는 다음 날 같은 조건으로 다시 물었을 때 한 번 틀린 기록(`recheck`,
테스트가 정말 틀린 답인지 검산)도 적어, 늘 맞히는 것은 아니라는 것과 검산하는 이유를 실제 값으로 보입니다.

### 프롬프트의 비밀 (`prompt.html`)

**"AI가 내 마음을 읽는다"는 착각**을 푸는 페이지입니다. 세 개의 데모가 있습니다.

1. **같은 질문, 다른 앞글**: "사과에 대해 알려줘." 앞에 붙이는 글(아이폰 고민,
   과수원 일기, 친구와 싸움)만 바꾸면 답이 향할 방향의 확률 막대가 실시간으로
   재배치되는 것을 보여 주고, 룰렛으로 실제 답을 뽑아 볼 수 있습니다.
2. **숨은 쪽지(시스템 프롬프트)**: 챗봇이 매번 몰래 붙이는 쪽지를 바꾸면 같은
   질문에도 전혀 다른 답(해적 말투, 1학년 선생님 등)이 나오는 것을 보여 줍니다.
3. **프롬프트 조립하기**: 상황·역할·조건·예시 재료를 하나씩 켜고 끄면서 답이
   갈라지는 갈래 지도(`branchMap.js`)와 원하는 답이 나올 확률 게이지
   (`buildSim.js`)가 변하는 것을 봅니다.

데이터는 `js/prompt/data.js`에서만 수정하면 됩니다.

### 대화의 비밀 (`context.html`)

**"AI와 대화하고 있다"는 착각**을 푸는 시뮬레이션입니다. AI는 아무것도
기억하지 않아서 매 턴 지금까지의 대화 **전체를 통째로** 다시 전송받습니다.
왼쪽에 사용자가 보는 채팅 화면, 오른쪽에 실제로 전송되는 '묶음'을 나란히
보여 주고, 각본이 진행될수록 토큰 게이지와 "AI의 집중력" 게이지가 변합니다.
누적 토큰이 **1만을 넘으면** "요약만 들고 새 대화를 시작하는 게 유리하다"는
배너가 떠서 직접 체험할 수 있습니다. 시뮬레이터 아래에는 이 현상을 실제로
측정한 NoLiMa 벤치마크 그래프(출처: arXiv:2502.05167, 2025년 초 연구)와, 지금 공식 문서의
context rot 설명을 함께 보여 줍니다. 핵심 개념의 '창이 100만 토큰인데 왜 1만에서 경고할까?'가
1만 토큰 선이 교육용으로 작게 잡은 선임을 밝힙니다.

각본(대화 내용·토큰 수)은 `js/context/data.js`에서만 수정하면 됩니다.
토큰 수는 실제 토크나이저 계산이 아니라 교육용 연출 숫자이고, 교안 캡처와 묶여 있어 바꾸지 않습니다.

### 학습의 비밀 (`training.html`)

**"AI가 내 대화를 학습한다"는 착각**을 푸는 시뮬레이션입니다. 학습이란
다이얼(파라미터)을 수정하는 별도의 공정임을 보여 줍니다. "대화할 때(추론)"
모드에서는 토큰이 흘러가도 다이얼이 고정이고, "학습할 때(훈련)"
모드에서만 다이얼이 움직입니다. 다이얼이 추상적으로 느껴지지 않도록,
다이얼을 클릭하면 돋보기 카드에 그 다이얼이 품은 수식 속 숫자
(`출력 = 입력 × +0.483 + …`)가 보이고, 훈련 모드에서는 이 숫자가
실시간으로 고쳐지는 모습이 나타납니다. 핵심 개념에서 메모리·지난 대화 검색은 적어 둔 내용을
새 묶음에 다시 넣는 장치이고, 내 대화가 다음 모델의 훈련 재료가 될 수는 있다(설정에서 정함)는 점을 다룹니다.

### 이미지·음성의 비밀 (`multimodal.html`)

**"AI가 사진을 보고 소리를 듣는다"는 착각**을 푸는 페이지입니다. 언어 모델은
글자(토큰)만 읽는 뇌라서, 사진과 소리는 **눈·귀·손 역할을 하는 전용 모델**이 먼저
숫자로 바꿔 줘야 하고 그 과정에서 정보가 흐려집니다. index.html처럼 세 패널
(`내가 보낸 것 → 전용 모델 → 언어 모델`) 위에 단계 설명 말풍선이 뜨고,
"자동 재생 / 한 단계씩" 버튼으로 눈으로만 따라갑니다. 파일 업로드는 없습니다.

1. **사진을 보내면**: 사진은 언어 모델 문 앞에서 막히고, 눈 모델이 8×8 조각으로 잘라
   숫자 묶음으로 바꿔 전달합니다. 조각보다 작은 OPEN 글씨는 뭉개집니다.
2. **목소리를 보내면**: 비꼬는 "정말~ 잘했네"가 받아쓰기를 거치며 말투를 잃고,
   언어 모델은 칭찬으로 알아듣습니다.
3. **사진을 고쳐 달라고 하면**: 언어 모델은 주문서만 쓰고, 이미지 생성 모델이
   새로 그려서 지붕 말고 문·창문·표지판 글자까지 바뀝니다.
4. **같은 정보, 사진 vs 글**: 표 캡처는 작은 숫자가 조각 안에서 뭉개지기 쉽고 토큰을
   수십 배 쓰며, 글은 정확합니다.

데모 아래에 '그래서 어떻게 할까요?'(플랫폼 고를 때 확인할 것, AI에게 정보 줄 때는 글로),
핵심 개념 팝오버, 근거로 삼은 공식 문서 목록(확인일 2026-11-10)이 이어집니다.
수업 흐름과 확인 질문은 [장 구성안](docs/multimodal-chapter.md)에 있습니다.
조각 64개·숫자 3개는 교육용 모형이며 답변도 미리 써 둔 예시입니다.
검증은 `node tests/multimodal.test.mjs`로 실행합니다.

### 모델의 비밀 (`models.html`)

**"AI는 다 똑같다"는 착각**을 푸는 페이지입니다. 다섯 개의 데모가 있습니다
(2026-12-24 기준 Claude Haiku 5.5 · Sonnet 5.6 · Opus 5.6 · Fable 5.2).

1. **크기가 다른 모델들**: 모델을 고르면 다이얼 판이 그 크기만큼 채워지고,
   "다이얼 10배마다 점수도 10배?"의 기대 직선과 실제로는 완만해지는 성능
   곡선을 대비해 보여 줍니다.
2. **가격 비교**: 모델별 입력/출력 토큰 가격을 세로 막대로 비교합니다(가장 싼 모델과 가장 비싼 모델 80배).
3. **성능과 속도**: 성능 지수 막대와, 실제로 잰 출력 속도로 1초 동안 토큰을
   만드는 경주 애니메이션으로 "작은 모델이 빠른 이유"를 보여 줍니다.
   지수와 속도는 [Artificial Analysis](https://artificialanalysis.ai/ko)에서 가져오며,
   페이지 끝에서 다른 회사 모델과 직접 비교해 보도록 안내합니다. 지금 점수 1등은
   가장 비싼 모델이 아니라 값이 그 절반인 Opus 5.6이라, "값이 곧 순위는 아니다"를 지금 숫자로 보여 줍니다.
4. **같은 모델도 '노력'에 따라 달라져요**: 노력(낮음·중간·높음·엑스트라·최대) 다섯 단계마다
   성능 지수와 과제 하나에 쓴 토큰을 막대로 보여 주고, 1등 모델을 가볍게 쓴 것과 더 싼 모델을 끝까지
   밀어붙인 것의 과제당 값을 견줍니다. 고를 것은 모델 하나가 아니라 모델과 노력의 조합입니다.
5. **작업에 맞는 모델 고르기**: 작업(맞춤법 고치기 ~ 긴 자동화 작업)을
   고르면 모델별 1,000회 비용과 "충분한 성능 중 가장 저렴한" 추천이 나옵니다.

모델 가격·성능 지수·속도·노력 단계·작업 목록은 `js/models/data.js`에서만 수정하면 됩니다.
페이지 문구 속 숫자(가격 차이 배수, 점수 범위, 확인일 등)는 `js/models/logic.js`가
데이터에서 계산해 `data-fill` 자리에 채웁니다. 다만 스크립트가 돌기 전 화면과 검색 엔진을 위해
HTML에도 같은 글자를 미리 적어 두므로, 데이터를 바꾸면 그 글자도 맞춰야 합니다.
`node tests/models.test.mjs`가 `data-fill` 자리에 적힌 글자가 데이터와 같은지까지 대조하고,
"1등은 가장 비싼 모델이 아니다", "값 차이가 점수 차이보다 훨씬 크다" 같은 문구 속 주장과 작업별 추천 순서가 여전히 맞는지 확인합니다.
다이얼 수는 실제 파라미터 수가 아니라 상대 크기만 나타내는 교육용 어림값입니다.

### 에이전트의 비밀 (`agent.html`)

**"AI의 시대에서 Agent의 시대로"**를 눈으로 보는 페이지입니다. 묻고 답하던 AI가
이제 직접 일합니다. "모아줘" 한 줄에 흩어진 파일을 찾아 모으고, "만들어줘" 한 줄에
제안서·견적서·발표 자료·대본·카드뉴스가 파일로 나오는 흐름을, index.html처럼 세 패널
위에 단계 설명 말풍선을 띄워 보여 줍니다. 파일 업로드·다운로드는 없습니다.

1. **명령 두 줄: 모아줘, 만들어줘**: 바탕화면·다운로드·메일 첨부에 흩어진 파일 6개가
   "모아줘" 한 줄에 폴더로 날아가 모이고(사람이 끌어다 놓지 않습니다), 질문지에서
   "이 제안서를 기반으로 제주 AX 교육 자료 만들어줘"를 고르면 Skill이 켜지며
   결과물이 나옵니다. 질문지의 다른 칩을 누르면 나오는 결과물이 바뀝니다.
2. **프롬프트만 vs Skill과 함께**: 같은 명령 한 줄인데, 지난 견적서 5개를
   첨부해야 하는 쪽과 규칙이 폴더에 적혀 있어 되묻기까지 하는 쪽을 나란히 둡니다.
3. **제안서 하나가 넷으로**: 견적서·발표 자료·대본·카드뉴스가 모두 제안서의
   내용을 형식만 바꾼 결과임을 보여 줍니다.

세 패널은 높이가 고정이고 내용이 길어지면 패널 안에서 굴러가므로 조작부가 아래로
밀리지 않습니다(조작부는 시뮬레이터를 보는 동안 화면 아래에 붙어 있습니다). 단계마다
새로 나타난 요소(`data-fresh`)가 보이도록 패널 안을 굴려 주고, '이전으로' 버튼과
키보드 ←/→로 앞뒤 단계를 오갈 수 있습니다. 결과물 그림을 누르면 실제 파일(PDF·HTML·Excel)이
열리고, '실제 파일을 열어 보세요' 섹션에서 여섯 가지를 한꺼번에 볼 수 있습니다.

데모 카드 아래 **'Agent 안에서는 무슨 일이 벌어질까요?'**(`js/agent/loop.js`)는 데모 1의
"모아줘"를 안에서 봅니다. 단추를 누를 때마다 한 바퀴씩 ① 모델이 쓴 글(도구 호출문) → ② Agent
프로그램이 실제로 실행 → ③ 결과를 묶음에 붙여 다시 보냄이 쌓이고, 호출문이 없는 글이 나오면 끝납니다.
메일 첨부는 MCP로 연결한 도구로 찾고, 이름만 비슷한 파일은 열어 보고 뺍니다. 오른쪽에는 바퀴마다
처음부터 전부 다시 보내는 묶음과 토큰 합계가 보입니다. 바퀴와 토큰 어림값은 `js/agent/data.js`의
`AGENT_LOOP`에 있습니다.

그 아래로 '무엇이 달라졌나요'(AI의 시대 vs Agent의 시대: 파일·규칙·결과·단계가
누구 손에 있는지), '그때와 지금'(같은 결과물에 걸리던 시간 비교), 'Skill이 뭔가요'
(폴더 구조와 만들기 전 세 가지 질문, 위니브가 쓰는 Skill 아홉 가지), 핵심 개념
팝오버(맥락, Agent, 도구 호출, MCP, Skill, 파이프라인, 사람의 일)가 이어집니다. 사람의 일은
"만들고 점검하는 일은 Agent에게, 사람은 무엇을 만들지 정하고 결과를 써 보고 판단한다"로 씁니다.
결과물 그림 여섯 장은 위니브 전자책 『에센셜 Claude Skill』
2장의 공개 샘플 화면이고(`assets/agent/`), 작업 기록과 걸린 시간은 흐름을 보여
주기 위한 예시입니다. 검증은 `node tests/agent.test.mjs`로 실행합니다.

### 사용 통계 (`usage.html`)

전 세계 사람들이 AI를 실제로 어떻게 쓰는지 보는 페이지입니다. 클릭할 수 있는
세계 지도(전체 사용량/인구 대비 토글, 나라별 상세)와 한국 vs 세계 비교(용도·
협업 방식 차트, 인기 요청 TOP 5)를 담았습니다. 데이터는 Anthropic Economic
Index의 일주일 스냅숏(2025년 11월 13~20일, Claude.ai Free·Pro·Max 대화 약 100만 건)이며
`js/usage/data.js`에서 관리합니다. 그 뒤에 나온 보고서(2026년 11월 기준 가장 최근은 2026년 6월 보고서)로
바꾸는 일은 이 숫자와 캡처를 쓰는 교재와 같은 날 하기로 하고 아직 하지 않았습니다.
`tests/usage.test.mjs`가 비율 합과 교재가 인용하는 숫자(미국 22%, 한국 3.1% 다섯 번째 등)를 지킵니다.
`js/usage/data.js`를 만든 스크립트는 이 저장소에 없습니다(원자료는
[Hugging Face Anthropic/EconomicIndex](https://huggingface.co/datasets/Anthropic/EconomicIndex)의 `aei_raw_claude_ai_<기간>.csv`).

## 로컬에서 실행하기

ES 모듈을 쓰기 때문에 파일을 더블클릭(`file://`)하면 안 되고, 간단한 로컬 서버가 필요합니다.

```powershell
# 방법 1: Python
python -m http.server 8000

# 방법 2: Node
npx serve .
```

그다음 브라우저에서 `http://localhost:8000` 접속. (VS Code의 Live Server 확장도 좋습니다.)

## 배포

GitHub Pages가 `main` 브랜치의 `/ (root)`를 그대로 내보내고, `CNAME`이 주소를
`llmplay.weniv.co.kr`로 묶습니다. 빌드·환경 변수가 없어서 **`main`에 push하는 순간 1~2분 안에 운영**입니다.

- 작업은 브랜치(또는 worktree)에서 하고, 테스트와 화면 확인을 마친 뒤 `main`에 합칩니다.
- 교안이 수업 중에 이 페이지들을 열므로 **수업 시간에는 push하지 않습니다.**
- 되돌릴 때는 `git revert` 후 push합니다(강제 push 하지 않음).

## 폴더 구조

```
index.html              단어 맞히기 뼈대
tokens.html             토큰의 비밀 뼈대
hallucination.html      환각의 비밀 뼈대
calc.html               계산의 비밀 뼈대
prompt.html             프롬프트의 비밀 뼈대
context.html            대화의 비밀 뼈대
training.html           학습의 비밀 뼈대
multimodal.html         이미지·음성의 비밀 뼈대
models.html             모델의 비밀 뼈대
agent.html              에이전트의 비밀 뼈대
usage.html              사용 통계 뼈대
assets/
  weniv-logo.svg        상단 내비게이션의 위니브 로고
  favicon.svg           브라우저 탭 아이콘 (위니브 심볼)
  og-image.png          링크 공유 미리보기 이미지
  nolima-benchmark.png  NoLiMa 벤치마크 그래프 (대화의 비밀 연구 근거)
  world-map.svg         세계 지도 (사용 통계)
  agent/*.webp          위니브 결과물 화면 사진 6장 + 휴대폰 화면 ('에이전트의 비밀')
  agent/files/          위니브 결과물 실제 파일 10개 (제안서·발표 자료·대본 PDF/HTML, 대시보드·카드뉴스 HTML, 견적서 PDF/xlsx, 약 12MB)
css/
  base.css              색상 변수(Tailwind 팔레트 기준 라이트 테마), 리셋, 폰트
  layout.css            페이지 큰 틀(내비게이션, 3단 배치, 반응형)
  components.css        토큰 칩, 확률 막대, 버튼, 선 아이콘(.ic)·파일 배지(.file-badge) 등 부품
  tokens.css            '토큰의 비밀' 페이지 전용 스타일
  twin.css              트윈 시뮬레이터 스타일 ('환각의 비밀'·'계산의 비밀' 공용)
  now.css               '지금 AI에게 그대로 물어보면?' 구역 ('토큰'·'환각'·'계산' 공용)
  repeat.css            '단어 맞히기'의 '같은 질문을 스무 번 하면?' 구역
  ground.css            '환각의 비밀'의 '자료를 붙여서 물으면?' 구역
  calc.css              '계산의 비밀' 페이지 전용 스타일
  prompt.css            '프롬프트의 비밀' 페이지 전용 스타일
  context.css           '대화의 비밀' 페이지 전용 스타일
  training.css          '학습의 비밀' 페이지 전용 스타일
  multimodal.css        '이미지·음성의 비밀' 페이지 전용 스타일
  models.css            '모델의 비밀' 페이지 전용 스타일
  agent.css             '에이전트의 비밀' 페이지 전용 스타일
  usage.css             '사용 통계' 페이지 전용 스타일
js/
  app.js                첫 페이지 시작점 — 엔진과 UI를 연결
  nav.js                상단 내비게이션(페이지 드롭다운) — 전 페이지 공용
  ui/classroom.js       크게 보기 · 학생 QR · 이 페이지 차례 · 키보드 — 전 페이지 공용
  config.js             단계 시간, 캔버스 설정 등 상수
  utils.js              공용 도우미 함수 (요소 만들기, 숫자 쓰기, 조사 고르기 josa)
  data/scenarios.js     예시 문장(확률표) 데이터 — 문장 추가는 여기서
  core/model.js         장난감 언어 모델(확률 계산·온도·샘플링, 문장 한 번 끝까지 쓰기·여러 번 뽑아 세기)
  core/stepPlayer.js    단계 재생 상태 기계 (reset/step/done, next/prev) — 단계 재생 페이지 공용
  core/engine.js        생성 단계 상태 기계(이벤트 발행)
  ui/textView.js        입력 문장·토큰·벡터 패널
  ui/networkView.js     신경망 캔버스 애니메이션
  ui/probView.js        확률 막대·룰렛 연출
  ui/explainView.js     단계별 설명 팝업(관련 패널 위에 표시)
  ui/concepts.js        핵심 개념 버튼·팝오버 (여러 페이지 공용)
  ui/typeFx.js          타자 효과와 연출 취소 (여러 페이지 공용)
  ui/controls.js        버튼·슬라이더 조작부
  ui/repeatView.js      '같은 질문을 스무 번 하면?' — 같은 문장을 스무 번 이어 써서 같은 답끼리 세기
  ui/twinSim.js         두 질문 동시 재생 연출 ('환각의 비밀'·'계산의 비밀' 공용)
  ui/nowTable.js        '지금 AI에게 그대로 물어보면?' 표 (여러 페이지 공용)
  ui/icons.js           선 아이콘(Heroicons, 선 굵기 1.8)과 파일 확장자 배지 — 화면에 이모지 대신 씀
  tokens/app.js         토큰의 비밀 시작점
  tokens/tokenizer.js   규칙 기반 교육용 토크나이저 (순수 함수)
  tokens/measured.js    실제 토크나이저로 잰 한국어·영어 토큰 수(tiktoken, 같은 뜻 여섯 쌍)·지금 모델에 물어본 결과(ASKED_NOW)
  hallucination/app.js  환각의 비밀 시작점
  hallucination/data.js 진짜/가짜 질문 확률표 + 자료를 붙인 질문(GROUNDED) + 지금 모델에 물어본 결과·지식 문제 성적
  calc/app.js           계산의 비밀 시작점
  calc/data.js          쉬운/어려운 계산 확률표 + 지금 모델에 물어본 결과
  calc/digits.js        자릿수 묶음 vs 토큰 묶음 어긋남 실험
  prompt/app.js         프롬프트의 비밀 시작점
  prompt/data.js        앞글 변형·방향 확률·숨은 쪽지·조립 재료 — 시나리오 수정은 여기서
  prompt/promptSim.js   같은 질문, 다른 앞글 연출 (확률 재배치 + 룰렛)
  prompt/hiddenNoteSim.js  숨은 쪽지(시스템 프롬프트) 연출
  prompt/branchMap.js   프롬프트 조립하기 — 답이 갈라지는 갈래 지도
  prompt/buildSim.js    프롬프트 조립하기 — 재료 토글과 확률 게이지
  context/app.js        대화의 비밀 시작점
  context/data.js       대화 각본·토큰 수·집중력 곡선 — 각본 수정은 여기서
  context/chatSim.js    채팅 화면 ↔ 전송 묶음 ↔ 게이지 연출
  training/app.js       학습의 비밀 시작점
  training/dialSim.js   학습 vs 추론 다이얼 비교 + 수식 돋보기
  multimodal/app.js     이미지·음성의 비밀 시작점 (조작부·말풍선 연결)
  multimodal/scenarios.js 데모 4개의 단계 설명과 세 패널 그리기 — 문구 수정은 여기서
  multimodal/draw.js    집 그림·격자·모자이크·파형·표 캡처 캔버스 그리기
  multimodal/fx.js      흐린 그림이 또렷해지는 생성 연출
  multimodal/model.js   조각 평균 색, 시간 조각 세기, 목소리 모형 (순수 함수)
  models/app.js         모델의 비밀 시작점
  models/logic.js       비용·추천·문구 숫자 계산 (DOM 없음, 테스트에서도 사용)
  models/data.js        모델 가격·성능 지수·속도·노력 단계·작업 목록 — 갱신은 여기서
  agent/app.js          에이전트의 비밀 시작점 (조작부·말풍선·패널 안 굴리기·아래쪽 읽을거리)
  agent/data.js         파일·질문지·결과물(실제 파일 목록)·그때와 지금·안에서 보는 반복(AGENT_LOOP)
  agent/parts.js        책상·폴더·질문지·Skill 카드 같은 화면 부품
  agent/scenarios.js    데모 3개의 단계 설명과 세 패널 그리기
  agent/loop.js         'Agent 안에서는 무슨 일이 벌어질까요?' — 도구 호출의 반복과 묶음
  usage/app.js          사용 통계 시작점
  usage/data.js         나라별 사용 통계 (Anthropic Economic Index 스냅숏)
tests/
  smoke.test.mjs        엔진·데이터 검증 (node tests/smoke.test.mjs)
  tokens.test.mjs       토크나이저·지금 모델 답의 토큰 범위 검증 (node tests/tokens.test.mjs)
  hallucination.test.mjs 환각 시나리오·지금 모델 결과 검증 (node tests/hallucination.test.mjs)
  calc.test.mjs         계산 시나리오·지금 모델 답의 정답 검산·토큰 범위 (node tests/calc.test.mjs)
  _tokenRange.mjs       '만든 토큰' 글자가 잰 값(measured)을 모두 담는지 보는 도우미 (calc·tokens 테스트가 씀)
  prompt.test.mjs       프롬프트 시나리오 검증 (node tests/prompt.test.mjs)
  context.test.mjs      대화 각본 검증 (node tests/context.test.mjs)
  multimodal.test.mjs   조각 계산·목소리 모형·시나리오 구조 검증 (node tests/multimodal.test.mjs)
  agent.test.mjs        결과물 그림·질문지·각본 구조·단계 재생기·도구 호출 반복·화면 이모지(화면 파일 전체) 검증 (node tests/agent.test.mjs)
  models.test.mjs       모델 데이터 순서·노력 단계·추천 결과·문구 속 주장·HTML에 미리 적은 숫자 검증 (node tests/models.test.mjs)
  repeat.test.mjs       스무 번 이어 쓰기가 엔진과 같은 규칙인지, 온도별 갈래 수 (node tests/repeat.test.mjs)
  training.test.mjs     학습의 비밀 문구(추정치 표현, 다음 모델의 재료) (node tests/training.test.mjs)
  usage.test.mjs        사용 통계 비율 합·교재가 인용하는 숫자·최근 보고서 안내 (node tests/usage.test.mjs)
docs/
  multimodal-chapter.md 이미지·음성의 비밀 수업 흐름·확인 질문·교사용 주의
```

### 설계 원칙 (유지보수 가이드)

- **엔진과 화면의 분리**: `core/engine.js`는 DOM을 전혀 모릅니다. 단계가 진행될 때마다
  `reset` / `stage` / `done` 이벤트만 발행하고, `ui/` 모듈들이 각자 구독해서 그립니다.
  → 화면 하나를 고쳐도 다른 부분이 깨지지 않습니다.
- **데이터와 코드의 분리**: 각 페이지의 시나리오·통계·가격 데이터는 그 페이지 폴더의
  `data.js`에 모여 있습니다. 내용을 바꿀 때 코드는 건드릴 필요가 없습니다.
- **새 예시 문장 추가**: `js/data/scenarios.js`에 같은 형식으로 항목을 하나 추가하면 끝.
- **속도·크기 조절**: 애니메이션 시간, 다이얼 개수 등은 전부 `js/config.js`에 있습니다.
- **화면에 이모지를 쓰지 않습니다**: 파일 종류는 확장자 글자 배지, 폴더·위치·그림·소리 같은 뜻은
  `js/ui/icons.js`의 선 아이콘으로 씁니다. ✓ ✗ 같은 글자 기호는 괜찮습니다. `tests/agent.test.mjs`가
  에이전트·이미지 페이지 파일을 검사합니다. (`assets/agent/files/`는 위니브가 실제로 만든 결과물 원본이라 손대지 않습니다.)

### 시간이 지나면 낡는 데이터와 갱신 방법

실제 세상의 숫자라 모델이 바뀌면 다시 확인해야 합니다. 넣는 날 다시 읽고, 화면에 적힌 확인일도 함께 고칩니다.

| 파일 | 무엇 | 다시 확인하는 곳 |
|---|---|---|
| `js/models/data.js` | 가격, 상대 속도 등급 | Anthropic 공식 문서 [Models overview](https://platform.claude.com/docs/en/about-claude/models/overview) · [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| `js/models/data.js` | 성능 지수, 출력 속도, 노력 단계별 점수·시험 토큰 | [Artificial Analysis](https://artificialanalysis.ai) 모델별 페이지 `/models/<모델 ID>`(최대 노력). 노력 단계는 주소 끝에 `-low` `-medium` `-high` `-xhigh`. 페이지 글의 "scores N on the Artificial Analysis Intelligence Index", "it generated N M tokens", Output Speed. 값은 날마다 조금씩 움직입니다 |
| `js/hallucination/data.js` `KNOWLEDGE_NOW` | 지식 문제 정답 비율·환각률 | [AA-Omniscience](https://artificialanalysis.ai/evaluations/omniscience) (`accuracy`, `hallucinationRate`) |
| `js/hallucination/data.js` `ASKED_NOW`·`SUBTLE_NOW`, `js/calc/data.js` `ASKED_NOW`, `js/tokens/measured.js` `ASKED_NOW` | 지금 모델에 그대로 물어본 답과 만든 토큰 수 | 아래 '다시 묻는 법' |
| `multimodal.html`, `docs/multimodal-chapter.md` | 이미지·음성 근거 문서 확인일 | Claude Vision, OpenAI 이미지·음성 문서 |
| `context.html` | context rot 공식 문서 확인일 | [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) |
| `js/tokens/measured.js` | 실제 토크나이저로 잰 한국어·영어 토큰 수 | tiktoken으로 다시 잼(문장 여섯 쌍은 파일 안). 교재 just-genai 02-3 그래프와 같은 측정 |
| `js/usage/data.js`, `usage.html` | 주간 사용 통계 스냅숏, '가장 최근 보고서' 안내 | [Economic Index](https://www.anthropic.com/economic-index) (교재 숫자·캡처와 같은 날 바꿈) |

**다시 묻는 법** (모델이 바뀌었을 때): Claude Code CLI로 도구 없이, 기본 노력으로 묻고 JSON을 남깁니다.
`usage.output_tokens`에 화면에 보이지 않는 생각 토큰까지 들어 있습니다. 같은 질문도 물을 때마다 답과
토큰 수가 달라지므로(같은 12자리 곱셈이 1,507~2,839개로 두 배 가까이 갈렸습니다) 다섯 번쯤 묻습니다.
잰 값은 그 줄의 `measured`에 모두 남기고, 화면의 범위('1,500~3,000개', '200개 안팎')는 그 값을 모두 담게 적습니다.
`calc.test.mjs`·`tokens.test.mjs`가 범위가 잰 값을 모두 담는지, 지나치게 넓지 않은지 검사합니다(`tests/_tokenRange.mjs`).
원문(JSON)은 따로 보관합니다.

```bash
claude -p --model claude-haiku-5-5 --tools "" --strict-mcp-config --setting-sources "" \
  --system-prompt "You are a helpful assistant." --output-format json "48,372 × 2,917 = ? 답만 숫자로."
```

받은 답을 화면에 인용할 때는 그대로 옮기고 어느 모델의 문장인지 적습니다.
`calc.test.mjs`는 '정답' 표시를 실제 계산으로 검산하고, `hallucination.test.mjs`는 정리 문구 속 주장이
데이터와 맞는지 검사합니다.

## 테스트

```powershell
node tests/smoke.test.mjs
node tests/tokens.test.mjs
node tests/hallucination.test.mjs
node tests/calc.test.mjs
node tests/prompt.test.mjs
node tests/context.test.mjs
node tests/multimodal.test.mjs
node tests/agent.test.mjs
node tests/models.test.mjs
node tests/repeat.test.mjs
node tests/training.test.mjs
node tests/usage.test.mjs
node tests/classroom.test.mjs
```

한꺼번에: `node --test tests/*.test.mjs`

모든 시나리오가 무한 루프 없이 끝나는지, 확률 합이 1인지, 온도 효과가 올바른지,
토크나이저가 strawberry를 st/raw/berry로 자르고 한국어에 토큰을 더 쓰는지,
환각 시나리오의 두 질문이 비슷한 확신도로 끝나는지, 계산 시나리오에서 쉬운
계산은 정답이 압도적 1등이고 어려운 계산은 어떤 경로로도 정답이 나오지 않는지,
프롬프트 앞글이 의도한 방향을 압도적 1등으로 밀어 올리는지, 대화 각본의 토큰
수가 매 턴 늘어나 1만 토큰 경고선을 넘는지, 이미지·음성 데모의 조각 평균 색이
공간을 보존하고 다시 그린 집이 지붕 말고도 여러 곳 달라지는지, 에이전트 데모가
가리키는 결과물 그림 파일이 실제로 있고 각본이 왼쪽에서 시작해 오른쪽에서
끝나는지, 도구 호출 반복이 호출문 없는 답으로 끝나고 묶음이 바퀴마다 커지는지,
모델의 비밀 데이터가 페이지 문구와 어긋나지 않는지, '지금 AI에게 그대로 물어보면?'의
정답 표시와 정리 문구가 데이터와 맞는지 검사합니다.

한 번에 돌리기(Git Bash): `for t in tests/*.test.mjs; do node $t || echo "실패: $t"; done`
