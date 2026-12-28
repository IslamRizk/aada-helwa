// بيحفظ اللعبة على الموبايل عشان تشتغل من غير نت.
// السطرين دول بيتكتبوا لوحدهم بالأمر: npm run release. ما تعدلهمش بالإيد
const VERSION = 'b7d41e5aa5';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/app-icons/icon-180.png',
  'assets/app-icons/icon-192.png',
  'assets/app-icons/icon-512.png',
  'assets/fonts/alexandria-arabic-wght-normal.woff2',
  'assets/fonts/alexandria-latin-wght-normal.woff2',
  'assets/fonts/amiri-quran-arabic-400-normal.woff2',
  'assets/icons/categories/anbia.svg',
  'assets/icons/categories/bayt.svg',
  'assets/icons/categories/film.svg',
  'assets/icons/categories/fiqh.svg',
  'assets/icons/categories/foot.svg',
  'assets/icons/categories/geo.svg',
  'assets/icons/categories/hist.svg',
  'assets/icons/categories/imp.svg',
  'assets/icons/categories/khulafa.svg',
  'assets/icons/categories/quran.svg',
  'assets/icons/categories/sci.svg',
  'assets/icons/categories/sira.svg',
  'assets/icons/categories/song.svg',
  'assets/icons/categories/sport.svg',
  'assets/icons/help/callFriend.svg',
  'assets/icons/help/double.svg',
  'assets/icons/help/passOn.svg',
  'assets/icons/help/removeTwo.svg',
  'assets/icons/ui/back.svg',
  'assets/icons/ui/chart.svg',
  'assets/icons/ui/chat.svg',
  'assets/icons/ui/close.svg',
  'assets/icons/ui/crown.svg',
  'assets/icons/ui/dice.svg',
  'assets/icons/ui/edit.svg',
  'assets/icons/ui/exit.svg',
  'assets/icons/ui/flag.svg',
  'assets/icons/ui/gear.svg',
  'assets/icons/ui/many.svg',
  'assets/icons/ui/menu.svg',
  'assets/icons/ui/minus.svg',
  'assets/icons/ui/mute.svg',
  'assets/icons/ui/one.svg',
  'assets/icons/ui/pause.svg',
  'assets/icons/ui/play.svg',
  'assets/icons/ui/plus.svg',
  'assets/icons/ui/restart.svg',
  'assets/icons/ui/share.svg',
  'assets/icons/ui/sound.svg',
  'assets/icons/ui/speak.svg',
  'assets/questions/anbia.json',
  'assets/questions/bayt.json',
  'assets/questions/film.json',
  'assets/questions/fiqh.json',
  'assets/questions/foot.json',
  'assets/questions/geo.json',
  'assets/questions/hist.json',
  'assets/questions/imp.json',
  'assets/questions/khulafa.json',
  'assets/questions/quran-ayat.json',
  'assets/questions/quran.json',
  'assets/questions/sci.json',
  'assets/questions/sira.json',
  'assets/questions/song.json',
  'assets/questions/sport.json',
  'src/core/config.js',
  'src/core/game.js',
  'src/core/migrate.js',
  'src/core/navigation.js',
  'src/core/render.js',
  'src/core/state.js',
  'src/core/stats.js',
  'src/main.js',
  'src/questions/distractors.js',
  'src/questions/from-facts.js',
  'src/questions/from-quran.js',
  'src/questions/index.js',
  'src/room/answer-check.js',
  'src/room/firebase.transport.js',
  'src/room/room-game.js',
  'src/room/room.service.js',
  'src/room/teams.js',
  'src/screens/actions.js',
  'src/screens/category/category.actions.js',
  'src/screens/category/category.css',
  'src/screens/category/category.view.js',
  'src/screens/choose-player/choose-player.actions.js',
  'src/screens/choose-player/choose-player.view.js',
  'src/screens/face/face.actions.js',
  'src/screens/face/face.css',
  'src/screens/face/face.view.js',
  'src/screens/final/final.actions.js',
  'src/screens/final/final.css',
  'src/screens/final/final.view.js',
  'src/screens/home/home.actions.js',
  'src/screens/home/home.css',
  'src/screens/home/home.view.js',
  'src/screens/index.js',
  'src/screens/level/level.actions.js',
  'src/screens/level/level.css',
  'src/screens/level/level.view.js',
  'src/screens/menu/menu.actions.js',
  'src/screens/menu/menu.css',
  'src/screens/menu/menu.view.js',
  'src/screens/password/password.actions.js',
  'src/screens/password/password.view.js',
  'src/screens/penalty/penalty.actions.js',
  'src/screens/penalty/penalty.css',
  'src/screens/penalty/penalty.view.js',
  'src/screens/question/question.actions.js',
  'src/screens/question/question.view.js',
  'src/screens/result/result.actions.js',
  'src/screens/result/result.css',
  'src/screens/result/result.view.js',
  'src/screens/resume/resume.actions.js',
  'src/screens/resume/resume.view.js',
  'src/screens/room/emoji-ball.js',
  'src/screens/room/room.actions.js',
  'src/screens/room/room.css',
  'src/screens/room/room.view.js',
  'src/screens/room/team-drag.js',
  'src/screens/room/teams.view.js',
  'src/screens/scoreboard/scoreboard.actions.js',
  'src/screens/scoreboard/scoreboard.css',
  'src/screens/scoreboard/scoreboard.view.js',
  'src/screens/settings/settings.actions.js',
  'src/screens/settings/settings.js',
  'src/screens/settings/settings.view.js',
  'src/screens/setup/setup.actions.js',
  'src/screens/setup/setup.css',
  'src/screens/setup/setup.view.js',
  'src/screens/steal/steal.actions.js',
  'src/screens/steal/steal.css',
  'src/screens/steal/steal.view.js',
  'src/services/icons.service.js',
  'src/services/password.service.js',
  'src/services/sound.service.js',
  'src/services/speech.service.js',
  'src/shared/avatars.js',
  'src/shared/components.js',
  'src/shared/confetti.js',
  'src/shared/confirm.js',
  'src/shared/text.js',
  'styles/base.css',
  'styles/components.css',
  'styles/fonts.css',
];

const CACHE = 'family-quiz-' + VERSION;
const PAGE_TIMEOUT = 2500;
const FILE_TIMEOUT = 6000;

// بنحفظ كل الملفات مرة واحدة، فالنسخة المحفوظة دايمًا كاملة ومن إصدار واحد
self.addEventListener('install', (event) => {
  const save = async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
    await self.skipWaiting();
  };
  event.waitUntil(save());
});

self.addEventListener('activate', (event) => {
  const cleanUp = async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('family-quiz-') && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  };
  event.waitUntil(cleanUp());
});

// الصفحات اللي فتحت من المحفوظ: باقي ملفاتها تيجي من المحفوظ برضه، عشان ما نخلطش إصدارين
const offlineClients = new Set();

function fromNetwork(request, timeout) {
  const late = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeout));
  const load = fetch(request.url, { cache: 'no-cache' }).then((response) => {
    if (!response.ok) throw new Error(String(response.status));
    return response;
  });
  return Promise.race([load, late]);
}

// النت الأول عشان أي تعديل يظهر على طول، ولو النت بطيء أو مقطوع نفتح المحفوظ
async function respond(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, { ignoreSearch: true });
  if (!saved) return fetch(request);
  if (offlineClients.has(event.clientId)) return saved;

  const isPage = request.mode === 'navigate';
  try {
    return await fromNetwork(request, isPage ? PAGE_TIMEOUT : FILE_TIMEOUT);
  } catch {
    if (isPage) offlineClients.add(event.resultingClientId);
    return saved;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(event));
});
