// بيحفظ اللعبة على الموبايل عشان تشتغل من غير نت. الرقم بيتغير مع كل نسخة جديدة
const V='family-quiz-json1',FILES=["./", "data.js", "questions/anbia.json", "questions/bayt.json", "questions/film.json", "questions/fiqh.json", "questions/foot.json", "questions/geo.json", "questions/hist.json", "questions/imp.json", "questions/khulafa.json", "questions/quran-ayat.json", "questions/quran.json", "questions/sci.json", "questions/sira.json", "questions/song.json", "questions/sport.json", "fonts/amiri-quran-arabic-400-normal.woff2", "fonts/cairo-arabic-500-normal.woff2", "fonts/cairo-arabic-700-normal.woff2", "fonts/cairo-arabic-800-normal.woff2", "fonts/cairo-latin-500-normal.woff2", "fonts/cairo-latin-700-normal.woff2", "fonts/cairo-latin-800-normal.woff2", "fonts/lalezar-arabic-400-normal.woff2", "fonts/lalezar-latin-400-normal.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest"];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('family-quiz-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// النت الأول عشان أي تعديل يظهر على طول، ولو النت بطيء أو مقطوع نفتح المحفوظ
addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith((async()=>{
  const c=await caches.open(V),old=await c.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
  if(!old)return net;net.catch(()=>{});
  return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(r=>setTimeout(()=>r(old),2500))])})())});
