// 画面・出題・採点・成績の保存（成績は端末の localStorage だけに置く）

// ---------- 保存 ----------
const KEY="boki3_v1";
let S={};
try{const r=localStorage.getItem(KEY);if(r)S=JSON.parse(r)||{};}catch(e){}
// st: 知識問題ごと [正解, 解答]／gp: 自動出題のパターンごと／gl: パターンごとの直近の正誤／tp: 項目ごと
// srs: 知識問題の復習 [段階, 次に出す日]／mk: チェックした問題／log: 直近の解答 [大問, 得点の割合]／mock: 模試の記録／cur: 途中の模試／range: 受験の時期
function initS(){["st","gp","gl","tp","srs","mk"].forEach(k=>S[k]=S[k]||{});["log","mock"].forEach(k=>S[k]=S[k]||[]);}
initS();
// 記録をブラウザーに消されにくくする（対応しているブラウザーだけ。断られても今までどおり動く）
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
const today=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5);};
const $=id=>document.getElementById(id);
const pc=(a,b)=>b?Math.round(a/b*100)+"%":"—";

// ---------- 出題範囲（受験の時期） ----------
// "old"＝2027年3月までに受ける（2026年度の区分表）、"new"＝2027年4月以降（2027年度の区分表）
let RANGE=S.range||"old";
const inRange=x=>!x.r||x.r===RANGE;
function setRange(r){S.range=r;RANGE=r;save();go(curView==="formula"?"formula":"home");}
const RANGE_TXT={old:"2027年3月までに受験（現行の範囲）",new:"2027年4月以降に受験（新しい範囲）"};

// ---------- 自動出題の一覧 ----------
// part：1＝第1問（仕訳）、2＝第2問、3＝第3問、0＝知識（選択式）
const GENS=[].concat(JG.map(g=>Object.assign({part:1},g)),P2.map(g=>Object.assign({part:2},g)),P3.map(g=>Object.assign({part:3},g)),MG.map(g=>Object.assign({part:0},g)));
Q.forEach((q,i)=>q.id=i);
const QR=()=>Q.filter(inRange),GR=()=>GENS.filter(inRange);
const TR=()=>TOPICS.filter(inRange);
function genOne(o){o=o||{};let L=o.pool||GR();if(!o.pool){if(o.tid)L=L.filter(g=>g.t===o.tid);else if(o.fid)L=L.filter(g=>TOPIC[g.t].f===o.fid);if(o.part!==undefined)L=L.filter(g=>g.part===o.part);}
  const g=pick(L),q=g.fn();q.t=q.t||g.t;q.f=TOPIC[q.t].f;q.k=g.k;q.part=g.part;q.gen=true;q.id="g";return q;}
const partOf=q=>q.gen?q.part:0;

// ---------- 記録 ----------
const IV=[0,1,3,7,14,30];
function record(q,g){
  const ok=g.ok,inc=(o,k)=>{const v=o[k]||[0,0];v[1]++;if(ok)v[0]++;o[k]=v;};
  inc(S.tp,q.t);
  if(q.gen){inc(S.gp,q.k);S.gl[q.k]=ok?1:0;}
  else{const first=!S.st[q.id];inc(S.st,q.id);const s=S.srs[q.id]||[0,0];s[0]=ok?Math.min(first?2:s[0]+1,5):0;s[1]=today()+IV[s[0]];S.srs[q.id]=s;}
  S.log.push([partOf(q),Math.round(g.frac*100)/100]);if(S.log.length>800)S.log.splice(0,S.log.length-800);
}
const dueList=()=>QR().filter(q=>S.srs[q.id]&&S.srs[q.id][1]<=today());

// 推定得点：第1問は直近30問の正答率×45、第2問は直近6問×20、第3問は直近3問×35
function estimate(){
  const L=p=>S.log.filter(x=>x[0]===p),avg=a=>sum(a.map(x=>x[1]))/a.length;
  const a=L(1).slice(-30),b=L(2).slice(-6),c=L(3).slice(-3),need=Math.max(0,10-a.length)+Math.max(0,2-b.length)+Math.max(0,1-c.length);
  if(need)return {need,parts:[a.length,b.length,c.length]};
  return {score:Math.round(45*avg(a)+20*avg(b)+35*avg(c)),p:[45*avg(a),20*avg(b),35*avg(c)]};
}
function coverage(){const q=QR(),g=GR();return {a:q.filter(x=>S.st[x.id]).length+g.filter(x=>S.gp[x.k]).length,n:q.length+g.length};}
function topicInfo(t){
  const kq=QR().filter(q=>q.t===t.id),kg=GR().filter(g=>g.t===t.id),seen=kq.filter(q=>S.st[q.id]).length+kg.filter(g=>S.gp[g.k]).length,all=kq.length+kg.length,st=S.tp[t.id]||[0,0];
  const acc=st[1]?st[0]/st[1]:0,status=!st[1]?["未着手","s0"]:acc<0.7?["要復習","s1"]:seen<all?["途中","s2"]:["仕上がり","s3"];
  return {kq:kq.length,kg:kg.length,seen,all,st,status};
}

// ---------- 未回答・間違い・チェック ----------
function lists(o){
  o=o||{};const inK=q=>o.tid?q.t===o.tid:o.fid?q.f===o.fid:true,inG=g=>o.tid?g.t===o.tid:o.fid?TOPIC[g.t].f===o.fid:true;
  const K=QR().filter(inK),G=GR().filter(inG);
  return {unK:K.filter(q=>!S.st[q.id]),unG:G.filter(g=>!S.gp[g.k]),wrK:K.filter(q=>S.srs[q.id]&&S.srs[q.id][0]===0),wrG:G.filter(g=>S.gl[g.k]===0)};
}
const cntUn=L=>L.unK.length+L.unG.length,cntWr=L=>L.wrK.length+L.wrG.length;
const markKey=q=>q.gen?q.uid:"k"+q.id;
const isMarked=q=>!!(markKey(q)&&S.mk[markKey(q)]);
function toggleMark(q){
  if(isMarked(q))delete S.mk[markKey(q)];
  else if(q.gen){q.uid=q.uid||"g"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);S.mk[q.uid]=JSON.parse(JSON.stringify(q));}
  else S.mk["k"+q.id]=Date.now();
  save();return isMarked(q);
}
function markedList(o){
  o=o||{};const inS=q=>o.tid?q.t===o.tid:o.fid?q.f===o.fid:true;
  return Object.entries(S.mk).map(([k,v])=>k[0]==="k"?Q[+k.slice(1)]:Object.assign({},v)).filter(q=>q&&TOPIC[q.t]&&inRange(q)&&inS(q));
}
const markBtn=(on,js)=>`<button class="mark ${on?"on":""}" onclick="${js}">${on?"★ チェック済み":"☆ チェック"}</button>`;
function markCur(b){const on=toggleMark(set[idx]);b.outerHTML=markBtn(on,"markCur(this)");}
function filterBtns(o,cls){
  const L=lists(o),a=JSON.stringify(o).replace(/"/g,"'"),u=cntUn(L),w=cntWr(L),m=markedList(o).length;
  return `<button class="${cls}" onclick="start(Object.assign(${a},{mode:'un'}))" ${u?"":"disabled"}>未回答<b>${u}</b></button>
  <button class="${cls}" onclick="start(Object.assign(${a},{mode:'wrong'}))" ${w?"":"disabled"}>間違い<b>${w}</b></button>
  <button class="${cls}" onclick="start(Object.assign(${a},{mode:'mark'}))" ${m?"":"disabled"}>★チェック<b>${m}</b></button>`;
}

// ---------- 学習（ホーム） ----------
function home(){
  if(!S.range){$("home").innerHTML=`<div class="card"><p style="margin:0 0 6px"><b>いつ受験しますか？</b></p>
    <p class="small" style="margin:0 0 10px">2027年4月1日以降の試験から出題区分表が変わります（手形・債権の譲渡が削除され、売上原価対立法・固定資産の除却・定率法が3級に入る）。時期に合わせて出題します。あとで「まとめ」タブから変えられます。</p>
    <button class="big" onclick="setRange('old')">2027年3月までに受ける</button><button class="big sec" onclick="setRange('new')">2027年4月以降に受ける</button></div>`;return;}
  const e=estimate(),cv=coverage(),due=dueList().length;
  let h=`<div class="card"><div class="score-row"><div><div class="small">推定得点（目安）</div>
   ${e.score!==undefined?`<div class="big-num ${e.score>=70?"ok":"ng"}">${e.score}<small>点</small></div>`:`<div class="big-num muted">—</div><div class="small">あと ${e.need} 問ほど解くと表示</div>`}</div>
   <div><div class="small">合格ライン</div><div class="big-num">70<small>点</small></div></div>
   <div><div class="small">網羅率</div><div class="big-num">${Math.round(cv.a/cv.n*100)}<small>%</small></div></div></div>
   ${e.score!==undefined?`<p class="small" style="margin:0 0 6px">内訳の目安：第1問 ${e.p[0].toFixed(0)}/45・第2問 ${e.p[1].toFixed(0)}/20・第3問 ${e.p[2].toFixed(0)}/35</p>`:""}
   <div class="bar"><i style="width:${cv.a/cv.n*100}%"></i></div>
   <p class="small" style="margin:0 0 10px">${RANGE_TXT[RANGE]}</p>
   <button class="big" onclick="start({mode:'review'})" ${due?"":"disabled"}>今日の復習（${due}問）</button>
   <button class="big sec" onclick="go('mockhome')">模擬試験（60分・100点）</button></div>
  <div class="card"><p class="small" style="margin:0 0 8px">大問別に練習する</p>
   <button class="big" onclick="start({mode:'g',part:1,n:10})">第1問 仕訳10問</button>
   <div class="row"><button class="big sec" onclick="start({mode:'g',part:2,n:3})">第2問 3問</button><button class="big sec" onclick="start({mode:'g',part:3,n:1})">第3問 決算1問</button></div>
   <div class="row"><button class="big sec" onclick="start({mode:'k',n:10})">知識10問</button><button class="big sec" onclick="start({mode:'weak',n:10})">苦手10問</button></div>
   <div class="row">${filterBtns({},"big sec cnt")}</div>
   <p class="small" style="margin:2px 0 0">「間違い」は直近の解答が不正解だった問題で、正解すると外れます（自動出題は金額を変えて出題）。「★チェック」は問題画面で ☆ を押した問題で、同じ金額のまま出ます。</p></div>
  <p class="small" style="margin:12px 2px 8px">分野別（％は正答率）</p>`;
  FIELDS.forEach(f=>{
    const st=TR().filter(t=>t.f===f.id).reduce((s,t)=>{const v=S.tp[t.id]||[0,0];return [s[0]+v[0],s[1]+v[1]];},[0,0]);
    const nk=QR().filter(q=>q.f===f.id).length,ng=GR().filter(g=>TOPIC[g.t].f===f.id).length;
    h+=`<div class="fbox"><div class="fname">${f.name}<small>${f.sub}</small></div><div class="row">
    <button class="fbtn" onclick="start({mode:'mix',fid:'${f.id}',n:10})">10問 解く<b>${pc(st[0],st[1])}</b></button>
    <button class="fbtn" onclick="start({mode:'k',fid:'${f.id}'})">知識 ${nk}問</button><button class="fbtn" onclick="start({mode:'g',fid:'${f.id}',n:10})">計算 ${ng}種</button></div>
    <div class="row chips">${filterBtns({fid:f.id},"chip")}</div></div>`;
  });
  h+=`<button class="link" onclick="go('backup')">記録の引き継ぎ・控え</button><br><button class="link" onclick="resetAll()">成績をリセット</button><span id="rs" class="small"></span>`;
  $("home").innerHTML=h;
}
// ---------- 記録の引き継ぎ（機種変更・別のブラウザーへ／念のための控え） ----------
const toCode=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const fromCode=t=>JSON.parse(decodeURIComponent(escape(atob(String(t).replace(/\s+/g,"")))));
function backup(){
  $("backup").innerHTML=`<button class="link" onclick="go('home')">← 学習へ</button>
  <div class="card"><p style="margin:0 0 6px"><b>記録の引き継ぎ・控え</b></p>
   <p class="small" style="margin:0 0 8px">成績はこの端末のブラウザーの中にだけ保存されています。「コードを作る」で出た文字列をコピーし、新しい端末のこの画面に貼り付けて「読み込む」を押すと、記録を移せます。メモアプリなどに貼っておけば、念のための控えにもなります。</p>
   <button class="big sec" id="bk">コードを作る</button>
   <textarea id="bkt" rows="4" placeholder="ここにコードが出ます／新しい端末ではここに貼り付け" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
   <div class="row"><button class="big sec" id="cp">コピー</button><button class="big sec" id="rd">読み込む</button></div>
   <p class="small" id="bkm" style="margin:4px 0 0"></p></div>`;
  const msg=t=>$("bkm").textContent=t,rd=$("rd"),disarm=()=>{delete rd.dataset.arm;rd.textContent="読み込む";};
  $("bkt").oninput=disarm;
  $("bk").onclick=()=>{$("bkt").value=toCode(S);disarm();msg("コードを作りました。全部コピーして、新しい端末や控えに貼り付けてください。");};
  $("cp").onclick=()=>{const t=$("bkt");if(!t.value){msg("先に「コードを作る」を押してください。");return;}t.select();const done=()=>msg("コピーしました。");try{navigator.clipboard.writeText(t.value).then(done,()=>{document.execCommand("copy");done();});}catch(e){document.execCommand("copy");done();}};
  rd.onclick=()=>{
    let o;try{o=fromCode($("bkt").value);if(!o||typeof o!=="object"||!o.st||typeof o.st!=="object")throw 0;}
    catch(e){disarm();msg("コードを読み込めませんでした。途中で切れずに全部コピーできているか確かめてください。");return;}
    if(!rd.dataset.arm){rd.dataset.arm=1;rd.textContent="もう一度押すと読み込みます";
      msg(`このコードの記録（解いた知識問題 ${Object.keys(o.st).length}問・模擬試験 ${(o.mock||[]).length}回）で、この端末の今の記録（${Object.keys(S.st).length}問・${(S.mock||[]).length}回）を置き換えます。`);return;}
    S=o;initS();save();disarm();msg("読み込みました。");
  };
}
let confirmReset=false;
function resetAll(){
  if(!confirmReset){confirmReset=true;$("rs").textContent=" もう一度押すとすべての記録を消します";return;}
  S={st:{},gp:{},gl:{},tp:{},srs:{},mk:{},log:[],mock:[],range:S.range};save();confirmReset=false;home();
}

// ---------- 範囲チェック ----------
function topics(){
  const cv=coverage();
  let h=`<div class="card"><p style="margin:0 0 6px"><b>出題範囲チェック</b></p>
  <p class="small" style="margin:0 0 8px">出題区分表の項目ごとに、問題数・解いた数・正答率を表示します。項目をタップすると要点と練習。（${RANGE_TXT[RANGE]}）</p>
  <div class="meta"><span>網羅率 ${cv.a} / ${cv.n}</span><span>${Math.round(cv.a/cv.n*100)}%</span></div><div class="bar"><i style="width:${cv.a/cv.n*100}%"></i></div>
  <p class="small" style="margin:0"><span class="badge s0">未着手</span> <span class="badge s1">要復習</span>（正答率70%未満） <span class="badge s2">途中</span> <span class="badge s3">仕上がり</span></p></div>`;
  FIELDS.forEach(f=>{
    h+=`<p class="small" style="margin:14px 2px 6px"><b>${f.name}</b></p>`;
    TR().filter(t=>t.f===f.id).forEach(t=>{const i=topicInfo(t);
      h+=`<button class="trow" onclick="openTopic('${t.id}')"><span class="tname">${t.name}${t.r==="new"?" <span class=\"badge s2\">新範囲</span>":t.r==="old"?" <span class=\"badge s0\">2026年度まで</span>":""}<small>知識${i.kq}・自動${i.kg}　${i.seen}/${i.all}　正答率 ${pc(i.st[0],i.st[1])}</small></span><span class="badge ${i.status[1]}">${i.status[0]}</span></button>`;});
  });
  $("topics").innerHTML=h;
}
function openTopic(id){
  const t=TOPIC[id],i=topicInfo(t),f=FIELDS.find(x=>x.id===t.f);
  $("topic").innerHTML=`<button class="link" onclick="go('topics')">← 範囲チェックへ</button>
  <div class="card"><p class="small" style="margin:0">${f.name}</p><h2 style="margin:2px 0 4px;font-size:18px">${t.name}</h2>
  <p class="small" style="margin:0 0 8px">${t.terms}</p>
  <div class="meta"><span>解いた ${i.seen} / ${i.all}　正答率 ${pc(i.st[0],i.st[1])}</span><span class="badge ${i.status[1]}">${i.status[0]}</span></div>
  <button class="big" onclick="start({mode:'mix',tid:'${id}',n:10})">この項目を10問</button>
  <div class="row">${i.kq?`<button class="big sec" onclick="start({mode:'k',tid:'${id}'})">知識 ${i.kq}問</button>`:""}${i.kg?`<button class="big sec" onclick="start({mode:'g',tid:'${id}',n:10})">自動出題 ${i.kg}種</button>`:""}</div>
  <div class="row chips">${filterBtns({tid:id},"chip")}</div></div>
  <div class="card f"><h3>要点</h3>${t.n.map(x=>`<p>・${x}</p>`).join("")}</div>`;
  go("topic");
}

// ---------- 練習 ----------
let set=[],idx=0,correct=0,missed=[],hits=[],last=null,backTo="home",curView="home";
function pickK(L,n){const w=q=>{const s=S.st[q.id];return (s?s[0]/s[1]:-1)+Math.random()*0.35;};L=L.map(q=>[w(q),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);return n?L.slice(0,n):shuffle(L);}
function weakPool(){const L=[];GR().forEach(g=>{const s=S.gp[g.k],w=s?Math.round((1-s[0]/s[1])*6)+1:3;for(let i=0;i<w;i++)L.push(g);});return L;}
function start(o){
  last=o;backTo=o.tid?"topic":"home";
  const byScope=q=>o.tid?q.t===o.tid:o.fid?q.f===o.fid:true,n=o.n;
  if(o.mode==="review")set=shuffle(dueList()).slice(0,30);
  else if(o.mode==="mark")set=shuffle(markedList(o)).slice(0,30);
  else if(o.mode==="un"||o.mode==="wrong"){const L=lists(o),K=o.mode==="un"?L.unK:L.wrK,G=o.mode==="un"?L.unG:L.wrG;
    set=shuffle(K.map(q=>({q})).concat(G.map(g=>({g})))).slice(0,20).map(x=>x.q||genOne({pool:[x.g]}));}
  else if(o.mode==="k")set=pickK(QR().filter(byScope),n);
  else if(o.mode==="g")set=Array.from({length:n||10},()=>genOne({fid:o.fid,tid:o.tid,part:o.part}));
  else if(o.mode==="weak"){const P=weakPool();set=Array.from({length:n||10},()=>genOne({pool:P}));}
  else{const hasG=GR().some(g=>o.tid?g.t===o.tid:o.fid?TOPIC[g.t].f===o.fid:true),k=pickK(QR().filter(byScope),hasG?Math.ceil((n||10)*0.4):(n||10));
    set=shuffle(k.concat(hasG?Array.from({length:(n||10)-k.length},()=>genOne({fid:o.fid,tid:o.tid})):[]));}
  if(!set.length){go(backTo);return;}
  idx=0;correct=0;missed=[];hits=[];go("quiz");render();
}
const label=q=>q.gen?(q.part===1?"第1問 仕訳":q.part===2?"第2問":q.part===3?"第3問 決算":"知識"):"知識";
function render(){
  const q=set[idx],f=FIELDS.find(x=>x.id===q.f),t=TOPIC[q.t];CURQ=q;
  let h=`<div class="meta"><span>${label(q)}・${t.name}</span><span>${idx+1} / ${set.length}</span></div><div class="bar"><i style="width:${idx/set.length*100}%"></i></div>
  <div class="card" id="qcard"><div class="mrow">${markBtn(isMarked(q),"markCur(this)")}</div>`;
  if(q.type==="mc"){h+=`<div class="qtext">${q.q}</div>`;shuffle(q.c.map((_,i)=>i)).forEach(i=>h+=`<button class="choice" data-i="${i}">${q.c[i]}</button>`);}
  else if(q.type==="je")h+=`<div class="qtext">${q.q}</div>${jeForm(q)}<button class="big" id="sub">解答する</button>`;
  else h+=`<div class="qtext fillq">${fillHtml(q)}</div><button class="big" id="sub">解答する</button>`;
  h+=`<div id="fb"></div></div><button class="link" onclick="go(backTo)">← やめる</button>`;
  $("quiz").innerHTML=h;
  if(q.type==="mc")document.querySelectorAll("#quiz .choice").forEach(b=>b.onclick=()=>answer(+b.dataset.i));
  else $("sub").onclick=()=>answer(readAns($("qcard"),q));
  window.scrollTo(0,0);
}
function answer(v){
  const q=set[idx],g=grade(q,v),root=$("qcard");
  if(q.type==="mc")root.querySelectorAll(".choice").forEach(b=>{b.disabled=true;const k=+b.dataset.i;if(k===q.a)b.classList.add("ok");else if(k===v)b.classList.add("ng");});
  else $("sub").remove();
  const extra=markResult(root,q,v,g);
  record(q,g);if(g.ok){correct++;hits.push(q);}else missed.push(q);save();
  const due=!q.gen&&S.srs[q.id]?S.srs[q.id][1]-today():null;
  $("fb").innerHTML=`${extra}<div class="exp ${g.ok?"ok":"ng"}"><b class="v">${g.ok?"正解":q.type==="fill"?`${Math.round(g.frac*100)}% 正解`:"不正解"}</b>${q.e}
  ${due!==null?`<div class="small" style="margin-top:6px">${due<=0?"今日の復習にもう一度出ます":`次の復習：${due}日後`}</div>`:""}</div>
  <button class="big" id="nx">${idx+1<set.length?"次の問題":"結果を見る"}</button>`;
  $("nx").onclick=()=>{idx++;idx<set.length?render():result();};
  $("fb").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function result(){
  const e=estimate();
  let h=`<div class="card"><p class="small" style="text-align:center;margin:0">結果</p><div class="score">${correct} / ${set.length}</div>
  <p style="text-align:center;margin:0 0 12px" class="small">全問正解の割合 ${Math.round(correct/set.length*100)}%${e.score!==undefined?`　推定得点 ${e.score}点`:""}</p>`;
  if(last&&last.mode==="mark"){const r=markedList(last).length;if(r)h+=`<button class="big" id="more">もう一度チェックした問題を解く（${r}問）</button>`;}
  else if(last&&(last.mode==="un"||last.mode==="wrong")){const L=lists(last),r=last.mode==="un"?cntUn(L):cntWr(L);
    h+=r?`<button class="big" id="more">続けて解く（${last.mode==="un"?"未回答":"間違い"} 残り ${r}問）</button>`:`<p class="small" style="text-align:center;margin:0 0 10px">${last.mode==="un"?"未回答の問題はもうありません":"間違えた問題はもうありません"}</p>`;}
  else if(last&&last.mode!=="k"&&last.mode!=="review")h+=`<button class="big" id="more">続けて解く</button>`;
  const hm=hits.filter(isMarked);
  if(last&&last.mode==="mark"&&hm.length)h+=`<button class="big sec" id="um">正解した ${hm.length} 問のチェックを外す</button>`;
  if(missed.length)h+=`<button class="big sec" id="rm">間違えた ${missed.length} 問をもう一度</button>`;
  h+=`<button class="big sec" onclick="go(backTo)">戻る</button></div>`;
  $("quiz").innerHTML=h;
  if($("more"))$("more").onclick=()=>start(Object.assign({},last));
  if(missed.length)$("rm").onclick=()=>{set=shuffle(missed);idx=0;correct=0;missed=[];hits=[];render();};
  if($("um"))$("um").onclick=function(){hm.forEach(q=>{if(isMarked(q))toggleMark(q);});this.outerHTML=`<p class="small" style="text-align:center;margin:0 0 10px">チェックを外しました（残り ${markedList(last).length}問）</p>`;};
  window.scrollTo(0,0);
}

// ---------- 模擬試験（60分） ----------
const MOCK_MS=MOCK.min*60*1000;let timer=null,mockSubmitArm=false;
function fmtTime(ms){ms=Math.max(0,ms);const s=Math.round(ms/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;}
function tblHtml(head,rows){return `<table class="qt"><tr>${head.map(x=>`<th>${x}</th>`).join("")}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</table>`;}
function mockHome(){
  const c=S.cur,H=S.mock.slice().reverse();
  let h=`<div class="card"><p style="margin:0 0 6px"><b>模擬試験</b></p>
  <p class="small" style="margin:0 0 10px">本番と同じ構成・60分・100点満点（70点で合格）。第1問 仕訳15問（各3点）、第2問 2問（各10点）、第3問 決算（35点）。解答中は正誤を表示しません。金額は毎回変わります。電卓は右下のボタンから。（${RANGE_TXT[RANGE]}）</p>
  ${c?`<button class="big" onclick="mockResume()">続きから（残り ${fmtTime(c.start+MOCK_MS-Date.now())}）</button><button class="big sec" id="mnew">破棄して新しく始める</button>`:`<button class="big" onclick="mockStart()">模擬試験を始める</button>`}</div>`;
  if(H.length)h+=`<div class="card"><p class="small" style="margin:0 0 6px">これまでの成績</p><div class="trend">${S.mock.slice(-12).map(m=>`<i class="${m.s>=70?"ok":"ng"}" style="height:${Math.max(4,m.s)}%"></i>`).join("")}<span class="line60" style="bottom:70%"></span></div>
    ${tblHtml(["日付","得点","第1問","第2問","第3問"],H.slice(0,15).map(m=>[new Date(m.d).toLocaleDateString("ja-JP",{month:"numeric",day:"numeric"}),`<b class="${m.s>=70?"okc":"ngc"}">${m.s}</b>`,m.p[0],m.p[1],m.p[2]]))}</div>`;
  $("mockhome").innerHTML=h;
  if($("mnew"))$("mnew").onclick=function(){if(this.dataset.arm){S.cur=null;save();mockStart();}else{this.dataset.arm=1;this.textContent="もう一度押すと破棄して始めます";}};
}
function mockStart(){
  // 第1問：項目が重ならないように15問
  const byT={};GR().filter(g=>g.part===1).forEach(g=>(byT[g.t]=byT[g.t]||[]).push(g));
  const p1=shuffle(Object.values(byT)).slice(0,MOCK.p1).map(L=>genOne({pool:[pick(L)]}));
  const p2=shuffle(GR().filter(g=>g.part===2)).slice(0,MOCK.p2).map(g=>genOne({pool:[g]}));
  const p3=[genOne({pool:GR().filter(g=>g.part===3)})];
  const qs=p1.concat(p2,p3);
  S.cur={qs,ans:qs.map(()=>null),flag:qs.map(()=>false),start:Date.now(),idx:0};save();mockResume();
}
const mlabel=i=>i<MOCK.p1?`第1問（${i+1}）`:i<MOCK.p1+MOCK.p2?`第2問（${i-MOCK.p1+1}）`:"第3問";
function mockResume(){if(!S.cur)return go("mockhome");if(Date.now()-S.cur.start>=MOCK_MS)return mockFinish();go("mock");mockRender();
  clearInterval(timer);timer=setInterval(()=>{if(!S.cur){clearInterval(timer);return;}const r=S.cur.start+MOCK_MS-Date.now(),el=$("mtime");if(el){el.textContent=fmtTime(r);el.classList.toggle("warn",r<10*60*1000);}if(r<=0)mockFinish();},1000);}
function fillChanged(){if(curView!=="mock"||!S.cur||$("mpal"))return;const M=S.cur,q=M.qs[M.idx],root=$("mcard");if(!root)return;M.ans[M.idx]=readAns(root,q);save();}
function answered(q,v){if(v==null)return false;if(q.type==="je")return v.d.length+v.c.length>0;return v.some(x=>x!=null&&!(Array.isArray(x)&&!x.length));}
function mockRender(pal){
  const M=S.cur,q=M.qs[M.idx],done=M.qs.filter((x,i)=>answered(x,M.ans[i])).length;mockSubmitArm=false;CURQ=q;
  let h=`<div class="mhead"><span>${mlabel(M.idx)}　<span class="small">解答 ${done}/${M.qs.length}</span></span><span><button class="mcalc" onclick="calcOpen()">電卓</button> <span id="mtime" class="mtime">${fmtTime(M.start+MOCK_MS-Date.now())}</span></span></div>
  <div class="bar"><i style="width:${done/M.qs.length*100}%"></i></div>`;
  if(pal){h+=`<div class="card" id="mpal"><p class="small" style="margin:0 0 8px">問題の一覧（★は見直し）</p><div class="pal">${M.qs.map((x,i)=>`<button class="${answered(x,M.ans[i])?"done":""} ${i===M.idx?"cur":""}" onclick="mockGo(${i})">${i<MOCK.p1?i+1:i<MOCK.p1+MOCK.p2?"2-"+(i-MOCK.p1+1):"3"}${M.flag[i]?"★":""}</button>`).join("")}</div>
    <button class="big" id="msub">提出する（未解答 ${M.qs.length-done}問）</button><button class="big sec" onclick="mockRender()">問題に戻る</button></div>`;
    $("mock").innerHTML=h;$("msub").onclick=function(){if(mockSubmitArm)mockFinish();else{mockSubmitArm=true;this.textContent="もう一度押すと提出します";}};return;}
  const v=M.ans[M.idx];
  h+=`<div class="card" id="mcard"><p class="small" style="margin:0 0 4px">${FIELDS.find(f=>f.id===q.f).name}</p>`;
  if(q.type==="je")h+=`<div class="qtext">${q.q}</div>${jeForm(q,v)}`;else h+=`<div class="qtext fillq">${fillHtml(q,v)}</div>`;
  h+=`</div><div class="row"><button class="big sec" onclick="mockGo(${M.idx-1})" ${M.idx?"":"disabled"}>← 前</button>
  <button class="big sec" onclick="mockFlag()">${M.flag[M.idx]?"★ 見直し中":"☆ 見直し"}</button>
  <button class="big sec" onclick="mockGo(${M.idx+1})" ${M.idx+1<M.qs.length?"":"disabled"}>次 →</button></div>
  <button class="big" onclick="fillChanged();mockRender(true)">問題の一覧・提出</button>
  <button class="link" onclick="fillChanged();clearInterval(timer);go('mockhome')">← 中断（時間は進みます）</button>`;
  $("mock").innerHTML=h;window.scrollTo(0,0);
}
function mockGo(i){const M=S.cur;if(i<0||i>=M.qs.length)return;if(!$("mpal"))fillChanged();M.idx=i;save();mockRender();}
function mockFlag(){fillChanged();const M=S.cur;M.flag[M.idx]=!M.flag[M.idx];save();mockRender();}
let REV=[];
function mockFinish(){
  clearInterval(timer);const M=S.cur;if(!M)return;if(curView==="mock"&&!$("mpal"))fillChanged();
  const sec=Math.min(MOCK_MS,Date.now()-M.start)/1000,p=[0,0,0],G=M.qs.map((q,i)=>grade(q,M.ans[i]));
  M.qs.forEach((q,i)=>{const g=G[i];record(q,g);if(i<MOCK.p1)p[0]+=g.ok?MOCK.p1pt:0;else if(i<MOCK.p1+MOCK.p2)p[1]+=Math.round(MOCK.p2pt*g.frac);else p[2]+=Math.round(MOCK.p3pt*g.frac);});
  const s=p[0]+p[1]+p[2];
  S.mock.push({d:Date.now(),s,p,sec:Math.round(sec)});if(S.mock.length>50)S.mock.shift();
  S.cur=null;save();REV=M.qs;
  let h=`<div class="card"><p class="small" style="text-align:center;margin:0">模擬試験の結果</p><div class="score ${s>=70?"okc":"ngc"}">${s}<small>点</small></div>
  <p style="text-align:center;margin:0 0 6px">${s>=70?`<span class="badge s3">合格ライン到達</span>`:`<span class="badge s1">合格ラインまであと ${70-s}点</span>`}</p>
  <p class="small" style="text-align:center;margin:0 0 10px">時間 ${fmtTime(sec*1000)}</p>
  ${tblHtml(["大問","得点",""],[["第1問 仕訳",`${p[0]} / 45`,`<span class="minibar"><i style="width:${p[0]/45*100}%"></i></span>`],["第2問",`${p[1]} / 20`,`<span class="minibar"><i style="width:${p[1]/20*100}%"></i></span>`],["第3問 決算",`${p[2]} / 35`,`<span class="minibar"><i style="width:${p[2]/35*100}%"></i></span>`]])}
  <button class="big" style="margin-top:10px" onclick="go('mockhome')">模試のページへ</button></div>
  <p class="small" style="margin:12px 2px 6px">見直し（タップで正解と解説）</p>`;
  M.qs.forEach((q,i)=>{const g=G[i],v=M.ans[i];
    let yours="";if(q.type==="je")yours=v&&(v.d.length||v.c.length)?jeTable({d:v.d.map(x=>[x[0]||"（空欄）",x[1]||0]),c:v.c.map(x=>[x[0]||"（空欄）",x[1]||0])}):"未解答";
    else yours=q.blanks.map((b,j)=>`${j+1}. ${v&&v[j]!=null&&!(Array.isArray(v[j])&&!v[j].length)?(b.kind==="num"?cm(v[j]):Array.isArray(v[j])?v[j].join("・"):v[j]):"（空欄）"} ${g.each[j]?"○":`× → <b>${showA(b)}</b>`}`).join("<br>");
    h+=`<details class="rev ${g.ok?"ok":"ng"}"><summary>${g.ok?"○":q.type==="fill"&&g.frac>0?"△":"×"} ${mlabel(i)} ${TOPIC[q.t].name}${q.type==="fill"?`（${Math.round(g.frac*100)}%）`:""}</summary><div class="mrow">${markBtn(isMarked(q),`markRev(${i},this)`)}</div>
    <div class="qtext ${q.type==="fill"?"fillq":""}">${q.type==="fill"?q.q.replace(/\[\[(\d+)\]\]/g,(_,s)=>`<b class="bn">(${+s+1})</b>`):q.q}</div>
    ${q.type==="je"?`<p class="small">あなたの答え</p>${yours}<p class="small">正解</p>${jeTable(q.ans)}`:`<p class="small">${yours}</p>`}<div class="exp ${g.ok?"ok":"ng"}">${q.e}</div></details>`;});
  $("mock").innerHTML=h;go("mock");window.scrollTo(0,0);
}
function markRev(i,b){const on=toggleMark(REV[i]);b.outerHTML=markBtn(on,`markRev(${i},this)`);}

// ---------- まとめ ----------
function formula(){
  const kinds=Object.entries(ACCT_KIND).map(([k,L])=>`<p><b>${k}</b>（${k==="資産"||k==="費用"?"増えたら借方":"増えたら貸方"}）<br>${L.join("・")}</p>`).join("");
  $("formula").innerHTML=`<div class="card"><p style="margin:0 0 6px"><b>受験の時期</b></p><p class="small" style="margin:0 0 8px">時期によって出題範囲が変わります。</p>
   <div class="row"><button class="big ${RANGE==="old"?"":"sec"}" onclick="setRange('old')">2027年3月まで</button><button class="big ${RANGE==="new"?"":"sec"}" onclick="setRange('new')">2027年4月以降</button></div>
   <p class="small" style="margin:0">2027年4月以降：手形・債権の譲渡は削除。売上原価対立法・固定資産の除却と廃棄・定率法（簡易）が追加。普通預金が区分表に明記。家賃・地代は3級では従来どおり。</p></div>
  <div class="card f"><h3>試験の形式</h3><p>60分・100点満点・70点以上で合格。第1問 仕訳15問（45点）、第2問 勘定記入・補助簿・伝票・語句など（20点）、第3問 決算整理後残高試算表・精算表・財務諸表（35点）。</p></div>
  <div class="card f"><h3>勘定科目の5分類</h3>${kinds}</div>
  <div class="card f"><h3>財務諸表での表示</h3>${tblHtml(["勘定科目","表示"],FS_MAP.map(x=>[x[0],x[1]]))}<p class="small">貸倒引当金は売掛金から、減価償却累計額は建物・備品から差し引いて表示。繰越利益剰余金＝整理前＋当期純利益。</p></div>
  <div class="card f"><h3>決算整理のまとめ</h3>${["e_cogs","e_allow","e_accrual","e_other","f_dep"].map(id=>`<p><b>${TOPIC[id].name}</b></p>`+TOPIC[id].n.filter(x=>RANGE==="new"||!/2027年度から3級/.test(x)).map(x=>`<p>・${x}</p>`).join("")).join("")}</div>`;
}

// ---------- 電卓 ----------
let calcE="",calcAns=0;
function calcOpen(){$("calc").classList.remove("hide");calcShow();}
function calcClose(){$("calc").classList.add("hide");}
function calcShow(r){$("cexp").textContent=calcE||"0";$("cres").textContent=r!==undefined?r:"";}
function calcKey(k){
  if(k==="C"){calcE="";return calcShow();}
  if(k==="←"){calcE=calcE.replace(/(Ans|.)$/,"");return calcShow();}
  if(k==="="){try{const v=calcEval(calcE);calcAns=v;calcShow("= "+(Math.abs(v)<1e-9?0:(+v.toPrecision(12)).toLocaleString("ja-JP",{maximumFractionDigits:6})));}catch(e){calcShow("式を確認してください");}return;}
  if(k==="%")k="÷100";
  calcE+=k;calcShow();
}
function calcEval(s){
  let i=0;const eat=c=>{if(s.startsWith(c,i)){i+=c.length;return true;}return false;};
  function expr(){let v=term();for(;;){if(eat("+"))v+=term();else if(eat("−")||eat("-"))v-=term();else return v;}}
  function term(){let v=unary();for(;;){if(eat("×"))v*=unary();else if(eat("÷"))v/=unary();else return v;}}
  function unary(){if(eat("−")||eat("-"))return -unary();return prim();}
  function prim(){if(eat("(")){const v=expr();eat(")");return v;}if(eat("Ans"))return calcAns;const m=/^\d*\.?\d+/.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;return parseFloat(m[0]);}
  const v=expr();if(i<s.length)throw 0;return v;
}

// ---------- 画面切り替え ----------
const VIEWS=["home","topics","topic","mockhome","mock","formula","quiz","backup"];
const TABOF={home:"home",quiz:"home",topics:"topics",topic:"topics",mockhome:"mockhome",mock:"mockhome",formula:"formula",backup:"home"};
function go(v){
  if(curView==="mock"&&v!=="mock"&&S.cur&&!$("mpal"))fillChanged();
  curView=v;
  VIEWS.forEach(x=>$(x).classList.toggle("hide",x!==v));
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("on",t.dataset.v===TABOF[v]));
  if(v==="home")home();else if(v==="topics")topics();else if(v==="mockhome")mockHome();else if(v==="formula")formula();else if(v==="backup")backup();
  if(v!=="mock")clearInterval(timer);
  window.scrollTo(0,0);
}
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>go(t.dataset.v));
document.querySelectorAll("#calc [data-k]").forEach(b=>b.onclick=()=>calcKey(b.dataset.k));
document.addEventListener("input",e=>{if(curView==="mock"&&e.target.matches&&e.target.matches(".jn,.bl.num"))fillChanged();});
save();
go("home");
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){
  window.addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").catch(()=>{});});
}
