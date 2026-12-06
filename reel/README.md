# 🧰 선생님 도구상자 소개 릴스

인스타그램 릴스·유튜브 쇼츠용 세로 영상(1080×1920, 30fps, 46.5초).

## 완성본 (`video/`)
| 파일 | 용도 |
|------|------|
| `선생님도구상자_소개릴스.mp4` | 자체 배경음악 포함본 (직접 합성한 음원이라 저작권 걱정 없음) |
| `선생님도구상자_소개릴스_무음.mp4` | 인스타 앱에서 유행 음원을 직접 얹을 때 사용 |
| `커버_썸네일.jpg` | 릴스 커버 이미지 |
| `업로드용_캡션.txt` | 본문·해시태그 |

## 장면 구성
훅(0~3초) → 11개 도구 한눈에 → 도구 7종 소개 → 보상 게임 4종 → 4가지 약속 → 마무리

## 다시 만들기 (리눅스·맥)
```bash
cd reel
npm i pretendard@1.3.9 playwright   # 글꼴 + 브라우저 자동화
mkdir -p frames && node render.js    # 프레임 1395장 렌더링
python3 bgm.py                       # 배경음악 bgm.wav 합성
ffmpeg -framerate 30 -i frames/f%05d.jpg -i bgm.wav -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -shortest out.mp4
```
문구·순서는 `reel.html` 의 `toolScene(...)` 부분에서 고친다. 화면 캡처는 `shots/`.
