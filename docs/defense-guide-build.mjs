// Builds docs/defense-guide.html from docs/defense-guide.md.
// No dependencies: a small Markdown subset parser written for this guide.
// Run from anywhere:  node docs/defense-guide-build.mjs
//
// Conventions it understands in the .md:
//   ## / ###            sections and sub-sections (sidebar + scroll-spy)
//   #### Q: …           a collapsible question card (answer = blocks until the next heading)
//   > **Say this in 1 sentence:** …   the summary box
//   <!-- diagram:name --> before a ``` block   that block is drawn as an inline SVG
//   ```lang title="path:line"          a code block with its source shown above it

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(here, 'defense-guide.md');
const TARGET = join(here, 'defense-guide.html');
const md = readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');

// ---------------------------------------------------------------- inline

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function inline(text) {
  const codes = [];
  let s = text.replace(/\\\|/g, '|');
  s = s.replace(/`([^`]+)`/g, (_, c) => {
    codes.push(c);
    return '\u0000' + (codes.length - 1) + '\u0000';
  });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, '$1<em>$2</em>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + esc(codes[Number(i)]) + '</code>');
  return s;
}

function plain(text) {
  return text.replace(/\\\|/g, '|').replace(/[`*]/g, '');
}

// ---------------------------------------------------------------- blocks

const LIST_RE = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
const isBlank = (l) => l.trim() === '';
const indentOf = (l) => l.length - l.trimStart().length;

function parseBlocks(lines) {
  const out = [];
  let i = 0;
  let pendingDiagram = null;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) {
      i++;
      continue;
    }
    let m;
    if ((m = line.match(/^<!--\s*diagram:([\w-]+)\s*-->/))) {
      pendingDiagram = m[1];
      i++;
      continue;
    }
    if ((m = line.match(/^(\s*)```(.*)$/))) {
      const ind = m[1].length;
      const info = m[2].trim();
      const body = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        body.push(lines[i].slice(Math.min(ind, indentOf(lines[i]))));
        i++;
      }
      i++;
      out.push({ t: 'code', info, body: body.join('\n'), diagram: pendingDiagram });
      pendingDiagram = null;
      continue;
    }
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
      out.push({ t: 'h', level: m[1].length, text: m[2].trim() });
      i++;
      continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      out.push({ t: 'table', rows });
      continue;
    }
    if (/^\s*>/.test(line)) {
      const q = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push({ t: 'quote', inner: parseBlocks(q) });
      continue;
    }
    if ((m = line.match(LIST_RE))) {
      const baseInd = m[1].length;
      const ordered = /\d/.test(m[2]);
      const items = [];
      while (i < lines.length) {
        if (isBlank(lines[i])) {
          let j = i;
          while (j < lines.length && isBlank(lines[j])) j++;
          const next = j < lines.length ? lines[j].match(LIST_RE) : null;
          if (next && next[1].length === baseInd) {
            i = j;
            continue;
          }
          break;
        }
        const mm = lines[i].match(LIST_RE);
        if (!mm || mm[1].length !== baseInd) break;
        const contentInd = baseInd + mm[2].length + 1;
        const body = [mm[3]];
        i++;
        while (i < lines.length) {
          const l = lines[i];
          if (isBlank(l)) {
            let j = i;
            while (j < lines.length && isBlank(lines[j])) j++;
            if (j < lines.length && indentOf(lines[j]) >= contentInd) {
              for (; i < j; i++) body.push('');
              continue;
            }
            break;
          }
          const ind = indentOf(l);
          if (ind >= contentInd) {
            body.push(l.slice(contentInd));
            i++;
            continue;
          }
          if (ind > baseInd && !LIST_RE.test(l)) {
            body.push(l.trim());
            i++;
            continue;
          }
          break;
        }
        items.push(parseBlocks(body));
      }
      out.push({ t: 'list', ordered, items });
      continue;
    }
    const p = [];
    while (
      i < lines.length &&
      !isBlank(lines[i]) &&
      !/^(#{1,4}\s|\s*```|\s*>|\s*\||<!--)/.test(lines[i]) &&
      !(p.length > 0 && LIST_RE.test(lines[i]))
    ) {
      p.push(lines[i].trim());
      i++;
    }
    out.push({ t: 'p', text: p.join(' ') });
  }
  return out;
}

// ---------------------------------------------------------------- render

function render(tokens) {
  return tokens.map(renderTok).join('\n');
}

function renderTok(k) {
  switch (k.t) {
    case 'p':
      return '<p>' + inline(k.text) + '</p>';
    case 'h':
      return '<h' + k.level + '>' + inline(k.text) + '</h' + k.level + '>';
    case 'code':
      return renderCode(k);
    case 'table':
      return renderTable(k.rows);
    case 'quote': {
      const inner = render(k.inner);
      return /^<p><strong>Say this in 1 sentence:<\/strong>/.test(inner)
        ? '<aside class="say">' + inner + '</aside>'
        : '<blockquote>' + inner + '</blockquote>';
    }
    case 'list': {
      const tag = k.ordered ? 'ol' : 'ul';
      const items = k.items.map((item) => {
        const body = item.length === 1 && item[0].t === 'p' ? inline(item[0].text) : render(item);
        return '<li>' + body + '</li>';
      });
      return '<' + tag + '>' + items.join('') + '</' + tag + '>';
    }
    default:
      return '';
  }
}

const usedDiagrams = new Set();

function renderCode(k) {
  if (k.diagram) {
    const draw = DIAGRAMS[k.diagram];
    if (!draw) {
      console.warn('No SVG for diagram "' + k.diagram + '"; showing text');
    } else {
      usedDiagrams.add(k.diagram);
      return (
        '<figure class="diagram">' +
        draw() +
        '<details class="ascii"><summary>Text version</summary><pre>' +
        esc(k.body) +
        '</pre></details></figure>'
      );
    }
  }
  const title = (k.info.match(/title="([^"]*)"/) || [])[1];
  return (
    '<figure class="code">' +
    (title ? '<figcaption>' + esc(title) + '</figcaption>' : '') +
    '<pre><code>' +
    esc(k.body) +
    '</code></pre></figure>'
  );
}

function splitRow(row) {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

function renderTable(rows) {
  const head = splitRow(rows[0]);
  const body = rows.slice(2).map(splitRow);
  const cls = head[0] === 'Choice' ? ' class="tradeoffs"' : '';
  return (
    '<div class="tablewrap"><table' +
    cls +
    '><thead><tr>' +
    head.map((h) => '<th>' + inline(h) + '</th>').join('') +
    '</tr></thead><tbody>' +
    body.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>'
  );
}

// ---------------------------------------------------------------- diagrams

const FONT = 'font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif"';

function svgOpen(id, viewBox, label) {
  return (
    '<svg viewBox="' + viewBox + '" role="img" aria-label="' + esc(label) + '" ' + FONT + '>' +
    '<title>' + esc(label) + '</title>' +
    '<defs><marker id="ah-' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
    '<path d="M0,0 L10,5 L0,10 z" class="ah"/></marker></defs>'
  );
}

function textW(s, size) {
  return s.length * size * 0.56;
}

const LANES = {
  phone: ['Phone', 'blue'],
  store: ['Store', 'blue'],
  api: ['api + fetch', 'indigo'],
  http: ['HTTP', 'indigo'],
  mid: ['Middleware', 'green'],
  ctrl: ['Controller', 'green'],
  svc: ['Service', 'green'],
  server: ['Server', 'green'],
  model: ['Model', 'amber'],
  db: ['MySQL', 'amber'],
  disk: ['Disk', 'brown'],
  ai: ['Gemini', 'purple'],
  err: ['Errors', 'red'],
};

// A vertical sequence of steps, each tagged with where it runs.
function flow(id, label, steps) {
  const pitch = 64;
  const h = 46;
  const H = steps.length * pitch - (pitch - h) + 4;
  let s = svgOpen(id, '0 0 680 ' + H, label);
  steps.forEach((st, n) => {
    const y = n * pitch + 2;
    const [laneName, group] = LANES[st.lane];
    s += '<rect x="0" y="' + (y + 11) + '" width="96" height="24" rx="12" class="lb-' + group + '"/>';
    s += '<text x="48" y="' + (y + 23) + '" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="600" class="lt-' + group + '">' + esc(laneName) + '</text>';
    s += '<rect x="108" y="' + y + '" width="570" height="' + h + '" rx="8" class="dg-box"/>';
    if (st.sub) {
      s += '<text x="122" y="' + (y + 19) + '" font-size="13" font-weight="600" class="dg-ink">' + esc(st.text) + '</text>';
      s += '<text x="122" y="' + (y + 36) + '" font-size="11.5" class="dg-muted-ink">' + esc(st.sub) + '</text>';
    } else {
      s += '<text x="122" y="' + (y + 23) + '" dominant-baseline="central" font-size="13" font-weight="600" class="dg-ink">' + esc(st.text) + '</text>';
    }
    if (n < steps.length - 1) {
      s += '<line x1="393" y1="' + (y + h) + '" x2="393" y2="' + (y + pitch - 1) + '" class="dg-edge" marker-end="url(#ah-' + id + ')"/>';
    }
  });
  return s + '</svg>';
}

function center(b) {
  return [b.x + b.w / 2, b.y + b.h / 2];
}

function boundary(b, toward) {
  const [cx, cy] = center(b);
  const dx = toward[0] - cx;
  const dy = toward[1] - cy;
  if (!dx && !dy) return [cx, cy];
  const kx = dx ? b.w / 2 / Math.abs(dx) : Infinity;
  const ky = dy ? b.h / 2 / Math.abs(dy) : Infinity;
  const k = Math.min(kx, ky);
  return [cx + dx * k, cy + dy * k];
}

function labelAt(x, y, text) {
  const lines = text.split('\n');
  const w = Math.max(...lines.map((l) => textW(l, 11))) + 10;
  const h = lines.length * 14 + 4;
  let s = '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="4" class="dg-lbg"/>';
  lines.forEach((l, n) => {
    const ly = y - h / 2 + 2 + 7 + n * 14;
    s += '<text x="' + x + '" y="' + ly + '" text-anchor="middle" dominant-baseline="central" font-size="11" class="dg-lbl">' + esc(l) + '</text>';
  });
  return s;
}

// A state machine: boxes and labelled arrows (straight, or curved by `bend`).
function states(id, label, viewBox, boxes, edges, notes = []) {
  const B = {};
  boxes.forEach((b) => (B[b.id] = { w: 130, h: 40, kind: 'normal', ...b }));
  let lines = '';
  let labels = '';
  edges.forEach((e) => {
    const a = B[e.from];
    const b = B[e.to];
    const ca = center(a);
    const cb = center(b);
    let d;
    let lx;
    let ly;
    if (e.bend) {
      const mx = (ca[0] + cb[0]) / 2;
      const my = (ca[1] + cb[1]) / 2;
      const dx = cb[0] - ca[0];
      const dy = cb[1] - ca[1];
      const len = Math.hypot(dx, dy);
      const c = [mx + (-dy / len) * e.bend * 2, my + (dx / len) * e.bend * 2];
      const p0 = boundary(a, c);
      const p2 = boundary(b, c);
      d = 'M' + p0[0] + ',' + p0[1] + ' Q' + c[0] + ',' + c[1] + ' ' + p2[0] + ',' + p2[1];
      lx = 0.25 * p0[0] + 0.5 * c[0] + 0.25 * p2[0];
      ly = 0.25 * p0[1] + 0.5 * c[1] + 0.25 * p2[1];
    } else {
      const p0 = boundary(a, cb);
      const p2 = boundary(b, ca);
      d = 'M' + p0[0] + ',' + p0[1] + ' L' + p2[0] + ',' + p2[1];
      lx = (p0[0] + p2[0]) / 2;
      ly = (p0[1] + p2[1]) / 2;
    }
    lines += '<path d="' + d + '" class="dg-edge' + (e.dashed ? ' dashed' : '') + '" marker-end="url(#ah-' + id + ')"/>';
    if (e.label) labels += labelAt(lx + (e.lx || 0), ly + (e.ly || 0), e.label);
  });
  let rects = '';
  Object.values(B).forEach((b) => {
    rects += '<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="9" class="dg-box dg-' + b.kind + '"/>';
    const [cx, cy] = center(b);
    const parts = b.label.split('\n');
    parts.forEach((p, n) => {
      const y = cy + (n - (parts.length - 1) / 2) * 15;
      rects += '<text x="' + cx + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="' + (n === 0 ? 12.5 : 11) + '" font-weight="' + (n === 0 ? 700 : 400) + '" class="' + (n === 0 ? 'dg-ink' : 'dg-muted-ink') + '">' + esc(p) + '</text>';
    });
  });
  let ns = '';
  notes.forEach((n) => {
    ns += '<text x="' + n.x + '" y="' + n.y + '" font-size="11.5" class="dg-muted-ink"' + (n.anchor ? ' text-anchor="' + n.anchor + '"' : '') + '>' + esc(n.text) + '</text>';
  });
  return svgOpen(id, viewBox, label) + lines + rects + labels + ns + '</svg>';
}

function er() {
  const W = 230;
  const H = 44;
  const t = [
    ['users', 0, 10, 'every account'],
    ['providers', 0, 110, '1:1 with users · CASCADE'],
    ['provider_availability', 0, 210, 'weekly windows · CASCADE'],
    ['provider_categories', 0, 310, 'provider × trade + base_rate'],
    ['categories', 0, 410, '15 trades (lookup)'],
    ['intake_sessions', 290, 10, 'per customer · ai_status + JSON'],
    ['requests', 290, 210, 'the job: customer, provider, trade'],
    ['reviews', 290, 410, '0..1 per job · UNIQUE + trigger'],
    ['intake_messages', 580, 10, 'per session · BIGINT ids'],
    ['intake_photos', 580, 80, 'per message · file path only'],
    ['request_items', 580, 170, 'parts list · CASCADE'],
    ['visits', 580, 240, 'trips · UNIQUE(provider, active_slot)'],
    ['job_events', 580, 310, 'append-only history · CASCADE'],
    ['notification_reads', 580, 380, 'read marks: user × event'],
    ['request_photos', 580, 450, 'before / after / extra'],
  ];
  const id = 'er';
  let s = svgOpen(id, '-24 0 840 544', 'Entity relationships: 15 tables and their foreign keys');
  const a = (d) => '<path d="' + d + '" class="dg-edge" marker-end="url(#ah-' + id + ')"/>';
  s += a('M115,110 V54');
  s += a('M115,210 V154');
  s += a('M0,332 H-14 V132 H0');
  s += a('M115,354 V410');
  s += a('M290,32 H230');
  s += a('M290,222 L230,50');
  s += a('M290,240 L230,142');
  s += a('M290,250 L230,432');
  s += a('M405,210 V54');
  s += a('M405,410 V254');
  s += a('M580,32 H520');
  s += a('M695,80 V54');
  [192, 262, 332, 472].forEach((cy) => (s += a('M580,' + cy + ' H556 V232 H520')));
  s += a('M695,380 V354');
  t.forEach(([name, x, y, sub]) => {
    const key = name === 'requests';
    s += '<rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '" rx="8" class="dg-box' + (key ? ' dg-start' : '') + '"/>';
    s += '<text x="' + (x + 12) + '" y="' + (y + 18) + '" font-size="13" font-weight="700" class="dg-ink">' + name + '</text>';
    s += '<text x="' + (x + 12) + '" y="' + (y + 34) + '" font-size="11" class="dg-muted-ink">' + esc(sub) + '</text>';
  });
  s += '<text x="-20" y="520" font-size="11.5" class="dg-muted-ink">Arrows point from a table to the table it references (its foreign key).</text>';
  s += '<text x="-20" y="536" font-size="11.5" class="dg-muted-ink">Not drawn: visits.proposed_by → users, notification_reads → users, job_events.actor_user_id → users (SET NULL).</text>';
  return s + '</svg>';
}

const DIAGRAMS = {
  'server-layers': () =>
    flow('layers', 'Server layers, top to bottom', [
      { lane: 'http', text: 'HTTP request', sub: 'from the app (or Swagger UI)' },
      { lane: 'mid', text: 'app.ts pipeline', sub: 'helmet → cors allowlist → requestId → express.json (100 kb)' },
      { lane: 'mid', text: 'Router middleware', sub: 'authenticate (JWT) → rate limiter → multer → zod validate' },
      { lane: 'ctrl', text: 'Controller', sub: 'reads validated input, calls ONE service, picks the status code' },
      { lane: 'svc', text: 'Service (src/libraries)', sub: 'rules, state machine, ownership, transactions — no HTTP types' },
      { lane: 'model', text: 'Model (src/models-db)', sub: 'parameterised SQL only, row → domain object' },
      { lane: 'db', text: 'MySQL 9.1 (InnoDB)', sub: 'FKs, unique keys, CHECKs, one trigger' },
      { lane: 'err', text: 'Any DomainError, from any layer', sub: 'errorHandler → { error: { code, message } } with the mapped status' },
    ]),
  'request-path': () =>
    flow('path', 'One action end to end: the customer accepts a quote', [
      { lane: 'phone', text: 'Tap Accept', sub: 'QuoteCard → JobScreen onAccept={() => store.acceptQuote()}' },
      { lane: 'store', text: 'JobStore.acceptQuote → act()', sub: 'blocks a double tap; never optimistic' },
      { lane: 'api', text: 'api/requests.ts acceptQuote → apiClient fetch', sub: 'POST /requests/:id/quote/accept · Bearer token · 15 s timeout' },
      { lane: 'server', text: 'Route: authenticate → zod params', sub: 'JWT verified once; req.user = { id }' },
      { lane: 'server', text: 'Controller → quotes.acceptQuote', sub: 'party? (404/403) · legal move? (409) · requested time passed? (409)' },
      { lane: 'db', text: 'BEGIN · SELECT … FROM providers FOR UPDATE · overlap check', sub: 'the provider lock serialises competing bookings → 409 CONFLICT' },
      { lane: 'db', text: 'Guarded UPDATE requests · INSERT visit · INSERT job_event · COMMIT', sub: 'WHERE status = ? AND price_status = ? AND price <=> ?' },
      { lane: 'server', text: '200 { request }  —  or  409 { error: { code, message } }', sub: 'errors mapped in one central handler' },
      { lane: 'store', text: 'act() refetches GET /requests/:id', sub: 'success or failure: the server is the source of truth' },
      { lane: 'phone', text: 'MobX re-renders JobScreen: Booked', sub: 'stepper, the visit, Add to calendar; haptic only after success' },
    ]),
  'photo-path': () =>
    flow('photo', 'A photo from the phone to Gemini', [
      { lane: 'phone', text: 'Pick (system picker) or take with the camera', sub: 'lib/photos.ts is the only module using the picker' },
      { lane: 'phone', text: 'Compress: long edge 1280 px, JPEG quality 0.8', sub: 'right after the pick, before sending' },
      { lane: 'api', text: 'FormData { body, photos[] } → POST', sub: 'multipart, no hand-set Content-Type, 60 s upload timeout' },
      { lane: 'server', text: 'authenticate → multer (memory, 5 MB, 5 files)', sub: 'too big → 413; nothing on disk yet' },
      { lane: 'server', text: 'Magic bytes: JPEG FF D8 FF or the PNG signature', sub: 'filename and declared type ignored; anything else → 400' },
      { lane: 'disk', text: 'Write uploads/intake/<random uuid>.jpg', sub: 'server-made name: no client text becomes a path' },
      { lane: 'db', text: 'TX: lock session, checks, INSERT message + photo rows', sub: 'only the relative path is stored; on failure the files are deleted' },
      { lane: 'server', text: 'Show: GET …/photos/:photoId with the Bearer token', sub: 'party check → res.sendFile; no public URLs' },
      { lane: 'ai', text: '6 newest → base64 → image parts after their message', sub: 'one Gemini call, store: false; photoIds kept to map boxes back' },
    ]),
  er,
  'job-status': () =>
    states(
      'job',
      'Job status state machine',
      '0 0 800 300',
      [
        { id: 'p', x: 10, y: 40, w: 120, label: 'PENDING', kind: 'start' },
        { id: 's', x: 230, y: 40, w: 120, label: 'SCHEDULED' },
        { id: 'i', x: 450, y: 40, w: 120, label: 'IN_PROGRESS' },
        { id: 'c', x: 670, y: 40, w: 120, label: 'COMPLETED', kind: 'final' },
        { id: 'r', x: 10, y: 220, w: 120, label: 'REJECTED', kind: 'final' },
        { id: 'x', x: 340, y: 220, w: 140, label: 'CANCELLED', kind: 'final' },
      ],
      [
        { from: 'p', to: 's', label: 'accept quote (C)' },
        { from: 's', to: 'i', label: 'start (P)' },
        { from: 'i', to: 'c', label: 'complete (P)' },
        { from: 'p', to: 'r', label: 'reject (P)' },
        { from: 'p', to: 'x', label: 'cancel (C)\nexpiry (server)' },
        { from: 's', to: 'x', label: 'cancel (C or P)', lx: -8 },
        { from: 'i', to: 'x', label: 'cancel (C or P)', lx: 8 },
      ],
      [
        { x: 730, y: 104, text: 'then: review (C)', anchor: 'middle' },
        { x: 730, y: 120, text: 'mark paid (P)', anchor: 'middle' },
        { x: 790, y: 292, text: 'illegal move → 409 · wrong role → 403 · lost race → 409', anchor: 'end' },
      ],
    ),
  'quote-status': () =>
    states(
      'quote',
      'Quote state (price_status)',
      '0 0 680 300',
      [
        { id: 'n', x: 10, y: 110, w: 110, label: 'none', kind: 'start' },
        { id: 'p', x: 260, y: 110, w: 130, label: 'proposed' },
        { id: 'a', x: 540, y: 110, w: 130, label: 'accepted' },
        { id: 'd', x: 260, y: 240, w: 130, label: 'declined' },
      ],
      [
        { from: 'n', to: 'p', label: 'propose (P)' },
        { from: 'p', to: 'a', bend: 34, label: 'accept (C)' },
        { from: 'a', to: 'p', bend: 34, label: 'revision + reason (P)\nwhile IN_PROGRESS' },
        { from: 'p', to: 'd', bend: 55, label: 'decline (C)' },
        { from: 'd', to: 'p', bend: 55, label: 're-propose (P)' },
      ],
      [
        { x: 10, y: 22, text: 'While PENDING: accepting also schedules the job and creates the first visit.' },
        { x: 10, y: 40, text: 'While IN_PROGRESS: accept copies revised_price into price; decline keeps the agreed price.' },
        { x: 670, y: 292, text: 'no quote moves while SCHEDULED', anchor: 'end' },
      ],
    ),
  'visit-status': () =>
    states(
      'visit',
      'Visit status',
      '0 0 700 240',
      [
        { id: 's', x: 10, y: 40, w: 130, label: 'SCHEDULED', kind: 'start' },
        { id: 'i', x: 250, y: 40, w: 130, label: 'IN_PROGRESS' },
        { id: 'd', x: 560, y: 40, w: 130, label: 'DONE', kind: 'final' },
        { id: 'x', x: 250, y: 180, w: 130, label: 'CANCELLED', kind: 'final' },
        { id: 'e', x: 10, y: 180, w: 130, label: 'EN_ROUTE\nnot implemented', kind: 'muted', h: 46 },
      ],
      [
        { from: 's', to: 'i', label: 'start (P)' },
        { from: 'i', to: 'd', label: 'complete job or\nadd follow-up (P)' },
        { from: 's', to: 'x', label: 'cancel job' },
        { from: 'i', to: 'x', label: 'cancel job' },
        { from: 's', to: 'e', dashed: true },
      ],
      [{ x: 690, y: 232, text: 'DONE and CANCELLED release the slot (active_slot = NULL)', anchor: 'end' }],
    ),
  reschedule: () =>
    states(
      'resch',
      'Reschedule proposals on a scheduled visit',
      '0 0 640 228',
      [
        { id: 'n', x: 10, y: 125, w: 150, label: 'No open proposal', kind: 'start' },
        { id: 'p', x: 430, y: 118, w: 200, h: 54, label: 'Proposed\n{ proposed_start, proposed_by }' },
      ],
      [
        { from: 'n', to: 'p', bend: 46, label: 'propose (C or P)' },
        { from: 'p', to: 'n', label: 'decline (other party)' },
        { from: 'p', to: 'n', bend: 46, label: 'accept (other party) → visit moved' },
        { from: 'p', to: 'n', bend: 92, label: 'withdraw (proposer)' },
      ],
      [{ x: 10, y: 22, text: 'One open proposal per visit (409 otherwise) · accept re-runs the slot lock · a passed time can’t be accepted' }],
    ),
  'ai-status': () =>
    states(
      'ai',
      'AI analysis status',
      '0 0 640 252',
      [
        { id: 'n', x: 10, y: 120, w: 110, label: 'none', kind: 'start' },
        { id: 'p', x: 220, y: 120, w: 120, label: 'pending' },
        { id: 'd', x: 490, y: 40, w: 130, label: 'done' },
        { id: 'f', x: 490, y: 200, w: 130, label: 'failed' },
      ],
      [
        { from: 'n', to: 'p', label: 'start (C) → 202' },
        { from: 'p', to: 'd', label: 'valid diagnosis' },
        { from: 'p', to: 'f', label: 'any error · 45 s\nserver restart' },
        { from: 'd', to: 'p', bend: 26, label: 're-run' },
        { from: 'f', to: 'p', bend: -26, label: 'retry' },
      ],
      [{ x: 10, y: 22, text: 'At most 3 starts per session (429) · 10 per user per hour (429) · a late answer after 45 s is discarded' }],
    ),
};

// ---------------------------------------------------------------- assemble

const usedIds = new Set();
function slug(text) {
  const base =
    's-' +
    plain(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  let id = base;
  let n = 2;
  while (usedIds.has(id)) id = base + '-' + n++;
  usedIds.add(id);
  return id;
}

const tokens = parseBlocks(md.split('\n'));
let k = 0;
let title = 'Fixify defense guide';
if (tokens[0] && tokens[0].t === 'h' && tokens[0].level === 1) title = tokens[k++].text;
const intro = [];
while (k < tokens.length && !(tokens[k].t === 'h' && tokens[k].level === 2)) intro.push(tokens[k++]);

const toc = [];
const sectionsHtml = [];
let cardCount = 0;
while (k < tokens.length) {
  const h = tokens[k++];
  const body = [];
  while (k < tokens.length && !(tokens[k].t === 'h' && tokens[k].level === 2)) body.push(tokens[k++]);
  const id = slug(h.text);
  const entry = { id, text: h.text, subs: [] };
  toc.push(entry);
  let html = '';
  for (let j = 0; j < body.length; j++) {
    const tk = body[j];
    if (tk.t === 'h' && tk.level === 3) {
      const sid = slug(tk.text);
      entry.subs.push({ id: sid, text: tk.text });
      html += '<h3 id="' + sid + '">' + inline(tk.text) + '</h3>';
    } else if (tk.t === 'h' && tk.level === 4 && /^Q:\s*/.test(tk.text)) {
      const answer = [];
      while (j + 1 < body.length && body[j + 1].t !== 'h') answer.push(body[++j]);
      cardCount++;
      html +=
        '<details class="card"><summary><span class="qtag" aria-hidden="true">Q</span>' +
        inline(tk.text.replace(/^Q:\s*/, '')) +
        '<span class="reveal" aria-hidden="true"></span></summary><div class="ans">' +
        render(answer) +
        '</div></details>';
    } else {
      html += renderTok(tk);
    }
  }
  sectionsHtml.push(
    '<section class="sec" id="' + id + '"><h2>' + inline(h.text) + '</h2>' + html +
      '<label class="done"><input type="checkbox" data-done="' + id + '"> Mark this section as done</label></section>',
  );
}

const tocHtml =
  '<ul>' +
  toc
    .map(
      (e) =>
        '<li class="toc-h2" data-id="' + e.id + '"><div class="toc-row"><input type="checkbox" data-done="' + e.id + '" aria-label="Done: ' + esc(plain(e.text)) + '"><a href="#' + e.id + '">' + inline(e.text) + '</a></div>' +
        (e.subs.length
          ? '<ul>' + e.subs.map((s) => '<li><a href="#' + s.id + '">' + inline(s.text) + '</a></li>').join('') + '</ul>'
          : '') +
        '</li>',
    )
    .join('') +
  '</ul>';

const CSS = `
:root{--side:300px;color-scheme:light;
--sans:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;
LIGHT}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){DARK}}
:root[data-theme="dark"]{DARK}
*{box-sizing:border-box}
html{scroll-padding-top:64px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 var(--sans);-webkit-text-size-adjust:100%}
a{color:var(--accent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#side{position:fixed;top:0;bottom:0;left:0;width:var(--side);background:var(--surface);border-right:1px solid var(--line);display:flex;flex-direction:column;z-index:20}
.side-head{padding:16px 16px 12px;border-bottom:1px solid var(--line)}
.brand{font-weight:700;font-size:15px;margin:0 0 10px;letter-spacing:-.01em}
#search{width:100%;font:inherit;font-size:14px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)}
#search:focus{outline:2px solid var(--accent);outline-offset:0;border-color:transparent}
.search-row{display:flex;gap:6px;align-items:center;margin-top:6px;min-height:24px}
#search-info{font-size:12px;color:var(--muted);flex:1}
.mini{font:inherit;font-size:12px;padding:2px 8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:6px;cursor:pointer}
.prog{margin-top:12px}
.prog-track{height:6px;background:var(--line);border-radius:3px;overflow:hidden}
#prog-bar{height:100%;width:0;background:var(--green);transition:width .3s}
#prog-text{font-size:12px;color:var(--muted);margin-top:4px}
#toc{overflow-y:auto;padding:8px 8px 32px;flex:1;font-size:13.5px;line-height:1.35}
#toc ul{list-style:none;margin:0;padding:0}
.toc-h2{margin:2px 0}
.toc-row{display:flex;align-items:flex-start;gap:6px;padding:5px 6px;border-radius:6px}
.toc-row input{margin:2px 0 0;accent-color:var(--green);flex:none}
#toc a{color:var(--ink);text-decoration:none;display:block;flex:1}
#toc a code{font-size:.92em}
.toc-h2>.toc-row>a{font-weight:600}
.toc-h2 ul a{padding:3px 6px 3px 30px;color:var(--muted);border-radius:6px}
.toc-row.active{background:var(--accent-tint)}
.toc-row.active a,#toc ul a.active{color:var(--accent)}
#toc ul a.active{background:var(--accent-tint)}
.toc-h2.is-done>.toc-row>a{color:var(--green)}
body.searching .toc-h2.nomatch{opacity:.35}
main{margin-left:var(--side);padding:0 24px 96px}
.wrap{max-width:750px;margin:0 auto}
.toolbar{position:sticky;top:0;z-index:10;background:var(--bg);display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
.btn{font:inherit;font-size:14px;line-height:1.2;padding:8px 12px;min-height:38px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}
.btn:hover{border-color:var(--accent);color:var(--accent)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.btn.primary:hover{background:var(--accent-hover);border-color:var(--accent-hover);color:var(--on-accent)}
#btn-theme{margin-left:auto}
#menu{display:none}
.count{font-size:13px;color:var(--muted)}
h1{font-size:32px;line-height:1.2;margin:32px 0 10px;letter-spacing:-.02em}
.intro{color:var(--muted);font-size:15px}
section.sec{margin-top:48px;border-top:1px solid var(--line)}
h2{font-size:26px;line-height:1.25;margin:28px 0 14px;letter-spacing:-.015em}
h3{font-size:19px;line-height:1.35;margin:34px 0 10px}
h4{font-size:16px;margin:24px 0 6px}
p{margin:0 0 14px}
ul,ol{margin:0 0 14px;padding-left:24px}
li{margin:5px 0}
li>ul,li>ol{margin:5px 0}
li>p{margin:6px 0}
strong{font-weight:650}
code{font-family:var(--mono);font-size:.86em;background:var(--code-bg);padding:1px 5px;border-radius:4px;overflow-wrap:anywhere}
figure{margin:18px 0}
figure.code{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--code-bg)}
figure.code figcaption{font:12.5px/1.4 var(--mono);padding:7px 12px;background:var(--cap-bg);color:var(--accent-ink);border-bottom:1px solid var(--line);overflow-wrap:anywhere}
pre{margin:0;padding:12px 14px;overflow-x:auto;font:13px/1.55 var(--mono);tab-size:2}
pre code{background:none;padding:0;font-size:inherit;overflow-wrap:normal}
.tablewrap{overflow-x:auto;margin:14px 0 18px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.45}
th,td{padding:8px 10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
th{background:var(--th-bg);font-weight:650;white-space:nowrap}
tbody tr:last-child td{border-bottom:0}
table.tradeoffs{min-width:820px}
table.tradeoffs td:first-child{font-weight:650;min-width:140px}
blockquote{margin:16px 0;padding:12px 16px;border-left:4px solid var(--accent);background:var(--surface);border-radius:0 8px 8px 0}
blockquote p:last-child{margin-bottom:0}
aside.say{margin:28px 0 8px;padding:14px 16px;background:var(--accent-tint);border:1px solid var(--say-line);border-radius:10px}
aside.say p{margin:0}
aside.say p>strong:first-child{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--accent-ink);margin-bottom:4px}
details.card{background:var(--surface);border:1px solid var(--line);border-radius:10px;margin:10px 0}
details.card>summary{cursor:pointer;list-style:none;padding:12px 44px 12px 46px;position:relative;font-weight:600;line-height:1.45}
details.card>summary::-webkit-details-marker{display:none}
.qtag{position:absolute;left:13px;top:12px;width:22px;height:22px;border-radius:50%;background:var(--accent-tint);color:var(--accent);font-size:12px;font-weight:700;display:grid;place-items:center}
.reveal{position:absolute;right:14px;top:16px;width:10px;height:10px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);transition:transform .15s}
details.card[open]>summary .reveal{transform:rotate(225deg);top:20px}
details.card[open]>summary{border-bottom:1px solid var(--line)}
details.card:hover{border-color:var(--line-strong)}
.ans{padding:12px 16px 2px}
details.card.flash{animation:flash 1.4s ease-out}
@keyframes flash{0%{box-shadow:0 0 0 4px var(--amber)}100%{box-shadow:0 0 0 0 rgba(224,138,0,0)}}
mark{background:var(--mark);color:var(--mark-ink);border-radius:2px;padding:0 1px}
mark.cur{background:var(--mark-cur);outline:2px solid var(--amber)}
figure.diagram{padding:14px;background:var(--surface);border:1px solid var(--line);border-radius:10px}
figure.diagram svg{width:100%;height:auto;display:block}
details.ascii>summary{cursor:pointer;font-size:13px;color:var(--muted);margin-top:10px}
details.ascii pre{background:var(--code-bg);border-radius:8px;margin-top:6px;font-size:12px}
.dg-box{fill:var(--surface);stroke:var(--dg-stroke);stroke-width:1.3}
.dg-start{fill:var(--accent-tint);stroke:var(--accent)}
.dg-final{fill:var(--dg-final-bg);stroke:var(--dg-final-stroke);stroke-width:2.2}
.dg-muted{fill:var(--dg-muted-bg);stroke:var(--dg-muted-stroke);stroke-dasharray:4 3}
.dg-ink{fill:var(--ink)}
.dg-muted-ink{fill:var(--muted)}
.dg-edge{fill:none;stroke:var(--dg-edge);stroke-width:1.4}
.dg-edge.dashed{stroke:var(--dg-dashed);stroke-dasharray:5 4}
.dg-lbl{fill:var(--dg-lbl)}
.dg-lbg{fill:var(--surface);fill-opacity:.94}
.ah{fill:var(--dg-edge)}
.lb-blue{fill:var(--l-blue-bg)}.lt-blue{fill:var(--l-blue)}
.lb-indigo{fill:var(--l-indigo-bg)}.lt-indigo{fill:var(--l-indigo)}
.lb-green{fill:var(--l-green-bg)}.lt-green{fill:var(--l-green)}
.lb-amber{fill:var(--l-amber-bg)}.lt-amber{fill:var(--l-amber)}
.lb-brown{fill:var(--l-brown-bg)}.lt-brown{fill:var(--l-brown)}
.lb-purple{fill:var(--l-purple-bg)}.lt-purple{fill:var(--l-purple)}
.lb-red{fill:var(--l-red-bg)}.lt-red{fill:var(--l-red)}
label.done{display:inline-flex;gap:8px;align-items:center;margin:20px 0 4px;font-size:14px;color:var(--muted);cursor:pointer;padding:7px 12px;border:1px dashed var(--line-strong);border-radius:8px;background:var(--surface)}
label.done input{accent-color:var(--green);width:16px;height:16px;margin:0}
#scrim{display:none}
@media (max-width:900px){
  #side{width:min(86vw,320px);transform:translateX(-100%);transition:transform .2s}
  body.nav-open #side{transform:none;box-shadow:0 0 40px rgba(0,0,0,.2)}
  body.nav-open #scrim{display:block;position:fixed;inset:0;background:var(--scrim);z-index:15}
  main{margin-left:0;padding:0 16px 72px}
  #menu{display:inline-block}
  h1{font-size:26px}
  h2{font-size:22px}
  h3{font-size:18px}
  .count{display:none}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
@media print{
  :root,:root[data-theme],:root:not([data-theme="light"]){LIGHT}
  #side,#scrim,.toolbar,label.done,details.ascii,.reveal{display:none!important}
  main{margin:0;padding:0}
  .wrap{max-width:none}
  body{background:#fff;color:#1c2328;font-size:10.5pt}
  details.card,figure,.tablewrap,aside.say{break-inside:avoid}
  details.card>summary{padding-right:12px}
  details.card::details-content{content-visibility:visible;display:block}
  pre{white-space:pre-wrap}
  .tablewrap{overflow:visible}
  table.tradeoffs{min-width:0}
  mark{background:none;outline:none}
  a{color:inherit;text-decoration:none}
}
`;

// The light palette: the default, and always used for printing.
const LIGHT =
  'color-scheme:light;--bg:#f6f7f8;--surface:#fff;--ink:#1c2328;--muted:#5d6a73;--line:#dde2e5;--line-strong:#c4cdd2;' +
  '--accent:#006baa;--accent-ink:#00436a;--accent-tint:#e8f3fa;--on-accent:#fff;--accent-hover:#00436a;' +
  '--green:#4e8a00;--amber:#e08a00;--code-bg:#f3f5f7;--cap-bg:#e9edf0;--th-bg:#eef1f3;--say-line:#bcdcef;' +
  '--mark:#ffe58a;--mark-ink:inherit;--mark-cur:#ffb84d;--scrim:rgba(0,0,0,.32);' +
  '--dg-stroke:#9aa7b0;--dg-final-bg:#f1f4f6;--dg-final-stroke:#55626b;--dg-muted-bg:#fafafa;--dg-muted-stroke:#b7c0c6;--dg-edge:#56636c;--dg-dashed:#a9b3ba;--dg-lbl:#2f3b44;' +
  '--l-blue-bg:#e3f0f9;--l-blue:#00436a;--l-indigo-bg:#e7ecfb;--l-indigo:#2b3f8f;--l-green-bg:#eaf5df;--l-green:#3c6a00;--l-amber-bg:#fdf0dc;--l-amber:#8a4b00;' +
  '--l-brown-bg:#efe9e2;--l-brown:#5c4632;--l-purple-bg:#f1e8fb;--l-purple:#5b2e8a;--l-red-bg:#fdeaea;--l-red:#9b1c1c';

// The dark palette, used both for the system setting and the toggle.
const DARK =
  'color-scheme:dark;--bg:#0f1418;--surface:#171d22;--ink:#e3e8eb;--muted:#9ba9b2;--line:#2b353c;--line-strong:#3e4a52;' +
  '--accent:#5bb8f0;--accent-ink:#a8dbf8;--accent-tint:#132f45;--on-accent:#06202f;--accent-hover:#8ccdf5;' +
  '--green:#85c94a;--amber:#f0a540;--code-bg:#1b2328;--cap-bg:#222c32;--th-bg:#1e272d;--say-line:#25587b;' +
  '--mark:#7a6400;--mark-ink:#fff6cc;--mark-cur:#b36b00;--scrim:rgba(0,0,0,.55);' +
  '--dg-stroke:#55636c;--dg-final-bg:#1e272d;--dg-final-stroke:#a3b1b9;--dg-muted-bg:#141a1e;--dg-muted-stroke:#46525a;--dg-edge:#a3b1b9;--dg-dashed:#56636c;--dg-lbl:#d3dbe0;' +
  '--l-blue-bg:#14334a;--l-blue:#a8dbf8;--l-indigo-bg:#1f2a52;--l-indigo:#b9c6ff;--l-green-bg:#203716;--l-green:#b7e38c;--l-amber-bg:#3d2a0d;--l-amber:#f7c77e;' +
  '--l-brown-bg:#33281e;--l-brown:#dcc3a8;--l-purple-bg:#2f1f45;--l-purple:#d7b8fb;--l-red-bg:#431a1a;--l-red:#ffb3b3';

const JS = `
(function(){
  var KEY='fixify-defense-guide:done';
  function load(){try{var v=localStorage.getItem(KEY);return v?JSON.parse(v):{};}catch(e){return {};}}
  function save(d){try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}}
  var done=load();
  var secs=Array.prototype.slice.call(document.querySelectorAll('section.sec'));
  var boxes=Array.prototype.slice.call(document.querySelectorAll('input[data-done]'));
  function paint(){
    var n=0;
    secs.forEach(function(s){if(done[s.id])n++;});
    boxes.forEach(function(b){b.checked=!!done[b.getAttribute('data-done')];});
    document.querySelectorAll('.toc-h2').forEach(function(li){li.classList.toggle('is-done',!!done[li.getAttribute('data-id')]);});
    document.getElementById('prog-bar').style.width=(secs.length?n/secs.length*100:0)+'%';
    document.getElementById('prog-text').textContent=n+' of '+secs.length+' sections done';
  }
  boxes.forEach(function(b){b.addEventListener('change',function(){
    var id=b.getAttribute('data-done');
    if(b.checked)done[id]=true;else delete done[id];
    save(done);paint();
  });});
  paint();

  var links={};
  document.querySelectorAll('#toc a').forEach(function(a){links[a.getAttribute('href').slice(1)]=a;});
  var targets=Array.prototype.slice.call(document.querySelectorAll('section.sec, main h3[id]'));
  var active=null, ticking=false;
  function spy(){
    ticking=false;
    var cur=null;
    for(var i=0;i<targets.length;i++){if(targets[i].getBoundingClientRect().top<=120)cur=targets[i];else break;}
    var a=cur?links[cur.id]:null;
    if(a===active)return;
    document.querySelectorAll('#toc .active').forEach(function(x){x.classList.remove('active');});
    active=a;
    if(!a)return;
    var li=a.closest('.toc-h2');
    if(li)li.querySelector('.toc-row').classList.add('active');
    if(a.parentNode.tagName==='LI')a.classList.add('active');
    var side=document.getElementById('toc'), r=a.getBoundingClientRect(), sr=side.getBoundingClientRect();
    if(r.top<sr.top+20||r.bottom>sr.bottom-20)side.scrollTop+=r.top-sr.top-sr.height/3;
  }
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(spy);}},{passive:true});
  spy();

  var body=document.body;
  var mq=window.matchMedia('(max-width: 900px)');
  function closeNav(){body.classList.remove('nav-open');}
  document.getElementById('menu').addEventListener('click',function(){body.classList.toggle('nav-open');});
  document.getElementById('scrim').addEventListener('click',closeNav);
  document.querySelectorAll('#toc a').forEach(function(a){a.addEventListener('click',function(){if(mq.matches)closeNav();});});

  var input=document.getElementById('search'), info=document.getElementById('search-info');
  var marks=[], cur=-1, opened=[];
  function clearMarks(){
    marks.forEach(function(m){var p=m.parentNode;if(!p)return;p.replaceChild(document.createTextNode(m.textContent),m);p.normalize();});
    marks=[];cur=-1;
    opened.forEach(function(d){d.open=false;});opened=[];
    document.querySelectorAll('#toc .nomatch').forEach(function(li){li.classList.remove('nomatch');});
    body.classList.remove('searching');
  }
  function run(q){
    clearMarks();
    q=q.trim();
    if(q.length<2){info.textContent='';return;}
    var lower=q.toLowerCase();
    var root=document.getElementById('content');
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
      var p=n.parentNode;
      if(!p||p.closest('svg,label.done,details.ascii'))return NodeFilter.FILTER_REJECT;
      return n.nodeValue.toLowerCase().indexOf(lower)>=0?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP;
    }});
    var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(function(node){
      if(marks.length>=1000)return;
      var text=node.nodeValue, low=text.toLowerCase(), pos=0, idx, frag=document.createDocumentFragment();
      while((idx=low.indexOf(lower,pos))>=0){
        frag.appendChild(document.createTextNode(text.slice(pos,idx)));
        var mk=document.createElement('mark');mk.textContent=text.slice(idx,idx+q.length);
        frag.appendChild(mk);marks.push(mk);pos=idx+q.length;
      }
      frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag,node);
    });
    var hit={};
    marks.forEach(function(m){
      var d=m.parentNode.closest('details');
      while(d){if(!d.open){d.open=true;opened.push(d);}d=d.parentNode.closest('details');}
      var s=m.closest('section.sec');if(s)hit[s.id]=true;
    });
    document.querySelectorAll('#toc .toc-h2').forEach(function(li){li.classList.toggle('nomatch',!hit[li.getAttribute('data-id')]);});
    body.classList.add('searching');
    if(!marks.length){info.textContent='No matches';return;}
    go(0);
  }
  function go(i){
    if(!marks.length)return;
    if(cur>=0)marks[cur].classList.remove('cur');
    cur=(i+marks.length)%marks.length;
    var m=marks[cur];m.classList.add('cur');
    m.scrollIntoView({block:'center'});
    info.textContent=(cur+1)+' / '+marks.length+(marks.length>=1000?'+':'')+' matches';
  }
  var timer=null;
  input.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){run(input.value);},250);});
  input.addEventListener('keydown',function(e){
    if(e.key==='Enter'){
      e.preventDefault();
      if(timer){clearTimeout(timer);timer=null;if(!marks.length||marks[0].textContent.toLowerCase()!==input.value.trim().toLowerCase()){run(input.value);if(mq.matches)closeNav();return;}}
      go(cur+(e.shiftKey?-1:1));
      if(mq.matches)closeNav();
    }else if(e.key==='Escape'){input.value='';clearMarks();info.textContent='';}
  });
  document.getElementById('prev').addEventListener('click',function(){go(cur-1);});
  document.getElementById('next').addEventListener('click',function(){go(cur+1);});

  var cards=Array.prototype.slice.call(document.querySelectorAll('details.card'));
  var allBtn=document.getElementById('btn-all'), allOpen=false;
  allBtn.addEventListener('click',function(){
    allOpen=!allOpen;
    cards.forEach(function(c){c.open=allOpen;});
    allBtn.textContent=allOpen?'Hide all answers':'Show all answers';
  });
  document.getElementById('btn-random').addEventListener('click',function(){
    if(!cards.length)return;
    var c=cards[Math.floor(Math.random()*cards.length)];
    c.open=false;
    c.scrollIntoView({block:'center'});
    c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash');
    c.querySelector('summary').focus({preventScroll:true});
  });

  var printState=null;
  window.addEventListener('beforeprint',function(){
    printState=[];
    document.querySelectorAll('details').forEach(function(d){printState.push([d,d.open]);d.open=true;});
  });
  window.addEventListener('afterprint',function(){
    if(printState)printState.forEach(function(p){p[0].open=p[1];});
    printState=null;
  });
  document.getElementById('btn-print').addEventListener('click',function(){window.print();});

  var THEME_KEY='fixify-defense-guide:theme';
  var themeBtn=document.getElementById('btn-theme');
  var systemDark=window.matchMedia('(prefers-color-scheme: dark)');
  function isDark(){
    var t=document.documentElement.getAttribute('data-theme');
    return t?t==='dark':systemDark.matches;
  }
  function paintTheme(){
    var dark=isDark();
    themeBtn.textContent=dark?'☀ Light mode':'☾ Dark mode';
    themeBtn.setAttribute('aria-pressed',dark?'true':'false');
  }
  themeBtn.addEventListener('click',function(){
    var next=isDark()?'light':'dark';
    document.documentElement.setAttribute('data-theme',next);
    try{localStorage.setItem(THEME_KEY,next);}catch(e){}
    paintTheme();
  });
  systemDark.addEventListener('change',paintTheme);
  paintTheme();
})();
`;

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fixify Defense Guide</title>
<script>document.documentElement.setAttribute('data-theme','dark');try{if(localStorage.getItem('fixify-defense-guide:theme')==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}</script>
<style>${CSS.replace('\nLIGHT}', '\n' + LIGHT + '}').replaceAll('{LIGHT}', '{' + LIGHT + '}').replaceAll('{DARK}', '{' + DARK + '}')}</style>
</head>
<body>
<aside id="side" aria-label="Contents">
  <div class="side-head">
    <p class="brand">Fixify defense guide</p>
    <input id="search" type="search" placeholder="Search the guide (e.g. double booking)" aria-label="Search the guide" autocomplete="off">
    <div class="search-row"><span id="search-info" aria-live="polite"></span><button class="mini" id="prev" type="button" aria-label="Previous match">▲</button><button class="mini" id="next" type="button" aria-label="Next match">▼</button></div>
    <div class="prog"><div class="prog-track"><div id="prog-bar"></div></div><div id="prog-text"></div></div>
  </div>
  <nav id="toc">${tocHtml}</nav>
</aside>
<div id="scrim"></div>
<main>
  <div class="wrap">
    <div class="toolbar">
      <button class="btn" id="menu" type="button" aria-label="Open contents">☰ Contents</button>
      <button class="btn" id="btn-all" type="button">Show all answers</button>
      <button class="btn primary" id="btn-random" type="button">Random question</button>
      <button class="btn" id="btn-print" type="button">Print</button>
      <button class="btn" id="btn-theme" type="button" aria-pressed="false">☾ Dark mode</button>
      <span class="count">${cardCount} questions</span>
    </div>
    <div id="content">
      <h1>${inline(title)}</h1>
      <div class="intro">${render(intro)}</div>
      ${sectionsHtml.join('\n')}
    </div>
  </div>
</main>
<script>${JS}</script>
</body>
</html>
`;

writeFileSync(TARGET, page);
const missing = Object.keys(DIAGRAMS).filter((d) => !usedDiagrams.has(d));
console.log(
  'Wrote ' + TARGET + ': ' + toc.length + ' sections, ' + toc.reduce((n, e) => n + e.subs.length, 0) +
    ' sub-sections, ' + cardCount + ' question cards, ' + usedDiagrams.size + ' diagrams' +
    (missing.length ? ' (unused SVGs: ' + missing.join(', ') + ')' : ''),
);
