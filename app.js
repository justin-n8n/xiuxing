/* 修行紀錄 App（34.修行紀錄App）：念經與功課、佛號、打坐（流水聲）、日記（語音）、抄經（描紅）、首頁、迴向、離線、雲端同步 */
'use strict';

const APP_VERSION = '0.13.3';

/* ---------- 診斷模式（10/21：手機設定頁點不動）：網址加 ?diag 才會出現，畫面上方顯示手指點到什麼、有沒有錯誤 ---------- */
(function diag() {
  let on = /[?&]diag\b/.test(location.search);
  try { if (on) sessionStorage.setItem('diag', '1'); on = on || sessionStorage.getItem('diag') === '1'; } catch (_) { /* 無法存就只看網址 */ }
  if (!on) return;
  const lines = [];
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:4px;right:4px;top:4px;z-index:99999;background:rgba(0,0,0,.82);color:#9f9;font:11px/1.35 monospace;padding:6px;border-radius:6px;pointer-events:none;white-space:pre-wrap;max-height:55vh;overflow:hidden';
  const name = el => !el ? 'null' : el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  const log = s => { lines.push(s); while (lines.length > 20) lines.shift(); box.textContent = `診斷 v${APP_VERSION}｜${innerWidth}×${innerHeight}｜${location.hash}\n` + lines.join('\n'); };
  const add = () => { if (!box.isConnected) document.body.appendChild(box); };
  document.addEventListener('DOMContentLoaded', add); setTimeout(add, 0);
  addEventListener('error', e => log('❌ 錯誤：' + (e.message || e.error)));
  addEventListener('unhandledrejection', e => log('❌ 未處理：' + (e.reason?.message || e.reason)));
  for (const t of ['pointerdown', 'click', 'focusin']) {
    document.addEventListener(t, e => {
      const p = e.touches?.[0] || e;
      const stack = p.clientX != null ? document.elementsFromPoint(p.clientX, p.clientY).slice(0, 3).map(name).join(' > ') : '';
      log(`${t} 目標=${name(e.target)}${stack ? '｜點到=' + stack : ''}${e.defaultPrevented ? '｜被擋' : ''}`);
    }, true);
  }
  setTimeout(async () => log(`啟動：${typeof settings !== 'undefined' && settings ? '設定已載入' : '⚠️ 設定沒載入（資料庫卡住？）'}｜SW=${navigator.serviceWorker?.controller ? '有' : '無'}｜持久儲存=${await navigator.storage?.persisted?.() ? '有' : '沒有'}`), 3000);
  // v0.6.2：點了之後發生什麼——失去焦點、打字、畫面大小（鍵盤）、畫面重畫、勾選框有沒有真的變
  document.addEventListener('focusout', e => log(`focusout ${name(e.target)} → ${name(e.relatedTarget)}`), true);
  document.addEventListener('input', e => log(`input ${name(e.target)} 長度=${(e.target.value || '').length}${e.target.type === 'checkbox' ? ' 勾=' + e.target.checked : ''}`), true);
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.type === 'checkbox') { const before = t.checked; setTimeout(() => log(`勾選框 ${name(t)} 點完=${before} → 0.3 秒後=${t.isConnected ? t.checked : '（已被換掉）'}`), 300); }
  }, true);
  addEventListener('resize', () => log(`resize ${innerWidth}×${innerHeight}${window.visualViewport ? '｜可見 ' + Math.round(visualViewport.height) : ''}`));
  addEventListener('hashchange', () => log('hashchange ' + location.hash));
  document.addEventListener('visibilitychange', () => log('visibility ' + document.visibilityState));
  const watch = () => {
    const v = document.getElementById('view'); if (!v) return;
    new MutationObserver(() => log('🔄 畫面重畫（整頁內容換掉）')).observe(v, { childList: true });
    // v0.6.3：誰換掉整頁？記下呼叫的函式名稱
    const desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    Object.defineProperty(v, 'innerHTML', {
      configurable: true, get() { return desc.get.call(this); },
      set(html) {
        const who = (new Error().stack || '').split('\n').slice(2, 6).map(s => (s.match(/at (?:async )?([\w$.]+)/) || [])[1] || '?').join(' ← ');
        log(`✏️ 換頁內容：${who}`);
        desc.set.call(this, html);
      },
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();

/* ---------- 預設內容 ---------- */
// 依課誦本的順序（v0.3.0，10/21 新Q3）；part：只在功課裡念、不另記遍數（新Q4）；hidden：預設隱藏（新Q2）
const BUILTIN_SUTRAS = [
  { id: 'gongmian', name: '四眾佛子共勉語', unit: '遍', text: 'gongmian', part: true },
  { id: 'dabei', name: '大悲咒', unit: '遍', text: 'dabei' },
  { id: 'heart', name: '心經', unit: '遍', text: 'heart' },
  { id: 'pumen', name: '普門品', unit: '遍', text: 'pumen' },
  { id: 'puxian', name: '普賢十大願王', unit: '遍', text: 'puxian' },
  { id: 'sangui', name: '三皈依', unit: '遍', text: 'sangui', part: true },
  { id: 'huixiang', name: '回向偈', unit: '遍', text: 'huixiang', part: true, dedication: true },
  { id: 'hongyuan', name: '四弘誓願', unit: '遍', text: 'hongyuan', part: true },
  { id: 'jingzhong', name: '普賢警眾偈', unit: '遍', text: 'jingzhong', part: true },
  { id: 'diamond', name: '金剛經', unit: '遍', text: 'diamond', hidden: true },
];
const SET_ITEM = { id: 'set', name: '完整功課', unit: '次' };
const TEMPLE_ITEM = { id: 'temple', name: '小寺靜心', unit: '次' }; // 一分鐘小寺（v0.12.0）：累的時候也能來，待著就好
const BUILTIN_CHANTS = [
  { id: 'amitabha', name: '阿彌陀佛', unit: '聲' },
  { id: 'guanyin', name: '觀世音菩薩', unit: '聲' },
  { id: 'dizang', name: '地藏王菩薩', unit: '聲' }, // v0.11.0（佛像二Q7）
];
const BUILTIN_MOODS = ['平靜', '歡喜', '感恩', '煩躁', '焦慮', '疲累', '低落'];
const FOUR_ITS = ['面對它', '接受它', '處理它', '放下它'];
const SIT_METHODS = ['數息', '默照', '念佛', '其他'];
const OLD_DEDICATION = '願以此功德　莊嚴佛淨土\n上報四重恩　下濟三途苦\n若有見聞者　悉發菩提心\n盡此一報身　同生極樂國';
const DEFAULT_DEDICATION = '願以此功德　回向諸眾生\n解脫三界苦　皆發菩提心'; // 課誦本的回向偈（新Q11）
const BEADS = 108;
const VOICE_MODES = [['both', '錄音＋轉文字'], ['text', '只轉文字'], ['audio', '只錄音']];

/* ---------- 小工具 ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const dayKey = d => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }); // YYYY-MM-DD（台北）
const todayKey = () => dayKey(Date.now());
const fmtNum = n => Number(n || 0).toLocaleString('zh-TW');
const fmtTime = d => new Date(d).toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hour12: false });
function fmtDay(k) {
  const [y, m, d] = k.split('-').map(Number);
  const w = '日一二三四五六'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m} 月 ${d} 日（${w}）`;
}
function fmtMinutes(min) {
  min = Math.round(min || 0);
  if (min < 60) return `${min} 分`;
  return `${Math.floor(min / 60)} 小時 ${min % 60} 分`;
}
function shiftDay(k, n) {
  const [y, m, d] = k.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/* ---------- 資料庫（IndexedDB） ---------- */
let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('xiuxing', 2);
    r.onupgradeneeded = e => {
      const d = r.result;
      if (e.oldVersion < 1) {
        d.createObjectStore('logs', { keyPath: 'id' });
        d.createObjectStore('diary', { keyPath: 'id' });
        d.createObjectStore('kv', { keyPath: 'k' });
      }
      if (e.oldVersion < 2) d.createObjectStore('copies', { keyPath: 'id' }); // v0.4.0 抄經頁（圖）
    };
    // 手機上還開著舊版（另一個分頁或主畫面 App）時，新版要等它關掉才能存資料 → 直接說明，不要看起來沒反應
    r.onblocked = () => showStuck('⚠️ 手機上還開著舊版的修行紀錄（另一個 Chrome 分頁或主畫面 App）。請把它們都關掉（最近使用的 App 清單滑掉），再重新打開。');
    r.onsuccess = () => {
      const d = r.result;
      d.onversionchange = () => { d.close(); dbp = null; showStuck('🔄 修行紀錄有新版本，請把這個畫面關掉再重新打開。'); };
      hideStuck(); res(d);
    };
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
function showStuck(msg) {
  let el = document.getElementById('stuck');
  if (!el) { el = document.createElement('div'); el.id = 'stuck'; el.className = 'stuck'; document.body.appendChild(el); }
  el.textContent = msg;
}
function hideStuck() { document.getElementById('stuck')?.remove(); }
async function req(store, mode, fn, retry = true) {
  const d = await db();
  return new Promise((res, rej) => {
    let t;
    try { t = d.transaction(store, mode); } catch (e) { // 連線被關掉了（例如另一個分頁開了新版）：重新連一次
      if (retry && e.name === 'InvalidStateError') { dbp = null; return req(store, mode, fn, false).then(res, rej); }
      return rej(e);
    }
    const out = fn(t.objectStore(store));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
  });
}
const dbAll = store => req(store, 'readonly', s => s.getAll());
const dbPut = (store, obj) => req(store, 'readwrite', s => s.put(obj));
const dbDel = (store, id) => req(store, 'readwrite', s => s.delete(id));
// 兩台同步（v0.6.0）：這些 key 是進度與設定，每次改都記時間、排進待同步；其他 key（外觀、字大小、描紅／臨寫、同步設定…）只留在這台
const SYNC_KEY = /^(settings|sitPrefs|setRun|sitRun|chant:.+|copyRun:.+)$/;
const kvRaw = k => req('kv', 'readonly', s => s.get(k));
const kvGet = async (k, dflt) => { const r = await kvRaw(k); return r && !r.deleted ? r.v : dflt; };
async function kvSet(k, v) {
  const synced = SYNC_KEY.test(k);
  await dbPut('kv', synced ? { k, v, at: new Date().toISOString() } : { k, v });
  if (synced) await markState(k);
}
async function kvDel(k) {
  if (!SYNC_KEY.test(k)) return dbDel('kv', k);
  await dbPut('kv', { k, v: null, deleted: true, at: new Date().toISOString() }); // 刪除也要傳到另一台
  await markState(k);
}
function markState(k) {
  scheduleSync(15000); // 佛號一直點、整套功課一直捲時不用每次都送，停下來 15 秒內送
  return withQueue(q => { if (!q.state.includes(k)) q.state.push(k); });
}

/* ---------- 雲端同步（第二段）：存檔時記進待同步清單，有網路就送到 Apps Script ---------- */
const emptyQueue = () => ({ logs: [], diary: [], deletes: [], audio: [], copies: [], state: [] });
let qChain = Promise.resolve();
function withQueue(fn) { // 待同步清單的讀寫排隊進行，避免互相蓋掉
  const run = qChain.then(async () => { const q = Object.assign(emptyQueue(), await kvGet('syncQueue', {})); const r = await fn(q); await kvSet('syncQueue', q); return r; });
  qChain = run.catch(() => {});
  return run;
}
/** 新增或修改一筆紀錄（logs／diary），並排進待同步 */
async function saveRec(store, obj, touch = true) {
  if (touch) obj.updatedAt = new Date().toISOString();
  await dbPut(store, obj);
  await withQueue(q => {
    if (!q[store].includes(obj.id)) q[store].push(obj.id);
    if (store === 'diary' && obj.audio && !obj.audioFileId && !q.audio.includes(obj.id)) q.audio.push(obj.id);
  });
  scheduleSync();
}
async function delRec(store, id) {
  await dbDel(store, id);
  await withQueue(q => {
    q[store] = q[store].filter(x => x !== id); q.audio = q.audio.filter(x => x !== id);
    q.deletes.push(store + ':' + id);
  });
  scheduleSync();
}
let syncTimer = null, syncDue = 0, syncing = false, syncAgain = false;
function scheduleSync(ms = 1500) { // 已經排了比較早的就不改
  const due = Date.now() + ms;
  if (syncTimer && syncDue <= due) return;
  clearTimeout(syncTimer); syncDue = due;
  syncTimer = setTimeout(() => { syncTimer = null; syncNow(false); }, ms);
}
const getRec = (store, id) => req(store, 'readonly', s => s.get(id));
const stripAudio = ({ audio, ...rest }) => ({ ...rest, hasAudio: !!(audio || rest.audioFileId) });
const blobToB64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });

let syncKeepalive = false; // 切到背景時送：讓瀏覽器在頁面被收起後還把這次送完（#28）
async function syncPost(cfg, payload) {
  const body = JSON.stringify({ ...payload, pass: cfg.pass });
  const r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, keepalive: syncKeepalive && body.length < 60000 });
  const j = await r.json().catch(() => ({ ok: false, error: r.status === 404
    ? '找不到 Apps Script（HTTP 404）：網址可能換了。到 Apps Script「部署 → 管理部署作業」複製目前的網址，貼到這裡的設定'
    : '回應看不懂（HTTP ' + r.status + '）' }));
  if (!j.ok) throw new Error(j.error || '同步失敗');
  return j;
}
async function syncNow(manual) {
  const cfg = await kvGet('sync', {});
  if (!cfg.url || !cfg.pass) { if (manual) toast('還沒設定雲端同步（⚙ 設定 → 雲端同步）'); return false; }
  if (!navigator.onLine) { if (manual) toast('沒有網路，有網路時會自動同步'); return false; }
  if (syncing) { syncAgain = true; return false; }
  syncing = true;
  try {
    const q = await withQueue(q0 => JSON.parse(JSON.stringify(q0))); // 排在還沒寫完的待同步之後讀，才不會漏
    const stateDocs = (await Promise.all(q.state.map(kvRaw))).filter(r => r && r.at).map(stateOut);
    const logs = (await Promise.all(q.logs.map(id => getRec('logs', id)))).filter(Boolean);
    const diary = (await Promise.all(q.diary.map(id => getRec('diary', id)))).filter(Boolean).map(stripAudio);
    const dels = [...q.deletes];
    for (let i = 0; i < Math.max(logs.length, diary.length, dels.length); i += 100) {
      await syncPost(cfg, { action: 'push', logs: logs.slice(i, i + 100), diary: diary.slice(i, i + 100), deletes: dels.slice(i, i + 100) });
    }
    // 進度與設定另外送（#1）：抄經進度很大或出錯時，不會拖累紀錄和日記
    let stateFailed = [];
    if (stateDocs.length) {
      const r = await syncPost(cfg, { action: 'push', state: stateDocs });
      stateFailed = (r.stateErrors || []).map(e => e.k);
    }
    const ver = r => r.updatedAt || r.at;
    const sentLog = Object.fromEntries(logs.map(r => [r.id, ver(r)])), sentDiary = Object.fromEntries(diary.map(r => [r.id, ver(r)]));
    const sentAt = Object.fromEntries(stateDocs.filter(d => !stateFailed.includes(d.k)).map(d => [d.k, d.at]));
    await withQueue(async q2 => { // 只拿掉這次送出、而且送出後沒再改過的（#3）；同步途中新增或又改過的留著下次送
      const curL = await Promise.all(q2.logs.map(id => getRec('logs', id)));
      q2.logs = q2.logs.filter((id, i) => !(id in sentLog) || (curL[i] && ver(curL[i]) !== sentLog[id]));
      const curD = await Promise.all(q2.diary.map(id => getRec('diary', id)));
      q2.diary = q2.diary.filter((id, i) => !(id in sentDiary) || (curD[i] && ver(curD[i]) !== sentDiary[id]));
      q2.deletes = q2.deletes.filter(d => !dels.includes(d));
      const now = await Promise.all(q2.state.map(kvRaw));
      q2.state = q2.state.filter((k, i) => !(k in sentAt) || now[i]?.at !== sentAt[k]);
    });
    for (const id of q.audio) {
      const rec = await getRec('diary', id);
      if (rec?.audio) {
        const res = await syncPost(cfg, { action: 'audio', id, mime: rec.audio.type || 'audio/webm', data: await blobToB64(rec.audio) });
        const cur = await getRec('diary', id);
        if (cur?.audio) { cur.audioFileId = res.fileId; await dbPut('diary', cur); }
      }
      await withQueue(q2 => { q2.audio = q2.audio.filter(x => x !== id); });
    }
    for (const id of q.copies) { // 抄經圖：一頁一張，上傳到雲端硬碟「抄經」資料夾
      const rec = await getRec('copies', id);
      if (rec?.image && !rec.imageFileId) {
        const { image, ...meta } = rec;
        const res = await syncPost(cfg, { action: 'copyimg', meta, mime: image.type || 'image/webp', data: await blobToB64(image) });
        const cur = await getRec('copies', id);
        if (cur) { cur.imageFileId = res.fileId; await dbPut('copies', cur); }
      }
      await withQueue(q2 => { q2.copies = q2.copies.filter(x => x !== id); });
    }
    // 抓另一台的變動：只抓上次以後的（伺服器時間），兩台的時鐘不準也不影響
    const j = await syncPost(cfg, { action: 'pull', since: cfg.lastPull || '' });
    const ch = await applyPull(j, cfg);
    ch.pics += await syncPics(cfg, false); // 佛像與圖片（v0.10.0）：失敗不影響同步
    // 只更新同步狀態欄位，同步途中在設定頁改的網址或密語不會被蓋回（#26）
    await kvSet('sync', Object.assign(await kvGet('sync', {}), { lastPull: j.now, lastAt: new Date().toISOString(),
      lastError: stateFailed.length ? '有 ' + stateFailed.length + ' 項進度沒送成功，下次再試' : '' }));
    if (manual) toast(`已同步：送出 紀錄 ${logs.length}、日記 ${diary.length}、進度 ${stateDocs.length}；收到 ${ch.recs + ch.dels + ch.keys.size + ch.pics} 項`);
    refreshAfterSync(ch);
    return true;
  } catch (err) {
    await kvSet('sync', Object.assign(await kvGet('sync', {}), { lastError: err.message }));
    if (manual) toast('同步失敗：' + err.message);
    return false;
  } finally {
    syncing = false;
    if (location.hash === '#settings') renderSyncStatus();
    if (syncAgain) { syncAgain = false; scheduleSync(); }
  }
}

/* 進度送出時：抄經的草稿與目前位置只留在這台 */
function stateOut(r) {
  let v = r.v;
  if (v && r.k.startsWith('copyRun:')) v = copyShared(v);
  return { k: r.k, v, at: r.at, deleted: !!r.deleted };
}
const copyShared = v => ({ round: v.round || 1, page: v.page || 0, chars: v.chars || {}, charsAt: v.charsAt || {}, pendingDed: !!v.pendingDed });
/** 抄經進度合併（和 Apps Script 的 mergeCopyRun 一樣）：同一遍同一頁時兩台寫過的字都留下，同一個字以比較晚寫的為準 */
function mergeCopyRun(a, b) {
  const ra = a.round || 1, rb = b.round || 1, pa = a.page || 0, pb = b.page || 0;
  if (ra !== rb) return ra > rb ? a : b;
  if (pa !== pb) return pa > pb ? a : b;
  const chars = { ...a.chars }, at = { ...a.charsAt }, bc = b.chars || {}, bt = b.charsAt || {};
  Object.keys(bc).forEach(i => { if (!chars[i] || String(bt[i] || '') > String(at[i] || '')) { chars[i] = bc[i]; at[i] = bt[i]; } });
  return { round: ra, page: pa, chars, charsAt: at, pendingDed: !!(a.pendingDed || b.pendingDed) };
}
/** 比較內容是否一樣（不管欄位順序） */
function sameJSON(a, b) {
  const norm = x => Array.isArray(x) ? x.map(norm) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, norm(x[k])])) : x;
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}
/** 套用另一台的一筆進度或設定；有改到回傳 true */
async function applyState(d) {
  const local = await kvRaw(d.k);
  let rec;
  if (d.k === 'settings' && d.v && local?.v) {
    rec = { k: d.k, v: mergeSettings(local.v, d.v), at: String(local.at || '') > String(d.at) ? local.at : d.at };
  } else if (d.k.startsWith('copyRun:') && !d.deleted && d.v && local?.v && !local.deleted) {
    const m = mergeCopyRun(copyShared(local.v), d.v);
    const keepLocal = m.round === (local.v.round || 1) && m.page === (local.v.page || 0); // 換頁了，草稿和位置就不適用
    rec = { k: d.k, v: keepLocal ? { ...local.v, ...m } : { ...m, drafts: {}, pos: null }, at: String(local.at || '') > String(d.at) ? local.at : d.at };
  } else {
    if (local?.at && String(local.at) >= String(d.at)) return false; // 這台比較新（等一下會送出去）
    rec = d.deleted ? { k: d.k, v: null, deleted: true, at: d.at } : { k: d.k, v: d.v, at: d.at };
  }
  if (local && sameJSON(local.v, rec.v) && !!local.deleted === !!rec.deleted) return false;
  await dbPut('kv', rec);
  if (d.k === 'settings' && rec.v) await loadSettings();
  return true;
}
/** 套用 pull 回來的東西：紀錄、日記（較新的為準）、刪除、進度與設定、抄經圖（這台沒有的才下載） */
async function applyPull(j, cfg) {
  const ch = { recs: 0, dels: 0, pics: 0, keys: new Set() };
  for (const [store, rows] of [['logs', j.logs || []], ['diary', j.diary || []]]) {
    for (const rec of rows) {
      const cur = await getRec(store, rec.id);
      if (!cur || (rec.updatedAt || rec.at) > (cur.updatedAt || cur.at)) {
        delete rec.hasAudio; delete rec._srv; if (cur?.audio) rec.audio = cur.audio;
        await dbPut(store, rec); ch.recs++;
      }
    }
  }
  for (const d of j.deletes || []) {
    if (await getRec(d.store, d.id)) { await dbDel(d.store, d.id); ch.dels++; }
  }
  for (const d of j.state || []) if (await applyState(d)) ch.keys.add(d.k);
  // 抄經圖：這台沒有的才下載；下載失敗的記下來，下次同步再抓（#12）
  const failed = [];
  for (const meta of [...(j.copies || []), ...await kvGet('pendingImgs', [])]) {
    if (await getRec('copies', meta.id) || !meta.imageFileId) continue;
    try {
      const g = await syncPost(cfg, { action: 'getimg', fileId: meta.imageFileId });
      const bin = Uint8Array.from(atob(g.data), c => c.charCodeAt(0));
      delete meta._srv;
      await dbPut('copies', { ...meta, image: new Blob([bin], { type: g.mime || 'image/webp' }) }); ch.pics++;
    } catch (_) { if (!failed.some(m => m.id === meta.id)) failed.push(meta); }
  }
  await kvSet('pendingImgs', failed);
  return ch;
}
/** 收到另一台的變動後，只重畫「不會打斷你」的畫面（寫日記、設定頁不重畫） */
function refreshAfterSync(ch) {
  if (!(ch.recs || ch.dels || ch.pics || ch.keys.size) || !$('#modal').hidden) return;
  const [name, sub] = (location.hash.slice(1) || 'home').split('/');
  if (name === 'settings' || name === 'temple' || (name === 'diary' && sub)) return; // 小寺待著的時候不打斷
  if (name === 'sit') { if (ch.keys.has('sitRun')) route(true); } // 打坐設定畫面選到一半不重畫（#16）
  else if (!sub) route(true);
  else if (name === 'chant' && ch.keys.has('chant:' + sub)) route(true);
  else if (name === 'copy' && sub === 'book' && ch.pics) route(true);
  else if (name === 'copy' && sub !== 'book' && ch.keys.has('copyRun:' + sub)) route(true);
}
async function pendingCount() {
  const q = Object.assign(emptyQueue(), await kvGet('syncQueue', {}));
  return q.logs.length + q.diary.length + q.deletes.length + q.audio.length + q.copies.length;
}

/* ---------- 設定 ---------- */
let settings = null;
let settingsSaved = {}; // 上次存的樣子：存檔時比對哪幾項改了
async function loadSettings() {
  const stored = await kvGet('settings', {});
  settings = Object.assign({
    dedication: DEFAULT_DEDICATION, startDate: '', customSutras: [], customChants: [], customMoods: [],
    dedicateTo: ['家人', '師長', '法界眾生'], showDiamond: false, bowFirst: true, setOrder: null, myName: '', dharmaName: '', nickName: '', __at: {}, // 名字由使用者在設定填（會同步），不寫進公開的程式（#20）
  }, stored);
  if (settings.dedication === OLD_DEDICATION) settings.dedication = DEFAULT_DEDICATION; // 沒改過的舊預設換成課誦本的
  // 「手指也能寫」只屬於這台（v0.6.0 起另外存；以前存在設定裡的搬過來）
  settings.fingerWrite = await kvGet('fingerWrite', !!stored.fingerWrite);
  const { fingerWrite, ...shared } = settings;
  settingsSaved = JSON.parse(JSON.stringify(shared)); // 含預設值：新機器第一次存檔，沒動過的項目不會被當成「剛改的」
}
/** 存設定：只有改到的那幾項記上時間，兩台各改不同項目時都留得住（新Q3） */
async function saveSettings() {
  const { fingerWrite, ...shared } = settings;
  if (fingerWrite !== await kvGet('fingerWrite', false)) await kvSet('fingerWrite', !!fingerWrite);
  const now = new Date().toISOString(), at = { ...(shared.__at || {}) };
  let changed = false;
  for (const k of Object.keys(shared)) {
    if (k !== '__at' && JSON.stringify(shared[k]) !== JSON.stringify(settingsSaved[k])) { at[k] = now; changed = true; }
  }
  if (!changed) return;
  shared.__at = at; settings.__at = at;
  settingsSaved = JSON.parse(JSON.stringify(shared));
  await kvSet('settings', shared);
}
/** 設定合併（和 Apps Script 的 mergeSettings 一樣）：每一項以比較晚改的為準 */
function mergeSettings(a, b) {
  const out = { __at: {} }, aa = a.__at || {}, bb = b.__at || {};
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => {
    if (k === '__at') return;
    const useB = !(k in a) || (k in b && String(bb[k] || '') > String(aa[k] || ''));
    out[k] = useB ? b[k] : a[k];
    const t = useB ? bb[k] : aa[k]; if (t) out.__at[k] = t;
  });
  return out;
}
const allSutraItems = () => [...BUILTIN_SUTRAS, ...settings.customSutras];
const sutraItems = () => allSutraItems().filter(s => !s.hidden || (s.id === 'diamond' && settings.showDiamond));
/** 功課順序：[{id, on}]；新加入的自訂經典排在最後、預設不念（新Q20） */
function setOrder() {
  const base = settings.setOrder || BUILTIN_SUTRAS.filter(s => !s.hidden).map(s => ({ id: s.id, on: true }));
  const ids = new Set(sutraItems().map(s => s.id));
  const out = base.filter(x => ids.has(x.id));
  sutraItems().forEach(s => { if (!out.some(x => x.id === s.id)) out.push({ id: s.id, on: false }); });
  return out;
}
const setItems = () => setOrder().filter(x => x.on).map(x => sutraItems().find(s => s.id === x.id)).filter(Boolean);
const chantItems = () => [...BUILTIN_CHANTS, ...settings.customChants];
const moodList = () => [...BUILTIN_MOODS, ...settings.customMoods];
const findItem = id => [SET_ITEM, TEMPLE_ITEM, ...allSutraItems(), ...COPY_ITEMS, ...chantItems()].find(i => i.id === id);
const counted = rec => !settings.startDate || dayKey(rec.at) >= settings.startDate;

/* ---------- 畫面共用 ---------- */
const view = $('#view');
function setTitle(t) { $('#pageTitle').textContent = t; document.title = t === '修行紀錄' ? t : `${t}｜修行紀錄`; }
function setTab(tab) { $$('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab)); }

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

function openModal(html) {
  $('#modalCard').classList.remove('hist-lb-card'); $('#modalCard').innerHTML = html; $('#modal').hidden = false;
  return $('#modalCard');
}
function closeModal() { $('#modal').hidden = true; $('#modalCard').innerHTML = ''; $('#modalCard').classList.remove('hist-lb-card'); }

/** 迴向：按「迴向」才算完成（Q23）。回傳 true／false；選的對象放在 lastDedTo（v0.12.0）。
    opts：no、yes 改按鈕字；brief 不再顯示迴向文（畫面上已經有回向偈時用） */
let lastDedTo = [];
const dedMeta = who => (who?.length ? { dedicatedTo: who } : {}); // 沒選對象就不留這個欄位，舊紀錄也是這樣
function dedicate(summary, opts = {}) {
  return new Promise(resolve => {
    const names = settings.dedicateTo || [];
    const card = openModal(`
      <h3>迴向</h3>
      <p class="muted small" style="margin:0">${esc(summary)}</p>
      ${opts.brief ? '' : `<div class="dedication">${esc(settings.dedication)}</div>`}
      <div class="ded-who">
        <div class="small muted">想迴向給誰？（可複選，不選也可以）</div>
        <div class="chips">${names.map((n, i) => `<button class="chip" data-who="${i}">${esc(n)}</button>`).join('')}</div>
        <input type="text" id="dedOther" maxlength="20" placeholder="其他人（只記這一次）" aria-label="其他迴向對象">
      </div>
      <div class="modal-actions">
        <button class="btn" data-a="no">${esc(opts.no || '還沒好')}</button>
        <button class="btn primary" data-a="yes">${esc(opts.yes || '🙏 迴向')}</button>
      </div>`);
    card.onclick = e => {
      const w = e.target.closest('[data-who]'); if (w) { w.classList.toggle('on'); return; }
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      const who = [...card.querySelectorAll('[data-who].on')].map(b => names[Number(b.dataset.who)]);
      const other = $('#dedOther').value.trim();
      if (other && !who.includes(other)) who.push(other);
      closeModal();
      if (a === 'yes') lastDedTo = who;
      resolve(a === 'yes');
    };
  });
}

function askNumber(title, value, unit) {
  return new Promise(resolve => {
    const card = openModal(`
      <h3>${esc(title)}</h3>
      <label class="field"><span>數量（${esc(unit)}）</span><input type="number" inputmode="numeric" min="0" id="numIn" value="${esc(value)}"></label>
      <div class="modal-actions"><button class="btn" data-a="no">取消</button><button class="btn primary" data-a="yes">確定</button></div>`);
    const inp = $('#numIn', card); setTimeout(() => inp.select(), 50);
    card.onclick = e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      const v = parseInt(inp.value, 10); closeModal();
      resolve(a === 'yes' && Number.isFinite(v) && v >= 0 ? v : null);
    };
  });
}

/* 螢幕常亮（計數、打坐時） */
let wakeLock = null, wakeWanted = false, wakeBusy = Promise.resolve();
let pageCleanup = null; // 離開頁面時要做的事（例如停止錄音）
/** 螢幕常亮（#17）：記住「這頁要常亮」，切出去再回來會重新要求；換頁時 route() 統一放掉；同時呼叫也只要一次 */
function keepAwake(on) {
  wakeWanted = on;
  wakeBusy = wakeBusy.then(async () => {
    try {
      if (wakeWanted && 'wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!wakeWanted && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* 不支援就算了 */ }
  });
  return wakeBusy;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wakeWanted) keepAwake(true);
});

/* ---------- 引磬聲（即時合成，不用音檔） ---------- */
let audioCtx = null;
function audio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function strike(t0) {
  const ctx = audio(); const base = 1180, nodes = [];
  [[1, .5, 4.5], [2.76, .22, 2.4], [5.4, .1, 1.2], [8.93, .05, .6]].forEach(([r, g, dur]) => {
    const o = ctx.createOscillator(); const v = ctx.createGain();
    o.type = 'sine'; o.frequency.value = base * r;
    v.gain.setValueAtTime(0.0001, t0); v.gain.exponentialRampToValueAtTime(g, t0 + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(v).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + .05);
    nodes.push(o);
  });
  return nodes;
}
function bells(n = 1, delay = 0) {
  const ctx = audio(); const t = ctx.currentTime + .05 + delay;
  const nodes = [];
  for (let i = 0; i < n; i++) nodes.push(...strike(t + i * 2.4));
  return nodes;
}

/* ---------- 打坐流水聲（新Q6）：Wikimedia Commons 公有領域的淺溪錄音，頭尾交疊成無縫循環 ---------- */
let waterBuf = null, waterSrc = null, waterGain = null;
const waterLevel = v => Math.max(0.001, (v / 100) * 0.7); // 滑桿 0～100 → 音量
function seamless(ctx, b, fadeSec) {
  const F = Math.floor(fadeSec * b.sampleRate), L = b.length - F;
  const out = ctx.createBuffer(b.numberOfChannels, L, b.sampleRate);
  for (let ch = 0; ch < b.numberOfChannels; ch++) {
    const src = b.getChannelData(ch), dst = out.getChannelData(ch);
    dst.set(src.subarray(0, L));
    for (let i = 0; i < F; i++) { const x = i / F; dst[i] = src[i] * Math.sqrt(x) + src[L + i] * Math.sqrt(1 - x); }
  }
  return out;
}
async function startWater(vol) {
  try {
    const ctx = audio();
    if (!waterBuf) {
      const ab = await (await fetch('assets/river.ogg')).arrayBuffer();
      waterBuf = seamless(ctx, await ctx.decodeAudioData(ab), 1.5);
    }
    stopWater(0);
    waterGain = ctx.createGain();
    waterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    waterGain.gain.exponentialRampToValueAtTime(waterLevel(vol), ctx.currentTime + 2);
    waterSrc = ctx.createBufferSource(); waterSrc.buffer = waterBuf; waterSrc.loop = true;
    waterSrc.connect(waterGain).connect(ctx.destination); waterSrc.start();
    return true;
  } catch (e) { toast('流水聲無法播放：' + (e.message || e.name)); return false; }
}
function setWaterVol(v) { if (waterGain) waterGain.gain.setTargetAtTime(waterLevel(v), audio().currentTime, 0.1); }
function stopWater(sec = 3) {
  if (!waterSrc) return;
  const ctx = audio(), g = waterGain, s = waterSrc, now = ctx.currentTime;
  waterSrc = null; waterGain = null;
  if (sec > 0) {
    g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0, now + sec);
    s.stop(now + sec + 0.1);
  } else s.stop();
}

/* ---------- 路由 ---------- */
const routes = {
  cover: renderCover, home: renderHome, temple: renderTemple, sutra: renderSutra, chant: renderChant, sit: renderSit, copy: renderCopy, diary: renderDiary, settings: renderSettings,
  history: renderHistory, help: renderHelp,
};

/* ---------- ❓ 說明（v0.13.2）：整個 App 的使用＋維護說明。內容在 help.js，由 34 號 文件說明/ 的 .md 產生（工具/產生說明網頁.py），不要手改；
   修行歷程自己的說明在 HIST 的 help 分頁（正本 修行歷程_使用與維護說明.md） ---------- */
async function renderHelp(which) {
  setTitle('說明'); setTab('');
  if (which !== 'use' && which !== 'maint') which = (await kvGet('helpTab', 'use')) === 'maint' ? 'maint' : 'use';
  await kvSet('helpTab', which);
  const has = typeof HELP === 'object' && HELP[which];
  view.innerHTML = `
    <div class="row" style="gap:8px;margin-bottom:10px"><a class="btn" href="#home">‹ 首頁</a><span class="grow"></span><a class="btn" href="#settings">⚙ 設定</a></div>
    <div class="chips help-tabs">${[['use', '📖 使用說明'], ['maint', '🛠️ 維護說明']].map(([k, l]) => `<a class="chip ${k === which ? 'on' : ''}" href="#help/${k}">${l}</a>`).join('')}</div>
    <div class="card doc">${has ? HELP[which] : '<p>說明還沒載入，連上網路再打開一次。</p>'}</div>
    <p class="small muted" style="text-align:center">📜 我的修行歷程的說明：<a href="#history/help">修行歷程 → 說明</a><br>修行紀錄 v${esc(APP_VERSION)}</p>`;
}
async function route(keepScroll = false) {
  const [name, ...rest] = (location.hash.slice(1) || 'home').split('/');
  const fn = routes[name] || renderHome;
  const y = scrollY;
  // 等上一頁收尾存完再畫新頁（#8：例如抄經進度、日記錄音）
  if (pageCleanup) { const c = pageCleanup; pageCleanup = null; try { await c(); } catch (_) { /* 忽略 */ } }
  view.onclick = view.onchange = null; // 上一頁的點擊處理不留著（#27）
  keepAwake(false); // 需要常亮的頁面自己再要（#17）
  document.body.classList.remove('immersive');
  closeModal();
  setTab(routes[name] ? name : 'home');
  await fn(...rest.map(decodeURIComponent));
  window.scrollTo(0, keepScroll ? y : 0); // 同步後重畫時留在原來位置（#16）
}
window.addEventListener('hashchange', () => route());
$('#settingsBtn').onclick = () => { location.hash = 'settings'; };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

/* ---------- 佛像與圖片（v0.10.0，10/23 grill-me Q1～Q7）----------
   圖片版權屬法鼓山，不放進公開的程式：Justin 放在雲端硬碟「修行紀錄_私人資料／佛像及圖片」，
   App 透過 Apps Script（v3.4）下載存在這台（kv pics 清單＋pic:<檔案id>，不同步、不進備份檔），沒網路也看得到。
   檔名開頭決定用途：佛像_（封面、禮佛、打坐背景，每天輪一張）、處方籤_（心靈處方籤）、墨寶_（日記頁最上面）。 */
const BLESS_URL = 'https://bless.ddm.org.tw/index_tw.php'; // 法鼓山「心靈處方籤」（Q5，Justin 指定）
const PIC_KINDS = { '佛像': 'buddha', '處方籤': 'bless', '墨寶': 'calli' };
function picMeta(name) {
  const m = String(name).replace(/\.[^.]+$/, '').match(/^(佛像|處方籤|墨寶)[_＿：:](.+)$/); // v0.11.0：打成「：」也認得
  return m ? { kind: PIC_KINDS[m[1]], title: m[2].trim() } : null;
}
const picUrls = {};
async function picsOf(kind) { return (await kvGet('pics', [])).filter(p => p.kind === kind).sort((a, b) => a.name.localeCompare(b.name)); }
async function picURL(p) {
  if (!picUrls[p.id]) { const b = await kvGet('pic:' + p.id, null); if (!b) return ''; picUrls[p.id] = URL.createObjectURL(b); }
  return picUrls[p.id];
}
// v0.11.0（10/23 佛像二 Q1～Q9）：封面與打坐背景只輪原本 5 尊（Q2）；念經、佛號各配自己的佛像（Q3～Q6）；出處對照表（Q8）
const COVER_PICS = ['大殿三寶佛', '祈願觀音', '釋迦牟尼佛', '來迎觀音', '開山觀音'];
const ITEM_PICS = {
  dabei: ['祈願觀音'], heart: ['祈願觀音'], pumen: ['祈願觀音'], sangui: ['大殿三寶佛'], puxian: ['普賢菩薩'], jingzhong: ['普賢菩薩'],
  guanyin: ['祈願觀音', '來迎觀音', '開山觀音'], dizang: ['地藏王菩薩'], amitabha: ['阿彌陀佛'],
};
const PIC_SOURCES = { '普賢菩薩': '法鼓文化《普賢菩薩50問》', '阿彌陀佛': '《法鼓雜誌》網路版 360 期（2019.12.1）', '地藏王菩薩': '法鼓山網站' };
async function pickPic(ps) {
  if (!ps.length) return null;
  const p = ps[dayNo(todayKey()) % ps.length], url = await picURL(p);
  return url ? { ...p, url } : null;
}
/** 今天的那一張（封面、打坐背景、沒有指定佛像的經；同一天同一尊） */
async function todayPic(kind) {
  const ps = await picsOf(kind);
  if (kind !== 'buddha') return pickPic(ps);
  const cover = ps.filter(p => COVER_PICS.includes(p.title));
  return pickPic(cover.length ? cover : ps);
}
/** 某部經或某個佛號的佛像；有好幾張時每天輪一張；沒指定（或還沒下載）就用今天封面那一尊 */
async function itemPic(id) {
  const want = ITEM_PICS[id] || [];
  const ps = (await picsOf('buddha')).filter(p => want.includes(p.title)).sort((a, b) => want.indexOf(a.title) - want.indexOf(b.title));
  return (await pickPic(ps)) || todayPic('buddha');
}
const picCaption = p => {
  if (p.kind === 'calli') return `聖嚴法師墨寶〈${esc(p.title)}〉`;
  const src = PIC_SOURCES[p.title];
  return src ? `${esc(p.title)}｜圖片：${esc(src)}` : `法鼓山 ${esc(p.title)}｜圖片：法鼓山全球資訊網`;
};
/** 和雲端硬碟的圖片對一次：只下載新的或改過的；雲端拿掉的這台也拿掉。平常 6 小時最多問一次 */
async function syncPics(cfg, force) {
  if (!force && Date.now() - await kvGet('picsAt', 0) < 6 * 3600e3) return 0;
  let j;
  try { j = await syncPost(cfg, { action: 'piclist' }); }
  catch (err) {
    await kvSet('picError', /不認得的動作/.test(err.message) ? 'Apps Script 還是舊版，要更新到 v3.4 才能下載佛像' : err.message);
    return 0;
  }
  const old = await kvGet('pics', []), list = [];
  let got = 0, failed = 0;
  for (const f of j.pics || []) {
    const m = picMeta(f.name); if (!m) continue;
    const o = old.find(x => x.id === f.id);
    if (o && o.updated === f.updated && await kvGet('pic:' + f.id, null)) { list.push({ ...o, ...m }); continue; }
    try {
      const g = await syncPost(cfg, { action: 'getpic', fileId: f.id });
      const bin = Uint8Array.from(atob(g.data), c => c.charCodeAt(0));
      await kvSet('pic:' + f.id, new Blob([bin], { type: g.mime || 'image/jpeg' }));
      if (picUrls[f.id]) { URL.revokeObjectURL(picUrls[f.id]); delete picUrls[f.id]; }
      list.push({ id: f.id, name: f.name, updated: f.updated, ...m }); got++;
    } catch (_) { failed++; if (o) list.push(o); }
  }
  for (const o of old) if (!list.some(x => x.id === o.id)) await kvDel('pic:' + o.id);
  await kvSet('pics', list);
  await kvSet('picError', failed ? `有 ${failed} 張沒下載成功，下次再試` : '');
  if (!failed) await kvSet('picsAt', Date.now());
  return got;
}
/** 念經、念佛號前先禮佛（Q2 b；v0.11.0 起依經或佛號換佛像）：合掌問訊，再開始；回傳 false＝按了返回 */
async function bowFirst(id) {
  if (!settings.bowFirst) return true;
  const p = await itemPic(id);
  if (!p) return true;
  return new Promise(resolve => {
    const card = openModal(`
      <div class="bow">
        <img class="bow-img" src="${p.url}" alt="${esc(p.title)}">
        <div class="pic-cap">${picCaption(p)}</div>
        <p class="bow-text">🙏 合掌・問訊</p>
        <p class="small muted" style="margin:0 0 14px">靜下心來，再開始${id && chantItems().some(c => c.id === id) ? '念佛' : '念誦'}</p>
      </div>
      <div class="modal-actions"><button class="btn" data-a="back">返回</button><button class="btn primary" data-a="go">開始${id && chantItems().some(c => c.id === id) ? '念佛' : '念誦'}</button></div>`);
    card.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeModal(); resolve(a === 'go'); };
  });
}
const blessCard = p => `<a class="cover-card bless" href="${BLESS_URL}" target="_blank" rel="noopener">
  ${p ? `<img src="${p.url}" alt="${esc(p.title)}">` : '<span class="bless-icon">🎴</span>'}
  <span><span class="cover-label">心靈處方籤</span><b>抽一支心靈處方籤</b><span class="small muted">在祈願觀音前合掌祈願，到法鼓山網站抽籤</span></span></a>`;

/* ---------- 封面（v0.7.0，10/21 封面Q1～Q7）：每天第一次打開先看到禪坐圖、今日法語、打氣話 ---------- */
// 「問問聖嚴師父」官方網站（v0.8.2，Justin 指定）：封面與首頁各一個連結，開新分頁
const ASK_URL = 'https://ask.shengyen.org/';
const askLink = cls => `<a class="${cls}" href="${ASK_URL}" target="_blank" rel="noopener">💬 問問聖嚴師父</a>`;
// 封面金剛經名言（v0.8.0，Q5～Q7：四句每天輪一句；用 Justin 給的常見寫法）
const DIAMOND_LINES = ['應無所住，而生其心。', '凡所有相，皆是虛妄。', '一切有為法，如夢幻泡影，如露亦如電，應作如是觀。', '過去心不可得，現在心不可得，未來心不可得。'];
const dayNo = k => { const [y, m, d] = k.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
function dailyQuote() {
  const qs = window.DAILY_QUOTES || [];
  return qs.length ? qs[dayNo(todayKey()) % qs.length] : '';
}

/** 修行統計：連續天數、累積天數、今天做了沒、這個月打坐、各種累積（打氣話用） */
async function practiceStats() {
  const [logsAll, diaryAll] = await Promise.all([dbAll('logs'), dbAll('diary')]);
  const logs = logsAll.filter(counted), diary = diaryAll.filter(counted);
  const days = new Set([...logs, ...diary].map(r => dayKey(r.at)));
  const today = todayKey();
  let streak = 0, k = days.has(today) ? today : shiftDay(today, -1);
  while (days.has(k)) { streak++; k = shiftDay(k, -1); }
  const month = today.slice(0, 7);
  let sitMonth = 0; const tot = {};
  logs.forEach(l => {
    if (l.type === 'sit') { if (dayKey(l.at).startsWith(month)) sitMonth += l.minutes || 0; return; }
    tot[l.itemId] = (tot[l.itemId] || 0) + (l.count || 0);
  });
  const thanks = diary.reduce((n, d) => n + (d.thanks?.length || 0), 0);
  return { streak, total: days.size, todayDone: days.has(today), sitMonth, tot, thanks };
}

// 打氣話（小輝寫；Q6：平常像好朋友，里程碑那天用「隨喜讚歎」）。{n} 連續天數、{t} 累積天數、{nick} 小名、{fa} 法名
const CHEERS = {
  start: [
    '{nick}，修行日誌的第一頁，從今天開始。一炷香、一遍心經都好 🙏',
    '萬事起頭難，但你已經打開這本日誌了。今天，先坐五分鐘吧。',
    '千里之行，始於足下。{fa}，第一步就是今天。',
  ],
  back: [
    '歡迎回來，{nick}。中間停了幾天沒關係——面對它、接受它、處理它、放下它，今天重新開始就好。',
    '你已經累積了 {t} 天，這些功夫都不會白費。今天再接上就好 🙏',
    '停下來不是退步，是休息。今天回到蒲團上，就是精進。',
    '累積 {t} 天的你，一定知道：重新開始的那一天最踏實。',
  ],
  t1: ['第 {n} 天，好的開始！{nick}，今天也照自己的步調來。', '連續 {n} 天了，慢慢來，比較快。', '今天的你，比昨天多了一點定力 🙏', '每天一點點，就是最好的修行。'],
  t2: ['連續 {n} 天了，{nick}，節奏出來了喔！', '第 {n} 天，不知不覺已經有習慣的樣子了。', '{n} 天不間斷，這份穩定，就是功夫。', '再撐一下就滿一週了，加油！'],
  t3: ['連續 {n} 天！{nick}，你已經是會照顧自己身心的人了。', '第 {n} 天，忙碌的日子裡還能坐下來，很不簡單。', '{n} 天了，修行不在多，在每天都有。', '累積 {t} 天、連續 {n} 天，穩穩的，很好。'],
  t4: ['連續 {n} 天，習慣已經長出根了 🌱', '{nick}，第 {n} 天。家人一定也感受得到你的安定。', '{n} 天的精進，像水滴穿石，看不見，但一直在。', '累積 {t} 天了，回頭翻翻日記，會看到自己的變化。'],
  t5: ['{fa}師兄，連續 {n} 天，隨喜讚歎 🙏', '第 {n} 天，修行已經是生活的一部分了。', '連續 {n} 天，這份恆心，值得給自己一個微笑。', '{n} 天了，{nick}，也記得好好休息，鬆而不懈。'],
  t6: ['{fa}師兄，連續精進 {n} 天，隨喜讚歎 🙏', '第 {n} 天。{nick}，這條路你已經走得很穩了。', '累積 {t} 天，一步一步，都算數。', '連續 {n} 天，願這份安定，也帶給身邊的人。'],
};
const STREAK_MILESTONES = {
  3: '連續 3 天！{fa}，好的開始是成功的一半 🙏',
  7: '滿一週了！{fa}師兄，精進第 7 天，隨喜讚歎 🙏',
  21: '連續 21 天，習慣養成了！{fa}師兄，隨喜讚歎 🙏',
  30: '連續一個月！{fa}師兄，三十天的堅持，隨喜讚歎 🙏',
  49: '四十九天，七七圓滿。{fa}師兄，隨喜讚歎 🙏',
  100: '百日精進！{fa}師兄，一百天不間斷，隨喜讚歎 🙏',
  108: '一百零八天，像一串念珠圓滿。{fa}師兄，隨喜讚歎 🙏',
  365: '整整一年！{fa}師兄，三百六十五天的修行，隨喜讚歎 🙏',
};
const TOTAL_MILESTONES = [10, 50, 100, 200, 300, 500, 1000];

function cheerFor(st) {
  const i = dayNo(todayKey());
  const pick = arr => arr[i % arr.length];
  let msg;
  if (!st.total) msg = pick(CHEERS.start);
  else if (!st.streak) msg = pick(CHEERS.back);
  else if (st.todayDone && STREAK_MILESTONES[st.streak]) msg = STREAK_MILESTONES[st.streak];
  else if (st.todayDone && TOTAL_MILESTONES.includes(st.total)) msg = '累積修行 {t} 天！{fa}師兄，點點滴滴都是功德 🙏';
  else {
    const n = st.streak;
    msg = pick(n <= 2 ? CHEERS.t1 : n <= 6 ? CHEERS.t2 : n <= 20 ? CHEERS.t3 : n <= 48 ? CHEERS.t4 : n <= 99 ? CHEERS.t5 : CHEERS.t6);
  }
  const nick = settings.nickName || settings.dharmaName || '', fa = settings.dharmaName || settings.nickName || '';
  // 還沒填名字時，連同後面的「師兄」「，」一起拿掉，不會變成「，修行日誌…」
  if (!nick) msg = msg.replace(/\{nick\}，?/g, '');
  if (!fa) msg = msg.replace(/\{fa\}(師兄)?，?/g, '');
  return msg.replace(/\{n\}/g, st.streak).replace(/\{t\}/g, st.total).replace(/\{nick\}/g, nick).replace(/\{fa\}/g, fa).replace(/^[，、\s]+/, '');
}
/** 具體的成果（每天輪一項有數字的） */
function cheerFact(st) {
  const facts = [];
  if (st.sitMonth) facts.push(`🧘 這個月打坐共 ${fmtMinutes(st.sitMonth)}`);
  if (st.thanks) facts.push(`🙏 已經記錄了 ${fmtNum(st.thanks)} 件感恩的事`);
  if (st.tot.set) facts.push(`📿 完整功課已做 ${fmtNum(st.tot.set)} 次`);
  COPY_SUTRAS.forEach(c => { const n = st.tot['copy:' + c.id]; if (n) facts.push(`🖌️ ${c.name}已抄 ${fmtNum(n)} 遍`); });
  ['heart', 'dabei', 'pumen'].forEach(id => { const n = st.tot[id]; if (n) facts.push(`📖 ${findItem(id).name}已念 ${fmtNum(n)} 遍`); });
  chantItems().forEach(c => { const n = st.tot[c.id]; if (n) facts.push(`🙏 ${c.name}已念 ${fmtNum(n)} 聲`); });
  return facts.length ? facts[dayNo(todayKey()) % facts.length] : '';
}

async function renderCover() {
  setTitle('修行紀錄'); setTab('');
  document.body.classList.add('immersive');
  await kvSet('coverDay', todayKey()); // 這台今天看過封面了（不同步）
  const st = await practiceStats();
  const q = dailyQuote(), fact = cheerFact(st);
  const bp = await todayPic('buddha'), bl = (await picsOf('bless'))[0];
  const blp = bl ? { ...bl, url: await picURL(bl) } : null;
  view.innerHTML = `
    <div class="cover">
      ${bp ? `<div class="cover-figure"><img class="cover-buddha" src="${bp.url}" alt="${esc(bp.title)}"><div class="cover-seat"><div class="pic-cap">${picCaption(bp)}</div><img class="cover-ahui" src="ahui-sit.webp?v=${APP_VERSION}" alt="阿輝在佛菩薩前打坐"></div></div>` : `<img class="cover-art ahui" src="ahui-sit.webp?v=${APP_VERSION}" alt="阿輝在蒲團上打坐">`}
      <h1 class="cover-name">${esc(settings.myName || '我')}的修行日誌</h1>
      <div class="cover-date">${fmtDay(todayKey())}・${st.streak ? `連續 ${st.streak} 天・` : ''}累積 ${st.total} 天${st.todayDone ? '・今天已修行 ✓' : ''}</div>
      <a class="btn big cover-temple" href="#temple">🌿 今天累了？來小寺待一分鐘</a>
      ${askLink('btn big cover-ask')}
      ${blessCard(blp?.url ? blp : null)}
      <div class="cover-card diamond"><div class="cover-label">金剛經</div><p class="cover-quote">${esc(DIAMOND_LINES[dayNo(todayKey()) % DIAMOND_LINES.length])}</p><div class="cover-src">——《金剛般若波羅蜜經》</div></div>
      ${q ? `<div class="cover-card"><div class="cover-label">今日法語</div><p class="cover-quote">${esc(q).replace(/\n/g, '<br>')}</p><div class="cover-src">—— 摘自《聖嚴法師108自在語》</div></div>` : ''}
      <div class="cover-card cheer"><p>${esc(cheerFor(st))}</p>${fact ? `<div class="cover-fact">${esc(fact)}</div>` : ''}</div>
      <button class="btn primary big cover-enter" data-a="enter">進入修行紀錄 🙏</button>
    </div>`;
  view.onclick = e => { if (e.target.closest('[data-a="enter"]')) location.hash = 'home'; };
}

/* ---------- 一分鐘小寺（v0.12.0）：沒有目標、沒有計時數字，待著就好；合掌問訊才算今天來過 ---------- */
const TEMPLE_FOUR = '面對它・接受它・處理它・放下它';
async function renderTemple() {
  setTitle('一分鐘小寺');
  document.body.classList.add('immersive');
  keepAwake(true);
  const p = Object.assign({ water: true, vol: 35 }, await kvGet('templePrefs', {}));
  const sitting = !!(await kvGet('sitRun', null)); // 打坐進行中：不碰打坐的水聲
  const pic = await todayPic('buddha');
  const started = Date.now();
  let waterMine = false, bowed = false;
  const waterLabel = () => `🌊 水聲${p.water ? '開' : '關'}`;
  view.innerHTML = `
    <div class="temple">
      <div class="bar">
        <button class="btn" data-a="leave">‹ 離開</button>
        ${sitting ? '' : `<button class="btn" data-a="water" id="templeWater" aria-pressed="${p.water}">${waterLabel()}</button>`}
      </div>
      <div class="temple-main" id="templeMain">
        ${pic ? `<div class="temple-figure"><img class="temple-img" src="${pic.url}" alt="${esc(pic.title)}"><div class="temple-seat"><div class="pic-cap">${picCaption(pic)}</div><img class="temple-ahui" src="ahui.webp?v=${APP_VERSION}" alt="阿輝站在佛菩薩前，仰望合十"></div></div>` : `<img class="temple-img monk" src="ahui.webp?v=${APP_VERSION}" alt="阿輝仰望合十">`}
        <p class="temple-line" id="templeLine">不用做什麼，待著就好。</p>
      </div>
      <button class="btn primary big" data-a="bow" id="templeBtn">🙏 合掌問訊</button>
    </div>`;
  const bellT = setTimeout(() => {
    bells(1);
    const el = $('#templeLine'); if (el) el.textContent = '一分鐘到了。想再待一下也可以。';
  }, 60000);
  pageCleanup = () => { clearTimeout(bellT); if (waterMine) stopWater(1.5); };
  view.onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'leave' || a === 'home') { location.hash = 'home'; return; }
    if (a === 'water') {
      p.water = !p.water; await kvSet('templePrefs', p);
      if (p.water) waterMine = await startWater(p.vol); else { stopWater(1.5); waterMine = false; }
      $('#templeWater').textContent = waterLabel(); $('#templeWater').setAttribute('aria-pressed', p.water);
      return;
    }
    if (a === 'bow') {
      if (bowed) return; // 連按兩下只記一次
      bowed = true; clearTimeout(bellT);
      await saveRec('logs', { id: uid(), type: 'temple', itemId: TEMPLE_ITEM.id, name: TEMPLE_ITEM.name, unit: TEMPLE_ITEM.unit, count: 1, seconds: Math.round((Date.now() - started) / 1000), at: new Date().toISOString() });
      const qs = window.DAILY_QUOTES || [], q = qs.length ? qs[Math.floor(Math.random() * qs.length)] : '';
      $('#templeMain').innerHTML = `<div class="temple-end">
        <p class="temple-bow">🙏 今天來過了</p>
        ${q ? `<p class="cover-quote">${esc(q).replace(/\n/g, '<br>')}</p><div class="cover-src">—— 摘自《聖嚴法師108自在語》</div>` : ''}
        <p class="temple-four">${TEMPLE_FOUR}</p></div>`;
      const b = $('#templeBtn'); b.dataset.a = 'home'; b.textContent = '回到修行紀錄';
    }
  };
  if (p.water && !sitting) waterMine = await startWater(p.vol);
}

/* ---------- 首頁 ---------- */
let selectedDay = null;
async function renderHome() {
  setTitle('修行紀錄');
  const [logsAll, diaryAll] = await Promise.all([dbAll('logs'), dbAll('diary')]);
  const logs = logsAll.filter(counted), diary = diaryAll.filter(counted);
  const today = todayKey();

  // 每天有幾筆紀錄
  const perDay = {};
  [...logs, ...diary].forEach(r => { const k = dayKey(r.at); perDay[k] = (perDay[k] || 0) + 1; });

  // 連續天數：今天還沒做也不算斷，從昨天往回數
  let streak = 0, k = perDay[today] ? today : shiftDay(today, -1);
  while (perDay[k]) { streak++; k = shiftDay(k, -1); }

  // 累積
  const tot = {};
  let sitMin = 0;
  logs.forEach(l => {
    if (l.type === 'sit') sitMin += l.minutes || 0;
    else tot[l.itemId] = (tot[l.itemId] || 0) + (l.count || 0);
  });
  const totalLines = [SET_ITEM, TEMPLE_ITEM, ...allSutraItems(), ...COPY_ITEMS, ...chantItems()].filter(i => tot[i.id]).map(i =>
    `<div class="stat"><b>${fmtNum(tot[i.id])}</b><span>${esc(i.name)}（${esc(i.unit)}）${i.unit === '聲' && tot[i.id] >= BEADS ? `・${Math.floor(tot[i.id] / BEADS)} 串` : ''}</span></div>`).join('');

  const whoN = {};
  logs.forEach(l => (l.dedicatedTo || []).forEach(w => { whoN[w] = (whoN[w] || 0) + 1; }));
  const whoLines = Object.entries(whoN).sort((a, b) => b[1] - a[1]).map(([w, c]) => `<span class="tag" style="font-size:.9rem">${esc(w)} ${fmtNum(c)} 次</span>`).join('');

  const copyProg = [];
  for (const c of COPY_SUTRAS) { const r = await getCopyRun(c.id); if (r.pendingDed) copyProg.push(`${c.name} 抄完了、等迴向`); else if (copyStarted(r)) copyProg.push(`${c.name} 第 ${Math.min(r.page + 1, copyCells(c).length)}/${copyCells(c).length} 頁`); }
  const testing = !settings.startDate
    ? `<div class="banner">🧪 目前是<b>測試期間</b>：三段全部做完後，到設定填「正式啟用日」，累積就從那天算起。</div>` : '';

  view.innerHTML = `
    <div class="row" style="justify-content:flex-end;gap:14px;margin:-6px 0 6px">${askLink('link-btn')}<a class="link-btn" href="${BLESS_URL}" target="_blank" rel="noopener">🎴 心靈處方籤</a><button class="link-btn" onclick="location.hash='cover'">🪷 回封面</button><a class="link-btn" href="#help">❓ 說明</a></div>
    ${testing}
    <div class="card">
      <h2>今天 ${fmtDay(today)}</h2>
      ${daySummary(today, logs, diary) || '<p class="muted" style="margin:0">今天還沒有紀錄。從下面選一項功課開始吧 🙏</p>'}
      <a class="btn big home-temple" href="#temple">🌿 一分鐘小寺</a>
    </div>
    ${await histHomeCard()}
    <div class="card">
      <h2>累積</h2>
      <div class="stats">
        <div class="stat"><b>${streak}</b><span>連續修行（天）</span></div>
        <div class="stat"><b>${fmtMinutes(sitMin)}</b><span>打坐</span></div>
        ${totalLines}
        <div class="stat"><b>${diary.length}</b><span>日記（篇）</span></div>
        <div class="stat"><b>${fmtNum(diary.reduce((n, d) => n + (d.thanks?.length || 0), 0))}</b><span>感恩（件）</span></div>
      </div>
      ${copyProg.length ? `<p class="small muted" style="margin:10px 0 0">🖌️ 抄經進行中：${copyProg.join('、')}</p>` : ''}
    </div>
    ${whoLines ? `<div class="card"><h2>迴向給誰</h2><div class="chips">${whoLines}</div></div>` : ''}
    <div class="card">
      <h2>修行日曆（點一天看紀錄）</h2>
      <div class="heat" id="heat"></div>
      <div id="dayDetail" class="small" style="margin-top:10px"></div>
    </div>
    <p class="small muted" id="homeSync" style="text-align:center"></p>`;
  kvGet('sync', {}).then(async cfg => {
    const el = $('#homeSync'); if (!el) return;
    const n = await pendingCount();
    el.textContent = !cfg.url ? '☁️ 雲端同步尚未設定（⚙ 設定）'
      : cfg.lastError ? `⚠️ 同步失敗：${cfg.lastError}（待同步 ${n} 筆）`
      : `☁️ ${cfg.lastAt ? '上次同步 ' + fmtTime(cfg.lastAt) : '還沒同步過'}${n ? `・待同步 ${n} 筆` : ''}`;
  });

  // 熱度圖：直欄是一週（日→六），週數依螢幕寬度（平板會多顯示幾週）
  const heat = $('#heat');
  const weeks = Math.max(10, Math.min(53, Math.floor((heat.clientWidth + 3) / 18)));
  const [y, m, d] = today.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const start = shiftDay(today, -(weeks - 1) * 7 - dow);
  for (let i = 0; i < weeks * 7; i++) {
    const key = shiftDay(start, i), n = perDay[key] || 0;
    const b = document.createElement('button');
    b.className = key > today ? 'future' : n >= 5 ? 'l4' : n >= 3 ? 'l3' : n === 2 ? 'l2' : n === 1 ? 'l1' : '';
    b.title = `${key}：${n} 筆`; b.dataset.day = key;
    b.setAttribute('aria-label', `${fmtDay(key)}，${n} 筆紀錄`);
    heat.appendChild(b);
  }
  heat.scrollLeft = heat.scrollWidth;
  const showDay = key => {
    selectedDay = key;
    $$('#heat button').forEach(b => b.classList.toggle('sel', b.dataset.day === key));
    $('#dayDetail').innerHTML = `<b>${fmtDay(key)}</b><br>${daySummary(key, logs, diary) || '<span class="muted">這天沒有紀錄</span>'}`;
  };
  heat.onclick = e => { const b = e.target.closest('button[data-day]'); if (b && !b.classList.contains('future')) showDay(b.dataset.day); };
  if (selectedDay) showDay(selectedDay);
}

function daySummary(key, logs, diary) {
  const ls = logs.filter(l => dayKey(l.at) === key);
  const ds = diary.filter(r => dayKey(r.at) === key);
  if (!ls.length && !ds.length) return '';
  const agg = {};
  let sit = 0, sitN = 0;
  ls.forEach(l => {
    if (l.type === 'sit') { sit += l.minutes || 0; sitN++; return; }
    const it = findItem(l.itemId) || { name: l.name, unit: l.unit || '' };
    const a = agg[l.itemId] || (agg[l.itemId] = { name: it.name, unit: it.unit, n: 0 });
    a.n += l.count || 0;
  });
  const parts = Object.values(agg).map(a => `${esc(a.name)} ${fmtNum(a.n)} ${esc(a.unit)}`);
  if (sitN) parts.push(`打坐 ${sitN} 次、共 ${fmtMinutes(sit)}`);
  if (ds.length) parts.push(`日記 ${ds.length} 篇`);
  const thx = ds.reduce((n, d) => n + (d.thanks?.length || 0), 0);
  if (thx) parts.push(`感恩 ${thx} 件`);
  const who = [...new Set(ls.flatMap(l => l.dedicatedTo || []))];
  if (who.length) parts.push(`🙏 迴向給 ${who.map(esc).join('、')}`);
  return `<div class="chips" style="margin-top:4px">${parts.map(p => `<span class="tag" style="font-size:.9rem">${p}</span>`).join('')}</div>`;
}

/* ---------- 我的修行歷程（v0.13.0，11/15：把 14 號聖嚴書院及修行閱讀筆記放進來）----------
   資料是私人的（筆記、作業、證書、照片），不放進公開的程式：14 號的「產生App歷程資料.py」把 歷程資料.json、
   圖片_NN.json 放進雲端硬碟「修行紀錄_私人資料／修行歷程」，App 透過 Apps Script（v3.5）下載存在這台
   （kv hist＋himg:<名稱>，不同步、不進備份檔），之後沒網路也看得到。筆記與作業 100% 照原文。 */
const HIST_TABS = [['overview', '總覽'], ['timeline', '時間軸'], ['notes', '筆記'], ['homework', '作業'], ['canxue', '參學'], ['certs', '證書'], ['photos', '照片'], ['help', '說明']];
const histUrls = {};
let histBusy = null;
async function himgURL(name) {
  if (!name) return '';
  if (!histUrls[name]) { const b = await kvGet('himg:' + name, null); if (!b) return ''; histUrls[name] = URL.createObjectURL(b); }
  return histUrls[name];
}
/** 和雲端硬碟「修行歷程」對一次：只下載新的或改過的檔；雲端拿掉的檔，這台也拿掉它的圖片 */
function syncHistory(force, onStep) {
  if (histBusy) return histBusy;
  histBusy = (async () => {
    const cfg = await kvGet('sync', {});
    if (!cfg.url || !cfg.pass) { await kvSet('histError', '還沒設定雲端同步（⚙ 設定 → 雲端同步），設定好才能下載修行歷程'); return 0; }
    if (!navigator.onLine) { await kvSet('histError', '沒有網路，有網路時再下載'); return 0; }
    if (!force && Date.now() - await kvGet('histAt', 0) < 6 * 3600e3 && await kvGet('hist', null)) return 0;
    let j;
    try { j = await syncPost(cfg, { action: 'histlist' }); }
    catch (err) {
      await kvSet('histError', /不認得的動作/.test(err.message) ? 'Apps Script 還是舊版，要更新到 v3.5 才能下載修行歷程' : err.message);
      return 0;
    }
    const newest = {}; // 同名的檔只留最新那一個（雲端硬碟偶爾會有兩個同名檔）
    for (const f of j.files || []) if (/^(歷程資料|圖片_\d+)\.json$/.test(f.name) && (!newest[f.name] || f.updated > newest[f.name].updated)) newest[f.name] = f;
    const files = Object.values(newest).sort((a, b) => a.name.localeCompare(b.name));
    if (!files.some(f => f.name === '歷程資料.json')) { await kvSet('histError', '雲端硬碟「修行歷程」資料夾裡還沒有歷程資料，請小輝放進去'); return 0; }
    const old = await kvGet('histFiles', []), list = [];
    let got = 0, failed = 0, n = 0;
    for (const f of files) {
      n++;
      const o = old.find(x => x.id === f.id);
      if (force !== 'all' && o && o.updated === f.updated && (f.name !== '歷程資料.json' || await kvGet('hist', null))) { list.push(o); continue; }
      onStep?.(`下載中 ${n}/${files.length}…`);
      try {
        const g = await syncPost(cfg, { action: 'gethist', fileId: f.id });
        const obj = JSON.parse(g.text);
        const rec = { id: f.id, name: f.name, updated: f.updated, imgs: [] };
        if (f.name === '歷程資料.json') await kvSet('hist', obj);
        else {
          for (const [name, b64] of Object.entries(obj.images || {})) {
            const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
            await kvSet('himg:' + name, new Blob([bin], { type: obj.mime || 'image/webp' }));
            if (histUrls[name]) { URL.revokeObjectURL(histUrls[name]); delete histUrls[name]; }
            rec.imgs.push(name);
          }
        }
        list.push(rec); got++;
      } catch (_) {
        failed++;
        const keep = o || old.find(x => x.name === f.name); // 雲端換了新檔（id 變了）但沒下載成功：先留舊的圖
        if (keep) list.push(keep);
      }
    }
    // 最後才清：只刪「現在所有檔都沒用到」的圖（圖換包、重新產生換 id 都不會誤刪）
    const inUse = new Set(list.flatMap(x => x.imgs || []));
    for (const o of old) for (const name of o.imgs || []) if (!inUse.has(name)) { await kvDel('himg:' + name); if (histUrls[name]) { URL.revokeObjectURL(histUrls[name]); delete histUrls[name]; } }
    await kvSet('histFiles', list);
    await kvSet('histError', failed ? `有 ${failed} 個檔沒下載成功，下次再試` : '');
    if (!failed) await kvSet('histAt', Date.now());
    return got;
  })().finally(() => { histBusy = null; });
  return histBusy;
}
async function histHomeCard() {
  const h = await kvGet('hist', null), c = h?.counts;
  return `<a class="card hist-card" href="#history">
    <span class="hist-card-icon">📜</span>
    <span class="hist-card-main"><b>我的修行歷程</b>
      <span class="small muted">${c ? `聖嚴書院三年・修行閱讀筆記 ${c.notes} 篇・作業 ${c.homework} 篇・證書 ${c.certs} 張・照片 ${c.photos} 張` : '聖嚴書院三年、修行閱讀筆記、作業、法鼓山參學、證書與照片'}</span></span>
    <span class="hist-card-go">›</span></a>`;
}
const histRich = s => esc(s).replace(/\[\[BR\]\]|\n/g, '<br>').replace(/\[\[B\]\]/g, '<b>').replace(/\[\[\/B\]\]/g, '</b>');
const histPara = s => esc(s).replace(/\n/g, '<br>');
async function renderHistory(sub = 'overview', a, b) {
  setTitle('我的修行歷程');
  const h = await kvGet('hist', null);
  const err = await kvGet('histError', '');
  const tabs = `<nav class="hist-tabs" aria-label="修行歷程分頁">${HIST_TABS.map(([id, name]) =>
    `<a href="#history/${id}" class="${id === sub || ((sub === 'note' || sub === 'howto') && id === 'notes') || (sub === 'hw' && id === 'homework') ? 'on' : ''}">${name}</a>`).join('')}</nav>`;
  if (!h) {
    view.innerHTML = `${tabs}<div class="card"><h2>📜 我的修行歷程</h2>
      <p>聖嚴書院三年的作業、修行閱讀筆記、法鼓山參學、證書與照片，第一次要從雲端硬碟下載（約 13 MB，之後沒網路也看得到）。</p>
      <p class="small muted" id="histMsg">${esc(err)}</p>
      <button class="btn primary big" data-a="dl">⬇️ 下載修行歷程</button></div>`;
    view.onclick = async e => {
      if (!e.target.closest('[data-a="dl"]')) return;
      const btn = e.target.closest('button'); btn.disabled = true;
      await syncHistory(true, s => { const m = $('#histMsg'); if (m) m.textContent = s; });
      if (await kvGet('hist', null)) { if (location.hash.startsWith('#history')) route(); } else { const m = $('#histMsg'); if (m) m.textContent = await kvGet('histError', '下載失敗'); btn.disabled = false; }
    };
    if (!err) $('[data-a="dl"]').click(); // 第一次進來直接下載
    return;
  }
  syncHistory(false).then(got => { if (got && location.hash.startsWith('#history')) route(true); }); // 背景看雲端有沒有新版
  const fb = await fontButtons();
  let html = '';
  if (sub === 'note') html = await histNote(h, Number(a), fb);
  else if (sub === 'hw') html = await histHw(h, Number(a), Number(b), fb);
  else html = await (HIST_PAGES[sub] || HIST_PAGES.overview)(h);
  view.innerHTML = tabs + html;
  let fs = fb.size;
  view.onclick = async e => {
    const f = e.target.closest('[data-fs]');
    if (f) { fs = Math.min(36, Math.max(14, fs + Number(f.dataset.fs))); const t = $('#htext'); if (t) t.style.fontSize = fs + 'px'; kvSet('fontSize', fs); return; }
    const j = e.target.closest('[data-jump]');
    if (j) { e.preventDefault(); document.getElementById(j.dataset.jump)?.scrollIntoView(); return; }
    const im = e.target.closest('[data-img]');
    if (im) { histLightbox(im.dataset.group ? [...view.querySelectorAll(`[data-group="${im.dataset.group}"]`)].map(x => x.dataset.img) : [im.dataset.img], im.dataset.img, im.dataset.cap); return; }
    if (e.target.closest('[data-a="refresh"]')) { toast('正在檢查雲端有沒有新版…'); const got = await syncHistory(true); toast(got ? `已更新 ${got} 個檔` : (await kvGet('histError', '') || '已經是最新的')); route(true); }
  };
  $$('.hist-tabs a.on').forEach(x => x.scrollIntoView({ inline: 'center', block: 'nearest' }));
  await histFillImgs();
}
/** 圖片先放名稱，畫好頁面再一張張換成這台存的圖（沒下載到的顯示「圖片還沒下載」） */
async function histFillImgs() {
  for (const el of $$('img[data-himg]')) {
    const u = await himgURL(el.dataset.himg);
    if (u) el.src = u; else el.replaceWith(Object.assign(document.createElement('div'), { className: 'hist-noimg small muted', textContent: '圖片還沒下載' }));
  }
}
const himg = (name, cap, group, cls = '') => `<button class="hist-img ${cls}" data-img="${esc(name)}" data-cap="${esc(cap || '')}"${group ? ` data-group="${esc(group)}"` : ''}><img data-himg="${esc(name)}" alt="${esc(cap || '')}" loading="lazy"></button>`;
async function histLightbox(list, cur, cap) {
  let i = Math.max(0, list.indexOf(cur));
  const caps = Object.fromEntries([...view.querySelectorAll('[data-img]')].map(x => [x.dataset.img, x.dataset.cap]));
  const card = openModal(`<div class="hist-lb"><img id="lbImg" alt=""><div class="small muted" id="lbCap"></div></div>
    <div class="modal-actions">${list.length > 1 ? '<button class="btn" data-a="prev">‹ 上一張</button>' : ''}<button class="btn" data-a="close">關閉</button>${list.length > 1 ? '<button class="btn" data-a="next">下一張 ›</button>' : ''}</div>`);
  card.classList.add('hist-lb-card');
  const show = async () => { $('#lbImg').src = await himgURL(list[i]); $('#lbCap').textContent = `${caps[list[i]] || cap || ''}${list.length > 1 ? `（${i + 1}／${list.length}）` : ''}`; };
  card.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') { closeModal(); return; }
    i = (i + (a === 'next' ? 1 : -1) + list.length) % list.length; show();
  };
  await show();
}
const HIST_PAGES = {
  async overview(h) {
    const c = h.counts, ov = h.overview;
    return `
      <div class="card"><h2>修行旅程</h2>
        <div class="stats">
          <div class="stat"><b>3</b><span>聖嚴書院（年）</span></div>
          <div class="stat"><b>${c.homework}</b><span>書院作業（篇）</span></div>
          <div class="stat"><b>${c.notes}</b><span>修行閱讀筆記（篇）</span></div>
          <div class="stat"><b>${c.certs}</b><span>證書（張）</span></div>
        </div></div>
      <div class="card"><h2>三大階段</h2>${ov.phases.map(p => `<div class="hist-phase"><b>${esc(p.title)}</b><p>${histPara(p.body)}</p></div>`).join('')}</div>
      <div class="card"><h2>重要里程碑</h2><ul class="hist-ms">${ov.milestones.map(m => `<li><b>${esc(m.date)}</b> ${esc(m.text)}</li>`).join('')}</ul></div>
      <div class="card"><h2>核心修行精神</h2>${ov.quotes.map(q => `<blockquote class="hist-quote"><div class="small muted">${esc(q.label)}</div>${esc(q.text)}</blockquote>`).join('')}</div>
      <div class="card"><h2>核心佛法</h2><div class="hist-concepts">${h.concepts.map(x => `<div class="hist-concept"><b>${esc(x.title)}</b><p>${esc(x.desc)}</p><span class="small muted">${esc(x.from)}</span></div>`).join('')}</div></div>
      <div class="card"><h2>閱讀書目</h2>${h.books.map(g => `<h3 class="hist-h3">${esc(g.group)}</h3><ul class="hist-books">${g.items.map(b => `<li><b>${esc(b.title)}</b> <span class="small muted">${esc(b.author)}</span></li>`).join('')}</ul>`).join('')}</div>
      <p style="text-align:center"><a class="btn" href="#history/howto">✍️ 怎麼新增筆記</a></p>
      <p class="small muted" style="text-align:center">資料整理：${esc(h.builtAt)}（14.聖嚴書院及修行閱讀筆記）・<button class="link-btn" data-a="refresh">檢查雲端有沒有新版</button></p>`;
  },
  /** ❓ 說明（v0.13.1）：使用＋維護。正本是 34 號 修行歷程_使用與維護說明.md，改一邊要改另一邊；不寫網址、密語、文件 ID（程式是公開的） */
  async help(h) {
    const tbl = (head, rows) => `<div class="hist-help-tbl"><table><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
    const ul = items => `<ul class="hist-howto">${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
    return `<div class="card hist-help-toc"><h2>❓ 使用與維護說明</h2>
        <p class="small muted">App v${esc(APP_VERSION)}・資料整理 ${esc(h.builtAt)}</p>
        <p><a href="#history/help" data-jump="use">一、使用說明</a>　<a href="#history/help" data-jump="keep">二、維護說明</a>　<a href="#history/help" data-jump="msg">畫面上出現……</a></p></div>
      <h2 class="hist-help-h" id="use">一、使用說明</h2>
      <div class="card"><h2>打開</h2>${ul([
        '首頁「今天」下面的大卡片「📜 我的修行歷程」。',
        '第一次會自動下載約 13 MB（建議 Wi-Fi），之後沒網路也看得到。',
        '要先設定雲端同步（⚙ 設定 → 雲端同步：網址、密語），跟修行紀錄同步用的是同一組。'])}</div>
      <div class="card"><h2>八個分頁</h2>${tbl(['分頁', '內容'], [
        ['總覽', '修行旅程數字、三大階段、里程碑、核心修行精神、核心佛法、閱讀書目'],
        ['時間軸', '一路走來的修行事件，依年份排'],
        ['筆記', '修行閱讀筆記全文（最上面有「✍️ 怎麼新增筆記」）'],
        ['作業', '聖嚴書院六學期作業全文'],
        ['參學', '法鼓山參學義工的歷程與日記'],
        ['證書', '受五戒、菩薩戒、上課證書、法鼓山'],
        ['照片', '每個活動的精選照片'],
        ['說明', '這一頁']])}</div>
      <div class="card"><h2>怎麼看</h2>${ul([
        '筆記、作業點進去是全文：用 A−／A＋ 調字大小（跟念經共用），下面「上一篇／下一篇」。',
        '照片、證書：點一下放大，「上一張／下一張」翻同一本。',
        '全部照片（約 1,700 張）和影片在電腦 14 號資料夾，App 只放精選。'])}</div>
      <div class="card"><h2>更新</h2>${ul([
        '打開修行歷程時，每 6 小時會自動看一次雲端有沒有新版，只下載有變的檔。',
        '想馬上看：總覽最下面「檢查雲端有沒有新版」。'])}</div>
      <div class="card"><h2>新增修行筆記</h2>${ul([
        '寫在 Google 文件「修行筆記草稿」，回筆電跟小輝說「<b>新增修行筆記</b>」。',
        '<a href="#history/howto">✍️ 看詳細步驟、打開草稿 ›</a>'])}</div>
      <div class="card"><h2>換手機、清瀏覽資料</h2>${ul([
        '修行歷程的資料存在這台，不在「匯出備份」裡；正本在雲端，不怕丟。',
        '清了瀏覽資料或換手機：先在設定填回雲端同步，再打開修行歷程就會重新下載。'])}</div>
      <h2 class="hist-help-h" id="keep">二、維護說明</h2>
      <p class="small muted">小輝照做；阿輝知道大概就好。</p>
      <div class="card"><h2>資料怎麼流</h2><ol class="hist-howto">
        <li><b>正本</b>：電腦 14 號資料夾的四個網頁（主視覺化、作業集、證書集、照片集）和原始照片。</li>
        <li><b>轉換</b>：14 號「程式/產生App歷程資料.py」→ 歷程資料.json（文字）＋圖片_01～06.json（證書與精選照片）；精選哪幾張在「程式/精選照片.json」。</li>
        <li><b>放雲端</b>：放到雲端硬碟「修行紀錄_私人資料／修行歷程」；只覆蓋有變的檔，舊檔留在「舊版本」。</li>
        <li><b>讀取</b>：Apps Script「修行紀錄-同步」v3.5 的 histlist、gethist，只讀、不排隊。</li>
        <li><b>App</b>：存在這台，不同步、不進備份檔。</li></ol></div>
      <div class="card"><h2>口令（在筆電跟小輝說）</h2>${tbl(['說', '小輝做什麼'], [
        ['新增修行筆記', '讀草稿 → 列給你確認 → 照原文加進 14 號 → 更新修行歷程'],
        ['更新修行歷程', '在 14 號跑產生程式並放上雲端'],
        ['換照片', '例：「鈔經日記換成第 5、9 張」→ 改精選照片設定，再更新修行歷程']])}</div>
      <div class="card"><h2>守則</h2>${ul([
        '筆記、作業 <b>100% 照原文</b>，不摘錄、不改寫。',
        '照片、筆記、草稿網址只放私人雲端，<b>不進公開的 GitHub</b>。',
        '改 Apps Script 一律「部署 → 管理部署作業 → ✏️ 編輯 → 建立新版本」，<b>不要按「新增部署作業」</b>（網址會變，每台都要重設）。',
        'App 改版：版本號、sw.js、index.html 五個 ?v= 一起改（整個 App 的維護說明在首頁「❓ 說明」）。'])}</div>
      <h2 class="hist-help-h" id="msg">畫面上出現……</h2>
      <div class="card">${[
        ['還沒設定雲端同步', '這台沒填網址、密語', '⚙ 設定 → 雲端同步填好'],
        ['要更新到 v3.5', 'Apps Script 還是舊版', '照守則更新 Apps Script'],
        ['資料夾裡還沒有歷程資料', '雲端「修行歷程」沒有資料', '跟小輝說「更新修行歷程」'],
        ['圖片還沒下載', '那個圖片包沒下載成功', '有網路時按「檢查雲端有沒有新版」'],
        ['有 N 個檔沒下載成功', '網路斷了', '下次打開會自動再試'],
        ['沒有網路', '離線', '有網路再試；已下載的照常看']].map(([m, why, fix]) => `<div class="hist-help-msg"><b>「${m}」</b><div><span class="muted">原因：</span>${why}</div><div><span class="muted">怎麼辦：</span>${fix}</div></div>`).join('')}</div>
      <p class="small muted" style="text-align:center">說明正本：34 號「修行歷程_使用與維護說明.md」</p>`;
  },
  /** ✍️ 怎麼新增筆記（v0.13.1）：草稿網址放在私人的歷程資料（draftUrl），不放公開程式；步驟正本是 14 號 新增修行筆記_步驟.md */
  async howto(h) {
    const url = /^https:\/\/docs\.google\.com\//.test(h.draftUrl || '') ? h.draftUrl : '';
    return `<div class="card"><h2>✍️ 怎麼新增修行筆記</h2>
        <p>手機、平板、筆電都能寫，寫的都是同一份 Google 文件，會自動同步。</p>
        ${url ? `<a class="btn primary big" href="${esc(url)}" target="_blank" rel="noopener">📝 打開修行筆記草稿</a>`
              : '<p class="small muted">草稿網址還沒放進資料，請小輝更新修行歷程。</p>'}
        <p class="small muted">文件在雲端硬碟「修行紀錄_私人資料」，只有你看得到。</p></div>
      <div class="card"><h2>① 寫（隨時、哪一台都可以）</h2>
        <p>複製文件裡的「範本」，貼在分隔線下面的最上面，照著填：</p>
        <pre class="hist-howto-tpl">【日期】115.11.20
【主題】（可空著，小輝建議）
【出處】人生雜誌＿期 P＿／書名 P＿
【標籤】（可空著，小輝建議）
【摘錄】
把原文照書抄在這裡

【心得】
你的體會</pre>
        <ul class="hist-howto">
          <li>日期用民國年，跟前面的筆記一樣。</li>
          <li>手寫的也可以：在文件裡「插入 → 圖片 → 相機」直接拍。</li>
          <li>一次寫幾篇都可以，累積起來一起交。</li></ul></div>
      <div class="card"><h2>② 交給小輝（要在筆電）</h2>
        <ul class="hist-howto">
          <li>回到筆電，跟小輝說「<b>新增修行筆記</b>」。</li>
          <li>小輝先列給你確認：編號、日期，以及建議的主題和標籤。</li>
          <li><b>摘錄和心得一字不改</b>；你說好後小輝放進 14 號、更新修行歷程，並在文件把那篇標「✅ 已收」。</li></ul></div>
      <div class="card"><h2>③ 在 App 看</h2>
        <ul class="hist-howto">
          <li>6 小時內會自動抓新版。</li>
          <li>想馬上看：總覽最下面按「檢查雲端有沒有新版」。</li>
          <li>新筆記會接在「筆記」分頁最後面（第 34 篇起）。</li></ul></div>
      <p style="text-align:center"><a class="btn" href="#history/notes">‹ 回筆記</a></p>`;
  },
  async timeline(h) {
    return `<div class="hist-tl">${h.timeline.map(t => `
      <div class="hist-tl-item ${esc(t.kind)}">
        <div class="hist-tl-year">${esc(t.year)}</div>
        <div class="hist-tl-title">${esc(t.title)}</div>
        <div class="hist-tl-body">${histRich(t.body)}</div>
        <div>${t.tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>
      </div>`).join('')}</div>`;
  },
  async notes(h) {
    return `<a class="card hist-card hist-howto-link" href="#history/howto"><span class="hist-card-icon">✍️</span>
        <span class="hist-card-main"><b>怎麼新增筆記</b><span class="small muted">手機、平板、筆電都能寫，寫好跟小輝說「新增修行筆記」</span></span><span class="hist-card-go">›</span></a>
      <p class="small muted">${h.notes.length > 33 ? '2014 年 6 月起' : '2014 年 6 月 — 2015 年 7 月，每週一篇'}，共 ${h.notes.length} 篇。點一篇看全文。</p>
      ${h.notes.map(n => `<a class="card hist-note-row" href="#history/note/${n.num}">
        <span class="hist-num">${n.num}</span>
        <span><b>${esc(n.theme)}</b><span class="small muted">${esc(n.date)}・${esc(n.source)}</span></span></a>`).join('')}`;
  },
  async homework(h) {
    return `${h.courseImg ? `<div class="card"><h2>佛學初階班課程要目</h2>${himg(h.courseImg, '佛學初階班課程要目')}</div>` : ''}
      ${h.homework.map((s, si) => {
        const sem = h.semesters[si] || {};
        return `<div class="card"><h2>${esc(s.name)}</h2>
          <p class="small muted" style="margin:-6px 0 8px">${esc([sem.period, s.period.replace(/^[\d年月\s\-－—~～]+[｜|]\s*/, '')].filter(Boolean).join('・'))}・${s.items.length} 份</p>
          ${sem.topics ? `<div>${sem.topics.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}
          ${sem.quote ? `<blockquote class="hist-quote">${esc(sem.quote)}</blockquote>` : ''}
          <div class="hist-hw-list">${s.items.map((it, ii) => `<a href="#history/hw/${si}/${ii}"><span class="hist-num">${esc(it.num)}</span><span>${esc(it.topic)}</span><span class="small muted">${esc(it.date)}</span></a>`).join('')}</div>
        </div>`;
      }).join('')}`;
  },
  async canxue(h) {
    const x = h.canxue;
    return `<div class="card"><h2>參學的意義</h2><p>${histPara(x.intro)}</p></div>
      ${x.phases.map(p => `<div class="card"><h2>${esc(p.title)}</h2><p class="small muted" style="margin-top:-6px">${esc(p.sub)}</p>
        ${p.body ? `<p>${histPara(p.body)}</p>` : ''}
        ${p.cards.map(c => `<div class="hist-diary"><div class="small muted">${esc(c.date)}・${esc(c.num)}</div><b>${esc(c.title)}</b>
          <ul>${c.learns.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${c.feeling ? `<blockquote class="hist-quote">${esc(c.feeling)}</blockquote>` : ''}</div>`).join('')}
      </div>`).join('')}
      ${x.growth.length ? `<div class="card"><h2>參學過程的成長與體悟</h2>${x.growth.map(g => `<div class="hist-phase"><b>${esc(g.title)}</b><p>${histPara(g.body)}</p></div>`).join('')}</div>` : ''}`;
  },
  async certs(h) {
    return h.certs.map(c => `<div class="card"><h2>${esc(c.title.replace(/^[^\w一-鿿]+/u, ''))}</h2>
      <div class="hist-grid ${c.items.length === 1 ? 'one' : ''}">${c.items.map(i => himg(i.img, i.label, 'certs')).join('')}</div>
      ${c.caption ? `<p class="small muted">${esc(c.caption)}</p>` : ''}</div>`).join('');
  },
  async photos(h) {
    const tabs = [...new Set(h.albums.map(a => a.tab))];
    return `<p class="small muted">每個活動挑幾張精選（共 ${h.counts.photos} 張，全部 ${h.counts.photosAll} 張在電腦的 14 號資料夾）。點照片放大，左右翻看同一本。</p>
      ${tabs.map(t => `<h3 class="hist-h3">${esc(t)}</h3>${h.albums.filter(a => a.tab === t && a.photos.length).map((a, ai) => `
        <div class="card"><h2>${esc(a.title)}<span class="small muted" style="font-weight:400">・精選 ${a.photos.length}／${a.total} 張</span></h2>
          <div class="hist-grid">${a.photos.map(p => himg(p, a.title, `${t}-${ai}`)).join('')}</div></div>`).join('')}`).join('')}`;
  },
};
async function histNote(h, num, fb) {
  const i = h.notes.findIndex(n => n.num === num), n = h.notes[i];
  if (!n) return '<p class="muted">找不到這篇筆記。</p>';
  const prev = h.notes[i - 1], next = h.notes[i + 1];
  return `<div class="sutra-head"><a class="btn" href="#history/notes">‹ 筆記</a><span class="grow"></span>${fb.html}</div>
    <article class="hist-article" id="htext" style="font-size:${fb.size}px">
      <div class="small muted">修行閱讀筆記 ${n.num}・${esc(n.date)}</div>
      <h2>${esc(n.theme)}</h2>
      <div class="small muted">${esc(n.source)}</div>
      <div class="hist-label">📖 書摘</div><div class="hist-quote-block">${histPara(n.quote)}</div>
      <div class="hist-label">🪷 省思</div><div class="hist-refl-block">${histPara(n.reflection)}</div>
      <div>${(n.tags || []).map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>
    </article>
    <div class="hist-pager">${prev ? `<a class="btn" href="#history/note/${prev.num}">‹ 第 ${prev.num} 篇</a>` : '<span></span>'}${next ? `<a class="btn" href="#history/note/${next.num}">第 ${next.num} 篇 ›</a>` : '<span></span>'}</div>`;
}
async function histHw(h, si, ii, fb) {
  const s = h.homework[si], it = s?.items[ii];
  if (!it) return '<p class="muted">找不到這份作業。</p>';
  const prev = ii > 0 ? [si, ii - 1] : si > 0 ? [si - 1, h.homework[si - 1].items.length - 1] : null;
  const next = ii < s.items.length - 1 ? [si, ii + 1] : si < h.homework.length - 1 ? [si + 1, 0] : null;
  return `<div class="sutra-head"><a class="btn" href="#history/homework">‹ 作業</a><span class="grow"></span>${fb.html}</div>
    <article class="hist-article" id="htext" style="font-size:${fb.size}px">
      <div class="small muted">${esc(s.name)}・第 ${esc(it.num)} 份・${esc(it.date)}</div>
      <h2>${esc(it.topic)}</h2>
      <div class="hist-pre">${esc(it.text)}</div>
    </article>
    <div class="hist-pager">${prev ? `<a class="btn" href="#history/hw/${prev[0]}/${prev[1]}">‹ 上一份</a>` : '<span></span>'}${next ? `<a class="btn" href="#history/hw/${next[0]}/${next[1]}">下一份 ›</a>` : '<span></span>'}</div>`;
}

/* ---------- 念經 ---------- */
// 經文裡的（合掌）（三稱）這類提示，用灰色小字（新Q14）
// 以全形空白分開的句子（課誦本的寫法）不在句子中間換行
const hintHtml = s => {
  const parts = s.split('　'), hint = x => esc(x).replace(/（[^（）]*）/g, m => `<span class="hint">${m}</span>`);
  return parts.map(ph => parts.length > 1 && ph.replace(/（[^）]*）/g, '').length <= 14 ? `<span class="ph">${hint(ph)}</span>` : hint(ph)).join('　');
};
function sutraBody(s) {
  const t = s.text && window.SUTRA_TEXTS?.[s.text];
  if (!t) return `<h2>${esc(s.name)}</h2><p class="muted">這部沒有內建經文，請用自己的經本念。</p>`;
  return `<h2>${esc(t.title)}</h2>${t.translator ? `<div class="by">${esc(t.translator)}</div>` : ''}
    <div class="${s.text === 'dabei' ? 'mantra' : ''}">${t.paragraphs.map(p => `<p${p.includes('（') ? ' class="has-hint"' : ''}>${hintHtml(p)}</p>`).join('')}</div>`;
}
function sutraSource(t) {
  return `經文依據：${esc(t.source)}${t.cbeta ? '（CBETA 中華電子佛典協會，CC BY-NC-SA 3.0 TW）' : ''}。${t.note ? `<br>附註：${esc(t.note)}` : ''}`;
}
async function fontButtons() {
  const size = await kvGet('fontSize', 20);
  return { size, html: `<button class="btn" data-fs="-2" aria-label="字變小">A−</button><button class="btn" data-fs="2" aria-label="字變大">A＋</button>` };
}

async function renderSutra(id) {
  if (id === 'set') return renderSet();
  if (id) return renderSutraReader(id);
  setTitle('念經');
  const logs = (await dbAll('logs')).filter(counted);
  const tot = {}, todayN = {};
  logs.filter(l => l.type === 'sutra' || l.type === 'set').forEach(l => {
    tot[l.itemId] = (tot[l.itemId] || 0) + l.count;
    if (dayKey(l.at) === todayKey()) todayN[l.itemId] = (todayN[l.itemId] || 0) + l.count;
  });
  const run = await kvGet('setRun', null);
  const items = setItems();
  const runName = run && items.find(i => i.id === run.at)?.name;
  view.innerHTML = `
    <div class="card">
      <h2>📿 整套功課</h2>
      <p class="small muted" style="margin-top:0">${items.length ? items.map(i => esc(i.name)).join(' → ') : '（還沒有勾選任何一項，請到 ⚙ 設定 →「功課內容與順序」）'}</p>
      ${runName ? `<p class="small" style="margin:0 0 8px">⏸ 上次念到「${esc(runName)}」</p>` : ''}
      <button class="btn primary big" data-a="set" ${items.length ? '' : 'disabled'}>${runName ? '繼續功課' : '開始功課'}</button>
      <p class="small muted" style="margin-bottom:0">累積完整功課 ${fmtNum(tot.set || 0)} 次${todayN.set ? `・今天 ${todayN.set} 次` : ''}。順序可以在 ⚙ 設定 →「功課內容與順序」調整。</p>
    </div>
    <div class="card"><h2>單念一部</h2><ul class="list">${sutraItems().map(s => `
    <li><button class="item-btn" data-id="${esc(s.id)}">
      <span><span class="name">${esc(s.name)}</span><br><span class="sub">${s.part ? '功課的一部分（單念不記遍數）' : s.text && window.SUTRA_TEXTS?.[s.text] ? '有經文' : '自訂'}${todayN[s.id] ? `・今天 ${todayN[s.id]} ${esc(s.unit)}` : ''}</span></span>
      <span class="sub">${s.part ? '' : `累積 ${fmtNum(tot[s.id] || 0)} ${esc(s.unit)} `}›</span>
    </button></li>`).join('')}</ul></div>
    <p class="muted small">要加其他經典：右上角 ⚙ 設定 →「自訂經典」。</p>`;
  view.onclick = async e => {
    if (e.target.closest('[data-a="set"]')) { if (await bowFirst(setItems()[0]?.id)) location.hash = 'sutra/set'; return; } // 整套功課：開始時禮佛一次（佛像二Q4）
    const b = e.target.closest('.item-btn'); if (b && await bowFirst(b.dataset.id)) location.hash = `sutra/${encodeURIComponent(b.dataset.id)}`;
  };
}

async function renderSutraReader(id) {
  view.onclick = null;
  const s = sutraItems().find(x => x.id === id);
  if (!s) { location.hash = 'sutra'; return; }
  setTitle(s.name);
  const t = s.text && window.SUTRA_TEXTS?.[s.text];
  const fb = await fontButtons();
  view.innerHTML = `
    <div class="sutra-head">
      <button class="btn" onclick="location.hash='sutra'">‹ 返回</button>
      <span class="grow"></span>${t ? fb.html : ''}
    </div>
    <div class="sutra-text" id="stext" style="font-size:${fb.size}px">${sutraBody(s)}</div>
    ${t ? `<div class="sutra-src">${sutraSource(t)}</div>` : ''}
    ${s.part ? `<p class="small muted" style="text-align:center">這一項是整套功課的一部分，單念不另外記遍數。</p>` : `
    <div class="sticky-bottom">
      <div class="stepper"><button data-st="-1" aria-label="減一">−</button><input id="cnt" type="number" inputmode="numeric" min="1" value="1"><button data-st="1" aria-label="加一">＋</button></div>
      <span class="small muted">${esc(s.unit)}</span>
      <button class="btn primary grow" id="done">完成</button>
    </div>`}`;
  let fs = fb.size;
  view.onclick = async e => {
    const f = e.target.closest('[data-fs]');
    if (f) { fs = Math.min(36, Math.max(14, fs + Number(f.dataset.fs))); $('#stext').style.fontSize = fs + 'px'; kvSet('fontSize', fs); return; }
    const st = e.target.closest('[data-st]');
    if (st) { const c = $('#cnt'); c.value = Math.max(1, (parseInt(c.value, 10) || 1) + Number(st.dataset.st)); return; }
    if (e.target.id === 'done') {
      const n = parseInt($('#cnt').value, 10);
      if (!(n > 0)) { toast('請輸入遍數'); return; }
      if (!await dedicate(`${s.name} ${n} ${s.unit}`)) return;
      await saveRec('logs', { id: uid(), type: 'sutra', itemId: s.id, name: s.name, unit: s.unit, count: n, dedicated: true, ...dedMeta(lastDedTo), at: new Date().toISOString() });
      toast(`已記錄：${s.name} ${n} ${s.unit} 🙏`);
      $('#cnt').value = 1;
    }
  };
}

/* 整套功課（新Q3、新Q15～新Q17）：一路往下念；念到回向偈按「迴向」；最後按「完成這套功課」才記錄 */
function askResume(name) {
  return new Promise(resolve => {
    const card = openModal(`
      <h3>上次的功課還沒念完</h3>
      <p>要從「${esc(name)}」繼續嗎？</p>
      <div class="modal-actions"><button class="btn" data-a="restart">從頭開始</button><button class="btn primary" data-a="go">繼續</button></div>`);
    card.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeModal(); resolve(a === 'go'); };
  });
}
async function renderSet() {
  view.onclick = null;
  const items = setItems();
  if (!items.length) { toast('功課還沒有勾選任何一項'); location.hash = 'sutra'; return; }
  setTitle('整套功課');
  let run = await kvGet('setRun', null);
  let startIdx = run ? items.findIndex(i => i.id === run.at) : -1;
  if (run && startIdx > 0 && !await askResume(items[startIdx].name)) { run = null; startIdx = 0; }
  if (!run) { run = { id: uid(), start: new Date().toISOString(), at: items[0].id, dedicated: false }; startIdx = 0; }
  if (startIdx < 0) { startIdx = 0; run.at = items[0].id; }
  await kvSet('setRun', run);
  const fb = await fontButtons();
  const srcs = [...new Set(items.map(s => window.SUTRA_TEXTS?.[s.text]?.source).filter(Boolean))];
  view.innerHTML = `
    <div class="sutra-head">
      <button class="btn" data-a="leave">‹ 先離開</button>
      <span class="grow"></span>${fb.html}
    </div>
    <div class="sutra-text" id="stext" style="font-size:${fb.size}px">
      ${items.map((s, i) => `<section class="set-sec" data-i="${i}">
        <div class="set-no">${i + 1} / ${items.length}</div>
        <div class="set-pic" data-pic="${esc(s.id)}"></div>
        ${sutraBody(s)}
        ${s.dedication ? `<div class="ded-inline" id="dedBox">${run.dedicated ? '<span class="tag">🙏 已迴向</span>' : '<button class="btn primary" data-a="ded">🙏 迴向</button>'}</div>` : ''}
      </section>`).join('')}
      <div class="set-end"><button class="btn primary big" data-a="finish">完成這套功課</button></div>
    </div>
    <div class="sutra-src">經文依據：${srcs.map(esc).join('；')}。</div>
    <div class="sticky-bottom set-bar">
      <span id="setPos" class="small grow"></span>
      <button class="btn" data-a="next">下一項 ↓</button>
    </div>`;
  keepAwake(true);
  $$('.set-pic').forEach(async el => { // 每一項經名上方放那一項的佛像小圖（佛像二Q4）
    const p = await itemPic(el.dataset.pic);
    if (p) el.innerHTML = `<img src="${p.url}" alt="${esc(p.title)}"><div class="pic-cap">${picCaption(p)}</div>`;
  });
  const secs = $$('.set-sec');
  let cur = startIdx, saveT = null, finishing = false;
  const showPos = () => { $('#setPos').textContent = `第 ${cur + 1}/${items.length} 項・${items[cur].name}`; };
  const onScroll = () => {
    const line = innerHeight * 0.35;
    let i = 0;
    secs.forEach((el, k) => { if (el.getBoundingClientRect().top < line) i = k; });
    if (i !== cur) {
      cur = i; showPos();
      clearTimeout(saveT); saveT = setTimeout(() => { run.at = items[cur].id; kvSet('setRun', run); }, 400);
    }
  };
  showPos();
  window.addEventListener('scroll', onScroll, { passive: true });
  pageCleanup = () => { window.removeEventListener('scroll', onScroll); clearTimeout(saveT); keepAwake(false); };
  if (startIdx > 0) setTimeout(() => secs[startIdx].scrollIntoView(), 60); // route() 會先捲到最上面
  let fs = fb.size;
  view.onclick = async e => {
    const f = e.target.closest('[data-fs]');
    if (f) { fs = Math.min(36, Math.max(14, fs + Number(f.dataset.fs))); $('#stext').style.fontSize = fs + 'px'; kvSet('fontSize', fs); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'leave') { location.hash = 'sutra'; return; }
    if (a === 'next') { const nx = secs[Math.min(cur + 1, secs.length - 1)]; (cur + 1 < secs.length ? nx : $('.set-end')).scrollIntoView({ behavior: 'smooth' }); return; }
    if (a === 'ded') {
      if (!await dedicate('整套功課', { brief: true })) return;
      run.dedicated = true; run.dedicatedTo = lastDedTo; await kvSet('setRun', run);
      $('#dedBox').innerHTML = '<span class="tag">🙏 已迴向</span>'; toast('已迴向 🙏'); return;
    }
    if (a === 'finish') {
      if (finishing) return; // 連按兩下只記一次（#11）
      finishing = true;
      try {
      if (cur < items.length - 1 && !confirm('還沒念到最後一項，確定完成這套功課？')) return;
      if (!run.dedicated) { if (!await dedicate('整套功課')) return; run.dedicatedTo = lastDedTo; }
      const at = new Date().toISOString();
      await saveRec('logs', { id: uid(), type: 'set', itemId: 'set', name: SET_ITEM.name, unit: SET_ITEM.unit, count: 1, items: items.map(i => i.id), setId: run.id, dedicated: true, ...dedMeta(run.dedicatedTo), at });
      // 記遍數的經典各加一遍（新Q16）
      for (const s of items.filter(i => !i.part)) {
        await saveRec('logs', { id: uid(), type: 'sutra', itemId: s.id, name: s.name, unit: s.unit, count: 1, setId: run.id, dedicated: true, at });
      }
      await kvDel('setRun');
      toast('完成一套功課 🙏');
      location.hash = 'sutra';
      } finally { finishing = false; }
    }
  };
}

/* ---------- 佛號計數 ---------- */
async function renderChant(id) {
  if (id) return renderCounter(id);
  setTitle('佛號');
  const logs = (await dbAll('logs')).filter(counted);
  const tot = {};
  logs.filter(l => l.type === 'chant').forEach(l => { tot[l.itemId] = (tot[l.itemId] || 0) + l.count; });
  const progress = {};
  for (const c of chantItems()) progress[c.id] = await kvGet('chant:' + c.id, 0);
  view.innerHTML = `<div class="card"><ul class="list">${chantItems().map(c => `
    <li><button class="item-btn" data-id="${esc(c.id)}">
      <span><span class="name">${esc(c.name)}</span>${progress[c.id] ? `<br><span class="sub">⏸ 念到 ${fmtNum(progress[c.id])} 聲，點進去繼續</span>` : ''}</span>
      <span class="sub">累積 ${fmtNum(tot[c.id] || 0)} ${esc(c.unit)} ›</span>
    </button></li>`).join('')}</ul></div>
    <p class="muted small">點進去後往下撥念珠或點一下都加一，也可以改回點整個畫面；每滿 ${BEADS} 聲震動一下，撥念珠時會停下來迴向。要加其他佛號或咒語：⚙ 設定 →「自訂佛號」。</p>`;
  view.onclick = async e => { const b = e.target.closest('.item-btn'); if (b && await bowFirst(b.dataset.id)) location.hash = `chant/${encodeURIComponent(b.dataset.id)}`; };
}

async function renderCounter(id) {
  view.onclick = null;
  const c = chantItems().find(x => x.id === id);
  if (!c) { location.hash = 'chant'; return; }
  setTitle(c.name);
  document.body.classList.add('immersive');
  keepAwake(true);
  let n = await kvGet('chant:' + c.id, 0);
  let mode = await kvGet('chantMode', 'bead'); // bead 撥念珠（v0.12.0）／tap 點畫面；每台各自記
  const whoAcc = new Set(await kvGet('chantWho:' + c.id, [])); // 這次念佛滿串時迴向過的對象
  const modeLabel = () => (mode === 'bead' ? '👆 改用點擊' : '📿 改用念珠');
  view.innerHTML = `
    <div class="counter">
      <div class="bar"><button class="btn" data-a="back">‹ 先離開</button><button class="btn" data-a="mode" id="modeBtn">${modeLabel()}</button><button class="btn" data-a="input">輸入數字</button></div>
      <div class="tap ${mode}" id="tap" role="button" aria-label="往下撥一顆或點一下加一">
        <div class="name">${esc(c.name)}</div>
        <div class="num" id="num">0</div>
        <div class="beads" id="beads"></div>
        <canvas class="mala" id="mala" aria-hidden="true"></canvas>
      </div>
      <div class="bar"><button class="btn" data-a="minus">−1</button><button class="btn primary" data-a="done" style="flex:1">念完了</button></div>
    </div>`;
  if (ITEM_PICS[c.id]) itemPic(c.id).then(p => { // 計數畫面淡淡的佛像背景（佛像二Q6）；自訂佛號沒有指定佛像就不放
    const box = $('.counter'); if (!p || !box) return;
    const bg = document.createElement('div'); bg.className = 'counter-bg'; bg.style.backgroundImage = `url("${p.url}")`; box.prepend(bg);
  });
  /* 念珠：一串 108 顆直直垂下，手指把珠子往下撥過拇指線。off＝這顆已經往下移了幾像素 */
  const cv = $('#mala'), g = cv.getContext('2d');
  let off = 0, drag = null, anim = null, busy = false;
  const beadGap = () => Math.max(44, Math.min(64, cv.clientHeight / 6));
  function drawMala() {
    if (mode !== 'bead') return;
    const w = cv.clientWidth, h = cv.clientHeight, dpr = devicePixelRatio || 1;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const css = getComputedStyle(document.documentElement), S = beadGap(), r = S * 0.45, cx = w / 2, cy = h / 2, bend = Math.min(w * 0.16, 44);
    const K = Math.ceil(h / 2 / S) + 1, at = y => { const t = (y - cy) / (h / 2); return { t, x: cx + bend * t * t }; };
    g.strokeStyle = css.getPropertyValue('--muted'); g.globalAlpha = 0.5; g.lineWidth = 1.5; g.beginPath();
    for (let y = 0; y <= h; y += 8) { const { x } = at(y); if (y) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    for (let k = -K; k <= K; k++) {
      const i = (((n + k) % BEADS) + BEADS) % BEADS, y = cy - k * S + off, { t, x } = at(y);
      const head = i === 0, mark = i % 27 === 0 && !head; // 母珠、每 27 顆一顆隔珠
      const rr = r * (1 - 0.25 * Math.min(1, t * t)) * (head ? 1.2 : mark ? 0.74 : 1);
      const c = head ? ['#c8735c', '#7a2c22', '#44140f'] : mark ? ['#f1d48c', '#b98a35', '#7a5518'] : ['#d6a76b', '#8d5a2b', '#50301a'];
      const f = g.createRadialGradient(x - rr * 0.35, y - rr * 0.38, rr * 0.1, x, y, rr);
      f.addColorStop(0, c[0]); f.addColorStop(0.6, c[1]); f.addColorStop(1, c[2]);
      g.globalAlpha = Math.max(0, Math.min(1, 1.25 - Math.abs(t))); g.fillStyle = f;
      g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1; g.strokeStyle = css.getPropertyValue('--accent'); g.lineWidth = 2.5; g.lineCap = 'round'; // 拇指線
    [[cx - r * 2.2, cx - r * 1.4], [cx + r * 1.4, cx + r * 2.2]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a, cy); g.lineTo(b, cy); g.stroke(); });
  }
  const show = () => {
    $('#num').textContent = fmtNum(n);
    $('#beads').textContent = n >= BEADS ? `第 ${Math.floor(n / BEADS)} 串${n % BEADS ? ` 又 ${n % BEADS} 聲` : ''}` : mode === 'bead' ? '往下撥一顆，或點一下' : `一串 ${BEADS} 聲`;
    drawMala();
  };
  const save = () => kvSet('chant:' + c.id, n);
  /** 滿一串停下來迴向（只有念珠模式）；對象累積到「念完了」那筆紀錄 */
  async function roundDone() {
    busy = true; drag = null; off = 0; drawMala();
    if (await dedicate(`第 ${n / BEADS} 串圓滿`, { no: '先繼續念', yes: '🙏 迴向，繼續念', brief: true })) {
      lastDedTo.forEach(w => whoAcc.add(w)); kvSet('chantWho:' + c.id, [...whoAcc]);
    }
    busy = false;
  }
  const count = () => {
    n++; show(); save();
    if (n % BEADS === 0) {
      navigator.vibrate?.([250, 80, 250]);
      if (mode === 'bead') roundDone(); else toast(`第 ${n / BEADS} 串 🙏`);
    } else if (mode === 'bead') navigator.vibrate?.(14);
  };
  const stopAnim = () => { if (!anim) return; cancelAnimationFrame(anim.id); const done = anim.to > 0; anim = null; off = 0; if (done) count(); drawMala(); };
  function slide(to) {
    const from = off, t0 = performance.now(), a = { to, id: 0 }; anim = a;
    const step = now => {
      const x = Math.min(1, (now - t0) / 110);
      off = from + (to - from) * x; drawMala();
      if (x < 1) a.id = requestAnimationFrame(step); else stopAnim();
    };
    a.id = requestAnimationFrame(step);
  }
  show();
  const tap = $('#tap');
  tap.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (mode === 'bead') {
      if (busy) return;
      stopAnim();
      if (busy) return; // 上一顆剛好滿串
      tap.setPointerCapture?.(e.pointerId);
      drag = { y: e.clientY, moved: 0 };
      return;
    }
    count();
    tap.classList.add('flash'); setTimeout(() => tap.classList.remove('flash'), 90);
  });
  tap.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y; drag.y = e.clientY; drag.moved += Math.abs(dy);
    off = Math.max(0, off + dy);
    const S = beadGap();
    while (off >= S && !busy) { off -= S; count(); }
    if (drag) drawMala();
  });
  const release = e => {
    if (!drag) return;
    const justTap = drag.moved < 8; drag = null;
    if (e.type === 'pointercancel') { slide(0); return; }
    const S = beadGap();
    slide(justTap || off > S / 2 ? S : 0);
  };
  tap.addEventListener('pointerup', release);
  tap.addEventListener('pointercancel', release);
  const ro = new ResizeObserver(drawMala); ro.observe(cv);
  pageCleanup = () => { ro.disconnect(); if (anim) cancelAnimationFrame(anim.id); };
  const leave = () => { stopAnim(); keepAwake(false); location.hash = 'chant'; };
  view.onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'back') leave();
    if (a === 'mode') {
      stopAnim(); mode = mode === 'bead' ? 'tap' : 'bead'; await kvSet('chantMode', mode);
      tap.className = `tap ${mode}`; $('#modeBtn').textContent = modeLabel(); show();
    }
    if (a === 'minus') { n = Math.max(0, n - 1); show(); save(); }
    if (a === 'input') {
      const v = await askNumber('直接輸入念了幾聲', n, c.unit);
      if (v !== null) { n = v; show(); save(); }
    }
    if (a === 'done') {
      if (!n) { toast('還沒有計數'); return; }
      stopAnim();
      if (!await dedicate(`${c.name} ${fmtNum(n)} ${c.unit}`)) return;
      await saveRec('logs', { id: uid(), type: 'chant', itemId: c.id, name: c.name, unit: c.unit, count: n, dedicated: true, ...dedMeta([...new Set([...whoAcc, ...lastDedTo])]), at: new Date().toISOString() });
      await kvDel('chant:' + c.id); await kvDel('chantWho:' + c.id);
      toast(`已記錄：${c.name} ${fmtNum(n)} ${c.unit} 🙏`);
      leave();
    }
  };
}

/* ---------- 打坐 ---------- */
let sitTimer = null;
async function renderSit() {
  setTitle('打坐');
  clearInterval(sitTimer);
  const run = await kvGet('sitRun', null);
  if (run) return renderSitting(run);
  const p = Object.assign({ mode: 'down', minutes: 20, interval: false, intervalMin: 10, water: false, waterVol: 50, buddhaBg: true }, await kvGet('sitPrefs', {}));
  const logs = (await dbAll('logs')).filter(l => l.type === 'sit' && counted(l)).sort((a, b) => b.at.localeCompare(a.at));
  view.innerHTML = `
    <div class="card">
      <h2>計時方式</h2>
      <div class="chips" id="mode">
        <button class="chip ${p.mode === 'down' ? 'on' : ''}" data-mode="down">倒數</button>
        <button class="chip ${p.mode === 'up' ? 'on' : ''}" data-mode="up">正數（下坐時按結束）</button>
      </div>
      <div id="minBox" ${p.mode === 'up' ? 'hidden' : ''}>
        <h2 style="margin-top:16px">時間</h2>
        <div class="chips" id="presets">
          ${[10, 20, 30].map(m => `<button class="chip ${p.minutes === m ? 'on' : ''}" data-min="${m}">${m} 分</button>`).join('')}
          <span class="row" style="gap:6px"><input type="number" inputmode="numeric" min="1" max="600" id="customMin" class="num-in" placeholder="自訂" value="${[10, 20, 30].includes(p.minutes) ? '' : p.minutes}"> 分</span>
        </div>
      </div>
      <h2 style="margin-top:16px">中間提醒鐘</h2>
      <div class="row"><label class="switch"><input type="checkbox" id="intOn" ${p.interval ? 'checked' : ''}> 開啟</label>
        <span class="row" style="gap:6px">每 <input type="number" inputmode="numeric" min="1" id="intMin" value="${p.intervalMin}" class="num-in"> 分鐘敲一聲</span></div>
      <h2 style="margin-top:16px">流水聲</h2>
      <div class="row"><label class="switch"><input type="checkbox" id="waterOn" ${p.water ? 'checked' : ''}> 🌊 播放溪流水聲</label>
        <button class="btn" id="waterTry">試聽</button></div>
      <h2 style="margin-top:16px">佛像</h2>
      <label class="switch"><input type="checkbox" id="bgOn" ${p.buddhaBg ? 'checked' : ''}> 🪷 打坐時用今天的佛像當背景（淡淡的）</label>
      <label class="row small" style="gap:8px;margin-top:6px">音量 <input type="range" id="waterVol" min="5" max="100" value="${p.waterVol}" class="grow"></label>
      <div class="timer"><div class="clock" id="preview"></div></div>
      <button class="btn primary big" id="start">開始（引磬三聲）</button>
    </div>
    <div class="card">
      <h2>最近的打坐</h2>
      ${logs.length ? `<ul class="list">${logs.slice(0, 10).map(l => `<li style="padding:10px 0">
        <b>${fmtDay(dayKey(l.at))} ${fmtTime(l.at)}</b>　${fmtMinutes(l.minutes)}${l.method ? `　<span class="tag">${esc(l.method)}</span>` : ''}
        ${l.note ? `<div class="small">${esc(l.note)}</div>` : ''}</li>`).join('')}</ul>` : '<p class="muted" style="margin:0">還沒有紀錄</p>'}
    </div>`;
  const refresh = () => {
    $('#minBox').hidden = p.mode === 'up';
    $('#preview').textContent = p.mode === 'up' ? '00:00' : `${String(p.minutes).padStart(2, '0')}:00`;
    $$('#mode .chip').forEach(b => b.classList.toggle('on', b.dataset.mode === p.mode));
    $$('#presets .chip').forEach(b => b.classList.toggle('on', Number(b.dataset.min) === p.minutes && !$('#customMin').value));
  };
  refresh();
  let trying = false;
  pageCleanup = () => { if (trying) stopWater(0.5); };
  $('#waterVol').oninput = e => { p.waterVol = Number(e.target.value); setWaterVol(p.waterVol); };
  view.onclick = async e => {
    const md = e.target.closest('[data-mode]'); if (md) { p.mode = md.dataset.mode; refresh(); }
    const pm = e.target.closest('[data-min]'); if (pm) { p.minutes = Number(pm.dataset.min); $('#customMin').value = ''; refresh(); }
    if (e.target.id === 'waterTry') {
      if (trying) { stopWater(1); trying = false; e.target.textContent = '試聽'; }
      else if (await startWater(p.waterVol)) { trying = true; e.target.textContent = '停止試聽'; }
      return;
    }
    if (e.target.id === 'start') {
      p.interval = $('#intOn').checked;
      p.intervalMin = Math.max(1, parseInt($('#intMin').value, 10) || 10);
      p.water = $('#waterOn').checked;
      p.buddhaBg = $('#bgOn').checked;
      if (p.mode === 'down' && !(p.minutes > 0)) { toast('請選時間'); return; }
      await kvSet('sitPrefs', p);
      const r = { start: Date.now(), device: DEVICE, mode: p.mode, minutes: p.minutes, interval: p.interval, intervalMin: p.intervalMin, water: p.water, waterVol: p.waterVol, buddhaBg: p.buddhaBg };
      trying = false;
      if (p.water) await startWater(p.waterVol); else stopWater(0.5);
      bells(3);
      await kvSet('sitRun', r);
      renderSitting(r);
    }
  };
  $('#customMin').oninput = e => { const v = parseInt(e.target.value, 10); if (v > 0) { p.minutes = v; refresh(); } };
}

function fmtClock(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0');
}

/* 打坐中的聲音（#6）：開始時就用音訊時鐘把提醒鐘、結束三聲排好；螢幕關掉、切出去、按返回鍵都照樣會響 */
let sitSound = null; // { key: 開始時間, nodes: 排好的聲音 }
function scheduleSitSounds(r) {
  if (sitSound?.key === r.start) return;
  cancelSitSounds();
  const ctx = audio(), el = (Date.now() - r.start) / 1000, nodes = [];
  const end = r.mode === 'down' ? r.minutes * 60 : el + 3 * 3600; // 正數：先排 3 小時內的提醒鐘
  if (r.interval) {
    const I = r.intervalMin * 60;
    for (let k = Math.floor(el / I) + 1; k * I < end - 5; k++) nodes.push(...strike(ctx.currentTime + (k * I - el)));
  }
  if (r.mode === 'down' && end > el) {
    const t = ctx.currentTime + (end - el) + (r.water ? 3 : 0); // 有流水聲時先淡出 3 秒再響
    for (let i = 0; i < 3; i++) nodes.push(...strike(t + i * 2.4));
    if (r.water && waterGain) { const g = waterGain.gain, t0 = ctx.currentTime + (end - el); g.setValueAtTime(g.value, t0); g.linearRampToValueAtTime(0, t0 + 3); }
  }
  sitSound = { key: r.start, nodes };
}
function cancelSitSounds() {
  sitSound?.nodes.forEach(o => { try { o.stop(); } catch (_) { /* 已停 */ } });
  sitSound = null;
}

/* 另一台正在打坐（#9）：這台只顯示，不計時、不敲鐘、不跳下坐表單 */
function renderOtherSitting(r) {
  view.innerHTML = `
    <div class="card" style="text-align:center">
      <h2>另一台正在打坐 🧘</h2>
      <p class="clock" id="otherClock" style="font-family:var(--serif);font-size:2.4rem;margin:8px 0"></p>
      <p class="small muted">${r.mode === 'down' ? `倒數 ${r.minutes} 分` : '正數'}・${fmtTime(r.start)} 開始。下坐、記錄會在那一台做。</p>
      <button class="btn" id="clearOther">那台已經沒在坐了，清掉這個狀態</button>
    </div>`;
  const tick = () => { const el = (Date.now() - r.start) / 1000, c = $('#otherClock'); if (c) c.textContent = fmtClock(r.mode === 'down' ? r.minutes * 60 - el : el); };
  tick(); clearInterval(sitTimer); sitTimer = setInterval(tick, 1000);
  pageCleanup = () => clearInterval(sitTimer);
  $('#clearOther').onclick = async () => { if (confirm('清掉「另一台正在打坐」？（不會記錄，那一台如果還在坐也會停止顯示）')) { await kvDel('sitRun'); route(); } };
}

function renderSitting(r) {
  if (r.device && r.device !== DEVICE) return renderOtherSitting(r);
  view.onclick = null;
  document.body.classList.add('immersive');
  keepAwake(true);
  view.innerHTML = `
    <div class="sitting">
      <div class="small">${r.mode === 'down' ? `倒數 ${r.minutes} 分` : '正數'}${r.interval ? `・每 ${r.intervalMin} 分提醒` : ''}</div>
      <div class="clock" id="clock"></div>
      ${r.water ? `<label class="row small water-ctl">🌊 <input type="range" id="waterVol2" min="5" max="100" value="${r.waterVol}" aria-label="流水聲音量"></label>` : ''}
      <button class="btn" id="soundBtn" hidden>🔔 點一下恢復聲音</button>
      <button class="btn" id="stop">${r.mode === 'down' ? '提前下坐' : '下坐'}</button>
    </div>`;
  if (r.buddhaBg !== false) todayPic('buddha').then(p => { // 舊的打坐紀錄沒有這一項：當成開
    const s = $('.sitting'); if (!p || !s) return;
    const bg = document.createElement('div'); bg.className = 'sit-bg'; bg.style.backgroundImage = `url("${p.url}")`; s.prepend(bg);
    // v0.12.4：阿輝在佛像下方打坐（Justin 提供的插畫去背），放在計時數字下面
    if (!s.querySelector('.sit-ahui')) $('#clock')?.insertAdjacentHTML('afterend', `<img class="sit-ahui" src="ahui-sit.webp?v=${APP_VERSION}" alt="阿輝在佛菩薩前打坐">`);
  });
  const arm = async () => { // 重新打開 App 時：瀏覽器要點一下才肯出聲
    if (r.water && !waterSrc) await startWater(r.waterVol);
    scheduleSitSounds(r);
    $('#soundBtn').hidden = audio().state === 'running';
  };
  arm();
  $('#soundBtn').onclick = async () => { await audio().resume(); cancelSitSounds(); arm(); };
  if (r.water) $('#waterVol2').oninput = e => { r.waterVol = Number(e.target.value); if (!waterSrc) startWater(r.waterVol); else setWaterVol(r.waterVol); kvSet('sitRun', r); };
  let finished = false;
  const tick = () => {
    const el = (Date.now() - r.start) / 1000;
    const c = $('#clock'); if (c) c.textContent = fmtClock(r.mode === 'down' ? r.minutes * 60 - el : el); // 離開畫面也照樣檢查時間（#5）
    if (r.mode === 'down' && el >= r.minutes * 60 && !finished && c) { finished = true; finish(r.minutes * 60, false); } // 結束鐘聲已經排好了
  };
  tick();
  clearInterval(sitTimer);
  sitTimer = setInterval(tick, 500);
  // 按返回鍵離開（#5）：計時與排好的鐘聲照常，回到「打坐」就接著顯示；流水聲照放
  pageCleanup = () => { clearInterval(sitTimer); if (!finished) toast('還在打坐中，回到「打坐」可以接著看時間'); };
  $('#stop').onclick = () => {
    if (!confirm('確定要下坐了嗎？')) return;
    finished = true; cancelSitSounds(); finish((Date.now() - r.start) / 1000, true);
  };
  async function finish(sec, ring) {
    clearInterval(sitTimer);
    const fade = waterSrc ? 3 : 0; // 流水聲先 3 秒淡出，再響引磬
    stopWater(fade);
    if (ring) bells(3, fade);
    sitSound = null;
    keepAwake(false);
    const minutes = Math.round(sec / 60 * 10) / 10;
    const info = await sitForm(minutes);
    if (info && await dedicate(`打坐 ${fmtMinutes(minutes)}`)) {
      // id 用開始時間：萬一兩台都記到同一次，也只算一筆（#9）
      await saveRec('logs', { id: 'sit-' + r.start, type: 'sit', itemId: 'sit', name: '打坐', unit: '分', minutes, seconds: Math.round(sec), mode: r.mode, method: info.method, note: info.note, dedicated: true, ...dedMeta(lastDedTo), at: new Date(r.start).toISOString() });
      toast(`已記錄：打坐 ${fmtMinutes(minutes)} 🙏`);
    } else {
      toast('這次沒有記錄');
    }
    await kvDel('sitRun');
    if (location.hash === '#sit') route(); else location.hash = 'sit';
  }
}

function sitForm(minutes) {
  return new Promise(resolve => {
    let method = '';
    const card = openModal(`
      <h3>下坐了 🙏 共 ${fmtMinutes(minutes)}</h3>
      <p class="small muted" style="margin:0 0 6px">方法</p>
      <div class="chips" id="meth">${SIT_METHODS.map(m => `<button class="chip" data-m="${m}">${m}</button>`).join('')}</div>
      <label class="field" style="margin-top:12px"><span>一句心得（可不填）</span><input type="text" id="sitNote" maxlength="200"></label>
      <div class="modal-actions">
        <button class="btn" data-a="drop">不記錄</button>
        <button class="btn" data-a="skip">略過</button>
        <button class="btn primary" data-a="ok">下一步</button>
      </div>`);
    card.onclick = e => {
      const m = e.target.closest('[data-m]');
      if (m) { method = method === m.dataset.m ? '' : m.dataset.m; $$('#meth .chip').forEach(b => b.classList.toggle('on', b.dataset.m === method)); return; }
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'drop' && !confirm('這次打坐不記錄？')) return;
      const note = $('#sitNote').value.trim();
      closeModal();
      resolve(a === 'drop' ? null : a === 'skip' ? { method: '', note: '' } : { method, note });
    };
  });
}

/* ---------- 抄經（v0.5.0，10/21 第三次 grill-me Q1～Q11）：一次寫一個大字，寫好的字放進上方整頁 ---------- */
const COPY_SUTRAS = [
  { id: 'heart', name: '心經', text: 'heart', upto: '菩提薩婆訶' },   // 經後的「摩訶般若波羅蜜多（三稱）」不抄
  { id: 'dabei', name: '大悲咒', text: 'dabei', after: '（三遍）' },  // 咒前的「南無大悲觀世音菩薩」不抄
  { id: 'pumen', name: '普門品', text: 'pumen' },
  { id: 'puxian', name: '普賢十大願王', text: 'puxian', upto: '十者普皆回向' }, // 只抄十條願（10/21 Justin）
];
const COPY_ITEMS = COPY_SUTRAS.map(c => ({ id: 'copy:' + c.id, name: '抄經・' + c.name, unit: '遍' }));
const GRID = 10;                 // 每頁 10 行 × 10 字
const INKS = { black: '#222222', red: '#b8322a' };
const PAPER = '#fffdf6', GRID_RED = '#d39a90', GUIDE = '#c9c4bc', CUR = '#9a6a2f';

/** 把經文排成格子：經題一行（太長就兩行），接著正文；句號、逗號不佔格，記在前一個字上 */
const copyCache = {};
function copyCells(c) {
  if (copyCache[c.id]) return copyCache[c.id];
  const t = window.SUTRA_TEXTS[c.text];
  let ps = t.paragraphs;
  if (c.after) ps = ps.slice(ps.indexOf(c.after) + 1);
  if (c.upto) ps = ps.slice(0, ps.findIndex(p => p.includes(c.upto)) + 1);
  const cells = [...t.title].map(ch => ({ ch }));
  while (cells.length % GRID) cells.push(null);
  for (const ch of ps.join('').replace(/（[^）]*）/g, '').replace(/[\s　]/g, '')) {
    if ('。，'.includes(ch)) { const last = cells[cells.length - 1]; if (last) last.p = ch; continue; }
    cells.push({ ch });
  }
  const pages = [];
  for (let i = 0; i < cells.length; i += GRID * GRID) pages.push(cells.slice(i, i + GRID * GRID));
  return (copyCache[c.id] = pages);
}
const copyRunKey = id => 'copyRun:' + id;
/** 進度：round 第幾遍、page 第幾頁、chars 這頁寫好的字 {格子: 筆畫}、drafts 還沒按 ✓ 的字 */
async function getCopyRun(id) {
  const r = Object.assign({ round: 1, page: 0, chars: {}, charsAt: {}, drafts: {}, pos: null, pendingDed: false }, await kvGet(copyRunKey(id), {}));
  delete r.strokes; // v0.4.0 整頁描的草稿不再使用
  return r;
}
const copyStarted = r => r.page > 0 || Object.keys(r.chars).length > 0;
const copyDone = r => Object.keys(r.chars).length;

let fontReady = null;
function loadCopyFont() {
  if (!fontReady) fontReady = document.fonts.load('48px CopyKai', '觀').catch(() => {});
  return fontReady;
}
const serifFallback = () => getComputedStyle(document.documentElement).getPropertyValue('--serif'); // 字型裡沒有的字（例如「嘇」）用明體補

/** 田字格：外框實線、十字虛線 */
function drawCellGrid(ctx, x, y, s, lw) {
  ctx.strokeStyle = GRID_RED; ctx.lineWidth = lw; ctx.setLineDash([]);
  ctx.strokeRect(x, y, s, s);
  ctx.lineWidth = lw / 2; ctx.setLineDash([s / 14, s / 14]);
  ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s / 2, y + s); ctx.moveTo(x, y + s / 2); ctx.lineTo(x + s, y + s / 2); ctx.stroke();
  ctx.setLineDash([]);
}
function drawGlyph(ctx, ch, x, y, s, color) {
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${s * .8}px CopyKai, ${serifFallback()}`;
  ctx.fillText(ch, x + s / 2, y + s * .53);
}
/** 筆畫存成 0～1 的座標（相對於那個字的格子），畫到任何大小的格子都一樣比例 */
// 11/27 v0.13.3 筆觸改平順（Justin 選 A 平順硬筆）：原本粗細直接跟力道（最粗約細的 2 倍）、一小段一小段分開畫，
// 下筆、轉角、收筆壓得重就冒出大圓點。現在：力道只讓粗細小幅變化、沿著筆畫慢慢跟上，線用中點二次曲線連成平滑的一條。
function drawStrokes(ctx, x, y, s, strokes) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  strokes.forEach(st => {
    ctx.strokeStyle = ctx.fillStyle = INKS[st.c] || INKS.black;
    const P = st.p, W = strokeW(P, s);
    for (let i = 1; i < P.length; i++) strokePiece(ctx, x, y, s, P, W, i, i === P.length - 1);
    if (P.length === 1) { ctx.beginPath(); ctx.arc(x + P[0][0] * s, y + P[0][1] * s, W[0] / 2, 0, 7); ctx.fill(); }
  });
}
const penWidth = (s, p) => s * .055 * (.8 + .4 * (p || .5));
/** 每一點的粗細：從中間值開始，每點只往力道的粗細靠近 15%，就不會一下筆就一顆大圓點 */
function strokeW(P, s) { const W = []; let v = penWidth(s, .5); for (const q of P) { v += (penWidth(s, q[2]) - v) * .15; W.push(v); } return W; }
/** 畫第 i 段：從上一段的中點，以 P[i-1] 為控制點彎到這一段的中點；tail＝最後一段，再接到筆畫終點 */
function strokePiece(ctx, x, y, s, P, W, i, tail) {
  const X = k => x + P[k][0] * s, Y = k => y + P[k][1] * s;
  const mx = (X(i - 1) + X(i)) / 2, my = (Y(i - 1) + Y(i)) / 2;
  ctx.lineWidth = W[i]; ctx.beginPath();
  if (i === 1) { ctx.moveTo(X(0), Y(0)); ctx.lineTo(mx, my); }
  else { ctx.moveTo((X(i - 2) + X(i - 1)) / 2, (Y(i - 2) + Y(i - 1)) / 2); ctx.quadraticCurveTo(X(i - 1), Y(i - 1), mx, my); }
  if (tail) ctx.lineTo(X(i), Y(i));
  ctx.stroke();
}
const cellXY = (i, size) => { const c = size / GRID; return [size - (Math.floor(i / GRID) + 1) * c, (i % GRID) * c, c]; }; // 直書：由右到左、由上到下

/** 畫整頁：寫好的格子放手寫字，沒寫的放淡灰字（guide=false 時不畫，存圖用）；cur 是正在寫的格子 */
function drawPage(ctx, size, cells, chars, { guide = true, cur = -1 } = {}) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, size, size);
  const lw = Math.max(1, size / 500);
  for (let i = 0; i < GRID * GRID; i++) {
    const [x, y, s] = cellXY(i, size), c = cells[i];
    drawCellGrid(ctx, x, y, s, lw);
    if (!c) continue;
    if (chars[i]) drawStrokes(ctx, x, y, s, chars[i]);
    else if (guide) drawGlyph(ctx, c.ch, x, y, s, GUIDE);
    if (c.p) { ctx.fillStyle = chars[i] ? '#8a847b' : GUIDE; ctx.font = `${s * .34}px CopyKai, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.p, x + s * .92, y + s * .86); }
  }
  if (cur >= 0) { const [x, y, s] = cellXY(cur, size); ctx.strokeStyle = CUR; ctx.lineWidth = Math.max(2, size / 220); ctx.strokeRect(x + 1, y + 1, s - 2, s - 2); }
}

/* 抄經首頁 */
async function renderCopy(id, ...rest) {
  if (id === 'book') return renderCopyBook(...rest);
  if (id) return renderCopyPage(id);
  setTitle('抄經');
  const logs = (await dbAll('logs')).filter(l => l.type === 'copy' && counted(l));
  const tot = {}; logs.forEach(l => { tot[l.itemId] = (tot[l.itemId] || 0) + l.count; });
  const runs = {}; for (const c of COPY_SUTRAS) runs[c.id] = await getCopyRun(c.id);
  view.innerHTML = `
    <div class="card"><ul class="list">${COPY_SUTRAS.map(c => {
      const pages = copyCells(c).length, r = runs[c.id];
      const st = r.pendingDed ? `第 ${r.round} 遍抄完了，還沒迴向` : copyStarted(r) ? `第 ${r.round} 遍・第 ${r.page + 1}/${pages} 頁・這頁寫了 ${copyDone(r)} 字` : `共 ${pages} 頁`;
      return `<li><button class="item-btn" data-id="${c.id}">
        <span><span class="name">${esc(c.name)}</span><br><span class="sub">${st}</span></span>
        <span class="sub">已抄 ${fmtNum(tot['copy:' + c.id] || 0)} 遍 ›</span></button></li>`; }).join('')}</ul></div>
    <button class="btn big" onclick="location.hash='copy/book'">📚 我的抄經本</button>
    <p class="muted small">一次寫一個大字：寫好按「✓ 寫好了」，字會放進上方的整頁，接著寫下一個字。平板用觸控筆寫，手指不會畫到（設定可以打開「手指也能寫」）。寫到哪裡都會自動存。</p>`;
  view.onclick = async e => {
    const b = e.target.closest('.item-btn'); if (!b) return;
    const c = COPY_SUTRAS.find(x => x.id === b.dataset.id), r = runs[c.id];
    if (r.pendingDed) { await finishCopyRound(c, r); renderCopy(); return; }
    location.hash = `copy/${c.id}`;
  };
}

async function finishCopyRound(c, r) {
  if (!await dedicate(`抄經・${c.name} 第 ${r.round} 遍`)) {
    r.pendingDed = true; await kvSet(copyRunKey(c.id), r);
    toast('之後在抄經頁點這部經就可以迴向'); return false;
  }
  await saveRec('logs', { id: `copy-${c.id}-r${r.round}`, type: 'copy', itemId: 'copy:' + c.id, name: '抄經・' + c.name, unit: '遍', count: 1, round: r.round, dedicated: true, ...dedMeta(lastDedTo), at: new Date().toISOString() });
  const done = r.round;
  Object.assign(r, { round: r.round + 1, page: 0, chars: {}, charsAt: {}, drafts: {}, pos: null, pendingDed: false }); // 直接改同一個物件，離開抄經頁時存的才會是新的進度
  await kvSet(copyRunKey(c.id), r);
  toast(`已記錄：抄經・${c.name} 第 ${done} 遍 🙏`);
  return true;
}

/* 抄經頁：上方（或右邊）整頁、下方（或左邊）一個大格子 */
async function renderCopyPage(id) {
  view.onclick = null;
  const c = COPY_SUTRAS.find(x => x.id === id);
  if (!c) { location.hash = 'copy'; return; }
  const run = await getCopyRun(id);
  if (run.pendingDed) { location.hash = 'copy'; return; }
  const pages = copyCells(c);
  // 經文改過時（例如十大願王改成只抄十條願），已寫的字對不上格子（#23）：這一遍從第 1 頁重來；頁數變少時不超出
  const sig = copySig(pages);
  if (run.sig && run.sig !== sig && copyStarted(run)) {
    toast('這部經的內容改過了，這一遍從第 1 頁重新開始');
    Object.assign(run, { page: 0, chars: {}, charsAt: {}, drafts: {}, pos: null });
  }
  run.sig = sig;
  if (run.page >= pages.length) Object.assign(run, { page: pages.length - 1, pos: null });
  setTitle('抄經・' + c.name);
  document.body.classList.add('immersive');
  keepAwake(true);
  const prefs = Object.assign({ ink: 'black', mode: 'trace' }, await kvGet('copyPrefs', {})); // mode：trace 描紅／copy 臨寫
  view.innerHTML = `
    <div class="copy">
      <div class="copy-bar">
        <button class="btn" data-a="leave">‹ 返回</button>
        <span class="copy-title grow">${esc(c.name)}・第 ${run.round} 遍・<b id="pgNo"></b></span>
        <button class="btn" data-a="mode" id="modeBtn"></button>
      </div>
      <div class="copy-main">
        <div class="copy-sheet" id="sheetBox"><canvas id="sheet" aria-label="整頁，點寫過的字可以重寫"></canvas></div>
        <div class="copy-write">
          <div class="copy-boxrow">
            <div class="copy-box" id="boxWrap"><canvas id="bxbg"></canvas><canvas id="bxink"></canvas></div>
            <div class="copy-side"><div id="model" class="copy-model"></div><div class="small muted">接下來</div><div id="nextChars" class="copy-next"></div></div>
          </div>
          <div class="copy-bar">
            <button class="btn" data-a="undo">↶ 上一筆</button>
            <button class="btn" data-a="eraser" id="eraserBtn">🧽 橡皮擦</button>
            <button class="btn" data-a="clear">清除</button>
            <button class="ink-dot" data-ink="black" style="--dot:${INKS.black}" aria-label="黑色墨"></button>
            <button class="ink-dot" data-ink="red" style="--dot:${INKS.red}" aria-label="朱紅墨"></button>
            <span class="grow"></span><span class="small muted" id="cnt"></span>
          </div>
          <div class="copy-bar copy-nav">
            <button class="btn" data-a="prev">◀ 上一字</button>
            <button class="btn primary copy-ok" data-a="ok">✓ 寫好了</button>
            <button class="btn" data-a="next" id="nextBtn">下一字 ▶</button>
          </div>
        </div>
      </div>
    </div>`;
  const sheet = $('#sheet'), bxbg = $('#bxbg'), bxink = $('#bxink');
  const sctx = sheet.getContext('2d'), bctx = bxbg.getContext('2d'), ictx = bxink.getContext('2d');
  let cells = pages[run.page], sheetSize = 0, box = 0, eraser = false, cur = null, sawPen = false, strokes = [];
  const writable = () => cells.map((x, i) => x ? i : -1).filter(i => i >= 0);
  const frontier = () => writable().find(i => !run.chars[i]) ?? -1; // 第一個還沒寫好的字＝原本寫到的地方
  if (run.pos == null || !cells[run.pos]) run.pos = frontier();
  const pageFull = run.pos < 0; // 另一台已經把這頁寫完（同步合併後）：畫好之後直接完成這頁
  if (pageFull) run.pos = writable().at(-1);
  const loadStrokes = () => { strokes = (run.drafts[run.pos] || run.chars[run.pos] || []).map(s => ({ c: s.c, p: s.p.slice() })); };
  const keepDraft = () => { if (run.pos != null && run.pos >= 0) run.drafts[run.pos] = strokes; }; // #25
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => saveCopyRun(id, run), 300); };
  const fingerOk = () => settings.fingerWrite && !sawPen; // 用過筆以後，手掌（觸控）一律不算
  let lastPen = 0, busy = false; // lastPen：筆最後一次碰畫面的時間（#10）；busy：存頁時不收按鈕（#4）

  const drawSheetNow = () => { sctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); drawPage(sctx, sheetSize, cells, run.chars, { cur: run.pos }); };
  const drawBox = () => {
    bctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    bctx.fillStyle = PAPER; bctx.fillRect(0, 0, box, box);
    drawCellGrid(bctx, 1, 1, box - 2, 2);
    if (prefs.mode === 'trace') drawGlyph(bctx, cells[run.pos].ch, 0, 0, box, GUIDE);
    redrawInk();
  };
  const redrawInk = () => { ictx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); ictx.clearRect(0, 0, box, box); drawStrokes(ictx, 0, 0, box, strokes); };
  const showInfo = () => {
    const w = writable(), k = w.indexOf(run.pos), ch = cells[run.pos].ch;
    $('#pgNo').textContent = `第 ${run.page + 1}/${pages.length} 頁`;
    $('#cnt').textContent = `這頁 ${copyDone(run)}/${w.length} 字`;
    $('#modeBtn').textContent = prefs.mode === 'trace' ? '描紅 ⇄ 臨寫' : '臨寫 ⇄ 描紅';
    $('#model').textContent = prefs.mode === 'copy' ? ch : '';
    // 接下來 4 個字（跨頁也接著看）
    const all = pages.flat().filter(Boolean), gi = pages.slice(0, run.page).flat().filter(Boolean).length + k;
    $('#nextChars').textContent = all.slice(gi + 1, gi + 5).map(x => x.ch).join('') || '（最後一字）';
    $('#nextBtn').disabled = !(w[k + 1] != null && w[k + 1] <= frontier() || (frontier() < 0 && w[k + 1] != null));
    $$('.ink-dot').forEach(b => b.classList.toggle('on', b.dataset.ink === prefs.ink && !eraser));
    $('#eraserBtn').classList.toggle('primary', eraser);
  };
  const layout = async () => {
    const fit = (cv, wrap, sz) => { cv.width = cv.height = Math.round(sz * devicePixelRatio); cv.style.width = cv.style.height = sz + 'px'; };
    const sb = $('#sheetBox').getBoundingClientRect(), bw = $('#boxWrap').getBoundingClientRect();
    sheetSize = Math.floor(Math.min(sb.width, sb.height)); box = Math.floor(Math.min(bw.width, bw.height));
    fit(sheet, null, sheetSize); fit(bxbg, null, box); fit(bxink, null, box);
    await loadCopyFont();
    drawSheetNow(); drawBox(); showInfo();
  };
  const goto = (i, keep = true) => { if (keep) keepDraft(); run.pos = i; loadStrokes(); save(); drawSheetNow(); drawBox(); showInfo(); };

  // 大格子寫字
  // 座標存到小數 3 位、壓力 1 位：資料小一點，同步比較快（#1）
  const pos = e => { const r = bxink.getBoundingClientRect(); return [+((e.clientX - r.left) / box).toFixed(3), +((e.clientY - r.top) / box).toFixed(3), e.pointerType === 'pen' ? +(e.pressure || .5).toFixed(1) : .5]; };
  const eraseAt = ([x, y]) => {
    const n = strokes.length;
    strokes = strokes.filter(s => !s.p.some(([a, b]) => Math.hypot(a - x, b - y) < .05));
    if (strokes.length !== n) { redrawInk(); keepDraft(); save(); }
  };
  bxink.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') { sawPen = true; lastPen = Date.now(); }
    if (e.pointerType === 'touch' && !fingerOk()) return; // 手指、手掌不畫
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); try { bxink.setPointerCapture(e.pointerId); } catch (_) { /* 沒有實體指標時忽略 */ }
    const p = pos(e);
    if (eraser) { cur = { erase: true, id: e.pointerId }; eraseAt(p); return; }
    cur = { id: e.pointerId, s: { c: prefs.ink, p: [p] } };
    strokes.push(cur.s); drawStrokes(ictx, 0, 0, box, [cur.s]);
  });
  bxink.addEventListener('pointermove', e => {
    if (!cur || e.pointerId !== cur.id) return;
    const co = e.getCoalescedEvents?.(); // 筆的細點（比較滑順）；拿不到就用這一個
    for (const ev of co && co.length ? co : [e]) {
      const p = pos(ev);
      if (cur.erase) { eraseAt(p); continue; }
      const pts = cur.s.p, last = pts[pts.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < .004) continue;
      pts.push(p);
      ictx.lineCap = 'round'; ictx.lineJoin = 'round'; ictx.strokeStyle = INKS[cur.s.c] || INKS.black;
      strokePiece(ictx, 0, 0, box, pts, strokeW(pts, box), pts.length - 1, true); // 只畫新的一段（尾巴先接到筆尖，放筆後整個重畫）
    }
  });
  const end = e => { if (cur && e.pointerId === cur.id) { const wasInk = !cur.erase; cur = null; if (wasInk) redrawInk(); keepDraft(); save(); } };
  bxink.addEventListener('pointerup', end); bxink.addEventListener('pointercancel', end);

  // 點整頁上寫過的字 → 跳過去重寫（Q9）
  sheet.addEventListener('click', e => {
    const r = sheet.getBoundingClientRect(), s = sheetSize / GRID;
    const col = Math.floor((sheetSize - (e.clientX - r.left)) / s), row = Math.floor((e.clientY - r.top) / s);
    const i = col * GRID + row;
    if (cells[i] && (run.chars[i] || i === frontier())) goto(i);
    else if (cells[i]) toast('還沒寫到這個字');
  });

  const onResize = () => layout();
  window.addEventListener('resize', onResize);
  pageCleanup = () => { window.removeEventListener('resize', onResize); keepDraft(); clearTimeout(saveT); return saveCopyRun(id, run); };
  loadStrokes(); await layout();

  // 這頁寫完（三Q10）：存成圖（只有格線和手寫字），換下一頁；整部寫完迴向
  async function finishPage() {
    const out = document.createElement('canvas'); out.width = out.height = 1000;
    drawPage(out.getContext('2d'), 1000, cells, run.chars, { guide: false });
    const blob = await new Promise(res => out.toBlob(res, 'image/webp', .85));
    // 圖的 id 固定（經＋遍＋頁），兩台都完成同一頁也只會有一張
    await saveCopy({ id: `${c.id}-r${run.round}-p${run.page + 1}`, sutraId: c.id, name: c.name, round: run.round, page: run.page + 1, pages: pages.length, image: blob, at: new Date().toISOString() });
    toast(`第 ${run.page + 1} 頁完成 🙏`);
    Object.assign(run, { page: run.page + 1, chars: {}, charsAt: {}, drafts: {}, pos: null });
    if (run.page >= pages.length) {
      run.pendingDed = true; await kvSet(copyRunKey(id), run);
      await finishCopyRound(c, run);
      location.hash = 'copy'; return;
    }
    cells = pages[run.page]; run.pos = frontier(); loadStrokes();
    await kvSet(copyRunKey(id), run);
    drawSheetNow(); drawBox(); showInfo();
  }
  if (pageFull) await finishPage();

  view.onclick = async e => {
    // 筆剛碰過畫面 1.5 秒內的手指／手掌點擊不算（#10）：寫字時手掌常壓到下面的按鈕
    if (e.pointerType === 'touch' && Date.now() - lastPen < 1500) return;
    if (busy) return; // 正在存這一頁（#4）
    const dot = e.target.closest('[data-ink]');
    if (dot) { prefs.ink = dot.dataset.ink; eraser = false; kvSet('copyPrefs', prefs); showInfo(); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    const w = writable(), k = w.indexOf(run.pos);
    if (a === 'leave') { location.hash = 'copy'; return; }
    if (a === 'mode') { prefs.mode = prefs.mode === 'trace' ? 'copy' : 'trace'; kvSet('copyPrefs', prefs); drawBox(); showInfo(); return; }
    if (a === 'undo') { strokes.pop(); redrawInk(); keepDraft(); save(); return; }
    if (a === 'eraser') { eraser = !eraser; showInfo(); return; }
    if (a === 'clear') { if (strokes.length && confirm('清除這個字？')) { strokes = []; redrawInk(); keepDraft(); save(); } return; } // #10
    if (a === 'prev') { if (k > 0) goto(w[k - 1]); else toast('這是這頁的第一個字'); return; }
    if (a === 'next') { if (!$('#nextBtn').disabled) goto(w[k + 1]); return; }
    if (a === 'ok') {
      if (!strokes.length) { toast('還沒寫'); return; }
      run.chars[run.pos] = strokes; run.charsAt[run.pos] = new Date().toISOString(); delete run.drafts[run.pos];
      const f = frontier();
      if (f >= 0) { goto(f, false); return; } // 回到原本寫到的地方（重寫時）或下一個字
      busy = true; $('.copy-ok').disabled = true;
      try { await finishPage(); } finally { busy = false; const b = $('.copy-ok'); if (b) b.disabled = false; }
    }
  };
}

/** 存抄經進度：先和已存的（可能剛從另一台同步來）合併再寫，才不會把另一台寫的字蓋掉 */
async function saveCopyRun(id, run) {
  const cur = await kvGet(copyRunKey(id), null);
  if (cur && !run.pendingDed) {
    const m = mergeCopyRun(copyShared(cur), copyShared(run));
    if (m.round === run.round && m.page === run.page) Object.assign(run, m);
    // 已存的進度比手上的還前面（另一台已經換頁或寫完這遍，#8）：不要用舊頁蓋回去
    else { Object.assign(run, m, { drafts: {}, pos: null }); return; }
  }
  await kvSet(copyRunKey(id), run);
}
/** 經文排格子的指紋：經文改過時用來發現已寫的字會對錯格（#23） */
function copySig(pages) {
  const t = pages.flat().map(x => x ? x.ch + (x.p || '') : '_').join('');
  let h = 0; for (const ch of t) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return t.length + '-' + h.toString(36);
}

/** 存一頁抄經圖，排進待同步（圖檔上傳到雲端硬碟「抄經」資料夾） */
async function saveCopy(rec) {
  rec.updatedAt = new Date().toISOString();
  await dbPut('copies', rec);
  await withQueue(q => { if (!q.copies.includes(rec.id)) q.copies.push(rec.id); });
  scheduleSync();
}

/* 我的抄經本：依經、依遍數整理，點進去一頁一頁看 */
async function renderCopyBook(sutraId, round) {
  setTitle('我的抄經本');
  const all = (await dbAll('copies')).sort((a, b) => a.at.localeCompare(b.at));
  const urls = []; pageCleanup = () => urls.forEach(u => URL.revokeObjectURL(u));
  if (sutraId) {
    const ps = all.filter(r => r.sutraId === sutraId && String(r.round) === String(round)).sort((a, b) => a.page - b.page);
    const name = COPY_SUTRAS.find(c => c.id === sutraId)?.name || sutraId;
    view.innerHTML = `<div class="sutra-head"><button class="btn" onclick="location.hash='copy/book'">‹ 返回</button></div>
      <h2 class="book-h">${esc(name)}・第 ${esc(round)} 遍</h2>
      <p class="book-sign">${esc(settings.dharmaName || '')} 敬書</p>
      ${ps.map(r => { let src = ''; if (r.image) { src = URL.createObjectURL(r.image); urls.push(src); }
        return `<figure class="book-page">${src ? `<img src="${src}" alt="第 ${r.page} 頁">` : '<div class="empty">這頁的圖在雲端硬碟（這台沒有副本）</div>'}<figcaption>第 ${r.page} 頁・${fmtDay(dayKey(r.at))}</figcaption></figure>`; }).join('')}`;
    view.onclick = null; return;
  }
  const groups = {};
  all.forEach(r => { const k = r.sutraId + '|' + r.round; (groups[k] ||= []).push(r); });
  const keys = Object.keys(groups).sort((a, b) => groups[b].at(-1).at.localeCompare(groups[a].at(-1).at));
  view.innerHTML = `<div class="sutra-head"><button class="btn" onclick="location.hash='copy'">‹ 抄經</button></div>
    ${keys.length ? `<div class="card"><ul class="list">${keys.map(k => { const g = groups[k], [sid, rd] = k.split('|');
      const name = COPY_SUTRAS.find(c => c.id === sid)?.name || sid, total = g[0].pages || copyCells(COPY_SUTRAS.find(c => c.id === sid)).length;
      return `<li><button class="item-btn" data-k="${esc(k)}"><span><span class="name">${esc(name)}・第 ${esc(rd)} 遍</span><br>
        <span class="sub">${fmtDay(dayKey(g[0].at))}${dayKey(g.at(-1).at) !== dayKey(g[0].at) ? ' ～ ' + fmtDay(dayKey(g.at(-1).at)) : ''}</span></span>
        <span class="sub">${g.length}/${total} 頁 ›</span></button></li>`; }).join('')}</ul></div>` : '<div class="empty">還沒有抄完的頁面</div>'}`;
  view.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { const [s, r] = b.dataset.k.split('|'); location.hash = `copy/book/${s}/${r}`; } };
}

/* ---------- 心情日記 ---------- */
async function renderDiary(action, id) {
  if (action === 'new' || action === 'edit') return renderDiaryForm(id);
  setTitle('日記');
  const list = (await dbAll('diary')).sort((a, b) => b.at.localeCompare(a.at));
  const groups = {};
  list.forEach(r => (groups[dayKey(r.at)] ||= []).push(r));
  const cp = await todayPic('calli');
  view.innerHTML = `
    ${cp ? `<figure class="calli"><img src="${cp.url}" alt="${esc(cp.title)}"><figcaption class="pic-cap">${picCaption(cp)}</figcaption></figure>` : ''}
    <a class="btn primary big" href="https://justin-n8n.github.io/diary/" style="display:block;text-align:center;text-decoration:none">✍️ 到「阿輝的心情日誌」寫日記</a>
    <p class="small muted">日記搬到心情日誌了（47）。下面是這裡的舊日記，都還留著。</p>
    ${list.length ? Object.entries(groups).map(([k, rs]) => `
      <div class="day-head">${fmtDay(k)}・${rs.length} 篇${settings.startDate && k < settings.startDate ? '（測試期間）' : ''}</div>
      ${rs.map(r => `<div class="card">
        ${r.text ? `<div class="entry">${esc(r.text)}</div>` : ''}
        ${r.thanks?.length ? `<div class="thanks-list"><b>🙏 感恩</b><ol>${r.thanks.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>` : ''}
        ${r.audio ? `<audio controls preload="none" data-blob="${r.id}" style="width:100%;margin-top:6px"></audio>` : r.audioFileId ? '<div class="small muted">🎧 錄音存在雲端硬碟</div>' : ''}
        <div style="margin-top:6px">${(r.moods || []).map(m => `<span class="tag">${esc(m)}</span>`).join('')}${r.fourIt ? `<span class="tag">🪷 ${esc(r.fourIt)}</span>` : ''}</div>
        <div class="entry-meta"><span>${fmtTime(r.at)}・${r.share ? '🤝 給小輝看' : '🔒 只有自己'}</span>
          <span><button class="link-btn" data-edit="${r.id}">編輯</button><button class="link-btn" data-del="${r.id}">刪除</button></span></div>
      </div>`).join('')}`).join('') : '<div class="empty">還沒有日記</div>'}`;
  const urls = [];
  $$('audio[data-blob]').forEach(a => { const rec = list.find(x => x.id === a.dataset.blob); if (rec?.audio) { const u = URL.createObjectURL(rec.audio); urls.push(u); a.src = u; } });
  pageCleanup = () => urls.forEach(u => URL.revokeObjectURL(u));
  view.onclick = async e => {
    const ed = e.target.closest('[data-edit]'); if (ed) { location.hash = `diary/edit/${ed.dataset.edit}`; return; }
    const del = e.target.closest('[data-del]');
    if (del && confirm('確定刪除這篇日記？刪了就找不回來（除非有匯出備份）。')) { await delRec('diary', del.dataset.del); renderDiary(); toast('已刪除'); }
  };
}

async function renderDiaryForm(id) {
  view.onclick = null;
  const old = id ? (await dbAll('diary')).find(r => r.id === id) : null;
  const r = old ? { ...old, moods: [...(old.moods || [])] } : { id: uid(), text: '', moods: [], fourIt: '', share: false, at: new Date().toISOString() };
  setTitle(old ? '編輯日記' : '寫日記');
  const draft = !old ? await kvGet('diaryDraft', '') : '';
  let vmode = await kvGet('voiceMode', 'both');
  view.innerHTML = `
    <div class="card">
      <label class="field"><span>${old ? fmtDay(dayKey(r.at)) + ' ' + fmtTime(r.at) : '今天的心情'}</span><textarea id="txt" placeholder="今天發生了什麼？心裡有什麼感受？（也可以按下面的 🎤 用說的）">${esc(old ? r.text : draft)}</textarea></label>
      <div class="voice">
        <button class="btn" id="micBtn">🎤 用說的</button>
        <div class="chips small" id="vmode">${VOICE_MODES.map(([v, l]) => `<button class="chip ${vmode === v ? 'on' : ''}" data-vmode="${v}">${l}</button>`).join('')}</div>
        <div id="interim" class="small muted"></div>
        <div id="audioBox" class="small"></div>
      </div>
      <p class="small muted" style="margin:14px 0 6px">🙏 今天感恩的三件事（寫一件也很好）</p>
      <ol class="thanks-in" id="thanks">${(r.thanks?.length > 3 ? r.thanks : [...(r.thanks || []), '', '', ''].slice(0, 3)).map((t, i) => `<li><input type="text" class="thx" value="${esc(t)}" placeholder="${['例如：家人準備的早餐', '例如：同事幫了一個忙', '例如：今天身體平安'][i] || ''}"></li>`).join('')}</ol>
      <button class="link-btn" data-a="moreThanks">＋ 再一件</button>
      <p class="small muted" style="margin:14px 0 6px">心情（可複選）</p>
      <div class="chips" id="moods">${moodList().map(m => `<button class="chip ${r.moods.includes(m) ? 'on' : ''}" data-mood="${esc(m)}">${esc(m)}</button>`).join('')}</div>
      <p class="small muted" style="margin:14px 0 6px">四它：這件事我正在…</p>
      <div class="chips" id="four">${FOUR_ITS.map(f => `<button class="chip ${r.fourIt === f ? 'on' : ''}" data-four="${f}">${f}</button>`).join('')}</div>
      <label class="switch" style="margin-top:12px"><input type="checkbox" id="share" ${r.share ? 'checked' : ''}> 給小輝看</label>
      <p class="small muted" style="margin:0">勾了以後，這篇的文字會寫進每週的「修行週摘要」，放在 34 專案資料夾（公司筆電也看得到）。錄音不會放進去。</p>
    </div>
    <div class="row"><button class="btn" data-a="cancel">取消</button><button class="btn primary grow" id="save">儲存</button></div>`;
  const txt = $('#txt');
  const saveDraft = () => { if (!old) kvSet('diaryDraft', txt.value); };
  txt.oninput = saveDraft;

  // ---- 語音：錄音（MediaRecorder）＋轉文字（Web Speech API） ----
  let audioBlob = r.audio || null, audioChanged = false, objUrl = null;
  let recorder = null, stream = null, recog = null, recording = false, recogFailed = false;
  const showAudio = () => {
    if (objUrl) URL.revokeObjectURL(objUrl);
    objUrl = audioBlob ? URL.createObjectURL(audioBlob) : null;
    $('#audioBox').innerHTML = audioBlob
      ? `<audio controls src="${objUrl}" style="width:100%;margin-top:8px"></audio><button class="link-btn" data-a="rmAudio">刪除這段錄音</button>`
      : r.audioFileId ? '🎧 這篇的錄音存在雲端硬碟（這支手機沒有副本）' : '';
  };
  const setMicUi = () => {
    const b = $('#micBtn'); if (!b) return;
    b.textContent = recording ? '⏹ 說完了' : '🎤 用說的';
    b.classList.toggle('primary', recording);
  };
  const note = msg => { const el = $('#interim'); if (el) el.textContent = msg; };
  const micErr = e => ({ NotAllowedError: '麥克風權限沒有允許。', NotFoundError: '找不到麥克風。', NotReadableError: '麥克風被別的 App 佔用中（例如通話、錄音）。' }[e.name]
    || '無法使用麥克風：' + (e.message || e.name));
  const appendText = t => {
    t = t.trim(); if (!t) return;
    const v = txt.value;
    const sep = !v || /[\s，。！？、；：,.!?]$/.test(v) ? '' : '，';
    txt.value = v + sep + t; saveDraft();
  };
  const startRecog = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { note(vmode === 'text' ? '這支手機不支援語音轉文字' : '這支手機不支援語音轉文字，這次只錄音'); return; }
    recogFailed = false;
    recog = new SR(); recog.lang = 'zh-TW'; recog.continuous = true; recog.interimResults = true;
    recog.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) appendText(t); else interim += t;
      }
      note(interim ? '…' + interim : '');
    };
    recog.onerror = e => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      recogFailed = true;
      note({ network: '沒有網路，無法轉文字（錄音照常）', 'not-allowed': '沒有麥克風權限', 'service-not-allowed': '這支手機不允許語音轉文字',
        'audio-capture': '麥克風被錄音佔用，無法同時轉文字。可以把模式改成「只轉文字」或「只錄音」' }[e.error] || '轉文字發生問題：' + e.error);
    };
    recog.onend = () => { if (recording && !recogFailed) { try { recog.start(); } catch (_) { /* 已在跑 */ } } };
    try { recog.start(); } catch (e) { note('轉文字無法開始：' + e.message); }
  };
  // 10/21：Justin 從主畫面 App 按了沒反應、也沒跳權限視窗 → 一按就顯示狀態，卡住或被封鎖時說明怎麼開
  const MIC_HELP = '請打開麥克風權限：用 Chrome 開 justin-n8n.github.io/xiuxing → 網址列左邊的圖示 → 權限 → 麥克風 →「允許」。'
    + '如果還是不行：手機的「設定 → 應用程式 → Chrome → 權限 → 麥克風」也要允許。改完把這個 App 關掉重開。';
  const micFail = msg => {
    const el = $('#interim'); if (el) el.innerHTML = `<div class="mic-help">⚠️ ${esc(msg)}<br>${esc(MIC_HELP)}</div>`;
  };
  let starting = false;
  const startVoice = async () => {
    if (starting) return;
    if (vmode !== 'text' && audioBlob && !confirm('要重錄嗎？原本的錄音會被取代。')) return;
    if (!navigator.mediaDevices?.getUserMedia) { micFail('這個瀏覽器不能使用麥克風。'); return; }
    try { // 已經被封鎖的話，Chrome 不會再跳視窗，直接說明
      const st = await navigator.permissions?.query({ name: 'microphone' });
      if (st?.state === 'denied') { micFail('麥克風權限被封鎖了，所以不會跳出詢問視窗。'); return; }
    } catch (_) { /* 有些瀏覽器不支援查詢，直接試 */ }
    starting = true;
    const b = $('#micBtn'); if (b) { b.textContent = '⏳ 正在開啟麥克風…'; b.disabled = true; }
    note('正在開啟麥克風…（如果跳出詢問，請按「允許」）');
    const slow = setTimeout(() => {
      if (!starting) return;
      starting = false; if (b) { b.disabled = false; b.textContent = '🎤 再試一次'; }
      micFail('5 秒了麥克風還沒有回應，可能是權限視窗沒有顯示出來。');
    }, 5000);
    const done = () => { starting = false; clearTimeout(slow); if (b) b.disabled = false; setMicUi(); };
    if (vmode === 'text') {
      // 只轉文字：先拿一次麥克風權限（拿到就放掉），才知道權限有沒有問題
      try { const s0 = await navigator.mediaDevices.getUserMedia({ audio: true }); s0.getTracks().forEach(t => t.stop()); }
      catch (e) { done(); micFail(micErr(e)); return; }
    }
    if (vmode !== 'text') {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => window.MediaRecorder?.isTypeSupported?.(t));
        recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        const chunks = [];
        recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        const rec = recorder;
        recorder.onstop = () => {
          audioBlob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); audioChanged = true;
          stream?.getTracks().forEach(t => t.stop()); stream = null; showAudio();
          stopped?.(); stopped = null;
        };
        recorder.start(1000);
      } catch (e) { done(); micFail(micErr(e)); return; }
    }
    done();
    recording = true; setMicUi(); note('請說…');
    if (vmode !== 'audio') startRecog();
    keepAwake(true);
  };
  let stopped = null;
  /** 停止錄音；回傳的 Promise 等錄音檔真的收好才完成（最多 3 秒，#7） */
  const stopVoice = () => {
    if (!recording) return Promise.resolve();
    recording = false;
    try { recog?.stop(); } catch (_) { /* 已停 */ }
    recog = null;
    let wait = Promise.resolve();
    if (recorder && recorder.state !== 'inactive') {
      wait = Promise.race([new Promise(res => { stopped = res; }), new Promise(res => setTimeout(res, 3000))]);
      recorder.stop();
    }
    recorder = null; setMicUi(); keepAwake(false);
    setTimeout(() => { if (!recording && !recogFailed) note(''); }, 1500);
    return wait;
  };
  pageCleanup = async () => { await stopVoice(); if (objUrl) URL.revokeObjectURL(objUrl); };
  showAudio();

  view.onclick = async e => {
    if (e.target.id === 'micBtn') { recording ? stopVoice() : startVoice(); return; }
    const vm = e.target.closest('[data-vmode]');
    if (vm) {
      if (recording) { toast('先按「說完了」再換模式'); return; }
      vmode = vm.dataset.vmode; kvSet('voiceMode', vmode);
      $$('#vmode .chip').forEach(b => b.classList.toggle('on', b.dataset.vmode === vmode)); return;
    }
    const m = e.target.closest('[data-mood]');
    if (m) { const v = m.dataset.mood; r.moods = r.moods.includes(v) ? r.moods.filter(x => x !== v) : [...r.moods, v]; m.classList.toggle('on'); return; }
    const f = e.target.closest('[data-four]');
    if (f) { r.fourIt = r.fourIt === f.dataset.four ? '' : f.dataset.four; $$('#four .chip').forEach(b => b.classList.toggle('on', b.dataset.four === r.fourIt)); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'rmAudio' && confirm('刪除這段錄音？')) { audioBlob = null; audioChanged = true; showAudio(); return; }
    if (a === 'moreThanks') { $('#thanks').insertAdjacentHTML('beforeend', '<li><input type="text" class="thx"></li>'); $('#thanks li:last-child input').focus(); return; }
    if (a === 'cancel') { stopVoice(); history.back(); return; }
    if (e.target.id === 'save') {
      await stopVoice(); // 等錄音檔收好才存（#7）
      r.text = txt.value.trim(); r.share = $('#share').checked;
      r.thanks = $$('#thanks .thx').map(i => i.value.trim()).filter(Boolean); // 空的不存（Q2）
      if (!r.text && !audioBlob && !r.thanks.length) { toast('還沒有寫內容、感恩或錄音'); return; }
      if (audioChanged) { r.audio = audioBlob; r.audioFileId = ''; }
      await saveRec('diary', r);
      if (!old) await kvDel('diaryDraft');
      toast('日記已儲存'); location.hash = 'diary';
    }
  };
}

/* ---------- 設定 ---------- */
async function renderSettings() {
  setTitle('設定');
  setTab('');
  const theme = localStorage.getItem('theme') || 'auto';
  const customList = (arr, kind) => arr.length ? `<ul class="list">${arr.map((x, i) => `<li class="row" style="padding:8px 0"><span class="grow">${esc(x.name || x)}${x.unit ? `（${esc(x.unit)}）` : ''}</span><button class="link-btn" data-rm="${kind}:${i}">移除</button></li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">（還沒有）</p>';
  view.innerHTML = `
    <div class="card">
      <h2>❓ 說明</h2>
      <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn" href="#help/use">📖 使用說明</a><a class="btn" href="#help/maint">🛠️ 維護說明</a></div>
    </div>
    <div class="card">
      <h2>我的名字</h2>
      <label class="field"><span>名字（封面「＿＿的修行日誌」）</span><input type="text" id="myName" value="${esc(settings.myName)}"></label>
      <label class="field"><span>法名（抄經署名「＿＿ 敬書」、師兄稱呼）</span><input type="text" id="dharmaName" value="${esc(settings.dharmaName)}"></label>
      <label class="field"><span>小名（打氣話用）</span><input type="text" id="nickName" value="${esc(settings.nickName)}"></label>
      <button class="btn primary" id="nameSave">儲存</button>
    </div>
    <div class="card">
      <h2>迴向文</h2>
      <textarea id="ded" style="min-height:120px">${esc(settings.dedication)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn" id="dedReset">恢復預設</button><button class="btn primary" id="dedSave">儲存</button></div>
      <h2 style="margin-top:16px">迴向給誰</h2>
      <p class="small muted" style="margin-top:0">一行一位，迴向時可以勾選。名單只存在你的手機和雲端硬碟，不會進公開程式，也不會寫進週摘要。</p>
      <textarea id="dedWhoList" style="min-height:96px">${esc((settings.dedicateTo || []).join('\n'))}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary" id="dedWhoSave">儲存名單</button></div>
    </div>
    <div class="card">
      <h2>功課內容與順序</h2>
      <p class="small muted" style="margin-top:0">勾選「整套功課」要念哪幾項，用 ↑ ↓ 調整順序。自訂經典加入後會出現在最下面（預設不勾）。</p>
      <ul class="list" id="setOrder">${setOrder().map((x, i, arr) => { const s = sutraItems().find(y => y.id === x.id); return `
        <li class="row" style="padding:6px 0"><label class="switch grow" style="margin:0"><input type="checkbox" data-son="${esc(x.id)}" ${x.on ? 'checked' : ''}> ${esc(s.name)}</label>
          <button class="btn" data-mv="${i}:-1" ${i ? '' : 'disabled'} aria-label="往上">↑</button><button class="btn" data-mv="${i}:1" ${i < arr.length - 1 ? '' : 'disabled'} aria-label="往下">↓</button></li>`; }).join('')}</ul>
      <div class="row" style="margin-top:8px"><button class="btn" id="setReset">恢復課誦本順序</button></div>
      <label class="switch" style="margin-top:12px"><input type="checkbox" id="showDiamond" ${settings.showDiamond ? 'checked' : ''}> 顯示金剛經（CBETA 版，可單念、可加進功課）</label>
    </div>
    <div class="card">
      <h2>抄經</h2>
      <label class="switch"><input type="checkbox" id="fingerWrite" ${settings.fingerWrite ? 'checked' : ''}> 手指也能寫（手機用；平板用觸控筆時請關掉，手掌才不會畫到）</label>
    </div>
    <div class="card">
      <h2>佛像與圖片</h2>
      <p class="small muted" style="margin-top:0">圖片放在你的雲端硬碟「修行紀錄_私人資料／佛像及圖片」，開了雲端同步就會自動下載到這台（不放進公開的程式）。檔名開頭：<b>佛像_</b>（封面、禮佛、打坐背景，每天輪一張）、<b>處方籤_</b>（心靈處方籤）、<b>墨寶_</b>（日記頁最上面）。</p>
      <div id="picStatus" class="small" style="margin-bottom:8px"></div>
      <div class="row"><button class="btn" id="picSync">重新下載圖片</button></div>
      <label class="switch" style="margin-top:12px"><input type="checkbox" id="bowFirst" ${settings.bowFirst ? 'checked' : ''}> 念經前先禮佛（顯示今天的佛像，合掌問訊再開始）</label>
    </div>
    <div class="card">
      <h2>正式啟用日</h2>
      <p class="small muted" style="margin-top:0">三段全部做完後再填。填了以後，首頁和累積只算這天以後的紀錄（之前的測試紀錄保留，不會刪）。</p>
      <div class="row"><input type="date" id="startDate" value="${esc(settings.startDate)}" style="max-width:12em"><button class="btn" id="startSave">儲存</button></div>
    </div>
    <div class="card">
      <h2>自訂經典（沒有內建經文，用自己的經本念）</h2>
      ${customList(settings.customSutras, 'customSutras')}
      <div class="row" style="margin-top:8px"><input type="text" id="newSutra" placeholder="例如：阿彌陀經" class="grow" style="flex:1"><input type="text" id="newSutraUnit" value="遍" style="width:4em"><button class="btn" data-add="customSutras">加入</button></div>
    </div>
    <div class="card">
      <h2>自訂佛號／咒語（計數器）</h2>
      ${customList(settings.customChants, 'customChants')}
      <div class="row" style="margin-top:8px"><input type="text" id="newChant" placeholder="例如：地藏王菩薩" style="flex:1"><input type="text" id="newChantUnit" value="聲" style="width:4em"><button class="btn" data-add="customChants">加入</button></div>
    </div>
    <div class="card">
      <h2>自訂心情標籤</h2>
      ${customList(settings.customMoods, 'customMoods')}
      <div class="row" style="margin-top:8px"><input type="text" id="newMood" placeholder="例如：慚愧" style="flex:1"><button class="btn" data-add="customMoods">加入</button></div>
    </div>
    <div class="card">
      <h2>外觀</h2>
      <div class="chips" id="theme">${[['auto', '跟手機'], ['light', '淺色'], ['dark', '深色']].map(([v, l]) => `<button class="chip ${theme === v ? 'on' : ''}" data-theme="${v}">${l}</button>`).join('')}</div>
    </div>
    <div class="card">
      <h2>雲端同步（存到你的 Google 雲端硬碟）</h2>
      <p class="small muted" style="margin-top:0">照 34 專案的「雲端同步_設定步驟」部署 Apps Script 後，把網址和你自己設定的密語填在這裡。每次存檔都會自動同步，沒網路時等有網路再送。</p>
      <label class="field"><span>Apps Script 網址</span><input type="text" id="syncUrl" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"></label>
      <label class="field"><span>密語（和 Apps Script 裡設定的一樣）</span><input type="password" id="syncPass" autocomplete="off"></label>
      <div class="row"><button class="btn primary" id="syncSave">儲存並測試</button><button class="btn" id="syncNowBtn">立即同步</button><button class="btn" id="syncPull">從雲端還原</button></div>
      <div id="syncStatus" class="small" style="margin-top:10px"></div>
    </div>
    <div class="card">
      <h2>備份</h2>
      <p class="small muted" style="margin-top:0">還沒開雲端同步前，資料只存在這支手機，建議每週匯出一次，存到雲端硬碟的私人資料夾（不要放進專案資料夾）。備份檔不含錄音和抄經圖（這兩樣靠雲端同步）。</p>
      <div class="row"><button class="btn primary" id="export">匯出備份</button><label class="btn" style="display:inline-flex;align-items:center">匯入備份<input type="file" id="import" accept="application/json,.json" hidden></label></div>
    </div>
    <p class="small muted">修行紀錄 v${APP_VERSION}・34.修行紀錄App。經文依《佛教朝暮課誦本》與法鼓文化《觀音法門》，僅供個人修行使用；金剛經為 CBETA（CC BY-NC-SA 3.0 TW）。流水聲：Wikimedia Commons 公有領域錄音。抄經字型：霞鶩文楷 TC（SIL OFL 1.1）。</p>`;

  view.onchange = async e => {
    const son = e.target.dataset?.son;
    if (son) { const o = setOrder(); o.find(x => x.id === son).on = e.target.checked; settings.setOrder = o; await saveSettings(); return; }
    if (e.target.id === 'showDiamond') { settings.showDiamond = e.target.checked; await saveSettings(); renderSettings(); }
    if (e.target.id === 'bowFirst') { settings.bowFirst = e.target.checked; await saveSettings(); toast(settings.bowFirst ? '念經前會先禮佛' : '念經前不顯示佛像'); }
    if (e.target.id === 'fingerWrite') { settings.fingerWrite = e.target.checked; await saveSettings(); toast(settings.fingerWrite ? '手指也能寫了' : '只有觸控筆能寫'); }
  };
  view.onclick = async e => {
    const mv = e.target.closest('[data-mv]')?.dataset.mv;
    if (mv) {
      const [i, d] = mv.split(':').map(Number), o = setOrder();
      [o[i], o[i + d]] = [o[i + d], o[i]]; settings.setOrder = o; await saveSettings(); renderSettings(); return;
    }
    if (e.target.id === 'setReset' && confirm('恢復成課誦本的 9 項與順序？')) { settings.setOrder = null; await saveSettings(); renderSettings(); return; }
    if (e.target.id === 'nameSave') {
      settings.myName = $('#myName').value.trim(); settings.dharmaName = $('#dharmaName').value.trim(); settings.nickName = $('#nickName').value.trim();
      // 沒改過的預設名字也要送上雲端（週摘要標題、另一台要用）：當成這次有改
      ['myName', 'dharmaName', 'nickName'].forEach(k => { delete settingsSaved[k]; });
      await saveSettings(); toast('名字已儲存');
    }
    if (e.target.id === 'dedSave') { settings.dedication = $('#ded').value.trim() || DEFAULT_DEDICATION; await saveSettings(); toast('迴向文已儲存'); }
    if (e.target.id === 'dedWhoSave') {
      settings.dedicateTo = [...new Set($('#dedWhoList').value.split('\n').map(x => x.trim().slice(0, 20)).filter(Boolean))].slice(0, 30);
      $('#dedWhoList').value = settings.dedicateTo.join('\n');
      await saveSettings(); toast('迴向名單已儲存');
    }
    if (e.target.id === 'dedReset') { $('#ded').value = DEFAULT_DEDICATION; }
    if (e.target.id === 'startSave') { settings.startDate = $('#startDate').value; await saveSettings(); toast(settings.startDate ? `正式啟用日：${settings.startDate}` : '已清除正式啟用日'); }
    const add = e.target.closest('[data-add]')?.dataset.add;
    if (add) {
      if (add === 'customMoods') {
        const v = $('#newMood').value.trim(); if (!v || moodList().includes(v)) { toast(v ? '已經有這個標籤' : '請輸入名稱'); return; }
        settings.customMoods.push(v);
      } else {
        const isS = add === 'customSutras';
        const name = $(isS ? '#newSutra' : '#newChant').value.trim();
        const unit = $(isS ? '#newSutraUnit' : '#newChantUnit').value.trim() || (isS ? '遍' : '聲');
        if (!name) { toast('請輸入名稱'); return; }
        settings[add].push({ id: 'c-' + uid(), name, unit });
      }
      await saveSettings(); renderSettings(); toast('已加入');
    }
    const rm = e.target.closest('[data-rm]')?.dataset.rm;
    if (rm) {
      const [kind, i] = rm.split(':');
      if (!confirm('移除這一項？（已經記過的紀錄不會刪）')) return;
      settings[kind].splice(Number(i), 1); await saveSettings(); renderSettings();
    }
    // 只找「外觀」那三個按鈕：網頁最外層 <html> 選了淺色／深色時也有 data-theme，不能被當成按鈕（10/21 手機深色時設定頁每點一下就重畫的原因）
    const th = e.target.closest('#theme [data-theme]')?.dataset.theme;
    if (th) { localStorage.setItem('theme', th); applyTheme(); renderSettings(); }
    if (e.target.id === 'export') exportData();
    if (e.target.id === 'syncSave') {
      const cfg = await kvGet('sync', {});
      const url = $('#syncUrl').value.trim(), pass = $('#syncPass').value;
      if (url && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) { toast('網址要是 https://script.google.com/…/exec'); return; }
      Object.assign(cfg, { url, pass: pass || cfg.pass || '' });
      if (!url) { cfg.pass = ''; await kvSet('sync', cfg); toast('已關閉雲端同步'); renderSyncStatus(); return; }
      await kvSet('sync', cfg); $('#syncPass').value = '';
      try { const j = await syncPost(cfg, { action: 'ping' }); toast('連線成功：' + (j.message || 'ok')); await enqueueAll(); syncNow(true); }
      catch (err) { toast('連線失敗：' + err.message); }
      renderSyncStatus();
    }
    if (e.target.id === 'syncNowBtn') { await syncNow(true); renderSyncStatus(); }
    if (e.target.id === 'syncPull') pullFromCloud();
    if (e.target.id === 'picSync') {
      const cfg = await kvGet('sync', {});
      if (!cfg.url || !cfg.pass) { toast('要先設定雲端同步'); return; }
      e.target.disabled = true; toast('下載中…');
      try { const n = await syncPics(cfg, true); toast(n ? `下載了 ${n} 張` : '圖片都是最新的'); } finally { e.target.disabled = false; renderPicStatus(); }
    }
  };
  $('#import').onchange = e => importData(e.target.files[0]);
  const cfg = await kvGet('sync', {});
  $('#syncUrl').value = cfg.url || '';
  $('#syncPass').placeholder = cfg.pass ? '（已設定，不用重填）' : '';
  renderSyncStatus();
  renderPicStatus();
}

async function renderPicStatus() {
  const el = $('#picStatus'); if (!el) return;
  const ps = await kvGet('pics', []), err = await kvGet('picError', '');
  const n = k => ps.filter(p => p.kind === k).length;
  el.innerHTML = (ps.length ? `這台已有：佛像 ${n('buddha')} 張、處方籤 ${n('bless')} 張、墨寶 ${n('calli')} 張` : '<span class="muted">這台還沒有圖片</span>')
    + (err ? `<br><span style="color:#b2463a">${esc(err)}</span>` : '');
}

async function renderSyncStatus() {
  const el = $('#syncStatus'); if (!el) return;
  const cfg = await kvGet('sync', {}), n = await pendingCount();
  el.innerHTML = !cfg.url ? '<span class="muted">尚未設定</span>'
    : `${cfg.lastAt ? `上次同步：${fmtDay(dayKey(cfg.lastAt))} ${fmtTime(cfg.lastAt)}` : '還沒同步過'}・待同步 ${n} 筆`
      + (cfg.lastError ? `<br><span style="color:#b2463a">上次失敗：${esc(cfg.lastError)}</span>` : '');
}

/** 第一次接上雲端時，把手機上已有的紀錄全部排進待同步 */
async function enqueueAll() {
  const [logs, diary, copies, kvs] = await Promise.all([dbAll('logs'), dbAll('diary'), dbAll('copies'), dbAll('kv')]);
  // 進度與設定：v0.6.0 以前存的沒有時間，補上（補的時候就會排進待同步）
  for (const r of kvs) if (SYNC_KEY.test(r.k) && !r.at && !r.deleted) await kvSet(r.k, r.v);
  await withQueue(q => {
    kvs.forEach(r => { if (SYNC_KEY.test(r.k) && r.at && !q.state.includes(r.k)) q.state.push(r.k); });
    copies.forEach(c => { if (c.image && !c.imageFileId && !q.copies.includes(c.id)) q.copies.push(c.id); });
    logs.forEach(l => { if (!q.logs.includes(l.id)) q.logs.push(l.id); });
    diary.forEach(d => {
      if (!q.diary.includes(d.id)) q.diary.push(d.id);
      if (d.audio && !d.audioFileId && !q.audio.includes(d.id)) q.audio.push(d.id);
    });
  });
}

/** 從雲端還原：換手機或清掉資料時用；同一筆以比較新的為準，錄音留在雲端硬碟 */
async function pullFromCloud() {
  const cfg = await kvGet('sync', {});
  if (!cfg.url) { toast('還沒設定雲端同步'); return; }
  if (!confirm('從雲端硬碟把全部的紀錄、日記、進度、設定、抄經圖重新抓一次？\n平常會自動同步，不用按；資料怪怪的時候再用。同一筆以比較新的為準。')) return;
  try {
    const j = await syncPost(cfg, { action: 'pull', since: '' }); // 全部重抓一次
    const ch = await applyPull(j, cfg);
    cfg.lastPull = j.now; await kvSet('sync', cfg);
    toast(`還原完成：紀錄 ${ch.recs} 筆、刪除 ${ch.dels} 筆、進度與設定 ${ch.keys.size} 項、抄經 ${ch.pics} 頁`);
  } catch (err) { toast('還原失敗：' + err.message); }
}

function applyTheme() {
  let t = 'auto'; try { t = localStorage.getItem('theme') || 'auto'; } catch (e) { /* 無法讀就用預設 */ }
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
}

async function exportData() {
  // 錄音檔太大，不放進備份檔（有開雲端同步的話，錄音在雲端硬碟）
  const data = { app: 'xiuxing', version: APP_VERSION, exportedAt: new Date().toISOString(), settings, logs: await dbAll('logs'), diary: (await dbAll('diary')).map(stripAudio) };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `修行紀錄備份_${todayKey().replace(/-/g, '')}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`已匯出：紀錄 ${data.logs.length} 筆、日記 ${data.diary.length} 篇`);
}

async function importData(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'xiuxing') throw new Error('不是修行紀錄的備份檔');
    if (!confirm(`匯入 紀錄 ${data.logs?.length || 0} 筆、日記 ${data.diary?.length || 0} 篇？\n同一筆以比較新的為準；這台的錄音會保留。`)) return;
    // 本機那筆比較新就不蓋；日記的錄音不在備份檔裡，保留本機的（#2）
    const newer = (a, b) => String(a.updatedAt || a.at || '') > String(b.updatedAt || b.at || '');
    for (const l of data.logs || []) { const cur = await getRec('logs', l.id); if (!cur || !newer(cur, l)) await saveRec('logs', l, false); }
    for (const d of data.diary || []) {
      const cur = await getRec('diary', d.id);
      if (cur && newer(cur, d)) continue;
      delete d.hasAudio;
      if (cur?.audio) d.audio = cur.audio;
      if (cur?.audioFileId && !d.audioFileId) d.audioFileId = cur.audioFileId;
      await saveRec('diary', d, false);
    }
    if (data.settings && confirm('也要套用備份檔裡的設定（迴向文、自訂項目、正式啟用日）嗎？')) { settings = Object.assign(settings, data.settings); await saveSettings(); }
    toast('匯入完成'); renderSettings();
  } catch (err) { alert('匯入失敗：' + err.message); }
}

/** v0.11.0：地藏王菩薩改成內建佛號。之前自己在「自訂佛號」加的同名項目：紀錄與念到一半的聲數搬過來，再移除自訂的那一項 */
async function migrateBuiltinChants() {
  const dup = settings.customChants.filter(c => BUILTIN_CHANTS.some(b => b.name === String(c.name).trim()));
  if (!dup.length) return;
  for (const c of dup) {
    const to = BUILTIN_CHANTS.find(b => b.name === String(c.name).trim()).id;
    for (const l of (await dbAll('logs')).filter(l => l.itemId === c.id)) await saveRec('logs', { ...l, itemId: to });
    const n = await kvGet('chant:' + c.id, 0);
    if (n && !(await kvGet('chant:' + to, 0))) await kvSet('chant:' + to, n); // 兩台都搬時不會加兩次
    if (await kvRaw('chant:' + c.id)) await kvDel('chant:' + c.id);
  }
  settings.customChants = settings.customChants.filter(c => !dup.includes(c));
  await saveSettings();
}

/* ---------- 啟動 ---------- */
let DEVICE = ''; // 這台機器的代號（只存在這台）：分辨「打坐中」是哪一台（#9）
(async function start() {
  applyTheme();
  await loadSettings();
  await migrateBuiltinChants().catch(() => {});
  DEVICE = await kvGet('deviceId', '');
  if (!DEVICE) { DEVICE = uid(); await kvSet('deviceId', DEVICE); }
  navigator.storage?.persist?.().catch(() => {}); // 請瀏覽器不要在空間不足時清掉這個 App 的資料（#15）
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // 每天第一次打開先看封面（Q2；只看這台，不同步）
  if (['', '#home'].includes(location.hash) && await kvGet('coverDay', '') !== todayKey()) history.replaceState(null, '', location.pathname + location.search + '#cover');
  route();
  window.addEventListener('online', () => syncNow(false));
  setTimeout(() => syncNow(false), 2000);
  let lastWake = 0; // 從別的 App 切回來時同步一次（10 秒內只算一次）
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && Date.now() - lastWake > 10000) { lastWake = Date.now(); syncNow(false); }
    // 切到背景時，有還沒送的就馬上送（#28）
    if (document.visibilityState === 'hidden' && await pendingCount()) { syncKeepalive = true; try { await syncNow(false); } finally { syncKeepalive = false; } }
  });
})();
