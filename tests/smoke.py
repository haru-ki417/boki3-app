"""スマホ幅のブラウザーで開き、仕訳の入力・穴埋め・模擬試験・範囲・まとめ・電卓・オフライン起動まで通るか確かめる。

使い方: pip install playwright && playwright install chromium
        python3 tests/smoke.py            （CHROME_PATH で使うブラウザーを指定できる）
"""
import functools, http.server, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
url = f"http://localhost:{server.server_address[1]}/"
threading.Thread(target=server.serve_forever, daemon=True).start()

failed = []
def check(cond, msg):
    print(("  OK  " if cond else "  NG  ") + msg)
    if not cond: failed.append(msg)

def fill_je(page, root, ans):
    for side in ("d", "c"):
        rows = f'{root} .jerows[data-side="{side}"] .jerow'
        for i, (a, n) in enumerate(ans[side]):
            if i >= page.locator(rows).count():
                page.click(f'{root} .jerows[data-side="{side}"] + .addrow')
            r = page.locator(rows).nth(i)
            r.locator("select").select_option(a)
            r.locator("input").fill(str(n))

def fill_blanks(page, root, q):
    for i, b in enumerate(q["blanks"]):
        el = page.locator(f'{root} .bl[data-b="{i}"]')
        if b["kind"] == "num": el.fill(str(b["a"]))
        elif b["kind"] == "sel": el.select_option(b["a"])
        else:
            for o in b["a"]: el.locator(".mopt", has_text=o).first.click()

with sync_playwright() as p:
    opts = {"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}
    browser = p.chromium.launch(**opts)
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(url)
    check(page.locator("text=いつ受験しますか").count() == 1, "最初に受験の時期を選ぶ")
    page.click("text=2027年4月以降に受ける")
    check(page.locator(".fbox").count() == 8, "学習ホームに 8 分野が並ぶ")
    check(page.evaluate("GR().every(g=>g.r!=='old') && QR().every(q=>q.r!=='old')"), "新しい範囲では手形の問題が出ない")
    page.evaluate("navigator.serviceWorker.ready"); time.sleep(1)

    # 第1問：正しく入力すると正解、空欄だと不正解
    page.click("text=第1問 仕訳10問")
    q = page.evaluate("set[0]")
    fill_je(page, "#qcard", q["ans"])
    page.click("#sub")
    check(page.locator("#fb b.v").inner_text() == "正解", "仕訳を正しく入力すると正解になる")
    check(page.locator("#fb .jet").count() == 1, "正解の仕訳が表で出る")
    page.click("#nx"); page.click("#sub")
    check(page.locator("#fb b.v").inner_text() == "不正解", "空欄のまま解答すると不正解")
    page.click("#quiz >> text=やめる")

    # 第2問・第3問：穴埋め
    page.click("text=第2問 3問")
    q = page.evaluate("set[0]")
    fill_blanks(page, "#qcard", q)
    page.click("#sub")
    check(page.locator("#fb b.v").inner_text() == "正解", f"第2問（{q['k']}）を正しく埋めると正解")
    page.click("#quiz >> text=やめる")
    # 第2問・第3問のすべての形：正しく埋めると全部正解になる
    for k in page.evaluate("GENS.filter(g=>g.part>=2).map(g=>g.k)"):
        page.evaluate(f"set=[genOne({{pool:GENS.filter(g=>g.k==='{k}')}})];idx=0;correct=0;missed=[];hits=[];backTo='home';go('quiz');render();")
        q = page.evaluate("set[0]")
        fill_blanks(page, "#qcard", q)
        page.click("#sub")
        check(page.locator("#fb b.v").inner_text() == "正解", f"{k} を正しく埋めると全部正解になる")
    page.click("#quiz >> text=やめる")
    page.click("text=第3問 決算1問")
    q = page.evaluate("set[0]")
    check(page.locator("#qcard .tb").count() == 1, "第3問に決算整理前残高試算表が出る")
    for i, b in enumerate(q["blanks"][:-1]): page.locator(f'#qcard .bl[data-b="{i}"]').fill(str(b["a"]))
    page.click("#sub")
    check("正解" in page.locator("#fb b.v").inner_text() and page.locator("#qcard .okb").count() == len(q["blanks"]) - 1, "第3問は部分点で採点し、正誤を色分けする")
    page.click("#quiz >> text=やめる")

    # 知識問題・未回答・間違い・チェック
    page.click("text=知識10問")
    page.click("#qcard .mark")
    check(page.locator("#qcard .mark.on").count() == 1, "☆ でチェックできる")
    page.click("#qcard .choice >> nth=0")
    page.click("#quiz >> text=やめる")
    check(page.evaluate("cntWr(lists({}))") >= 1, "不正解の問題が「間違い」に入る")
    page.click("#home .cnt >> nth=2")
    check(page.locator("#quiz .meta span >> nth=1").inner_text() == "1 / 1", "チェックした問題だけ解ける")
    page.click("#quiz >> text=やめる")

    # 範囲・要点
    page.click(".tab[data-v=topics]")
    check(page.locator(".trow").count() == page.evaluate("TR().length"), "範囲チェックに項目が並ぶ")
    check(page.locator(".trow", has_text="手形").count() == 0, "新しい範囲では手形の項目を出さない")
    page.click(".trow >> nth=3")
    check(page.locator("#topic h3", has_text="要点").count() == 1, "項目を開くと要点が出る")

    # 模擬試験：1問目を入力 → 閉じて再開 → 提出
    page.click(".tab[data-v=mockhome]")
    page.click("text=模擬試験を始める")
    check(page.evaluate("S.cur.qs.length") == 18, "模擬試験は 18 問（第1問15・第2問2・第3問1）")
    q = page.evaluate("S.cur.qs[0]")
    fill_je(page, "#mcard", q["ans"])
    page.click("text=次 →")
    page.reload()
    page.click(".tab[data-v=mockhome]")
    page.click("text=続きから")
    check(page.locator("#mtime").count() == 1 and page.evaluate("S.cur.idx") == 1, "閉じても続きから再開できる")
    q = page.evaluate("S.cur.qs[15]")
    page.click("text=問題の一覧・提出"); page.click(".pal button >> nth=15")
    fill_blanks(page, "#mcard", q)
    page.click("text=問題の一覧・提出")
    page.click("#msub"); page.click("#msub")
    score = int(page.locator("#mock .score").inner_text().replace("点", ""))
    check(score == 13, f"第1問1問（3点）＋第2問1問（10点）で 13 点になる（{score}点）")
    check(page.locator("details.rev").count() == 18, "提出すると 18 問の見直しが出る")

    # まとめ・範囲の切り替え・電卓
    page.click(".tab[data-v=formula]")
    check(page.locator("#formula h3", has_text="勘定科目の5分類").count() == 1, "まとめに勘定科目の5分類が出る")
    page.click("#formula >> text=2027年3月まで")
    check(page.evaluate("RANGE") == "old" and page.evaluate("GR().some(g=>g.r==='old')"), "時期を切り替えると手形の問題が出る")
    page.click(".fab")
    for k in ["1", "2", "0", "0", "0", "0", "0", "×", "3", "%", "×", "9", "÷", "1", "2", "="]:
        page.click(f'#calc [data-k="{k}"]')
    check(page.locator("#cres").inner_text() == "= 27,000", "電卓で 1,200,000×3%×9÷12 が計算できる")
    page.click("#calc >> text=閉じる")

    # 記録の引き継ぎ：コードを作る → 記録を消す → 読み込むと元に戻る（消えた記録を戻せる）
    page.click(".tab[data-v=home]")
    n_st = "Object.keys(JSON.parse(localStorage.getItem('boki3_v1')).st).length"
    saved = page.evaluate(n_st)
    page.click("text=記録の引き継ぎ・控え")
    page.click("#bk")
    code = page.input_value("#bkt")
    check(len(code) > 20, "記録の引き継ぎでコードが作れる")
    page.click("#backup >> text=← 学習へ")
    page.click("text=成績をリセット"); page.click("text=成績をリセット")
    check(page.evaluate(n_st) == 0, "リセットで記録が消える")
    page.click("text=記録の引き継ぎ・控え")
    page.fill("#bkt", "こわれたコード")
    page.click("#rd")
    check("読み込めませんでした" in page.inner_text("#bkm"), "こわれたコードは読み込まない")
    page.fill("#bkt", code)
    page.click("#rd")
    check(page.evaluate(n_st) == 0, "1 回押しただけでは記録を置き換えない")
    page.click("#rd")
    check(saved > 0 and page.evaluate(n_st) == saved, "コードを読み込むと記録が元に戻る")
    page.click(".tab[data-v=home]")

    ctx.set_offline(True)
    server.shutdown()
    page.reload()
    check(page.locator(".fbox").count() == 8, "オフラインでも開ける")
    page.click("text=第1問 仕訳10問")
    check(page.locator("#qcard .jerow").count() >= 6, "オフラインでも仕訳問題が出る")

    check(not errors, "スクリプトのエラーがない" + (f": {errors}" if errors else ""))
    browser.close()

print("\n失敗 %d 件" % len(failed) if failed else "\nすべて OK")
sys.exit(1 if failed else 0)
