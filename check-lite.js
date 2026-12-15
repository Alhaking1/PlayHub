/* list which required API classes exist in the lite classes.jar */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function readJar(zipPath) {
  const b = fs.readFileSync(zipPath);
  let off = 0;
  const entries = {};
  // parse End of Central Directory
  let eocd = -1;
  for (let i = b.length - 22; i >= 0; i--) {
    if (b.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  const count = b.readUInt16LE(eocd + 10);
  let p = b.readUInt32LE(eocd + 16);           // central dir offset
  for (let i = 0; i < count; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) break;
    const method = b.readUInt16LE(p + 10);
    const csize = b.readUInt32LE(p + 20);
    const nameLen = b.readUInt16LE(p + 28);
    const extraLen = b.readUInt16LE(p + 30);
    const commLen = b.readUInt16LE(p + 32);
    const lho = b.readUInt32LE(p + 42);
    const name = b.slice(p + 46, p + 46 + nameLen).toString('latin1');
    // local header: find data start
    const lnLen = b.readUInt16LE(lho + 26);
    const leLen = b.readUInt16LE(lho + 28);
    const data0 = lho + 30 + lnLen + leLen;
    entries[name] = { method, csize, data0, lho };
    p += 46 + nameLen + extraLen + commLen;
  }
  const out = {};
  for (const [name, e] of Object.entries(entries)) {
    if (!name.endsWith('.class')) { out[name] = -1; continue; }
    let data;
    if (e.method === 0) data = b.slice(e.data0, e.data0 + e.csize);
    else data = zlib.inflateRawSync(b.slice(e.data0, e.data0 + e.csize));
    out[name] = data.length;
  }
  return out;
}

const jar = path.join(__dirname, 'sdk', 'play-services-ads-lite-23.6.0.aar');
console.log('(checking nested classes.jar inside the AAR — lite variant)');

// quick: AAR contains nested classes.jar; easier to use system unzip via fs? reuse earlier script approach:
const AdmZip = null;
console.log('NOTE run from node with manual nested extraction');
