// 問題データ・自動出題・採点のテスト
// 使い方: node tests/check.mjs [生成回数]   （既定は 1 パターンあたり 1000 回、第3問は 1/5）
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = p => readFileSync(join(root, p), "utf8");
const RUNS = Number(process.argv[2] || 1000);
let failed = 0;
const ok = (cond, msg) => { if (!cond) { failed++; if (failed < 40) console.error("  NG: " + msg); } };
const section = name => console.log("■ " + name);

// 乱数を固定して、失敗したときに同じ問題を再現できるようにする
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const math = Object.create(Math); math.random = mulberry32(20261205);
const doc = { addEventListener() {} };
const ctx = vm.createContext({ Math: math, console, document: doc, RANGE: "old" });
vm.runInContext(["util", "topics", "journal", "part2", "part3", "questions", "widgets"].map(f => read(`js/${f}.js`)).join("\n") +
  "\n;globalThis.__ = {FIELDS, TOPICS, TOPIC, Q, JG, P2, P3, MG, MOCK, genClosing, isDr, REVENUE, EXPENSE, gradeJE, gradeFill, grade, ACCT_KIND};", ctx);
const X = ctx.__;
new vm.Script(read("js/app.js")); // 画面のコードは文法だけ確かめる

section("分野と項目");
const fids = X.FIELDS.map(f => f.id), tids = X.TOPICS.map(t => t.id);
ok(new Set(fids).size === fids.length && new Set(tids).size === tids.length, "id が重複している");
const ALL = [].concat(X.JG.map(g => ({ ...g, part: 1 })), X.P2.map(g => ({ ...g, part: 2 })), X.P3.map(g => ({ ...g, part: 3 })), X.MG.map(g => ({ ...g, part: 0 })));
ok(new Set(ALL.map(g => g.k)).size === ALL.length, "自動出題の名前が重複している");
for (const range of ["old", "new"]) {
  const inR = x => !x.r || x.r === range;
  for (const t of X.TOPICS.filter(inR)) {
    ok(fids.includes(t.f) && t.n.length > 0, `${t.id}: 分野か要点がない`);
    const n = X.Q.filter(q => q.t === t.id && inR(q)).length + ALL.filter(g => g.t === t.id && inR(g)).length;
    ok(n >= 2, `${range} ${t.id}（${t.name}）: 問題が ${n} 個しかない`);
  }
  const p1Topics = new Set(X.JG.filter(inR).map(g => g.t)).size;
  ok(p1Topics >= X.MOCK.p1, `${range}: 模擬試験の第1問に使う項目が ${p1Topics} 個しかない`);
  ok(X.P2.filter(inR).length >= X.MOCK.p2 && X.P3.filter(inR).length >= 1, `${range}: 第2問・第3問が足りない`);
}
ok(X.MOCK.p1 * X.MOCK.p1pt + X.MOCK.p2 * X.MOCK.p2pt + X.MOCK.p3pt === 100, "模擬試験の配点の合計が 100 点でない");
for (const g of ALL) ok(X.TOPIC[g.t] && (!g.r || g.r === X.TOPIC[g.t].r || !X.TOPIC[g.t].r), `${g.k}: 項目か範囲が合わない`);

section(`知識問題 ${X.Q.length} 問`);
const seen = new Set();
X.Q.forEach((q, i) => {
  const at = `知識問題 ${i + 1}（${q.q.slice(0, 20)}…）`;
  ok(X.TOPIC[q.t] !== undefined, `${at}: 項目がない`);
  ok(q.c.length >= 2 && new Set(q.c).size === q.c.length && q.a === 0, `${at}: 選択肢か正解の番号がおかしい`);
  ok(q.e && q.e.trim(), `${at}: 解説がない`);
  ok(!seen.has(q.q), `${at}: 同じ問題文がある`); seen.add(q.q);
});
// 勘定科目の分類に重複がないか
const kinds = Object.values(X.ACCT_KIND).flat();
ok(new Set(kinds).size === kinds.length, "勘定科目の5分類に重複がある");

section(`第1問 仕訳 ${X.JG.length} パターン × ${RUNS} 回`);
for (const g of X.JG) {
  let bad = 0, ex = "";
  for (let i = 0; i < RUNS; i++) {
    const q = g.fn(), all = q.ans.d.concat(q.ans.c);
    const d = q.ans.d.reduce((s, x) => s + x[1], 0), c = q.ans.c.reduce((s, x) => s + x[1], 0);
    const good = q.type === "je" && d === c && all.every(x => Number.isInteger(x[1]) && x[1] > 0 && q.accts.includes(x[0])) &&
      q.accts.length >= 4 && q.accts.length <= 9 && new Set(q.accts).size === q.accts.length && !/NaN|undefined/.test(q.q + q.e) &&
      kinds.concat(["損益", "当座預金B銀行", "普通預金A銀行", "普通預金B銀行", "当座預金A銀行", "商品", "売上原価", "受取手形", "支払手形", "手形貸付金", "手形借入金", "固定資産除却損", "固定資産廃棄損", "備品減価償却累計額", "建物減価償却累計額", "従業員立替金", "役員貸付金", "未収手数料", "前払家賃", "前受手数料", "未払保険料", "前受保険料", "未収家賃", "前払利息", "未収利息", "現金過不足", "諸口", "雑費", "車両運搬具", "前受家賃", "定期預金", "資本準備金", "商品券", "未払費用", "前払費用", "貸倒引当金"]).includes(all[0][0]);
    if (!good) { bad++; ex ||= JSON.stringify(q.ans) + " " + q.q.slice(0, 30); }
  }
  ok(bad === 0, `${g.k}: ${RUNS} 回中 ${bad} 回おかしい 例 ${ex}`);
}

section(`第2問・第3問 ${X.P2.length + X.P3.length} パターン`);
for (const g of X.P2.concat(X.P3)) {
  const n = g.k.startsWith("p3") ? Math.ceil(RUNS / 5) : RUNS;
  let bad = 0, ex = "";
  for (let i = 0; i < n; i++) {
    const q = g.fn(), idx = (q.q.match(/\[\[(\d+)\]\]/g) || []).map(s => +s.slice(2, -2));
    const good = q.type === "fill" && new Set(idx).size === q.blanks.length && Math.max(...idx) === q.blanks.length - 1 &&
      q.blanks.every(b => b.kind === "num" ? Number.isInteger(b.a) && b.a >= 0 : b.kind === "sel" ? b.opts.includes(b.a) : b.a.every(x => b.opts.includes(x))) &&
      !/NaN|undefined/.test(q.q + q.e);
    if (!good) { bad++; ex ||= q.q.slice(0, 40); }
  }
  ok(bad === 0, `${g.k}: ${n} 回中 ${bad} 回おかしい 例 ${ex}`);
}

section("第3問の決算の計算");
const bal = t => { let d = 0, c = 0; for (const [a, v] of Object.entries(t)) { if (X.isDr(a)) d += v; else c += v; } return [d, c]; };
for (let i = 0; i < Math.ceil(RUNS / 2); i++) {
  const g = X.genClosing(); ok(!!g, "決算の問題が作れなかった"); if (!g) continue;
  const [d0, c0] = bal(g.tb), [d1, c1] = bal(g.after);
  ok(d0 === c0, `整理前の試算表の貸借が合わない ${d0} ${c0}`);
  ok(d1 === c1, `整理後の試算表の貸借が合わない ${d1} ${c1}`);
  const rev = X.REVENUE.reduce((s, a) => s + (g.after[a] || 0), 0), exp = X.EXPENSE.reduce((s, a) => s + (g.after[a] || 0), 0);
  ok(rev - exp === g.ni, `当期純利益が合わない ${rev - exp} ${g.ni}`);
  ok(Math.abs(g.T - g.pretax * 0.3) < 1e-9, "法人税等が税引前当期純利益の30%でない");
  ok(!g.after["現金過不足"] && !g.after["仮払金"] && !g.after["仮払法人税等"], "決算で消えるはずの科目が残っている");
  ok(Object.values(g.after).every(v => v > 0), "整理後にマイナスの残高がある");
  ok(g.J.every(([d, c, a]) => Number.isInteger(a) && a > 0), "決算整理仕訳の金額がおかしい");
}

section("採点");
const q = { type: "je", ans: { d: [["仕入", 100], ["仮払消費税", 10]], c: [["買掛金", 110]] } };
ok(X.gradeJE(q, { d: [["仮払消費税", 10], ["仕入", 100]], c: [["買掛金", 110]] }), "行の順番を入れ替えても正解にならない");
ok(X.gradeJE(q, { d: [["仕入", 60], ["仕入", 40], ["仮払消費税", 10]], c: [["買掛金", 110]] }), "同じ科目を2行に分けても正解にならない");
ok(!X.gradeJE(q, { d: [["仕入", 110]], c: [["買掛金", 110]] }), "科目が足りないのに正解になる");
ok(!X.gradeJE(q, null), "未解答が正解になる");
const f = { type: "fill", blanks: [{ a: 100, kind: "num" }, { a: "売上", kind: "sel" }, { a: ["売上帳", "現金出納帳"], kind: "multi" }] };
const r = X.grade(f, [100, "売上", ["売上帳", "現金出納帳"]]);
ok(r.ok && r.frac === 1, "穴埋めの全問正解が正解にならない");
const r2 = X.grade(f, [99, "売上", ["売上帳"]]);
ok(!r2.ok && Math.abs(r2.frac - 1 / 3) < 1e-9, "穴埋めの部分点がおかしい");

section("オフライン用のファイル");
const sw = read("sw.js");
for (const p of [...sw.matchAll(/"\.\/([^"]*)"/g)].map(m => m[1]).filter(Boolean)) ok(existsSync(join(root, p)), `sw.js の ${p} がない`);
for (const ic of JSON.parse(read("manifest.webmanifest")).icons) ok(existsSync(join(root, ic.src)), `manifest の ${ic.src} がない`);
for (const m of read("index.html").matchAll(/(?:href|src)="([^"]+)"/g)) ok(existsSync(join(root, m[1])), `index.html の ${m[1]} がない`);
const scripts = [...read("index.html").matchAll(/src="js\/([^"]+)"/g)].map(m => m[1]);
for (const s of scripts) ok(sw.includes(`./js/${s}`), `sw.js に js/${s} がない`);

// 新しい版に切り替わるとき、自分の古い保存分だけを消し、ほかのアプリの保存分には触らない
{
  const on = {}, now = sw.match(/const CACHE = "([^"]+)"/)[1], old = now.replace(/v\d+$/, "v0"), store = new Set([now, old, "other-app-v1"]);
  new Function("self", "caches", sw)({ addEventListener: (k, f) => { on[k] = f; }, clients: { claim() {} } }, { keys: async () => [...store], delete: async k => store.delete(k) });
  let done; on.activate({ waitUntil: p => { done = p; } }); await done;
  ok(store.has(now) && store.has("other-app-v1") && !store.has(old), "sw.js：ほかのアプリの保存分を消しているか、自分の古い保存分が残っている");
}

console.log(failed ? `\n失敗 ${failed} 件` : "\nすべて OK");
process.exit(failed ? 1 : 0);
