/* tiny static server for local preview */
require('http').createServer((req, res) => {
  const f = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const path = require('path');
  const file = path.join(__dirname, 'www', f.replace(/\\/g, '/').replace(/^\/+/, ''));
  require('fs').readFile(file, (e, d) => {
    if (e) { res.writeHead(404); res.end('nf'); return; }
    const ext = path.extname(file);
    const m = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
    res.writeHead(200, { 'Content-Type': m[ext] || 'text/plain' });
    res.end(d);
  });
}).listen(8077, () => console.log('preview on http://localhost:8077'));
