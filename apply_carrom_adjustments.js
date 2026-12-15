const fs = require('fs');

// 1. UPDATE carrom.js
const carromPath = 'C:\\Users\\lenovo\\Desktop\\QuoridorPro\\www\\js\\carrom.js';
let carromCode = fs.readFileSync(carromPath, 'utf8');

// Update STRIKER_RADIUS to 27
carromCode = carromCode.replace(
  /STRIKER_RADIUS:\s*[\d\.]+,/,
  'STRIKER_RADIUS: 27, // Enlarge striker slightly as requested'
);

// Update Playing surface to lighter wood
const oldSurface = `    // 2. Playing Surface: Dark, Rich Polished Mahogany Wood (خشبي غامق ملكي زاهٍ ومصقول)
    const innerSize = V - B * 2;
    const bedGrad = ctx.createRadialGradient(mid, mid, 35, mid, mid, V * 0.72);
    bedGrad.addColorStop(0, '#381f13');    // Heartwood: Rich warm dark mahogany
    bedGrad.addColorStop(0.55, '#28140b');  // Mid: Polished dark teak
    bedGrad.addColorStop(1, '#1a0c05');    // Outer edge: Lustrous dark ebony rosewood`;

const newSurface = `    // 2. Playing Surface: Warm Light Natural Maple/Birch Wood (لون اللوح فاتح ومشرق)
    const innerSize = V - B * 2;
    const bedGrad = ctx.createRadialGradient(mid, mid, 30, mid, mid, V * 0.72);
    bedGrad.addColorStop(0, '#edd4b4');    // Center: Warm bright honey maple
    bedGrad.addColorStop(0.55, '#dfc098'); // Mid: Luminous caramel birch wood
    bedGrad.addColorStop(1, '#cca06c');    // Edge: Polished warm teak perimeter`;

if (carromCode.includes(oldSurface)) {
  carromCode = carromCode.replace(oldSurface, newSurface);
} else {
  // Regex replacement
  carromCode = carromCode.replace(
    /\/\/ 2\. Playing Surface:[\s\S]*?ctx\.fillRect\(B, B, innerSize, innerSize\);/,
    `// 2. Playing Surface: Warm Light Natural Maple/Birch Wood (لون اللوح فاتح ومشرق)
    const innerSize = V - B * 2;
    const bedGrad = ctx.createRadialGradient(mid, mid, 30, mid, mid, V * 0.72);
    bedGrad.addColorStop(0, '#edd4b4');    // Center: Warm bright honey maple
    bedGrad.addColorStop(0.55, '#dfc098'); // Mid: Luminous caramel birch wood
    bedGrad.addColorStop(1, '#cca06c');    // Edge: Polished warm teak perimeter
    ctx.fillStyle = bedGrad;
    ctx.fillRect(B, B, innerSize, innerSize);`
  );
}

// Update Inner Cushion Rubber border to dark walnut
carromCode = carromCode.replace(
  /ctx\.strokeStyle = '#180702';[\s\S]*?ctx\.strokeRect\(B, B, innerSize, innerSize\);/,
  `ctx.strokeStyle = '#281106';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(B, B, innerSize, innerSize);`
);

// Update drawBoardMarkings with darker red circles, clearer dark lines, and larger circle size
carromCode = carromCode.replace(
  /const fillDarkRed = '#881337';[\s\S]*?const darkRedBorder = '#4c0519';/,
  `const lineCol = '#1a0802'; // خطوط شديدة الوضوح على اللوح الفاتح
    const fillDarkRed = '#5c0b1a'; // دوائر حمراء غامقة جداً (Deep Wine/Burgundy)
    const darkRedHighlight = '#7c1326';
    const darkRedBorder = '#2b020b';`
);

// Update circleRadius to 19.5 (larger circles)
carromCode = carromCode.replace(
  /const circleRadius = 17\.5;/,
  'const circleRadius = 19.5;'
);

fs.writeFileSync(carromPath, carromCode, 'utf8');
console.log('carrom.js updated successfully!');


// 2. UPDATE style.css (Position adjustments: lower top buttons and lower board)
const cssPath = 'C:\\Users\\lenovo\\Desktop\\QuoridorPro\\www\\css\\style.css';
let cssCode = fs.readFileSync(cssPath, 'utf8');

// Lower top screen padding for carrom
cssCode = cssCode.replace(
  /padding:\s*env\(safe-area-inset-top,\s*6px\)\s*6px\s*env\(safe-area-inset-bottom,\s*12px\)\s*6px\s*!important;/,
  'padding: calc(env(safe-area-inset-top, 6px) + 14px) 6px env(safe-area-inset-bottom, 12px) 6px !important;'
);

// Lower carrom top HUD slightly
cssCode = cssCode.replace(
  /\.carrom-hud\s*\{[\s\S]*?min-height:\s*42px\s*!important;\s*\}/,
  `.carrom-hud {
  width: 100% !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 5px 8px !important;
  margin-top: 10px !important;
  background: rgba(28, 25, 23, 0.88) !important;
  border: 1px solid rgba(254, 243, 199, 0.20) !important;
  border-radius: 16px !important;
  backdrop-filter: blur(12px) !important;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.4) !important;
  z-index: 20 !important;
  min-height: 42px !important;
}`
);

// Lower board wrap downwards (margin 16px top)
cssCode = cssCode.replace(
  /\.carrom-board-wrap\s*\{[\s\S]*?margin:\s*4px auto 2px auto !important;\s*\}/,
  `.carrom-board-wrap {
  width: calc(100vw - 6px) !important;
  max-width: 485px !important;
  aspect-ratio: 1 / 1 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 18px !important;
  box-shadow: 0 16px 44px rgba(0, 0, 0, 0.75) !important;
  background: #120502 !important;
  overflow: hidden !important;
  margin: 16px auto 6px auto !important;
}`
);

fs.writeFileSync(cssPath, cssCode, 'utf8');
console.log('style.css updated successfully!');
