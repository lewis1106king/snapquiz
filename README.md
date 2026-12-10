# 찍퀴

교과서나 필기 사진을 올리면, AI가 객관식·OX·빈칸 문제를 만들어 주는 모바일 공부 앱이에요.

**SnapQuiz** turns a photo of your notes into a short quiz. It is a portfolio project for a high-school AI developer application: multimodal generation, a server-only API key, a demo mode that always works, and a mobile UI shaped by Toss TDS, Duolingo’s quiz flow, and Pretendard.

[![CI](https://github.com/lewis1106king/snapquiz/actions/workflows/ci.yml/badge.svg)](https://github.com/lewis1106king/snapquiz/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

![예시 페이지로 퀴즈를 푸는 흐름](docs/demo.gif)

라이브 데모: `https://snapquiz-xxx.vercel.app` (배포 후 이 주소를 바꿔 주세요)

키가 없어도 **예시 페이지로 체험하기**로 홈에서 오답 노트까지 전부 해볼 수 있어요.

| 홈                   | 퀴즈 피드백            | 오답 노트                     |
| -------------------- | ---------------------- | ----------------------------- |
| ![홈](docs/home.png) | ![퀴즈](docs/quiz.png) | ![오답 노트](docs/review.png) |

데스크톱에서는 앱 카드가 가운데 놓여요.

![데스크톱 홈](docs/hero.png)

## 주요 기능

| 기능                 | 설명                                                                                |
| -------------------- | ----------------------------------------------------------------------------------- |
| 사진에서 문제 만들기 | 카메라나 앨범의 사진을 읽고 객관식, OX, 빈칸 문제를 만들어요                        |
| 자르기와 용량 줄이기 | 필요한 부분만 사각형으로 자르고, 긴 변 1536px·WebP로 다시 인코딩해요. EXIF는 빠져요 |
| 생성 대기            | 스피너 대신 "읽고 있어요 → 찾고 있어요 → 만들고 있어요"로 상태를 알려요             |
| 미리보기             | 만든 문제를 펼쳐 보고, 어색한 문제는 빼요                                           |
| 퀴즈                 | 하단 확인, 정답·오답 시트, 진행 바. 숫자 키와 Enter로도 풀 수 있어요                |
| 결과                 | 점수, 걸린 시간, 유형별 정답률. 틀린 문제만 다시 풀 수 있어요                       |
| 오답 노트            | 내가 고른 답, 정답, 해설, 사진에서 나온 문장                                        |
| 데모 모드            | 키가 없거나 호출이 실패하면 검토해 둔 예시 문제로 이어서 풀 수 있어요               |
| 최근 퀴즈            | 이 브라우저에만 결과를 남겨요. 사진은 저장하지 않아요                               |

## 어떻게 만들었나

### 구조

```mermaid
flowchart LR
  home[홈] --> crop[확인·자르기]
  crop --> wait[생성 중]
  wait --> preview[미리보기]
  preview --> quiz[퀴즈]
  quiz --> result[결과]
  result --> review[오답 노트]
  wait --> api["POST /api/generate"]
  api --> gemini[Gemini Flash]
  api --> demo[예시 문제]
```

`app/`은 라우트만 두고, 화면은 `features/`, 채점·스키마·저장은 `lib/`에 두었어요.

API 키는 서버 Route Handler에서만 읽어요. `lib/ai/provider.ts`에 `server-only`를 넣어서 클라이언트 번들이 이 파일을 가져가면 빌드가 실패해요. 환경 변수 이름도 `NEXT_PUBLIC_`을 붙이지 않아요.

```text
브라우저  --이미지(메모리)-->  /api/generate  --키-->  Gemini
                ^                      |
                |                      +-- 실패·키 없음·한도 --> 예시 JSON
                +-------- 퀴즈 JSON ---+
```

사진은 요청을 처리한 뒤 서버에 남기지 않아요. 클라이언트도 퀴즈 결과만 `localStorage`에 저장해요.

### 기술 선택

| 선택                         | 이유                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------- |
| Next.js 16 App Router        | 키를 숨길 서버가 필요해서요. 정적 호스팅만으로는 키를 지킬 수 없어요         |
| TypeScript strict            | 문제 JSON과 화면 상태가 어긋나지 않게 하려고요                               |
| Tailwind CSS v4              | 색, 글자, 간격, 모션을 CSS 변수 한곳에서 관리하려고요                        |
| Motion                       | 문제 전환과 결과 링만 짧게 움직이고, `prefers-reduced-motion`을 존중하려고요 |
| Zod                          | 요청 본문과 AI 응답을 같은 기준으로 검증하려고요                             |
| Vercel AI SDK + Gemini Flash | 이미지와 구조화 JSON을 한 호출로 받고, 모델을 환경 변수로 바꿀 수 있어요     |
| Vitest + Playwright + axe    | 채점·폴백은 단위 테스트로, 데모 흐름과 접근성은 스모크 테스트로 확인해요     |

Gemini에 보내는 스키마는 유니온 대신 평평한 객체예요. 제공자가 복잡한 스키마를 거절하면, 앱 안의 `Quiz` 스키마로 다시 검증하고 실패하면 데모로 넘어가요.

### 데모 모드

다음이면 예시 문제를 돌려줘요.

1. `GOOGLE_GENERATIVE_AI_API_KEY`가 없을 때
2. 예시 페이지로 체험하기를 눌렀을 때
3. 호출이 실패했을 때 (한도, 시간 초과, 스키마 불일치)
4. 같은 IP에서 분당 5번을 넘겼을 때

화면에는 "지금은 예시 문제로 보여 드려요"만 띄우고, 퀴즈는 막히지 않아요. 예시 이미지는 직접 쓴 학습 노트이고, 문제의 근거 문장도 그 노트에 있어요.

무료 티어에서는 입력 내용이 모델 개선에 쓰일 수 있어요. 이름이나 연락처가 보이게 찍지 말아 주세요. 앱 안에도 같은 안내가 있어요.

### 디자인

차분한 집중을 목표로 했어요. 토스의 여백과 그레이, 애플의 짧은 모션, 듀오링고의 친절한 피드백을 가져오고 로고나 그림은 복제하지 않았어요.

- 색: [TDS 컬러](https://tossmini-docs.toss.im/tds-mobile/foundation/colors/)의 grey / blue / green / red
- 글자: [TDS 타이포그래피](https://tossmini-docs.toss.im/tds-mobile/foundation/typography/) 스케일, [Pretendard Variable](https://github.com/orioncactus/pretendard) 다이나믹 서브셋
- 문구: [토스 UX 라이팅](https://developers-apps-in-toss.toss.im/design/consumer-ux-guide)의 해요체
- 대기 화면: [인터랙션은 상태 전달](https://toss.tech/article/interaction)
- 퀴즈: Duolingo·Quizlet식 진행 바, 하단 확인, 옅은 틴트의 정답·오답 시트
- 모션: [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion). 반복 동작은 100–200ms, 결과 화면만 조금 더 길어요
- 간격: [Geist](https://vercel.com/geist/colors)와 Linear처럼 4px 단계
- 터치: [WCAG 2.2 Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)에 맞춰 버튼과 보기는 48px 이상

버튼에 흰 글자를 올릴 때는 TDS blue500(`#3182f6`) 대신 blue700(`#1b64da`)을 써요. blue500 위 흰 글자는 대비가 4.5:1에 조금 못 미쳐서요. 진행 바의 브랜드 색과 포커스 링도 같은 이유로 진한 파랑을 써요. 캡션은 grey500 대신 grey600(`#6b7684`)이에요.

## 문제와 해결

| 문제                                           | 해결                                                                                               |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 손글씨·흐린 사진은 인식이 불안정해요           | 흐리면 미리 알리고, 글자를 못 읽으면 "다시 찍어 주세요"로 돌려요. 서버 실패는 예시 문제로 이어가요 |
| 휴대폰 사진은 용량이 크고 EXIF에 위치가 남아요 | 브라우저 캔버스로 방향 보정, 축소, 재인코딩을 해서 위치 정보를 버려요                              |
| 심사 환경에 API 키가 없을 수 있어요            | 데모 모드가 기본 경로예요. 키는 선택 사항이에요                                                    |
| 모델이 이상한 문제를 넣을 수 있어요            | 풀기 전에 카드를 펼쳐 보고 뺄 수 있어요                                                            |
| 파란 버튼의 흰 글자가 대비 기준에 걸려요       | 글자가 올라가는 면만 TDS blue700으로 올렸어요                                                      |

## 로컬에서 실행

Node.js 22 이상이 필요해요.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

`.env.local`의 키는 비워 두어도 돼요. 키를 넣으려면 [Google AI Studio](https://aistudio.google.com/)에서 발급받고, 값만 채우면 돼요. 모델은 `GEMINI_MODEL`로 바꿀 수 있고 기본값은 `gemini-3.8-flash`예요.

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

## 배포

Vercel에 이 저장소를 연결하면 추가 설정 없이 배포돼요. 환경 변수는 `GOOGLE_GENERATIVE_AI_API_KEY` 하나면 되고, 없어도 데모로 동작해요.

## 앞으로

- 다크 모드
- 원근 보정 자르기
- 플래시카드 모드

## 라이선스

[MIT](LICENSE)

글꼴 [Pretendard](https://github.com/orioncactus/pretendard)는 SIL Open Font License예요.
