/**
 * Gửi báo cáo Telegram AVAKID_POPUP_BOT tự động (hình ảnh ghép 4x3 + nội dung text giống 100% Web Admin).
 * Sử dụng biến môi trường:
 *   TELEGRAM_BOT_TOKEN  (bắt buộc - lấy từ GitHub Secrets)
 *   TELEGRAM_CHAT_ID    (bắt buộc - lấy từ GitHub Secrets)
 *   REPORT_SCOPE        ('yesterday' | 'today' | 'both', mặc định 'today')
 *   MAX_PAGES_PER_CAT   (mặc định '3')
 *   TEXT_TOP_N          (mặc định '20')
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const BOT_TOKEN = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
const CHAT_ID = String(process.env.TELEGRAM_CHAT_ID || '').trim();
const REPORT_SCOPE = String(process.env.REPORT_SCOPE || 'today').trim().toLowerCase();
const MAX_PAGES_PER_CAT = Math.max(1, parseInt(process.env.MAX_PAGES_PER_CAT || '3', 10) || 3);
const TEXT_TOP_N = Math.max(1, parseInt(process.env.TEXT_TOP_N || '20', 10) || 20);

if (!BOT_TOKEN || !CHAT_ID) {
    console.error('[ERROR] Thiếu TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID trong biến môi trường.');
    process.exit(1);
}

const MIME_MAP = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

function startStaticServer(rootDir) {
    return new Promise((resolve) => {
        const server = http.createServer((req, res) => {
            const reqUrl = (req.url || '/').split('?')[0];
            const relPath = reqUrl === '/' ? 'index.html' : decodeURIComponent(reqUrl).replace(/^\/+/, '');
            const safePath = path.normalize(path.join(rootDir, relPath));
            if (!safePath.startsWith(rootDir) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
                res.writeHead(404);
                res.end('Not found');
                return;
            }
            const ext = path.extname(safePath).toLowerCase();
            res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
            fs.createReadStream(safePath).pipe(res);
        });
        server.listen(0, '127.0.0.1', () => {
            const addr = server.address();
            resolve({ server, port: addr.port });
        });
    });
}

async function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

async function tgFetchWithRetry(url, init, attempt = 0) {
    const res = await fetch(url, init);
    const raw = await res.text();
    let json = null;
    try { json = JSON.parse(raw); } catch (_) {}

    if (res.status === 429 && attempt < 3) {
        const waitSec = Number(json?.parameters?.retry_after || 5) + 1;
        console.log(`[TG] Rate limit (429), chờ ${waitSec}s rồi thử lại...`);
        await sleep(waitSec * 1000);
        return tgFetchWithRetry(url, init, attempt + 1);
    }
    if (!res.ok || !json || !json.ok) {
        throw new Error(`Telegram API lỗi (${res.status}): ${raw}`);
    }
    return json;
}

async function sendTextMessage(text) {
    await tgFetchWithRetry(`https://api.telegram.org/bot${encodeURIComponent(BOT_TOKEN)}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: CHAT_ID,
            text,
            disable_web_page_preview: true
        })
    });
}

async function sendCategoryCollageAlbum(catBundle, scope) {
    const pages = catBundle.pages || [];
    if (pages.length === 0) return 0;

    const labelPrefix = scope === 'yesterday' ? '📉 DEAL HOT HÔM QUA' : '🔥 DEAL HOT HÔM NAY';
    if (pages.length === 1) {
        const pg = pages[0];
        const buf = Buffer.from(pg.base64, 'base64');
        const fd = new FormData();
        fd.append('chat_id', CHAT_ID);
        fd.append('caption', `${labelPrefix} — ${catBundle.categoryName} (${pg.itemCount} SP | Trang 1/${pg.totalCatPages})`);
        fd.append('photo', new Blob([buf], { type: 'image/png' }), pg.fileName);
        await tgFetchWithRetry(`https://api.telegram.org/bot${encodeURIComponent(BOT_TOKEN)}/sendPhoto`, {
            method: 'POST',
            body: fd
        });
        return 1;
    }

    const fd = new FormData();
    const media = [];
    pages.forEach((pg, idx) => {
        const buf = Buffer.from(pg.base64, 'base64');
        const field = `page_${idx}`;
        fd.append(field, new Blob([buf], { type: 'image/png' }), pg.fileName);
        media.push({
            type: 'photo',
            media: `attach://${field}`,
            caption: idx === 0
                ? `${labelPrefix} — ${catBundle.categoryName} (${pages.length} trang ảnh 4×3, tổng ${catBundle.totalEligible} deal)`
                : ''
        });
    });
    fd.append('chat_id', CHAT_ID);
    fd.append('media', JSON.stringify(media));
    await tgFetchWithRetry(`https://api.telegram.org/bot${encodeURIComponent(BOT_TOKEN)}/sendMediaGroup`, {
        method: 'POST',
        body: fd
    });
    return pages.length;
}

async function run() {
    const { server, port } = await startStaticServer(ROOT_DIR);
    let browser = null;

    try {
        console.log(`[1/4] Khởi chạy Chromium & mở trang quản trị AVAKids (http://127.0.0.1:${port}/index.html)...`);
        browser = await chromium.launch({ headless: true });
        const context = await browser.newContext({ viewport: { width: 1680, height: 1080 } });
        const page = await context.newPage();

        // Proxy ảnh CDN qua Node fetch để thêm header CORS tránh taint canvas 4x3
        await page.route(/^https:\/\/cdn.*\.tgdd\.vn\//i, async (route) => {
            try {
                const resp = await route.fetch({ timeout: 10000 });
                const headers = Object.assign({}, resp.headers(), {
                    'access-control-allow-origin': '*'
                });
                await route.fulfill({ response: resp, headers });
            } catch (_) {
                await route.abort();
            }
        });

        await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForFunction(() => typeof AdminDealTracker !== 'undefined', { timeout: 20000 });

        console.log('[2/4] Đang tải dữ liệu biến động giá từ Supabase...');
        const rowCount = await page.evaluate(async () => {
            try { await document.fonts.ready; } catch (_) {}
            await AdminDealTracker.loadData(false);
            return (AdminDealTracker.rows || []).length;
        });
        console.log(`[2/4] Đã tải ${rowCount} sản phẩm từ Supabase.`);

        if (rowCount === 0) {
            throw new Error('Không tải được sản phẩm nào từ Supabase (AdminDealTracker.rows rỗng).');
        }

        const scopes = REPORT_SCOPE === 'both'
            ? ['yesterday', 'today']
            : (REPORT_SCOPE === 'yesterday' ? ['yesterday'] : ['today']);

        for (const sc of scopes) {
            console.log(`[3/4] Đang tạo Tin 1 & render ảnh ghép 4x3 cho chế độ: ${sc} (max ${MAX_PAGES_PER_CAT} trang/nhóm)...`);
            const rendered = await page.evaluate(async ({ scope, maxPages, topN }) => {
                const payload = AdminDealTracker.buildTelegramReportPayload(scope, maxPages, topN);
                const outCats = [];
                for (const cat of payload.pagesByCategory) {
                    const renderedPages = [];
                    for (const pg of cat.pages) {
                        await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pg);
                        if (!pg.pngBlob) continue;
                        const ab = await pg.pngBlob.arrayBuffer();
                        const bytes = new Uint8Array(ab);
                        let bin = '';
                        const chunk = 0x8000;
                        for (let i = 0; i < bytes.length; i += chunk) {
                            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
                        }
                        renderedPages.push({
                            fileName: pg.fileName,
                            itemCount: pg.items.length,
                            totalCatPages: pg.totalCatPages,
                            base64: btoa(bin)
                        });
                        // Giải phóng canvas RAM ngay sau khi lấy PNG
                        pg.canvas = null;
                        pg.pngBlob = null;
                        pg.dataUrl = '';
                    }
                    if (renderedPages.length > 0) {
                        outCats.push({
                            categoryName: cat.categoryName,
                            totalEligible: cat.totalEligible,
                            pages: renderedPages
                        });
                    }
                }
                return {
                    scope: payload.scope,
                    textMessages: payload.textMessages,
                    textDealsCount: payload.textDealsCount,
                    pagesByCategory: outCats
                };
            }, { scope: sc, maxPages: MAX_PAGES_PER_CAT, topN: TEXT_TOP_N });

            console.log(`[4/4] Gửi [${sc}] -> Tin 1 (${rendered.textMessages.length} tin), Tin 2 (${rendered.pagesByCategory.length} nhóm ngành)...`);

            for (const msg of rendered.textMessages) {
                await sendTextMessage(msg);
                await sleep(400);
            }

            let sentPhotos = 0;
            for (const catBundle of rendered.pagesByCategory) {
                const cnt = await sendCategoryCollageAlbum(catBundle, sc);
                sentPhotos += cnt;
                console.log(`   ✓ ${catBundle.categoryName}: đã gửi ${cnt} trang ảnh 4x3`);
                await sleep(750);
            }
            console.log(`[DONE] Hoàn tất [${sc}]: ${rendered.textMessages.length} tin text + ${sentPhotos} ảnh 4x3.`);
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
}

run().catch((err) => {
    console.error('[FATAL]', err);
    process.exit(1);
});
