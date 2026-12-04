// 第3問：決算。決算整理前残高試算表と決算整理事項を作り、整理後の試算表・損益計算書・貸借対照表を計算する
// 勘定は {科目: 残高}（借方の科目は借方残、貸方の科目は貸方残を正で持つ）
const DR_ACCTS=["現金","当座預金","普通預金","売掛金","繰越商品","貯蔵品","前払保険料","未収手数料","仮払金","仮払法人税等","仮払消費税","備品","建物","土地","現金過不足",
 "仕入","給料","保険料","支払家賃","通信費","旅費交通費","水道光熱費","租税公課","貸倒引当金繰入","減価償却費","雑損","支払利息","法人税、住民税及び事業税"];
const CR_ACCTS=["買掛金","借入金","未払利息","未払家賃","前受手数料","未払法人税等","未払消費税","仮受消費税","貸倒引当金","備品減価償却累計額","建物減価償却累計額","資本金","繰越利益剰余金","当座借越",
 "売上","受取手数料","雑益"];
const isDr=a=>DR_ACCTS.includes(a);
const REVENUE=["売上","受取手数料","雑益"],EXPENSE=["仕入","給料","保険料","支払家賃","通信費","旅費交通費","水道光熱費","租税公課","貸倒引当金繰入","減価償却費","雑損","支払利息","法人税、住民税及び事業税"];

function genClosing(){
 for(let tries=0;tries<300;tries++){
  const bank=pick(["当座預金","普通預金"]),tb={};
  const put=(a,v)=>{tb[a]=(tb[a]||0)+v;};
  // ---- 決算整理前残高試算表 ----
  const sales=R(5000000,9000000,10000),buy=Math.round(sales*pick([0.6,0.62,0.65,0.68])/1000)*1000;
  put("現金",R(150000,500000,1000));put(bank,R(800000,2500000,1000));put("売掛金",R(600000,1500000,10000));put("繰越商品",R(200000,500000,1000));
  const eq=R(400000,1200000,100000)/100000*100000,eqN=pick([4,5,8]);put("備品",eq);
  const eqY=ri(1,eqN-2);put("備品減価償却累計額",eq/eqN*eqY);
  const hasBld=Math.random()<.5;let bld=0,bldN=0;if(hasBld){bld=R(2000000,6000000,1000000);bldN=pick([20,25,40]);put("建物",bld);put("建物減価償却累計額",bld/bldN*ri(2,8));}
  if(Math.random()<.4)put("土地",R(1000000,3000000,500000));
  put("仕入",buy);put("売上",sales);put("給料",R(800000,1600000,10000));put("支払家賃",R(300000,720000,12000));put("通信費",R(30000,90000,1000));put("旅費交通費",R(20000,80000,1000));put("水道光熱費",R(40000,120000,1000));
  put("受取手数料",R(30000,150000,1000));put("買掛金",R(400000,1000000,10000));
  const loan=Math.random()<.6?R(500000,2000000,100000):0;if(loan){put("借入金",loan);}
  put("貸倒引当金",R(3000,15000,1000));
  const taxPaid=R(50000,150000,10000);put("仮払法人税等",taxPaid);
  const insM=ri(3,11),insX=12*R(3000,12000,1000);put("保険料",insX);
  // ---- 決算整理事項（いくつかを選ぶ） ----
  const adj=[],J=[];const jj=(d,c,amt)=>{J.push([d,c,amt]);};
  const opt=shuffle(["kabusoku","uncollected","karibarai","chozo","interest","fee"]).slice(0,ri(3,4));
  if(opt.includes("kabusoku")){const dr=Math.random()<.6,d=R(3000,12000,1000),x=R(1000,d-1000,1000);
    if(dr){put("現金過不足",d);adj.push(`現金過不足（借方残高）${yen(d)} のうち ${yen(x)} は通信費の記入漏れと判明したが、残りは原因不明のため雑損とする。`);jj("通信費","現金過不足",x);jj("雑損","現金過不足",d-x);}
    else{tb["現金過不足"]=-d;adj.push(`現金過不足（貸方残高）${yen(d)} のうち ${yen(x)} は受取手数料の記入漏れと判明したが、残りは原因不明のため雑益とする。`);jj("現金過不足","受取手数料",x);jj("現金過不足","雑益",d-x);}}
  if(opt.includes("uncollected")){const u=R(30000,200000,10000);adj.push(`売掛金 ${yen(u)} が${bank}口座に振り込まれていたが、未記帳である。`);jj(bank,"売掛金",u);}
  if(opt.includes("karibarai")){const k=R(20000,80000,1000);put("仮払金",k);adj.push(`仮払金 ${yen(k)} は従業員の出張旅費の概算払いで、全額が旅費交通費であることが判明した。`);jj("旅費交通費","仮払金",k);}
  if(opt.includes("chozo")){const s=R(2000,9000,100);adj.push(`郵便切手の未使用分が ${yen(s)} ある（購入時に通信費で処理）。`);jj("貯蔵品","通信費",s);}
  if(opt.includes("interest")&&loan){const r=pick([1.2,2.4,3,3.6]),m=ri(2,6),i=Math.round(loan*r/100*m/12);adj.push(`借入金（年利率 ${r}%、利息は返済時に支払う）の当期分の利息 ${m}か月分が未払いである。`);jj("支払利息","未払利息",i);}
  if(opt.includes("fee")){const f=R(5000,30000,1000);if(Math.random()<.5){adj.push(`受取手数料のうち ${yen(f)} は次期分である。`);jj("受取手数料","前受手数料",f);}else{adj.push(`手数料の未収分が ${yen(f)} ある。`);jj("未収手数料","受取手数料",f);}}
  // 必ず出す整理
  const end=R(200000,500000,1000);adj.push(`期末商品棚卸高は ${yen(end)} である。売上原価は「仕入」の行で計算する。`);
  // 貸倒引当金は売掛金の整理後残高で
  const pre={};Object.assign(pre,tb);
  const tmp=apply(tb,J);const r=pick([1,2,3]);const need=tmp["売掛金"]*r/100,allowAdd=need-tmp["貸倒引当金"];
  adj.push(`売掛金の期末残高に対して ${r}% の貸倒引当金を差額補充法で設定する。`);
  adj.push(`備品は定額法（残存価額ゼロ、耐用年数 ${eqN}年）${hasBld?`、建物は定額法（残存価額ゼロ、耐用年数 ${bldN}年）`:""}で減価償却を行う。`);
  adj.push(`保険料は毎年${mName(insM)}1日に1年分を支払っている。未経過分を繰り延べる。`);
  const pre_ins=insX/12*(insM-1);
  jj("仕入","繰越商品",tb["繰越商品"]);jj("繰越商品","仕入",end);
  if(allowAdd>0)jj("貸倒引当金繰入","貸倒引当金",allowAdd);else if(allowAdd<0)jj("貸倒引当金","貸倒引当金戻入",-allowAdd);
  jj("減価償却費","備品減価償却累計額",eq/eqN);if(hasBld)jj("減価償却費","建物減価償却累計額",bld/bldN);
  jj("前払保険料","保険料",pre_ins);
  // 資本金で貸借を合わせる
  const re0=R(200000,1200000,10000);tb["繰越利益剰余金"]=re0;
  let drT=0,crT=0;for(const[a,v]of Object.entries(tb)){if(a==="資本金")continue;if(isDr(a))drT+=v;else crT+=v;}
  let cap=drT-crT;const capR=Math.ceil(cap/1000000)*1000000;tb["現金"]+=capR-cap;cap=capR;tb["資本金"]=cap;
  if(cap<1000000||allowAdd<=0)continue;
  const J2=J.slice();let after=apply(tb,J2);
  // 法人税等（税引前当期純利益の30%）
  const rev=sum(REVENUE.map(a=>after[a]||0)),exp=sum(EXPENSE.map(a=>after[a]||0)),pretax=rev-exp;
  if(pretax<200000||pretax%100!==0)continue;
  const T=pretax*0.3;if(!Number.isInteger(T)||T<=taxPaid)continue;
  adj.push(`法人税、住民税及び事業税は税引前当期純利益の30%とする。仮払法人税等との差額は未払法人税等とする。`);
  J2.push(["法人税、住民税及び事業税","仮払法人税等",taxPaid]);J2.push(["法人税、住民税及び事業税","未払法人税等",T-taxPaid]);
  after=apply(tb,J2);
  const ni=pretax-T;
  return {bank,tb,adj,J:J2,after,ni,pretax,T,eq,hasBld};
 }
}
// 決算整理仕訳を残高に反映する
function apply(tb,J){
  const t=Object.assign({},tb);
  const addA=(a,v)=>{t[a]=(t[a]||0)+v;};
  for(const[d,c,amt]of J){
    if(d==="現金過不足"){addA("現金過不足",amt);}else addA(d,isDr(d)?amt:-amt);
    if(c==="現金過不足"){addA("現金過不足",-amt);}else addA(c,isDr(c)?-amt:amt);
  }
  // 貸倒引当金戻入は収益として扱う（今回は出さない）
  for(const a of Object.keys(t))if(t[a]===0)delete t[a];
  return t;
}
// 決算整理前残高試算表を表にする（現金過不足は符号で借方・貸方）
function tbTable(tb,title){
  const rowsD=Object.entries(tb).filter(([a,v])=>(isDr(a)&&v>0)&&a!=="現金過不足"||(a==="現金過不足"&&v>0)),rowsC=Object.entries(tb).filter(([a,v])=>(!isDr(a)&&v>0)||(a==="現金過不足"&&v<0));
  const order=DR_ACCTS.concat(CR_ACCTS),all=rowsD.map(r=>[r[0],r[1],""]).concat(rowsC.map(r=>[r[0],"",Math.abs(r[1])])).sort((x,y)=>order.indexOf(x[0])-order.indexOf(y[0]));
  const td=sum(rowsD.map(r=>r[1])),tc=sum(rowsC.map(r=>Math.abs(r[1])));
  return `<table class="qt tb"><caption>${title}</caption><tr><th>借方</th><th>勘定科目</th><th>貸方</th></tr>${all.map(r=>`<tr><td class="num">${r[1]===""?"":cm(r[1])}</td><td>${r[0]}</td><td class="num">${r[2]===""?"":cm(r[2])}</td></tr>`).join("")}<tr class="tot"><td class="num">${cm(td)}</td><td>合計</td><td class="num">${cm(tc)}</td></tr></table>`;
}
const jeLine=([d,c,a])=>`(借)${d} ${cm(a)}　(貸)${c} ${cm(a)}`;

// 出題の形：決算整理後残高試算表／損益計算書と貸借対照表
const P3=[];
P3.push({t:"z_ws",k:"p3_atb",fn:()=>{
  const g=genClosing(),A=g.after,ask=[];
  const cands=["売掛金","繰越商品","貯蔵品","前払保険料","未収手数料","仕入","通信費","旅費交通費","保険料","貸倒引当金","備品減価償却累計額","建物減価償却累計額","未払利息","前受手数料","未払法人税等","貸倒引当金繰入","減価償却費","雑損","雑益","受取手数料","支払利息","法人税、住民税及び事業税",g.bank];
  const pool=shuffle(cands.filter(a=>A[a]!==undefined&&A[a]!==g.tb[a]||["仕入","減価償却費","貸倒引当金繰入","法人税、住民税及び事業税","未払法人税等"].includes(a)&&A[a]!==undefined));
  const items=[...new Set(["仕入","減価償却費","未払法人税等"].concat(pool))].slice(0,10);
  const totalD=sum(Object.entries(A).filter(([a,v])=>isDr(a)&&v>0||a==="現金過不足"&&v>0).map(x=>x[1]));
  const q=`次の決算整理前残高試算表と決算整理事項にもとづいて、決算整理後残高試算表の金額を答えなさい。会計期間は4月1日〜3月31日。${tbTable(g.tb,"決算整理前残高試算表")}<p><b>決算整理事項</b></p><ol class="lst">${g.adj.map(x=>`<li>${x}</li>`).join("")}</ol><p><b>決算整理後残高試算表（一部）</b></p><table class="qt"><tr><th>勘定科目</th><th>金額</th></tr>${items.map((a,i)=>`<tr><td>${a}</td><td>[[${i}]]</td></tr>`).join("")}<tr><td>借方合計</td><td>[[${items.length}]]</td></tr></table>`;
  const blanks=items.map(a=>B(Math.abs(A[a]))).concat([B(totalD)]);
  return fill("z_ws","p3_atb",q,blanks,`決算整理仕訳：<br>${g.J.map(jeLine).join("<br>")}<br>税引前当期純利益 ${yen(g.pretax)}、法人税等 ${yen(g.T)}、当期純利益 ${yen(g.ni)}。整理後の残高＝整理前±整理仕訳。借方合計には新しくできた科目（貸倒引当金繰入・減価償却費・前払保険料など）も入る。`,{pts:35,big:true});
}});
P3.push({t:"z_fs",k:"p3_fs",fn:()=>{
  const g=genClosing(),A=g.after,v=a=>A[a]||0;
  const ar=v("売掛金"),al=v("貸倒引当金"),eqA=v("備品減価償却累計額"),bA=v("建物減価償却累計額");
  const items=[
   ["損益計算書","売上原価",v("仕入")],["損益計算書","貸倒引当金繰入",v("貸倒引当金繰入")],["損益計算書","減価償却費",v("減価償却費")],["損益計算書","保険料",v("保険料")],["損益計算書","通信費",v("通信費")],
   ["損益計算書","法人税、住民税及び事業税",g.T],["損益計算書","当期純利益",g.ni],
   ["貸借対照表","売掛金から控除する貸倒引当金",al],["貸借対照表","商品",v("繰越商品")],["貸借対照表","前払費用",v("前払保険料")],["貸借対照表","備品から控除する減価償却累計額",eqA],
   ["貸借対照表","未払法人税等",v("未払法人税等")],["貸借対照表","繰越利益剰余金",v("繰越利益剰余金")+g.ni]];
  if(v("雑損"))items.push(["損益計算書","雑損",v("雑損")]);if(v("雑益"))items.push(["損益計算書","雑益",v("雑益")]);
  if(v("貯蔵品"))items.push(["貸借対照表","貯蔵品",v("貯蔵品")]);if(v("未払利息"))items.push(["貸借対照表","未払費用",v("未払利息")]);
  if(v("前受手数料"))items.push(["貸借対照表","前受収益",v("前受手数料")]);if(v("未収手数料"))items.push(["貸借対照表","未収収益",v("未収手数料")]);
  const keep=["当期純利益","繰越利益剰余金","売上原価"],sel=items.filter(x=>keep.includes(x[1])).concat(shuffle(items.filter(x=>!keep.includes(x[1]))).slice(0,9));
  sel.sort((a,b)=>a[0]===b[0]?0:a[0]==="損益計算書"?-1:1);
  const q=`次の決算整理前残高試算表と決算整理事項にもとづいて、損益計算書と貸借対照表の金額を答えなさい。会計期間は4月1日〜3月31日。${tbTable(g.tb,"決算整理前残高試算表")}<p><b>決算整理事項</b></p><ol class="lst">${g.adj.map(x=>`<li>${x}</li>`).join("")}</ol><table class="qt"><tr><th>表</th><th>表示科目</th><th>金額</th></tr>${sel.map((x,i)=>`<tr><td>${x[0]==="損益計算書"?"P/L":"B/S"}</td><td>${x[1]}</td><td>[[${i}]]</td></tr>`).join("")}</table>`;
  return fill("z_fs","p3_fs",q,sel.map(x=>B(x[2])),`決算整理仕訳：<br>${g.J.map(jeLine).join("<br>")}<br>表示のポイント：仕入→売上原価、繰越商品→商品、前払保険料→前払費用、未払利息→未払費用。貸倒引当金・減価償却累計額は資産から差し引く形で表示。繰越利益剰余金＝整理前 ${cm(v("繰越利益剰余金"))}＋当期純利益 ${cm(g.ni)}。`,{pts:35,big:true});
}});
