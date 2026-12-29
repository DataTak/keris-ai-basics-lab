# 인공지능의 이해 · 웹 실습

KERIS 초등 AI·정보 지식역량 기초 A · 모듈1 「인공지능의 이해」 연수용 웹 실습입니다.

| 차시 | 페이지 | 내용 |
|---|---|---|
| 3차시 | `search.html` | 탐색 실험실: 트리 BFS·DFS 방문 순서, 미로에서 BFS·DFS·휴리스틱 비교 |
| 4차시 | `chatbot.html` | 규칙 기반 고민 상담 챗봇 만들기와 갤러리 (LLM·API 없이 키워드 규칙만 사용) |
| 5차시 | `nextword.html` | 다음 단어 고르기: 선택 제출, 우리 반 분포, 우리 반 데이터로 글 생성 |
| 공통 | `humanai.html` | 사람일까, AI일까?: 글쓰기, 맞히기 10문항, 결과 공개 (교수자 화면은 `humanai-teacher.html`) |

## 구성
- 정적 페이지: GitHub Pages
- 저장: Google Apps Script 웹앱 + Google 스프레드시트 (`apps-script/Code.gs`)
- `config.js`의 `API_URL`에 Apps Script 웹앱 주소를 넣는다.
- 데이터는 연수 날짜(한국 시간 기준 오늘)로 구분한다. 다른 날짜를 보려면 주소 뒤에 `?date=YYYY-MM-DD`를 붙인다.

## Apps Script 배포
1. script.google.com에서 새 프로젝트를 만들고 `apps-script/Code.gs` 내용을 붙여 넣는다.
2. `setup` 함수를 한 번 실행해 권한을 승인하면 데이터용 스프레드시트가 만들어진다.
3. 배포 → 새 배포 → 웹 앱, 실행 계정 "나", 액세스 "모든 사용자"로 배포한다.
4. 웹앱 URL을 `config.js`에 넣는다.

### 「사람일까, AI일까?」 추가 설정
1. 같은 Apps Script 프로젝트에 `apps-script/HumanOrAi.gs`를 새 파일로 추가하고, `Code.gs`도 최신 내용으로 바꾼다.
2. AI 글은 정답이 노출되지 않도록 이 저장소에 두지 않는다. `const HOA_AI_TEXTS = [[주제 번호, '글'], ...]` 형식의 비공개 파일 `AiTexts.gs`를 Apps Script에만 추가한다.
3. `setupHoa` 함수를 한 번 실행하고, 실행 로그에 표시되는 교수자 비밀번호를 적어 둔다.
4. 배포 관리 → 수정 → 버전 "새 버전"으로 다시 배포한다. 웹앱 주소는 바뀌지 않는다.
5. AI 글을 바꿀 때는 `AiTexts.gs`를 고친 뒤 `replaceAiTexts` 함수를 한 번 실행한다. 이전 글은 출제에서만 빠진다.
