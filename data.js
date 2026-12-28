// بيقرا الأسئلة من questions/*.json ويحوّل المعلومات (facts) ونص القرآن لأسئلة كاملة في CATS
const CATS=[],EXTRA={};
// ترتيب الأقسام مهم: أول 6 «إسلاميات» والباقي «منوعات»، وبيأثر على ترتيب الأسئلة المحفوظ
const CAT_IDS=['quran','sira','khulafa','bayt','anbia','fiqh','film','song','hist','geo','sci','foot','sport','imp'];
const LEVEL={easy:0,medium:1,hard:2,impossible:3};
const RND=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return()=>{h=(Math.imul(h^h>>>15,h|1)+0x6D2B79F5)>>>0;let t=h^h>>>14;return(t>>>0)/4294967296}};
const mix=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const near=(b,pool)=>/^\d/.test(b)?[...pool].sort((x,y)=>Math.abs(parseInt(x)-parseInt(b))-Math.abs(parseInt(y)-parseInt(b))).slice(0,5):pool;
// بنخلي الاختيارات الغلط من نفس النوع (ست مع ستات وراجل مع رجالة) عشان الإجابة ما تبانش
const FEM=/^(السيدة|أم(?! القرى)|سمية|نسيبة|أسماء|تماضر|رُفيدة|فاطمة|صفية|خديجة|عائشة|حفصة|سودة|زينب|جويرية|ميمونة|آمنة|حليمة|رقية|ثويبة|الشيماء|هاجر|سارة|آسية|بلقيس|هند|لبابة|خولة|مارية|أمامة|أميمة|شادية|وردة|نجاة|صباح|فايزة|ليلى|أسمهان|عفاف|شريفة|هدى|عايدة|رجاء|فيروز|سعاد|فاتن|سناء|آمال|بوسي|سهير|إسعاد|صابرين|نادية|منى|عبلة|نجوى|تحية|نجمة|زوزو|إنعام|لطيفة|حتشبسوت|كليوباترا|نفرتيتي|نفرتاري|تي$|شجر الدر|ماري كوري|سيرينا|أنس جابر|فريال|جيانا|هداية|نور الشربيني|رنيم|فريدة|سيمون|ناديا|عبير|نيكول|كاتي|لاريسا|نوال|غادة|نيللي|يسرا|ياسمين|دنيا|منة|زينة|مي |حنان|نور$|مايا|رحمة|سماح)/;
const kin=(b,P,key)=>{const f=FEM.test(b),s=P.filter(o=>FEM.test(key(o))===f);return new Set(s.map(key)).size>=3?s:P};
// files: محتوى ملفات الأقسام بنفس ترتيب CAT_IDS. QURAN: محتوى quran-ayat.json
function buildQuestions(files,QURAN){
const FACTS=[],LEVELS={};
for(const f of files){
  const q=[[],[],[],[]].slice(0,f.id==='imp'?4:3);for(const k in f.questions)q[LEVEL[k]]=f.questions[k];
  CATS.push({id:f.id,n:f.name,q});
  LEVELS[f.id]=f.levels.map(x=>[new RegExp(x.match),LEVEL[x.level]]);
  for(const g of f.facts)FACTS.push({c:f.id,l:LEVEL[g.level],f:g.question,r:g.reverse,p:g.answers.map(([a,b,e=[]])=>({a,b,e}))});
}
for(const c of CATS){const old=c.q;c.q=old.map(()=>[]);old.forEach((L,l)=>L.forEach(q=>c.q[(LEVELS[c.id]||[]).find(([re])=>re.test(q[0]+'|'+q[1]))?.[1]??l].push(q)))}
const seen=new Set();for(const c of CATS)for(const l of c.q)for(const q of l)seen.add(q[0]+q[1]);
// السؤال المعكوس (rev) محتاج اختيارات عشان ليه أكتر من إجابة، فما بيدخلش الصعب
const add=(c,l,q,b,pool,why,rev)=>{const k=q+b;if(seen.has(k))return;pool=[...new Set(pool)].filter(x=>x!==b);l=(LEVELS[c]||[]).find(([re])=>re.test(q+'|'+b))?.[1]??l;if(rev&&l===2)l=1;const w=mix(near(b,kin(b,pool,x=>x)),RND(k)).slice(0,3);if(w.length<3){(EXTRA.short=EXTRA.short||[]).push(why+': '+q);return}seen.add(k);CATS.find(x=>x.id===c).q[l].push([q,b,...w])};
for(const g of FACTS){
  const truth={};for(const p of g.p){(truth[p.a]??=new Set()).add(p.b);p.e.forEach(x=>x&&truth[p.a].add(x))}
  let B=g.p.map(p=>p.b);
  // مجموعات إجاباتها قليلة: نكمل من مجموعة تانية في نفس القسم بنفس السؤال
  const sib=FACTS.filter(x=>x!==g&&x.c===g.c&&x.f===g.f&&g.f!=='{}؟').flatMap(x=>x.p);
  if(new Set(B).size<5)B=B.concat(sib.map(p=>p.b));
  for(const p of g.p){
    add(g.c,g.l,g.f.replace('{}',p.a),p.b,g.f==='{}؟'&&/^\d+$/.test(p.b)?['1','2','3','4','5','6','7','8','9','10','11','12'].includes(p.b)?B.filter(x=>/^\d+$/.test(x)).concat([+p.b+1+'',+p.b+2+'',+p.b-1>0?+p.b-1+'':+p.b+3+'']):[+p.b+10+'',+p.b+20+'',Math.max(1,Math.round(p.b*.6))+'',+p.b*2+'']:B.filter(x=>!truth[p.a].has(x)),g.f);
    if(g.r){let A=g.p.concat(g.p.length<9?sib:[]).filter(o=>o.b!==p.b&&!o.e.includes(p.b)); A=kin(p.b,A,o=>o.b).map(o=>o.a).filter(a=>!truth[a]?.has(p.b)&&!sib.some(s=>s.a===a&&s.b===p.b));add(g.c,g.l,g.r.replace('{}',p.b),p.a,A,g.r,1)}
  }
}
// القرآن: النص منقول من ملف المصحف، من غير أي تعديل في الآيات
const aya=t=>'<span class="ay">﴿'+t+'﴾</span>',S=QURAN,names=S.map(s=>s.n),band=i=>S.slice(Math.max(0,i-9),i+10).map(s=>s.n);
S.forEach((s,i)=>{const n=i+1;
  if(s.o)add('quran',s.o.k?0:n>=78?1:2,'أنهي سورة بتبدأ بـ '+aya(s.o.t),s.n,band(i),'o');
  if(i<113)add('quran',n>=93?0:n<=20||n>=78?1:2,'إيه السورة اللي بعد سورة '+s.n+' في المصحف؟',S[i+1].n,band(i+1).filter(x=>x!==s.n),'next');
  for(const[a,b,w]of s.nx||[])add('quran',n>=105||n===1?0:n>=93?1:2,'في سورة '+s.n+'، إيه الآية اللي بعد '+aya(a),aya(b),w.map(aya),'nx');
  for(const t of s.v||[])add('quran',n===36||n===55||n===67||n===18?1:2,'الآية دي من أنهي سورة؟ '+aya(t),s.n,S.filter(x=>x.v).map(x=>x.n),'v')});
['النساء','المائدة','الأنعام','الأعراف','التوبة','هود','النحل','طه','المؤمنون','الشعراء','الصافات','ص'].forEach(n=>{const c=S.find(s=>s.n===n).c;add('imp',3,'سورة '+n+' كام آية؟',c+'',[c+1,c+2,c-1,c+3,c-2].map(String),'imp')});
S.forEach((s,i)=>(s.no||[]).forEach(([n,t,w])=>add('imp',3,'إيه الآية رقم '+n+' في سورة '+s.n+'؟',aya(t),w.map(aya),'no')));
[25,28,32,34,39,41,43,45,46,51,58,61,64,66,70,74,77].forEach(n=>add('imp',3,'السورة رقم '+n+' في المصحف اسمها إيه؟',S[n-1].n,[n-3,n-2,n,n+1].map(k=>S[k].n),'num'));
[1,2,3,12,18,36,55,56,67,78,93,94,95,97,99,103,105,108,110,112,113,114].forEach(n=>{const c=S[n-1].c;add('quran',n>=93||n===1?1:2,'سورة '+S[n-1].n+' كام آية؟',c+'',[c+1,c+2,c-1,c+3,c-2].filter(x=>x>2).map(String),'cnt')});
}
// بتتنادى من index.html قبل أول شاشة
const loadQuestions=()=>Promise.all([...CAT_IDS,'quran-ayat'].map(id=>fetch('questions/'+id+'.json').then(r=>{if(!r.ok)throw Error(id+' '+r.status);return r.json()}))).then(a=>{const ayat=a.pop();buildQuestions(a,ayat)});
