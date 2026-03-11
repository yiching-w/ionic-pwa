// 簡易圖標生成腳本
// 由於無法生成真實 PNG，這裡使用 data URI 創建 placeholder 圖標

const fs = require('fs');
const path = require('path');

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const iconsDir = path.join(__dirname, 'public', 'icons');

// 確保目錄存在
if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
}

// 創建一個簡單的 SVG 並存為各種尺寸的 "icon" 檔案
// 實際專案中應該使用真正的 PNG 圖標
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea"/>
      <stop offset="100%" style="stop-color:#764ba2"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="100" fill="url(#grad)"/>
  <text x="256" y="320" font-family="Arial, sans-serif" font-size="280" font-weight="bold" fill="white" text-anchor="middle">P</text>
</svg>`;

sizes.forEach(size => {
    const filename = `icon-${size}.png`;
    const filepath = path.join(iconsDir, filename);

    // 由於 Node.js 原生無法生成 PNG，我們複製 SVG 作為替代
    // 在實際專案中，請使用 sharp 或 canvas 等套件生成真實 PNG
    fs.writeFileSync(filepath.replace('.png', '.svg'), svgContent);
    console.log(`Created ${filename} (as SVG)`);
});

console.log('\n注意: 已建立 SVG 圖標。');
console.log('如需真實 PNG 圖標，請使用線上工具如 https://realfavicongenerator.net/ 生成');
