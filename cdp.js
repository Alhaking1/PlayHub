/* CDP evaluate on phone WebView via websocket (adb forward tcp:9222) */
const expr = process.argv[2] || 'document.title';
fetch('http://127.0.0.1:9222/json/list').then(r => r.json()).then(list => {
  const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!page) { console.log('NO PAGE TARGET'); process.exit(1); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  ws.onopen = () => {
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }));
  };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id === 1) {
      console.log(JSON.stringify(m.result, null, 1).slice(0, 4000));
      ws.close(); process.exit(0);
    }
  };
  setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 8000);
});
