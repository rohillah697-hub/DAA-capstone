const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const INITIAL_PORT = 3000;
const ROOT_DIR = __dirname;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm'
};

function serveFile(req, res, filePath, stat) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Handle HTTP Range Requests (Crucial for smooth 60-FPS MP4 video streaming)
    const range = req.headers.range;
    if (range && stat.size > 0) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;

        if (start >= stat.size || end >= stat.size) {
            res.writeHead(416, {
                'Content-Range': `bytes */${stat.size}`
            });
            return res.end();
        }

        const chunksize = (end - start) + 1;
        const stream = fs.createReadStream(filePath, { start, end });

        res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize,
            'Content-Type': contentType,
            'Cache-Control': 'no-cache'
        });

        stream.pipe(res);
    } else {
        res.writeHead(200, {
            'Content-Length': stat.size,
            'Content-Type': contentType,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-cache'
        });

        fs.createReadStream(filePath).pipe(res);
    }
}

function createServer(port) {
    const server = http.createServer((req, res) => {
        let reqPath = decodeURI(req.url.split('?')[0]);
        if (reqPath === '/' || reqPath === '') {
            reqPath = '/index.html';
        }

        const safePath = path.normalize(path.join(ROOT_DIR, reqPath));

        // Prevent directory traversal
        if (!safePath.startsWith(ROOT_DIR)) {
            res.writeHead(403, { 'Content-Type': 'text/plain' });
            return res.end('403 Forbidden');
        }

        fs.stat(safePath, (err, stat) => {
            if (err) {
                // If requested a directory, try index.html inside it
                if (err.code === 'ENOENT') {
                    res.writeHead(404, { 'Content-Type': 'text/plain' });
                    return res.end(`404 Not Found: ${req.url}`);
                }
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                return res.end('500 Internal Server Error');
            }

            if (stat.isDirectory()) {
                const indexPath = path.join(safePath, 'index.html');
                fs.stat(indexPath, (indexErr, indexStat) => {
                    if (!indexErr && indexStat.isFile()) {
                        serveFile(req, res, indexPath, indexStat);
                    } else {
                        res.writeHead(404, { 'Content-Type': 'text/plain' });
                        res.end('404 Not Found');
                    }
                });
            } else {
                serveFile(req, res, safePath, stat);
            }
        });
    });

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.log(`Port ${port} in use, trying port ${port + 1}...`);
            createServer(port + 1);
        } else {
            console.error('Server error:', err);
        }
    });

    server.listen(port, () => {
        const url = `http://localhost:${port}`;
        console.log('\n======================================================');
        console.log('  🚀 MINI COURIER PLANNER — DEV SERVER ACTIVE');
        console.log('======================================================');
        console.log(`  👉 Local:   ${url}`);
        console.log('  🎥 60-FPS Streaming: Enabled (HTTP 206 Range Support)');
        console.log('  ⚡ Zero-dependency high-speed launch');
        console.log('  Press Ctrl+C to stop the server\n');

        // Automatically open the default browser on Windows/Mac/Linux
        const startCmd = process.platform === 'win32'
            ? `start "" "${url}"`
            : process.platform === 'darwin'
            ? `open "${url}"`
            : `xdg-open "${url}"`;

        exec(startCmd, (execErr) => {
            if (execErr) {
                // Non-fatal if browser doesn't auto-launch in headless environments
                console.log(`  (Note: Open ${url} manually if browser did not auto-launch)`);
            }
        });
    });
}

createServer(INITIAL_PORT);
