// بيفحص كل الأسئلة: node tools/check.js   (أو: node tools/check.js 5 عشان يطبع 5 عينات من كل مستوى)
const fs=require('fs'),vm=require('vm'),path=require('path'),root=path.join(__dirname,'..'),read=id=>JSON.parse(fs.readFileSync(path.join(root,'questions',id+'.json'),'utf8'));
const x={read};vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8')+";buildQuestions(CAT_IDS.map(read),read('quran-ayat'));this.C=CATS;this.E=EXTRA",x);
let T=0;for(const c of x.C){const n=c.q.map(l=>l.length),t=n.reduce((a,b)=>a+b);T+=t;console.log(c.id,n.join('/'),t);for(const l of c.q)for(const q of l)if(q.length!==5||new Set(q.slice(1)).size!==4||q.some(z=>!z||/undefined|\{\}|NaN/.test(z)))console.log('BAD',q)}
console.log('TOTAL',T);console.log((x.E.short||[]).join('\n'));
// تعارض: نفس السؤال بإجابتين
const m={};for(const c of x.C)for(const l of c.q)for(const q of l)(m[c.id+q[0]]??=[]).push(q);
for(const k in m){const A=new Set(m[k].map(q=>q[1]));for(const q of m[k])for(const w of q.slice(2))if(A.has(w))console.log('CONFLICT',q.join(' | '))}
if(process.argv[2])for(const c of x.C)for(let l=0;l<3;l++)for(let i=0;i<+process.argv[2];i++)console.log(c.id,l,c.q[l][Math.random()*c.q[l].length|0].join(' | '));
