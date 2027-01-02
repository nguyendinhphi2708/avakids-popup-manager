const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { computeNextPollDelay, isDuplicateIdempotencyKey, recordIdempotencyKey } = require('../print-bridge/print-bridge.js');
const { OfflinePrintQueue, PrintDeduplicator } = require('../js/bridges.js');
const { Utils } = require('../js/core.js');
const { checkCardTextOverflow } = require('../js/public-catalog.js');

function createMemoryStorage() {
    const store = new Map();
    return {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(k, String(v)); },
        removeItem(k) { store.delete(k); }
    };
}

test('computeNextPollDelay enters burst mode when jobs were processed', () => {
    const delay = computeNextPollDelay({ baseIntervalMs: 1200, hadJobs: true, idleStreak: 0 });
    assert.ok(delay >= 400 && delay <= 600, `Expected burst delay 400..600ms, got ${delay}`);
});

test('computeNextPollDelay backs off gradually when idle and caps at maxIntervalMs', () => {
    assert.equal(computeNextPollDelay({ baseIntervalMs: 1200, hadJobs: false, idleStreak: 1 }), 1200);
    assert.equal(computeNextPollDelay({ baseIntervalMs: 1200, hadJobs: false, idleStreak: 3 }), 1200);
    const d5 = computeNextPollDelay({ baseIntervalMs: 1200, hadJobs: false, idleStreak: 5 });
    assert.ok(d5 > 1200 && d5 <= 5000);
    const d20 = computeNextPollDelay({ baseIntervalMs: 1200, hadJobs: false, idleStreak: 20, maxIntervalMs: 5000 });
    assert.equal(d20, 5000);
});

test('OfflinePrintQueue enqueues and flushes all items when online', async () => {
    const storage = createMemoryStorage();
    OfflinePrintQueue.enqueueMany([{ id: 'job1' }, { id: 'job2' }], storage);
    assert.equal(OfflinePrintQueue.getQueue(storage).length, 2);

    const sentIds = [];
    const res = await OfflinePrintQueue.flush(async (row) => {
        sentIds.push(row.id);
    }, storage);

    assert.deepEqual(res, { sent: 2, remaining: 0 });
    assert.deepEqual(sentIds, ['job1', 'job2']);
    assert.equal(OfflinePrintQueue.getQueue(storage).length, 0);
});

test('OfflinePrintQueue preserves remaining jobs if network fails mid-flush', async () => {
    const storage = createMemoryStorage();
    OfflinePrintQueue.enqueueMany([{ id: 'j1' }, { id: 'j2' }, { id: 'j3' }], storage);

    let calls = 0;
    const res = await OfflinePrintQueue.flush(async () => {
        calls++;
        if (calls === 2) throw new Error('NetworkError');
    }, storage);

    assert.deepEqual(res, { sent: 1, remaining: 2 });
    const left = OfflinePrintQueue.getQueue(storage).map((x) => x.id);
    assert.deepEqual(left, ['j2', 'j3']);
});

test('Utils.debouncedCall collapses rapid consecutive calls into one', async () => {
    let count = 0;
    let lastVal = '';
    for (const v of ['a', 'ab', 'abc']) {
        Utils.debouncedCall('test-key', () => {
            count++;
            lastVal = v;
        }, 40);
    }
    await new Promise((r) => setTimeout(r, 90));
    assert.equal(count, 1);
    assert.equal(lastVal, 'abc');
});

test('manifest.json and sw.js are valid and reference existing shell assets', () => {
    const root = path.resolve(__dirname, '..');
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
    assert.equal(manifest.display, 'standalone');
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
    for (const icon of manifest.icons) {
        assert.ok(fs.existsSync(path.join(root, icon.src)), `Missing icon: ${icon.src}`);
    }
    assert.ok(fs.existsSync(path.join(root, 'sw.js')));
});

test('PrintDeduplicator blocks rapid duplicate prints and releases in-flight state', () => {
    const sig = PrintDeduplicator.computeBatchSignature('AVK_HCM_PTB', 'Test', [[{ name: 'Sua Nan' }]]);
    const t0 = 100000;
    assert.equal(PrintDeduplicator.tryAcquire(sig, t0), true);
    assert.equal(PrintDeduplicator.tryAcquire(sig, t0 + 500), false);
    PrintDeduplicator.releaseInFlight(sig);
    // Still within 4000ms cooldown
    assert.equal(PrintDeduplicator.tryAcquire(sig, t0 + 1500), false);
    // Allowed after cooldown expires
    assert.equal(PrintDeduplicator.tryAcquire(sig, t0 + 5000), true);
    PrintDeduplicator.releaseInFlight(sig);
});

test('print-bridge idempotency cache detects duplicate keys within TTL', () => {
    const key = 'shop1|batch|1_p1';
    const t0 = 200000;
    assert.equal(isDuplicateIdempotencyKey(key, t0), false);
    recordIdempotencyKey(key, t0);
    assert.equal(isDuplicateIdempotencyKey(key, t0 + 60000), true);
    assert.equal(isDuplicateIdempotencyKey(key, t0 + 6 * 60 * 1000), false);
});

test('checkCardTextOverflow flags long text on small cards (a8) and passes normal cards', () => {
    const normal = checkCardTextOverflow({ name: 'Sữa Similac 850g', promo: 'Tặng thớt', dk: 'Đơn từ 199k' }, 'a8');
    assert.equal(normal.hasOverflow, false);

    const longA8 = checkCardTextOverflow({
        name: 'Sữa bột dinh dưỡng cao cấp dành cho trẻ nhỏ từ 1 đến 3 tuổi nhập khẩu nguyên lon 900g',
        promo: 'Tặng kèm bộ đồ chơi xếp hình thông minh và bình nước giữ nhiệt',
        dk: 'Áp dụng cho hóa đơn mua từ 2 lon trở lên tại hệ thống cửa hàng AVAKids'
    }, 'a8');
    assert.equal(longA8.hasOverflow, true);
    assert.equal(longA8.warnings.length, 3);
});

test('index.html contains required UI hooks for continuous scan, restore, bridge badge, and stickers', () => {
    const root = path.resolve(__dirname, '..');
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    for (const id of ['btn-restore-last-list', 'ava-toast-action', 'mobile-cam-continuous-btn', 'mobile-bridge-status-badge']) {
        assert.ok(html.includes(id), `Missing UI element id: ${id}`);
    }
    assert.ok(html.includes('ProductController.applyPromoSticker'));
    assert.ok(fs.existsSync(path.join(root, 'supabase_print_jobs_cleanup_migration.sql')));
});
