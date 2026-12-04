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
