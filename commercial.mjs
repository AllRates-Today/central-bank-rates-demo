// Builds dist/commercial-banks/index.html from the catalog inside the
// bank-exchange-rates package. It makes no API calls.
import { mkdir, writeFile } from 'node:fs/promises';
import { countries, banks as packageBanks } from 'bank-exchange-rates';

// Changes since bank-exchange-rates 1.0.2. Remove once a newer release has them.
const RETIRED = new Set(['hr/croatiabanka', 'de/spkneuulm']);
const ADDED = {
  gb: [{ code: 'asda', name: 'Asda Travel Money' }, { code: 'tesco', name: 'Tesco Travel Money' }],
};
function banks(cc) {
  const rows = packageBanks(cc).filter((b) => !RETIRED.has(`${cc}/${b.code}`));
  const have = new Set(rows.map((b) => b.code));
  return [...rows, ...(ADDED[cc] ?? []).filter((b) => !have.has(b.code))];
}

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n) => n.toLocaleString('en-US');

const list = [...countries()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
const BANK_COUNT = list.reduce((n, c) => n + banks(c.code).length, 0);
const COUNTRY_COUNT = list.length;

function section(c) {
  const rows = banks(c.code);
  return `<details data-search="${esc(`${c.name} ${c.code} ${c.currency} ${rows.map((b) => `${b.name} ${b.code}`).join(' ')}`.toLowerCase())}">
  <summary><b>${esc(c.name)}</b> <span>${esc(c.currency)} · ${rows.length} ${rows.length === 1 ? 'bank' : 'banks'}</span></summary>
  <p><a href="https://allratestoday.com/bank-exchange-rate-api/${c.code}/">Today's bank rates in ${esc(c.name)}</a></p>
  <ul>
${rows.map((b) => `    <li><a href="https://allratestoday.com/bank-exchange-rate-api/${c.code}/${b.code}/">${esc(b.name)}</a> <code>${esc(c.code)}/${esc(b.code)}</code></li>`).join('\n')}
  </ul>
</details>`;
}

const snippet = `npm install bank-exchange-rates

import { BankExchangeRates } from 'bank-exchange-rates';

const banks = new BankExchangeRates({ apiKey: process.env.ALLRATES_API_KEY });

// One bank: country code, bank code, currency
const dbs = await banks.rate('sg', 'dbs', 'USD');
console.log(dbs.buy, dbs.sell, dbs.spread_pct);

// Which bank in India sells USD cheapest?
const best = await banks.compare('in', 'USD', { side: 'sell' });
console.log(best[0].name, best[0].sell);`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Commercial Bank Exchange Rates: ${num(BANK_COUNT)} bank codes in ${COUNTRY_COUNT} countries</title>
<meta name="description" content="Find the code for any of ${num(BANK_COUNT)} commercial banks in ${COUNTRY_COUNT} countries and read its buy and sell exchange rates with the bank-exchange-rates npm package.">
<link rel="canonical" href="https://allrates-today.github.io/central-bank-rates-demo/commercial-banks/">
<style>
:root{--bg:#f6f7f9;--card:#fff;--text:#1a202c;--muted:#64748b;--border:#e2e8f0;--accent:#2563eb;--code-bg:#0f172a;--code-text:#e2e8f0}
@media (prefers-color-scheme: dark){:root{--bg:#0b1220;--card:#151e31;--text:#e5eaf2;--muted:#8fa0b8;--border:#263349;--accent:#7aa5ff;--code-bg:#0a0f1c;--code-text:#cbd5e1}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.wrap{max-width:900px;margin:0 auto;padding:2rem 1.25rem 4rem}
h1{font-size:1.7rem;margin:.5rem 0 .3rem}
h2{font-size:1.3rem;margin:2rem 0 .6rem}
a{color:var(--accent)}
.lede,.pagefoot,summary span{color:var(--muted)}
pre{background:var(--code-bg);color:var(--code-text);padding:.9rem 1rem;border-radius:.5rem;overflow-x:auto;font-size:.82rem;line-height:1.5}
#filter{width:100%;max-width:26rem;padding:.6rem .9rem;font-size:1rem;border:1px solid var(--border);border-radius:.6rem;background:var(--card);color:var(--text);margin-bottom:1rem}
details{background:var(--card);border:1px solid var(--border);border-radius:.6rem;padding:.6rem .9rem;margin-bottom:.5rem}
summary{cursor:pointer}
details ul{margin:.4rem 0;padding-left:1.2rem}
li code{color:var(--muted);font-size:.85em}
</style>
</head>
<body>
<div class="wrap">
  <p><a href="../">← Central bank rates</a></p>
  <h1>Commercial Bank Exchange Rates</h1>
  <p class="lede">${num(BANK_COUNT)} banks in ${COUNTRY_COUNT} countries. These are the buy and sell rates each bank shows its own customers, not central bank reference rates.</p>
  <h2>Read a bank's rates</h2>
  <pre><code>${esc(snippet)}</code></pre>
  <p>You need a <a href="https://allratestoday.com/register">free API key</a>. Package: <a href="https://www.npmjs.com/package/bank-exchange-rates">npm</a> · <a href="https://github.com/AllRates-Today/bank-exchange-rates">GitHub</a></p>
  <h2>Find a bank code</h2>
  <input id="filter" type="search" placeholder="Country, currency or bank, e.g. HSBC" aria-label="Filter banks">
${list.map(section).join('\n')}
  <p id="none" hidden>No bank matches.</p>
  <p class="pagefoot">Source on <a href="https://github.com/AllRates-Today/central-bank-rates-demo">GitHub</a>.</p>
</div>
<script>
const input=document.getElementById('filter'),none=document.getElementById('none');
input.addEventListener('input',()=>{
  const q=input.value.trim().toLowerCase();let shown=0;
  for(const d of document.querySelectorAll('details')){
    const hit=!q||d.dataset.search.includes(q);
    d.hidden=!hit;d.open=!!q&&hit;if(hit)shown++;
    for(const li of d.querySelectorAll('li'))
      li.hidden=!!q&&hit&&!li.textContent.toLowerCase().includes(q)&&[...d.querySelectorAll('li')].some(x=>x.textContent.toLowerCase().includes(q));
  }
  none.hidden=shown>0;
});
</script>
</body>
</html>
`;

await mkdir('dist/commercial-banks', { recursive: true });
await writeFile('dist/commercial-banks/index.html', html);
console.log(`Wrote dist/commercial-banks/index.html (${BANK_COUNT} banks, ${COUNTRY_COUNT} countries).`);
