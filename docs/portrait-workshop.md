# 선수 미페 제작

관리자 화면의 **선수 미페 → 스카우트·팩 선수**에서 이름과 구단으로 카드를 찾는다. 각 카드의 **제작 정보**를 열면 작업에 사용할 카드 ID와 검수한 사진의 출처가 나온다.

공식 확률표가 바뀌면 새 워크북 주소로 명단을 갱신한다. 시그니처팩과 일반 스카우트에 등장하는 카드만 포함하며, 구단은 같은 워크북의 구단 선택 시그니처·라이브·시즌팩과 대조한다. 같은 등급·영문 이름·한글 이름·연도로 여러 행이 나오면 원본 건수와 구단 후보를 보존한다. 구단이나 투타 역할이 모호하면 해당 시즌 자료로 확인한 뒤 사진을 선택한다.

```sh
python scripts/import_portrait_roster.py --book "$BOOK_URL"
```

미페 도구는 Python 3와 Pillow를 사용한다. 준비 단계에서 선수·구단·연도와 사진 출처, 촬영자와 이용 조건을 기록한다. 아래 예시는 저장소에 있는 오타니의 2024년 다저스 사진을 사용한다.

```sh
job=$(python scripts/portrait_workshop.py prepare \
  --card b08b00cdbe094dd7 --team LAD --subject "Shohei Ohtani" \
  --pose "2024 Dodgers left-handed batter, road jersey 17" \
  --source 'https://commons.wikimedia.org/wiki/File:Dodgers_at_Nationals_(53677192000)_(cropped).jpg' \
  --credit 'Joe Glorioso / All-Pro Reels' --license 'CC BY-SA 2.0 · https://creativecommons.org/licenses/by-sa/2.0/' \
  --reference public/media/shohei-ohtani.jpg --directory /tmp/player-portraits)
```

`python scripts/portrait_workshop.py render "$job"`은 셸의 `OPENAI_API_KEY`로 Images API를 호출해 작업 폴더에 `candidate.png`를 만든다. Codex ImageGen으로 작업할 때는 같은 폴더의 `prompt.txt`와 `reference`를 사용하고 다음 명령에 결과 파일을 전달한다. 사진과 그림을 나란히 보며 얼굴, 당시 유니폼, 투타 방향, 배트와 신발이 잘렸는지 확인한다.

```sh
python scripts/portrait_workshop.py approve "$job" --image "$REVIEWED_IMAGE" --note "$REVIEW_NOTE"
```

승인한 그림은 WebP로 저장되며, 관리자 갤러리는 카드 ID와 구단을 기준으로 검수 기록과 연결한다. 검수 완료 목록은 다음 개발 빌드부터 갱신된다.
