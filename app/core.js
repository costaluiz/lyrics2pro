// ProPresenter 7 .pro generator core (protobuf writer, lyric parser, zip)
const TPL = /*TPL*/null/*END*/;
const TPL_IMG = /*TPLIMG*/null/*END*/;

const te = new TextEncoder();
function b64d(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function cat(parts) { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; }
function varint(n) { const o = []; n = Number(n); while (n > 127) { o.push((n % 128) | 128); n = Math.floor(n / 128); } o.push(n); return new Uint8Array(o); }
function readVar(b, i) { let r = 0, m = 1, c; do { c = b[i++]; r += (c & 127) * m; m *= 128; } while (c & 128); return [r, i]; }
const key = (f, w) => varint(f * 8 + w);
const fVar = (f, n) => cat([key(f, 0), varint(n)]);
const fLen = (f, bytes) => cat([key(f, 2), varint(bytes.length), bytes]);
const fStr = (f, s) => fLen(f, te.encode(s));
const fMsg = (f, ...parts) => fLen(f, cat(parts));
function fFloat(f, x) { const d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, x, true); return cat([key(f, 5), new Uint8Array(d.buffer)]); }
function fDouble(f, x) { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, x, true); return cat([key(f, 1), new Uint8Array(d.buffer)]); }
const fUUID = (f, u) => fMsg(f, fStr(1, u));

function parse(b) {
  const out = []; let i = 0;
  while (i < b.length) {
    const s = i; let k; [k, i] = readVar(b, i);
    const f = Math.floor(k / 8), w = k & 7; let v = null;
    if (w === 0) { [, i] = readVar(b, i); }
    else if (w === 1) i += 8;
    else if (w === 5) i += 4;
    else if (w === 2) { let n; [n, i] = readVar(b, i); v = b.subarray(i, i + n); i += n; }
    else throw new Error('wire ' + w);
    out.push({ f, w, v, raw: b.subarray(s, i) });
  }
  return out;
}
function ser(fields) { return cat(fields.map(x => x.w === 2 && x.v ? fLen(x.f, x.v) : x.raw)); }
function edit(b, path, fn) {
  const fields = parse(b);
  const fl = fields.find(x => x.f === path[0] && x.w === 2);
  if (!fl) throw new Error('path ' + path);
  fl.v = path.length === 1 ? fn(fl.v) : edit(fl.v, path.slice(1), fn);
  return ser(fields);
}

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const r = crypto.getRandomValues(new Uint8Array(16)); r[6] = r[6] & 15 | 64; r[8] = r[8] & 63 | 128;
  const h = [...r].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function replaceBytes(b, from, to) {
  const a = te.encode(from), c = te.encode(to);
  outer: for (let i = 0; i <= b.length - a.length; i++) {
    for (let j = 0; j < a.length; j++) if (b[i + j] !== a[j]) continue outer;
    b.set(c, i);
  }
  return b;
}

// ---------- RTF ----------
function rtfEscape(s) {
  let o = '';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (ch === '\\' || ch === '{' || ch === '}') o += '\\' + ch;
    else if (c < 128) o += ch;
    else if (c > 0xFFFF) { const t = ch; for (let k = 0; k < t.length; k++) o += `\\u${t.charCodeAt(k) - 65536} ?`; }
    else o += `\\u${c > 32767 ? c - 65536 : c} ?`;
  }
  return o;
}
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function makeRTF(lines, opt) {
  const [r, g, b] = hexToRgb(opt.color || '#f8f8ff');
  const c = v => Math.round(v / 255 * 100000);
  const fs = Math.round((opt.size || 50) * 2);
  const bold = opt.bold === false ? '\\b0' : '\\b';
  const head = `{\\rtf0\\ansi\\ansicpg1252{\\fonttbl\\f0\\fnil ArialMT;}{\\colortbl;\\red${r}\\green${g}\\blue${b};\\red255\\green255\\blue255;\\red255\\green255\\blue255;}{\\*\\expandedcolortbl;\\csgenericrgb\\c${c(r)}\\c${c(g)}\\c${c(b)}\\c100000;\\csgenericrgb\\c100000\\c100000\\c100000\\c100000;\\csgenericrgb\\c100000\\c100000\\c100000\\c0;}{\\*\\listtable}{\\*\\listoverridetable}\\uc1\\paperw12240\\margl0\\margr0\\margt0\\margb0`;
  const para = `\\pard\\li0\\fi0\\ri0\\qc\\sb0\\sa0\\sl20\\slmult0\\slleading240\\f0${bold}\\i0\\ul0\\strike0\\fs${fs}\\expnd36\\expndtw180\\CocoaLigature1\\cf1\\strokewidth0\\strokec2\\nosupersub\\ulc0\\highlight3\\cb3 `;
  return head + lines.map(l => para + rtfEscape(l)).join('\\par') + '}';
}

// ---------- lyrics parsing ----------
const SECTION_WORDS = 'prechorus|turnaround|verse|verso|estrofe|estrofa|parte|chorus|coro|estribillo|puente|refr[aã]o|refrao|bridge|ponte|pre[- ]?chorus|pr[eé][- ]?refr[aã]o|pre[- ]?coro|pre[- ]?estribillo|intro|introdu[cç][aã]o|outro|final|ending|tag|interl[uú]dio|interlude|instrumental|vamp|solo|encerramento';
const HEADER_RE = new RegExp(`^\\s*(?:\\[(.+?)\\]|\\((${SECTION_WORDS})(?:\\s*\\d+)?\\)|((?:${SECTION_WORDS})(?:\\s*\\d+)?(?:\\s*x\\d+)?)\\s*:?)\\s*$`, 'i');

// ProPresenter-style group names and colors
const PP_COLORS = {
  'verse': [0.25, 0.5, 0.95], 'verse 1': [0.98, 0.92, 0.2], 'verse 2': [0.98, 0.6, 0.15], 'verse 3': [0.3, 0.75, 0.3],
  'verse 4': [0.85, 0.3, 0.6], 'verse 5': [0.2, 0.45, 0.9], 'verse 6': [0.4, 0.85, 0.95], 'verse 7': [0.6, 0.5, 0.9],
  'chorus': [0.9, 0.3, 0.2], 'chorus 1': [0.8, 0.15, 0.3], 'chorus 2': [0.65, 0.1, 0.25], 'chorus 3': [0.5, 0.08, 0.2], 'chorus 4': [0.75, 0.2, 0.35],
  'bridge': [0.45, 0.2, 0.85], 'bridge 1': [0.5, 0.25, 0.8], 'bridge 2': [0.42, 0.18, 0.7], 'bridge 3': [0.35, 0.12, 0.6],
  'prechorus': [0.85, 0.3, 0.6], 'pre-chorus': [0.85, 0.3, 0.6], 'tag': [0.85, 0.25, 0.2],
  'intro': [0.65, 0.6, 0.2], 'ending': [0.65, 0.6, 0.2], 'outro': [0.65, 0.6, 0.2],
  'interlude': [0.3, 0.7, 0.3], 'vamp': [0.3, 0.7, 0.3], 'turnaround': [0.3, 0.7, 0.3], 'blank': [0.1, 0.1, 0.1],
};
const COLORS = [
  [/pr[eé][- ]?(chorus|refr|coro)/i, [0.85, 0.3, 0.6]],
  [/chorus|coro|refr|estribillo/i, [0.9, 0.3, 0.2]],
  [/bridge|ponte|puente/i, [0.45, 0.2, 0.85]],
  [/intro|introdu|outro|final|ending|encerr/i, [0.65, 0.6, 0.2]],
  [/tag/i, [0.85, 0.25, 0.2]],
  [/interl|instrumental|solo|vamp|turnaround/i, [0.3, 0.7, 0.3]],
  [/verse|verso|estrofe|estrofa|parte/i, [0.25, 0.5, 0.95]],
];
function groupColor(name) {
  const k = name.toLowerCase().replace(/\s*\(\d+\)$/, '').trim();
  if (PP_COLORS[k]) return PP_COLORS[k];
  for (const [re, c] of COLORS) if (re.test(name)) return c;
  return [0.95, 0.6, 0.1];
}

// ---------- automatic section detection (no headings) ----------
const TYPE_NAMES = { verse: 'Verse', pre: 'PreChorus', chorus: 'Chorus', bridge: 'Bridge', intro: 'Intro', tag: 'Ending' };
const REPEAT_RE = /^[(\[]?\s*(?:(\d+)\s*[xX×]|[xX×]\s*(\d+)|bis)\s*[)\]]?\s*:?$/i;
const TRAIL_RE = /\s*[(\[]\s*(?:(\d+)\s*[xX×]|[xX×]\s*(\d+)|bis)\s*[)\]]\s*$/i;
function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function lineSim(a, b) {
  if (a === b) return 1;
  const A = new Set(a.split(' ')), B = new Set(b.split(' '));
  let c = 0; for (const w of A) if (B.has(w)) c++;
  return c / Math.max(A.size, B.size);
}
function paraSim(p, q) {
  const used = new Set(); let m = 0;
  for (const a of p) for (let j = 0; j < q.length; j++) if (!used.has(j) && lineSim(a, q[j]) >= 0.8) { used.add(j); m++; break; }
  return m / Math.max(p.length, q.length);
}
const BR = '\u0000BR';
const BREAK_RE = /^-{3,}$/;
function chunk(lines, n) {
  // split at forced slide breaks ("---"), then by lines-per-slide
  const parts = [[]]; for (const l of lines) { if (l === BR) parts.push([]); else parts[parts.length - 1].push(l); }
  const s = []; for (const p of parts) for (let i = 0; i < p.length; i += n) s.push(p.slice(i, i + n));
  return s;
}
const textLines = p => p.filter(l => l !== BR);

function autoParse(text, lps, ov) {
  ov = ov || {};
  // 1. paragraphs (blank-line separated), with "(2x)" / "bis" repeat markers
  const paras = []; let cur = [];
  const push = () => { while (cur.length && cur[cur.length - 1] === BR) cur.pop(); if (cur.length) { paras.push(cur); cur = []; } };
  for (const line of text.replace(/\r/g, '').split('\n')) {
    let t = line.trim();
    if (!t) { push(); continue; }
    if (BREAK_RE.test(t)) { if (cur.length && cur[cur.length - 1] !== BR) cur.push(BR); continue; }
    const m = t.match(REPEAT_RE);
    if (m) {
      const n = Math.min(+(m[1] || m[2] || 2), 8);
      if (cur.length) { cur.times = n; push(); } else if (paras.length) paras[paras.length - 1].times = n;
      continue;
    }
    t = t.replace(TRAIL_RE, '');
    if (t) cur.push(t);
  }
  push();
  if (!paras.length) return { groups: [], order: [], auto: true };
  // whole song pasted without blank lines: cut into 4-line stanzas
  if (paras.length === 1 && paras[0].length > 8 && !paras[0].includes(BR)) { const one = paras.pop(); for (let i = 0; i < one.length; i += 4) paras.push(one.slice(i, i + 4)); }

  // 2. cluster identical / near-identical paragraphs
  const clusters = [], seq = [];
  for (const p of paras) {
    const n = textLines(p).map(norm);
    let c = clusters.find(c => paraSim(c.norm, n) >= 0.6);
    if (!c) { c = { lines: p, norm: n, key: n.join('|'), apps: [], first: seq.length }; clusters.push(c); }
    c.apps.push(seq.length); c.times = Math.max(c.times || 1, p.times || 1);
    for (let k = 0; k < (p.times || 1); k++) seq.push(c);
  }

  // 3. guess section types
  let rep = clusters.filter(c => c.apps.length >= 2);
  if (!rep.length) rep = clusters.filter(c => c.times >= 2);
  let chorus = null;
  if (rep.length) {
    chorus = rep.slice().sort((a, b) => b.apps.length - a.apps.length || b.times - a.times || b.lines.length - a.lines.length || a.first - b.first)[0];
    // if the pick is always followed by another repeated part, that part is the chorus (pick was a pre-chorus)
    const fol = chorus.apps.map(i => { let j = i; while (seq[j] === chorus) j++; return seq[j]; });
    if (fol[0] && fol[0] !== chorus && fol[0].apps.length >= 2 && fol.every(f => f === fol[0])) chorus = fol[0];
  }
  for (const c of clusters) {
    if (c === chorus) c.auto = 'chorus';
    else if (chorus && c.apps.length >= 2) {
      const allBefore = c.apps.every(i => { let j = i; while (seq[j] === c) j++; return seq[j] === chorus; });
      c.auto = allBefore ? 'pre' : (c.first < chorus.first ? 'verse' : 'chorus');
    }
  }
  const lastChorus = chorus ? seq.lastIndexOf(chorus) : -1;
  for (const c of clusters) {
    if (c.auto) continue;
    if (!chorus) { c.auto = 'verse'; continue; }
    const seen = chorus.apps.filter(i => i < c.first).length;
    const isLast = c.first > lastChorus && seq.slice(c.first).every(x => x === c);
    c.auto = isLast && seen >= 1 ? 'tag' : seen >= 2 ? 'bridge' : 'verse';
  }
  for (const c of clusters) c.type = ov[c.key] || c.auto;

  // 4. merge parts marked "join previous" into the part sung before them
  for (const c of clusters) c.target = c;
  for (const c of clusters) {
    if (c.type !== 'merge') continue;
    const prev = seq[c.first - 1];
    if (!prev) { c.type = c.auto === 'merge' ? 'verse' : c.auto; continue; }
    let t = prev; while (t.target !== t) t = t.target;
    c.target = t;
  }
  const root = c => { let t = c; while (t.target !== t) t = t.target; return t; };
  const main = clusters.filter(c => root(c) === c);

  // 5. names
  const totals = {}; for (const c of main) totals[c.type] = (totals[c.type] || 0) + 1;
  const counter = {};
  const groups = main.map(c => {
    counter[c.type] = (counter[c.type] || 0) + 1;
    const base = TYPE_NAMES[c.type] || 'Verse';
    const name = c.type === 'verse' || totals[c.type] > 1 ? `${base} ${counter[c.type]}` : base;
    const parts = clusters.filter(x => root(x) === c);
    return {
      name, type: c.type, auto: true,
      parts: parts.map(x => ({ key: x.key, type: x.type, autoType: x.auto, slides: chunk(x.lines, lps) })),
      slides: parts.flatMap(x => chunk(x.lines, lps)),
      _c: c,
    };
  });
  const byC = new Map(groups.map(g => [g._c, g]));
  const order = [];
  seq.forEach((c, i) => {
    if (root(c) !== c) return;          // merged parts travel with their group
    order.push(byC.get(c));
  });
  for (const g of groups) delete g._c;
  return { groups, order, auto: true };
}

function parseLyrics(text, linesPerSlide, overrides) {
  const raw = text.replace(/\r/g, '').split('\n');
  if (!raw.some(l => HEADER_RE.test(l.trim()))) return autoParse(text, linesPerSlide, overrides);
  const groups = []; const order = []; let cur = null; let block = [];
  const byName = new Map();
  const flushBlock = () => {
    if (!block.length) return;
    if (!cur) { cur = { name: `Verse ${groups.length + 1}`, slides: [] }; groups.push(cur); byName.set(cur.name.toLowerCase(), cur); order.push(cur); }
    for (let i = 0; i < block.length; i += linesPerSlide) cur.slides.push(block.slice(i, i + linesPerSlide));
    block = [];
  };
  for (const line of raw) {
    const t = line.trim();
    const m = t.match(HEADER_RE);
    if (m) {
      flushBlock();
      const name = (m[1] || m[2] || m[3]).trim().replace(/\s*x\d+$/i, '').split(/\s+/).map(w => w.charAt(0).toLocaleUpperCase('pt-BR') + w.slice(1)).join(' ');
      const k = name.toLowerCase();
      if (byName.has(k)) {
        // repeated header: collect its lines, decide later if it is a true repeat
        cur = { name, slides: [], _of: byName.get(k) }; order.push(cur);
      } else { cur = { name, slides: [] }; groups.push(cur); byName.set(k, cur); order.push(cur); }
      continue;
    }
    if (!t || BREAK_RE.test(t)) { flushBlock(); continue; }
    if (REPEAT_RE.test(t)) continue;
    const clean = t.replace(TRAIL_RE, '');
    if (clean) block.push(clean);
  }
  flushBlock();
  // resolve repeated headers: same lyrics (or none) = repeat of the group; different lyrics = new group
  const flat = g => g.slides.flat().map(norm);
  for (let i = 0; i < order.length; i++) {
    const g = order[i];
    if (!g._of) continue;
    if (!g.slides.length || paraSim(flat(g._of), flat(g)) >= 0.6) { order[i] = g._of; continue; }
    let n = 2, nm; do { nm = `${g.name} (${n++})`; } while (byName.has(nm.toLowerCase()));
    g.name = nm; delete g._of; byName.set(nm.toLowerCase(), g);
    groups.splice(groups.indexOf(order.slice(0, i).reverse().find(x => groups.includes(x))) + 1, 0, g);
  }
  const used = groups.filter(g => g.slides.length);
  return { groups: used, order: order.filter(g => g.slides.length) };
}

// ---------- .pro builder ----------
function buildCue(lines, opt) {
  const ids = { cue: uuid(), action: uuid(), element: uuid(), slide: uuid() };
  let b = b64d(TPL.cue);
  for (const k of Object.keys(ids)) b = replaceBytes(b, TPL.uuids[k], ids[k]);
  b = edit(b, TPL.rtfPath, () => te.encode(makeRTF(lines, opt)));
  return { id: ids.cue, bytes: b };
}

function buildPro({ title, author, text, linesPerSlide = 2, color, size, bold, upper, overrides, blankSlides }) {
  if (upper) text = text.toLocaleUpperCase('pt-BR');
  if (blankSlides) { text = prepBlankLines(text); linesPerSlide = 99; }
  const { groups, order } = parseLyrics(text, linesPerSlide, overrides);
  if (!groups.length) throw new Error('empty');
  const opt = { color, size, bold };
  const now = Math.floor(Date.now() / 1000);
  const cueParts = [], groupParts = [];
  for (const g of groups) {
    g.id = uuid();
    const cues = g.slides.map(s => buildCue(s, opt));
    const [r, gg, bb] = groupColor(g.name);
    groupParts.push(fMsg(12,
      fMsg(1, fUUID(1, g.id), fStr(2, g.name), fMsg(3, fFloat(1, r), fFloat(2, gg), fFloat(3, bb), fFloat(4, 1))),
      ...cues.map(c => fUUID(2, c.id))));
    for (const c of cues) cueParts.push(fLen(13, c.bytes));
  }
  const arrId = uuid();
  const needsArr = order.length !== groups.length;
  const arr = needsArr ? [fMsg(11, fUUID(1, arrId), fStr(2, 'Principal'), ...order.map(g => fUUID(3, g.id)))] : [];
  const ccli = [fStr(3, title)];
  if (author) ccli.unshift(fStr(1, author));
  const bytes = cat([
    b64d(TPL.appinfo),
    fUUID(2, uuid()),
    fStr(3, title),
    fMsg(4, fVar(1, now)),
    fMsg(5, fVar(1, now)),
    b64d(TPL.background),
    fUUID(10, arrId),
    ...arr,
    ...groupParts,
    ...cueParts,
    fMsg(14, ...ccli),
    b64d(TPL.timeline),
  ]);
  return { bytes, groups, order, slides: groups.reduce((n, g) => n + g.slides.length, 0) };
}

// ---------- image presentation (.probundle) ----------
const UUP = () => uuid().toUpperCase();
function buildImageCue(i, file, w, h) {
  const ids = {}; for (const k of Object.keys(TPL_IMG.uuids)) ids[k] = UUP();
  let b = b64d(TPL_IMG.cue);
  for (const k of Object.keys(ids)) b = replaceBytes(b, TPL_IMG.uuids[k], ids[k]);
  const P = TPL_IMG.paths, path = te.encode('Media/Assets/' + file);
  b = edit(b, P.url1, () => path);
  b = edit(b, P.url2, () => path);
  b = edit(b, P.url3, () => path);
  b = edit(b, P.size, () => cat([fDouble(1, w), fDouble(2, h)]));
  b = edit(b, P.label, () => te.encode('Slide ' + (i + 1)));
  return { id: ids.cue, bytes: b };
}
function buildImagePro(title, files, w = 1920, h = 1080) {
  const cues = files.map((f, i) => buildImageCue(i, f, w, h));
  return cat([
    fUUID(2, UUP()),
    fStr(3, title),
    b64d(TPL_IMG.background),
    fMsg(12, fMsg(1, fUUID(1, UUP()), fStr(4, '')), ...cues.map(c => fUUID(2, c.id))),
    ...cues.map(c => fLen(13, c.bytes)),
    fLen(14, new Uint8Array(0)),
    b64d(TPL_IMG.timeline),
  ]);
}
// images: [{ data: Uint8Array (jpeg) }] in slide order
function buildBundle(title, images) {
  const tag = Math.random().toString(16).slice(2, 8);
  const base = (title.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'slides');
  const names = images.map((_, i) => `${base}-${tag}-${String(i + 1).padStart(2, '0')}.jpeg`);
  const pro = buildImagePro(title, names);
  const safe = title.replace(/[\\/:*?"<>|]+/g, '').trim() || 'Slides';
  return zipMany([{ name: safe + '.pro', data: pro }, ...images.map((im, i) => ({ name: 'Media/Assets/' + names[i], data: im.data }))]);
}

// ---------- zip (store) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipMany(entries) {
  const d = new Date(); const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const locals = [], cens = []; let off = 0;
  for (const e of entries) {
    const fn = te.encode(e.name), crc = crc32(e.data), n = e.data.length;
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, time, true); loc.setUint16(12, date, true); loc.setUint32(14, crc, true); loc.setUint32(18, n, true); loc.setUint32(22, n, true);
    loc.setUint16(26, fn.length, true); loc.setUint16(28, 0, true);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 0x031e, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
    cen.setUint16(12, time, true); cen.setUint16(14, date, true); cen.setUint32(16, crc, true); cen.setUint32(20, n, true); cen.setUint32(24, n, true);
    cen.setUint16(28, fn.length, true); cen.setUint32(38, 0o100644 << 16, true); cen.setUint32(42, off, true);
    locals.push(new Uint8Array(loc.buffer), fn, e.data); cens.push(new Uint8Array(cen.buffer), fn);
    off += 30 + fn.length + n;
  }
  const cenBytes = cat(cens);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
  end.setUint32(12, cenBytes.length, true); end.setUint32(16, off, true);
  return cat([...locals, cenBytes, new Uint8Array(end.buffer)]);
}
function zip(name, data) {
  const fn = te.encode(name), crc = crc32(data), n = data.length;
  const d = new Date(); const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const loc = new DataView(new ArrayBuffer(30));
  loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
  loc.setUint16(10, time, true); loc.setUint16(12, date, true); loc.setUint32(14, crc, true); loc.setUint32(18, n, true); loc.setUint32(22, n, true);
  loc.setUint16(26, fn.length, true); loc.setUint16(28, 0, true);
  const cen = new DataView(new ArrayBuffer(46));
  cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
  cen.setUint16(12, time, true); cen.setUint16(14, date, true); cen.setUint32(16, crc, true); cen.setUint32(20, n, true); cen.setUint32(24, n, true);
  cen.setUint16(28, fn.length, true); cen.setUint32(42, 0, true);
  const locLen = 30 + fn.length + n, cenLen = 46 + fn.length;
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, 1, true); end.setUint16(10, 1, true); end.setUint32(12, cenLen, true); end.setUint32(16, locLen, true);
  return cat([new Uint8Array(loc.buffer), fn, data, new Uint8Array(cen.buffer), fn, new Uint8Array(end.buffer)]);
}

// "blank line = new slide" mode: 1 blank line -> slide break, 2+ blank lines -> new part
function prepBlankLines(text) {
  const out = []; let blanks = 0;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    if (!raw.trim()) { blanks++; continue; }
    if (out.length && blanks === 1) out.push('---');
    else if (out.length && blanks >= 2) out.push('');
    blanks = 0; out.push(raw);
  }
  return out.join('\n');
}

// ---------- chord removal ----------
const CHORD_RE = /^\(?[A-G](?:#|b|♯|♭)?(?:maj|min|dim|aug|sus|add|m|M|°|º|ø|\+|-)?\d{0,2}(?:M|maj|m)?\d{0,2}(?:\((?:(?:add|sus|maj|M|m)?[#b+\-]?\d{1,2}M?[,\/ ]?)+\))?(?:(?:sus|add|b|#|\+|-)\d{1,2})*(?:\/[A-G](?:#|b|♯|♭)?\d{0,2})?\)?[,.]?$/;
const CHORD_FILLER = /^(\||\|\||[-–—~.]+|\/+|%|\(?\d+\s*[xX×]\)?|\(?[xX×]\s*\d+\)?|n\.?c\.?|\(|\)|:)$/i;
const CHORD_LABEL = /^(intro|introdu[cç][aã]o|solo|riff|final|ponte|interl[uú]dio|instrumental|verse|verso|chorus|refr[aã]o|bridge|outro|tag|vamp|turnaround|pr[eé][- ]?refr[aã]o|prechorus)\s*\d*\s*[:\-]\s*/i;
const CHORD_META = /^(tom|key|capo|capotraste|afina[cç][aã]o|tuning|bpm|tempo|time|compasso)\s*[:\-]?\s*\S*/i;
// looser chord shape for chords written like F9A, C7M, G4, A2/C#, Bbsus4
const CHORD_LOOSE = /^\(?[A-G](?:[#b♯♭])?(?:[0-9]|maj|min|dim|aug|sus|add|m|M|°|º|ø|\+|-|\(|\)|\/[A-G][#b♯♭]?|[A-G](?=[0-9#b♯♭\/)]|$))*\)?[,.]?$/;
const isChordToken = t => (t = t.replace(INVIS, ''), CHORD_RE.test(t)) || CHORD_LOOSE.test(t) || /^n\.?c\.?$/i.test(t);
const INVIS = /[\u00a0\u1680\u2000-\u200f\u2028-\u202f\u205f\u2060\u3000\ufeff]/g;
function isChordLine(line) {
  let t = line.replace(INVIS, ' ').trim();
  if (!t) return false;
  if (/^[eBGDAE]\s*\|[-\d|hpbr\/\\~x ]*$/.test(t)) return true;          // guitar tab
  if (CHORD_META.test(t) && t.split(/\s+/).length <= 4) return true;     // Tom: G / Capo 2
  // a line made only of bracketed chords: [C]   [F9A]
  const br = t.match(/\[[^\]]*\]/g);
  if (br && !t.replace(/\[[^\]]*\]/g, '').replace(/[\s()|\-–—.,]/g, '').length && br.every(b => isChordToken(b.slice(1, -1).trim()))) return true;
  t = t.replace(CHORD_LABEL, '');
  const tokens = t.split(/\s+/).filter(Boolean);
  let chords = 0;
  for (const tok of tokens) {
    if (isChordToken(tok)) chords++;
    else if (!CHORD_FILLER.test(tok)) return false;
  }
  return chords > 0;
}
function stripInlineChords(line) {
  // ChordPro style: [G]Quando a [D/F#]noite
  let s = line.replace(/\[([^\]]{1,14})\]/g, (m, c) => isChordToken(c.trim()) ? '' : m);
  // leftovers like "( )" or "|  |"
  if (s !== line && !s.replace(/[\s()|\-–—.,]/g, '').length) return '';
  return s.replace(/\s{2,}/g, ' ').replace(/\(\s*\)/g, '').trimEnd();
}
function stripChords(text) {
  let removed = 0;
  const out = [];
  for (let raw of text.replace(/\r/g, '').split('\n')) {
    raw = raw.replace(INVIS, m => m === '\u00a0' || /[\u2000-\u200a\u3000]/.test(m) ? ' ' : '');
    if (isChordLine(raw)) { removed++; continue; }
    const s = stripInlineChords(raw);
    if (s !== raw) removed++;
    if (raw.trim() && !s.trim()) continue;
    out.push(s);
  }
  return { text: out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, ''), removed };
}

// find every place in the lyrics where a slide's lines appear (consecutive lines)
function findRuns(src, slideLines) {
  const target = slideLines.map(l => norm(l.replace(TRAIL_RE, '')));
  const L = src.map(l => norm(l.trim().replace(TRAIL_RE, '')));
  const runs = [];
  for (let i = 0; i + target.length <= L.length; i++) {
    let ok = true;
    for (let j = 0; j < target.length; j++) if (L[i + j] !== target[j]) { ok = false; break; }
    if (ok) { runs.push(i); i += target.length - 1; }
  }
  return runs;
}
function editLyrics(text, slideLines, newLines) {
  const src = text.replace(/\r/g, '').split('\n');
  const runs = findRuns(src, slideLines);
  for (let k = runs.length - 1; k >= 0; k--) {
    const i = runs[k];
    const trail = (src[i + slideLines.length - 1].match(TRAIL_RE) || [''])[0];
    const repl = newLines.slice();
    if (repl.length && trail) repl[repl.length - 1] += trail;
    src.splice(i, slideLines.length, ...repl);
  }
  return { text: src.join('\n'), count: runs.length };
}


// ---------- other worship programs ----------
function songStructure({ text, linesPerSlide = 2, upper, overrides, blankSlides }) {
  if (upper) text = text.toLocaleUpperCase('pt-BR');
  if (blankSlides) { text = prepBlankLines(text); linesPerSlide = 99; }
  const { groups, order } = parseLyrics(text, linesPerSlide, overrides);
  if (!groups.length) throw new Error('empty');
  return { groups, order };
}
const utf8 = s => new TextEncoder().encode(s);
// EasyWorship (and Proclaim, MediaShout, ProPresenter, OpenLP "CCLI SongSelect" import):
// title, blank line, then each part in the order it is sung: a label line, then its lines.
// A blank line inside a part starts a new slide (EasyWorship splits slides on blank lines).
function buildTxt({ title, author, ...o }) {
  const { groups, order } = songStructure(o);
  const out = [title, ''];
  for (const g of order) {
    out.push(g.name);
    g.slides.forEach((sl, i) => { if (i) out.push(''); out.push(...sl); });
    out.push('');
  }
  const n = order.reduce((k, g) => k + g.slides.length, 0);
  return { bytes: utf8('﻿' + out.join('\r\n').replace(/(\r\n)+$/, '') + '\r\n'), slides: n, groups };
}
// OpenLP / FreeShow / others: OpenLyrics 0.8 XML (each part once, plus the sung order)
const OL_TYPES = [[/pr[eé][- ]?(chorus|refr|coro|estribillo)/i, 'p'], [/chorus|coro|refr|estribillo/i, 'c'], [/bridge|ponte|puente/i, 'b'],
  [/intro/i, 'i'], [/ending|outro|final|encerr/i, 'e'], [/verse|verso|estrofe|estrofa|parte/i, 'v']];
function buildOpenLyrics({ title, author, ...o }) {
  const { groups, order } = songStructure(o);
  const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const count = {}, names = new Map();
  for (const g of groups) {
    let t = 'o';
    for (const [re, k] of OL_TYPES) if (re.test(g.name)) { t = k; break; }
    const m = g.name.match(/(\d+)\s*$/);
    let n = m ? +m[1] : (count[t] || 0) + 1;
    while ([...names.values()].includes(t + n)) n++;
    count[t] = Math.max(count[t] || 0, n);
    names.set(g, t + n);
  }
  const now = new Date().toISOString().replace(/\.\d+Z$/, '');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<song xmlns="http://openlyrics.info/namespace/2009/song" version="0.8" createdIn="Letra ProPresenter" modifiedIn="Letra ProPresenter" modifiedDate="${now}">
  <properties>
    <titles><title>${x(title)}</title></titles>${author ? `
    <authors><author>${x(author)}</author></authors>` : ''}
    <verseOrder>${order.map(g => names.get(g)).join(' ')}</verseOrder>
  </properties>
  <lyrics>
${groups.map(g => `    <verse name="${names.get(g)}">
${g.slides.map((sl, i) => `      <lines${i < g.slides.length - 1 ? ' break="optional"' : ''}>${sl.map(x).join('<br/>')}</lines>`).join('\n')}
    </verse>`).join('\n')}
  </lyrics>
</song>
`;
  return { bytes: utf8(xml), slides: groups.reduce((k, g) => k + g.slides.length, 0), groups };
}

if (typeof module !== 'undefined') module.exports = { buildBundle, buildImagePro, zipMany, buildPro, parseLyrics, zip, makeRTF, editLyrics, findRuns, prepBlankLines, isChordLine, stripChords, buildTxt, buildOpenLyrics };
