// 共通の小さな道具
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const sum=a=>a.reduce((s,v)=>s+v,0);
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// a 以上 b 以下で step の倍数
const R=(a,b,step)=>a+step*ri(0,Math.floor((b-a)/step));
// 金額の表示 1,234,000
const cm=n=>Math.round(n).toLocaleString("ja-JP");
const yen=n=>cm(n)+"円";
// 取引先などの名前
const SHOP=["青葉商店","若葉商事","東西商店","南北物産","大和商店","さくら商事","みなと商店","ひかり物産"];
const shop=()=>pick(SHOP);
const MONTH=["4月","5月","6月","7月","8月","9月","10月","11月","12月","1月","2月","3月"];
// 会計期間は4月1日〜3月31日。m は 4月を1とする月の番号
const mName=m=>MONTH[(m-1)%12];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
