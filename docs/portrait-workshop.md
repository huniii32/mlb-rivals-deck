# 선수 미페 제작

관리자 화면의 **선수 미페 → 등급별 선수 명단**에서 이름과 구단으로 카드를 찾는다. 각 카드의 **제작 정보**를 열면 작업에 사용할 카드 ID와 검수한 사진의 출처가 나온다.

구단 미페는 선수·구단별로, WBC 미페는 선수·대표팀별로 한 장을 만든다. 정면 상반신을 기준으로 같은 팀의 모든 연도와 카드 등급에 동일한 모자와 상의를 합성한다. 등급별 색상은 사이트의 카드 배경에서 적용한다. 콜로라도는 검은 CR 모자와 흰색 핀스트라이프 상의를 사용한다. HOF는 선수와 선택 구단별로 제작한 별도 원화를 사용한다.

다음 선수를 제작할 때는 작업 보관함의 `미페-구단별-공통유니폼-원본.zip`에 있는 구단·대표팀 원본과 합성 도구를 사용한다. 선수의 얼굴 일러스트를 준비한 뒤 압축 파일의 `다음 선수 추가.txt`에 따라 합성하고, 같은 팀의 기존 카드와 나란히 놓아 모자 위치와 얼굴 경계를 확인한다.

공식 확률표가 바뀌면 새 워크북 주소로 명단을 갱신한다. 라이브·시즌·스페셜 카드는 등급별 팩과 구단 선택팩을 대조한다. FA와 WBC 프라임의 구단은 대응하는 등급의 구단 선택팩에서 같은 영문·한글 표기와 연도를 찾아 연결한다. 모먼트의 구단·엠블렘과 슈프림의 구단·테마 명단은 조합표와 대조하고, HOF는 차수별 공식 공지에 나온 선택 구단을 사용한다.

시그니처 블랙·FA 시그니처 블랙·WBC 시그니처 블랙은 시그니처 명단과 포지션 선택팩을 블랙 영입 개방 공지와 대조한 후보다. 현재 확인한 SP·DH·LF·CF·RF·SS·RP 중에만 해당하는 항목을 보존한다. 같은 이름과 연도의 원문 행이 여러 개면 후보 산출에서 제외한다. 게임 도감에서 개별 카드의 영입 여부를 확인한 뒤 제작한다.

```sh
python scripts/import_portrait_roster.py --book "$BOOK_URL"
```

미페 도구는 Python 3와 Pillow를 사용한다. 준비 단계에서 선수·구단·연도와 사진 출처, 촬영자와 이용 조건을 기록한다. 아래 예시는 저장소에 있는 오타니의 2024년 다저스 사진을 사용한다.

```sh
job=$(python scripts/portrait_workshop.py prepare \
  --card b08b00cdbe094dd7 --team LAD --mlbam 660271 --subject "Shohei Ohtani" \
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

구단 미페는 실명으로 확인한 선수와 구단의 조합당 원화 한 장을 제작한다. 같은 구단의 시즌·포지션·FA·블랙·프라임·임팩트는 원화를 공유한다. WBC는 선수와 출전 대표팀 조합으로 묶는다. 약칭이 같은 두 선수는 시즌 기록과 선수 ID로 구분한다.

사진을 고를 때는 해당 유니폼을 입고 대표 동작을 하는 전신 컷을 먼저 찾는다. 카드 크기에서도 자세가 읽히고 모자부터 신발, 배트나 글러브까지 보이는 컷을 선택한다. 전신 컷을 구하기 어려우면 유니폼과 양팔, 허리까지 보이는 상반신 컷도 사용한다. 얼굴이 작게 보이면 프로필 사진을 보조 자료로 쓴다. 선수는 경기 중 집중한 표정으로 그린다. 시그니처 배경은 은은한 가장자리 광택만 사용하고 손글씨나 사인 장식은 제외한다.

작업을 준비할 때 MLB 선수 정보의 투구 손과 타석을 각각 조회해 작업 파일과 생성 지시문에 저장한다. 동명이인은 목록의 `mlbam`이나 명령의 `--mlbam`에 선수 ID를 지정한다. 수비 그림에서는 공을 쥔 손과 반대편 글러브를 확인하고, 타격 그림에서는 그립과 앞쪽 어깨를 확인한다. 양타자는 선수 정보에 양타를 유지하고 그린 쪽 타석을 검수한다.

구단 원화는 200장씩 검수해 관리자 화면의 **선수 미페 → 시그니처 → 제작 묶음**에 등록한다. 원본 WebP는 `public/media/signature/<차수>/`에, 해당 묶음의 선수 정보와 사진 출처는 `src/data/signaturePortraits/<차수>.json`에 둔다. 다음 묶음을 정할 때는 기존 시안과 등록된 모든 묶음의 MLB 선수 ID·구단 조합을 제외한다. `npm test`에서 구단별 공식 명단, 투타, 중복, 파일 존재 여부를 확인한다.

### 사진 후보 일괄 수집

공식 명단의 카드 ID, 구단 코드, 선수의 영문 전체 이름과 구단 검색어를 작업 목록에 넣는다. 같은 이름으로 다른 구단에서 뛴 선수는 구단별로 행을 나눈다. 아래 목록에는 클리블랜드의 밥 펠러와 양키스의 베이브 루스가 들어 있다. Linux 작업 서버에서 다음 명령으로 실행한다.

```sh
mkdir -p /tmp/rivals-photos
nohup python -u scripts/collect_portrait_photos.py scripts/fixtures/portrait-photo-queue.json \
  --directory /tmp/rivals-photos > /tmp/rivals-photos/worker.log 2>&1 &
```

각 폴더의 `photos.json`에 Wikimedia Commons의 파일명, 원문 링크, 촬영자, 라이선스와 설명이 저장된다. 검색 결과 중 PD·CC0·CC BY·CC BY-SA 이미지 최대 8건을 기록하고 상위 3건을 내려받는다. 원문에서 선수와 당시 유니폼, 라이선스를 확인하고 사용할 파일명을 목록의 `photo`에, 대표 동작을 `pose`에 적는다. 같은 명령을 다시 실행하면 이미 받은 파일을 재사용하고 선택한 사진으로 생성 작업을 준비한다. 예시의 펠러는 사진을 지정했고 루스는 후보 수집까지만 진행한다.

환경변수 `OPENAI_API_KEY`를 설정하고 `--max-renders 2`를 추가하면 한 번 실행하는 동안 최대 두 건을 Images API로 그린다. 결과는 각 작업 폴더의 `candidate.png`에서 검수한다. 이미 결과가 있는 작업은 건너뛴다. 카드에 반영할 때는 위의 `approve`를 사용한다. 공개 시 원본의 저작자 표시와 동일조건변경허락 등 개별 라이선스를 따른다.
