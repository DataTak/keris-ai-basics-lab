# 인공지능의 이해 · 웹 실습

KERIS 초등 AI·정보 지식역량 기초 A · 모듈1 「인공지능의 이해」 연수용 웹 실습입니다.

| 차시 | 페이지 | 내용 |
|---|---|---|
| 3차시 | `search.html` | 탐색 실험실: 트리 BFS·DFS 방문 순서, 미로에서 BFS·DFS·휴리스틱 비교 |
| 4차시 | `chatbot.html` | 규칙 기반 고민 상담 챗봇 만들기와 갤러리 (LLM·API 없이 키워드 규칙만 사용) |
| 5차시 | `nextword.html` | 다음 단어 고르기: 선택 제출, 우리 반 분포, 우리 반 데이터로 글 생성 |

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
