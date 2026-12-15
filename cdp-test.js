const http = require('http');

function getWsUrl() {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9222/json', (res) => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        const pages = JSON.parse(d);
        resolve(pages[0].webSocketDebuggerUrl);
      });
    }).on('error', reject);
  });
}

async function evalInPage(expr) {
  const wsUrl = await getWsUrl();
  const WebSocket = require('ws');
  return new Promise((resolve) => {
    const ws = new WebSocket(wsUrl);
    ws.on('open', () => {
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: { expression: expr, returnByValue: true }
      }));
    });
    ws.on('message', (msg) => {
      const res = JSON.parse(msg);
      if (res.id === 1) {
        ws.close();
        resolve(res.result);
      }
    });
  });
}

async function run() {
  const action = process.argv[2] || 'settings';
  if (action === 'settings') {
    const res = await evalInPage("document.getElementById('top-btn-settings').click()");
    console.log('Opened settings:', res);
  } else if (action === 'snakes') {
    const res = await evalInPage("document.getElementById('mode-card-snakes').click()");
    console.log('Opened snakes:', res);
  } else if (action === 'snakes-start') {
    const res = await evalInPage("document.getElementById('sl-start-btn').click()");
    console.log('Started snakes match:', res);
  }
}

run();
