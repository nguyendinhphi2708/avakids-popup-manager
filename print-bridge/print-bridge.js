#!/usr/bin/env node
/**
 * AVAKids EPSON TM-T81III Print Bridge (Zero dependencies)
 * Nhận lệnh in từ điện thoại Android / iOS / Laptop qua Supabase print_jobs
 * và in trực tiếp tới máy in nhiệt LAN TCP/IP (cổng 9100) + tự cắt giấy.
 */

const fs = require('fs');
const path = require('path');
const net = require('net');
const zlib = require('zlib');
const { execSync } = require('child_process');

const DEFAULT_SUPABASE_URL = 'https://anknaltyafulhkoaupyc.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_2LbdQ1yiwnrK-FUi5ipI9Q_pzNe7hIz';

function detectWindowsA4Printer(preferredName = 'INA4') {
    if (process.platform !== 'win32') return '';
    let list = [];
    try {
        const ps = 'Get-CimInstance Win32_Printer | Select-Object Name, DriverName, PortName, Default | ConvertTo-Json -Compress';
        const out = execSync(`powershell -NoProfile -Command "${ps.replace(/"/g, '\\"')}"`, { encoding: 'utf8', timeout: 12000 }).trim();
        if (out) {
            const parsed = JSON.parse(out);
            list = (Array.isArray(parsed) ? parsed : [parsed]).filter((p) => p && p.Name);
        }
    } catch (err) {
        console.warn('[PrintBridge] Win32_Printer fallback:', err.message);
    }

    if (list.length === 0) {
        try {
            const ps2 = 'Add-Type -AssemblyName System.Drawing; [System.Drawing.Printing.PrinterSettings]::InstalledPrinters | ForEach-Object { [PSCustomObject]@{ Name=$_; DriverName=""; Default=$false } } | ConvertTo-Json -Compress';
            const out2 = execSync(`powershell -NoProfile -Command "${ps2.replace(/"/g, '\\"')}"`, { encoding: 'utf8', timeout: 8000 }).trim();
            if (out2) {
                const parsed2 = JSON.parse(out2);
                list = (Array.isArray(parsed2) ? parsed2 : [parsed2]).filter((p) => p && p.Name);
            }
        } catch (_) {}
    }

    if (list.length === 0) return '';

    const pref = String(preferredName || 'INA4').trim().toLowerCase();
    const exact = list.find((p) => String(p.Name).trim().toLowerCase() === pref);
    if (exact) return exact.Name;

    const ina4 = list.find((p) => /\bina4\b|ina4/i.test(String(p.Name)));
    if (ina4) return ina4.Name;

    const ip37 = list.find((p) => /10\.100\.100\.37/.test(String(p.PortName || '')));
    if (ip37) return ip37.Name;

    const brother = list.find((p) => /brother|hl-l23|mfc-|dcp-|canon|hp\s|posm/i.test(`${p.Name || ''} ${p.DriverName || ''}`));
    if (brother) return brother.Name;

    const isVirtual = (n) => /fax|xps|pdf|onenote|send to|snagit|anydesk/i.test(String(n || ''));
    const defReal = list.find((p) => p.Default && !isVirtual(p.Name));
    if (defReal) return defReal.Name;

    const firstReal = list.find((p) => !isVirtual(p.Name) && !/nhiet|tm-t|80mm/i.test(String(p.Name)));
    if (firstReal) return firstReal.Name;

    return list[0].Name || '';
}

function printPngToWindowsA4Printer(base64Str, printerName) {
    if (process.platform !== 'win32') {
        throw new Error('Chi ho tro in A4 Windows tren may tinh Windows');
    }
    const os = require('os');
    const cleanB64 = String(base64Str || '').replace(/^data:image\/\w+;base64,/i, '').trim();
    const imgBuf = Buffer.from(cleanB64, 'base64');
    const tmpFile = path.join(os.tmpdir(), `avakids_a4_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.png`);
    fs.writeFileSync(tmpFile, imgBuf);

    try {
        const safePrinter = String(printerName || '').replace(/'/g, "''");
        const safePath = tmpFile.replace(/'/g, "''");
        const psScript = [
            "Add-Type -AssemblyName System.Drawing;",
            `$img = [System.Drawing.Image]::FromFile('${safePath}');`,
            "$pd = New-Object System.Drawing.Printing.PrintDocument;",
            safePrinter ? `$pd.PrinterSettings.PrinterName = '${safePrinter}';` : '',
            "$pd.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(18,18,18,18);",
            "$a4 = $pd.PrinterSettings.PaperSizes | Where-Object { $_.Kind -eq 'A4' } | Select-Object -First 1;",
            "if ($a4) { $pd.DefaultPageSettings.PaperSize = $a4; }",
            "$pd.PrintController = New-Object System.Drawing.Printing.StandardPrintController;",
            "$pd.add_PrintPage({ param($s, $e) $e.Graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic; $e.Graphics.DrawImage($img, $e.MarginBounds); $e.HasMorePages = $false; });",
            "try { $pd.Print(); } finally { $img.Dispose(); $pd.Dispose(); }"
        ].filter(Boolean).join(' ');

        execSync(`powershell -NoProfile -STA -Command "${psScript.replace(/"/g, '\\"')}"`, { encoding: 'utf8', timeout: 30000 });
    } finally {
        try { fs.unlinkSync(tmpFile); } catch (_) {}
    }
}

function detectWindowsPrinterIps() {
    if (process.platform !== 'win32') return [];
    try {
        const ps = 'Get-Printer | ForEach-Object { $p = $_; $pt = Get-PrinterPort -Name $p.PortName -ErrorAction SilentlyContinue; if ($pt -and $pt.PrinterHostAddress -match "^\\d+\\.\\d+\\.\\d+\\.\\d+$") { $pn = if ($pt.PortNumber) { [int]$pt.PortNumber } else { 9100 }; [PSCustomObject]@{ name=$p.Name; ip=$pt.PrinterHostAddress; port=$pn } } } | ConvertTo-Json -Compress';
        const out = execSync(`powershell -NoProfile -Command "${ps.replace(/"/g, '\\"')}"`, { encoding: 'utf8', timeout: 4000 }).trim();
        if (!out) return [];
        const parsed = JSON.parse(out);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        const seen = new Set();
        const unique = [];
        for (const item of arr) {
            if (item && item.ip && !seen.has(item.ip)) {
                seen.add(item.ip);
                unique.push({ name: String(item.name || 'May In Nhiet'), ip: String(item.ip).trim(), port: Number(item.port) || 9100 });
            }
        }
        return unique;
    } catch (_) {
        return [];
    }
}

function loadConfig() {
    const cfgPath = path.join(__dirname, 'config.json');
    const localCfgPath = path.join(__dirname, 'config.local.json');
    const examplePath = path.join(__dirname, 'config.example.json');
    let raw = {};
    const readJsonSafe = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
    if (fs.existsSync(cfgPath)) {
        raw = readJsonSafe(cfgPath);
    } else if (fs.existsSync(examplePath)) {
        raw = readJsonSafe(examplePath);
        try {
            fs.writeFileSync(cfgPath, JSON.stringify(raw, null, 2), 'utf8');
            console.log('[PrintBridge] Da tao config.json tu config.example.json');
        } catch (_) {}
    }
    if (fs.existsSync(localCfgPath)) {
        try {
            raw = Object.assign({}, raw, readJsonSafe(localCfgPath));
        } catch (err) {
            console.warn('[PrintBridge] Loi doc config.local.json:', err.message);
        }
    }

    let detected = [];
    if (!raw.printer1Ip) {
        detected = detectWindowsPrinterIps();
    }

    return {
        supabaseUrl: (process.env.SUPABASE_URL || raw.supabaseUrl || DEFAULT_SUPABASE_URL).replace(/\/+$/, ''),
        supabaseKey: process.env.SUPABASE_KEY || raw.supabaseKey || DEFAULT_SUPABASE_KEY,
        shopId: String(process.env.SHOP_ID || raw.shopId || 'AVK_HCM_PTB').trim(),
        printer1Name: raw.printer1Name || detected[0]?.name || 'May In Nhiet 1',
        printer1Ip: String(raw.printer1Ip || detected[0]?.ip || '').trim(),
        printer1Port: Number(raw.printer1Port || detected[0]?.port) || 9100,
        printer2Name: raw.printer2Name || detected[1]?.name || 'May In Nhiet 2',
        printer2Ip: String(raw.printer2Ip || detected[1]?.ip || '').trim(),
        printer2Port: Number(raw.printer2Port || detected[1]?.port) || 9100,
        printerA4Name: String(raw.printerA4Name || '').trim(),
        pollIntervalMs: Math.max(700, Number(raw.pollIntervalMs) || 1200),
        threshold: Math.min(240, Math.max(80, Number(raw.threshold) || 175)),
        feedLinesAfterCut: Math.min(8, Math.max(2, Number(raw.feedLinesAfterCut) || 4)),
        timeoutMs: Math.max(3000, Number(raw.timeoutMs) || 7000),
        maxJobAgeMinutes: Math.max(1, Number(raw.maxJobAgeMinutes) || 15)
    };
}

function trimLogIfNeeded() {
    try {
        const logPath = path.join(__dirname, 'bridge.log');
        if (fs.existsSync(logPath) && fs.statSync(logPath).size > 1024 * 1024) {
            const prevPath = path.join(__dirname, 'bridge.log.old');
            try { fs.unlinkSync(prevPath); } catch (_) {}
            fs.renameSync(logPath, prevPath);
        }
    } catch (_) {}
}

/** Giải mã PNG (8-bit RGBA hoặc RGB từ HTML5 Canvas) hoàn toàn bằng zlib built-in */
function decodePng(pngBuffer) {
    if (!Buffer.isBuffer(pngBuffer) || pngBuffer.length < 33) {
        throw new Error('Du lieu PNG khong hop le');
    }
    const sig = pngBuffer.subarray(0, 8);
    const expected = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (!sig.equals(expected)) {
        throw new Error('Header khong phai file PNG');
    }

    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 8;
    let colorType = 6;
    const idatChunks = [];

    while (offset + 8 <= pngBuffer.length) {
        const len = pngBuffer.readUInt32BE(offset);
        const type = pngBuffer.toString('ascii', offset + 4, offset + 8);
        const dataStart = offset + 8;
        const dataEnd = dataStart + len;
        if (dataEnd > pngBuffer.length) break;

        if (type === 'IHDR') {
            width = pngBuffer.readUInt32BE(dataStart);
            height = pngBuffer.readUInt32BE(dataStart + 4);
            bitDepth = pngBuffer.readUInt8(dataStart + 8);
            colorType = pngBuffer.readUInt8(dataStart + 9);
            const interlace = pngBuffer.readUInt8(dataStart + 12);
            if (bitDepth !== 8) throw new Error(`Chi ho tro PNG 8-bit (hien tai ${bitDepth}-bit)`);
            if (interlace !== 0) throw new Error('Khong ho tro PNG interlaced');
            if (![0, 2, 4, 6].includes(colorType)) {
                throw new Error(`ColorType ${colorType} khong duoc ho tro`);
            }
        } else if (type === 'IDAT') {
            idatChunks.push(pngBuffer.subarray(dataStart, dataEnd));
        } else if (type === 'IEND') {
            break;
        }
        offset = dataEnd + 4; // skip CRC
    }

    if (width <= 0 || height <= 0 || idatChunks.length === 0) {
        throw new Error('PNG thieu IHDR hoac IDAT');
    }

    const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1;
    const stride = width * channels;
    const raw = zlib.inflateSync(Buffer.concat(idatChunks));
    const pixels = Buffer.alloc(width * height * 4);

    const paeth = (a, b, c) => {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        if (pa <= pb && pa <= pc) return a;
        if (pb <= pc) return b;
        return c;
    };

    const prevLine = Buffer.alloc(stride);
    const curLine = Buffer.alloc(stride);

    let inPos = 0;
    for (let y = 0; y < height; y++) {
        const filterType = raw[inPos++];
        for (let x = 0; x < stride; x++) {
            const val = raw[inPos++];
            const a = x >= channels ? curLine[x - channels] : 0;
            const b = prevLine[x];
            const c = x >= channels ? prevLine[x - channels] : 0;
            let decoded = val;
            if (filterType === 1) decoded = (val + a) & 0xff;
            else if (filterType === 2) decoded = (val + b) & 0xff;
            else if (filterType === 3) decoded = (val + ((a + b) >> 1)) & 0xff;
            else if (filterType === 4) decoded = (val + paeth(a, b, c)) & 0xff;
            curLine[x] = decoded;
        }
        curLine.copy(prevLine);

        for (let px = 0; px < width; px++) {
            const src = px * channels;
            const dst = (y * width + px) * 4;
            if (channels === 4) {
                pixels[dst] = curLine[src];
                pixels[dst + 1] = curLine[src + 1];
                pixels[dst + 2] = curLine[src + 2];
                pixels[dst + 3] = curLine[src + 3];
            } else if (channels === 3) {
                pixels[dst] = curLine[src];
                pixels[dst + 1] = curLine[src + 1];
                pixels[dst + 2] = curLine[src + 2];
                pixels[dst + 3] = 255;
            } else if (channels === 2) {
                pixels[dst] = pixels[dst + 1] = pixels[dst + 2] = curLine[src];
                pixels[dst + 3] = curLine[src + 1];
            } else {
                pixels[dst] = pixels[dst + 1] = pixels[dst + 2] = curLine[src];
                pixels[dst + 3] = 255;
            }
        }
    }

    return { width, height, pixels };
}

/** Chuyển PNG Base64 thành lệnh ESC/POS (GS v 0 raster bitmap + tự cắt giấy) */
function pngBase64ToEscPos(imageBase64, options = {}) {
    const cleanB64 = String(imageBase64 || '').replace(/^data:image\/\w+;base64,/i, '').trim();
    const pngBuf = Buffer.from(cleanB64, 'base64');
    const { width, height, pixels } = decodePng(pngBuf);

    const paperWidthMm = Number(options.paperWidthMm) || 80;
    const maxPrintWidth = paperWidthMm >= 70 ? 576 : 384;
    const outWidth = Math.min(width, maxPrintWidth);
    const widthBytes = Math.ceil(outWidth / 8);
    const threshold = Number(options.threshold) || 175;
    const feedLines = Number(options.feedLinesAfterCut) || 4;

    const parts = [];
    // ESC @ (Reset may in)
    parts.push(Buffer.from([0x1b, 0x40]));

    // Chia anh thanh tung dai cao toi da 240 dong de may in nhiet EPSON khong tran buffer
    const stripMaxH = 240;
    const xL = widthBytes & 0xff;
    const xH = (widthBytes >> 8) & 0xff;

    for (let yStart = 0; yStart < height; yStart += stripMaxH) {
        const yEnd = Math.min(height, yStart + stripMaxH);
        const stripH = yEnd - yStart;
        const yL = stripH & 0xff;
        const yH = (stripH >> 8) & 0xff;

        // GS v 0 m xL xH yL yH
        const header = Buffer.from([0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH]);
        const bitmap = Buffer.alloc(widthBytes * stripH);

        for (let sy = 0; sy < stripH; sy++) {
            const srcY = yStart + sy;
            const rowOff = sy * widthBytes;
            for (let x = 0; x < outWidth; x++) {
                const idx = (srcY * width + x) * 4;
                const a = pixels[idx + 3] / 255;
                // Tron voi nen trang (#FFFFFF) neu co alpha
                const r = pixels[idx] * a + 255 * (1 - a);
                const g = pixels[idx + 1] * a + 255 * (1 - a);
                const b = pixels[idx + 2] * a + 255 * (1 - a);
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                if (lum < threshold) {
                    bitmap[rowOff + (x >> 3)] |= (0x80 >> (x & 7));
                }
            }
        }
        parts.push(header, bitmap);
    }

    // Feed giay vua du + lenh GS V 66 20 tu dong cat giay EPSON TM-T81III
    const feedBuf = Buffer.alloc(feedLines, 0x0a);
    const cutBuf = Buffer.from([0x1d, 0x56, 0x42, 0x14]);
    parts.push(feedBuf, cutBuf);

    return Buffer.concat(parts);
}

function sendTcp9100(ip, port, escPosBuffer, timeoutMs = 7000) {
    return new Promise((resolve, reject) => {
        const socket = new net.Socket();
        let finished = false;
        const done = (err) => {
            if (finished) return;
            finished = true;
            try { socket.destroy(); } catch (_) {}
            if (err) reject(err);
            else resolve();
        };

        socket.setTimeout(timeoutMs);
        socket.once('timeout', () => done(new Error(`Qua thoi gian ket noi may in ${ip}:${port}`)));
        socket.once('error', (err) => done(new Error(`Loi ket noi may in ${ip}:${port} - ${err.message}`)));

        socket.connect(port, ip, () => {
            socket.write(escPosBuffer, (writeErr) => {
                if (writeErr) return done(writeErr);
                // Doi nhe 180ms de may in nhan tron goi truoc khi dong TCP
                setTimeout(() => {
                    socket.end();
                    done(null);
                }, 180);
            });
        });
    });
}

async function sbFetch(cfg, relPath, options = {}) {
    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/${relPath}`, {
        method: options.method || 'GET',
        headers: {
            apikey: cfg.supabaseKey,
            Authorization: `Bearer ${cfg.supabaseKey}`,
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        body: options.body ? JSON.stringify(options.body) : undefined
    });
    const txt = await res.text();
    let json = null;
    try { json = txt ? JSON.parse(txt) : null; } catch (_) {}
    if (!res.ok) {
        throw new Error((json && json.message) || txt || `HTTP ${res.status}`);
    }
    return json;
}

/** Giải mã IP máy in (hỗ trợ AUTO_SLOT_1 / AUTO_SLOT_2 tự lấy IP máy in LAN của shop mà không cần khai báo trước) */
function resolvePrinterForJob(cfg, job) {
    const rawIp = String(job.printer_ip || '').trim();
    const slot = Number(job.printer_slot) || (/2$/.test(rawIp) ? 2 : 1);
    const isAuto = !rawIp || /^AUTO/i.test(rawIp);

    if (!isAuto) {
        return {
            ip: rawIp,
            port: Number(job.printer_port) || 9100,
            name: job.printer_name || `May In ${slot}`
        };
    }

    const chosenIp = slot === 2 ? (cfg.printer2Ip || cfg.printer1Ip) : (cfg.printer1Ip || cfg.printer2Ip);
    const chosenPort = slot === 2 ? (cfg.printer2Port || cfg.printer1Port || 9100) : (cfg.printer1Port || cfg.printer2Port || 9100);
    const chosenName = slot === 2 ? (cfg.printer2Name || 'May In Nhiet 2') : (cfg.printer1Name || 'May In Nhiet 1');
    if (!chosenIp) {
        throw new Error('Khong tim thay IP may in LAN trong Windows/config.json. Hay kiem tra cong Standard TCP/IP Port cua may in EPSON.');
    }
    return { ip: chosenIp, port: Number(chosenPort) || 9100, name: chosenName };
}

/** Khóa đơn theo cơ chế nguyên tử (Atomic Claim) để 2 máy thu ngân chạy cùng lúc không bao giờ in trùng 2 bản */
async function claimPendingJob(cfg, id, targetStatus = 'printing', extraPatch = {}) {
    const claimed = await sbFetch(cfg, `print_jobs?id=eq.${encodeURIComponent(id)}&status=eq.pending`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: { status: targetStatus, ...extraPatch, updated_at: new Date().toISOString() }
    });
    return Array.isArray(claimed) && claimed.length > 0 ? claimed[0] : null;
}

async function updateJobStatus(cfg, id, patch) {
    await sbFetch(cfg, `print_jobs?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: { ...patch, updated_at: new Date().toISOString() }
    });
}

const recentIdempotencyKeys = new Map();
function isDuplicateIdempotencyKey(key, now = Date.now(), ttlMs = 5 * 60 * 1000) {
    if (!key) return false;
    for (const [k, ts] of recentIdempotencyKeys.entries()) {
        if (now - ts > ttlMs) recentIdempotencyKeys.delete(k);
    }
    const prev = recentIdempotencyKeys.get(key);
    return Boolean(prev && (now - prev) <= ttlMs);
}

function recordIdempotencyKey(key, now = Date.now()) {
    if (key) recentIdempotencyKeys.set(key, now);
}

async function cleanupOldPrintJobs(cfg, daysToKeep = 7) {
    try {
        const cutoff = new Date(Date.now() - Math.max(1, daysToKeep) * 86400 * 1000).toISOString();
        await sbFetch(cfg, `print_jobs?shop_id=eq.${encodeURIComponent(cfg.shopId)}&status=in.(done,error)&created_at=lt.${encodeURIComponent(cutoff)}`, {
            method: 'DELETE',
            headers: { Prefer: 'return=minimal' }
        });
        return true;
    } catch (_) {
        return false;
    }
}

async function processPendingJobs(cfg) {
    const query = `print_jobs?shop_id=eq.${encodeURIComponent(cfg.shopId)}&status=eq.pending&order=created_at.asc&limit=5`;
    const jobs = await sbFetch(cfg, query);
    if (!Array.isArray(jobs) || jobs.length === 0) return 0;

    const maxAgeMs = (cfg.maxJobAgeMinutes || 15) * 60 * 1000;
    for (const job of jobs) {
        const tagBase = `[${new Date().toLocaleTimeString('vi-VN')}] Job ${String(job.id).slice(0, 8)}`;
        try {
            const idemKey = job.order_summary && job.order_summary.idempotency_key ? String(job.order_summary.idempotency_key) : '';
            if (isDuplicateIdempotencyKey(idemKey)) {
                const dupClaimed = await claimPendingJob(cfg, job.id, 'done', {
                    error_message: 'Bo qua in trung (idempotency)'
                });
                if (dupClaimed) console.log(`${tagBase}: Bo qua job trung idempotency (${idemKey}).`);
                continue;
            }

            const ageMs = job.created_at ? (Date.now() - new Date(job.created_at).getTime()) : 0;
            if (ageMs > maxAgeMs) {
                const expired = await claimPendingJob(cfg, job.id, 'error', {
                    error_message: `Qua han cho in (${Math.round(ageMs / 60000)} phut)`
                });
                if (expired) console.log(`${tagBase}: Bo qua don qua han (${Math.round(ageMs / 60000)} phut).`);
                continue;
            }

            const isA4Job = Number(job.paper_width_mm) >= 200 || Number(job.printer_slot) === 99 || /^INA4$/i.test(String(job.printer_name || ''));
            if (isA4Job) {
                const a4Name = cfg.printerA4Name || detectWindowsA4Printer(job.printer_name || 'INA4') || (/posm|ina4|brother/i.test(cfg.printer1Name) ? cfg.printer1Name : '');
                if (!a4Name) {
                    throw new Error(`Khong tim thay may in A4 (INA4 / POSM / Brother) tren may tinh Windows. [p1=${cfg.printer1Name}, a4=${cfg.printerA4Name}]`);
                }
                const claimedA4 = await claimPendingJob(cfg, job.id, 'printing', {
                    printer_ip: 'WINDOWS_A4',
                    printer_port: 0,
                    printer_name: a4Name
                });
                if (!claimedA4) {
                    console.log(`${tagBase}: May thu ngan khac da nhan in don A4 nay -> bo qua.`);
                    continue;
                }
                console.log(`${tagBase} -> [A4] ${a4Name}: Dang in ra may Brother INA4...`);
                printPngToWindowsA4Printer(claimedA4.image_base64 || job.image_base64, a4Name);
                recordIdempotencyKey(idemKey);
                await updateJobStatus(cfg, job.id, {
                    status: 'done',
                    printer_ip: 'WINDOWS_A4',
                    printer_port: 0,
                    printer_name: a4Name,
                    printed_at: new Date().toISOString(),
                    error_message: null
                });
                console.log(`${tagBase} -> [A4] ${a4Name}: IN THANH CONG!`);
                continue;
            }

            const target = resolvePrinterForJob(cfg, job);
            const claimed = await claimPendingJob(cfg, job.id, 'printing', {
                printer_ip: target.ip,
                printer_port: target.port,
                printer_name: target.name
            });
            if (!claimed) {
                console.log(`${tagBase}: May thu ngan khac da nhan in don nay -> bo qua.`);
                continue;
            }

            const tag = `${tagBase} -> ${target.name} (${target.ip}:${target.port})`;
            console.log(`${tag}: Dang xu ly & in...`);
            const escBuf = pngBase64ToEscPos(claimed.image_base64 || job.image_base64, {
                paperWidthMm: claimed.paper_width_mm || job.paper_width_mm || 80,
                threshold: cfg.threshold,
                feedLinesAfterCut: cfg.feedLinesAfterCut
            });
            await sendTcp9100(target.ip, target.port, escBuf, cfg.timeoutMs);
            recordIdempotencyKey(idemKey);

            await updateJobStatus(cfg, job.id, {
                status: 'done',
                printer_ip: target.ip,
                printer_port: target.port,
                printer_name: target.name,
                printed_at: new Date().toISOString(),
                error_message: null
            });
            console.log(`${tag}: THANH CONG (da cat giay)!`);
        } catch (err) {
            console.error(`${tagBase}: LOI ->`, err.message);
            try {
                await updateJobStatus(cfg, job.id, {
                    status: 'error',
                    error_message: String(err.message || err).slice(0, 300)
                });
            } catch (_) {}
        }
    }
    return jobs.length;
}

function computeNextPollDelay({ baseIntervalMs = 1200, hadJobs = false, idleStreak = 0, maxIntervalMs = 5000 } = {}) {
    const base = Math.max(700, Number(baseIntervalMs) || 1200);
    const maxDelay = Math.max(base, Number(maxIntervalMs) || 5000);
    if (hadJobs) {
        return Math.max(400, Math.min(base, 600));
    }
    if (idleStreak <= 3) {
        return base;
    }
    return Math.min(maxDelay, Math.round(base * Math.pow(1.4, idleStreak - 3)));
}

let heartbeatDisabled = false;
async function sendHeartbeat(cfg, extra = {}) {
    if (heartbeatDisabled) return false;
    try {
        await sbFetch(cfg, 'print_bridge_heartbeats?on_conflict=shop_id', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: {
                shop_id: cfg.shopId,
                printer1_ip: cfg.printer1Ip || '',
                printer2_ip: cfg.printer2Ip || '',
                printer_a4_name: extra.a4Detected || cfg.printerA4Name || '',
                last_seen_at: new Date().toISOString(),
                pid: process.pid
            }
        });
        return true;
    } catch (err) {
        const msg = String(err && err.message || '');
        if (/404|42P01|print_bridge_heartbeats/i.test(msg)) {
            heartbeatDisabled = true;
        }
        return false;
    }
}

function startBridge() {
    trimLogIfNeeded();
    try { fs.writeFileSync(path.join(__dirname, 'bridge.pid'), String(process.pid), 'utf8'); } catch (_) {}
    const cfg = loadConfig();
    console.log('==========================================================');
    console.log(' AVAKIDS PRINT BRIDGE - EPSON TM-T81III (TCP/IP 9100)');
    console.log('==========================================================');
    console.log(` Shop ID   : ${cfg.shopId}`);
    const a4Detected = detectWindowsA4Printer('INA4');
    console.log(` May in 1  : ${cfg.printer1Name} (${cfg.printer1Ip || 'Chua thay IP'})`);
    console.log(` May in 2  : ${cfg.printer2Name} (${cfg.printer2Ip || 'Chua thay IP'})`);
    console.log(` May in A4 : ${a4Detected || 'Chua thay INA4 / Brother'}`);
    console.log(` Supabase  : ${cfg.supabaseUrl}`);
    console.log(` Chu ky quet: ${cfg.pollIntervalMs} ms (Adaptive Backoff toi da 5000 ms)`);
    console.log(' Trang thai: DANG CHO LENH IN TU DIEN THOAI / LAPTOP...');
    console.log('==========================================================\n');

    let busy = false;
    let idleStreak = 0;
    let lastHeartbeatAt = 0;
    let lastCleanupAt = 0;

    const tick = async () => {
        if (busy) return;
        busy = true;
        let hadJobs = false;
        try {
            const count = await processPendingJobs(cfg);
            hadJobs = count > 0;
            idleStreak = hadJobs ? 0 : (idleStreak + 1);

            const now = Date.now();
            if (now - lastHeartbeatAt >= 30000) {
                lastHeartbeatAt = now;
                sendHeartbeat(cfg, { a4Detected }).catch(() => {});
            }
            if (now - lastCleanupAt >= 6 * 3600 * 1000) {
                lastCleanupAt = now;
                cleanupOldPrintJobs(cfg, 7).catch(() => {});
            }
        } catch (err) {
            idleStreak = 0;
            console.warn(`[${new Date().toLocaleTimeString('vi-VN')}] Canh bao quet Supabase:`, err.message);
        } finally {
            busy = false;
            const nextMs = computeNextPollDelay({
                baseIntervalMs: cfg.pollIntervalMs,
                hadJobs,
                idleStreak
            });
            setTimeout(tick, nextMs);
        }
    };

    tick();
}

if (require.main === module) {
    startBridge();
}

module.exports = {
    decodePng,
    pngBase64ToEscPos,
    sendTcp9100,
    detectWindowsPrinterIps,
    resolvePrinterForJob,
    claimPendingJob,
    processPendingJobs,
    computeNextPollDelay,
    sendHeartbeat,
    isDuplicateIdempotencyKey,
    recordIdempotencyKey,
    cleanupOldPrintJobs
};
