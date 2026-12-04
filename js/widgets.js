// 問題の表示・入力の読み取り・採点（練習と模擬試験で共通）
// 問題の種類：mc＝選択式、je＝仕訳（勘定科目と金額を入力）、fill＝空欄の穴埋め
let CURQ=null;
const num=s=>{const d=String(s==null?"":s).replace(/[^\d]/g,"");return d?Number(d):null;};

// ---------- 仕訳の入力 ----------
function jeRow(q,v){
  return `<div class="jerow"><select class="ja"><option value="">勘定科目</option>${q.accts.map(a=>`<option${v&&v[0]===a?" selected":""}>${a}</option>`).join("")}</select><input class="jn" inputmode="numeric" autocomplete="off" placeholder="金額" value="${v&&v[1]?cm(v[1]):""}"></div>`;
}
function jeForm(q,val){
  const side=(s,label)=>{const v=(val&&val[s])||[],n=Math.max(3,v.length);let h="";for(let i=0;i<n;i++)h+=jeRow(q,v[i]);
    return `<div class="jeside"><div class="jeh">${label}</div><div class="jerows" data-side="${s}">${h}</div><button class="addrow" type="button" onclick="addRow(this)">＋ 行を追加</button></div>`;};
  return `<div class="je">${side("d","借方")}${side("c","貸方")}</div>`;
}
function addRow(b){const rows=b.previousElementSibling;if(rows.children.length<6)rows.insertAdjacentHTML("beforeend",jeRow(CURQ));}
function readJE(root){
  const side=s=>[...root.querySelectorAll(`.jerows[data-side="${s}"] .jerow`)].map(r=>[r.querySelector(".ja").value,num(r.querySelector(".jn").value)]).filter(x=>x[0]||x[1]);
  return {d:side("d"),c:side("c")};
}
// 同じ科目は合計して比べる（行の順番は問わない）
function jeSum(rows){const m={};for(const[a,n]of rows){if(!a)continue;m[a]=(m[a]||0)+(n||0);}return m;}
function sameMap(a,b){const ka=Object.keys(a),kb=Object.keys(b);return ka.length===kb.length&&ka.every(k=>a[k]===b[k]);}
function gradeJE(q,v){return !!v&&sameMap(jeSum(v.d),jeSum(q.ans.d))&&sameMap(jeSum(v.c),jeSum(q.ans.c));}
function jeTable(ans){const n=Math.max(ans.d.length,ans.c.length);let h=`<table class="qt jet"><tr><th>借方科目</th><th>金額</th><th>貸方科目</th><th>金額</th></tr>`;
  for(let i=0;i<n;i++){const d=ans.d[i]||["",""],c=ans.c[i]||["",""];h+=`<tr><td>${d[0]}</td><td class="num">${d[1]===""?"":cm(d[1])}</td><td>${c[0]}</td><td class="num">${c[1]===""?"":cm(c[1])}</td></tr>`;}
  return h+"</table>";}

// ---------- 穴埋め ----------
function fillHtml(q,val){
  const seen=new Set();
  return q.q.replace(/\[\[(\d+)\]\]/g,(_,s)=>{const i=+s,b=q.blanks[i],v=val?val[i]:undefined;
    if(seen.has(i))return `<span class="same">同上</span>`;seen.add(i);
    if(b.kind==="num")return `<input class="bl num" data-b="${i}" inputmode="numeric" autocomplete="off" value="${v!=null?cm(v):""}">`;
    if(b.kind==="sel")return `<select class="bl" data-b="${i}"><option value="">選択</option>${b.opts.map(o=>`<option${v===o?" selected":""}>${o}</option>`).join("")}</select>`;
    return `<span class="multi bl" data-b="${i}">${b.opts.map(o=>`<button type="button" class="mopt${v&&v.includes(o)?" on":""}" onclick="this.classList.toggle('on');fillChanged()">${o}</button>`).join("")}</span>`;});
}
function readFill(root,q){
  return q.blanks.map((b,i)=>{const el=root.querySelector(`.bl[data-b="${i}"]`);if(!el)return null;
    if(b.kind==="num")return num(el.value);if(b.kind==="sel")return el.value||null;
    return [...el.querySelectorAll(".mopt.on")].map(x=>x.textContent).sort();});
}
function gradeFill(q,vals){return q.blanks.map((b,i)=>{const v=vals?vals[i]:null;if(b.kind==="multi")return !!v&&JSON.stringify(v)===JSON.stringify(b.a);return v===b.a;});}
const showA=b=>b.kind==="num"?cm(b.a):b.kind==="sel"?b.a:(b.a.join("・")||"なし");

// 採点：{ok: 全部正解か, frac: 正解の割合}
function grade(q,v){
  if(q.type==="mc")return {ok:v===q.a,frac:v===q.a?1:0};
  if(q.type==="je"){const ok=gradeJE(q,v);return {ok,frac:ok?1:0};}
  const r=gradeFill(q,v),n=r.filter(Boolean).length;return {ok:n===r.length,frac:n/r.length,each:r};
}
function readAns(root,q){return q.type==="je"?readJE(root):q.type==="fill"?readFill(root,q):null;}
// 解答後の表示：入力欄に正誤の色を付け、正解を見せる
function markResult(root,q,v,g){
  root.querySelectorAll("input,select,.mopt,.addrow").forEach(el=>el.disabled=true);
  if(q.type==="je")return `<p class="small" style="margin:8px 0 2px">正解の仕訳</p>${jeTable(q.ans)}`;
  if(q.type==="fill"){g.each.forEach((ok,i)=>{const el=root.querySelector(`.bl[data-b="${i}"]`);if(!el)return;el.classList.add(ok?"okb":"ngb");if(!ok)el.insertAdjacentHTML("afterend",`<span class="corr">${showA(q.blanks[i])}</span>`);});
    return `<p class="small" style="margin:8px 0 2px">${g.each.filter(Boolean).length} / ${g.each.length} 箇所 正解</p>`;}
  return "";
}
// 入力中の金額を 1,234 の形にそろえる
document.addEventListener("focusout",e=>{const t=e.target;if(t.matches&&(t.matches(".jn")||t.matches(".bl.num"))){const n=num(t.value);t.value=n==null?"":cm(n);if(typeof fillChanged==="function")fillChanged();}});
document.addEventListener("change",e=>{if(e.target.matches&&e.target.matches(".ja,.bl")&&typeof fillChanged==="function")fillChanged();});
