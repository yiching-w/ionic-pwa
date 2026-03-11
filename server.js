const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2'
};

const server = http.createServer((req, res) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);

    let filePath = req.url === '/' ? '/index.html' : req.url;
    filePath = path.join(PUBLIC_DIR, filePath);

    // 安全檢查：防止目錄遍歷攻擊
    if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    // 處理 PNG 請求但實際是 SVG 的情況
    fs.readFile(filePath, (err, content) => {
        if (err) {
            // 如果是 .png 檔案找不到，嘗試讀取 .svg
            if (err.code === 'ENOENT' && ext === '.png') {
                const svgPath = filePath.replace('.png', '.svg');
                fs.readFile(svgPath, (svgErr, svgContent) => {
                    if (svgErr) {
                        res.writeHead(404);
                        res.end('File not found');
                    } else {
                        res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
                        res.end(svgContent, 'utf-8');
                    }
                });
                return;
            }

            if (err.code === 'ENOENT') {
                res.writeHead(404);
                res.end('File not found');
            } else {
                res.writeHead(500);
                res.end('Server error');
            }
            return;
        }

        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content, 'utf-8');
    });
});

server.listen(PORT, '0.0.0.0', () => {
    const interfaces = require('os').networkInterfaces();
    let localIP = 'localhost';

    // 找到本機 IP
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                localIP = iface.address;
                break;
            }
        }
    }

    console.log('');
    console.log('='.repeat(50));
    console.log('  PWA 開發伺服器已啟動！');
    console.log('='.repeat(50));
    console.log('');
    console.log('  本機存取:');
    console.log(`    http://localhost:${PORT}`);
    console.log('');
    console.log('  手機存取 (需在同一網路):');
    console.log(`    http://${localIP}:${PORT}`);
    console.log('');
    console.log('  提示: 在手機瀏覽器中開啟上述網址');
    console.log('        某些 PWA 功能需要 HTTPS 才能使用');
    console.log('');
    console.log('  按 Ctrl+C 停止伺服器');
    console.log('='.repeat(50));
});
