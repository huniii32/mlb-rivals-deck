# 웹 저장소 파일 규칙

새 파일을 만들기 전에 같은 기능의 화면, 계산 코드, 입력 데이터와 이를 읽는 곳을 찾는다. 기존 기능 수정은 현재 파일에서 진행하고, 추가 파일은 같은 기능의 폴더와 이름 규칙을 따른다.

| 변경 대상 | 위치 |
|---|---|
| 사용자 화면, 관리자 화면, 공통 계산 | 사용자 화면은 `src/components/`의 관련 기능 폴더, 관리자는 `src/admin/`, 계산·매칭은 `src/lib/` |
| 앱이 직접 읽는 데이터 | `src/data/decks/`, `src/data/skills/`, `src/data/portraits/`, `src/data/rivals-series/`, `src/data/news/` 중 해당 기능 |
| 배포용 선수 이미지 | `public/media/`의 기존 카드·이미지 분류. 해당 미페 목록도 함께 갱신한다. |
| 수집·가공, 빌드, SQL·DB 검증 | 각각 `scripts/imports/`, `scripts/build/`, `scripts/database/` |
| 계산 검증, 브라우저 검증, 테스트 입력 자료 | 각각 `scripts/checks/`, `scripts/browser/`, `scripts/fixtures/` |

- 재생성되는 데이터는 수집기·입력 자료와 함께 확인한다. 사용자 덱의 저장 키, 기존 카드 이름과 미디어 URL을 바꾸는 경우에는 이미 저장된 덱도 확인한다.
- 경로 변경 시 import, 동적 glob, 파일을 읽고 쓰는 스크립트, npm 명령, CI 워크플로와 문서 예시를 검색해 갱신한다. 개인 접속키, 서명키와 수신자 기록은 배포 대상에서 제외한다.
- 변경한 경로에 맞게 검증한다. 계산은 `npm test`, SQL은 `npm run test:db`, 앱 데이터·이미지·화면 경로는 `npm run build`와 해당 화면에서 확인한다. 수집기를 바꿨다면 관련 수집기 테스트와 출력 위치를 확인한다.
