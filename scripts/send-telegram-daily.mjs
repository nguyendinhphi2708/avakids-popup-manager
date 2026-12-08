/**
 * Gửi báo cáo Telegram AVAKID_POPUP_BOT tự động (Text + Ảnh ghép 4×3 giống 100% Web Admin).
 * Đọc cấu hình trực tiếp từ Supabase (`TELEGRAM_AUTO_CONFIG_V1` trong bảng `popup_templates`):
 *   - enabled: bật/tắt tự động gửi
 *   - scopes: ['today', 'yesterday', 'flash']
 *   - categories: [] (tất cả) hoặc mảng tên ngành hàng đã chọn
 *   - maxPagesPerCategory: số trang tối đa / ngành
 *   - topN / minDropPct / minDropVnd
 *   - scheduleTimes: ['07:40', '07:45', ...] (giờ Việt Nam UTC+7)
 *
 * Biến môi trường bảo mật (chỉ nằm trong GitHub Secrets):
 *   TELEGRAM_BOT_TOKEN  (bắt buộc khi gửi)
 *   TELEGRAM_CHAT_ID    (bắt buộc khi gửi)
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_FILE = path.join(ROOT_DIR, '.tg-sent-state.json');

const IS_CHECK_ONLY = process.argv.includes('--check-only');
const BOT_TOKEN = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
const CHAT_ID = String(process.env.TELEGRAM_CHAT_ID || '').trim();
const REPORT_SCOPE_OVERRIDE = String(process.env.REPORT_SCOPE || 'config').trim().toLowerCase();
const MAX_PAGES_OVERRIDE = parseInt(process.env.MAX_PAGES_PER_CAT || '', 10);
const TEXT_TOP_N_OVERRIDE = parseInt(process.env.TEXT_TOP_N || '', 10);
const MATCHED_SLOTS_ENV = String(process.env.MATCHED_SLOTS || '').trim();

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

function getVietnamClock() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).formatToParts(now).reduce((acc, p) => {
        if (p.type !== 'literal') acc[p.type] = p.value;
        return acc;
    }, {});
    const vnDate = `${parts.year}-${parts.month}-${parts.day}`;
    const hour = parseInt(parts.hour, 10) % 24;
    const minute = parseInt(parts.minute, 10);
    return {
        vnDate,
        hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
        totalMinutes: hour * 60 + minute
    };
}

function readSupabasePublicCredentials() {
    let url = String(process.env.SUPABASE_URL || '').trim();
    let key = String(process.env.SUPABASE_ANON_KEY || '').trim();
    if (url && key) return { url, key };
    try {
        const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
        const uMatch = html.match(/const\s+SUPABASE_URL\s*=\s*["']([^"']+)["']/);
        const kMatch = html.match(/const\s+SUPABASE_ANON_KEY\s*=\s*["']([^"']+)["']/);
        if (!url && uMatch) url = uMatch[1].trim();
        if (!key && kMatch) key = kMatch[1].trim();
    } catch (_) {}
    return { url, key };
}

function getDefaultCloudConfig() {
    return {
        enabled: true,
        scopes: ['yesterday', 'today'],
        categories: [],
        perCategoryPages: {},
        packMode: 'fill',
        applyTime: '',
        maxPagesPerCategory: 3,
        topN: 20,
        minDropPct: 5,
        minDropVnd: 10000,
        templates: {
            today: { headerStyle: 'shock2026', themeKey: 'pink' },
            yesterday: { headerStyle: 'shock2026', themeKey: 'pink' },
            flash: { headerStyle: 'flash_lightning', themeKey: 'red' }
        },
        scheduleTimes: ['07:40', '07:45']
    };
}

async function fetchTelegramCloudConfig() {
    const { url, key } = readSupabasePublicCredentials();
    const defaults = getDefaultCloudConfig();
    if (!url || !key) {
        console.warn('[CONFIG] Không đọc được SUPABASE_URL/ANON_KEY, dùng cấu hình mặc định.');
        return { found: false, config: defaults };
    }
    try {
        const endpoint = `${url}/rest/v1/popup_templates?select=id,config`;
        const res = await fetch(endpoint, {
            headers: {
                apikey: key,
                Authorization: `Bearer ${key}`
            }
        });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        const rows = await res.json();
        if (!Array.isArray(rows)) return { found: false, config: defaults };

        let cloudCfg = null;
        const dedicated = rows.find((r) => r.id === 'TELEGRAM_AUTO_CONFIG_V1' && r.config);
        if (dedicated) {
            cloudCfg = dedicated.config;
        } else {
            const fb = rows.find((r) => r.config && r.config._telegramAutoConfigV1);
            if (fb) cloudCfg = fb.config._telegramAutoConfigV1;
        }
        if (!cloudCfg) {
            console.log('[CONFIG] Chưa thấy bản lưu TELEGRAM_AUTO_CONFIG_V1 trên Supabase, dùng mặc định.');
            return { found: false, config: defaults };
        }
        return {
            found: true,
            config: {
                ...defaults,
                ...cloudCfg,
                scopes: Array.isArray(cloudCfg.scopes) && cloudCfg.scopes.length > 0 ? cloudCfg.scopes : defaults.scopes,
                categories: Array.isArray(cloudCfg.categories) ? cloudCfg.categories : [],
                maxPagesPerCategory: Math.max(1, Math.min(99, parseInt(cloudCfg.maxPagesPerCategory ?? 3, 10) || 3)),
                topN: Math.max(1, Math.min(100, parseInt(cloudCfg.topN ?? 20, 10) || 20)),
                minDropPct: Math.max(0, Number(cloudCfg.minDropPct ?? 5) || 0),
                minDropVnd: Math.max(0, Number(cloudCfg.minDropVnd ?? 10000) || 0),
                scheduleTimes: Array.isArray(cloudCfg.scheduleTimes) ? cloudCfg.scheduleTimes : defaults.scheduleTimes
            }
        };
    } catch (err) {
        console.warn(`[CONFIG] Lỗi tải cấu hình từ Supabase (${err.message}), dùng mặc định.`);
        return { found: false, config: defaults };
    }
}

function readSentState() {
    try {
        if (!fs.existsSync(STATE_FILE)) return {};
        return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) || {};
    } catch (_) {
        return {};
    }
}

function writeSentState(vnDate, slots) {
    if (!vnDate || !Array.isArray(slots) || slots.length === 0) return;
    const cur = readSentState();
    const existing = Array.isArray(cur[vnDate]) ? cur[vnDate] : [];
    const merged = Array.from(new Set([...existing, ...slots])).sort();
    // Chỉ giữ lại ngày hôm nay để file state gọn nhẹ
    const nextState = { [vnDate]: merged };
    fs.writeFileSync(STATE_FILE, JSON.stringify(nextState, null, 2));
    console.log(`[STATE] Đã ghi nhận đã gửi ngày ${vnDate} các khung giờ: ${merged.join(', ')}`);
}

function writeGithubOutput(kv) {
    const outFile = process.env.GITHUB_OUTPUT;
    if (!outFile) return;
    const lines = Object.entries(kv).map(([k, v]) => `${k}=${String(v ?? '')}`).join('\n') + '\n';
    fs.appendFileSync(outFile, lines);
}

async function runCheckOnly() {
    const clock = getVietnamClock();
    const { found, config } = await fetchTelegramCloudConfig();
    const state = readSentState();
    const sentToday = Array.isArray(state[clock.vnDate]) ? state[clock.vnDate] : [];
    const eventName = String(process.env.GITHUB_EVENT_NAME || 'schedule');

    console.log(`[CHECK] Giờ VN: ${clock.vnDate} ${clock.hhmm} | Event: ${eventName} | CloudConfig: ${found ? 'FOUND' : 'DEFAULT'} | Enabled: ${config.enabled}`);
    console.log(`[CHECK] Scopes: ${config.scopes.join(',')} | ScheduleTimes: ${(config.scheduleTimes || []).join(',')} | SentToday: ${sentToday.join(',') || 'none'}`);

    if (eventName !== 'schedule') {
        console.log('[CHECK] Chạy thủ công / dispatch -> Cho phép chạy ngay.');
        writeGithubOutput({ should_run: 'true', vn_date: clock.vnDate, matched_slots: '' });
        return;
    }

    if (found && !config.enabled) {
        console.log('[CHECK] Tự động gửi đang TẮT trên Quản trị -> Bỏ qua.');
        writeGithubOutput({ should_run: 'false', vn_date: clock.vnDate, matched_slots: '' });
        return;
    }

    const matched = [];
    for (const slot of (config.scheduleTimes || [])) {
        const m = String(slot || '').trim().match(/^(\d{1,2}):(\d{1,2})$/);
        if (!m) continue;
        const hh = parseInt(m[1], 10);
        const mm = parseInt(m[2], 10);
        const normSlot = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        if (sentToday.includes(normSlot)) continue;
        const slotMins = hh * 60 + mm;
        const diff = clock.totalMinutes - slotMins;
        // Cửa sổ bù trễ 0..300 phút (5 tiếng) đề phòng GitHub Actions cron giờ cao điểm chạy chậm;
        // .tg-sent-state.json đã khóa mỗi khung giờ chỉ gửi 1 lần/ngày nên không bao giờ bị trùng
        if (diff >= 0 && diff <= 300) {
            matched.push(normSlot);
        }
    }

    if (matched.length === 0) {
        console.log('[CHECK] Chưa tới khung giờ gửi mới nào -> Kết thúc nhanh.');
        writeGithubOutput({ should_run: 'false', vn_date: clock.vnDate, matched_slots: '' });
        return;
    }

    console.log(`[CHECK] Khớp khung giờ gửi: ${matched.join(', ')} -> Kích hoạt gửi Telegram!`);
    writeGithubOutput({
        should_run: 'true',
        vn_date: clock.vnDate,
        matched_slots: matched.join(',')
    });
}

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

    const labelPrefix = scope === 'yesterday'
        ? '📉 DEAL HOT HÔM QUA'
        : (scope === 'flash' ? '⚡ FLASH SALES HÔM NAY' : '🔥 DEAL HOT HÔM NAY');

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

    // Telegram sendMediaGroup tối đa 10 ảnh mỗi batch
    let sent = 0;
    for (let start = 0; start < pages.length; start += 10) {
        const chunk = pages.slice(start, start + 10);
        const fd = new FormData();
        const media = [];
        chunk.forEach((pg, idx) => {
            const buf = Buffer.from(pg.base64, 'base64');
            const field = `page_${idx}`;
            fd.append(field, new Blob([buf], { type: 'image/png' }), pg.fileName);
            media.push({
                type: 'photo',
                media: `attach://${field}`,
                caption: (start === 0 && idx === 0)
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
        sent += chunk.length;
        if (start + 10 < pages.length) await sleep(600);
    }
    return sent;
}

function resolveRunOptions(cloudCfg) {
    let scopes = [...(cloudCfg.scopes || ['today'])];
    if (REPORT_SCOPE_OVERRIDE === 'all') {
        scopes = ['yesterday', 'today', 'flash'];
    } else if (REPORT_SCOPE_OVERRIDE === 'both') {
        scopes = ['yesterday', 'today'];
    } else if (['today', 'yesterday', 'flash'].includes(REPORT_SCOPE_OVERRIDE)) {
        scopes = [REPORT_SCOPE_OVERRIDE];
    }
    const maxPages = !isNaN(MAX_PAGES_OVERRIDE) && MAX_PAGES_OVERRIDE > 0
        ? MAX_PAGES_OVERRIDE
        : (cloudCfg.maxPagesPerCategory || 3);
    const topN = !isNaN(TEXT_TOP_N_OVERRIDE) && TEXT_TOP_N_OVERRIDE > 0
        ? TEXT_TOP_N_OVERRIDE
        : (cloudCfg.topN || 20);
    return {
        scopes,
        maxPages,
        topN,
        categories: Array.isArray(cloudCfg.categories) ? cloudCfg.categories : [],
        perCategoryPages: (cloudCfg.perCategoryPages && typeof cloudCfg.perCategoryPages === 'object') ? cloudCfg.perCategoryPages : {},
        packMode: cloudCfg.packMode === 'split' ? 'split' : 'fill',
        applyTime: String(cloudCfg.applyTime || '').trim(),
        templates: cloudCfg.templates || {},
        minDropPct: Number(cloudCfg.minDropPct ?? 0) || 0,
        minDropVnd: Number(cloudCfg.minDropVnd ?? 0) || 0
    };
}

async function runSend() {
    if (!BOT_TOKEN || !CHAT_ID) {
        console.error('[ERROR] Thiếu TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID trong GitHub Secrets.');
        process.exit(1);
    }

    const { chromium } = await import('playwright');
    const { config: cloudCfg } = await fetchTelegramCloudConfig();
    const runOpts = resolveRunOptions(cloudCfg);
    const clock = getVietnamClock();

    console.log(`[CONFIG] Scopes: ${runOpts.scopes.join(', ')} | PackMode: ${runOpts.packMode} | MaxPages: ${runOpts.maxPages} | TopN: ${runOpts.topN} | ApplyTime: "${runOpts.applyTime || 'Ngày tạo ảnh'}" | Categories: ${runOpts.categories.length || 'Tất cả'}`);

    const { server, port } = await startStaticServer(ROOT_DIR);
    let browser = null;

    try {
        console.log(`[1/4] Khởi chạy Chromium & mở trang quản trị AVAKids (http://127.0.0.1:${port}/index.html)...`);
        browser = await chromium.launch({ headless: true });
        const context = await browser.newContext({ viewport: { width: 1680, height: 1080 } });
        const page = await context.newPage();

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
            await AdminDealTracker.loadAnalytics(false);
            return (AdminDealTracker.rows || []).length;
        });
        console.log(`[2/4] Đã tải ${rowCount} sản phẩm từ Supabase.`);

        if (rowCount === 0) {
            throw new Error('Không tải được sản phẩm nào từ Supabase (AdminDealTracker.rows rỗng).');
        }

        for (const sc of runOpts.scopes) {
            const tplCfg = runOpts.templates?.[sc] || {};
            console.log(`[3/4] Đang tạo Tin 1 & render ảnh ghép 4x3 cho chế độ: ${sc} (pack=${runOpts.packMode}, tpl=${tplCfg.headerStyle || 'default'}, max=${runOpts.maxPages})...`);
            const rendered = await page.evaluate(async ({ scope, maxPages, topN, categories, perCategoryPages, packMode, applyTime, headerStyle, themeKey, minDropPct, minDropVnd }) => {
                const payload = AdminDealTracker.buildTelegramReportPayload(scope, maxPages, topN, {
                    categories,
                    perCategoryPages,
                    packMode,
                    applyTime,
                    headerStyle,
                    themeKey,
                    minDropPct,
                    minDropVnd
                });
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
            }, {
                scope: sc,
                maxPages: runOpts.maxPages,
                topN: runOpts.topN,
                categories: runOpts.categories,
                perCategoryPages: runOpts.perCategoryPages,
                packMode: runOpts.packMode,
                applyTime: runOpts.applyTime,
                headerStyle: tplCfg.headerStyle || '',
                themeKey: tplCfg.themeKey || '',
                minDropPct: runOpts.minDropPct,
                minDropVnd: runOpts.minDropVnd
            });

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

        if (MATCHED_SLOTS_ENV) {
            const slots = MATCHED_SLOTS_ENV.split(',').map((s) => s.trim()).filter(Boolean);
            writeSentState(clock.vnDate, slots);
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
}

const entry = IS_CHECK_ONLY ? runCheckOnly() : runSend();
entry.catch((err) => {
    console.error('[FATAL]', err);
    process.exit(1);
});
