// 第2問：勘定記入・商品有高帳・補助簿・伝票・語句・決算振替
// fill(項目, 名前, 問題文（[[0]] [[1]] … が空欄）, 空欄, 解説)
// 空欄 {a:答え, kind:"num"|"sel"|"multi", opts:[選択肢]}。multi は答えが配列（当てはまるものをすべて選ぶ）
function fill(t,k,q,blanks,e,o){return Object.assign({type:"fill",t,k,q,blanks,e,gen:true},o||{});}
const B=a=>({a,kind:"num"});
const SL=(a,opts)=>({a,kind:"sel",opts:shuffle([...new Set(opts.concat([a]))])});
const P2=[];
const P=(t,k,fn,r)=>P2.push({t,k,fn,r});
// T勘定（左右の行）を表にする
function tacct(name,L,Rr){const n=Math.max(L.length,Rr.length),c=x=>x?`<span class="dt">${x[0]}</span>${x[1]}`:"",row=i=>{const l=L[i],r=Rr[i];return `<tr><td>${c(l)}</td><td class="num">${l?l[2]:""}</td><td class="mid">${c(r)}</td><td class="num">${r?r[2]:""}</td></tr>`;};
  return `<table class="tac"><caption>${name}</caption><colgroup><col style="width:28%"><col style="width:22%"><col style="width:28%"><col style="width:22%"></colgroup><tr><th colspan="2">借方</th><th colspan="2" class="mid">貸方</th></tr>${Array.from({length:n},(_,i)=>row(i)).join("")}</table>`;}

// ---------- 勘定記入：費用の前払い（保険料）／収益の前受け（受取家賃） ----------
P("e_accrual","p2_prepaid",()=>{
  const rev=Math.random()<.4,m=ri(4,10),X0=12*R(3000,12000,500),X1=X0+12*pick([0,0,500,1000,-500]),A=X0/12*(m-1),Bv=X1/12*(m-1),C=A+X1-Bv;
  const [ex,pre]=rev?["受取家賃","前受家賃"]:["保険料","前払保険料"],acc=rev?"普通預金":"普通預金";
  const opts=[pre,"前期繰越","次期繰越","損益",acc,"諸口"];
  const q=`当社（会計期間4月1日〜3月31日）は、毎年${mName(m)}1日に1年分の${rev?"家賃を受け取って":"保険料を支払って"}いる。前期は ${yen(X0)}、当期は ${yen(X1)} を普通預金で${rev?"受け取った":"支払った"}。決算で未経過分を${rev?"繰り延べ":"繰り延べ"}、期首に再振替仕訳を行っている。次の勘定の空欄に入る科目・金額を答えなさい。`+
  (rev?tacct(ex,[["3/31",pre,"[[2]]"],["3/31","損益","[[3]]"]],[["4/1","[[0]]","[[1]]"],[`${m+3>12?m+3-12:m+3}/1`,acc,cm(X1)]])
      :tacct(ex,[["4/1","[[0]]","[[1]]"],[`${m+3>12?m+3-12:m+3}/1`,acc,cm(X1)]],[["3/31",pre,"[[2]]"],["3/31","損益","[[3]]"]]))+
  (rev?tacct(pre,[["4/1",ex,cm(A)],["3/31","次期繰越","[[4]]"]],[["4/1","前期繰越",cm(A)],["3/31",ex,"[[4]]"]])
      :tacct(pre,[["4/1","前期繰越",cm(A)],["3/31",ex,"[[4]]"]],[["4/1",ex,cm(A)],["3/31","次期繰越","[[4]]"]]));
  return fill("e_accrual","p2_prepaid",q,[SL(pre,opts),B(A),B(Bv),B(C),B(Bv)],
  `期首の再振替：前期末の${pre} ${cm(X0)}×${m-1}/12＝${yen(A)} を${ex}に戻す（相手科目は${pre}）。期末の${rev?"前受":"前払"}分：${cm(X1)}×${m-1}/12＝${yen(Bv)}。損益へ振り替える当期の${ex}＝${cm(A)}＋${cm(X1)}−${cm(Bv)}＝${yen(C)}。${pre}は次期繰越 ${yen(Bv)} で締め切る。`,{pts:10});});

// ---------- 勘定記入：貸倒引当金 ----------
P("e_allow","p2_allow",()=>{
  const B0=R(20000,60000,1000),x=R(5000,B0-5000,1000),S0=R(1000000,3000000,10000),r=pick([2,3]),need=S0*r/100,add=need-(B0-x);
  if(add<=0)return P2.find(g=>g.k==="p2_allow").fn();
  const q=`期首の貸倒引当金は ${yen(B0)}。期中に前期から繰り越された売掛金 ${yen(x)} が貸し倒れた。期末の売掛金残高 ${yen(S0)} に対して ${r}% の貸倒引当金を差額補充法で設定する。空欄を答えなさい。`+
   tacct("貸倒引当金",[["期中","[[0]]",cm(x)],["3/31","次期繰越","[[1]]"],["","","[[3]]"]],[["4/1","前期繰越",cm(B0)],["3/31","[[2]]","[[4]]"],["","","[[3]]"]]);
  return fill("e_allow","p2_allow",q,[SL("売掛金",["売掛金","貸倒損失","貸倒引当金繰入","損益"]),B(need),SL("貸倒引当金繰入",["貸倒引当金繰入","貸倒損失","売掛金","損益","次期繰越"]),B(B0+add),B(add)],
  `貸倒れで引当金を使った：(借)貸倒引当金 ${cm(x)} (貸)売掛金。残高 ${cm(B0)}−${cm(x)}＝${yen(B0-x)}。設定額 ${cm(S0)}×${r}%＝${yen(need)}、繰入額＝${cm(need)}−${cm(B0-x)}＝${yen(add)}。合計 ${yen(B0+add)}。`,{pts:10});});

// ---------- 商品有高帳 ----------
P("k_stock","p2_stock",()=>{
  for(let tries=0;tries<200;tries++){
    const fifo=Math.random()<.5,q0=pick([10,20,30]),p0=pick([100,120,150,200]),q1=pick([20,30,40,50]),p1=p0+pick([10,20,30,40,50]),q2=ri(q0+5,q0+q1-10),q3=pick([20,30,40]),p3=p1+pick([-10,10,20,30]),q4=ri(10,q0+q1-q2+q3-5),sp=p3+pick([80,100,150]);
    let lots=[[q0,p0]],cogs=0,unit2=null;
    const recv=(q,p)=>{if(fifo)lots.push([q,p]);else{const Q=sum(lots.map(l=>l[0])),A=sum(lots.map(l=>l[0]*l[1]));const u=(A+q*p)/(Q+q);lots=[[Q+q,u]];}};
    const issue=q=>{let need=q,c=0;while(need>0){const l=lots[0],t=Math.min(need,l[0]);c+=t*l[1];l[0]-=t;need-=t;if(!l[0])lots.shift();}return c;};
    recv(q1,p1);const c1=issue(q2);recv(q3,p3);if(!fifo)unit2=lots[0][1];const c2=issue(q4);cogs=c1+c2;
    const endQ=sum(lots.map(l=>l[0])),endA=sum(lots.map(l=>l[0]*l[1]));
    if(![c1,c2,endA,unit2===null?0:unit2].every(v=>Number.isInteger(v)))continue;
    const sales=(q2+q4)*sp;
    const q=`次の資料から、${fifo?"先入先出法":"移動平均法"}で商品有高帳をつけたとき、空欄を答えなさい。<ul class="lst"><li>1日 前月繰越 ${q0}個 @${cm(p0)}円</li><li>5日 仕入 ${q1}個 @${cm(p1)}円</li><li>12日 売上 ${q2}個 @${cm(sp)}円（売価）</li><li>18日 仕入 ${q3}個 @${cm(p3)}円</li><li>25日 売上 ${q4}個 @${cm(sp)}円（売価）</li></ul>
    <p>12日の払出金額 [[0]] 円${fifo?"":"、18日の仕入後の平均単価 [[4]] 円"}</p><p>当月の売上原価 [[1]] 円、月末の残高（次月繰越）[[2]] 円</p><p>当月の売上総利益 [[3]] 円</p>`;
    const bl=[B(c1),B(cogs),B(endA),B(sales-cogs)];if(!fifo)bl.push(B(unit2));
    return fill("k_stock","p2_stock",q,bl,`${fifo?"先入先出法：古いものから払い出す。":"移動平均法：仕入のたびに平均単価を出し直す。"}12日の払出 ${yen(c1)}、25日の払出 ${yen(c2)}、売上原価 ${yen(cogs)}。次月繰越 ${endQ}個 ${yen(endA)}。売上高 ${(q2+q4)}個×${cm(sp)}＝${yen(sales)}、売上総利益 ${yen(sales-cogs)}。商品有高帳は原価で書くので、売価は売上高の計算にだけ使う。`,{pts:10});
  }
  return P2.find(g=>g.k==="p2_slip").fn();
});

// ---------- 補助簿の選択 ----------
const BOOKS_NEW=["現金出納帳","当座預金出納帳","仕入帳","売上帳","商品有高帳","売掛金元帳","買掛金元帳","固定資産台帳"];
const BOOKS_OLD=BOOKS_NEW.concat(["受取手形記入帳","支払手形記入帳"]);
const TRX=[
 ["商品を仕入れ、代金のうち半分は現金で支払い、残りは掛けとした。",["現金出納帳","仕入帳","商品有高帳","買掛金元帳"]],
 ["商品を掛けで売り上げ、当社負担の発送費を現金で支払った。",["売上帳","商品有高帳","売掛金元帳","現金出納帳"]],
 ["売掛金が当座預金口座に振り込まれた。",["当座預金出納帳","売掛金元帳"]],
 ["掛けで仕入れた商品の一部を返品した。",["仕入帳","商品有高帳","買掛金元帳"]],
 ["得意先から掛けで売り上げた商品が返品された。",["売上帳","商品有高帳","売掛金元帳"]],
 ["事務用のパソコンを購入し、代金は月末払いとした。",["固定資産台帳"]],
 ["備品を売却し、代金は当座預金口座に振り込まれた。",["当座預金出納帳","固定資産台帳"]],
 ["商品を売り上げ、受け取っていた手付金を差し引いた残額を現金で受け取った。",["売上帳","商品有高帳","現金出納帳"]],
 ["買掛金を小切手を振り出して支払った。",["当座預金出納帳","買掛金元帳"]],
 ["商品を仕入れ、代金は小切手を振り出して支払った。引取運賃は現金で支払った。",["当座預金出納帳","仕入帳","商品有高帳","現金出納帳"]]
];
const TRX_OLD=[["売掛金を約束手形で受け取った。",["受取手形記入帳","売掛金元帳"]],["買掛金の支払いのため約束手形を振り出した。",["支払手形記入帳","買掛金元帳"]]];
P("k_books","p2_books",()=>{
  const old=typeof RANGE!=="undefined"&&RANGE==="old",books=old?BOOKS_OLD:BOOKS_NEW,pool=old?TRX.concat(TRX_OLD):TRX,ts=shuffle(pool).slice(0,4);
  const q=`次の取引を記入する補助簿をすべて選びなさい（仕訳帳・総勘定元帳は除く）。`+ts.map((t,i)=>`<p class="trx">${i+1}. ${t[0]}<br>[[${i}]]</p>`).join("");
  return fill("k_books","p2_books",q,ts.map(t=>({a:t[1].slice().sort(),kind:"multi",opts:books})),ts.map((t,i)=>`${i+1}. ${t[1].join("・")}`).join("　")+"。商品が動けば必ず商品有高帳。掛けなら得意先・仕入先の元帳、現金・当座預金が動けば出納帳。",{pts:10});});

// ---------- 伝票（一部現金取引） ----------
P("k_slip","p2_slip",()=>{
  const sell=Math.random()<.5,x=R(100000,500000,10000),y=R(20000,x-50000,10000),mode=pick(["bunkai","gisei"]);
  const [main,kake,slip]=sell?["売上","売掛金","入金伝票"]:["仕入","買掛金","出金伝票"];
  const slipAcct=mode==="bunkai"?main:kake,amt=mode==="bunkai"?x-y:x;
  const q=`商品 ${yen(x)} を${sell?"売り上げ":"仕入れ"}、代金のうち ${yen(y)} は現金で${sell?"受け取り":"支払い"}、残額は掛けとした。${slip}に「${slipAcct} ${cm(y)}」と記入したとき、振替伝票の記入を答えなさい。
  <table class="qt"><tr><th>借方科目</th><th>金額</th><th>貸方科目</th><th>金額</th></tr><tr><td>[[0]]</td><td>[[1]]</td><td>[[2]]</td><td>[[3]]</td></tr></table>`;
  const opts=["売上","仕入","売掛金","買掛金","現金","前受金","前払金"];
  const d=sell?kake:main,c=sell?main:kake;
  return fill("k_slip","p2_slip",q,[SL(d,opts),B(amt),SL(c,opts),B(amt)],
  mode==="bunkai"?`${slip}の科目が「${main}」なので、取引を現金分と掛け分に分ける方法。振替伝票は掛け分だけ：(借)${d} ${cm(x-y)} (貸)${c} ${cm(x-y)}。`
  :`${slip}の科目が「${kake}」なので、いったん全額を掛けにした（擬制した）方法。振替伝票は全額：(借)${d} ${cm(x)} (貸)${c} ${cm(x)}。現金分は${slip}で${kake}を決済したことにする。`,{pts:10});});

// ---------- 語句の穴埋め ----------
const WORDS=[
 ["取引を日付順に記入する帳簿を（ ）という。","仕訳帳"],
 ["勘定科目ごとに記録をまとめる帳簿を（ ）という。","総勘定元帳"],
 ["仕訳帳と総勘定元帳をあわせて（ ）という。","主要簿"],
 ["得意先ごとの売掛金の明細を記録する補助簿を（ ）という。","売掛金元帳"],
 ["商品の種類ごとに受入・払出・残高を記録する補助簿を（ ）という。","商品有高帳"],
 ["総勘定元帳への転記が正しいかを確かめるために作る表を（ ）という。","試算表"],
 ["期首に前期末の経過勘定を元に戻す仕訳を（ ）という。","再振替仕訳"],
 ["固定資産の価値の減少を費用として配分する手続きを（ ）という。","減価償却"],
 ["減価償却費を固定資産から直接減らさず、累計額の勘定に記入する方法を（ ）という。","間接法"],
 ["決算で当期の収益と費用を集めて当期純利益を計算する勘定を（ ）勘定という。","損益"],
 ["当期純利益は決算で（ ）勘定へ振り替える。","繰越利益剰余金"],
 ["当座預金の残高を超えて引き出せる契約を（ ）契約という。","当座借越"],
 ["小口現金の支払額をそのつど補給して一定額に保つ方法を（ ）という。","定額資金前渡法"],
 ["資産・負債・純資産の勘定は、残高を（ ）として次期に繰り越す。","次期繰越"],
 ["収益と費用をまとめて一定期間の経営成績を表す書類を（ ）という。","損益計算書"],
 ["一定時点の資産・負債・純資産をまとめて財政状態を表す書類を（ ）という。","貸借対照表"],
 ["取引の証拠となる納品書・請求書・領収書などを（ ）という。","証ひょう"],
 ["現金の帳簿残高と実際有高の不一致を一時的に処理する勘定を（ ）という。","現金過不足"],
 ["前期以前に貸倒れ処理した債権を回収したときに使う収益の勘定を（ ）という。","償却債権取立益"],
 ["固定資産の価値を高める支出を（ ）という。","資本的支出"]
];
P("k_basic","p2_words",()=>{
  const ws=shuffle(WORDS).slice(0,5),opts=ws.map(w=>w[1]).concat(shuffle(WORDS.filter(w=>!ws.includes(w))).slice(0,4).map(w=>w[1]));
  const q=`次の文の空欄に当てはまる語句を選びなさい。`+ws.map((w,i)=>`<p class="trx">${i+1}. ${w[0].replace("（ ）",`[[${i}]]`)}</p>`).join("");
  return fill("k_basic","p2_words",q,ws.map(w=>SL(w[1],opts)),ws.map((w,i)=>`${i+1}. ${w[1]}`).join("　"),{pts:10});});

// ---------- 決算振替（損益勘定） ----------
P("z_close","p2_close",()=>{
  const sales=R(3000000,6000000,10000),fee=R(20000,150000,1000),cogs=Math.round(sales*pick([0.55,0.6,0.65])/1000)*1000,sal=R(500000,1200000,10000),rent=R(200000,600000,10000),dep=R(50000,200000,1000),tax=0;
  const pre=sales+fee-cogs-sal-rent-dep;if(pre<=0)return P2.find(g=>g.k==="p2_close").fn();
  const T=Math.round(pre*0.3),ni=pre-T,re0=R(300000,1500000,10000);
  const q=`次の資料から、損益勘定と繰越利益剰余金勘定の空欄を答えなさい（法人税等は税引前当期純利益の30%）。
  <ul class="lst"><li>売上 ${yen(sales)}、受取手数料 ${yen(fee)}</li><li>仕入（売上原価）${yen(cogs)}、給料 ${yen(sal)}、支払家賃 ${yen(rent)}、減価償却費 ${yen(dep)}</li><li>繰越利益剰余金の期首残高 ${yen(re0)}（期中の配当なし）</li></ul>`+
  tacct("損益",[["3/31","仕入",cm(cogs)],["3/31","給料",cm(sal)],["3/31","支払家賃",cm(rent)],["3/31","減価償却費",cm(dep)],["3/31","法人税、住民税及び事業税","[[0]]"],["3/31","[[1]]","[[2]]"]],[["3/31","売上",cm(sales)],["3/31","受取手数料",cm(fee)]])+
  tacct("繰越利益剰余金",[["3/31","次期繰越","[[3]]"]],[["4/1","前期繰越",cm(re0)],["3/31","損益","[[4]]"]]);
  return fill("z_close","p2_close",q,[B(T),SL("繰越利益剰余金",["繰越利益剰余金","資本金","次期繰越","損益","利益準備金"]),B(ni),B(re0+ni),B(ni)],
  `税引前当期純利益＝収益 ${cm(sales+fee)}−費用 ${cm(cogs+sal+rent+dep)}＝${yen(pre)}。法人税等 ${yen(T)}、当期純利益 ${yen(ni)} を繰越利益剰余金へ振り替える。次期繰越 ${cm(re0)}＋${cm(ni)}＝${yen(re0+ni)}。`,{pts:10});});

// ---------- 勘定記入：備品と減価償却累計額（期中取得・月割） ----------
P("f_dep","p2_fixed",()=>{
  const n=pick([4,5,8]),C1=n*R(60000,200000,10000),y=ri(1,n-2),A1=C1/n*y,X2=n*12*R(2000,10000,1000),mm=ri(2,10),depOld=C1/n,depNew=X2/n*(12-mm+1)/12,dep=depOld+depNew;
  const md=`${(mm+3-1)%12+1}/1`;
  const q=`当社（会計期間4月1日〜3月31日）は備品を定額法（残存価額ゼロ、耐用年数 ${n}年）、間接法で償却している。期首の備品 ${yen(C1)}（前期以前に取得）に加え、当期の${mName(mm)}1日に備品 ${yen(X2)} を購入し、代金は月末払いとした。期中取得分は月割で償却する。空欄を答えなさい。`+
   tacct("備品",[["4/1","前期繰越",cm(C1)],[md,"未払金",cm(X2)]],[["3/31","次期繰越","[[0]]"]])+
   tacct("備品減価償却累計額",[["3/31","次期繰越","[[3]]"]],[["4/1","前期繰越",cm(A1)],["3/31","[[1]]","[[2]]"]])+
   `<p>期中に取得した備品の期末の帳簿価額 [[4]] 円</p>`;
  return fill("f_dep","p2_fixed",q,[B(C1+X2),SL("減価償却費",["減価償却費","備品","損益","未払金","次期繰越"]),B(dep),B(A1+dep),B(X2-depNew)],
  `備品の次期繰越＝${cm(C1)}＋${cm(X2)}＝${yen(C1+X2)}（取得原価のまま。間接法なので減らさない）。減価償却費：期首分 ${cm(C1)}÷${n}＝${yen(depOld)}、期中取得分 ${cm(X2)}÷${n}×${12-mm+1}/12＝${yen(depNew)}、合計 ${yen(dep)}。累計額の次期繰越＝${cm(A1)}＋${cm(dep)}＝${yen(A1+dep)}。期中取得分の帳簿価額＝${cm(X2)}−${cm(depNew)}＝${yen(X2-depNew)}。`,{pts:10});});

// ---------- 補助元帳：売掛金元帳／買掛金元帳 ----------
P("k_books","p2_ledger",()=>{
  const sell=Math.random()<.6,who=shop(),b0=R(100000,400000,1000),x1=R(100000,400000,1000),rt=R(5000,40000,1000),y=R(100000,b0+x1-rt-20000,1000),x2=R(50000,300000,1000);
  const [book,inc,ret,pay]=sell?["売掛金元帳","売上","返品","普通預金に振込み"]:["買掛金元帳","仕入","返品","普通預金から支払い"];
  const rows=[["1","前月繰越",sell?b0:"",sell?"":b0],["6",inc,sell?x1:"",sell?"":x1],["10",ret,sell?"":rt,sell?rt:""],["15",pay,sell?"":y,sell?y:""],["22",inc,sell?x2:"",sell?"":x2]];
  let bal=0;const bals=rows.map(r=>{bal+=sell?((r[2]||0)-(r[3]||0)):((r[3]||0)-(r[2]||0));return bal;});
  const end=bals[4],totD=sum(rows.map(r=>r[2]||0))+(sell?0:end),totC=sum(rows.map(r=>r[3]||0))+(sell?end:0);
  const tbl=`<table class="qt ldg"><caption>${book}（${who}）</caption><colgroup><col style="width:9%"><col style="width:27%"><col style="width:21%"><col style="width:21%"><col style="width:22%"></colgroup><tr><th>日</th><th>摘要</th><th>借方</th><th>貸方</th><th>残高</th></tr>${rows.map((r,i)=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="num">${r[2]===""?"":cm(r[2])}</td><td class="num">${r[3]===""?"":cm(r[3])}</td><td class="num">${i===2?"[[0]]":i===4?"[[1]]":cm(bals[i])}</td></tr>`).join("")}<tr><td>31</td><td>次月繰越</td><td class="num">${sell?"":"[[2]]"}</td><td class="num">${sell?"[[2]]":""}</td><td></td></tr><tr class="tot"><td></td><td>合計</td><td class="num">[[3]]</td><td class="num">${cm(sell?totC:totD)}</td><td></td></tr></table>`;
  const q=`次の${who}に対する${sell?"売掛金":"買掛金"}の取引を${book}に記入した。空欄の金額を答えなさい。${tbl}<p>月末に${who}${sell?"から受け取る":"に支払う"}べき残高は総勘定元帳の${sell?"売掛金":"買掛金"}勘定のうちいくらか。[[4]] 円</p>`;
  return fill("k_books","p2_ledger",q,[B(bals[2]),B(bals[4]),B(end),B(sell?totD:totC),B(end)],
  `${sell?"売掛金は借方で増え、貸方（返品・回収）で減る":"買掛金は貸方で増え、借方（返品・支払い）で減る"}。10日の残高 ${yen(bals[2])}、22日の残高 ${yen(end)}。次月繰越は残高と同額を反対側に書いて締め切る。合計は借方・貸方とも ${yen(sell?totD:totC)}。`,{pts:10});});

// ---------- 伝票と仕訳日計表 ----------
P("k_slip","p2_nikkei",()=>{
  const a1=R(30000,150000,1000),a2=R(20000,100000,1000),b1=R(30000,120000,1000),b2=R(3000,20000,1000),c1=R(50000,200000,1000),c2=R(50000,200000,1000);
  const slips=`<ul class="lst"><li>入金伝票：売掛金 ${cm(a1)}</li><li>入金伝票：売上 ${cm(a2)}</li><li>出金伝票：買掛金 ${cm(b1)}</li><li>出金伝票：消耗品費 ${cm(b2)}</li><li>振替伝票：(借)売掛金 ${cm(c1)} (貸)売上 ${cm(c1)}</li><li>振替伝票：(借)仕入 ${cm(c2)} (貸)買掛金 ${cm(c2)}</li></ul>`;
  const tot=a1+a2+b1+b2+c1+c2;
  const q=`本日作成した伝票は次のとおりである。仕訳日計表の空欄を答えなさい。${slips}<table class="qt"><caption>仕訳日計表</caption><tr><th>借方</th><th>勘定科目</th><th>貸方</th></tr>
  <tr><td>[[0]]</td><td>現金</td><td>[[1]]</td></tr><tr><td>[[2]]</td><td>売掛金</td><td>${cm(a1)}</td></tr><tr><td>${cm(b1)}</td><td>買掛金</td><td>${cm(c2)}</td></tr><tr><td></td><td>売上</td><td>[[3]]</td></tr><tr><td>${cm(c2)}</td><td>仕入</td><td></td></tr><tr><td>${cm(b2)}</td><td>消耗品費</td><td></td></tr><tr class="tot"><td>[[4]]</td><td>合計</td><td>${cm(tot)}</td></tr></table>`;
  return fill("k_slip","p2_nikkei",q,[B(a1+a2),B(b1+b2),B(c1),B(a2+c1),B(tot)],
  `入金伝票は (借)現金、出金伝票は (貸)現金。現金 借方 ${cm(a1)}＋${cm(a2)}＝${yen(a1+a2)}、貸方 ${cm(b1)}＋${cm(b2)}＝${yen(b1+b2)}。売上は入金伝票 ${cm(a2)} と振替伝票 ${cm(c1)} の合計 ${yen(a2+c1)}。借方合計と貸方合計は一致する（${yen(tot)}）。`,{pts:10});});

// ---------- 合計残高試算表の作成 ----------
P("k_tb","p2_tbmake",()=>{
  const op={"現金":R(100000,300000,1000),"普通預金":R(500000,1500000,1000),"売掛金":R(300000,800000,1000),"繰越商品":R(100000,300000,1000),"備品":R(200000,600000,10000),"買掛金":R(200000,600000,1000),"借入金":R(300000,800000,100000)};
  const a=R(50000,200000,1000),b=R(300000,900000,1000),c=R(200000,op["売掛金"]+b-100000,1000),d=R(300000,700000,1000),e=R(150000,op["買掛金"]+d-100000,1000),f=R(200000,400000,10000),g=R(50000,120000,1000);
  const TR=[["現金","売上",a,"商品を売り上げ、代金は現金で受け取った"],["売掛金","売上",b,"商品を掛けで売り上げた"],["普通預金","売掛金",c,"売掛金が普通預金に振り込まれた"],["仕入","買掛金",d,"商品を掛けで仕入れた"],["買掛金","普通預金",e,"買掛金を普通預金から支払った"],["給料","普通預金",f,"給料を普通預金から支払った"],["支払家賃","現金",g,"家賃を現金で支払った"]];
  const drA=["現金","普通預金","売掛金","繰越商品","備品","仕入","給料","支払家賃"];
  const T={};const add=(k,side,v)=>{T[k]=T[k]||[0,0];T[k][side]+=v;};
  for(const[k,v]of Object.entries(op))add(k,drA.includes(k)?0:1,v);
  const eqT=sum(Object.entries(op).map(([k,v])=>drA.includes(k)?v:-v));add("資本金",1,eqT);
  for(const[dr,cr,v]of TR){add(dr,0,v);add(cr,1,v);}
  if(T["普通預金"][0]-T["普通預金"][1]<=0)return P2.find(x=>x.k==="p2_tbmake").fn();
  const bal=k=>Math.abs(T[k][0]-T[k][1]),total=sum(Object.values(T).map(x=>x[0]));
  const q=`前月末の残高は、現金 ${yen(op["現金"])}・普通預金 ${yen(op["普通預金"])}・売掛金 ${yen(op["売掛金"])}・繰越商品 ${yen(op["繰越商品"])}・備品 ${yen(op["備品"])}・買掛金 ${yen(op["買掛金"])}・借入金 ${yen(op["借入金"])}・資本金 ${yen(eqT)} だった。当月の取引（合計）は次のとおり。<ol class="lst">${TR.map(t=>`<li>${t[3]}：${yen(t[2])}</li>`).join("")}</ol>月末の合計残高試算表について答えなさい。
  <table class="qt"><tr><th>項目</th><th>金額</th></tr><tr><td>現金の残高</td><td>[[0]]</td></tr><tr><td>普通預金の借方合計</td><td>[[1]]</td></tr><tr><td>売掛金の残高</td><td>[[2]]</td></tr><tr><td>買掛金の貸方合計</td><td>[[3]]</td></tr><tr><td>買掛金の残高</td><td>[[4]]</td></tr><tr><td>合計欄（借方合計＝貸方合計）</td><td>[[5]]</td></tr></table>`;
  return fill("k_tb","p2_tbmake",q,[B(bal("現金")),B(T["普通預金"][0]),B(bal("売掛金")),B(T["買掛金"][1]),B(bal("買掛金")),B(total)],
  `合計欄は前月末の残高に当月の増減をそれぞれ足す。現金 ${cm(op["現金"])}＋${cm(a)}−${cm(g)}＝${yen(bal("現金"))}。普通預金の借方合計 ${cm(op["普通預金"])}＋${cm(c)}＝${yen(T["普通預金"][0])}。売掛金 ${cm(op["売掛金"])}＋${cm(b)}−${cm(c)}＝${yen(bal("売掛金"))}。買掛金の貸方合計 ${cm(op["買掛金"])}＋${cm(d)}＝${yen(T["買掛金"][1])}、残高 ${yen(bal("買掛金"))}。合計欄 ${yen(total)}。`,{pts:10});});
