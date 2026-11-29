// Reads a lyrics PDF (e.g. Planning Center "Lyrics" PDF) and returns { title, text }
async function pdfToLyrics(buf, opts = {}) {
  const lib = window.pdfjsLib;
  if (!lib) throw new Error('leitor de PDF não carregou');
  const pdf = await lib.getDocument({ data: buf, isEvalSupported: false, disableFontFace: true }).promise;
  const lines = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    try { await page.getOperatorList(); } catch (e) {}
    const tc = await page.getTextContent();
    const fontName = fn => {
      let n = '';
      try { const o = page.commonObjs.get(fn); n = (o && o.name) || ''; } catch (e) {}
      const st = tc.styles[fn]; return n + ' ' + ((st && st.fontFamily) || '');
    };
    const rows = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4], h = Math.abs(it.transform[3]) || it.height || 10;
      let row = rows.find(r => Math.abs(r.y - y) < h * 0.4);
      if (!row) { row = { y, h, items: [] }; rows.push(row); }
      row.items.push({ x, str: it.str, bold: /bold|black|heavy|semibold|demi/i.test(fontName(it.fontName)), h });
      row.h = Math.max(row.h, h);
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      r.items.sort((a, b) => a.x - b.x);
      let s = '';
      for (const it of r.items) s += (s && !/\s$/.test(s) && !/^\s/.test(it.str) ? ' ' : '') + it.str;
      s = s.replace(/\s+/g, ' ').trim();
      if (!s) continue;
      const boldChars = r.items.filter(i => i.bold).reduce((n, i) => n + i.str.length, 0);
      const allChars = r.items.reduce((n, i) => n + i.str.length, 0);
      lines.push({ page: p, y: r.y, h: r.h, text: s, bold: boldChars > allChars * 0.6 });
    }
  }

  // header (title / arrangement) and footer noise
  let title = '';
  const FOOTER = /^(page|p[aá]gina)\s*\d+(\s*(of|de)\s*\d+)?$|^\d+\s*(of|de|\/)\s*\d+$|^\d{1,3}$|ccli|copyright|©|planning\s*center|songselect|all rights reserved|todos os direitos/i;
  const TAG = /\[\s*(lyrics|chord\s*chart|chords|lead\s*sheet|vocal|number\s*chart|cifra|letra)[^\]]*\]/i;
  const simple = s => s.toLowerCase().replace(/[^a-z0-9à-ú]+/g, '');
  const body = [];
  for (const l of lines) {
    if (!title && TAG.test(l.text)) { title = l.text.replace(TAG, '').trim(); continue; }
    if (/^\[[^\]]*arrangement[^\]]*\]$|^\[[^\]]*arranjo[^\]]*\]$/i.test(l.text)) continue;
    if (FOOTER.test(l.text)) continue;
    // running header repeated on later pages ("Song - Artist -")
    if (title && l.page > 1 && simple(l.text).startsWith(simple(title)) && l.text.length < title.length + 25) continue;
    body.push(l);
  }
  if (!title && body.length && body[0].h > (body[1] ? body[1].h * 1.3 : 99)) title = body.shift().text;

  const SECTION = new RegExp(`^(${SECTION_WORDS})(\\s*\\d+)?(\\s*[xX×]\\s*\\d+)?\\s*:?$`, 'i');
  const isHeader = l => l.bold && l.text.length <= 40 && !/[.,;!?]$/.test(l.text) && !isChordLine(l.text);
  const headerCount = body.filter(isHeader).length;
  const useHeaders = headerCount >= 3;

  // classify lines: chord rows are dropped (if asked) but still count as occupied rows
  for (const l of body) {
    l.chord = !!opts.removeChords && isChordLine(l.text);
    if (opts.removeChords && !l.chord) l.text = stripInlineChords(l.text).trim();
  }
  // row pitch = normal distance between two consecutive lines
  const gaps = [];
  for (let i = 1; i < body.length; i++) if (body[i].page === body[i - 1].page) gaps.push(body[i - 1].y - body[i].y);
  gaps.sort((a, b) => a - b);
  const pitch = (gaps.length ? gaps[Math.floor(gaps.length * 0.2)] : 14) || 14;
  // empty rows between consecutive kept lines
  const kept = body.filter(l => !l.chord && l.text);
  const empties = [];
  for (let i = 1; i < kept.length; i++) {
    const a = kept[i - 1], b = kept[i];
    if (a.page !== b.page) { empties.push(null); continue; }
    const rows = Math.round((a.y - b.y) / pitch);
    // a removed chord row counts like an empty row
    empties.push(Math.max(0, rows - 1));
  }
  // documents typed with a blank line after every line: treat that spacing as normal
  const hist = {}; for (const e of empties) if (e !== null) hist[e] = (hist[e] || 0) + 1;
  let mode = 0, best = -1; for (const k in hist) if (hist[k] > best) { best = hist[k]; mode = +k; }
  const base = mode >= 1 && (hist[0] || 0) < best ? mode : 0;

  const out = [];
  const chordLines = body.filter(l => l.chord).length;
  for (let i = 0; i < kept.length; i++) {
    const l = kept[i];
    const e = i > 0 ? empties[i - 1] : 0;
    const brk = e !== null && e - base >= 1;
    if (isHeader(l) || (!useHeaders && SECTION.test(l.text))) {
      if (useHeaders) { if (out.length) out.push(''); out.push(`[${l.text.replace(/\s*:$/, '')}]`); }
      else if (out.length && out[out.length - 1] !== '') out.push('');
      continue;
    }
    if (brk && out.length && out[out.length - 1] !== '' && !/^\[.*\]$/.test(out[out.length - 1])) out.push('');
    out.push(l.text);
  }
  const text = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { title, text, headers: useHeaders, chordLines };
}
