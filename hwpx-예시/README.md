# hwpx 스킬 사용 예시

## 이렇게 요청하면 됨
- ○○ 사업 추진계획 공문을 hwpx로 만들어줘
- 6학년 현장체험학습 가정통신문을 한글 파일로 만들어줘
- 이 hwp 파일 내용 읽어서 요약해줘
- 첨부한 한글 양식에 내용 채워줘
- 연구학교 운영 계획서를 hwpx로 만들어줘

## 이 폴더의 파일
| 파일 | 설명 |
|---|---|
| `사업추진계획-공문.hwpx` | 스킬로 만든 공문. 한글에서 더블클릭해 열면 됨 |
| `사업추진계획-공문-백업.docx` | 같은 내용의 Word 백업본 (hwpx가 안 열릴 때 사용) |
| `미리보기.png` | 백업본을 그림으로 찍은 미리보기 |
| `미리보기-kordoc렌더.png` | kordoc 으로 hwpx 원본을 직접 렌더한 미리보기 (한컴 없이) |
| `사업추진계획-공문.json` | Claude가 만든 공문 명세 (내용을 고칠 때 이 파일을 수정) |
| `quality.json` | 자동 검사 결과 (구조·내용 누락 검사 통과) |

## 다시 만드는 명령
```
pip install python-hwpx lxml jsonschema Pillow
python .claude/skills/hwpx/scripts/one_shot.py hwpx-예시/사업추진계획-공문.json --report hwpx-예시/quality.json
```

## kordoc 으로 미리보기 만드는 명령
```
kordoc render hwpx-예시/사업추진계획-공문.hwpx --format png --max-width 800 -o hwpx-예시/미리보기-kordoc렌더.png
```

## 주의
- ○○ 부분은 자리표시임. 실제 기관명·사업명·예산으로 바꿔야 함.
- 한컴 열림 검사는 Windows+한컴오피스에서만 가능함. 리눅스 클라우드에서는 건너뜀.
