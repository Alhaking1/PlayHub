/* Resolve + download Google Mobile Ads SDK (play-services-ads) and its
   transitive deps from Google Maven, for a manual (no-Gradle) APK build. */
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.join(__dirname, 'sdk');
const BASE = 'https://dl.google.com/android/maven2/';
const TOP = 'com.google.android.gms:play-services-ads:23.6.0';

function get(url) {
  return new Promise((res, rej) => {
    https.get(url, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return res(get(r.headers.location));
      if (r.statusCode !== 200) { const e = new Error('HTTP ' + r.statusCode + ' ' + url); e.status = r.statusCode; return rej(e); }
      const chunks = [];
      r.on('data', c => chunks.push(c));
      r.on('end', () => res(Buffer.concat(chunks)));
    }).on('error', rej);
  });
}

const wanted = new Map();     // "g:a" -> version
const seenPom = new Set();
let q = [ TOP ];

const num = v => v.split('.').map(Number);
function newer(a, b) {
  const x = num(a), y = num(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const dx = x[i] || 0, dy = y[i] || 0;
    if (dx !== dy) return dx > dy;
  }
  return false;
}
const g1 = m => (m ? m[1] : null);

async function fetchPom(coord) {
  const [ g, a, v ] = coord.split(':');
  const key = g + ':' + a;
  const have = wanted.get(key);
  if (have && have !== v) console.log('note: ' + key + ' sees ' + v + ' while holding ' + have);
  if (!have || newer(v, have)) wanted.set(key, v);
  const pk = key + ':' + v;
  if (seenPom.has(pk)) return;
  seenPom.add(pk);
  const dir = `${g.replace(/\./g, '/')}/${a}/${v}`;
  let xml;
  try { xml = (await get(BASE + dir + `/${a}-${v}.pom`)).toString('utf8'); }
  catch (e) { console.log('pom missing: ' + coord + ' (' + e.status + ')'); return; }
  const blocks = xml.match(/<dependency>[\s\S]*?<\/dependency>/g) || [];
  for (const b of blocks) {
    if (/<optional>\s*true/.test(b)) continue;
    const dg = g1(b.match(/<groupId>\s*([^<\s]+)\s*<\/groupId>/));
    const da = g1(b.match(/<artifactId>\s*([^<\s]+)\s*<\/artifactId>/));
    let dv = g1(b.match(/<version>\s*([^<\s]+)\s*<\/version>/));
    const type = g1(b.match(/<type>\s*([^<\s]+)\s*<\/type>/)) || 'jar';
    if (!dg || !da) continue;
    if (!dv || dv.includes('$')) { console.log('managed-version dep skipped: ' + dg + ':' + da); continue; }
    if (type !== 'jar' && type !== 'aar') continue;
    q.push(`${dg}:${da}:${dv}`);
  }
}

(async () => {
  fs.mkdirSync(ROOT, { recursive: true });
  while (q.length) { const n = q; q = []; await Promise.all(n.map(fetchPom)); }

  console.log('\n=== RESOLVED ' + wanted.size + ' artifacts ===');
  for (const [ k, v ] of [ ...wanted.entries() ].sort()) console.log('  ' + k + ':' + v);

  for (const [ key, v ] of wanted) {
    const [ g, a ] = key.split(':');
    const dir = `${g.replace(/\./g, '/')}/${a}/${v}`;
    for (const ext of [ 'aar', 'jar' ]) {
      const out = path.join(ROOT, `${a}-${v}.${ext}`);
      if (fs.existsSync(out)) break;
      const url = BASE + dir + `/${a}-${v}.${ext}`;
      try {
        const buf = await get(url);
        fs.writeFileSync(out, buf);
        console.log('ok: ' + a + '-' + v + '.' + ext);
        break;
      } catch (e) {
        if (e.status !== 404) console.log('fail ' + url + ' ' + e.status);
      }
    }
  }
  console.log('DONE');
})();
