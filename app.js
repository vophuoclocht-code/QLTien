'use strict';
/* ====== QUẢN LÝ TIỀN – dữ liệu lưu trong máy (localStorage) ====== */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], K = 'qlt_v1';
const DEF = {
  init: false, b0: 0, tx: [], budget: 0, hide: false, lastCat: {out:'', in:''},
  cats: [['🍜','Ăn uống'],['🛵','Di chuyển'],['🛍️','Mua sắm'],['🧾','Hóa đơn'],['🎮','Giải trí'],['💊','Sức khỏe'],['📦','Khác'],['💰','Thu nhập']],
  quick: [
    {id:1,t:'out',n:'Cà phê',a:25000,e:'☕',c:'#e17055',k:'Ăn uống'},
    {id:2,t:'out',n:'Ăn sáng',a:30000,e:'🥖',c:'#fdcb6e',k:'Ăn uống'},
    {id:3,t:'out',n:'Gửi xe',a:5000,e:'🛵',c:'#74b9ff',k:'Di chuyển'},
    {id:4,t:'out',n:'Xăng',a:50000,e:'⛽',c:'#a29bfe',k:'Di chuyển'},
    {id:5,t:'out',n:'Trà sữa',a:40000,e:'🧋',c:'#fd79a8',k:'Ăn uống'},
    {id:6,t:'in',n:'Lương',a:10000000,e:'💰',c:'#00b894',k:'Thu nhập'}],
  set: {theme:'auto',confirm:false,vib:true,k3:true,pin:'',bk:Date.now(),online:false}
};
const clone = o => JSON.parse(JSON.stringify(o));
function load(d) { const o = clone(DEF); Object.assign(o, d || {}); o.set = Object.assign(clone(DEF.set), (d || {}).set); return o; }
let S; try { S = load(JSON.parse(localStorage[K])); } catch (e) { S = load(); }
let view = 'home', edit = false, F = {q:'',type:'',cat:'',r:'all'}, _ty, _e, _q, _qt = 'out', shown = null, tt, upd = {t:'', busy:false};

/* ====== Tiện ích ====== */
const save = () => { localStorage[K] = JSON.stringify(S); };
const num = v => parseInt(String(v).replace(/\D/g, '')) || 0;           // tiền luôn là số nguyên
const fmt = n => (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('vi-VN') + 'đ';
/* Nhập tiền: ô có sẵn đuôi ".000" ngay trong ô (gõ 25 = 25.000đ). Chạm vào ".000" để tắt đuôi khi cần số lẻ nghìn (vd 12.500). Tắt hẳn trong Cài đặt. */
const k3 = () => S.set.k3 !== false;
const ai = (attrs, cls = '', n = 0, cb = '', lb = '') => {           // ô nhập tiền: [nhãn] số gõ + ".000"
  const ex = !k3() || (n && n % 1000), v = n ? (ex ? n : n / 1000).toLocaleString('vi-VN') : '';
  return `<div class="ai ${cls}${n ? ' has' : ''}${ex ? ' x' : ''}" onclick="if(event.target===this)this.querySelector('input').focus()">${lb ? `<span class="al">${lb}</span>` : ''}<input ${attrs} inputmode="numeric" enterkeyhint="next" autocomplete="off" value="${v}" style="width:${Math.max(1, v.length)}ch" oninput="fa(this);${cb}"><b class="sf" onclick="sfx(this)">.000</b></div>`;
};
const val = el => { const n = parseInt(el.value.replace(/\D/g, '')) || 0; return k3() && !el.parentNode.classList.contains('x') ? n * 1000 : n; };
const fa = el => {                                                   // gõ số -> tự chấm ngăn cách nghìn, giữ vị trí con trỏ
  const dg = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12), f = dg ? Number(dg).toLocaleString('vi-VN') : '';
  if (f !== el.value) {
    const before = el.value.slice(0, el.selectionStart == null ? el.value.length : el.selectionStart).replace(/\D/g, '').length; el.value = f;
    let c = 0, i = 0; for (; i < f.length && c < before; i++) if (/\d/.test(f[i])) c++; if (el.setSelectionRange) el.setSelectionRange(i, i);
  }
  el.style.width = Math.max(1, f.length) + 'ch'; el.parentNode.classList.toggle('has', !!f);
};
const sfx = b => { const w = b.parentNode; w.classList.toggle('x'); const el = w.querySelector('input'); el.focus(); fa(el); if (window.hsync) hsync(); };
const eff = t => t.type === 'in' ? t.amt : t.type === 'debt' ? (t.st === 'cash' ? 0 : -t.amt) : -t.amt; // nợ: đã thu trực tiếp = cộng lại
const bal = () => S.b0 + S.tx.reduce((a, t) => a + eff(t), 0); // số dư = đầu kỳ + giao dịch
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const dkey = ts => { const d = new Date(ts); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
const mkey = ts => { const d = new Date(ts); return d.getFullYear() * 12 + d.getMonth(); };
const tm = ts => new Date(ts).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'});
const defCat = t => { // danh mục mặc định = danh mục lần gần nhất đã chọn
  const l = (S.lastCat || {})[t];
  return S.cats.some(c => c[1] === l) ? l : (t === 'in' && S.cats.some(c => c[1] === 'Thu nhập') ? 'Thu nhập' : S.cats[0][1]);
};
const ce = c => (S.cats.find(x => x[1] === c) || ['📦'])[0];
const vib = () => S.set.vib && navigator.vibrate && navigator.vibrate(15);

/* ====== Bộ icon riêng: 1 màu, 2 tông (nét đậm + nền nhạt) ====== */
const ICONS = {
 home:'<path class="f" d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.5 20.5v-5.2h5v5.2"/>',
 bolt:'<path class="f" d="M13 3 5 13.5h6L10 21l9-11h-6z"/><path d="M13 3 5 13.5h6L10 21l9-11h-6z"/>',
 receipt:'<path class="f" d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
 chart:'<rect class="f" x="4" y="12" width="4" height="8" rx="1.2"/><rect class="f" x="10" y="4" width="4" height="16" rx="1.2"/><rect class="f" x="16" y="9" width="4" height="11" rx="1.2"/><rect x="4" y="12" width="4" height="8" rx="1.2"/><rect x="10" y="4" width="4" height="16" rx="1.2"/><rect x="16" y="9" width="4" height="11" rx="1.2"/>',
 sliders:'<circle class="f" cx="16" cy="7" r="2.6"/><circle class="f" cx="8" cy="17" r="2.6"/><path d="M4 7h9.4M18.6 7H20M4 17h1.4M10.6 17H20"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
 eye:'<path class="f" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
 eyeoff:'<path class="f" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><path d="M4 4l16 16"/>',
 wallet:'<rect class="f" x="3" y="6" width="18" height="14" rx="3.2"/><path d="M5.5 6 16 3.6a1 1 0 0 1 1.2 1V6"/><rect x="3" y="6" width="18" height="14" rx="3.2"/><path d="M21 12h-4.2a1.6 1.6 0 0 0 0 3.2H21"/>',
 target:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
 tag:'<path class="f" d="M3 4v7.6a1 1 0 0 0 .3.7l9.4 9.4a1 1 0 0 0 1.4 0l7.2-7.2a1 1 0 0 0 0-1.4L11.9 3.3a1 1 0 0 0-.7-.3H4a1 1 0 0 0-1 1z"/><path d="M3 4v7.6a1 1 0 0 0 .3.7l9.4 9.4a1 1 0 0 0 1.4 0l7.2-7.2a1 1 0 0 0 0-1.4L11.9 3.3a1 1 0 0 0-.7-.3H4a1 1 0 0 0-1 1z"/><circle cx="8" cy="8" r="1.3"/>',
 contrast:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" fill-opacity=".55"/>',
 shield:'<path class="f" d="m12 3 8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="m12 3 8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5"/>',
 vibrate:'<rect class="f" x="8" y="3" width="8" height="18" rx="2.4"/><rect x="8" y="3" width="8" height="18" rx="2.4"/><path d="M4 8v8M20 8v8M12 18h.01"/>',
 lock:'<rect class="f" x="5" y="11" width="14" height="10" rx="2.8"/><rect x="5" y="11" width="14" height="10" rx="2.8"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
 upload:'<path class="f" d="M4 15h16v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
 download:'<path class="f" d="M4 15h16v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
 table:'<rect class="f" x="3" y="4" width="18" height="16" rx="2.8"/><rect x="3" y="4" width="18" height="16" rx="2.8"/><path d="M3 10h18M9.5 10v10"/>',
 trash:'<path class="f" d="M6 7h12l-1 13H7z"/><path d="M4 7h16M9.5 3.5h5M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 chr:'<path d="m9 6 6 6-6 6"/>',
 chl:'<path d="m15 6-6 6 6 6"/>',
 chu:'<path d="m6 15 6-6 6 6"/>',
 chd:'<path d="m6 9 6 6 6-6"/>',
 top:'<path d="M6 4.5h12M6 16l6-6 6 6"/>',
 search:'<circle class="f" cx="11" cy="11" r="7"/><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 warn:'<path class="f" d="M12 3.5 21.5 20h-19z"/><path d="M12 3.5 21.5 20h-19zM12 10v4.5M12 17.4h.01"/>',
 edit:'<path class="f" d="m4 20 1-4L16 5l3 3L8 19z"/><path d="m4 20 1-4L16 5l3 3L8 19zM14 7l3 3"/>',
 coin:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 6.8v10.4M9.6 9.4c0-1 1.1-1.7 2.4-1.7s2.4.7 2.4 1.7-1 1.5-2.4 1.8-2.4.8-2.4 1.8 1.1 1.7 2.4 1.7 2.4-.7 2.4-1.7"/>',
 wifioff:'<path d="M2.5 9a14 14 0 0 1 19 0M5.6 12.6a9.5 9.5 0 0 1 12.8 0M8.9 16a5 5 0 0 1 6.2 0"/><path class="f" d="M3 3l18 18" /><path d="M3.5 3.5l17 17"/><circle cx="12" cy="19.3" r="1" fill="currentColor"/>',
 debt:'<circle class="f" cx="9" cy="8" r="3.5"/><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6h1.5M15 15.5h6M18.5 12.5l3 3-3 3"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 globe:'<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 4 5.6 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.6-4-9s1.4-6.4 4-9z"/>',
 cloud:'<path class="f" d="M7 18h10.5a3.75 3.75 0 0 0 .5-7.46A6 6 0 0 0 6.6 9.1 4.5 4.5 0 0 0 7 18z"/><path d="M7 18h10.5a3.75 3.75 0 0 0 .5-7.46A6 6 0 0 0 6.6 9.1 4.5 4.5 0 0 0 7 18z"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
 back:'<path class="f" d="M9 5h10a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M9 5h10a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7zM12.5 9.5l4 5M16.5 9.5l-4 5"/>'
};
const ic = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const theme = () => { document.documentElement.dataset.theme = S.set.theme; };
const opt = (v, l, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`;
function dayLabel(ts) {
  const k = dkey(ts), n = Date.now();
  if (k === dkey(n)) return 'Hôm nay'; if (k === dkey(n - 864e5)) return 'Hôm qua';
  return new Date(ts).toLocaleDateString('vi-VN', {weekday:'long', day:'numeric', month:'numeric'});
}
function mstat(off = 0) {
  // Mọi con số trong tháng đều khớp với số dư: cuối = đầu + thu - chi - cho nợ + nợ thu lại trực tiếp
  const n = new Date(), m = n.getFullYear() * 12 + n.getMonth() - off, st = new Date(Math.floor(m / 12), m % 12, 1).getTime(), en = new Date(Math.floor(m / 12), m % 12 + 1, 1).getTime();
  let i = 0, o = 0, db = 0, back = 0, open = S.b0; const bc = {};
  S.tx.forEach(t => {
    const sd = t.sd || t.ts, cash = t.type === 'debt' && t.st === 'cash';
    if (t.ts < st) open += t.type === 'in' ? t.amt : -t.amt;     // số dư đầu tháng = mọi biến động trước tháng
    if (cash && sd < st) open += t.amt;
    if (t.ts >= st && t.ts < en) {
      if (t.type === 'in') i += t.amt;
      else if (t.type === 'debt') db += t.amt;                   // cho nợ: tiền đã ra khỏi ví nhưng KHÔNG phải chi tiêu của mình
      else { o += t.amt; bc[t.cat] = (bc[t.cat] || 0) + t.amt; }
    }
    if (cash && sd >= st && sd < en) back += t.amt;              // nợ thu lại trực tiếp trong tháng
  });
  const net = i - o - db + back;
  return {i, o, bc, db, back, net, open, close:open + net};
}
function spentTo(off, day) { // chi từ đầu tháng đến hết ngày `day` (để so cùng kỳ)
  const n = new Date(), m = n.getFullYear() * 12 + n.getMonth() - off;
  return S.tx.filter(t => t.type === 'out' && mkey(t.ts) === m && new Date(t.ts).getDate() <= day).reduce((x, t) => x + t.amt, 0);
}
const kfmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : n ? String(n) : '';
function dstat() {
  const r = {open:{n:0, s:0}, cash:{n:0, s:0}, online:{n:0, s:0}};
  S.tx.forEach(t => { if (t.type !== 'debt') return; const k = r[t.st] || r.open; k.n++; k.s += t.amt; });
  return r;
}

/* ====== Toast + hoàn tác ====== */
function toast(m, undo) {
  clearTimeout(tt); const u = $('#undo'), el = $('#toast');
  if (undo) { // chỉ hiện 1 nút tròn "quay lại" có vòng đếm ngược 5 giây
    el.classList.remove('show');
    u.innerHTML = `<svg class="ring" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25"/></svg>${ic('undo')}`;
    u.classList.toggle('up', $('#fab').style.display !== 'none');
    u.onclick = () => { undo(); u.classList.remove('show'); };
    u.classList.remove('show'); void u.offsetWidth; u.classList.add('show');
    tt = setTimeout(() => u.classList.remove('show'), 5000);
  } else {    // thông báo thường (lỗi nhập, nhắc sao lưu…)
    u.classList.remove('show'); el.innerHTML = `<span>${m}</span>`; el.classList.add('show');
    tt = setTimeout(() => el.classList.remove('show'), 3500);
  }
}

/* ====== Giao dịch ====== */
function addTx(t) {
  t.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); t.ts = t.ts || Date.now();
  S.tx.push(t); save(); render();
  toast((t.type === 'in' ? 'Đã cộng ' : 'Đã trừ ') + fmt(t.amt) + ' – ' + esc(t.name || t.cat), () => { S.tx = S.tx.filter(x => x.id !== t.id); save(); render(); });
}
function addTxs(L, msg) {                          // ghi nhiều giao dịch cùng lúc, hoàn tác 1 lần
  const ids = L.map((t, i) => { t.id = Date.now().toString(36) + i + Math.random().toString(36).slice(2, 5); t.ts = t.ts || Date.now(); S.tx.push(t); return t.id; });
  save(); render(); toast(msg, () => { S.tx = S.tx.filter(x => !ids.includes(x.id)); save(); render(); });
}
function qp(id) {                                   // bấm nút trừ/cộng nhanh
  const q = S.quick.find(x => x.id == id); if (edit) return qEdit(id);
  if (S.set.confirm && !confirm((q.t === 'in' ? 'Cộng ' : 'Trừ ') + fmt(q.a) + ' – ' + q.n + '?')) return;
  vib(); addTx({type:q.t, amt:q.a, name:q.n, e:q.e, cat:q.k || (q.t === 'in' ? 'Thu nhập' : 'Khác')});
}
const sh = h => { $('#sheet').innerHTML = `<div class="bd" onclick="cl()"></div><div class="card sheet">${h}</div>`; $('#sheet').className = 'open'; };
const cl = () => { $('#sheet').className = ''; if (view === 'set') render(); };
function txSheet(t) {
  const e = !!t.id; t = Object.assign({type:'out', amt:0, note:'', ts:Date.now()}, t); if (!t.cat) t.cat = defCat(t.type); _ty = t.type; _e = e;
  const d = new Date(t.ts - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  sh(`<h3>${e ? 'Sửa giao dịch' : 'Thêm giao dịch'}</h3>
  <div class="seg"><button id="s-out" class="${t.type === 'out' ? 'on' : ''}" onclick="stype('out')">Chi</button><button id="s-in" class="${t.type === 'in' ? 'on' : ''}" onclick="stype('in')">Thu</button><button id="s-debt" class="${t.type === 'debt' ? 'on' : ''}" onclick="stype('debt')">Nợ</button></div>
  ${ai('id="f-a" placeholder="0"', 'big', t.amt, 'hsync()')}
  <select id="f-c" style="${t.type === 'debt' ? 'display:none' : ''}">${S.cats.map(c => opt(c[1], c[0] + ' ' + c[1], t.cat)).join('')}</select>
  <input id="f-n" placeholder="${t.type === 'debt' ? 'Ghi chú (vd: ăn lẩu)' : 'Ghi chú'}" value="${esc(t.note)}"><input id="f-d" type="datetime-local" value="${d}">
  ${e && t.type === 'debt' ? `<select id="f-st">${opt('open', 'Chưa thu', t.st || 'open')}${opt('cash', 'Đã thu trực tiếp (cộng lại tiền)', t.st)}${opt('online', 'Đã thu online (không cộng)', t.st)}</select>` : ''}
  <label class="srow" id="f-hr" style="display:none"><span class="lb"><i class="si">${ic('debt')}</i>Chi hộ, thu sau</span><input id="f-h" type="checkbox" onchange="hsync()"></label>
  <div id="hb" style="display:none"><div id="pl">${prow(t.who || '')}</div><button type="button" id="addp" class="ub" onclick="addP()">${ic('plus')} Thêm người</button><small id="hh" style="display:block;margin:0 0 10px"></small></div>
  <button class="btn" onclick="saveTx('${t.id || ''}')">Lưu</button>${e ? `<button class="btn red" onclick="delTx('${t.id}')">Xóa giao dịch</button>` : ''}`);
  hsync();
}
const pnames = () => [...new Set(S.tx.filter(x => x.type === 'debt' && x.who).sort((a, b) => b.ts - a.ts).map(x => x.who))].slice(0, 6);
const prow = (w = '') => `<div class="pr"><div class="ph"><b></b><button type="button" class="rm" onclick="this.closest('.pr').remove();hsync()">Xóa</button></div>
  <input class="pw" placeholder="Tên" enterkeyhint="next" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="words" value="${esc(w)}">${pnames().length ? `<div class="who">${pnames().map(n => `<button type="button" class="chip" onclick="this.closest('.pr').querySelector('.pw').value=this.textContent">${esc(n)}</button>`).join('')}</div>` : ''}
  ${ai('class="ps" placeholder="0"', 'ps2', 0, 'hsync()', 'Số tiền')}<input class="pn" placeholder="Ghi chú" enterkeyhint="next" autocomplete="off"></div>`;
function addP() { $('#pl').insertAdjacentHTML('beforeend', prow()); hsync(); const r = $('#pl').lastElementChild, x = r.querySelector('.pw'); r.scrollIntoView({block:'nearest'}); if (x && x.focus) x.focus({preventScroll:true}); }
function hsync() { // hiện/ẩn phần "chi hộ, thu sau" theo loại giao dịch (chỉ ghi DOM khi có thay đổi)
  const o = _ty === 'out', d = _ty === 'debt', on = d || (o && !_e && $('#f-h').checked);
  const dp = (el, v) => { if (el.style.display !== v) el.style.display = v; }, hb = $('#hb'), cn = d ? 'one' : '';
  dp($('#f-hr'), o && !_e ? 'flex' : 'none'); dp(hb, on ? 'block' : 'none'); if (hb.className !== cn) hb.className = cn;
  if (!(o && on)) return;
  const a = val($('#f-a')), P = $$('#pl .ps').map(x => val(x)), t = P.length === 1 && !P[0] ? a : P.reduce((x, y) => x + y, 0);
  const tx = a ? (t > a ? 'Tổng tiền nợ lớn hơn số tiền đã chi' : 'Phần mình: ' + fmt(a - t) + ' · Nợ: ' + fmt(t)) : '', h = $('#hh');
  if (h.textContent !== tx) h.textContent = tx;
}
function stype(t) {
  _ty = t; ['out', 'in', 'debt'].forEach(k => { $('#s-' + k).className = k === t ? 'on' : ''; });
  const d = t === 'debt'; $('#f-c').style.display = d ? 'none' : ''; if (!d) $('#f-c').value = defCat(t);
  $('#f-n').placeholder = d ? 'Ghi chú (vd: ăn lẩu)' : 'Ghi chú'; hsync();
}
function saveTx(id) {
  const a = val($('#f-a')); if (!a) return toast('Nhập số tiền lớn hơn 0');
  const R = $$('#pl .pr'), w = R[0].querySelector('.pw').value.trim(), h = _ty === 'out' && !id && $('#f-h').checked;
  if (_ty === 'debt' && !id && !w) return toast('Nhập tên người nợ');
  if (h) { // chi hộ: tách thành phần của mình (chi) + phần của từng người (nợ, mỗi người 1 khoản riêng)
    const P = R.map(r => ({w:r.querySelector('.pw').value.trim(), s:val(r.querySelector('.ps')), n:r.querySelector('.pn').value.trim()}));
    if (P.some(x => !x.w)) return toast('Nhập tên cho từng người');
    if (P.length === 1 && !P[0].s) P[0].s = a; else if (P.some(x => !x.s)) return toast('Nhập số tiền cho từng người');
    const sum = P.reduce((x, y) => x + y.s, 0); if (sum > a) return toast('Tổng tiền nợ lớn hơn số tiền đã chi');
    const ts = new Date($('#f-d').value).getTime() || Date.now(), note = $('#f-n').value.trim(), cat = $('#f-c').value, own = a - sum, L = [];
    (S.lastCat = S.lastCat || {}).out = cat;
    if (own > 0) L.push({type:'out', amt:own, cat, note, ts});
    P.forEach(x => L.push({type:'debt', amt:x.s, cat:'Nợ', who:x.w, note:x.n || note, ts, st:'open'}));
    cl(); return addTxs(L, 'Đã ghi: ' + (own > 0 ? 'chi ' + fmt(own) + ' + ' : '') + esc(P.map(x => x.w).join(', ')) + ' nợ ' + fmt(sum));
  }
  const d = _ty === 'debt', o = {type:_ty, amt:a, cat:d ? 'Nợ' : $('#f-c').value, who:d ? (w || undefined) : undefined, note:$('#f-n').value.trim(), ts:new Date($('#f-d').value).getTime() || Date.now()};
  if (!d) (S.lastCat = S.lastCat || {})[o.type] = o.cat;
  const old = id ? S.tx.find(x => x.id === id) : null, se = $('#f-st');
  o.st = d ? ((id && se && se.value) || (old && old.st) || 'open') : undefined;                       // trạng thái khoản nợ
  o.sd = d && o.st !== 'open' ? (old && old.st === o.st && old.sd ? old.sd : Date.now()) : undefined; // ngày thu nợ
  if (id) { Object.assign(old, o); save(); cl(); render(); } else { cl(); addTx(o); }
}
function settle(id, how) { // how: 'cash' = thu trực tiếp (cộng lại tiền) | 'online' = không cộng
  const t = S.tx.find(x => x.id === id); if (!t) return;
  const prev = {st:t.st, sd:t.sd}; t.st = how; t.sd = Date.now(); save(); vib(); render();
  toast('', () => { t.st = prev.st; t.sd = prev.sd; save(); render(); });
}
const editTx = id => txSheet(S.tx.find(x => x.id === id));
function delTx(id) {
  const t = S.tx.find(x => x.id === id); S.tx = S.tx.filter(x => x !== t); save(); cl(); render();
  toast('Đã xóa giao dịch', () => { S.tx.push(t); save(); render(); });
}

/* ====== Nút nhanh ====== */
function qEdit(id) {
  const q = S.quick.find(x => x.id == id) || {id:Date.now(), t:_qt, n:'', a:0, e:'💸', c:'#0d9488', k:_qt === 'in' ? 'Thu nhập' : 'Khác', _n:1}; _q = q;
  sh(`<h3>${q._n ? 'Thêm nút mới' : 'Sửa nút'}</h3>
  <div class="two2"><input id="q-e" value="${esc(q.e)}" style="width:72px;text-align:center;font-size:24px"><input id="q-n" placeholder="Tên (vd: Cà phê)" value="${esc(q.n)}"></div>
  <small style="display:block;margin:2px 0 4px">Số tiền cố định</small>${ai('id="q-a" placeholder="0"', 'big', q.a)}
  <select id="q-t">${opt('out', 'Trừ tiền', q.t)}${opt('in', 'Cộng tiền', q.t)}</select>
  <select id="q-k">${S.cats.map(c => opt(c[1], c[0] + ' ' + c[1], q.k)).join('')}</select>
  <div class="srow"><span>Màu nút</span><input id="q-c" type="color" value="${q.c}" style="width:60px;padding:2px;margin:0"></div>
  <button class="btn" onclick="qSave()">Lưu</button>${q._n ? '' : `<button class="btn red" onclick="qDel(${q.id})">Xóa nút</button>`}`);
}
function qSave() {
  const q = _q; q.n = $('#q-n').value.trim(); q.a = val($('#q-a')); q.e = $('#q-e').value || '💸';
  q.c = $('#q-c').value; q.t = $('#q-t').value; q.k = $('#q-k').value;
  if (!q.n || !q.a) return toast('Nhập tên và số tiền');
  delete q._n; if (!S.quick.some(x => x.id == q.id)) S.quick.push(q); save(); cl(); render();
}
const qDel = id => { S.quick = S.quick.filter(x => x.id != id); save(); cl(); render(); };
function qMove(id, d) {
  const i = S.quick.findIndex(x => x.id == id), j = i + d; if (j < 0 || j >= S.quick.length) return;
  [S.quick[i], S.quick[j]] = [S.quick[j], S.quick[i]]; save(); render();
}
const tile = q => `<div class="tile" style="--c:${q.c}" onclick="qp(${q.id})"><span>${esc(q.e)}</span><b>${esc(q.n)}</b><small>${q.t === 'in' ? '+' : '-'}${fmt(q.a)}</small>${edit ? `<i class="mv l" onclick="event.stopPropagation();qMove(${q.id},-1)">${ic('chl')}</i><i class="mv r" onclick="event.stopPropagation();qMove(${q.id},1)">${ic('chr')}</i>` : ''}</div>`;
const grid = (t, l) => `<div class="grid">${S.quick.filter(q => q.t === t).slice(0, l || 99).map(tile).join('')}</div>`;
const row = t => {
  const d = t.type === 'debt', st = t.st || 'open';
  const mid = d && t.who ? `<b>${esc(t.who)}</b><small>${t.note ? esc(t.note) + ' · ' : ''}${tm(t.ts)}</small>` : t.note ? `<b class="nt">${esc(t.note)}</b><small>${esc(t.cat)} · ${tm(t.ts)}</small>` : `<b>${esc(t.cat)}</b><small>${tm(t.ts)}</small>`;
  const sign = t.type === 'in' ? '+' : (d && st === 'cash') ? '' : '-';
  const act = !d ? '' : st === 'open'
    ? `<div class="da"><button onclick="event.stopPropagation();settle('${t.id}','cash')">${ic('coin')} Trực tiếp</button><button onclick="event.stopPropagation();settle('${t.id}','online')">${ic('globe')} Online</button></div>`
    : `<div class="da"><small class="ok">${ic('check')} ${st === 'cash' ? 'Đã thu trực tiếp · đã cộng lại tiền' : 'Đã thu online · không cộng tiền'}</small></div>`;
  return `<div class="row" onclick="editTx('${t.id}')"><span class="ic${d ? ' dbt' : ''}">${d ? ic('debt') : esc(t.e || ce(t.cat))}</span><div class="mid">${mid}</div><b class="${d ? 'debt' + (st === 'cash' ? ' done' : '') : t.type}">${sign}${fmt(t.amt)}</b>${act}</div>`;
};

/* ====== Các màn hình ====== */
function vHome() {
  const m = mstat(), ds = dstat(), b = S.budget, raw = b ? m.o / b * 100 : 0, p = Math.min(raw, 100);
  return `<header><h1>${new Date().toLocaleDateString('vi-VN', {weekday:'long', day:'numeric', month:'long'})}</h1></header>
  <div class="hero"><small>Tổng tiền hiện tại</small><div class="amt" id="bal">${S.hide ? '••••••' : fmt(bal())}</div>
  <button class="eye" onclick="S.hide=!S.hide;save();render()">${ic(S.hide ? 'eye' : 'eyeoff')}</button>
  <div class="two"><div><small>Thu tháng này</small><b>+${fmt(m.i)}</b></div><div><small>Chi tháng này</small><b>-${fmt(m.o)}</b></div><div class="wide" onclick="F.type='debt';go('hist')"><small>Nợ chưa thu${ds.open.n ? ' · ' + ds.open.n + ' khoản' : ''}</small><b>${fmt(ds.open.s)}</b></div></div></div>
  ${b ? `<div class="card"><div class="bh"><b>Ngân sách tháng</b><span>${fmt(m.o)} / ${fmt(b)}</span></div><div class="bar"><i class="${raw >= 100 ? 'r' : raw >= 80 ? 'o' : ''}" style="width:${p}%"></i></div>${raw >= 100 ? '<small class="red">' + ic('warn') + ' Đã vượt ngân sách tháng!</small>' : raw >= 80 ? `<small>${ic('warn')} Đã dùng ${Math.round(raw)}% ngân sách</small>` : ''}</div>` : ''}
  <div class="sec"><b class="st">${ic('bolt')} Trừ nhanh</b><a onclick="go('quick')">Xem tất cả</a></div>${grid('out', 6)}`;
}
function vQuick() {
  return `<header><h1>Trừ tiền nhanh</h1><button class="chip ${edit ? 'on' : ''}" onclick="edit=!edit;render()">${edit ? 'Xong' : ic('edit') + ' Sửa'}</button></header>
  <p class="hint">${edit ? 'Chạm vào nút để sửa, dùng ‹ › để đổi vị trí.' : 'Chạm 1 lần là trừ ngay và ghi vào lịch sử.'}</p>${grid('out')}
  ${edit ? `<button class="btn" onclick="_qt='out';qEdit()">+ Thêm nút trừ tiền</button>` : ''}
  <div class="sec"><b class="st">${ic('coin')} Cộng tiền nhanh</b></div><div class="grid">${S.quick.filter(q => q.t === 'in').map(tile).join('')}</div>
  ${edit ? `<button class="btn" onclick="_qt='in';qEdit()">+ Thêm nút cộng tiền</button>` : ''}`;
}
const fl = (k, v) => { F[k] = v; $('#hl').innerHTML = hl(); $('#pp').innerHTML = pp(); };
function pg() { // gom nợ chưa thu theo từng người
  const m = {}; S.tx.filter(t => t.type === 'debt' && (t.st || 'open') === 'open').sort((a, b) => a.ts - b.ts).forEach(t => {
    const n = (t.who || t.note || 'Không tên').trim(), k = n.toLowerCase(); m[k] = m[k] || {n, s:0, L:[]}; m[k].s += t.amt; m[k].L.push(t); });
  return Object.values(m).sort((a, b) => b.s - a.s);
}
const pp = () => { const G = F.type === 'debt' ? pg() : []; if (!G.length) return '';
  return `<div class="card list"><b style="display:block;padding:12px 0 2px">Ai đang nợ</b><small>Online = chuyển khoản, không cộng vào tổng tiền.</small>${G.map((g, i) => `<div class="row"><span class="ic dbt">${ic('debt')}</span><div class="mid"><b>${esc(g.n)}</b><small>${g.L.length} khoản chưa thu</small></div><b class="debt">${fmt(g.s)}</b><div class="da"><button onclick="settleAll(${i},'cash')">${ic('coin')} Trực tiếp</button><button onclick="settleAll(${i},'online')">${ic('globe')} Online</button></div></div>`).join('')}</div>`; };
function settleAll(i, how) { // thu hết nợ của 1 người
  const g = pg()[i]; if (!g) return; const now = Date.now(), prev = g.L.map(t => ({t, st:t.st, sd:t.sd}));
  g.L.forEach(t => { t.st = how; t.sd = now; }); save(); vib(); render();
  toast('', () => { prev.forEach(p => { p.t.st = p.st; p.t.sd = p.sd; }); save(); render(); });
}
function hl() {
  const now = Date.now(), mk = mkey(now), q = F.q.toLowerCase();
  const L = [...S.tx].sort((a, b) => b.ts - a.ts).filter(t => (!F.type || t.type === F.type) && (!F.cat || t.cat === F.cat) &&
    (!q || ((t.name || '') + t.cat + (t.note || '') + (t.who || '')).toLowerCase().includes(q)) &&
    (F.r === 'all' || (F.r === '7' ? now - t.ts < 7 * 864e5 : F.r === '30' ? now - t.ts < 30 * 864e5 : mkey(t.ts) === mk)));
  if (!L.length) return '<p class="empty">Không có giao dịch</p>';
  let h = '', k = '';
  L.forEach(t => {
    const dk = dkey(t.ts);
    if (dk !== k) { k = dk; const o = L.filter(x => dkey(x.ts) === dk && x.type === 'out').reduce((a, x) => a + x.amt, 0); h += `<div class="dh"><b>${dayLabel(t.ts)}</b><small>Chi ${fmt(o)}</small></div>`; }
    h += row(t);
  });
  return h;
}
function vHist() {
  return `<header><h1>Lịch sử</h1></header>
  <div class="sw">${ic('search')}<input placeholder="Tìm kiếm…" value="${esc(F.q)}" oninput="F.q=this.value;$('#hl').innerHTML=hl()"></div>
  <div class="filters"><select onchange="fl('type',this.value)">${opt('', 'Thu & chi', F.type)}${opt('out', 'Chi', F.type)}${opt('in', 'Thu', F.type)}${opt('debt', 'Nợ', F.type)}</select>
  <select onchange="fl('cat',this.value)">${opt('', 'Mọi danh mục', F.cat)}${S.cats.map(c => opt(c[1], c[1], F.cat)).join('')}</select>
  <select onchange="fl('r',this.value)">${opt('all', 'Tất cả', F.r)}${opt('7', '7 ngày', F.r)}${opt('30', '30 ngày', F.r)}${opt('m', 'Tháng này', F.r)}</select></div>
  <div id="pp">${pp()}</div>
  <div class="card list" id="hl">${hl()}</div>`;
}
function vStats() {
  const now = new Date(), day = now.getDate(), a = mstat(), b = mstat(1), ds = dstat();
  const ent = Object.entries(a.bc).sort((x, y) => y[1] - x[1]), col = ['#0d9488','#f59e0b','#3b82f6','#ef6a4c','#8b5cf6','#ec4899','#64748b'];
  let acc = 0; const grad = ent.map(([, v], i) => { const st = acc / a.o * 100; acc += v; return `${col[i % 7]} ${st}% ${acc / a.o * 100}%`; }).join(',');
  const dow = (now.getDay() + 6) % 7, WD = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN']; // tuần bắt đầu từ Thứ 2
  const days = WD.map((l, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow + i).getTime(); return {l, today:i === dow, v:S.tx.filter(t => t.type === 'out' && dkey(t.ts) === dkey(d)).reduce((x, t) => x + t.amt, 0)}; });
  const mx = Math.max(1, ...days.map(d => d.v)), wk = days.reduce((x, d) => x + d.v, 0);
  const same = spentTo(1, day), diff = same ? Math.round((a.o - same) / same * 100) : null;
  const R = (l, v, c, strong) => `<div class="srow"><span>${strong ? `<b>${l}</b>` : l}</span><b class="${c || ''}">${v}</b></div>`;
  const sg = n => (n > 0 ? '+' : n < 0 ? '-' : '') + fmt(Math.abs(n));
  const dr = (c, l, x) => `<div class="srow"><span><i class="dot" style="background:${c}"></i>${l}</span><b>${fmt(x.s)}</b></div>`;
  const sum = `<div class="card"><b>Tháng ${now.getMonth() + 1}/${now.getFullYear()}</b>
    ${R('Số dư đầu tháng', fmt(a.open))}${R('Thu', '+' + fmt(a.i), 'in')}${R('Chi tiêu', '-' + fmt(a.o), 'out')}
    ${a.db ? R('Cho nợ (chi hộ)', '-' + fmt(a.db), 'debt') : ''}${a.back ? R('Nợ thu lại trực tiếp', '+' + fmt(a.back), 'in') : ''}
    ${R('Số dư cuối tháng', fmt(a.close), '', 1)}<small>Biến động tháng này: <b class="${a.net >= 0 ? 'in' : 'out'}">${sg(a.net)}</b></small></div>`;
  const cmp = `<div class="card"><small>Chi tiêu tháng này (không gồm cho nợ)</small><div class="big2">${fmt(a.o)}</div>
    <small>Cùng kỳ tháng trước (đến ngày ${day}): ${fmt(same)}${diff === null ? '' : ` · <b class="${diff > 0 ? 'out' : 'in'}">${diff > 0 ? '▲' : diff < 0 ? '▼' : ''} ${Math.abs(diff)}%</b>`}</small><br>
    <small>Cả tháng trước: ${fmt(b.o)} · Trung bình mỗi ngày: ${fmt(Math.round(a.o / day))}</small></div>`;
  const cat = `<div class="card"><b>Theo danh mục</b>${ent.length ? `<div class="donut" style="background:conic-gradient(${grad})"></div>${ent.map(([k, v], i) => `<div class="srow"><span><i class="dot" style="background:${col[i % 7]}"></i>${ce(k)} ${esc(k)}</span><b>${fmt(v)} · ${Math.round(v / a.o * 100)}%</b></div>`).join('')}${R('Tổng chi tiêu', fmt(a.o), '', 1)}` : '<p class="empty">Chưa có chi tiêu tháng này</p>'}</div>`;
  const wkc = `<div class="card"><b>Chi tuần này</b> <small>(Thứ 2 → CN) · Tổng ${fmt(wk)}</small><div class="bars">${days.map(d => `<div title="${fmt(d.v)}"><small class="bv">${kfmt(d.v)}</small><i style="height:${d.v / mx * 78}%"></i><small class="${d.today ? 'td' : ''}">${d.l}</small></div>`).join('')}</div></div>`;
  const dcard = `<div class="card"><b>Nợ</b>${S.tx.some(t => t.type === 'debt') ? `<div class="seg3"><i style="flex:${ds.open.s};background:var(--debt)"></i><i style="flex:${ds.cash.s};background:var(--in)"></i><i style="flex:${ds.online.s};background:#3b82f6"></i></div>
    ${dr('var(--debt)', 'Chưa thu' + (ds.open.n ? ' (' + ds.open.n + ' khoản)' : ''), ds.open)}${dr('var(--in)', 'Đã thu trực tiếp', ds.cash)}${dr('#3b82f6', 'Đã thu online', ds.online)}
    <small>Cho nợ trong tháng này: ${fmt(a.db)} · Thu lại trực tiếp: ${fmt(a.back)}</small>` : '<p class="empty">Chưa có khoản nợ</p>'}</div>`;
  return `<header><h1>Thống kê</h1></header>${sum}${cmp}${cat}${wkc}${dcard}`;
}
function vSet() {
  const s = S.set, days = Math.floor((Date.now() - s.bk) / 864e5);
  const R = (i, l, r, a) => `<div class="srow" ${a ? `onclick="${a}"` : ''}><span class="lb"><i class="si">${ic(i)}</i>${l}</span>${r}</div>`;
  const onTxt = !S.set.online ? 'Đang offline… Chỉ dùng dữ liệu trong máy, không gọi mạng nên mở là hiện ngay.' : (upd.t || 'Đang online · tự kiểm tra bản mới khi mở app.');
  const RL = (i, l, r) => `<label class="srow"><span class="lb"><i class="si">${ic(i)}</i>${l}</span>${r}</label>`;
  return `<header><h1>Cài đặt</h1></header>
  <div class="card">${R('wallet', 'Điều chỉnh số dư', `<b>${fmt(bal())}</b>`, 'setBal()')}${R('target', 'Ngân sách tháng', `<b>${S.budget ? fmt(S.budget) : 'Chưa đặt'}</b>`, 'setBud()')}${R('tag', 'Danh mục', `<b>${S.cats.length}</b>`, 'cats()')}</div>
  <div class="card">${RL('contrast', 'Giao diện', `<select onchange="S.set.theme=this.value;save();theme()">${opt('auto', 'Theo hệ thống', s.theme)}${opt('light', 'Sáng', s.theme)}${opt('dark', 'Tối', s.theme)}</select>`)}
  ${RL('shield', 'Xác nhận trước khi trừ', `<input type="checkbox" ${s.confirm ? 'checked' : ''} onchange="S.set.confirm=this.checked;save()">`)}
  ${RL('coin', 'Tự thêm 000 khi nhập tiền', `<input type="checkbox" ${s.k3 !== false ? 'checked' : ''} onchange="S.set.k3=this.checked;save()">`)}
  ${RL('vibrate', 'Rung khi bấm', `<input type="checkbox" ${s.vib ? 'checked' : ''} onchange="S.set.vib=this.checked;save()">`)}
  ${R('lock', 'Khóa bằng PIN', `<b>${s.pin ? 'Đang bật' : 'Tắt'}</b>`, 'pin()')}</div>
  <div class="card">${R('upload', 'Xuất sao lưu (JSON)', ic('chr'), 'expJ()')}
  <label class="srow"><span class="lb"><i class="si">${ic('download')}</i>Nhập sao lưu</span>${ic('chr')}<input type="file" accept=".json,application/json" hidden onchange="imp(this.files[0])"></label>
  ${R('table', 'Xuất CSV', ic('chr'), 'expC()')}
  <small>Sao lưu gần nhất: ${days} ngày trước. Dữ liệu chỉ nằm trong máy này, hãy sao lưu định kỳ!</small></div>
  <div class="card">${RL('cloud', 'Chế độ online', `<input type="checkbox" ${s.online ? 'checked' : ''} onchange="setOnline(this.checked)">`)}
  <small id="updt" class="updt" style="${/yếu/.test(onTxt) ? 'color:var(--debt)' : ''}">${onTxt}</small>
  ${s.online ? `<small class="updt">Cập nhật xong, hãy tắt công tắc để mở app nhanh hơn.</small><button id="updb" class="ub" onclick="checkUpdate()" ${upd.busy ? 'disabled' : ''}>${ic('refresh')} Kiểm tra cập nhật ngay</button>` : ''}
  <small class="updt">Phiên bản: <span id="ver">…</span></small></div>
  <div class="card">${R('wifioff', 'Dùng khi không có mạng', '<small id="off">Đang kiểm tra…</small>')}</div>
  <div class="card dg">${R('trash', 'Xóa dữ liệu giao dịch', '', 'wipe()')}</div>`;
}
function offCheck() { // kiểm tra app đã được lưu để dùng ngoại tuyến chưa
  const el = $('#off'); if (!el) return;
  (window.caches ? caches.keys() : Promise.resolve([])).then(k => { el.textContent = k.length ? '✓ Đã sẵn sàng' : 'Mở app 1 lần khi có mạng'; el.style.color = k.length ? 'var(--in)' : ''; const v = $('#ver'), n = k.find(x => /^qlt-v/.test(x)); if (v) v.textContent = n ? n.slice(4) : '—'; });
}
function setBal() { // điều chỉnh số dư thực tế: dùng ô nhập tiền có đuôi .000
  sh(`<h3>Điều chỉnh số dư</h3><p class="hint">Nhập số tiền thực tế bạn đang có.</p>${ai('id="b-a" placeholder="0"', 'big', Math.max(0, bal()))}<button class="btn" onclick="saveBal()">Lưu</button><button class="btn red" onclick="cl()">Hủy</button>`);
}
function saveBal() { S.b0 += val($('#b-a')) - bal(); save(); cl(); render(); }
function setBud() { // hạn mức chi mỗi tháng (0 = tắt)
  sh(`<h3>Ngân sách tháng</h3><p class="hint">Hạn mức chi mỗi tháng. Để trống hoặc 0 để tắt.</p>${ai('id="g-a" placeholder="0"', 'big', S.budget)}<button class="btn" onclick="saveBud()">Lưu</button><button class="btn red" onclick="cl()">Hủy</button>`);
}
function saveBud() { S.budget = val($('#g-a')); save(); cl(); render(); }
const catList = () => S.cats.map((c, i) => `<div class="srow"><span class="lb"><i class="si">${esc(c[0])}</i>${esc(c[1])}</span><span class="acts"><b class="mvb" onclick="catMove(${i},-9)">${ic('top')}</b><b class="mvb" onclick="catMove(${i},-1)">${ic('chu')}</b><b class="mvb" onclick="catMove(${i},1)">${ic('chd')}</b><b class="mvb red" onclick="catDel(${i})">${ic('trash')}</b></span></div>`).join('');
const catRefresh = () => { $('#cl').innerHTML = catList(); };
function cats() { // quản lý danh mục: thứ tự ở đây = thứ tự trong ô chọn khi thêm giao dịch
  sh(`<h3>Danh mục</h3><p class="hint">Đưa danh mục hay dùng lên đầu: ${ic('top')} lên đầu, ${ic('chu')} ${ic('chd')} đổi vị trí.</p><div id="cl">${catList()}</div>
  <div class="two2" style="margin-top:12px"><input id="c-e" placeholder="😀" style="width:70px;text-align:center"><input id="c-n" placeholder="Tên danh mục"></div><button class="btn" onclick="catAdd()">Thêm danh mục</button><button class="btn red" onclick="cl()">Xong</button>`);
}
function catAdd() { const n = $('#c-n').value.trim(); if (!n) return; S.cats.push([$('#c-e').value || '🏷️', n]); save(); $('#c-n').value = ''; $('#c-e').value = ''; catRefresh(); }
function catDel(i) { if (S.cats.length > 1) { S.cats.splice(i, 1); save(); catRefresh(); } }
function catMove(i, d) {
  if (d === -9) { S.cats.unshift(S.cats.splice(i, 1)[0]); }
  else { const k = i + d; if (k < 0 || k >= S.cats.length) return; [S.cats[i], S.cats[k]] = [S.cats[k], S.cats[i]]; }
  save(); catRefresh();
}

/* ====== Sao lưu / khôi phục ====== */
function dl(name, txt, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); }
function expJ() { S.set.bk = Date.now(); save(); dl('quan-ly-tien-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(S), 'application/json'); render(); }
function expC() {
  const q = x => '"' + String(x).replace(/"/g, '""') + '"';
  dl('giao-dich.csv', '\ufeffNgày,Loại,Số tiền,Danh mục,Tên,Ghi chú,Trạng thái nợ,Người nợ\n' + [...S.tx].sort((a, b) => a.ts - b.ts).map(t => [new Date(t.ts).toLocaleString('vi-VN'), ({in:'Thu', out:'Chi', debt:'Nợ'})[t.type], t.amt, t.cat, t.name || '', t.note || '', t.type === 'debt' ? ({cash:'Đã thu trực tiếp', online:'Đã thu online'})[t.st] || 'Chưa thu' : '', t.who || ''].map(q).join(',')).join('\n'), 'text/csv');
}
function imp(f) {
  if (!f) return;
  f.text().then(x => { try { const d = JSON.parse(x); if (!Array.isArray(d.tx)) throw 0; if (!confirm('Thay toàn bộ dữ liệu hiện tại bằng bản sao lưu?')) return; S = load(d); S.init = true; save(); writeCfg(); theme(); render(); toast('Đã nhập dữ liệu'); } catch (e) { toast('File không hợp lệ'); } });
}
function wipe() { // chỉ xóa giao dịch (gồm nợ), số dư và thống kê; GIỮ danh mục, nút nhanh, ngân sách, cài đặt
  if (!confirm('Xóa toàn bộ lịch sử giao dịch, nợ, số dư và thống kê?\n\nDanh mục, nút nhanh và cài đặt sẽ được giữ nguyên.') || prompt('Gõ XOA để xác nhận') !== 'XOA') return;
  S.tx = []; S.b0 = 0; S.init = false; save(); render(); welcome();
}

/* ====== PIN ====== */
function pin() {
  if (S.set.pin) { if (prompt('Nhập PIN hiện tại để tắt') === S.set.pin) { S.set.pin = ''; save(); render(); } else toast('Sai PIN'); }
  else { const p = prompt('Đặt mã PIN 4 số'); if (/^\d{4}$/.test(p || '')) { S.set.pin = p; save(); render(); } else if (p !== null) toast('PIN phải đủ 4 số'); }
}
function lock() {
  if (!S.set.pin) return; let v = ''; const L = $('#lock'); L.className = 'on';
  const draw = () => {
    L.innerHTML = `<div class="lk">${ic('lock')}</div><h2>Nhập mã PIN</h2><div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < v.length ? 'f' : ''}"></i>`).join('')}</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => `<button data-k="${k}">${k === '⌫' ? ic('back') : k}</button>`).join('')}</div>`;
    L.querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.k; if (k === '⌫') v = v.slice(0, -1); else if (k !== '' && v.length < 4) v += k;
      if (v.length === 4) { if (v === S.set.pin) { L.className = ''; return; } v = ''; vib(); L.classList.add('shake'); setTimeout(() => L.classList.remove('shake'), 400); }
      draw();
    });
  };
  draw();
}
let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else if (S.set.pin && hid && Date.now() - hid > 3e4) lock(); });

/* ====== Điều hướng & hiển thị ====== */
const TABS = [['home','home','Tổng quan'],['quick','bolt','Trừ nhanh'],['hist','receipt','Lịch sử'],['stats','chart','Thống kê'],['set','sliders','Cài đặt']];
function anim() { // số dư "nhảy" mượt khi thay đổi
  const el = $('#bal'), to = bal(); if (!el || S.hide) { shown = to; return; }
  const from = shown == null ? to : shown, t0 = performance.now();
  const f = t => { const k = Math.min((t - t0) / 500, 1); el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); else shown = to; };
  requestAnimationFrame(f);
}
function render() {
  $('#app').innerHTML = ({home:vHome, quick:vQuick, hist:vHist, stats:vStats, set:vSet})[view]();
  $('#nav').innerHTML = TABS.map(t => `<button class="${t[0] === view ? 'on' : ''}" onclick="go('${t[0]}')"><span class="ni">${ic(t[1])}</span>${t[2]}</button>`).join('');
  $('#fab').style.display = view === 'quick' || view === 'set' ? 'none' : ''; anim(); if (view === 'set') offCheck();
}
function go(v) { view = v; edit = false; render(); const a = $('#app'); a.classList.remove('fx'); void a.offsetWidth; a.classList.add('fx'); scrollTo(0, 0); }
function welcome() {
  sh(`<div class="lk">${ic('wallet')}</div><h3 style="text-align:center">Chào mừng bạn!</h3><p style="margin-bottom:12px;color:var(--mu)">Dữ liệu được lưu ngay trong máy, không gửi đi đâu cả. Nhập số tiền bạn đang có:</p>
  ${ai('id="w-a" placeholder="0"', 'big', 0)}<button class="btn" onclick="S.b0=val($('#w-a'));S.init=true;S.set.bk=Date.now();save();cl();render()">Bắt đầu</button>`);
}

/* ====== Khởi động ====== */
theme(); lock(); render();
if (!S.init) welcome();
else if (S.tx.length && Date.now() - S.set.bk > 7 * 864e5) toast('Đã hơn 7 ngày chưa sao lưu. Vào Cài đặt để xuất file.');
/* ====== Chế độ online / offline ======
   Tắt (mặc định): service worker lấy file thẳng từ máy, KHÔNG gọi mạng.
   Bật: kiểm tra bản mới trên GitHub; có bản mới thì tải về rồi tự mở lại. */
const writeCfg = () => (window.caches ? caches.open('qlt-cfg').then(c => c.put('./__online', new Response(S.set.online ? '1' : '0'))).catch(() => {}) : Promise.resolve());
function setUpd(t, busy) {
  upd.t = t; upd.busy = !!busy; const a = $('#updt'), b = $('#updb');
  if (a) { a.textContent = t; a.style.color = /yếu/.test(t) ? 'var(--debt)' : ''; } if (b) b.disabled = upd.busy;
}
async function setOnline(v) {
  S.set.online = v; save(); upd.t = ''; upd.busy = false; await writeCfg(); render(); if (v) checkUpdate();
}
async function checkUpdate() {
  if (upd.busy) return;
  if (!('serviceWorker' in navigator)) return setUpd('Trình duyệt không hỗ trợ cập nhật');
  setUpd('Đang kiểm tra bản mới…', true);
  try {
    await writeCfg();
    const reg = await navigator.serviceWorker.getRegistration(); if (!reg) throw new Error('no-sw');
    const found = await Promise.race([reg.update().then(() => reg.installing || reg.waiting || null), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 8000))]);
    if (!found) return setUpd('Bạn đang dùng bản mới nhất');
    setUpd('Có bản mới, đang tải…', true);
    found.addEventListener('statechange', () => { if (found.state === 'redundant') setUpd('Mạng yếu, chưa cập nhật được'); });
    setTimeout(() => { if (upd.busy) setUpd('Mạng yếu, chưa cập nhật được'); }, 30000);   // bản đang dùng vẫn nguyên vẹn
  } catch (e) { setUpd('Mạng yếu, chưa cập nhật được'); }
}
if ('serviceWorker' in navigator) {
  const hadCtl = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { // bản mới đã sẵn sàng -> tự mở lại
    if (!hadCtl || reloading) return; reloading = true; setUpd('Đã tải xong, đang mở lại…', true);
    const go = () => $('#sheet').className === 'open' ? setTimeout(go, 1500) : location.reload();   // không mở lại khi đang nhập form
    go();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
writeCfg(); if (S.set.online) setTimeout(checkUpdate, 600);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

/* ====== Bàn phím điện thoại: bảng nằm ngay trên bàn phím (dịch bằng transform, không ép tính lại bố cục) ====== */
(() => {
  const vv = window.visualViewport, root = document.documentElement, sheet = $('#sheet'); let raf = 0, last = '';
  const fit = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0;                  // gom nhiều sự kiện resize thành 1 lần mỗi khung hình
      const h = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)), kb = h > 80 ? h : 0, k = kb + '/' + Math.round(vv.height);
      if (k === last) return; last = k;
      root.style.setProperty('--kb', kb + 'px'); root.style.setProperty('--vh', Math.round(vv.height) + 'px'); root.classList.toggle('kbd', kb > 0);
    });
  };
  if (vv && vv.addEventListener) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); }
  if (!sheet || !sheet.addEventListener) return;
  sheet.addEventListener('keydown', e => {                       // Enter = nhảy ô kế tiếp, hết ô thì cất bàn phím
    if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('input')) return; e.preventDefault();
    if (e.target.id === 'c-n') return catAdd();
    const L = [...sheet.querySelectorAll('input:not([type=checkbox]):not([type=color]):not([type=datetime-local])')].filter(x => x.offsetParent), i = L.indexOf(e.target);
    if (L[i + 1]) L[i + 1].focus(); else e.target.blur();
  });
})();
