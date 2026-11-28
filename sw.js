// Đổi số phiên bản mỗi khi đẩy code mới (qlt-v13 -> qlt-v13 ...)
const V = 'qlt-v13', CFG = 'qlt-cfg';
const A = ['./', './index.html', './style.css', './app.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png'];

// Chế độ do app ghi vào bộ nhớ: true = Online, false = Offline, null = chưa có (bản cũ / mới cài)
const mode = async () => {
  try { const r = await (await caches.open(CFG)).match('./__online'); return r ? (await r.text()) === '1' : null; } catch (e) { return null; }
};

// Cài đặt: tải sẵn TOÀN BỘ file vào máy.
// Đang OFFLINE thì không tự tải bản mới (chỉ cho cài lần đầu hoặc khi chưa có cấu hình).
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    if (self.registration.active && (await mode()) === false) throw new Error('offline-mode');
    const c = await caches.open(V);
    await c.addAll(A.map(u => new Request(u, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});
// Kích hoạt: xóa cache của phiên bản cũ (giữ lại cấu hình)
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('qlt-v') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.location.origin)) return;
  e.respondWith((async () => {
    const hit = await caches.match(r, {ignoreSearch: true});
    const online = (await mode()) === true;
    const fallback = () => r.mode === 'navigate' ? caches.match('./index.html') : Response.error();
    // OFFLINE (mặc định): lấy thẳng từ máy, không gọi mạng -> mở là hiện ngay
    if (!online) return hit || fetch(r).catch(fallback);
    // ONLINE: ưu tiên bản mới nhất từ GitHub, chờ tối đa 5 giây, mạng yếu thì dùng bản trong máy
    const net = fetch(r, {cache: 'no-cache'}).then(res => {
      if (res && res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; }
      return null;
    }).catch(() => null);
    e.waitUntil(net);
    if (!hit) return (await net) || fallback();
    return (await Promise.race([net, new Promise(ok => setTimeout(() => ok(null), 5000))])) || hit;
  })());
});
