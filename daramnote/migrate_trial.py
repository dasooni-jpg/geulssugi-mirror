# -*- coding: utf-8 -*-
"""
체험판 앱 추가 + 관리자 세팅이 필요한 앱(다람연산·학급은행·아이디어 보드)을 관리자 전용 탭으로 옮김.
seed.py 와 실제 저장본(KV) 둘 다에 같은 규칙을 적용하려고 함수로 분리함. 여러 번 실행해도 결과가 같음.
"""
TRIALS = [
    # (체험판 id, 원래 앱 id, 이름, 주소, 짧은 주소)
    ("try-math", "daram", "다람연산 체험", "/try/math", "math-demo"),
    ("try-bank", "bank", "학급은행 체험", "/try/bank", "bank-demo"),
    ("try-idea", "idea", "아이디어 체험", "/try/idea", "idea-demo"),
]
ADMIN_TAB = "관리"

def apply(d):
    apps, folders = d["apps"], d["folders"]
    d.setdefault("pageNames", [])
    while len(d["pageNames"]) < len(d["pages"]): d["pageNames"].append(f"{len(d['pageNames'])+1}쪽")
    pa = d.get("pageAdmin") or []
    pa = (pa + [False] * len(d["pages"]))[:len(d["pages"])]
    d["pageAdmin"] = pa
    # 관리자 전용 탭 찾기(없으면 맨 뒤에 만듦)
    if ADMIN_TAB in d["pageNames"]:
        ai = d["pageNames"].index(ADMIN_TAB)
    else:
        d["pages"].append([]); d["pageNames"].append(ADMIN_TAB); d["pageAdmin"].append(True); ai = len(d["pages"]) - 1
    d["pageAdmin"][ai] = True
    admin_page = d["pages"][ai]

    def swap_out(old, new):
        """old 가 놓인 자리에 new 를 넣고, old 는 관리자 탭으로 옮김"""
        for lst in [*d["pages"], d["dock"], *[f["items"] for f in folders.values()]]:
            if lst is admin_page: continue
            if old in lst:
                i = lst.index(old)
                if new in lst: lst.remove(old)
                else: lst[i] = new
        if old not in admin_page: admin_page.append(old)

    for tid, orig, name, url, slug in TRIALS:
        o = apps.get(orig, {})
        if tid not in apps:
            apps[tid] = dict(id=tid, name=name, icon=o.get("icon", "🧪"), color=o.get("color", "gray"),
                             url=url, img=o.get("img", ""), badge="체험", adminOnly=False, slug=slug)
        if orig in apps:
            apps[orig]["adminOnly"] = True
            swap_out(orig, tid)
    # 교사용 폴더도 관리자 탭으로
    if "f-teacher" in folders:
        for lst in [*d["pages"], d["dock"]]:
            if lst is not admin_page and "f-teacher" in lst: lst.remove("f-teacher")
        if "f-teacher" not in admin_page: admin_page.append("f-teacher")
    # 체험판이 아무 데도 없으면(예: 원래 앱이 보관함에 있었음) 첫 탭 끝에 놓음
    placed = set(x for p in d["pages"] for x in p) | set(d["dock"]) | set(x for f in folders.values() for x in f["items"])
    for tid, *_ in TRIALS:
        if tid not in placed: d["pages"][0].append(tid)
    return d
