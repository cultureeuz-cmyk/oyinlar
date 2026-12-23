/* Do‘st bilan internet orqali o‘yin — o‘z serverimizsiz.

   Yurishlar ochiq MQTT vositachilari orqali uzatiladi. Bir vaqtda bir nechtasiga ulanamiz: bittasi ishlasa yetarli.
   Taklif havolasidagi maxfiy kod (token) dan xona nomi va shifr kaliti hosil qilinadi, vositachi faqat shifrlangan matnni ko‘radi.

   Har bir o‘yinchi faqat O‘Z hujjatini yozadi (retain): h — taklif qilgan, g — qo‘shilgan odam. Hujjatda yurishlarning to‘liq
   ro‘yxati bor, shuning uchun aloqa uzilsa ham yoki do‘st keyinroq kirsa ham holat o‘zi tiklanadi. */
"use strict";

const RELAYS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"];
const utf8 = new TextEncoder(), utf8d = new TextDecoder();
const b64url = b => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const newToken = kind => (kind === "chess" ? "c" : "s") + b64url(crypto.getRandomValues(new Uint8Array(16)));
const validToken = t => /^[cs][\w-]{22}$/.test(t || "");
const tokenKind = t => t[0] === "c" ? "chess" : "checkers";

// ---------------------------------------------------------------- eng kichik MQTT 3.1.1 mijozi (QoS 0)
class Relay {
  constructor(url, topics, onMessage, onState) { Object.assign(this, { url, topics, onMessage, onState }); this.up = false; this.closed = false; this.delay = 2000; this.open(); }
  static packet(type, ...parts) {
    const body = []; for (const p of parts) body.push(...p);
    let n = body.length; const len = [];
    do { let b = n & 127; n >>= 7; if (n) b |= 128; len.push(b); } while (n);
    return new Uint8Array([type, ...len, ...body]);
  }
  static str(s) { const b = utf8.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  open() {
    clearTimeout(this.retry); if (this.closed) return;
    let ws; try { ws = this.ws = new WebSocket(this.url, "mqtt"); } catch { return this.later(); }
    ws.binaryType = "arraybuffer"; this.buf = new Uint8Array(0); this.heard = Date.now();
    ws.onopen = () => ws.send(Relay.packet(0x10, Relay.str("MQTT"), [4, 2, 0, 60], Relay.str("oyin" + b64url(crypto.getRandomValues(new Uint8Array(9))).replace(/\W/g, "0"))));
    ws.onmessage = e => { if (ws === this.ws) { this.heard = Date.now(); this.feed(new Uint8Array(e.data)); } };
    ws.onclose = () => { if (ws === this.ws) this.later(); };
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (Date.now() - this.heard > (this.up ? 25000 : 12000)) this.drop(); else if (this.up) this.send(new Uint8Array([0xC0, 0]));
    }, 12000);
  }
  drop() { const ws = this.ws; this.ws = null; try { ws.close(); } catch {} this.later(); }
  later() {
    clearInterval(this.timer); clearTimeout(this.retry); if (this.up) { this.up = false; this.onState(); }
    if (this.closed) return; this.retry = setTimeout(() => this.open(), this.delay); this.delay = Math.min(this.delay * 2, 30000);
  }
  wake() { if (!this.closed && !this.up && (!this.ws || this.ws.readyState > 1)) { this.delay = 2000; this.open(); } }
  send(p) { if (this.ws && this.ws.readyState === 1) this.ws.send(p); }
  feed(chunk) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length);
    let at = 0;
    while (b.length - at >= 2) {
      let len = 0, mul = 1, i = at + 1, more = true;
      while (more && i < b.length && i < at + 5) { len += (b[i] & 127) * mul; mul *= 128; more = b[i++] > 127; }
      if (more) { if (i >= at + 5) return this.drop(); break; }
      if (len > 65536) return this.drop();
      if (b.length - i < len) break;
      const type = b[at] >> 4, qos = b[at] >> 1 & 3, body = b.subarray(i, i + len); at = i + len;
      if (type === 2) {
        if (body[1] !== 0) return this.drop();
        this.up = true; this.delay = 2000;
        this.send(Relay.packet(0x82, [0, 1], ...this.topics.map(t => [...Relay.str(t), 0]))); this.onState();
      } else if (type === 3) {
        const n = body[0] << 8 | body[1]; this.onMessage(utf8d.decode(body.subarray(2, 2 + n)), body.slice(2 + n + (qos ? 2 : 0)));
      }
    }
    this.buf = b.slice(at);
  }
  publish(topic, data, retain) { if (this.up) this.send(Relay.packet(retain ? 0x31 : 0x30, Relay.str(topic), data)); }
  close() { this.closed = true; clearTimeout(this.retry); clearInterval(this.timer); const ws = this.ws; this.ws = null; this.up = false; try { ws.close(); } catch {} }
}

// ---------------------------------------------------------------- xona
const LOST_AFTER = 12000;                                    // shuncha vaqt belgi kelmasa — aloqa uzilgan
const LOSE_AFTER = 60;                                       // uzilgandan keyin shuncha soniyada qaytmasa — mag‘lubiyat
const other = c => c === "w" ? "b" : "w";

/** Yangi xona ma’lumoti (telefonda saqlanadi) */
function newRoom(token, role, name, color) {
  return { token, kind: tokenKind(token), role, name, color: color || null, peer: null, guest: null, game: 0, moves: [], draw: -1, peerDraw: -1, end: null, seq: Date.now(), peerSeq: 0, t: Date.now() };
}
/** Mening rangim: har revanshda almashadi */
function roomColor(r) { if (!r.color) return null; const host = r.game % 2 ? other(r.color) : r.color; return r.role === "h" ? host : other(host); }

/** Kelgan yurishlar mavjudini davom ettiradimi va qoidaga to‘g‘rimi */
function extendsLegally(kind, mine, theirs) {
  if (!Array.isArray(theirs) || theirs.length > 600 || theirs.some(m => typeof m !== "string") || mine.some((m, i) => theirs[i] !== m)) return false;
  for (let n = mine.length; n < theirs.length; n++) if (!Engines[kind].state(theirs.slice(0, n)).legal.includes(theirs[n])) return false;
  return true;
}

class Online {
  /** room — saqlanadigan holat; pid — shu telefon belgisi; on(hodisa) — ekran yangilash */
  constructor(room, pid, on) { this.r = room; this.pid = pid; this.on = on; this.seen = 0; this.echo = 0; this.freshAt = 0; this.gone = false; this.armed = -1; this.away = 0; this.warn = null; this.over = false; this.relays = []; this.stopped = false; this.start(); }
  async start() {
    const hash = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(s + this.r.token)));
    const base = "oyin-uz/" + [...(await hash("xona:")).slice(0, 16)].map(x => x.toString(16).padStart(2, "0")).join("") + "/";
    this.key = await crypto.subtle.importKey("raw", await hash("kalit:"), "AES-GCM", false, ["encrypt", "decrypt"]);
    if (this.stopped) return;
    const peer = this.r.role === "h" ? "g" : "h";
    this.t = { doc: base + this.r.role, beat: base + this.r.role + "b", peerDoc: base + peer, peerBeat: base + peer + "b" };
    this.relays = RELAYS.map(u => new Relay(u, [this.t.peerDoc, this.t.peerBeat, this.t.beat], (t, d) => this.message(t, d), () => { this.announce(); this.on("link"); }));
    this.last = Date.now(); let n = 0;
    this.timer = setInterval(() => { if (++n % 5 === 0) { this.beat(); this.on("link"); } this.tick(); }, 1000);
    this.wake = () => { if (!document.hidden) { this.relays.forEach(x => x.wake()); this.beat(); } else this.bye(); };
    addEventListener("online", this.wake); document.addEventListener("visibilitychange", this.wake);
  }
  stop() {
    this.bye(); this.stopped = true; clearInterval(this.timer); const list = this.relays; setTimeout(() => list.forEach(x => x.close()), 400);
    if (this.wake) { removeEventListener("online", this.wake); document.removeEventListener("visibilitychange", this.wake); }
  }
  get linked() { return this.relays.some(x => x.up); }
  get peerOnline() { return !this.gone && Date.now() - this.seen < LOST_AFTER; }
  get joined() { return this.r.role === "h" ? !!this.r.guest : this.r.guest === this.pid; }

  bye() { if (this.t && this.key) this.send(this.t.beat, { gone: true }, false); }

  /** Har soniyada: kimning aloqasi uzilgan va necha soniya qolgan.
      Hukmni faqat o‘z aloqasi borligi tasdiqlangan (o‘z belgisi vositachidan qaytib kelgan) tomon chiqaradi. */
  tick() {
    const now = Date.now(), gap = now - this.last, had = this.warn; this.last = now;
    const fresh = now - this.echo < LOST_AFTER; this.warn = null;
    if (fresh && (!this.freshAt || gap > 3000)) this.freshAt = now; if (!fresh) this.freshAt = 0;
    if (!this.joined || this.over || this.armed !== this.r.game || document.hidden || gap > 3000) this.away = 0;
    else if (!fresh) { this.away = 0; this.warn = { me: true, left: Math.max(0, LOSE_AFTER - Math.floor((now - this.echo - LOST_AFTER) / 1000)) }; }
    else if (this.gone || now - Math.max(this.seen, this.freshAt) > LOST_AFTER) {
      this.warn = { me: false, left: LOSE_AFTER - ++this.away };
      if (this.away >= LOSE_AFTER) { this.warn = null; this.away = 0; this.r.end = { type: "timeout", by: other(roomColor(this.r)) }; this.changed(); this.on("end"); return; }
    } else this.away = 0;
    if (had || this.warn) this.on("warn");
  }

  async send(topic, obj, retain) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const box = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: utf8.encode(topic) }, this.key, utf8.encode(JSON.stringify(obj))));
    const data = new Uint8Array(12 + box.length); data.set(iv); data.set(box, 12);
    if (!this.stopped || obj.gone) this.relays.forEach(x => x.publish(topic, data, retain));
  }
  announce() { if (this.r.role === "h" || this.r.color) this.publish(); this.beat(); }
  publish() {
    const r = this.r, d = { id: this.pid, name: r.name, game: r.game, moves: r.moves, draw: r.draw, end: r.end, seq: r.seq };
    if (r.role === "h") { d.color = r.color; d.guest = r.guest; }
    if (this.t) this.send(this.t.doc, d, true);
  }
  beat() { if (this.t && !document.hidden) this.send(this.t.beat, { got: this.r.peerSeq, game: this.r.game }, false); }
  changed() { this.r.seq = Math.max(this.r.seq + 1, Date.now()); this.r.t = Date.now(); this.publish(); }

  async message(topic, data) {
    if (topic === this.t.beat) { this.echo = Date.now(); return; }
    let d;
    try { d = JSON.parse(utf8d.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12), additionalData: utf8.encode(topic) }, this.key, data.slice(12)))); } catch { return; }
    if (this.stopped) return;
    if (topic === this.t.peerBeat) {
      const was = this.peerOnline;
      if (d.gone) { this.gone = true; this.on("link"); return; }
      this.gone = false; this.seen = Date.now(); if (d.game === this.r.game && this.joined) this.armed = d.game; if (!was) { this.beat(); this.on("link"); }
      if (d.got < this.r.seq && (this.r.role === "h" || this.r.color)) this.publish();       // do‘stda eski nusxa — qayta yuboramiz
      return;
    }
    if (topic === this.t.peerDoc) { try { this.merge(d); } catch (e) { console.warn("Noto‘g‘ri ma’lumot", e); } }
  }

  merge(d) {
    const r = this.r;
    if (!Number.isInteger(d.seq) || d.seq <= r.peerSeq || !Number.isInteger(d.game)) return;
    let event = null;
    if (r.role === "h") {
      if (r.guest && r.guest !== d.id) return;                       // joy band: birinchi qo‘shilgan odam o‘ynaydi
      if (!r.guest) { r.guest = String(d.id); event = "joined"; }
    } else {
      if (d.guest && d.guest !== this.pid) { this.on("busy"); return; }
      if (d.color !== "w" && d.color !== "b") return;
      const first = !r.color; r.color = d.color;
      if (d.guest && !r.guest) { r.guest = d.guest; event = "joined"; }
      if (first) setTimeout(() => this.publish());
    }
    r.peerSeq = d.seq; r.peer = String(d.name || "Do‘stingiz").slice(0, 24);
    if (d.game > r.game && extendsLegally(r.kind, [], d.moves)) {
      Object.assign(r, { game: d.game, moves: d.moves, draw: -1, peerDraw: -1, end: null }); event = "rematch";
    }
    if (d.game === r.game) {
      if (d.moves.length > r.moves.length && extendsLegally(r.kind, r.moves, d.moves)) { r.moves = d.moves; r.draw = -1; event = event || "move"; }
      const cut = d.end && d.end.type === "timeout" && d.end.by === roomColor(r);
      if (r.end && r.end.type === "timeout" && r.end.by !== roomColor(r) && (cut || (d.end && d.end.net))) {      // ikkalasi bir-birini uzilgan deb bilgan — durang
        r.end = { type: "draw", net: true }; event = "end"; this.r.seq = Math.max(r.seq + 1, Date.now()); setTimeout(() => this.publish());
      } else if (d.end && !r.end) {
        if (cut) { r.end = { type: "timeout", by: roomColor(r) }; event = "end"; }
        else if (d.end.type === "resign") { r.end = { type: "resign", by: other(roomColor(r)) }; event = "end"; }
        else if (d.end.type === "draw" && r.draw >= 0 && d.end.n === r.draw) { r.end = { type: "draw", n: r.draw }; event = "end"; }
      }
      const offer = Number.isInteger(d.draw) ? d.draw : -1;
      if (offer !== r.peerDraw) { r.peerDraw = offer; if (offer === r.moves.length && !r.end) event = event || "offer"; }
    }
    r.t = Date.now();
    if (event === "joined" && r.role === "h") this.changed();
    this.beat(); this.on(event || "sync");
  }

  move(m) { this.r.moves = this.r.moves.concat(m); this.r.draw = -1; this.changed(); }
  resign() { this.r.end = { type: "resign", by: roomColor(this.r) }; this.changed(); }
  offerDraw() { this.r.draw = this.r.moves.length; this.changed(); }
  acceptDraw() { this.r.end = { type: "draw", n: this.r.peerDraw }; this.changed(); }
  rematch() { Object.assign(this.r, { game: this.r.game + 1, moves: [], draw: -1, peerDraw: -1, end: null }); this.changed(); }
}
