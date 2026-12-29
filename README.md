# Rivals Deck

MLB 라이벌 선수 라인업을 구성하고 덱 점수와 스킬 조합을 비교하는 React·TypeScript 웹 앱입니다. 라이벌 시리즈 덱 구성 화면은 `/rivals-series/`에서 열 수 있습니다.

## 로컬 개발

저장소 루트에서 Node.js 22, npm, Python 3.12를 사용합니다. 로컬 테스트에서는 운영용 환경변수를 설정하지 않고 가상 덱을 사용합니다.

```bash
npm ci --no-audit --no-fund
VITE_DEVELOPMENT_SANDBOX=1 WEB_PORT=5177 npm run dev -- --strictPort
```

브라우저에서 `http://127.0.0.1:5177/`을 엽니다. 확인 후 Ctrl+C로 종료합니다. 브라우저 저장소에 예제 덱이 남을 수 있으므로 테스트용 프로필을 사용하세요.

## 검증

다음 명령은 각각 계산과 접근 제어, 로컬 PGlite DB, 가상 문의와 관리자 답변, 타입 검사와 Vite 빌드, Python 수집기를 검증합니다. Python 검사에는 Pillow가 필요합니다.

```bash
npm test
npm run test:db
node scripts/database/verify-inquiries.cjs
npm run build
python3 -m unittest discover -s scripts/imports -p 'test_*.py'
```

브라우저 검사는 위 개발 서버를 실행한 상태에서 다른 터미널로 진행합니다. Node에서 `playwright`를 불러올 수 있어야 합니다. Linux 기본 브라우저 경로는 `/usr/bin/chromium`입니다.

```bash
NOV18_URL=http://127.0.0.1:5177 node scripts/browser/verify-nov18-browser.cjs
SERIES_TEST_URL=http://127.0.0.1:5177/rivals-series/ node scripts/browser/verify-rivals-series-browser.cjs
```

## 선수 미페

벌크 릴리버 카드 150건 중 119건은 한글 이름과 소속 구단으로 연결됩니다. 2026년 12월 29일 기준 [구단별 사진 후보 수집 목록](scripts/fixtures/bulk-reliever-photo-queue.json)에 나머지 31건을 정리했습니다. 사진 출처, 라이선스와 실제 유니폼을 확인한 후 등록하세요.

- [미페 제작과 사진 수집 절차](docs/portrait-workshop.md)
- [스킬 확률과 시뮬레이터](docs/skill-simulator.md)
- [파일 배치 및 검증 규칙](AGENTS.md)
