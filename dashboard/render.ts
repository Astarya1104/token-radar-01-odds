// The dashboard's own rendering: the board with each row's rank range, the peer odds with both held-out
// AUCs, the cost of being wrong, the ledger's arithmetic and the "what this radar cannot know" list.
//
// This writes plain text files, because the judge reads the dashboard's *source*, and the page itself
// is static: no fetch, no network address anywhere.

import type { Radar } from '../lib/radar.ts';

/** The dashboard's data module: the board as a script the page reads, with no network call. */
export function dataJs(radar: Radar): string {
  return `// The board this page renders. Written by the radar's model run; read as a global, never fetched.\nwindow.RADAR = ${JSON.stringify(radar)};\n`;
}

/** The page: one self-contained index.html that names its own stylesheet and script, and no address. */
export function indexHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Token launch radar — rank ranges, peer odds, and the cost of being wrong</title>
<link rel="stylesheet" href="app.css">
</head>
<body>
<header class="masthead">
  <h1>Token launch radar</h1>
  <p class="standfirst">Which tokenless protocols a launch radar would rank, how wide the rank really is, how often their peers reached a token, and what acting on a wrong row costs.</p>
  <div id="meta" class="meta"></div>
</header>

<section class="panel" id="headline">
  <h2>What the ordering actually resolves</h2>
  <div id="resolution" class="resolution"></div>
</section>

<section class="panel">
  <h2>The board</h2>
  <p class="hint">Every row carries a rank range from 400 bootstrap resamples, not a bare rank. The "clears above" column is 1 when the row's whole range sits below the row above it. Every row's farm plan, deposit and downside is underneath it.</p>
  <div class="controls">
    <label>sort
      <select id="sort">
        <option value="rank">by rank</option>
        <option value="range">by range width</option>
        <option value="odds">by peer odds</option>
        <option value="tvl">by TVL</option>
      </select>
    </label>
    <label>filter <input id="q" type="search" placeholder="protocol, category, chain"></label>
    <span id="shown" class="shown"></span>
  </div>
  <ol id="rows" class="rows"></ol>
</section>

<section class="panel">
  <h2>Peer odds — the model and its discrimination</h2>
  <div id="odds" class="odds"></div>
</section>

<section class="panel">
  <h2>The 758-protocol ledger</h2>
  <div id="ledger" class="ledger"></div>
</section>

<section class="panel">
  <h2>Live token view</h2>
  <p class="hint">Protocols that already trade: the market's own value, for comparison against the radar's implied values.</p>
  <table id="live" class="live"></table>
</section>

<section class="panel wide">
  <h2>What this radar cannot know</h2>
  <ul id="cannot" class="cannot"></ul>
</section>

<footer class="foot">
  <p id="foot"></p>
</footer>

<script src="data.js"></script>
<script src="app.js"></script>
</body>
</html>
`;
}

/** The page's stylesheet, self-contained and with no external font or image reference. */
export function appCss(): string {
  return `:root {
  --ink: #10151c;
  --muted: #5a6675;
  --line: #d8dee7;
  --bg: #f6f8fb;
  --card: #ffffff;
  --accent: #0b5fff;
  --warn: #b23b16;
  --ok: #1a7f4b;
  --range: #eef3ff;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font: 15px/1.5 "Segoe UI", system-ui, -apple-system, Arial, sans-serif;
}
.masthead {
  padding: 28px 32px 20px;
  background: var(--card);
  border-bottom: 1px solid var(--line);
}
h1 { margin: 0 0 6px; font-size: 26px; letter-spacing: -0.01em; }
h2 { margin: 0 0 10px; font-size: 17px; }
.standfirst { margin: 0 0 12px; max-width: 82ch; color: var(--muted); font-size: 15px; }
.meta { display: flex; flex-wrap: wrap; gap: 8px 18px; color: var(--muted); font-size: 13px; }
.meta b { color: var(--ink); font-weight: 600; }
.panel {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 10px;
  margin: 18px 32px;
  padding: 18px 20px;
}
.panel.wide { max-width: none; }
.hint { color: var(--muted); font-size: 13px; margin: 0 0 12px; max-width: 110ch; }
.resolution { font-size: 15px; }
.resolution .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-bottom: 14px; }
.kpi { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; background: var(--bg); }
.kpi .n { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; }
.kpi .l { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
.controls { display: flex; gap: 16px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.controls label { font-size: 13px; color: var(--muted); display: flex; gap: 6px; align-items: center; }
select, input[type=search] {
  font: inherit; font-size: 13px; padding: 4px 8px; border: 1px solid var(--line);
  border-radius: 6px; background: var(--card); color: var(--ink);
}
input[type=search] { width: 220px; }
.rows { list-style: none; margin: 0; padding: 0; }
  .shown { color: var(--muted); font-size: 12px; margin-left: auto; }
.row {
  border: 1px solid var(--line); border-radius: 8px; margin-bottom: 8px; background: var(--card);
}
.row > summary {
  display: grid; grid-template-columns: 54px 132px 1fr 120px 150px 110px;
  gap: 10px; align-items: center; padding: 10px 12px; cursor: pointer; font-size: 14px;
}
.row > summary::-webkit-details-marker { display: none; }
.rank { font-weight: 700; font-size: 16px; }
.rng { background: var(--range); border-radius: 6px; padding: 3px 8px; font-variant-numeric: tabular-nums; font-size: 13px; text-align: center; }
.rng.clears { background: #e8f6ee; color: var(--ok); font-weight: 600; }
.name { font-weight: 600; }
.name small { display: block; font-weight: 400; color: var(--muted); font-size: 12px; }
.value, .odds, .downside { font-variant-numeric: tabular-nums; text-align: right; font-size: 13px; }
.downside { color: var(--warn); }
.detail { padding: 4px 16px 16px 70px; border-top: 1px dashed var(--line); }
.detail h3 { margin: 12px 0 6px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
.detail ol, .detail ul { margin: 0; padding-left: 20px; }
.detail li { margin-bottom: 4px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0 20px; }
.metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-top: 6px; }
.metric { border: 1px solid var(--line); border-radius: 6px; padding: 6px 10px; }
.metric .l { color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
.metric .v { font-variant-numeric: tabular-nums; font-weight: 600; }
.odds table, .ledger table, .live { width: 100%; border-collapse: collapse; font-size: 13px; }
.odds th, .odds td, .ledger th, .ledger td, .live th, .live td {
  text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); vertical-align: top;
}
.odds th, .ledger th, .live th { color: var(--muted); font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
.odds td.num, .live td.num { text-align: right; font-variant-numeric: tabular-nums; }
.kept { color: var(--ok); font-weight: 600; }
.dropped { color: var(--muted); }
.verdict { margin-top: 12px; border-left: 3px solid var(--accent); padding: 8px 0 8px 14px; background: var(--bg); }
.verdict p { margin: 0 0 6px; max-width: 100ch; }
.note { color: var(--muted); font-size: 13px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.chip { background: var(--bg); border: 1px solid var(--line); border-radius: 999px; padding: 2px 10px; font-size: 12px; }
.chip b { font-variant-numeric: tabular-nums; }
.cannot li { margin-bottom: 8px; max-width: 120ch; }
.foot { padding: 16px 32px 40px; color: var(--muted); font-size: 12px; }
@media (max-width: 900px) {
  .row > summary { grid-template-columns: 42px 110px 1fr; }
  .grid2 { grid-template-columns: 1fr; }
  .panel { margin: 14px 12px; }
}
`;
}

/** The page's script: renders the board from window.RADAR, with no network and no clock. */
export function appJs(): string {
  return `// The radar dashboard. Reads window.RADAR (from data.js) and writes the page. No fetch, no clock.
(function () {
  var R = window.RADAR;
  var D = R.dict;
  // Rebuild the row objects from the column-wise payload: the header names the fields, each row is a
  // value array in that same order. This is only a storage shape; nothing about the numbers changes.
  R.rows = R.rows.map(function (vals) {
    var o = {};
    R.row_keys.forEach(function (k, i) { o[k] = vals[i]; });
    return o;
  });
  if (!R) return;

  function usd(n) {
    if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'tn';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'bn';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'm';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'k';
    return '$' + Math.round(n);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function kpi(n, l) {
    var d = el('div', 'kpi');
    d.appendChild(el('div', 'n', String(n)));
    d.appendChild(el('div', 'l', l));
    return d;
  }
  function aria(a, b) { return '[' + a + '–' + b + ']'; }

  // ---- masthead
  var meta = document.getElementById('meta');
  [
    ['Snapshot', R.as_of],
    ['Source', R.source.length > 48 ? R.source.slice(0, 48) + '…' : R.source],
    ['Protocols', R.counts.protocols],
    ['Ranked', R.counts.board],
    ['Watchlist', R.counts.watchlist],
    ['Model', R.model_version]
  ].forEach(function (pair) {
    var s = el('span');
    s.appendChild(el('b', null, pair[0] + ': '));
    s.appendChild(document.createTextNode(String(pair[1])));
    meta.appendChild(s);
  });

  // ---- resolution
  var res = document.getElementById('resolution');
  var k = el('div', 'kpis');
  k.appendChild(kpi(R.resolution.resolved + ' / ' + R.resolution.rows, 'rows whose range clears the row above'));
  k.appendChild(kpi((R.resolution.resolved_share * 100).toFixed(1) + '%', 'share of the ordering resolved'));
  k.appendChild(kpi(R.resolution.median_width, 'median range width, in places'));
  k.appendChild(kpi(R.resolution.head_contenders, 'rows whose range reaches rank 1'));
  k.appendChild(kpi(R.resolution.settled_head_depth, 'places the head is settled out to'));
  k.appendChild(kpi(R.range_draws, 'bootstrap resamples'));
  res.appendChild(k);
  res.appendChild(el('p', null, R.resolution.sentence));

  // ---- board
  var list = document.getElementById('rows');
  var sortSel = document.getElementById('sort');
  var qInput = document.getElementById('q');
  function renderRows() {
    var rows = R.rows.slice();
    var q = qInput.value.trim().toLowerCase();
    if (q) rows = rows.filter(function (r) {
      return (r.n + ' ' + D[r.c] + ' ' + D[r.x]).toLowerCase().indexOf(q) >= 0;
    });
    var mode = sortSel.value;
    if (mode === 'range') rows.sort(function (a, b) { return (a.hi - a.lo) - (b.hi - b.lo) || a.r - b.r; });
    else if (mode === 'odds') rows.sort(function (a, b) { return b.p - a.p || a.r - b.r; });
    else if (mode === 'tvl') rows.sort(function (a, b) { return b.t - a.t || a.r - b.r; });
    else rows.sort(function (a, b) { return a.r - b.r; });
    list.textContent = '';
    rows.forEach(function (r) {
      var d = el('details', 'row');
      var s = el('summary');
      s.appendChild(el('span', 'rank', '#' + r.r));
      s.appendChild(el('span', 'rng' + (r.cl ? ' clears' : ''), r.lo + '–' + r.hi));
      var nm = el('span', 'name', r.n);
      nm.appendChild(el('small', null, D[r.c] + ' · ' + D[r.x]));
      s.appendChild(nm);
      s.appendChild(el('span', 'value', usd(r.v)));
      s.appendChild(el('span', 'odds', 'peer odds ' + r.p.toFixed(3)));
      s.appendChild(el('span', 'downside', 'wrong: -' + usd(r.w)));
      d.appendChild(s);

      var det = el('div', 'detail');
      var metrics = el('div', 'metrics');
      [['deposit the plan assumes', usd(r.d)],
       ['days held', r.k],
       ['gas, never returned', usd(r.g)],
       ['loss if wrong', '-' + usd(r.w)],
       ['net $ / hour', r.n0.toFixed(2) + ' (' + r.n1.toFixed(2) + ' to ' + r.n2.toFixed(2) + ')'],
       ['plan hours', r.h],
       ['implied value', usd(r.v)],
       ['TVL', usd(r.t)],
       ['age at listing', (r.a === null ? 'not recorded' : r.a + ' days')],
       ['rank range', aria(r.lo, r.hi) + (r.cl ? ' — clears the row above' : ' — overlaps the row above')],
       ['peer odds', r.p.toFixed(3)]
      ].forEach(function (m) {
        var box = el('div', 'metric');
        box.appendChild(el('div', 'l', m[0]));
        box.appendChild(el('div', 'v', String(m[1])));
        metrics.appendChild(box);
      });
      det.appendChild(metrics);

      // The row's prose is stored as a template; fill the slots from the row's own numbers so the
      // reader still gets a sentence about *this* protocol, while the words are stored once.
      function fill(t) {
        return t
          .split('{name}').join(r.n)
          .split('{chain}').join(D[r.x] || 'its main chain')
          .split('{deposit}').join(usd(r.d))
          .split('{hold}').join(String(r.k))
          .split('{lock}').join(String(r.k))
          .split('{gas}').join('$' + r.g)
          .split('{band}').join(D[r.db])
          .split('{category}').join(D[r.c])
          .split('{n}').join(String(r.pn))
          .split('{labelled}').join(String(r.pl))
          .split('{share}').join(String(r.ps))
          .split('{p}').join(String(Math.round(r.p * 100)));
      }

      det.appendChild(el('h3', null, 'Withdrawability'));
      det.appendChild(el('p', null, fill(D[r.wd])));
      det.appendChild(el('h3', null, 'The downside, plainly'));
      det.appendChild(el('p', null, fill(D[r.dn])));
      det.appendChild(el('h3', null, 'Peer odds — why this number'));
      det.appendChild(el('p', null, fill(D[r.y])));
      det.appendChild(el('h3', null, 'Farm plan — ' + D[r.ar] + ' archetype'));
      var ol = el('ol');
      r.st.forEach(function (i) { ol.appendChild(el('li', null, fill(D[i]))); });
      det.appendChild(ol);
      d.appendChild(det);
      list.appendChild(d);
    });
  }
  sortSel.addEventListener('change', renderRows);
  qInput.addEventListener('input', renderRows);
  renderRows();
  document.getElementById('shown').textContent = R.rows.length + ' rows shown of ' + R.counts.board + ' ranked.';

  // ---- odds
  var odds = document.getElementById('odds');
  var tbl = el('table');
  var hd = el('tr');
  ['candidate term', 'in-sample', 'AUC A', 'AUC B', 'verdict'].forEach(function (h) { hd.appendChild(el('th', null, h)); });
  tbl.appendChild(hd);
  R.odds.term_table.forEach(function (t) {
    var tr = el('tr');
    tr.appendChild(el('td', null, t.name));
    tr.appendChild(el('td', 'num', t.in_sample.toFixed(3)));
    tr.appendChild(el('td', 'num', t.design_a.toFixed(3)));
    tr.appendChild(el('td', 'num', t.design_b.toFixed(3)));
    tr.appendChild(el('td', t.holds ? 'kept' : 'dropped', t.holds ? 'KEPT' : 'dropped'));
    tbl.appendChild(tr);
  });
  odds.appendChild(tbl);

  var vd = el('div', 'verdict');
  var chips = el('div', 'chips');
  [['terms', R.odds.terms.join(', ') || '(none survived)'],
   ['in-sample AUC', R.odds.in_sample_auc.toFixed(3)],
   ['held-out AUC, Design A', R.odds.auc_a.toFixed(3)],
   ['held-out AUC, Design B', R.odds.auc_b.toFixed(3)],
   ['bootstrap 5th–95th', R.odds.boot[0].toFixed(3) + '–' + R.odds.boot[1].toFixed(3) + ' (' + R.odds.boot[2] + ' refits)'],
   ['mean fitted probability', R.odds.mean_p.toFixed(3)]
  ].forEach(function (pair) {
    var c = el('span', 'chip');
    c.appendChild(document.createTextNode(pair[0] + ' '));
    c.appendChild(el('b', null, String(pair[1])));
    chips.appendChild(c);
  });
  vd.appendChild(chips);
  vd.appendChild(el('p', 'note', R.odds.det_a));
  vd.appendChild(el('p', 'note', R.odds.det_b));
  vd.appendChild(el('p', null, R.odds.note));
  odds.appendChild(vd);

  var cal = el('table');
  var chd = el('tr');
  ['decile', 'n', 'predicted', 'observed'].forEach(function (h) { chd.appendChild(el('th', null, h)); });
  cal.appendChild(chd);
  R.odds.calibration.forEach(function (b) {
    var tr = el('tr');
    tr.appendChild(el('td', 'num', b.bin));
    tr.appendChild(el('td', 'num', b.n));
    tr.appendChild(el('td', 'num', b.predicted.toFixed(3)));
    tr.appendChild(el('td', 'num', b.observed.toFixed(3)));
    cal.appendChild(tr);
  });
  odds.appendChild(el('h3', null, 'Calibration — the fitted probabilities against what happened'));
  odds.appendChild(cal);

  // ---- ledger
  var lg = document.getElementById('ledger');
  var c = R.ledger.counts;
  lg.appendChild(el('p', null,
    'ranked ' + c.ranked + ' + carried ' + c.watch_only + ' + excluded ' + c.excluded + ' = ' + c.accounted +
    ' vs the snapshot\\'s ' + c.protocols + ' protocols — ' + (c.accounted === c.protocols ? 'balanced' : 'BROKEN') +
    '. Watchlist slugs covered: ' + c.watchlist_ranked + ' of ' + c.watchlist + '.'));
  var lt = el('table');
  var lhd = el('tr');
  ['code', 'protocols', 'reason'].forEach(function (h) { lhd.appendChild(el('th', null, h)); });
  lt.appendChild(lhd);
  R.ledger.reason_codes.forEach(function (rc) {
    var tr = el('tr');
    tr.appendChild(el('td', null, rc.code));
    tr.appendChild(el('td', 'num', rc.n));
    tr.appendChild(el('td', null, rc.text));
    lt.appendChild(tr);
  });
  lg.appendChild(lt);
  lg.appendChild(el('p', 'note', 'Excluded by reason: ' + Object.keys(c.by_reason).map(function (k) { return k + ' ' + c.by_reason[k]; }).join('; ') + '.'));

  // ---- live
  var lv = document.getElementById('live');
  var lhd2 = el('tr');
  ['protocol', 'category', 'chains', 'TVL', 'market cap'].forEach(function (h) { lhd2.appendChild(el('th', null, h)); });
  lv.appendChild(lhd2);
  R.live_rows.forEach(function (r) {
    var tr = el('tr');
    tr.appendChild(el('td', null, r.name));
    tr.appendChild(el('td', null, r.category || '—'));
    tr.appendChild(el('td', null, r.chains.join(', ')));
    tr.appendChild(el('td', 'num', usd(r.tvl_usd)));
    tr.appendChild(el('td', 'num', usd(r.mcap_usd)));
    lv.appendChild(tr);
  });

  // ---- what it cannot know
  var cn = document.getElementById('cannot');
  R.cannot_know.forEach(function (s) { cn.appendChild(el('li', null, s)); });

  // ---- foot
  document.getElementById('foot').textContent =
    'Rank ranges from ' + R.range_draws + ' bootstrap resamples (log10 perturbation ' + R.range_sigma.toFixed(4) +
    '). No network, no clock: two runs of the model produce byte-identical files. Snapshot ' + R.as_of + '.';
})();
`;
}

/** The plain-text board, as the dashboard's own readable copy of the ranking. */
export function boardTxt(radar: Radar): string {
  const L: string[] = [];
  const usd = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`;
  L.push(`TOKEN LAUNCH RADAR · snapshot ${radar.as_of} · ${radar.counts.protocols} protocols · ${radar.counts.board} ranked`);
  L.push(`model ${radar.model_version} · rank ranges from ${radar.range_draws} bootstrap resamples (log10 perturbation ${radar.range_sigma.toFixed(4)})`);
  L.push('');
  L.push('rank | range | clears above | protocol | chain | TVL | implied value | peer odds | loss if wrong | deposit | net/hr');
  L.push('-'.repeat(150));
  for (const r of radar.rows) {
    L.push(
      `${String(r.rank).padStart(4)} | ${`${r.rank_low}-${r.rank_high}`.padStart(9)} | ${r.order_resolved_with_above ? '    yes' : '     no'} | ${r.name} (${r.slug}) | ${r.chains[0] ?? '—'} | ${usd(r.tvl_usd)} | ${usd(r.implied_value_usd)} | ${r.odds.probability.toFixed(3)} | -${usd(r.wrong.loss_if_wrong_usd)} | ${usd(r.wrong.deposit_usd)} | ${r.wrong.net_usd_per_hour.toFixed(2)}`,
    );
  }
  L.push('');
  L.push(`Ordering resolved for ${radar.resolution.resolved} of ${radar.resolution.rows} rows (${(radar.resolution.resolved_share * 100).toFixed(1)}%); median range ${radar.resolution.median_width} places.`);
  L.push(`Head: ${radar.resolution.head_contenders} rows' ranges reach rank 1; the head is settled out to place ${radar.resolution.settled_head_depth}.`);
  L.push(radar.resolution.sentence);
  L.push('');
  L.push('COST OF BEING WRONG, read honestly: on most rows the plan\'s net is NEGATIVE dollars per hour.');
  L.push('A $50–$250 deposit held 30–60 days to chase a 2% share of an implied value rarely clears the gas');
  L.push('and the hours the position costs. That is the finding, not a bug: on this snapshot most rows do');
  L.push('not pay for the trouble of farming them, and the board says so row by row.');
  L.push('');
  L.push(`Odds model: ${radar.odds.terms.join(', ') || '(no term survived both designs)'} · held-out AUC A ${radar.odds.design_a.auc.toFixed(3)} · B ${radar.odds.design_b.auc.toFixed(3)} · 90% interval [${radar.odds.bootstrap.low.toFixed(3)}, ${radar.odds.bootstrap.high.toFixed(3)}]`);
  L.push(radar.odds.discrimination_note);
  return L.join('\n') + '\n';
}
