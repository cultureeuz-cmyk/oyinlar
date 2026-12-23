/* Shaxmat va shashka: qoidalar + bot. Serverga murojaat qilmaydi — hammasi telefonda hisoblanadi.
   Sahifada oddiy skript sifatida, bot o‘ylayotganda esa alohida oqimda (Worker) ishlaydi. */
"use strict";

const MATE = 100000;
const FILE_NAMES = "abcdefgh";
class Timeout extends Error {}
const rnd = n => Math.floor(Math.random() * n);

// ================================================================ SHAXMAT
// Doska 0x88: katak = qator * 16 + ustun. Dona: 1 piyoda, 2 ot, 3 fil, 4 rux, 5 farzin, 6 shoh; qora — manfiy.
const Chess = (() => {
  const N = [31, 33, 14, 18, -31, -33, -14, -18], B = [15, 17, -15, -17], R = [1, -1, 16, -16], K = B.concat(R);
  const LET = " PNBRQK";
  const EP = 1, CASTLE = 2, DOUBLE = 4;
  const name = s => FILE_NAMES[s & 7] + ((s >> 4) + 1);
  const parse = n => FILE_NAMES.indexOf(n[0]) + (+n[1] - 1) * 16;

  // Zobrist kalitlari (doimiy urug‘ bilan)
  let seed = 987654321;
  const r32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const table = n => Int32Array.from({ length: n }, r32);
  const ZA = table(13 * 128), ZB = table(13 * 128), CA = table(16), CB = table(16), EA = table(8), EB = table(8);
  const TA = r32(), TB = r32();

  const mask = new Uint8Array(128).fill(15);          // qaysi katakka tegilsa, qaysi rokirovka huquqi yo‘qoladi
  mask[4] = 12; mask[0] = 13; mask[7] = 14; mask[116] = 3; mask[112] = 7; mask[119] = 11;

  class Position {
    constructor(fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1") {
      this.b = new Int8Array(128); this.kings = [0, 0]; this.stack = []; this.ha = 0; this.hb = 0;
      const [rows, turn, cast, ep, half] = fen.split(" ");
      rows.split("/").forEach((row, i) => {
        let f = 0;
        for (const c of row) {
          if (c >= "1" && c <= "8") { f += +c; continue; }
          const t = LET.indexOf(c.toUpperCase());
          this.set((7 - i) * 16 + f, c === c.toUpperCase() ? t : -t); f++;
        }
      });
      this.turn = turn === "w" ? 1 : -1;
      this.castle = (cast.includes("K") ? 1 : 0) | (cast.includes("Q") ? 2 : 0) | (cast.includes("k") ? 4 : 0) | (cast.includes("q") ? 8 : 0);
      this.ep = ep === "-" ? -1 : parse(ep);
      this.half = +half || 0;
      this.keys = [this.key()];
    }
    set(s, p) {
      const old = this.b[s];
      if (old) { this.ha ^= ZA[(old + 6) * 128 + s]; this.hb ^= ZB[(old + 6) * 128 + s]; }
      this.b[s] = p;
      if (p) { this.ha ^= ZA[(p + 6) * 128 + s]; this.hb ^= ZB[(p + 6) * 128 + s]; }
      if (p === 6) this.kings[0] = s; else if (p === -6) this.kings[1] = s;
    }
    key() {
      let a = this.ha ^ CA[this.castle], b = this.hb ^ CB[this.castle];
      if (this.turn < 0) { a ^= TA; b ^= TB; }
      if (this.ep >= 0) {                              // faqat haqiqatan urish mumkin bo‘lsa hisobga olamiz
        const d = -16 * this.turn, me = this.turn;
        const l = this.ep + d - 1, r = this.ep + d + 1;
        if ((!(l & 0x88) && this.b[l] === me) || (!(r & 0x88) && this.b[r] === me)) { a ^= EA[this.ep & 7]; b ^= EB[this.ep & 7]; }
      }
      return (a >>> 0) * 2097152 + (b & 0x1fffff);
    }
    attacked(s, by) {                                  // s katakka «by» rangi hujum qilyaptimi
      const b = this.b;
      for (const d of [15, 17]) { const f = s - d * by; if (!(f & 0x88) && b[f] === by) return true; }
      for (const d of N) { const f = s + d; if (!(f & 0x88) && b[f] === 2 * by) return true; }
      for (let i = 0; i < 8; i++) {
        const d = K[i], slider = i < 4 ? 3 : 4;
        let f = s + d, first = true;
        while (!(f & 0x88)) {
          const p = b[f] * by;
          if (p) { if (p === slider || p === 5 || (first && p === 6)) return true; break; }
          if (b[f]) break;
          first = false; f += d;
        }
      }
      return false;
    }
    inCheck(side = this.turn) { return this.attacked(this.kings[side > 0 ? 0 : 1], -side); }
    pseudo(capsOnly) {
      const out = [], b = this.b, me = this.turn;
      const pawn = (from, to, flag) => {
        const r = to >> 4;
        if (r === 0 || r === 7) for (const p of [5, 4, 3, 2]) out.push(from | to << 7 | p << 14);
        else out.push(from | to << 7 | flag << 17);
      };
      for (let s = 0; s < 128; s++) {
        if (s & 0x88) { s += 7; continue; }
        const p = b[s] * me;
        if (p <= 0) continue;
        if (p === 1) {
          const f = s + 16 * me;
          for (const t of [f - 1, f + 1]) {
            if (t & 0x88) continue;
            if (b[t] * me < 0) pawn(s, t, 0); else if (t === this.ep) pawn(s, t, EP);
          }
          if (!capsOnly && !b[f]) {
            pawn(s, f, 0);
            const g = f + 16 * me;
            if ((s >> 4) === (me > 0 ? 1 : 6) && !b[g]) pawn(s, g, DOUBLE);
          }
          continue;
        }
        const dirs = p === 2 ? N : p === 3 ? B : p === 4 ? R : K, slide = p >= 3 && p <= 5;
        for (const d of dirs) {
          let t = s + d;
          while (!(t & 0x88)) {
            const q = b[t] * me;
            if (q > 0) break;
            if (q < 0) { out.push(s | t << 7); break; }
            if (!capsOnly) out.push(s | t << 7);
            if (!slide) break;
            t += d;
          }
        }
        if (p === 6 && !capsOnly) {
          const c = me > 0 ? this.castle & 3 : this.castle >> 2;
          if (c && !this.attacked(s, -me)) {
            if ((c & 1) && !b[s + 1] && !b[s + 2] && !this.attacked(s + 1, -me)) out.push(s | (s + 2) << 7 | CASTLE << 17);
            if ((c & 2) && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.attacked(s - 1, -me)) out.push(s | (s - 2) << 7 | CASTLE << 17);
          }
        }
      }
      return out;
    }
    make(m) {
      const from = m & 127, to = m >> 7 & 127, promo = m >> 14 & 7, flag = m >> 17, me = this.turn;
      const p = this.b[from], cap = this.b[to];
      this.stack.push([m, cap, this.castle, this.ep, this.half]);
      if (cap) this.set(to, 0);
      this.set(from, 0); this.set(to, promo ? promo * me : p);
      if (flag === EP) this.set(to - 16 * me, 0);
      if (flag === CASTLE) { const k = to > from; this.set(k ? to + 1 : to - 2, 0); this.set(k ? to - 1 : to + 1, 4 * me); }
      this.castle &= mask[from] & mask[to];
      this.ep = flag === DOUBLE ? from + 16 * me : -1;
      this.half = (cap || p === me) ? 0 : this.half + 1;
      this.turn = -me;
      this.keys.push(this.key());
    }
    unmake() {
      const [m, cap, castle, ep, half] = this.stack.pop();
      this.keys.pop();
      const from = m & 127, to = m >> 7 & 127, promo = m >> 14 & 7, flag = m >> 17;
      this.turn = -this.turn;
      const me = this.turn, p = promo ? me : this.b[to];
      this.set(to, 0); this.set(from, p);
      if (cap) this.set(to, cap);
      if (flag === EP) this.set(to - 16 * me, -me);
      if (flag === CASTLE) { const k = to > from; this.set(k ? to - 1 : to + 1, 0); this.set(k ? to + 1 : to - 2, 4 * me); }
      this.castle = castle; this.ep = ep; this.half = half;
    }
    legal(capsOnly) {
      const me = this.turn;
      return this.pseudo(capsOnly).filter(m => { this.make(m); const ok = !this.inCheck(me); this.unmake(); return ok; });
    }
    repeats() {
      const k = this.keys, last = k[k.length - 1]; let n = 0;
      for (let i = k.length - 1; i >= 0 && i >= k.length - 1 - this.half; i -= 2) if (k[i] === last) n++;
      return n;
    }
    drawnMaterial() {                                  // mot qilib bo‘lmaydigan kam dona
      let knights = 0; const bishops = [];
      for (let s = 0; s < 128; s++) {
        if (s & 0x88) continue;
        const p = Math.abs(this.b[s]);
        if (p === 1 || p === 4 || p === 5) return false;
        if (p === 2) knights++;
        if (p === 3) bishops.push(((s >> 4) + (s & 7)) & 1);
      }
      if (knights) return knights === 1 && !bishops.length;
      return bishops.every(c => c === bishops[0]);
    }
  }

  const uci = m => name(m & 127) + name(m >> 7 & 127) + (m >> 14 & 7 ? LET[m >> 14 & 7].toLowerCase() : "");
  function find(pos, u) { return pos.legal().find(m => uci(m) === u); }

  function san(pos, m) {
    const from = m & 127, to = m >> 7 & 127, promo = m >> 14 & 7, flag = m >> 17, t = Math.abs(pos.b[from]);
    const cap = pos.b[to] || flag === EP;
    let s;
    if (flag === CASTLE) s = to > from ? "O-O" : "O-O-O";
    else if (t === 1) s = (cap ? FILE_NAMES[from & 7] + "x" : "") + name(to) + (promo ? "=" + LET[promo] : "");
    else {
      const same = pos.legal().filter(x => (x >> 7 & 127) === to && (x & 127) !== from && Math.abs(pos.b[x & 127]) === t).map(x => x & 127);
      let d = "";
      if (same.length) {
        if (!same.some(x => (x & 7) === (from & 7))) d = FILE_NAMES[from & 7];
        else if (!same.some(x => x >> 4 === from >> 4)) d = String((from >> 4) + 1);
        else d = name(from);
      }
      s = LET[t] + d + (cap ? "x" : "") + name(to);
    }
    pos.make(m);
    if (pos.inCheck()) s += pos.legal().length ? "+" : "#";
    pos.unmake();
    return s;
  }

  /** Yurishlar ro‘yxatidan ekran uchun holat */
  function state(moves) {
    const pos = new Position(), history = [];
    for (const u of moves) { const m = find(pos, u); if (!m) throw new Error("Noto‘g‘ri yurish: " + u); history.push(san(pos, m)); pos.make(m); }
    const pieces = {};
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && pos.b[s]) pieces[name(s)] = (pos.b[s] > 0 ? "w" : "b") + LET[Math.abs(pos.b[s])];
    const legal = pos.legal().map(uci), check = pos.inCheck();
    let result = null, reason = "";
    if (!legal.length) {
      if (check) { result = pos.turn > 0 ? "b" : "w"; reason = "Mot"; } else { result = "d"; reason = "Pat"; }
    } else if (pos.drawnMaterial()) { result = "d"; reason = "Mot qilish uchun donalar yetarli emas"; }
    else if (pos.repeats() >= 3) { result = "d"; reason = "Holat uch marta takrorlandi"; }
    else if (pos.half >= 100) { result = "d"; reason = "50 yurish davomida urish ham, piyoda yurishi ham bo‘lmadi"; }
    const last = moves.length ? moves[moves.length - 1] : null;
    return { kind: "chess", turn: pos.turn > 0 ? "w" : "b", pieces, legal: result ? [] : legal, history, result, reason,
      check: check ? name(pos.kings[pos.turn > 0 ? 0 : 1]) : null, last: last ? [last.slice(0, 2), last.slice(2, 4)] : [] };
  }

  // ---------------------------------------------------------------- bot
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const PST = [null,
    [0,0,0,0,0,0,0,0, 5,10,10,-20,-20,10,10,5, 5,-5,-10,0,0,-10,-5,5, 0,0,0,20,20,0,0,0, 5,5,10,25,25,10,5,5, 10,10,20,30,30,20,10,10, 50,50,50,50,50,50,50,50, 0,0,0,0,0,0,0,0],
    [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,5,5,0,-20,-40, -30,5,10,15,15,10,5,-30, -30,0,15,20,20,15,0,-30, -30,5,15,20,20,15,5,-30, -30,0,10,15,15,10,0,-30, -40,-20,0,0,0,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    [-20,-10,-10,-10,-10,-10,-10,-20, -10,5,0,0,0,0,5,-10, -10,10,10,10,10,10,10,-10, -10,0,10,10,10,10,0,-10, -10,5,5,10,10,5,5,-10, -10,0,5,10,10,5,0,-10, -10,0,0,0,0,0,0,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    [0,0,0,5,5,0,0,0, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 5,10,10,10,10,10,10,5, 0,0,0,0,0,0,0,0],
    [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,5,0,0,0,0,-10, -10,5,5,5,5,5,0,-10, 0,0,5,5,5,5,0,-5, -5,0,5,5,5,5,0,-5, -10,0,5,5,5,5,0,-10, -10,0,0,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    [20,30,10,0,0,10,30,20, 20,20,0,0,0,0,20,20, -10,-20,-20,-20,-20,-20,-20,-10, -20,-30,-30,-40,-40,-30,-30,-20, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30]];
  const KEND = [-50,-30,-30,-30,-30,-30,-30,-50, -30,-30,0,0,0,0,-30,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-20,-10,0,0,-10,-20,-30, -50,-40,-30,-20,-20,-30,-40,-50];

  function evaluate(pos) {
    const b = pos.b; let score = 0, queens = 0, minors = 0, wb = 0, bb = 0;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = b[r * 16 + f]; if (!p) continue;
      const t = p > 0 ? p : -p;
      if (t === 6) continue;
      if (t === 5) queens++; else if (t > 1) minors++;
      if (p === 3) wb++; else if (p === -3) bb++;
      if (p > 0) score += VAL[t] + PST[t][r * 8 + f]; else score -= VAL[t] + PST[t][(7 - r) * 8 + f];
    }
    const kt = queens === 0 || (queens <= 2 && minors <= 2) ? KEND : PST[6];
    const w = pos.kings[0], k = pos.kings[1];
    score += kt[(w >> 4) * 8 + (w & 7)] - kt[(7 - (k >> 4)) * 8 + (k & 7)];
    if (wb >= 2) score += 30; if (bb >= 2) score -= 30;
    return score * pos.turn;
  }

  class Search {
    constructor(pos, deadline, noise) { this.p = pos; this.deadline = deadline; this.noise = noise; this.nodes = 0; this.tt = new Map(); this.killers = []; }
    tick() { if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) throw new Timeout(); }
    order(moves, ply, best) {
      const b = this.p.b, k = this.killers[ply] || [];
      const scored = moves.map(m => {
        if (m === best) return [1e7, m];
        const v = b[m >> 7 & 127], ep = m >> 17 === EP; let s = 0;
        if (v || ep) s = 1e5 + (ep ? 1000 : VAL[Math.abs(v)] * 10 - VAL[Math.abs(b[m & 127])]);
        if (m >> 14 & 7) s += 9e4;
        if (k.includes(m)) s += 5e4;
        return [s, m];
      });
      scored.sort((x, y) => y[0] - x[0]);
      return scored.map(x => x[1]);
    }
    quiesce(alpha, beta, depth) {
      this.tick();
      const stand = evaluate(this.p);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (depth > 6) return alpha;
      const me = this.p.turn;
      for (const m of this.order(this.p.pseudo(true), 99, 0)) {
        this.p.make(m);
        if (this.p.inCheck(me)) { this.p.unmake(); continue; }
        const s = -this.quiesce(-beta, -alpha, depth + 1);
        this.p.unmake();
        if (s >= beta) return beta;
        if (s > alpha) alpha = s;
      }
      return alpha;
    }
    negamax(depth, alpha, beta, ply) {
      this.tick();
      const p = this.p;
      if (p.repeats() >= 2 || p.half >= 100) return 0;
      const key = p.keys[p.keys.length - 1], hit = this.tt.get(key);
      let bestMove = 0;
      if (hit) {
        bestMove = hit[3];
        if (hit[0] >= depth && Math.abs(hit[1]) < MATE - 200) {
          if (hit[2] === 0 || (hit[2] === 1 && hit[1] >= beta) || (hit[2] === -1 && hit[1] <= alpha)) return hit[1];
        }
      }
      const me = p.turn, check = p.inCheck();
      if (check) depth++;                               // shoh berilganda chuqurroq qaraymiz
      if (depth <= 0) return this.quiesce(alpha, beta, 0);
      const orig = alpha; let best = -MATE * 2, any = false;
      for (const m of this.order(p.pseudo(false), ply, bestMove)) {
        const quiet = !p.b[m >> 7 & 127] && m >> 17 !== EP;
        p.make(m);
        if (p.inCheck(me)) { p.unmake(); continue; }
        any = true;
        const s = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
        p.unmake();
        if (s > best) { best = s; bestMove = m; }
        if (s > alpha) alpha = s;
        if (alpha >= beta) {
          if (quiet) { const k = this.killers[ply] || (this.killers[ply] = []); if (!k.includes(m)) { k.unshift(m); k.length = Math.min(k.length, 2); } }
          break;
        }
      }
      if (!any) return check ? -MATE + ply : 0;
      if (this.tt.size > 400000) this.tt.clear();
      this.tt.set(key, [depth, best, best >= beta ? 1 : best > orig ? 0 : -1, bestMove]);
      return best;
    }
    root(depth, prev) {
      const out = []; let alpha = -MATE * 2;
      for (const m of this.order(this.p.legal(), 0, prev)) {
        this.p.make(m);
        let s = -this.negamax(depth - 1, -MATE * 2, -alpha + this.noise, 1);
        this.p.unmake();
        if (this.noise) s += rnd(this.noise * 2 + 1) - this.noise;
        out.push([s, m]);
        if (s > alpha) alpha = s;
      }
      return out.sort((x, y) => y[0] - x[0]);
    }
  }

  function choose(moves, level) {
    const load = () => { const p = new Position(); for (const u of moves) p.make(find(p, u)); return p; };
    const pos = load(), legal = pos.legal();
    if (legal.length === 1) return uci(legal[0]);
    if (level === "easy" && Math.random() < 0.3) return uci(legal[rnd(legal.length)]);
    const start = Date.now();
    const cfg = { easy: [1, 1000, 150], hard: [3, 3000, 25], expert: [30, 3500, 0] }[level];
    const s = new Search(pos, start + cfg[1], cfg[2]);
    let best = 0;
    for (let d = 1; d <= cfg[0]; d++) {
      let res;
      try { res = s.root(d, best); } catch (e) { if (e instanceof Timeout) break; throw e; }
      best = res[0][1];
      if (Math.abs(res[0][0]) > MATE - 200) break;
      if (level === "expert" && Date.now() - start > 1500) break;
    }
    return uci(best || legal[rnd(legal.length)]);
  }

  function perft(pos, d) {
    if (!d) return 1;
    let n = 0;
    for (const m of pos.legal()) { pos.make(m); n += perft(pos, d - 1); pos.unmake(); }
    return n;
  }
  return { Position, state, choose, perft };
})();

// ================================================================ SHASHKA (rus shashkasi)
// Doska: 64 katak, i = qator * 8 + ustun. 1 — oq dona, 2 — oq damka, manfiy — qora.
const Checkers = (() => {
  const DIRS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  const inside = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  const name = i => FILE_NAMES[i & 7] + ((i >> 3) + 1);
  const parse = n => FILE_NAMES.indexOf(n[0]) + (+n[1] - 1) * 8;
  const pathStr = p => p.map(name).join("");
  const parsePath = s => { const out = []; for (let i = 0; i < s.length; i += 2) out.push(parse(s.substr(i, 2))); return out; };
  const lastRank = c => c > 0 ? 7 : 0;

  function initial() {
    const b = new Int8Array(64);
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if ((f + r) % 2 === 0) b[r * 8 + f] = r < 3 ? 1 : r > 4 ? -1 : 0;
    return b;
  }

  // Urish davomlari. b da yurayotgan dona o‘z katagidan olib qo‘yilgan bo‘ladi.
  function jumps(b, pos, piece, captured) {
    const me = Math.sign(piece), king = Math.abs(piece) === 2, pf = pos & 7, pr = pos >> 3, result = [];
    for (const [df, dr] of DIRS) {
      let f = pf + df, r = pr + dr;
      if (king) while (inside(f, r) && !b[r * 8 + f]) { f += df; r += dr; }
      if (!inside(f, r)) continue;
      const mid = r * 8 + f;
      if (b[mid] * me >= 0 || captured.includes(mid)) continue;
      const lands = [];
      f += df; r += dr;
      while (inside(f, r) && !b[r * 8 + f]) { lands.push(r * 8 + f); if (!king) break; f += df; r += dr; }
      let branch = lands.map(land => {
        const np = !king && land >> 3 === lastRank(me) ? me * 2 : piece;
        return [land, jumps(b, land, np, captured.concat(mid))];
      });
      if (branch.some(x => x[1].length)) branch = branch.filter(x => x[1].length);   // davomi bor joyga tushish shart
      for (const [land, cont] of branch) if (cont.length) for (const c of cont) result.push([land].concat(c)); else result.push([land]);
    }
    return result;
  }

  function legal(b, turn) {
    const caps = new Map();
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (p * turn <= 0) continue;
      b[i] = 0;
      for (const c of jumps(b, i, p, [])) { const path = [i].concat(c); caps.set(path.join(), path); }
      b[i] = p;
    }
    if (caps.size) return { capture: true, moves: [...caps.values()] };
    const moves = [];
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (p * turn <= 0) continue;
      for (const [df, dr] of DIRS) {
        const king = Math.abs(p) === 2;
        if (!king && dr !== turn) continue;
        let f = (i & 7) + df, r = (i >> 3) + dr;
        while (inside(f, r) && !b[r * 8 + f]) { moves.push([i, r * 8 + f]); if (!king) break; f += df; r += dr; }
      }
    }
    return { capture: false, moves };
  }

  function apply(board, path) {
    const b = board.slice(); let piece = b[path[0]], pos = path[0]; const taken = [];
    b[pos] = 0;
    for (let k = 1; k < path.length; k++) {
      const nxt = path[k], step = Math.sign((nxt & 7) - (pos & 7)) + 8 * Math.sign((nxt >> 3) - (pos >> 3));
      for (let i = pos + step; i !== nxt; i += step) if (b[i]) taken.push(i);
      if (Math.abs(piece) === 1 && nxt >> 3 === lastRank(piece)) piece *= 2;
      pos = nxt;
    }
    for (const c of taken) b[c] = 0;
    b[pos] = piece;
    return { board: b, taken };
  }

  function load(moves) {
    let board = initial(), turn = 1, quiet = 0, repeats = 1; const history = [], seen = new Map();
    for (const m of moves) {
      const path = parsePath(m), king = Math.abs(board[path[0]]) === 2, r = apply(board, path);
      board = r.board; turn = -turn;
      history.push(path.map(name).join(r.taken.length ? ":" : "-"));
      quiet = king && !r.taken.length ? quiet + 1 : 0;
      const key = board.join() + turn;
      repeats = (seen.get(key) || 0) + 1; seen.set(key, repeats);
    }
    return { board, turn, quiet, repeats, history };
  }

  function state(moves) {
    const s = load(moves), l = legal(s.board, s.turn), pieces = {};
    for (let i = 0; i < 64; i++) if (s.board[i]) pieces[name(i)] = "c" + (s.board[i] > 0 ? "w" : "b") + (Math.abs(s.board[i]) === 2 ? "K" : "M");
    let result = null, reason = "";
    if (!l.moves.length) {
      result = s.turn > 0 ? "b" : "w";
      reason = s.board.some(p => p * s.turn > 0) ? "Yurish qolmadi" : "Barcha donalar olindi";
    } else if (s.repeats >= 3) { result = "d"; reason = "Holat uch marta takrorlandi"; }
    else if (s.quiet >= 30) { result = "d"; reason = "15 yurish davomida faqat damkalar yurdi"; }
    return { kind: "checkers", turn: s.turn > 0 ? "w" : "b", pieces, legal: result ? [] : l.moves.map(pathStr), mustCapture: !result && l.capture,
      history: s.history, result, reason, check: null, last: moves.length ? parsePath(moves[moves.length - 1]).map(name) : [] };
  }

  // ---------------------------------------------------------------- bot
  function evaluate(b, turn) {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      const f = i & 7, r = i >> 3; let v;
      if (Math.abs(p) === 2) v = 320;
      else {
        v = 100 + (p > 0 ? r : 7 - r) * 6 + (f >= 2 && f <= 5 && r >= 2 && r <= 5 ? 6 : 0);
        if ((p === 1 && r === 0) || (p === -1 && r === 7)) v += 8;      // orqa qatorni saqlash
      }
      score += p > 0 ? v : -v;
    }
    return score * turn;
  }

  function choose(moves, level) {
    const s = load(moves), first = legal(s.board, s.turn).moves;
    if (first.length === 1) return pathStr(first[0]);
    if (level === "easy" && Math.random() < 0.35) return pathStr(first[rnd(first.length)]);
    const start = Date.now();
    const [maxDepth, ms, noise] = { easy: [1, 1000, 60], hard: [4, 2000, 15], expert: [40, 2500, 0] }[level];
    let nodes = 0;
    const nega = (b, turn, depth, alpha, beta, ply) => {
      if ((++nodes & 511) === 0 && Date.now() > start + ms) throw new Timeout();
      const l = legal(b, turn);
      if (!l.moves.length) return -MATE + ply;
      if ((depth <= 0 && !l.capture) || depth <= -8) return evaluate(b, turn);
      l.moves.sort((x, y) => y.length - x.length);
      let best = -MATE * 2;
      for (const m of l.moves) {
        const v = -nega(apply(b, m).board, -turn, depth - 1, -beta, -alpha, ply + 1);
        if (v > best) best = v;
        if (v > alpha) alpha = v;
        if (alpha >= beta) break;
      }
      return best;
    };
    let order = first, best = null;
    for (let d = 1; d <= maxDepth; d++) {
      const res = []; let alpha = -MATE * 2;
      try {
        for (const m of order) {
          let v = -nega(apply(s.board, m).board, -s.turn, d - 1, -MATE * 2, -alpha + noise, 1);
          if (noise) v += rnd(noise * 2 + 1) - noise;
          res.push([v, m]); if (v > alpha) alpha = v;
        }
      } catch (e) { if (e instanceof Timeout) break; throw e; }
      res.sort((x, y) => y[0] - x[0]);
      order = res.map(x => x[1]); best = order[0];
      if (Math.abs(res[0][0]) > MATE - 200) break;
    }
    return pathStr(best || first[rnd(first.length)]);
  }
  return { state, choose };
})();

const Engines = { chess: Chess, checkers: Checkers };

// Alohida oqim (Worker): bot o‘ylayotganda ekran qotib qolmaydi
if (typeof document === "undefined" && typeof importScripts === "function") {
  self.onmessage = e => {
    const { id, kind, moves, level } = e.data;
    self.postMessage({ id, move: Engines[kind].choose(moves, level) });
  };
}
