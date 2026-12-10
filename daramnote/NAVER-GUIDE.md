# 네이버 서치어드바이저 등록 안내 (다람노트)

> 네이버 화면의 메뉴 이름은 바뀔 수 있음. 아래 이름이 조금 달라도 같은 기능을 찾으면 됨.

## 0. 미리 준비된 것 (워커에 반영됨)

| 항목 | 주소 | 상태 |
|---|---|---|
| 사이트맵 | `https://daramnote.com/sitemap.xml` | 128개 주소 |
| RSS | `https://daramnote.com/rss.xml` | 활용 가이드 10편 |
| robots.txt | `https://daramnote.com/robots.txt` | 네이버 로봇(Yeti) 수집 허용, `/admin`·`/api/`만 막음 |
| 확인 파일 | `naver……html` | **코드 배포 없이** 파일 이름만 KV에 넣으면 바로 응답함 |

## 1. 사이트 등록 (선생님이 하실 일, 5분)

1. 네이버 서치어드바이저 접속 → 네이버 아이디로 로그인
2. **웹마스터 도구** → **사이트 등록**에 `https://daramnote.com` 입력
3. 소유 확인 방법에서 **HTML 파일 업로드**를 고름
4. 네이버가 주는 파일 이름을 확인함. `naver`로 시작하고 `.html`로 끝나는 이름임 (예: `naver1a2b3c….html`)
5. **그 파일 이름만 Claude에게 알려 주면 됨.** 파일 자체를 올릴 필요 없음
6. Claude가 "추가 완료"라고 하면 네이버 화면에서 **소유 확인** 버튼을 누름

### Claude가 하는 일 (참고)
- Cloudflare KV `NOTE` 의 `verify.v1` 키에 파일 이름을 JSON 배열로 저장함
  - 예: `["naver1a2b3c4d5e6f….html"]`
- 워커가 `https://daramnote.com/<파일 이름>` 요청에 `naver-site-verification: <파일 이름>` 을 응답함
- 목록에 없는 이름은 404로 응답하므로 아무 파일이나 열리지 않음

## 2. 소유 확인 뒤 할 일

| 순서 | 메뉴 | 넣을 값 |
|---|---|---|
| ① | 요청 → **사이트맵 제출** | `https://daramnote.com/sitemap.xml` |
| ② | 요청 → **RSS 제출** | `https://daramnote.com/rss.xml` |
| ③ | 요청 → **웹 페이지 수집** | `https://daramnote.com/`, `https://daramnote.com/apps`, `https://daramnote.com/guides` |
| ④ | 검증 → **robots.txt** | 수집 허용으로 나오는지 확인 |

## 3. 기대 일정

- 소유 확인은 버튼을 누르면 바로 끝남.
- 네이버 검색 반영까지는 보통 수일~수주 걸림. 정확한 기간은 네이버가 공개하지 않아 **확실하지 않음.**

## 4. 주의

- 소유 확인 파일은 지우면 안 됨. 나중에 재확인할 때 다시 씀.
- 가이드 글을 새로 쓰거나 고치면 `worker.template.js` 의 `DOC_UPDATED` 날짜를 바꿈. RSS와 사이트맵의 날짜가 함께 바뀜.
