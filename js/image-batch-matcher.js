        const ImageBatchMatcher = {
            FEATURE_CACHE_KEY: 'avakids_img_feature_cache_v1',
            FEATURE_DB_NAME: 'AvakidsImgFeatureDB',
            FEATURE_DB_VER: 2,
            FEATURE_SCHEMA_VER: 2,
            MAX_FILE_BYTES: 15 * 1024 * 1024,
            ALLOWED_EXT_RX: /\.(jpe?g|png|webp)$/i,
            ALLOWED_MIME_SET: new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
            CLEAR_SCORE_THRESHOLD: 0.66,
            CLEAR_MARGIN_THRESHOLD: 0.025,
            PROBABLE_SCORE_THRESHOLD: 0.56,
            OCR_SYNONYM_MAP: {
                blueberry: ['viet', 'quat'],
                blueberries: ['viet', 'quat'],
                apple: ['tao'],
                apples: ['tao'],
                beet: ['cu', 'den'],
                beetroot: ['cu', 'den'],
                strawberry: ['dau'],
                strawberries: ['dau'],
                banana: ['chuoi'],
                peach: ['dao'],
                spinach: ['cai', 'bo', 'xoi', 'chan', 'vit'],
                sweet: ['khoai'],
                potato: ['lang'],
                carrot: ['ca', 'rot'],
                mango: ['xoai'],
                pear: ['le'],
                oat: ['yen', 'mach'],
                oats: ['yen', 'mach'],
                teether: ['banh', 'an', 'dam'],
                teethers: ['banh', 'an', 'dam'],
                teething: ['banh', 'an', 'dam'],
                wafer: ['banh', 'an', 'dam'],
                wafers: ['banh', 'an', 'dam'],
                biscuit: ['banh', 'quy'],
                biscuits: ['banh', 'quy'],
                snack: ['banh', 'an', 'dam'],
                nest: ['yen', 'to'],
                lotus: ['hat', 'sen'],
                milk: ['sua'],
                wipes: ['khan', 'uot'],
                wipe: ['khan', 'uot'],
                perfume: ['huong', 'mui'],
                nonperfume: ['khong', 'mui'],
                fragrance: ['huong', 'mui'],
                diaper: ['ta'],
                diapers: ['ta'],
                pants: ['quan'],
                months: ['thang'],
                month: ['thang'],
                vanilla: ['vani'],
                chocolate: ['socola'],
                orange: ['cam'],
                grape: ['nho'],
                honey: ['mat', 'ong'],
                corn: ['bap', 'ngo'],
                pumpkin: ['bi', 'do'],
                cheese: ['pho', 'mai'],
                gentle: ['an', 'dam']
            },
            STATUS_LABELS: {
                queued: 'Đang chờ',
                processing: 'Đang quét',
                matched: 'Đã khớp',
                needs_review: 'Cần chọn lại',
                manual_selected: 'Đã chọn thủ công',
                applied: 'Đã áp dụng',
                error: 'Lỗi tải ảnh'
            },

            queue: [],
            seq: 0,
            concurrency: 3,
            isRunning: false,
            isCancelled: false,
            runToken: 0,
            statusMessage: 'Sẵn sàng đối chiếu',
            featureCache: new Map(),
            featureCacheLoaded: false,
            featureCachePromise: null,
            featureDb: null,
            corsBlockedNotice: '',
            lastCatalogKeySet: new Set(),
            cropState: {
                parentId: null,
                img: null,
                rotation: 0,
                scaleBoost: 'auto',
                regions: [],
                dragStart: null,
                dragCurr: null,
                bound: false
            },
            tesseractLoadPromise: null,
            ocrWorkerPromise: null,
            ocrQueueChain: Promise.resolve(),
            ocrBrandDict: null,
            ocrBrandDictSize: 0,
            catalogTextIndex: null,
            catalogTextIndexSize: 0,

            /** Khởi tạo sự kiện kéo thả và lắng nghe cập nhật danh mục */
            init() {
                try { localStorage.removeItem(this.FEATURE_CACHE_KEY); } catch (_) {}
                this.ensureFeatureCacheLoaded();
                this.bindDropzone();
                this.updateCatalogBadge();
                window.addEventListener('avakids-catalog-updated', () => {
                    this.pruneStaleFeatureCache();
                    this.updateCatalogBadge();
                });
                if (typeof window !== 'undefined') {
                    window.ImageBatchMatcher = this;
                }
            },

            onTabActivated() {
                this.updateCatalogBadge();
                this.render();
            },

            setConcurrency(val) {
                const n = parseInt(val, 10);
                this.concurrency = (n === 2 || n === 3) ? n : 3;
            },

            bindDropzone() {
                const dz = document.getElementById('imgm-dropzone');
                if (!dz || dz.dataset.bound === '1') return;
                dz.dataset.bound = '1';
                dz.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    dz.classList.add('dragover');
                });
                dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
                dz.addEventListener('drop', (e) => {
                    e.preventDefault();
                    dz.classList.remove('dragover');
                    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                        this.handleFilesSelected(e.dataTransfer.files);
                    }
                });
            },

            stripDiacritics(str) {
                return String(str || '')
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/đ/g, 'd')
                    .replace(/Đ/g, 'D')
                    .toLowerCase()
                    .trim();
            },

            formatMoney(num) {
                const n = Number(num) || 0;
                return n > 0 ? Math.round(n).toLocaleString('vi-VN') + ' Đ' : '';
            },

            /** Lấy danh sách sản phẩm đầy đủ từ kho hiện có mà không tạo DB song song */
            getCatalogItems() {
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function') {
                    const items = window.AvakidsCatalog.getItems();
                    if (Array.isArray(items) && items.length > 0) return items;
                }
                if (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows) && AdminDealTracker.rows.length > 0) {
                    return AdminDealTracker.rows.map((r) => ({
                        product_code: r.sku || '',
                        product_name: r.product_name || '',
                        brand: r.brand || '',
                        category_group: r.category_group || '',
                        sub_category: r.sub_category || '',
                        original_price: r.original_price || 0,
                        sale_price: r.current_price || r.sale_price || 0,
                        promo_text: r.promo_text || '',
                        is_flash_sale: Boolean(r.is_flash_sale),
                        image_url: r.image_url || ''
                    }));
                }
                return [];
            },

            resolveCatalogImage(item) {
                if (!item) return '';
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.getImageUrl === 'function') {
                    return window.AvakidsCatalog.getImageUrl(item.product_code, item.product_name, item.image_url);
                }
                const direct = String(item.image_url || '').trim();
                return /^https?:\/\//i.test(direct) ? direct : '';
            },

            getPromoText(item) {
                if (!item) return '';
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.formatPromo === 'function') {
                    return window.AvakidsCatalog.formatPromo(item);
                }
                if (typeof window !== 'undefined' && window.AvakidsPromoHelper && typeof window.AvakidsPromoHelper.formatPromoDisplay === 'function') {
                    return window.AvakidsPromoHelper.formatPromoDisplay(item);
                }
                return (typeof AdminDealTracker !== 'undefined' && typeof AdminDealTracker.sanitizeFlashPromoText === 'function')
                    ? AdminDealTracker.sanitizeFlashPromoText(item.promo_text || '', Boolean(item.is_flash_sale))
                    : String(item.promo_text || '').trim();
            },

            updateCatalogBadge() {
                const badge = document.getElementById('imgm-catalog-badge');
                if (!badge) return;
                const items = this.getCatalogItems();
                if (items.length === 0) {
                    badge.textContent = 'Đang chờ nạp kho SP...';
                    return;
                }
                let withImg = 0;
                for (let i = 0; i < items.length; i++) {
                    if (this.resolveCatalogImage(items[i])) withImg++;
                }
                badge.textContent = `${items.length.toLocaleString('vi-VN')} SP (${withImg.toLocaleString('vi-VN')} có ảnh)`;
            },

            openFeatureDb() {
                if (this.featureDb) return Promise.resolve(this.featureDb);
                if (typeof indexedDB === 'undefined') return Promise.resolve(null);
                return new Promise((resolve) => {
                    try {
                        const req = indexedDB.open(this.FEATURE_DB_NAME, this.FEATURE_DB_VER);
                        req.onupgradeneeded = (e) => {
                            const db = e.target.result;
                            if (db.objectStoreNames.contains('features')) {
                                db.deleteObjectStore('features');
                            }
                            db.createObjectStore('features', { keyPath: 'url' });
                        };
                        req.onsuccess = (e) => {
                            this.featureDb = e.target.result;
                            resolve(this.featureDb);
                        };
                        req.onerror = () => resolve(null);
                    } catch (_) {
                        resolve(null);
                    }
                });
            },

            ensureFeatureCacheLoaded() {
                if (this.featureCacheLoaded) return Promise.resolve();
                if (this.featureCachePromise) return this.featureCachePromise;
                this.featureCachePromise = (async () => {
                    const db = await this.openFeatureDb();
                    if (!db) {
                        this.featureCacheLoaded = true;
                        return;
                    }
                    await new Promise((resolve) => {
                        try {
                            const tx = db.transaction('features', 'readonly');
                            const store = tx.objectStore('features');
                            const req = store.getAll();
                            req.onsuccess = () => {
                                const rows = req.result || [];
                                for (const row of rows) {
                                    if (row && row.url && row.v === this.FEATURE_SCHEMA_VER && row.full) {
                                        this.featureCache.set(row.url, { full: row.full, left: row.left || null, top: row.top || null });
                                    }
                                }
                                resolve();
                            };
                            req.onerror = () => resolve();
                        } catch (_) {
                            resolve();
                        }
                    });
                    this.featureCacheLoaded = true;
                })();
                return this.featureCachePromise;
            },

            async saveFeatureBatch(entries) {
                if (!entries || entries.length === 0) return;
                const db = await this.openFeatureDb();
                if (!db) return;
                await new Promise((resolve) => {
                    try {
                        const tx = db.transaction('features', 'readwrite');
                        const store = tx.objectStore('features');
                        for (const item of entries) {
                            store.put({
                                url: item.url,
                                v: this.FEATURE_SCHEMA_VER,
                                full: item.feat.full,
                                left: item.feat.left || null,
                                top: item.feat.top || null
                            });
                        }
                        tx.oncomplete = () => resolve();
                        tx.onerror = () => resolve();
                    } catch (_) {
                        resolve();
                    }
                });
            },

            async pruneStaleFeatureCache() {
                await this.ensureFeatureCacheLoaded();
                const items = this.getCatalogItems();
                if (items.length === 0) return;
                const activeUrls = new Set();
                for (const it of items) {
                    const u = this.resolveCatalogImage(it);
                    if (u) activeUrls.add(u);
                }
                const stale = [];
                for (const cachedUrl of Array.from(this.featureCache.keys())) {
                    if (!activeUrls.has(cachedUrl)) {
                        this.featureCache.delete(cachedUrl);
                        stale.push(cachedUrl);
                    }
                }
                if (stale.length > 0) {
                    const db = await this.openFeatureDb();
                    if (db) {
                        try {
                            const tx = db.transaction('features', 'readwrite');
                            const store = tx.objectStore('features');
                            stale.forEach((u) => store.delete(u));
                        } catch (_) {}
                    }
                }
            },

            makeFileFingerprint(file) {
                return `${file.name || ''}__${file.size || 0}__${file.lastModified || 0}`;
            },

            isValidImageFile(file) {
                if (!file) return { ok: false, reason: 'File không hợp lệ.' };
                const mime = String(file.type || '').toLowerCase();
                const name = String(file.name || '');
                const validType = (mime && this.ALLOWED_MIME_SET.has(mime)) || this.ALLOWED_EXT_RX.test(name);
                if (!validType) {
                    return { ok: false, reason: 'Định dạng không hỗ trợ (chỉ nhận JPG, JPEG, PNG, WEBP).' };
                }
                if (!file.size || file.size <= 0) {
                    return { ok: false, reason: 'File ảnh bị rỗng (0 byte).' };
                }
                if (file.size > this.MAX_FILE_BYTES) {
                    const mb = (file.size / (1024 * 1024)).toFixed(1);
                    return { ok: false, reason: `Dung lượng ${mb}MB vượt giới hạn 15MB.` };
                }
                return { ok: true };
            },

            handleFilesSelected(fileList, inputEl) {
                const files = Array.from(fileList || []);
                if (inputEl) inputEl.value = '';
                if (files.length === 0) return;

                const existingFingerprints = new Set(this.queue.map((q) => q.fingerprint));
                const errors = [];
                let dupCount = 0;
                let addedCount = 0;

                files.forEach((file) => {
                    const check = this.isValidImageFile(file);
                    if (!check.ok) {
                        errors.push(`${file.name || 'Không tên'}: ${check.reason}`);
                        return;
                    }
                    const fp = this.makeFileFingerprint(file);
                    if (existingFingerprints.has(fp)) {
                        dupCount++;
                        return;
                    }
                    existingFingerprints.add(fp);

                    const id = `img_${Date.now()}_${++this.seq}`;
                    const previewUrl = (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function')
                        ? URL.createObjectURL(file)
                        : '';

                    this.queue.push({
                        id,
                        file,
                        fileName: file.name || `anh_${this.seq}.jpg`,
                        fileSize: file.size || 0,
                        fingerprint: fp,
                        previewUrl,
                        status: 'queued',
                        errorType: '',
                        errorMessage: '',
                        reviewReason: '',
                        confidenceLabel: '',
                        matchMetrics: null,
                        suggestions: [],
                        selectedProduct: null,
                        addedItems: [],
                        ocrPending: false,
                        ocrAttempted: false,
                        ocrText: '',
                        ocrBrandTags: [],
                        editingManual: false,
                        searchQuery: '',
                        qty: 1
                    });
                    addedCount++;
                });

                this.renderUploadErrors(errors);
                if (dupCount > 0) {
                    Utils.showToast(`Đã bỏ qua ${dupCount} ảnh trùng trong danh sách.`);
                }
                if (addedCount > 0) {
                    this.statusMessage = `Đã nạp ${addedCount} ảnh mới. Bấm "Đối chiếu ảnh chờ" hoặc tự động chạy...`;
                    this.render();
                    if (!this.isRunning) {
                        this.startBatch();
                    }
                } else {
                    this.render();
                }
            },

            renderUploadErrors(errors) {
                const box = document.getElementById('imgm-upload-errors');
                if (!box) return;
                if (!errors || errors.length === 0) {
                    box.classList.add('hidden');
                    box.innerHTML = '';
                    return;
                }
                box.classList.remove('hidden');
                box.innerHTML = `<div class="font-bold flex items-center justify-between gap-2"><span>⚠ Một số file không hợp lệ:</span><button type="button" onclick="this.closest('#imgm-upload-errors').classList.add('hidden')" class="underline text-[11px] cursor-pointer">Đóng</button></div>`
                    + errors.map((e) => `<div>• ${Utils.escapeHTML(e)}</div>`).join('');
            },

            /** Giải phóng canvas tạm và URL blob khi cần */
            cleanupItemUrl(item) {
                if (item && item.previewUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
                    try { URL.revokeObjectURL(item.previewUrl); } catch (_) {}
                    item.previewUrl = '';
                }
            },

            loadImageElement(src, isExternalCors = false) {
                return new Promise((resolve, reject) => {
                    const img = new Image();
                    if (isExternalCors) {
                        img.crossOrigin = 'anonymous';
                        img.referrerPolicy = 'no-referrer';
                    }
                    const timer = setTimeout(() => {
                        img.onload = null;
                        img.onerror = null;
                        reject(new Error(isExternalCors ? 'cors_timeout' : 'load_timeout'));
                    }, 7000);
                    img.onload = () => {
                        clearTimeout(timer);
                        if (!img.naturalWidth || !img.naturalHeight) {
                            reject(new Error('invalid_dimensions'));
                            return;
                        }
                        resolve(img);
                    };
                    img.onerror = () => {
                        clearTimeout(timer);
                        reject(new Error(isExternalCors ? 'cors_or_load' : 'load_error'));
                    };
                    img.src = src;
                });
            },

            /** Cắt viền trắng xung quanh ảnh studio để giữ nguyên phần sản phẩm chính */
            getForegroundBox(img) {
                const iw = img.naturalWidth || img.width || 64;
                const ih = img.naturalHeight || img.height || 64;
                const maxS = 80;
                const sc = Math.min(1, maxS / Math.max(iw, ih));
                const w = Math.max(8, Math.round(iw * sc));
                const h = Math.max(8, Math.round(ih * sc));
                const tmp = document.createElement('canvas');
                tmp.width = w;
                tmp.height = h;
                const ctx = tmp.getContext('2d', { willReadFrequently: true });
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                let d;
                try {
                    d = ctx.getImageData(0, 0, w, h).data;
                } catch (err) {
                    tmp.width = 0;
                    tmp.height = 0;
                    const e = new Error('cors_tainted');
                    e.cause = err;
                    throw e;
                }
                tmp.width = 0;
                tmp.height = 0;

                let minX = w, minY = h, maxX = -1, maxY = -1;
                for (let y = 0; y < h; y++) {
                    for (let x = 0; x < w; x++) {
                        const p = (y * w + x) * 4;
                        if (d[p] < 242 || d[p + 1] < 242 || d[p + 2] < 242) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxX <= minX || maxY <= minY) return { sx: 0, sy: 0, sw: iw, sh: ih };
                return {
                    sx: Math.floor((minX / w) * iw),
                    sy: Math.floor((minY / h) * ih),
                    sw: Math.max(8, Math.ceil(((maxX - minX + 1) / w) * iw)),
                    sh: Math.max(8, Math.ceil(((maxY - minY + 1) / h) * ih))
                };
            },

            /** Tách vật thể sản phẩm chính khỏi nền bàn/gạch men (loại bỏ đường ron gạch mỏng bằng lọc mật độ 7x7) */
            detectCameraSubjectBox(img) {
                const iw = img.naturalWidth || img.width || 64;
                const ih = img.naturalHeight || img.height || 64;
                const fallback = { sx: 0, sy: 0, sw: iw, sh: ih, isCropped: false };
                const maxS = 120;
                const sc = Math.min(1, maxS / Math.max(iw, ih));
                const w = Math.max(24, Math.round(iw * sc));
                const h = Math.max(24, Math.round(ih * sc));
                const tmp = document.createElement('canvas');
                tmp.width = w;
                tmp.height = h;
                const ctx = tmp.getContext('2d', { willReadFrequently: true });
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                let d;
                try {
                    d = ctx.getImageData(0, 0, w, h).data;
                } catch (_) {
                    tmp.width = 0;
                    tmp.height = 0;
                    return fallback;
                }
                tmp.width = 0;
                tmp.height = 0;

                const ring = Math.max(2, Math.floor(Math.min(w, h) * 0.04));
                const bR = [], bG = [], bB = [];
                for (let y = 0; y < h; y++) {
                    for (let x = 0; x < w; x++) {
                        if (y < ring || y >= h - ring || x < ring || x >= w - ring) {
                            const p = (y * w + x) * 4;
                            bR.push(d[p]);
                            bG.push(d[p + 1]);
                            bB.push(d[p + 2]);
                        }
                    }
                }
                if (bR.length === 0) return fallback;
                const med = (arr) => {
                    const s = arr.slice().sort((a, b) => a - b);
                    return s[Math.floor(s.length / 2)];
                };
                const bgR = med(bR), bgG = med(bG), bgB = med(bB);
                let spreadSum = 0;
                for (let i = 0; i < bR.length; i++) {
                    spreadSum += Math.abs(bR[i] - bgR) + Math.abs(bG[i] - bgG) + Math.abs(bB[i] - bgB);
                }
                const borderSpread = spreadSum / bR.length;
                if (borderSpread > 95) return fallback;

                const fgThresh = Math.max(36, Math.min(68, borderSpread * 2.1 + 32));
                const fg = new Uint8Array(w * h);
                for (let i = 0; i < w * h; i++) {
                    const p = i * 4;
                    const r = d[p], g = d[p + 1], b = d[p + 2];
                    const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
                    const sat = Math.max(r, g, b) - Math.min(r, g, b);
                    if (dist > fgThresh || (dist > Math.max(24, fgThresh * 0.65) && sat > 24)) {
                        fg[i] = 1;
                    }
                }

                // Tích phân 2D để lọc nhiễu & đường ron gạch mỏng bằng cửa sổ 7x7
                const integ = new Int32Array((w + 1) * (h + 1));
                for (let y = 1; y <= h; y++) {
                    let rowAcc = 0;
                    for (let x = 1; x <= w; x++) {
                        rowAcc += fg[(y - 1) * w + (x - 1)];
                        integ[y * (w + 1) + x] = integ[(y - 1) * (w + 1) + x] + rowAcc;
                    }
                }

                const rad = 3;
                const rowCnt = new Uint16Array(h);
                const colCnt = new Uint16Array(w);
                let solidTotal = 0;
                for (let y = 0; y < h; y++) {
                    const y0 = Math.max(0, y - rad);
                    const y1 = Math.min(h - 1, y + rad);
                    for (let x = 0; x < w; x++) {
                        const x0 = Math.max(0, x - rad);
                        const x1 = Math.min(w - 1, x + rad);
                        const area = (x1 - x0 + 1) * (y1 - y0 + 1);
                        const sum = integ[(y1 + 1) * (w + 1) + (x1 + 1)]
                            - integ[y0 * (w + 1) + (x1 + 1)]
                            - integ[(y1 + 1) * (w + 1) + x0]
                            + integ[y0 * (w + 1) + x0];
                        if (sum >= Math.ceil(area * 0.45)) {
                            rowCnt[y]++;
                            colCnt[x]++;
                            solidTotal++;
                        }
                    }
                }

                if (solidTotal < Math.round(w * h * 0.06)) return fallback;

                const minColHit = Math.max(3, Math.round(h * 0.06));
                const minRowHit = Math.max(3, Math.round(w * 0.06));
                let minX = w, maxX = -1, minY = h, maxY = -1;
                for (let x = 0; x < w; x++) {
                    if (colCnt[x] >= minColHit) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                    }
                }
                for (let y = 0; y < h; y++) {
                    if (rowCnt[y] >= minRowHit) {
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
                if (maxX <= minX || maxY <= minY) return fallback;

                const padX = Math.max(1, Math.round((maxX - minX + 1) * 0.03));
                const padY = Math.max(1, Math.round((maxY - minY + 1) * 0.03));
                minX = Math.max(0, minX - padX);
                maxX = Math.min(w - 1, maxX + padX);
                minY = Math.max(0, minY - padY);
                maxY = Math.min(h - 1, maxY + padY);

                const sx = Math.floor((minX / w) * iw);
                const sy = Math.floor((minY / h) * ih);
                const sw = Math.min(iw - sx, Math.max(16, Math.ceil(((maxX - minX + 1) / w) * iw)));
                const sh = Math.min(ih - sy, Math.max(16, Math.ceil(((maxY - minY + 1) / h) * ih)));
                const areaRatio = (sw * sh) / (iw * ih);
                if (areaRatio < 0.07 || areaRatio > 0.94) return fallback;
                return { sx, sy, sw, sh, isCropped: true };
            },

            /** Trích xuất vector đặc trưng cho một vùng crop vẽ căng vừa khung 48x48 (hỗ trợ xoay 0/90/180/270 độ) */
            extractCropDescriptor(img, sx, sy, sw, sh, angleDeg = 0) {
                const size = 48;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, size, size);
                if (angleDeg) {
                    ctx.save();
                    ctx.translate(size / 2, size / 2);
                    ctx.rotate((angleDeg * Math.PI) / 180);
                    ctx.drawImage(img, sx, sy, sw, sh, -size / 2, -size / 2, size, size);
                    ctx.restore();
                } else {
                    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
                }
                let data;
                try {
                    data = ctx.getImageData(0, 0, size, size).data;
                } catch (err) {
                    canvas.width = 0;
                    canvas.height = 0;
                    const e = new Error('cors_tainted');
                    e.cause = err;
                    throw e;
                }
                canvas.width = 0;
                canvas.height = 0;

                const luma = new Float32Array(size * size);
                const gridSum = new Float32Array(16 * 3);
                const gridCnt = new Uint16Array(16);
                const hsvHist = new Float32Array(28);
                let hWeightSum = 0;
                const topHist = new Float32Array(28);
                let tWeightSum = 0;

                for (let y = 0; y < size; y++) {
                    const gy = Math.min(3, Math.floor(y / 12));
                    for (let x = 0; x < size; x++) {
                        const gx = Math.min(3, Math.floor(x / 12));
                        const p = (y * size + x) * 4;
                        const r = data[p];
                        const g = data[p + 1];
                        const b = data[p + 2];
                        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        luma[y * size + x] = lum;

                        const cell = (gy * 4 + gx) * 3;
                        gridSum[cell] += r;
                        gridSum[cell + 1] += g;
                        gridSum[cell + 2] += b;
                        gridCnt[gy * 4 + gx]++;

                        if (!(r > 240 && g > 240 && b > 240)) {
                            const max = Math.max(r, g, b);
                            const min = Math.min(r, g, b);
                            const delta = max - min;
                            const sat = max > 0 ? delta / max : 0;
                            let bin;
                            if (sat < 0.16) {
                                bin = 24 + Math.min(3, Math.floor(lum / 64));
                            } else {
                                let hue = 0;
                                if (max === r) hue = ((g - b) / delta) % 6;
                                else if (max === g) hue = (b - r) / delta + 2;
                                else hue = (r - g) / delta + 4;
                                hue *= 60;
                                if (hue < 0) hue += 360;
                                bin = Math.min(11, Math.floor(hue / 30)) * 2 + (sat > 0.45 ? 1 : 0);
                            }
                            hsvHist[bin] += 1;
                            hWeightSum += 1;
                            if (y < 27) {
                                topHist[bin] += 1;
                                tWeightSum += 1;
                            }
                        }
                    }
                }

                const h = this.computeDHashPair(luma, size, true);
                const v = this.computeDHashPair(luma, size, false);

                // Lưới màu 4x4 chuẩn hóa trừ trung bình ảnh để chống lệch cân bằng trắng camera
                const meanRGB = [0, 0, 0];
                for (let i = 0; i < 16; i++) {
                    const cnt = gridCnt[i] || 1;
                    meanRGB[0] += gridSum[i * 3] / cnt;
                    meanRGB[1] += gridSum[i * 3 + 1] / cnt;
                    meanRGB[2] += gridSum[i * 3 + 2] / cnt;
                }
                meanRGB[0] /= 16;
                meanRGB[1] /= 16;
                meanRGB[2] /= 16;
                const gNorm = new Float32Array(48);
                let gNormSq = 0;
                for (let i = 0; i < 48; i++) {
                    const val = (gridSum[i] / (gridCnt[Math.floor(i / 3)] || 1)) - meanRGB[i % 3];
                    gNorm[i] = val;
                    gNormSq += val * val;
                }
                const gMag = Math.sqrt(gNormSq) || 1;
                const gOut = new Array(48);
                for (let i = 0; i < 48; i++) gOut[i] = Math.round((gNorm[i] / gMag) * 1000);

                // Cấu trúc độ sáng 12x12 chuẩn hóa (NCC)
                const s12 = new Float32Array(144);
                let sSum = 0;
                for (let y = 0; y < 12; y++) {
                    for (let x = 0; x < 12; x++) {
                        let sum = 0, cnt = 0;
                        for (let py = y * 4; py < (y + 1) * 4; py++) {
                            for (let px = x * 4; px < (x + 1) * 4; px++) {
                                sum += luma[py * size + px];
                                cnt++;
                            }
                        }
                        const val = sum / (cnt || 1);
                        s12[y * 12 + x] = val;
                        sSum += val;
                    }
                }
                const sMean = sSum / 144;
                let sSq = 0;
                for (let i = 0; i < 144; i++) {
                    s12[i] -= sMean;
                    sSq += s12[i] * s12[i];
                }
                const sMag = Math.sqrt(sSq) || 1;
                const sOut = new Array(144);
                for (let i = 0; i < 144; i++) sOut[i] = Math.round((s12[i] / sMag) * 1000);

                const uOut = new Array(28);
                const tuOut = new Array(28);
                for (let i = 0; i < 28; i++) {
                    uOut[i] = hWeightSum > 0 ? Math.round((hsvHist[i] / hWeightSum) * 1000) : 0;
                    tuOut[i] = tWeightSum > 0 ? Math.round((topHist[i] / tWeightSum) * 1000) : 0;
                }
                return { h, v, g: gOut, s: sOut, u: uOut, tu: tuOut };
            },

            /** Trích xuất đặc trưng đa vùng & đa hướng (0/90/180/270°) cho ảnh người dùng (isQuery=true) hoặc ảnh tham chiếu studio */
            computeFeaturesFromImage(img, isQuery = false, skipBgCrop = false) {
                const iw = img.naturalWidth || img.width || 64;
                const ih = img.naturalHeight || img.height || 64;
                if (isQuery) {
                    const fgBox = skipBgCrop
                        ? { sx: 0, sy: 0, sw: iw, sh: ih, isCropped: true }
                        : this.detectCameraSubjectBox(img);
                    const fgCanvas = document.createElement('canvas');
                    const fgSize = 96;
                    fgCanvas.width = fgSize;
                    fgCanvas.height = fgSize;
                    const fCtx = fgCanvas.getContext('2d', { willReadFrequently: true });
                    fCtx.fillStyle = '#FFFFFF';
                    fCtx.fillRect(0, 0, fgSize, fgSize);
                    fCtx.imageSmoothingEnabled = true;
                    fCtx.imageSmoothingQuality = 'high';
                    fCtx.drawImage(img, fgBox.sx, fgBox.sy, fgBox.sw, fgBox.sh, 0, 0, fgSize, fgSize);

                    const queries = [];
                    [0, 90, 270, 180].forEach((angle) => {
                        const d = this.extractCropDescriptor(fgCanvas, 0, 0, fgSize, fgSize, angle);
                        d.angle = angle;
                        queries.push(d);
                    });
                    fgCanvas.width = 0;
                    fgCanvas.height = 0;

                    if (fgBox.isCropped && !skipBgCrop) {
                        const qFull = this.extractCropDescriptor(img, 0, 0, iw, ih, 0);
                        qFull.angle = 0;
                        queries.push(qFull);
                    } else {
                        const qCenter = this.extractCropDescriptor(img, Math.round(iw * 0.06), Math.round(ih * 0.06), Math.max(8, Math.round(iw * 0.88)), Math.max(8, Math.round(ih * 0.88)), 0);
                        qCenter.angle = 0;
                        queries.push(qCenter);
                    }
                    return { queries, fgBox };
                }
                const box = this.getForegroundBox(img);
                const full = this.extractCropDescriptor(img, box.sx, box.sy, box.sw, box.sh, 0);
                const left = this.extractCropDescriptor(img, box.sx, box.sy, Math.max(8, Math.round(box.sw * 0.68)), box.sh, 0);
                const top = this.extractCropDescriptor(img, box.sx, box.sy, box.sw, Math.max(8, Math.round(box.sh * 0.72)), 0);
                return { full, left, top };
            },

            /** Tính 64-bit dHash (lưu dưới dạng 2 số nguyên 32-bit [hi, lo]) */
            computeDHashPair(luma64, size, horizontal) {
                const sample = (gx, gy, maxX, maxY) => {
                    const sx = Math.min(size - 1, Math.floor((gx + 0.5) * (size / maxX)));
                    const sy = Math.min(size - 1, Math.floor((gy + 0.5) * (size / maxY)));
                    return luma64[sy * size + sx];
                };
                let hi = 0;
                let lo = 0;
                let bit = 0;
                if (horizontal) {
                    for (let y = 0; y < 8; y++) {
                        for (let x = 0; x < 8; x++) {
                            const a = sample(x, y, 9, 8);
                            const b = sample(x + 1, y, 9, 8);
                            if (a > b) {
                                if (bit < 32) hi |= (1 << bit);
                                else lo |= (1 << (bit - 32));
                            }
                            bit++;
                        }
                    }
                } else {
                    for (let y = 0; y < 8; y++) {
                        for (let x = 0; x < 8; x++) {
                            const a = sample(x, y, 8, 9);
                            const b = sample(x, y + 1, 8, 9);
                            if (a > b) {
                                if (bit < 32) hi |= (1 << bit);
                                else lo |= (1 << (bit - 32));
                            }
                            bit++;
                        }
                    }
                }
                return [hi >>> 0, lo >>> 0];
            },

            popcount32(n) {
                n = n >>> 0;
                n = n - ((n >>> 1) & 0x55555555);
                n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
                return (((n + (n >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24;
            },

            hammingPair(p1, p2) {
                if (!p1 || !p2) return 64;
                return this.popcount32((p1[0] ^ p2[0]) >>> 0) + this.popcount32((p1[1] ^ p2[1]) >>> 0);
            },

            dotScaled(a, b) {
                if (!a || !b) return 0;
                let s = 0;
                for (let i = 0; i < a.length; i++) s += a[i] * b[i];
                return Math.max(-1, Math.min(1, s / 1000000));
            },

            histInterScaled(a, b) {
                if (!a || !b) return 0;
                let s = 0;
                for (let i = 0; i < a.length; i++) s += Math.min(a[i], b[i]);
                return Math.min(1, s / 1000);
            },

            compareSinglePair(q, r) {
                const dHashSim = 1 - (this.hammingPair(q.h, r.h) + this.hammingPair(q.v, r.v)) / 128;
                const nccSim = (this.dotScaled(q.s, r.s) + 1) / 2;
                const gridCos = (this.dotScaled(q.g, r.g) + 1) / 2;
                const hueSim = this.histInterScaled(q.u, r.u);
                const topHueSim = this.histInterScaled(q.tu, r.tu);
                return Math.max(0, Math.min(1, 0.22 * dHashSim + 0.25 * nccSim + 0.23 * gridCos + 0.20 * hueSim + 0.10 * topHueSim));
            },

            compareFeaturesDetailed(qFeat, rFeat) {
                const queries = Array.isArray(qFeat?.queries) ? qFeat.queries : [qFeat];
                const variants = rFeat?.full ? [rFeat.full, rFeat.left, rFeat.top].filter(Boolean) : [rFeat];
                let best = 0;
                let bestAngle = 0;
                for (let qi = 0; qi < queries.length; qi++) {
                    for (let vi = 0; vi < variants.length; vi++) {
                        const weight = vi === 0 ? 1.0 : 0.985;
                        const sc = weight * this.compareSinglePair(queries[qi], variants[vi]);
                        if (sc > best) {
                            best = sc;
                            bestAngle = queries[qi]?.angle || 0;
                        }
                    }
                }
                return { score: best, angle: bestAngle };
            },

            compareFeatures(qFeat, rFeat) {
                return this.compareFeaturesDetailed(qFeat, rFeat).score;
            },

            /** Chuẩn bị chỉ mục đặc trưng ảnh tham chiếu theo URL (cache IndexedDB vĩnh viễn không giới hạn 2500 SP) */
            async prepareReferenceIndex(runToken) {
                await this.ensureFeatureCacheLoaded();

                let catalog = this.getCatalogItems();
                // Chờ nhẹ nếu danh mục hoặc map ảnh từ Supabase đang tải xong ở giây đầu
                for (let wait = 0; wait < 12; wait++) {
                    if (this.isCancelled || runToken !== this.runToken) break;
                    catalog = this.getCatalogItems();
                    const withAnyImg = catalog.some((it) => Boolean(this.resolveCatalogImage(it)));
                    if (catalog.length > 0 && withAnyImg) break;
                    this.statusMessage = 'Đang đồng bộ danh mục & URL ảnh từ kho...';
                    this.renderProgressOnly();
                    await new Promise((r) => setTimeout(r, 250));
                }

                const uniqueEntries = [];
                const seenUrl = new Set();

                for (const item of catalog) {
                    const url = this.resolveCatalogImage(item);
                    if (!url) continue;
                    if (!seenUrl.has(url)) {
                        seenUrl.add(url);
                        uniqueEntries.push({ url, item });
                    }
                }

                const uncached = uniqueEntries.filter((e) => !this.featureCache.has(e.url));
                let corsFailed = 0;
                let otherFailed = 0;
                let loadedOk = uniqueEntries.length - uncached.length;

                if (uncached.length > 0) {
                    const probeLimit = Math.min(20, uncached.length);
                    let cursor = 0;
                    let corsCircuitTripped = false;
                    let pendingSave = [];

                    const flushBatch = async () => {
                        if (pendingSave.length === 0) return;
                        const slice = pendingSave.splice(0, pendingSave.length);
                        await this.saveFeatureBatch(slice);
                    };

                    const processRef = async (entry) => {
                        if (this.isCancelled || runToken !== this.runToken || corsCircuitTripped) return;
                        try {
                            const img = await this.loadImageElement(entry.url, true);
                            if (this.isCancelled || runToken !== this.runToken) return;
                            const feat = this.computeFeaturesFromImage(img, false);
                            this.featureCache.set(entry.url, feat);
                            pendingSave.push({ url: entry.url, feat });
                            loadedOk++;
                        } catch (err) {
                            const msg = String(err && err.message || '');
                            if (msg.includes('cors')) corsFailed++;
                            else otherFailed++;
                        }
                    };

                    const workers = [];
                    const refConcurrency = Math.min(12, uncached.length);
                    for (let w = 0; w < refConcurrency; w++) {
                        workers.push((async () => {
                            while (!this.isCancelled && runToken === this.runToken && !corsCircuitTripped) {
                                const idx = cursor++;
                                if (idx >= uncached.length) break;
                                await processRef(uncached[idx]);
                                if (idx + 1 >= probeLimit && loadedOk === 0 && corsFailed >= Math.min(12, probeLimit)) {
                                    corsCircuitTripped = true;
                                    break;
                                }
                                if (pendingSave.length >= 150) {
                                    await flushBatch();
                                }
                                if (idx % 20 === 0) {
                                    this.statusMessage = `Đang lập chỉ mục ảnh tham chiếu (${Math.min(idx + 1, uncached.length).toLocaleString('vi-VN')}/${uncached.length.toLocaleString('vi-VN')} SP mới — tự lưu cache cho các lần sau)...`;
                                    this.renderProgressOnly();
                                    await new Promise((r) => setTimeout(r, 0));
                                }
                            }
                        })());
                    }
                    await Promise.all(workers);
                    await flushBatch();
                }

                const readyPool = [];
                for (const item of catalog) {
                    const url = this.resolveCatalogImage(item);
                    if (!url) continue;
                    const feat = this.featureCache.get(url);
                    if (feat) readyPool.push({ item, url, feat });
                }

                return {
                    catalogCount: catalog.length,
                    urlCount: uniqueEntries.length,
                    readyPool,
                    corsFailed,
                    otherFailed
                };
            },

            classifyTopCandidates(ranked, refInfo, ocrMeta = null) {
                const hasAnyCandidates = Array.isArray(ranked) && ranked.length > 0;
                if (!hasAnyCandidates) {
                    return {
                        status: 'needs_review',
                        reviewReason: refInfo && refInfo.corsFailed > 0 ? 'cors_blocked' : 'no_reference',
                        confidenceLabel: 'Cần xác nhận',
                        selectedProduct: null,
                        suggestions: [],
                        matchMetrics: null
                    };
                }

                const top1 = ranked[0];
                const top2 = ranked[1] || null;
                const gap = top2 ? (top1.score - top2.score) : 1;
                const metrics = {
                    top1Score: Number(top1.score.toFixed(3)),
                    top2Score: top2 ? Number(top2.score.toFixed(3)) : null,
                    margin: Number(gap.toFixed(3)),
                    visScore: top1.visScore !== undefined ? Number(top1.visScore.toFixed(3)) : null,
                    ocrScore: top1.ocrScore !== undefined ? Number(top1.ocrScore.toFixed(3)) : null,
                    validRefCount: refInfo ? refInfo.readyPool.length : 0
                };

                const suggestions = ranked.slice(0, 6).map((entry) => ({
                    item: entry.item,
                    url: entry.url || this.resolveCatalogImage(entry.item),
                    score: Number(entry.score.toFixed(3)),
                    visScore: entry.visScore !== undefined ? Number(entry.visScore.toFixed(3)) : 0,
                    ocrScore: entry.ocrScore !== undefined ? Number(entry.ocrScore.toFixed(3)) : 0
                }));

                const ocrGap = top2 ? ((top1.ocrScore || 0) - (top2.ocrScore || 0)) : 1;
                const isClearVisualOrHybrid = top1.score >= this.CLEAR_SCORE_THRESHOLD && (!top2 || gap >= this.CLEAR_MARGIN_THRESHOLD);
                const isClearByStrongOcr = (top1.ocrScore || 0) >= 0.62 && (!top2 || (ocrGap >= 0.06 && gap >= 0.015));

                if (isClearVisualOrHybrid || isClearByStrongOcr) {
                    const viaOcr = (top1.ocrScore || 0) >= 0.40;
                    return {
                        status: 'matched',
                        reviewReason: '',
                        confidenceLabel: viaOcr && (top1.visScore || 0) < this.CLEAR_SCORE_THRESHOLD
                            ? 'Khớp hình + chữ bao bì'
                            : 'Khớp rõ ràng',
                        selectedProduct: top1.item,
                        suggestions,
                        matchMetrics: metrics
                    };
                }

                const reviewReason = top1.score < this.CLEAR_SCORE_THRESHOLD ? 'below_threshold' : 'ambiguous_candidates';
                const confidenceLabel = top1.score >= this.PROBABLE_SCORE_THRESHOLD ? 'Có khả năng khớp' : 'Cần xác nhận';
                return {
                    status: 'needs_review',
                    reviewReason,
                    confidenceLabel,
                    selectedProduct: null,
                    suggestions,
                    matchMetrics: metrics
                };
            },

            async processSingleQueueItem(qItem, refInfo, runToken) {
                let img;
                let queryFeat;
                try {
                    img = await this.loadImageElement(qItem.previewUrl, false);
                    if (this.isCancelled || runToken !== this.runToken) return;
                    queryFeat = this.computeFeaturesFromImage(img, true, Boolean(qItem.skipBgCrop));
                } catch (err) {
                    if (this.isCancelled || runToken !== this.runToken) return;
                    qItem.status = 'error';
                    qItem.errorType = 'load';
                    qItem.errorMessage = 'Lỗi tải ảnh (không đọc được tệp ảnh trên trình duyệt).';
                    return;
                }

                try {
                    const visualMap = new Map();
                    const visualScored = [];
                    let bestAngleHint = 0;

                    if (refInfo.readyPool.length > 0) {
                        for (let i = 0; i < refInfo.readyPool.length; i++) {
                            const ref = refInfo.readyPool[i];
                            const res = this.compareFeaturesDetailed(queryFeat, ref.feat);
                            const key = String(ref.item.product_code || '') || this.stripDiacritics(ref.item.product_name || '') || ref.url;
                            const entry = { item: ref.item, url: ref.url, visScore: res.score, ocrScore: 0, score: res.score, angle: res.angle };
                            visualScored.push(entry);
                            if (!visualMap.has(key) || res.score > visualMap.get(key).visScore) {
                                visualMap.set(key, entry);
                            }
                        }
                        visualScored.sort((a, b) => b.visScore - a.visScore);
                        bestAngleHint = visualScored[0]?.angle || 0;
                    }

                    const visTop1 = visualScored[0]?.visScore || 0;
                    const visTop2 = visualScored[1]?.visScore || 0;
                    const visGap = visualScored.length > 1 ? (visTop1 - visTop2) : 1;
                    const ultraClearVisual = refInfo.readyPool.length > 0 && visTop1 >= 0.80 && visGap >= 0.06;

                    if (ultraClearVisual) {
                        const classified = this.classifyTopCandidates(visualScored, refInfo);
                        if (this.isCancelled || runToken !== this.runToken) return;
                        Object.assign(qItem, classified);
                        return;
                    }

                    // Nếu hình ảnh chưa đủ tách bạch (lệch góc xoay, lóa đèn, nền gạch) hoặc không có ref ảnh -> chạy OCR đa hướng + phóng to + tách chữ trắng và hợp nhất điểm
                    qItem.ocrPending = true;
                    const ocrOutcome = await this.enqueueSmartOcrRecognition(img, queryFeat.fgBox || null, bestAngleHint, runToken, Boolean(qItem.forceUpscale));
                    qItem.ocrPending = false;
                    if (this.isCancelled || runToken !== this.runToken) return;

                    let finalCandidates = visualScored;
                    let ocrMeta = null;

                    if (ocrOutcome) {
                        qItem.ocrAttempted = true;
                        qItem.ocrText = ocrOutcome.text || '';
                        qItem.ocrBrandTags = ocrOutcome.tags || [];
                        const topTag = qItem.ocrBrandTags[0];
                        if (topTag && !String(qItem.searchQuery || '').trim()) {
                            const topVisHay = visualScored.slice(0, 5).map((v) => this.stripDiacritics(`${v.item?.brand || ''} ${v.item?.product_name || ''}`)).join(' ');
                            if (topTag.isBrand || visTop1 < 0.56 || topVisHay.includes(topTag.query)) {
                                qItem.searchQuery = topTag.query;
                            }
                        }
                        ocrMeta = ocrOutcome.catalogResult;

                        const mergedMap = new Map();
                        visualMap.forEach((vEntry, key) => {
                            mergedMap.set(key, { ...vEntry });
                        });

                        if (ocrMeta && Array.isArray(ocrMeta.topMatches)) {
                            ocrMeta.topMatches.forEach((m) => {
                                const key = String(m.item.product_code || '') || this.stripDiacritics(m.item.product_name || '');
                                const existing = mergedMap.get(key);
                                if (existing) {
                                    existing.ocrScore = m.ocrScore;
                                } else {
                                    mergedMap.set(key, {
                                        item: m.item,
                                        url: this.resolveCatalogImage(m.item),
                                        visScore: 0,
                                        ocrScore: m.ocrScore,
                                        score: m.ocrScore
                                    });
                                }
                            });
                        }

                        const bestOcrOverall = ocrMeta?.bestOcrScore || 0;
                        finalCandidates = Array.from(mergedMap.values()).map((c) => {
                            const v = c.visScore || 0;
                            const t = c.ocrScore || 0;
                            let combined = v;
                            if (t >= 0.28) {
                                const baseFuse = v > 0 ? (0.42 * v + 0.58 * t) : t;
                                const strongOcrBoost = t >= 0.62 ? (v > 0 ? 0.28 * v + 0.72 * t : t) : 0;
                                const synergyBoost = (v >= 0.58 && t >= 0.30) ? Math.min(0.95, 0.72 * v + 0.34 * t) : 0;
                                combined = Math.max(baseFuse, strongOcrBoost, synergyBoost);
                            } else if (bestOcrOverall >= 0.52) {
                                combined = v * 0.85;
                            }
                            return { ...c, score: Math.max(0, Math.min(1, combined)) };
                        });
                        finalCandidates.sort((a, b) => b.score - a.score);
                    }

                    const classified = this.classifyTopCandidates(finalCandidates, refInfo, ocrMeta);
                    if (this.isCancelled || runToken !== this.runToken) return;
                    Object.assign(qItem, classified);
                } catch (err) {
                    qItem.ocrPending = false;
                    if (this.isCancelled || runToken !== this.runToken) return;
                    qItem.status = 'error';
                    qItem.errorType = 'compare';
                    qItem.errorMessage = 'Không thể so sánh ảnh.';
                }
            },

            scheduleAutoOcr(qItem, runToken) {
                if (!qItem || !qItem.previewUrl || qItem.ocrAttempted || qItem.ocrPending) return;
                // Chạy nền nhẹ để không chặn luồng quét CV hoặc hiển thị thẻ
                this.runOcrForItem(qItem.id, { silent: true, runToken }).catch(() => {});
            },

            ensureTesseractLoaded() {
                if (typeof window !== 'undefined' && window.Tesseract && typeof window.Tesseract.createWorker === 'function') {
                    return Promise.resolve(window.Tesseract);
                }
                if (this.tesseractLoadPromise) return this.tesseractLoadPromise;
                this.tesseractLoadPromise = new Promise((resolve) => {
                    if (typeof document === 'undefined') { resolve(null); return; }
                    const existing = document.getElementById('ava-tesseract-cdn');
                    if (existing) {
                        existing.addEventListener('load', () => resolve(window.Tesseract || null));
                        existing.addEventListener('error', () => resolve(null));
                        return;
                    }
                    const s = document.createElement('script');
                    s.id = 'ava-tesseract-cdn';
                    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
                    s.async = true;
                    const timer = setTimeout(() => resolve(null), 12000);
                    s.onload = () => { clearTimeout(timer); resolve(window.Tesseract || null); };
                    s.onerror = () => { clearTimeout(timer); resolve(null); };
                    document.head.appendChild(s);
                });
                return this.tesseractLoadPromise;
            },

            async getOcrWorker() {
                if (this.ocrWorkerPromise) return this.ocrWorkerPromise;
                this.ocrWorkerPromise = (async () => {
                    const T = await this.ensureTesseractLoaded();
                    if (!T) return null;
                    let worker = null;
                    try {
                        // Dùng bộ 'eng' làm mặc định: tải nhanh hơn ~4x, đọc sắc nét chữ in/logo (Mamamy, Gerber, Yan Nest) mà không tự suy diễn dấu tiếng Việt sai lệch trên nếp gấp bao bì
                        worker = await T.createWorker('eng', 1, {});
                    } catch (_) {
                        try {
                            worker = await T.createWorker('vie+eng', 1, {});
                        } catch (_) {
                            this.ocrWorkerPromise = null;
                            return null;
                        }
                    }
                    this.ocrCurrentPsm = null;
                    await this.setOcrPsm(worker, 'sparse');
                    return worker;
                })();
                return this.ocrWorkerPromise;
            },

            async setOcrPsm(worker, mode = 'sparse') {
                if (!worker || typeof worker.setParameters !== 'function') return;
                const T = (typeof window !== 'undefined' && window.Tesseract) ? window.Tesseract : null;
                const targetPsm = mode === 'block'
                    ? (T?.PSM?.SINGLE_BLOCK ?? 6)
                    : (T?.PSM?.SPARSE_TEXT ?? 11);
                if (this.ocrCurrentPsm === targetPsm) return;
                try {
                    await worker.setParameters({ tessedit_pageseg_mode: targetPsm });
                    this.ocrCurrentPsm = targetPsm;
                } catch (_) {}
            },

            async terminateOcrWorker() {
                if (!this.ocrWorkerPromise) return;
                try {
                    const w = await this.ocrWorkerPromise;
                    if (w && typeof w.terminate === 'function') await w.terminate();
                } catch (_) {}
                this.ocrWorkerPromise = null;
                this.ocrCurrentPsm = null;
            },

            preprocessCanvasForOcr(img, fgBox = null, angleDeg = 0, mode = 'gray', targetPx = 1440, subRect = null) {
                const iw = img.naturalWidth || img.width || 300;
                const ih = img.naturalHeight || img.height || 300;
                const baseSx = fgBox ? fgBox.sx : 0;
                const baseSy = fgBox ? fgBox.sy : 0;
                const baseSw = fgBox ? fgBox.sw : iw;
                const baseSh = fgBox ? fgBox.sh : ih;

                const sx = subRect ? Math.max(0, baseSx + Math.round(baseSw * subRect.rx)) : baseSx;
                const sy = subRect ? Math.max(0, baseSy + Math.round(baseSh * subRect.ry)) : baseSy;
                const sw = subRect ? Math.max(24, Math.round(baseSw * subRect.rw)) : baseSw;
                const sh = subRect ? Math.max(24, Math.round(baseSh * subRect.rh)) : baseSh;

                const longSide = Math.max(sw, sh);
                const desiredTarget = mode === 'adapt_white'
                    ? Math.min(1320, Math.max(960, targetPx || 1280))
                    : Math.max(1100, targetPx || 1440);
                const scale = Math.max(1, Math.min(3.5, desiredTarget / Math.max(1, longSide)));
                const baseW = Math.max(32, Math.round(sw * scale));
                const baseH = Math.max(32, Math.round(sh * scale));
                const rotatedSideways = (angleDeg === 90 || angleDeg === 270);
                const cw = rotatedSideways ? baseH : baseW;
                const ch = rotatedSideways ? baseW : baseH;

                const canvas = document.createElement('canvas');
                canvas.width = cw;
                canvas.height = ch;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, cw, ch);
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                if (angleDeg) {
                    ctx.save();
                    ctx.translate(cw / 2, ch / 2);
                    ctx.rotate((angleDeg * Math.PI) / 180);
                    ctx.drawImage(img, sx, sy, sw, sh, -baseW / 2, -baseH / 2, baseW, baseH);
                    ctx.restore();
                } else {
                    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
                }
                try {
                    const imgData = ctx.getImageData(0, 0, cw, ch);
                    const d = imgData.data;
                    const totalPx = cw * ch;

                    if (mode === 'adapt_white') {
                        // Tách chữ sáng trên nền màu cục bộ bằng tích phân 2D: giữ nền kem/trắng xung quanh luôn sạch #FFFFFF
                        const lum = new Uint8Array(totalPx);
                        const integ = new Int32Array((cw + 1) * (ch + 1));
                        for (let y = 0; y < ch; y++) {
                            let rowAcc = 0;
                            const rowOff = y * cw;
                            const curOff = (y + 1) * (cw + 1);
                            const prevOff = y * (cw + 1);
                            for (let x = 0; x < cw; x++) {
                                const p = (rowOff + x) * 4;
                                const l = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
                                lum[rowOff + x] = l;
                                rowAcc += l;
                                integ[curOff + x + 1] = integ[prevOff + x + 1] + rowAcc;
                            }
                        }
                        const rad = Math.max(12, Math.min(36, Math.round(Math.min(cw, ch) * 0.04)));
                        const delta = 13;
                        for (let y = 0; y < ch; y++) {
                            const y0 = Math.max(0, y - rad);
                            const y1 = Math.min(ch - 1, y + rad);
                            const i0 = y0 * (cw + 1);
                            const i1 = (y1 + 1) * (cw + 1);
                            for (let x = 0; x < cw; x++) {
                                const x0 = Math.max(0, x - rad);
                                const x1 = Math.min(cw - 1, x + rad);
                                const area = (x1 - x0 + 1) * (y1 - y0 + 1);
                                const mean = (integ[i1 + x1 + 1] - integ[i0 + x1 + 1] - integ[i1 + x0] + integ[i0 + x0]) / area;
                                const idxPx = y * cw + x;
                                const diff = lum[idxPx] - mean;
                                const v = diff > delta ? Math.max(0, Math.min(255, Math.round(255 - (diff - delta) * 6.0))) : 255;
                                d[idxPx * 4] = d[idxPx * 4 + 1] = d[idxPx * 4 + 2] = v;
                            }
                        }
                        ctx.putImageData(imgData, 0, 0);
                        return canvas;
                    }

                    const hist = new Uint32Array(256);
                    const vals = new Uint8Array(totalPx);
                    if (mode === 'white') {
                        for (let i = 0; i < totalPx; i++) {
                            const r = d[i * 4];
                            const g = d[i * 4 + 1];
                            const b = d[i * 4 + 2];
                            const mn = Math.min(r, g, b);
                            const mx = Math.max(r, g, b);
                            const whiteness = Math.max(0, Math.min(255, Math.round(mn - 0.35 * (mx - mn))));
                            const inv = 255 - whiteness;
                            vals[i] = inv;
                            hist[inv]++;
                        }
                    } else {
                        for (let i = 0; i < totalPx; i++) {
                            const l = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
                            vals[i] = l;
                            hist[l]++;
                        }
                    }
                    const lowTarget = Math.floor(totalPx * 0.02);
                    const highTarget = Math.ceil(totalPx * (mode === 'white' ? 0.78 : 0.98));
                    let acc = 0, pLow = 0, pHigh = 255;
                    for (let b = 0; b < 256; b++) {
                        acc += hist[b];
                        if (acc >= lowTarget) { pLow = b; break; }
                    }
                    acc = 0;
                    for (let b = 0; b < 256; b++) {
                        acc += hist[b];
                        if (acc >= highTarget) { pHigh = b; break; }
                    }
                    const range = Math.max(16, pHigh - pLow);
                    for (let i = 0; i < totalPx; i++) {
                        const v = Math.min(255, Math.max(0, Math.round(((vals[i] - pLow) / range) * 255)));
                        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
                    }
                    ctx.putImageData(imgData, 0, 0);
                } catch (_) {}
                return canvas;
            },

            levenshteinDist(a, b, maxAllowed = 2) {
                if (Math.abs(a.length - b.length) > maxAllowed) return maxAllowed + 1;
                const m = a.length, n = b.length;
                const dp = new Array(n + 1);
                for (let j = 0; j <= n; j++) dp[j] = j;
                for (let i = 1; i <= m; i++) {
                    let prev = dp[0];
                    dp[0] = i;
                    let rowMin = dp[0];
                    for (let j = 1; j <= n; j++) {
                        const temp = dp[j];
                        if (a[i - 1] === b[j - 1]) dp[j] = prev;
                        else dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
                        prev = temp;
                        if (dp[j] < rowMin) rowMin = dp[j];
                    }
                    if (rowMin > maxAllowed) return maxAllowed + 1;
                }
                return dp[n];
            },

            getCatalogBrandDictionary() {
                const catalog = this.getCatalogItems();
                if (this.ocrBrandDict && this.ocrBrandDictSize === catalog.length) {
                    return this.ocrBrandDict;
                }
                const stopWords = new Set([
                    'khong', 'ngau', 'nhien', 'thang', 'tuoi', 'huong', 'duong', 'chong', 'khuan',
                    'trang', 'combo', 'chinh', 'organic', 'vitamin', 'baby', 'kids', 'gold', 'extra',
                    'soft', 'fresh', 'super', 'ultra', 'clean', 'natural', 'junior', 'classic', 'small',
                    'large', 'medium', 'family', 'pack', 'multi', 'mieng', 'thung', 'tui', 'giay', 'uot',
                    'trong', 'thong', 'nhong', 'choang', 'phong', 'cuong', 'nhung', 'thoang', 'luong',
                    'nguoi', 'cung', 'dung', 'duoc', 'sach', 'nhe', 'mong', 'sieu', 'tuyet', 'chuan',
                    'nuoc', 'chat', 'lieu', 'loai', 'phan', 'tinh', 'thien', 'nhien', 'muot', 'tham',
                    'dang', 'tinh', 'chat', 'hang', 'cong', 'dung', 'kich', 'thuoc', 'mau', 'sac'
                ]);
                const entryMap = new Map();
                const addEntry = (rawLabel, query, isBrand) => {
                    const norm = this.stripDiacritics(rawLabel).replace(/[^a-z0-9]/g, '');
                    if (!norm || norm.length < 4 || stopWords.has(norm)) return;
                    const key = `${isBrand ? 'B' : 'K'}:${norm}`;
                    if (!entryMap.has(key)) {
                        entryMap.set(key, {
                            label: rawLabel.trim(),
                            query: this.stripDiacritics(query).replace(/['’]/g, '').trim(),
                            norm,
                            isBrand,
                            count: 1
                        });
                    } else {
                        entryMap.get(key).count++;
                    }
                };

                for (const it of catalog) {
                    const brand = String(it.brand || '').trim();
                    if (brand) {
                        const cleanQ = this.stripDiacritics(brand).replace(/['’]/g, '').split(/\s+/)[0] || brand;
                        addEntry(brand, this.stripDiacritics(brand).replace(/[^a-z0-9\s]/g, '').trim() || cleanQ, true);
                    }
                    const nameNorm = this.stripDiacritics(it.product_name || '').replace(/['’]/g, '');
                    const words = nameNorm.split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !/^\d+$/.test(w));
                    for (const w of words) {
                        if (!stopWords.has(w)) {
                            addEntry(w.charAt(0).toUpperCase() + w.slice(1), w, false);
                        }
                    }
                }

                // Giữ tên hãng & từ khóa dòng sản phẩm đặc trưng (loại bỏ từ quá chung > 18% kho)
                const maxLineFreq = Math.max(30, Math.floor(catalog.length * 0.18));
                const list = Array.from(entryMap.values()).filter((e) => e.isBrand || e.count <= maxLineFreq);
                this.ocrBrandDict = list;
                this.ocrBrandDictSize = catalog.length;
                return list;
            },

            extractBrandAndKeywordsFromOcr(ocrText) {
                const rawNorm = this.stripDiacritics(ocrText || '').replace(/['’]/g, '');
                if (!rawNorm) return [];
                const words = rawNorm.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !/^\d+$/.test(w));
                if (words.length === 0) return [];

                const tokens = new Set(words);
                for (let i = 0; i < words.length - 1; i++) {
                    tokens.add(words[i] + words[i + 1]);
                }

                const dict = this.getCatalogBrandDictionary();
                const hits = [];
                const seenQuery = new Set();

                for (const entry of dict) {
                    let bestScore = 0;
                    for (const tok of tokens) {
                        if (tok === entry.norm) {
                            bestScore = Math.max(bestScore, 1.0);
                            break;
                        }
                        if (tok.length >= 6 && entry.norm.length >= 6 && (entry.norm.includes(tok) || tok.includes(entry.norm))) {
                            bestScore = Math.max(bestScore, 0.90);
                        } else if (entry.isBrand && tok.length >= 5 && entry.norm.length >= 5) {
                            // Cho phép sai số 1-2 ký tự (vd: MaMaWy / mamawny -> Mamamy) CHỈ cho tên hãng sản phẩm
                            const maxD = Math.min(tok.length, entry.norm.length) >= 6 ? 2 : 1;
                            const dist = this.levenshteinDist(tok, entry.norm, maxD);
                            if (dist <= maxD) {
                                bestScore = Math.max(bestScore, 0.86 - dist * 0.08);
                            }
                        } else if (!entry.isBrand && tok.length >= 7 && entry.norm.length >= 7) {
                            const dist = this.levenshteinDist(tok, entry.norm, 1);
                            if (dist <= 1) {
                                bestScore = Math.max(bestScore, 0.78);
                            }
                        }
                    }
                    if (bestScore > 0) {
                        const rank = bestScore * 10 + (entry.isBrand ? 2.5 : 0) + Math.min(1.5, Math.log10(entry.count + 1));
                        hits.push({
                            label: entry.label,
                            query: entry.query,
                            count: entry.count,
                            isBrand: entry.isBrand,
                            rank
                        });
                    }
                }

                hits.sort((a, b) => b.rank - a.rank);
                const dedup = [];
                for (const h of hits) {
                    const qKey = h.query.replace(/\s+/g, '');
                    if (!seenQuery.has(qKey)) {
                        seenQuery.add(qKey);
                        dedup.push(h);
                        if (dedup.length >= 6) break;
                    }
                }
                return dedup;
            },

            tokenizeForCatalogText(raw) {
                const norm = this.stripDiacritics(raw || '').replace(/['’]/g, '');
                if (!norm) return [];
                const stop = new Set([
                    'va', 'cho', 'cua', 'tai', 'tu', 'voi', 'hop', 'goi', 'tui', 'lon', 'chai', 'lo',
                    'vi', 'be', 'tre', 'em', 'chinh', 'hang', 'giao', 'ngau', 'nhien', 'moi', 'cac', 'co', 'khong'
                ]);
                const rawWords = norm.split(/[^a-z0-9]+/).filter(Boolean);
                const out = [];
                for (const w of rawWords) {
                    if (w.length < 2 || stop.has(w)) continue;
                    out.push(w);
                    const mUnit = w.match(/^(\d+)(g|kg|ml|l)$/);
                    if (mUnit) {
                        out.push(mUnit[1]);
                    }
                }
                return out;
            },

            getCatalogTextIndex() {
                const catalog = this.getCatalogItems();
                if (this.catalogTextIndex && this.catalogTextIndexSize === catalog.length) {
                    return this.catalogTextIndex;
                }
                const docs = [];
                const dfMap = new Map();
                const inverted = new Map();
                const brandSet = new Set();

                for (let idx = 0; idx < catalog.length; idx++) {
                    const it = catalog[idx];
                    const brandTokens = new Set(this.tokenizeForCatalogText(it.brand || ''));
                    brandTokens.forEach((bt) => {
                        if (bt.length >= 3) brandSet.add(bt);
                    });
                    const nameTokens = this.tokenizeForCatalogText(`${it.brand || ''} ${it.product_name || ''} ${it.sub_category || ''}`);
                    const uniqTokens = new Set(nameTokens);
                    // Thêm từ ghép liền (vd: yannest, toyen) cho tên brand/sản phẩm 2 từ
                    const wordsArr = Array.from(uniqTokens);
                    for (let j = 0; j < nameTokens.length - 1; j++) {
                        if (nameTokens[j].length >= 2 && nameTokens[j + 1].length >= 2) {
                            uniqTokens.add(nameTokens[j] + nameTokens[j + 1]);
                        }
                    }
                    uniqTokens.forEach((tok) => {
                        dfMap.set(tok, (dfMap.get(tok) || 0) + 1);
                        if (!inverted.has(tok)) inverted.set(tok, []);
                        inverted.get(tok).push(idx);
                    });
                    docs.push({
                        idx,
                        item: it,
                        tokens: uniqTokens,
                        wordSet: new Set(wordsArr),
                        brandTokens,
                        wordsArr
                    });
                }

                const N = Math.max(1, catalog.length);
                const idfMap = new Map();
                const vocab = [];
                dfMap.forEach((df, tok) => {
                    const idf = Math.log(1 + N / (1 + df));
                    idfMap.set(tok, idf);
                    if (tok.length >= 4) vocab.push(tok);
                });

                docs.forEach((doc) => {
                    let totalW = 0;
                    doc.wordsArr.forEach((tok) => {
                        if (tok.length <= 18) {
                            const w = idfMap.get(tok) || 1;
                            totalW += /^\d+$/.test(tok) ? w * 0.5 : w;
                        }
                    });
                    doc.normDenominator = Math.max(5.0, totalW * 0.92);
                });

                this.catalogTextIndex = { docs, idfMap, inverted, vocab, brandSet };
                this.catalogTextIndexSize = catalog.length;
                return this.catalogTextIndex;
            },

            scoreOcrAgainstCatalog(ocrText) {
                const index = this.getCatalogTextIndex();
                const words = this.tokenizeForCatalogText(ocrText || '');
                if (words.length === 0 || index.docs.length === 0) {
                    return { topMatches: [], bestOcrScore: 0, matchedWordCount: 0, matchedBrandCount: 0 };
                }

                const queryWeights = new Map();
                const addQueryTok = (tok, weight) => {
                    if (!tok || tok.length < 2) return;
                    const prev = queryWeights.get(tok) || 0;
                    if (weight > prev) queryWeights.set(tok, weight);
                };

                for (let i = 0; i < words.length; i++) {
                    const w = words[i];
                    addQueryTok(w, 1.0);
                    if (i < words.length - 1) {
                        addQueryTok(w + words[i + 1], 0.95);
                    }
                    const synList = this.OCR_SYNONYM_MAP[w];
                    if (synList) {
                        synList.forEach((s) => addQueryTok(s, 0.88));
                    }
                    // Fuzzy sửa lỗi nhận diện chữ 1-2 ký tự cho từ >= 5 chữ cái (ưu tiên sửa logo hãng 2 ký tự vd: MaMaWy/mamawny -> mamamy)
                    if (w.length >= 5 && !index.idfMap.has(w) && !/^\d+$/.test(w)) {
                        let bestVocab = null;
                        let bestDist = 99;
                        for (let vi = 0; vi < index.vocab.length; vi++) {
                            const cand = index.vocab[vi];
                            const isBrandCand = index.brandSet.has(cand);
                            const maxD = (isBrandCand && Math.min(w.length, cand.length) >= 6) || w.length >= 8 ? 2 : 1;
                            if (Math.abs(cand.length - w.length) > maxD) continue;
                            const dist = this.levenshteinDist(w, cand, maxD);
                            if (dist <= maxD && dist < bestDist) {
                                bestDist = dist;
                                bestVocab = cand;
                                if (dist === 1 && isBrandCand) break;
                            }
                        }
                        if (bestVocab) {
                            addQueryTok(bestVocab, bestDist === 1 ? 0.88 : 0.74);
                        }
                    }
                }

                const docScores = new Map();
                const docHitCount = new Map();
                const docBrandHits = new Map();
                let matchedWordCount = 0;
                let matchedBrandCount = 0;

                queryWeights.forEach((qWeight, tok) => {
                    const posting = index.inverted.get(tok);
                    if (!posting) return;
                    matchedWordCount++;
                    if (index.brandSet.has(tok)) matchedBrandCount++;
                    const idf = index.idfMap.get(tok) || 1;
                    const contrib = idf * qWeight;
                    for (let i = 0; i < posting.length; i++) {
                        const docIdx = posting[i];
                        const isUnigram = index.docs[docIdx].wordSet.has(tok);
                        docScores.set(docIdx, (docScores.get(docIdx) || 0) + contrib * (isUnigram ? 1 : 0.22));
                        docHitCount.set(docIdx, (docHitCount.get(docIdx) || 0) + 1);
                        if (index.docs[docIdx].brandTokens.has(tok)) {
                            docBrandHits.set(docIdx, (docBrandHits.get(docIdx) || 0) + 1);
                        }
                    }
                });

                let maxRawSum = 0;
                docScores.forEach((rawSum, docIdx) => {
                    const hits = docHitCount.get(docIdx) || 0;
                    const brandHits = docBrandHits.get(docIdx) || 0;
                    if (hits < 2 && brandHits === 0 && rawSum < 4.2) return;
                    if (rawSum > maxRawSum) maxRawSum = rawSum;
                });

                const ranked = [];
                docScores.forEach((rawSum, docIdx) => {
                    const doc = index.docs[docIdx];
                    const hits = docHitCount.get(docIdx) || 0;
                    const brandHits = docBrandHits.get(docIdx) || 0;
                    if (hits < 2 && brandHits === 0 && rawSum < 4.2) return;
                    let docCov = rawSum / doc.normDenominator;
                    if (brandHits > 0) docCov += 0.05;
                    if (hits >= 4) docCov += 0.04;
                    else if (hits >= 3) docCov += 0.02;
                    const cappedCov = docCov <= 0.90
                        ? Math.max(0, docCov)
                        : Math.min(0.99, 0.90 + 0.09 * (1 - Math.exp(-(docCov - 0.90) * 2.5)));
                    const relRecall = maxRawSum > 0 ? (rawSum / maxRawSum) : 1;
                    const ocrScore = Math.max(0, Math.min(0.99, cappedCov * (0.72 + 0.28 * relRecall)));
                    ranked.push({ item: doc.item, ocrScore, hits, brandHits });
                });

                ranked.sort((a, b) => b.ocrScore - a.ocrScore);
                return {
                    topMatches: ranked.slice(0, 30),
                    bestOcrScore: ranked[0]?.ocrScore || 0,
                    matchedWordCount,
                    matchedBrandCount
                };
            },

            async runSmartOcrOnImage(img, fgBox = null, preferredAngle = 0, runToken = null, forceUpscale = false) {
                const worker = await this.getOcrWorker();
                if (!worker) return null;

                const targetPx = forceUpscale ? 1800 : 1440;
                const anglesToTry = [];
                if (preferredAngle && [0, 90, 180, 270].includes(preferredAngle)) anglesToTry.push(preferredAngle);
                [0, 270, 90, 180].forEach((a) => {
                    if (!anglesToTry.includes(a)) anglesToTry.push(a);
                });

                const recognizePass = async (angle, mode, subRect = null, psm = 'sparse') => {
                    await this.setOcrPsm(worker, psm);
                    const prep = this.preprocessCanvasForOcr(img, fgBox, angle, mode, targetPx, subRect);
                    try {
                        const res = await worker.recognize(prep);
                        return String(res?.data?.text || '').trim();
                    } finally {
                        prep.width = 0;
                        prep.height = 0;
                    }
                };

                const evalCombinedText = (text) => {
                    const catalogResult = this.scoreOcrAgainstCatalog(text);
                    const tags = this.extractBrandAndKeywordsFromOcr(text);
                    const top1 = catalogResult.topMatches[0]?.ocrScore || 0;
                    const top2 = catalogResult.topMatches[1]?.ocrScore || 0;
                    const gap = catalogResult.topMatches.length > 1 ? (top1 - top2) : top1;
                    const quality = (catalogResult.bestOcrScore * 10) + gap * 4 + catalogResult.matchedBrandCount * 2.5 + catalogResult.matchedWordCount * 0.5 + tags.filter((t) => t.isBrand).length * 2 + tags.length;
                    return { text, tags, catalogResult, gap, quality };
                };

                let bestOutcome = { text: '', tags: [], catalogResult: null, gap: 0, quality: -1, angle: 0 };
                let bestGrayAngle = anglesToTry[0];

                for (let ai = 0; ai < anglesToTry.length; ai++) {
                    if (runToken !== null && (this.isCancelled || runToken !== this.runToken)) break;
                    const angle = anglesToTry[ai];
                    const grayText = await recognizePass(angle, 'gray', null, 'sparse');
                    const ev = evalCombinedText(grayText);
                    if (ev.quality > bestOutcome.quality) {
                        bestOutcome = { ...ev, angle };
                        bestGrayAngle = angle;
                    }
                    // Nếu hướng này đọc rõ hoàn toàn (vượt ngưỡng và bỏ xa ứng viên #2 >= 0.10) -> dừng sớm
                    if (ev.catalogResult.bestOcrScore >= 0.72 && ev.gap >= 0.10 && ev.catalogResult.matchedWordCount >= 3) {
                        return bestOutcome;
                    }
                    // Nếu hướng này đã bắt được thương hiệu hoặc >= 2 từ khóa, đọc thêm lớp chữ trắng cục bộ + lớp chữ trắng toàn khung
                    if (ev.catalogResult.matchedBrandCount >= 1 || ev.catalogResult.matchedWordCount >= 2 || forceUpscale) {
                        if (runToken !== null && (this.isCancelled || runToken !== this.runToken)) break;
                        const awText = await recognizePass(angle, 'adapt_white', null, 'block');
                        const wText = (!awText || awText.length < 12) ? await recognizePass(angle, 'white', null, 'sparse') : '';
                        const merged = [grayText, awText, wText].filter(Boolean).join('\n').trim();
                        if (merged && merged !== grayText) {
                            const mergedEv = evalCombinedText(merged);
                            if (mergedEv.quality > bestOutcome.quality) {
                                bestOutcome = { ...mergedEv, angle };
                            }
                            if (mergedEv.catalogResult.bestOcrScore >= 0.68 && (mergedEv.gap >= 0.08 || mergedEv.catalogResult.matchedWordCount >= 4)) {
                                return bestOutcome;
                            }
                        }
                    }
                }

                // Giai đoạn 2: Zoom sâu vào vùng trung tâm bao bì (nơi đặt logo hãng lớn như Mamamy, Huggies, Gerber...) bằng chế độ BLOCK & tách chữ sáng cục bộ
                if ((bestOutcome.catalogResult?.bestOcrScore || 0) < 0.66 || (bestOutcome.catalogResult?.matchedBrandCount || 0) === 0) {
                    const centerRect = { rx: 0.12, ry: 0.14, rw: 0.76, rh: 0.72 };
                    const focusAngles = [bestGrayAngle, 0, 270].filter((v, idx, arr) => arr.indexOf(v) === idx).slice(0, 2);
                    for (let fi = 0; fi < focusAngles.length; fi++) {
                        if (runToken !== null && (this.isCancelled || runToken !== this.runToken)) break;
                        const ang = focusAngles[fi];
                        const cGray = await recognizePass(ang, 'gray', centerRect, 'block');
                        const cAdapt = await recognizePass(ang, 'adapt_white', centerRect, 'sparse');
                        const cAdaptBlk = (!cAdapt || cAdapt.length < 10) ? await recognizePass(ang, 'adapt_white', centerRect, 'block') : '';
                        const baseText = bestOutcome.angle === ang && bestOutcome.text ? bestOutcome.text : '';
                        const merged = [baseText, cGray, cAdapt, cAdaptBlk].filter(Boolean).join('\n').trim();
                        if (!merged) continue;
                        const ev = evalCombinedText(merged);
                        if (ev.quality > bestOutcome.quality) {
                            bestOutcome = { ...ev, angle: ang };
                        }
                        if (ev.catalogResult.bestOcrScore >= 0.70 && (ev.gap >= 0.08 || ev.catalogResult.matchedBrandCount >= 1)) break;
                    }
                }

                // Fallback lớp white toàn khung nếu vẫn yếu (vd: chữ trắng trên nền màu nhạt)
                if ((bestOutcome.catalogResult?.bestOcrScore || 0) < 0.55) {
                    const whiteTryAngles = [bestGrayAngle, 0, 270].filter((v, idx, arr) => arr.indexOf(v) === idx).slice(0, 2);
                    for (let wi = 0; wi < whiteTryAngles.length; wi++) {
                        if (runToken !== null && (this.isCancelled || runToken !== this.runToken)) break;
                        const ang = whiteTryAngles[wi];
                        const whiteText = await recognizePass(ang, 'white', null, 'sparse');
                        if (!whiteText) continue;
                        const merged = bestOutcome.text ? `${bestOutcome.text}\n${whiteText}`.trim() : whiteText;
                        const ev = evalCombinedText(merged);
                        if (ev.quality > bestOutcome.quality) {
                            bestOutcome = { ...ev, angle: ang };
                        }
                    }
                }
                return bestOutcome;
            },

            enqueueSmartOcrRecognition(img, fgBox = null, preferredAngle = 0, runToken = null, forceUpscale = false) {
                const task = () => this.runSmartOcrOnImage(img, fgBox, preferredAngle, runToken, forceUpscale).catch(() => null);
                const p = this.ocrQueueChain.then(task, task);
                this.ocrQueueChain = p.catch(() => {});
                return p;
            },

            async runOcrForItem(id, opts = {}) {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem || !qItem.previewUrl) return [];
                if (qItem.ocrPending) return qItem.ocrBrandTags || [];

                const myToken = opts.runToken !== undefined ? opts.runToken : this.runToken;
                qItem.ocrPending = true;
                qItem.ocrAttempted = true;
                if (!opts.silent) this.render();

                try {
                    if (opts.runToken !== undefined && (this.isCancelled || myToken !== this.runToken)) return [];
                    const img = await this.loadImageElement(qItem.previewUrl, false);
                    const fgBox = qItem.skipBgCrop
                        ? { sx: 0, sy: 0, sw: img.naturalWidth || img.width, sh: img.naturalHeight || img.height, isCropped: true }
                        : this.detectCameraSubjectBox(img);
                    const outcome = await this.enqueueSmartOcrRecognition(img, fgBox, 0, opts.runToken !== undefined ? myToken : null, true);
                    if (!outcome || !this.queue.includes(qItem)) return [];
                    qItem.ocrText = outcome.text || '';
                    const tags = outcome.tags || [];
                    qItem.ocrBrandTags = tags;
                    if (tags.length > 0 && !String(qItem.searchQuery || '').trim()) {
                        const existingSuggestions = Array.isArray(qItem.suggestions) ? qItem.suggestions : [];
                        const sugHay = existingSuggestions.slice(0, 5).map((s) => this.stripDiacritics(`${s.item?.brand || ''} ${s.item?.product_name || ''}`)).join(' ');
                        if (tags[0].isBrand || existingSuggestions.length === 0 || sugHay.includes(tags[0].query)) {
                            qItem.searchQuery = tags[0].query;
                        }
                    }
                    if (outcome.catalogResult && Array.isArray(outcome.catalogResult.topMatches) && outcome.catalogResult.topMatches.length > 0) {
                        const existingSuggestions = Array.isArray(qItem.suggestions) ? qItem.suggestions : [];
                        const sugMap = new Map();
                        existingSuggestions.forEach((s) => {
                            const key = String(s.item?.product_code || '') || this.stripDiacritics(s.item?.product_name || '');
                            sugMap.set(key, { ...s });
                        });
                        outcome.catalogResult.topMatches.slice(0, 10).forEach((m) => {
                            const key = String(m.item.product_code || '') || this.stripDiacritics(m.item.product_name || '');
                            const prev = sugMap.get(key);
                            if (prev) {
                                prev.ocrScore = m.ocrScore;
                                prev.score = Number(Math.max(prev.score || 0, 0.35 * (prev.visScore || prev.score || 0) + 0.65 * m.ocrScore).toFixed(3));
                            } else {
                                sugMap.set(key, {
                                    item: m.item,
                                    url: this.resolveCatalogImage(m.item),
                                    score: Number(m.ocrScore.toFixed(3)),
                                    visScore: 0,
                                    ocrScore: Number(m.ocrScore.toFixed(3))
                                });
                            }
                        });
                        qItem.suggestions = Array.from(sugMap.values()).sort((a, b) => b.score - a.score).slice(0, 6);
                    }
                    if (!opts.silent && tags.length === 0) {
                        Utils.showToast('Chưa đọc rõ chữ thương hiệu trên ảnh — anh gõ từ khóa vào ô tìm kiếm nhé.');
                    } else if (!opts.silent && tags.length > 0) {
                        Utils.showToast(`Đã nhận diện chữ: ${tags.map((t) => t.label).slice(0, 3).join(', ')}`);
                    }
                    return tags;
                } catch (_) {
                    return [];
                } finally {
                    qItem.ocrPending = false;
                    if (this.queue.includes(qItem)) {
                        this.render();
                    }
                }
            },

            applyOcrTagFilter(id, queryVal) {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem) return;
                qItem.searchQuery = queryVal || '';
                const inputEl = document.getElementById(`imgm-search-input-${id}`);
                if (inputEl) inputEl.value = qItem.searchQuery;
                const listEl = document.getElementById(`imgm-search-list-${id}`);
                if (listEl) listEl.innerHTML = this.buildCatalogSearchResultsHtml(qItem);
            },

            async startBatch() {
                const pending = this.queue.filter((q) => q.status === 'queued');
                if (pending.length === 0) {
                    Utils.showToast('Không có ảnh đang chờ đối chiếu.');
                    return;
                }
                if (this.isRunning) return;

                const myToken = ++this.runToken;
                this.isRunning = true;
                this.isCancelled = false;
                this.corsBlockedNotice = '';
                this.statusMessage = 'Đang kiểm tra dữ liệu ảnh tham chiếu...';
                this.render();

                const refInfo = await this.prepareReferenceIndex(myToken);
                if (this.isCancelled || myToken !== this.runToken) {
                    this.isRunning = false;
                    this.render();
                    return;
                }

                if (refInfo.corsFailed > 0 && refInfo.readyPool.length === 0) {
                    this.corsBlockedNotice = `Nguồn ảnh tham chiếu hiện bị chặn CORS khi đọc pixel trên trình duyệt (${refInfo.corsFailed} ảnh kiểm tra đầu tiên). Các ảnh đã chuyển sang nhóm "Cần chọn lại" để anh tìm & chọn trực tiếp từ danh mục ${refInfo.catalogCount.toLocaleString('vi-VN')} SP.`;
                } else if (refInfo.corsFailed > 0) {
                    this.corsBlockedNotice = `Đã đối chiếu trên ${refInfo.readyPool.length.toLocaleString('vi-VN')} ảnh tham chiếu khả dụng (bỏ qua ${refInfo.corsFailed} ảnh CDN hạn chế CORS).`;
                } else {
                    this.corsBlockedNotice = '';
                }

                let completedInRun = 0;
                const workerCount = Math.min(this.concurrency, Math.max(1, pending.length));

                const claimNextQueued = () => {
                    const next = this.queue.find((q) => q.status === 'queued');
                    if (!next) return null;
                    next.status = 'processing';
                    return next;
                };

                const workers = [];
                for (let w = 0; w < workerCount; w++) {
                    workers.push((async () => {
                        while (!this.isCancelled && myToken === this.runToken) {
                            const target = claimNextQueued();
                            if (!target) break;

                            const remaining = this.queue.filter((q) => q.status === 'queued' || q.status === 'processing').length;
                            const totalDynamic = completedInRun + remaining;
                            this.statusMessage = `Đang xử lý ảnh ${Math.min(completedInRun + 1, Math.max(1, totalDynamic))}/${Math.max(1, totalDynamic)}...`;
                            this.render();
                            await new Promise((r) => setTimeout(r, 0));

                            await this.processSingleQueueItem(target, refInfo, myToken);
                            if (this.isCancelled || myToken !== this.runToken) {
                                if (target.status === 'processing') target.status = 'queued';
                                break;
                            }
                            completedInRun++;
                            this.render();
                            await new Promise((r) => setTimeout(r, 0));
                        }
                    })());
                }

                await Promise.all(workers);

                if (myToken === this.runToken) {
                    this.isRunning = false;
                    if (this.isCancelled) {
                        this.queue.forEach((q) => { if (q.status === 'processing') q.status = 'queued'; });
                        this.statusMessage = 'Đã hủy lô đang chạy.';
                    } else {
                        this.statusMessage = `Hoàn tất đối chiếu ${completedInRun} ảnh.`;
                    }
                    this.render();
                    if (!this.isCancelled && this.queue.some((q) => q.status === 'queued')) {
                        this.startBatch();
                    }
                }
            },

            cancelBatch() {
                if (!this.isRunning) return;
                this.isCancelled = true;
                this.runToken++;
                this.isRunning = false;
                this.queue.forEach((q) => {
                    if (q.status === 'processing') q.status = 'queued';
                });
                this.statusMessage = 'Đã hủy xử lý lô ảnh.';
                this.render();
                Utils.showToast('Đã hủy lô đối chiếu ảnh.');
            },

            retryFailed() {
                let count = 0;
                this.queue.forEach((q) => {
                    if (q.status === 'error') {
                        q.status = 'queued';
                        q.errorType = '';
                        q.errorMessage = '';
                        count++;
                    }
                });
                if (count > 0) {
                    this.render();
                    this.startBatch();
                }
            },

            resetItemForRescan(item) {
                if (!item) return;
                item.status = 'queued';
                item.errorType = '';
                item.errorMessage = '';
                item.reviewReason = '';
                item.confidenceLabel = '';
                item.matchMetrics = null;
                item.suggestions = [];
                item.selectedProduct = null;
                item.ocrPending = false;
                item.ocrAttempted = false;
                item.ocrText = '';
                item.ocrBrandTags = [];
            },

            rescanItem(id) {
                const item = this.queue.find((q) => q.id === id);
                if (!item) return;
                this.resetItemForRescan(item);
                this.render();
                if (!this.isRunning) this.startBatch();
            },

            async renderTransformedRegionBlob(img, rotDeg = 0, normRect = null, scaleBoost = 'auto') {
                const iw = img.naturalWidth || img.width || 64;
                const ih = img.naturalHeight || img.height || 64;
                const angle = ((rotDeg % 360) + 360) % 360;
                const rotatedSideways = (angle === 90 || angle === 270);
                const fullW = rotatedSideways ? ih : iw;
                const fullH = rotatedSideways ? iw : ih;

                const [nx, ny, nw, nh] = Array.isArray(normRect) ? normRect : [0, 0, 1, 1];
                const sx = Math.max(0, Math.round(nx * fullW));
                const sy = Math.max(0, Math.round(ny * fullH));
                const sw = Math.max(16, Math.min(fullW - sx, Math.round(nw * fullW)));
                const sh = Math.max(16, Math.min(fullH - sy, Math.round(nh * fullH)));

                // Bước 1: dựng canvas xoay đúng góc chuẩn trước khi cắt vùng
                const rotCanvas = document.createElement('canvas');
                rotCanvas.width = fullW;
                rotCanvas.height = fullH;
                const rCtx = rotCanvas.getContext('2d');
                rCtx.fillStyle = '#FFFFFF';
                rCtx.fillRect(0, 0, fullW, fullH);
                if (angle !== 0) {
                    rCtx.save();
                    rCtx.translate(fullW / 2, fullH / 2);
                    rCtx.rotate((angle * Math.PI) / 180);
                    rCtx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
                    rCtx.restore();
                } else {
                    rCtx.drawImage(img, 0, 0, iw, ih);
                }

                // Bước 2: scale vùng cắt theo tỷ lệ chọn (tự động phóng to vùng nhỏ lên 1280-1440px để nét chữ OCR)
                const longSide = Math.max(sw, sh);
                let sc = 1;
                if (scaleBoost === '2') {
                    sc = Math.min(2.6, Math.max(2.0, 1440 / longSide), 1800 / longSide);
                } else if (scaleBoost === '1.5') {
                    sc = Math.min(2.2, Math.max(1.5, 1320 / longSide), 1800 / longSide);
                } else {
                    sc = longSide < 1200
                        ? Math.min(2.5, Math.max(1, 1280 / longSide))
                        : Math.min(1, 1440 / longSide);
                }

                const outW = Math.max(16, Math.round(sw * sc));
                const outH = Math.max(16, Math.round(sh * sc));
                const outCanvas = document.createElement('canvas');
                outCanvas.width = outW;
                outCanvas.height = outH;
                const oCtx = outCanvas.getContext('2d');
                oCtx.fillStyle = '#FFFFFF';
                oCtx.fillRect(0, 0, outW, outH);
                oCtx.imageSmoothingEnabled = true;
                oCtx.imageSmoothingQuality = 'high';
                oCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

                rotCanvas.width = 0;
                rotCanvas.height = 0;

                const blob = await new Promise((res) => outCanvas.toBlob((b) => res(b), 'image/jpeg', 0.94));
                outCanvas.width = 0;
                outCanvas.height = 0;
                return blob;
            },

            async rotateQueueItem(id, deltaDeg = 90) {
                const item = this.queue.find((q) => q.id === id);
                if (!item || !item.previewUrl) return;
                try {
                    const img = await this.loadImageElement(item.previewUrl, false);
                    const blob = await this.renderTransformedRegionBlob(img, deltaDeg, null, item.forceUpscale ? '1.5' : 'auto');
                    if (!blob) return;
                    const newUrl = URL.createObjectURL(blob);
                    this.cleanupItemUrl(item);
                    item.file = blob;
                    item.fileSize = blob.size || item.fileSize;
                    item.previewUrl = newUrl;
                    item.ocrPreferredAngle = 0;
                    this.resetItemForRescan(item);
                    this.statusMessage = `Đã xoay ${deltaDeg}° và đang quét lại ${item.fileName}...`;
                    this.render();
                    if (!this.isRunning) this.startBatch();
                } catch (_) {
                    Utils.showToast('Không thể xoay ảnh này.');
                }
            },

            async upscaleAndRescanItem(id) {
                const item = this.queue.find((q) => q.id === id);
                if (!item || !item.previewUrl) return;
                try {
                    const img = await this.loadImageElement(item.previewUrl, false);
                    const blob = await this.renderTransformedRegionBlob(img, 0, null, '2');
                    if (blob) {
                        const newUrl = URL.createObjectURL(blob);
                        this.cleanupItemUrl(item);
                        item.file = blob;
                        item.fileSize = blob.size || item.fileSize;
                        item.previewUrl = newUrl;
                    }
                    item.forceUpscale = true;
                    this.resetItemForRescan(item);
                    this.statusMessage = `Đã phóng to (Scale 2x) và đang quét lại ${item.fileName}...`;
                    this.render();
                    if (!this.isRunning) this.startBatch();
                } catch (_) {
                    this.rescanItem(id);
                }
            },

            removeItem(id) {
                const idx = this.queue.findIndex((q) => q.id === id);
                if (idx === -1) return;
                this.cleanupItemUrl(this.queue[idx]);
                this.queue.splice(idx, 1);
                this.render();
            },

            clearQueue() {
                if (this.isRunning) this.cancelBatch();
                this.terminateOcrWorker();
                this.queue.forEach((q) => this.cleanupItemUrl(q));
                this.queue = [];
                this.corsBlockedNotice = '';
                this.statusMessage = 'Sẵn sàng đối chiếu';
                this.renderUploadErrors([]);
                this.render();
            },

            toggleManualPicker(id) {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem) return;
                qItem.editingManual = !qItem.editingManual;
                this.render();
            },

            findCatalogProduct(productCode, fallbackName = '', qItem = null) {
                const catalog = this.getCatalogItems();
                let found = null;
                if (productCode) {
                    found = catalog.find((c) => String(c.product_code || '') === String(productCode));
                }
                if (!found && fallbackName) {
                    const target = this.stripDiacritics(fallbackName);
                    found = catalog.find((c) => this.stripDiacritics(c.product_name) === target);
                }
                if (!found && qItem && Array.isArray(qItem.suggestions)) {
                    const sug = qItem.suggestions.find((s) => String(s.item.product_code || '') === String(productCode));
                    if (sug) found = sug.item;
                }
                return found;
            },

            async enqueueCatalogProduct(prod, qty = 1) {
                const useQty = Math.max(1, parseInt(qty, 10) || 1);
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.addItemToQueue === 'function') {
                    await window.AvakidsCatalog.addItemToQueue(prod, useQty);
                    return;
                }
                const rec = {
                    name: String(prod.product_name || '').trim(),
                    price: this.formatMoney(prod.sale_price || prod.original_price),
                    originalPrice: Number(prod.original_price) > Number(prod.sale_price)
                        ? this.formatMoney(prod.original_price)
                        : '',
                    promo: this.getPromoText(prod),
                    date: 'AVAKIDS',
                    quantity: useQty,
                    product_code: String(prod.product_code || '').trim(),
                    image_url: this.resolveCatalogImage(prod)
                };
                await DBManager.addProduct(rec);
                await ProductController.loadProducts();
                Utils.showToast(`Đã thêm: ${rec.name}`);
            },

            selectManualFromBtn(btn) {
                if (!btn) return;
                const qid = btn.getAttribute('data-qid') || '';
                const code = btn.getAttribute('data-code') || '';
                const name = btn.getAttribute('data-name') || '';
                this.selectManualProduct(qid, code, name);
            },

            quickAddFromBtn(btn) {
                if (!btn) return;
                const qid = btn.getAttribute('data-qid') || '';
                const code = btn.getAttribute('data-code') || '';
                const name = btn.getAttribute('data-name') || '';
                this.quickAddProduct(qid, code, name);
            },

            selectManualProduct(id, productCode, fallbackName = '') {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem) return;
                const found = this.findCatalogProduct(productCode, fallbackName, qItem);
                if (!found) return;

                qItem.selectedProduct = found;
                qItem.status = 'manual_selected';
                qItem.reviewReason = '';
                qItem.confidenceLabel = 'Đã chọn thủ công';
                qItem.editingManual = false;
                this.render();
                Utils.showToast(`Đã chọn: ${found.product_name}`);
            },

            async quickAddProduct(id, productCode, fallbackName = '') {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem) return;
                const found = this.findCatalogProduct(productCode, fallbackName, qItem);
                if (!found) return;
                const qty = Math.max(1, parseInt(qItem.qty, 10) || 1);
                await this.enqueueCatalogProduct(found, qty);
                if (!Array.isArray(qItem.addedItems)) qItem.addedItems = [];
                qItem.addedItems.push({
                    code: String(found.product_code || ''),
                    name: String(found.product_name || ''),
                    price: this.formatMoney(found.sale_price || found.original_price),
                    qty
                });
                const addedStrip = document.getElementById(`imgm-added-strip-${qItem.id}`);
                if (addedStrip) {
                    addedStrip.innerHTML = this.buildAddedItemsStripHtml(qItem);
                    addedStrip.classList.remove('hidden');
                }
                const listEl = document.getElementById(`imgm-search-list-${qItem.id}`);
                if (listEl) listEl.innerHTML = this.buildCatalogSearchResultsHtml(qItem);
            },

            countAddedForProduct(qItem, prod) {
                if (!qItem || !Array.isArray(qItem.addedItems) || !prod) return 0;
                const code = String(prod.product_code || '');
                const name = this.stripDiacritics(prod.product_name || '');
                return qItem.addedItems.filter((a) => (code && a.code === code) || (!code && this.stripDiacritics(a.name) === name)).length;
            },

            buildAddedItemsStripHtml(qItem) {
                const list = Array.isArray(qItem?.addedItems) ? qItem.addedItems : [];
                if (list.length === 0) return '';
                return `<div class="font-bold text-emerald-700 mb-1">✓ Đã thêm vào DS chờ in từ ảnh này (${list.length} lượt):</div>`
                    + `<div class="flex flex-wrap gap-1">${list.map((a) => `<span class="inline-flex items-center gap-1 bg-white border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full text-[10.5px] font-semibold">${Utils.escapeHTML(a.name)}${a.qty > 1 ? ` ×${a.qty}` : ''}</span>`).join('')}</div>`;
            },

            sizeCropCanvas() {
                const canvas = document.getElementById('imgm-crop-canvas');
                const img = this.cropState.img;
                if (!canvas || !img) return;
                const iw = img.naturalWidth || img.width || 300;
                const ih = img.naturalHeight || img.height || 300;
                const rot = ((this.cropState.rotation || 0) % 360 + 360) % 360;
                const sideways = (rot === 90 || rot === 270);
                const rw = sideways ? ih : iw;
                const rh = sideways ? iw : ih;
                const maxW = 860, maxH = 500;
                const scale = Math.min(1.6, maxW / rw, maxH / rh);
                canvas.width = Math.max(120, Math.round(rw * scale));
                canvas.height = Math.max(120, Math.round(rh * scale));
            },

            async openCropModal(id) {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem || !qItem.previewUrl) {
                    Utils.showToast('Không có ảnh xem trước để khoanh vùng.');
                    return;
                }
                const modal = document.getElementById('imgm-crop-modal');
                const canvas = document.getElementById('imgm-crop-canvas');
                if (!modal || !canvas) return;
                try {
                    const img = await this.loadImageElement(qItem.previewUrl, false);
                    this.cropState.parentId = id;
                    this.cropState.img = img;
                    this.cropState.rotation = 0;
                    this.cropState.scaleBoost = 'auto';
                    this.cropState.regions = [];
                    this.cropState.dragStart = null;
                    this.cropState.dragCurr = null;

                    const scaleSel = document.getElementById('imgm-crop-scale-select');
                    if (scaleSel) scaleSel.value = 'auto';
                    const replaceChk = document.getElementById('imgm-crop-replace-check');
                    if (replaceChk) {
                        const canReplace = (qItem.status === 'needs_review' || qItem.status === 'error') && (!qItem.addedItems || qItem.addedItems.length === 0);
                        replaceChk.checked = canReplace;
                    }

                    this.sizeCropCanvas();
                    this.bindCropCanvasEvents(canvas);
                    modal.classList.remove('hidden');
                    this.redrawCropCanvas();
                } catch (_) {
                    Utils.showToast('Không thể mở ảnh để khoanh vùng.');
                }
            },

            closeCropModal() {
                const modal = document.getElementById('imgm-crop-modal');
                if (modal) modal.classList.add('hidden');
                this.cropState.parentId = null;
                this.cropState.img = null;
                this.cropState.rotation = 0;
                this.cropState.scaleBoost = 'auto';
                this.cropState.regions = [];
                this.cropState.dragStart = null;
                this.cropState.dragCurr = null;
            },

            rotateCropPreview(deltaDeg = 90) {
                if (!this.cropState.img) return;
                const d = ((deltaDeg % 360) + 360) % 360;
                this.cropState.rotation = (this.cropState.rotation + d) % 360;
                this.cropState.regions = this.cropState.regions.map((reg) => {
                    const [nx, ny, nw, nh] = reg.rect;
                    let rect = [nx, ny, nw, nh];
                    if (d === 90) rect = [Math.max(0, 1 - ny - nh), nx, nh, nw];
                    else if (d === 180) rect = [Math.max(0, 1 - nx - nw), Math.max(0, 1 - ny - nh), nw, nh];
                    else if (d === 270) rect = [ny, Math.max(0, 1 - nx - nw), nh, nw];
                    return { ...reg, rect };
                });
                this.sizeCropCanvas();
                this.redrawCropCanvas();
            },

            setCropScaleBoost(val) {
                this.cropState.scaleBoost = (val === '1.5' || val === '2') ? val : 'auto';
                this.redrawCropCanvas();
            },

            bindCropCanvasEvents(canvas) {
                if (this.cropState.bound) return;
                this.cropState.bound = true;

                const getPos = (e) => {
                    const rect = canvas.getBoundingClientRect();
                    const x = Math.max(0, Math.min(canvas.width, ((e.clientX - rect.left) / (rect.width || 1)) * canvas.width));
                    const y = Math.max(0, Math.min(canvas.height, ((e.clientY - rect.top) / (rect.height || 1)) * canvas.height));
                    return { x, y };
                };

                canvas.addEventListener('pointerdown', (e) => {
                    if (!this.cropState.img) return;
                    e.preventDefault();
                    if (canvas.setPointerCapture) {
                        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                    }
                    const p = getPos(e);
                    this.cropState.dragStart = p;
                    this.cropState.dragCurr = p;
                    this.redrawCropCanvas();
                });

                canvas.addEventListener('pointermove', (e) => {
                    if (!this.cropState.dragStart) return;
                    e.preventDefault();
                    this.cropState.dragCurr = getPos(e);
                    this.redrawCropCanvas();
                });

                const finishDrag = () => {
                    if (!this.cropState.dragStart || !this.cropState.dragCurr) return;
                    const a = this.cropState.dragStart;
                    const b = this.cropState.dragCurr;
                    this.cropState.dragStart = null;
                    this.cropState.dragCurr = null;

                    const x = Math.min(a.x, b.x);
                    const y = Math.min(a.y, b.y);
                    const w = Math.abs(b.x - a.x);
                    const h = Math.abs(b.y - a.y);
                    if (w >= 16 && h >= 16) {
                        this.cropState.regions.push({
                            id: `reg_${Date.now()}_${this.cropState.regions.length + 1}`,
                            rect: [
                                x / canvas.width,
                                y / canvas.height,
                                w / canvas.width,
                                h / canvas.height
                            ]
                        });
                    }
                    this.redrawCropCanvas();
                };

                canvas.addEventListener('pointerup', finishDrag);
                canvas.addEventListener('pointercancel', finishDrag);
            },

            removeCropRegion(index) {
                if (index >= 0 && index < this.cropState.regions.length) {
                    this.cropState.regions.splice(index, 1);
                    this.redrawCropCanvas();
                }
            },

            undoCropRegion() {
                if (this.cropState.regions.length > 0) {
                    this.cropState.regions.pop();
                    this.redrawCropCanvas();
                }
            },

            clearCropRegions() {
                this.cropState.regions = [];
                this.redrawCropCanvas();
            },

            redrawCropCanvas() {
                const canvas = document.getElementById('imgm-crop-canvas');
                const img = this.cropState.img;
                if (!canvas || !img) return;
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                const rot = ((this.cropState.rotation || 0) % 360 + 360) % 360;
                if (rot !== 0) {
                    const drawW = (rot === 90 || rot === 270) ? canvas.height : canvas.width;
                    const drawH = (rot === 90 || rot === 270) ? canvas.width : canvas.height;
                    ctx.save();
                    ctx.translate(canvas.width / 2, canvas.height / 2);
                    ctx.rotate((rot * Math.PI) / 180);
                    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
                    ctx.restore();
                } else {
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                }

                this.cropState.regions.forEach((reg, idx) => {
                    const [nx, ny, nw, nh] = reg.rect;
                    const rx = Math.round(nx * canvas.width);
                    const ry = Math.round(ny * canvas.height);
                    const rw = Math.round(nw * canvas.width);
                    const rh = Math.round(nh * canvas.height);

                    ctx.save();
                    ctx.fillStyle = 'rgba(240, 90, 157, 0.14)';
                    ctx.fillRect(rx, ry, rw, rh);
                    ctx.strokeStyle = '#F05A9D';
                    ctx.lineWidth = 2.5;
                    ctx.strokeRect(rx, ry, rw, rh);

                    const label = `#${idx + 1}`;
                    ctx.fillStyle = '#F05A9D';
                    ctx.fillRect(rx, ry, 28, 20);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.font = 'bold 12px sans-serif';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(label, rx + 5, ry + 10);
                    ctx.restore();
                });

                if (this.cropState.dragStart && this.cropState.dragCurr) {
                    const a = this.cropState.dragStart;
                    const b = this.cropState.dragCurr;
                    const rx = Math.min(a.x, b.x);
                    const ry = Math.min(a.y, b.y);
                    const rw = Math.abs(b.x - a.x);
                    const rh = Math.abs(b.y - a.y);
                    ctx.save();
                    ctx.setLineDash([6, 4]);
                    ctx.strokeStyle = '#0EA5E9';
                    ctx.lineWidth = 2;
                    ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
                    ctx.fillRect(rx, ry, rw, rh);
                    ctx.strokeRect(rx, ry, rw, rh);
                    ctx.restore();
                }

                const n = this.cropState.regions.length;
                const badge = document.getElementById('imgm-crop-count-badge');
                const rotBadge = document.getElementById('imgm-crop-rot-badge');
                const btn = document.getElementById('imgm-crop-commit-btn');
                const replaceWrap = document.getElementById('imgm-crop-replace-wrap');
                const listEl = document.getElementById('imgm-crop-regions-list');
                if (badge) badge.textContent = `${n} vùng`;
                if (rotBadge) rotBadge.textContent = `${rot}°`;
                if (replaceWrap) replaceWrap.classList.toggle('hidden', n > 1);
                if (btn) {
                    const hasTransform = (rot !== 0 || this.cropState.scaleBoost !== 'auto');
                    btn.disabled = (n === 0 && !hasTransform);
                    if (n > 0) {
                        btn.textContent = `✨ Cắt & Quét đối chiếu (${n} vùng)`;
                    } else if (hasTransform) {
                        btn.textContent = '🔄 Áp dụng Xoay/Scale & Quét lại';
                    } else {
                        btn.textContent = '✨ Cắt & Quét đối chiếu (0 vùng)';
                    }
                }
                if (listEl) {
                    listEl.innerHTML = this.cropState.regions.map((r, i) => `
                        <span class="inline-flex items-center gap-1 bg-white border border-pink-200 text-slate-700 font-bold px-2.5 py-1 rounded-full">
                            <span>Vùng #${i + 1}</span>
                            <button type="button" onclick="ImageBatchMatcher.removeCropRegion(${i})" class="text-rose-500 hover:text-rose-700 cursor-pointer ml-0.5">✕</button>
                        </span>
                    `).join('');
                }
            },

            async commitCropRegions() {
                const parentIdx = this.queue.findIndex((q) => q.id === this.cropState.parentId);
                const parent = parentIdx >= 0 ? this.queue[parentIdx] : null;
                const img = this.cropState.img;
                const regions = this.cropState.regions.slice();
                const rot = ((this.cropState.rotation || 0) % 360 + 360) % 360;
                const scaleBoost = this.cropState.scaleBoost || 'auto';
                const replaceChk = document.getElementById('imgm-crop-replace-check');
                const wantReplaceSingle = Boolean(replaceChk && replaceChk.checked);
                if (!parent || !img) return;
                if (regions.length === 0 && rot === 0 && scaleBoost === 'auto') return;

                const effectiveRegions = regions.length > 0 ? regions : [{ rect: [0, 0, 1, 1], wholeRotated: true }];
                const created = [];

                for (let i = 0; i < effectiveRegions.length; i++) {
                    const reg = effectiveRegions[i];
                    const blob = await this.renderTransformedRegionBlob(img, rot, reg.rect, scaleBoost);
                    if (!blob) continue;

                    const previewUrl = URL.createObjectURL(blob);
                    const isRealCrop = !reg.wholeRotated;

                    if (effectiveRegions.length === 1 && (reg.wholeRotated || wantReplaceSingle)) {
                        this.cleanupItemUrl(parent);
                        parent.file = blob;
                        parent.fileSize = blob.size || parent.fileSize;
                        parent.previewUrl = previewUrl;
                        parent.skipBgCrop = isRealCrop;
                        parent.forceUpscale = (scaleBoost !== 'auto' || isRealCrop);
                        this.resetItemForRescan(parent);
                        this.closeCropModal();
                        this.statusMessage = `Đã cập nhật vùng cắt${rot ? ` (xoay ${rot}°)` : ''} cho ${parent.fileName}. Đang quét lại...`;
                        this.render();
                        if (!this.isRunning) this.startBatch();
                        return;
                    }

                    const id = `img_${Date.now()}_${++this.seq}`;
                    created.push({
                        id,
                        file: blob,
                        parentImageId: parent.id,
                        fileName: `${parent.fileName} [Vùng #${i + 1}]`,
                        fileSize: blob.size || 0,
                        fingerprint: `${parent.fingerprint}__crop_${i + 1}_${id}`,
                        previewUrl,
                        skipBgCrop: isRealCrop,
                        forceUpscale: true,
                        status: 'queued',
                        errorType: '',
                        errorMessage: '',
                        reviewReason: '',
                        confidenceLabel: '',
                        matchMetrics: null,
                        suggestions: [],
                        selectedProduct: null,
                        addedItems: [],
                        ocrPending: false,
                        ocrAttempted: false,
                        ocrText: '',
                        ocrBrandTags: [],
                        editingManual: false,
                        searchQuery: '',
                        qty: 1
                    });
                }

                this.closeCropModal();
                if (created.length === 0) return;

                this.queue.splice(parentIdx + 1, 0, ...created);
                this.statusMessage = `Đã cắt ${created.length} vùng sản phẩm từ ${parent.fileName}. Đang đối chiếu...`;
                this.render();
                if (!this.isRunning) {
                    this.startBatch();
                }
            },

            updateItemQty(id, val) {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem) return;
                qItem.qty = Math.max(1, parseInt(val, 10) || 1);
            },

            updateSearchQuery(id, val) {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem) return;
                qItem.searchQuery = val;
                const listEl = document.getElementById(`imgm-search-list-${id}`);
                if (listEl) {
                    listEl.innerHTML = this.buildCatalogSearchResultsHtml(qItem);
                }
            },

            buildCatalogSearchResultsHtml(qItem) {
                const catalog = this.getCatalogItems();
                if (catalog.length === 0) {
                    return `<div class="text-[11px] text-slate-400 py-2">Kho danh mục chưa nạp xong...</div>`;
                }
                const tokens = this.stripDiacritics(qItem.searchQuery || '').replace(/['’]/g, '').split(/\s+/).filter(Boolean);
                let entries = [];
                const seenKeys = new Set();
                const pushEntry = (prod, score = null) => {
                    if (!prod) return;
                    const key = `${prod.product_code || ''}::${prod.product_name || ''}`;
                    if (seenKeys.has(key)) return;
                    seenKeys.add(key);
                    entries.push({ prod, score });
                };

                if (tokens.length === 0) {
                    const sugList = Array.isArray(qItem.suggestions) ? qItem.suggestions : [];
                    for (let i = 0; i < sugList.length && entries.length < 8; i++) {
                        if (sugList[i]?.item) pushEntry(sugList[i].item, sugList[i].score);
                    }
                    for (let i = 0; i < catalog.length && entries.length < 8; i++) {
                        pushEntry(catalog[i], null);
                    }
                } else {
                    for (let i = 0; i < catalog.length && entries.length < 20; i++) {
                        const c = catalog[i];
                        const hay = this.stripDiacritics(`${c.product_code || ''} ${c.product_name || ''} ${c.brand || ''}`).replace(/['’]/g, '');
                        if (tokens.every((t) => hay.includes(t))) pushEntry(c, null);
                    }
                }
                if (entries.length === 0) {
                    return `<div class="text-[11px] text-slate-400 py-2">Không thấy sản phẩm phù hợp từ khóa.</div>`;
                }
                return entries.map(({ prod: c, score }) => {
                    const img = this.resolveCatalogImage(c);
                    const sale = this.formatMoney(c.sale_price || c.original_price);
                    const safeCode = Utils.escapeHTML(c.product_code || '');
                    const safeName = Utils.escapeHTML(c.product_name || '');
                    const safeImg = Utils.escapeHTML(img);
                    const addedCnt = this.countAddedForProduct(qItem, c);
                    const pctBadge = (typeof score === 'number' && Number.isFinite(score))
                        ? `<span class="px-1.5 py-0.2 rounded bg-ava-light text-ava-pink font-extrabold text-[9.5px] tabular-nums">${Math.round(score * 100)}%</span>`
                        : '';
                    return `
                        <div class="flex items-center justify-between gap-2 p-1.5 rounded-lg border border-slate-100 hover:border-ava-pink hover:bg-ava-light/20 transition">
                            <div class="flex items-center gap-2 min-w-0 flex-1">
                                <div class="imgm-prod-thumb !w-[42px] !h-[42px] !min-w-[42px] !min-h-[42px] ${img ? 'cursor-zoom-in transition hover:border-ava-pink hover:scale-105 hover:shadow-sm' : ''}" ${img ? `data-zoom-src="${safeImg}" data-zoom-title="${safeName}" onmouseenter="window.AvakidsImageZoom && window.AvakidsImageZoom.show(this)" onmouseleave="window.AvakidsImageZoom && window.AvakidsImageZoom.hide()"` : ''}>
                                    ${img ? `<img src="${safeImg}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" onerror="const box=this.parentElement;if(box){box.classList.remove('cursor-zoom-in');box.removeAttribute('data-zoom-src');}this.outerHTML='IMG';">` : 'IMG'}
                                </div>
                                <div class="min-w-0 flex-1">
                                    <div class="text-[11.5px] font-bold text-slate-800 truncate">${safeName}</div>
                                    <div class="text-[10.5px] text-slate-500 flex items-center gap-2">
                                        <span class="font-mono">#${safeCode || '-'}</span>
                                        ${sale ? `<span class="font-extrabold text-ava-pink">${sale}</span>` : ''}
                                        ${pctBadge}
                                    </div>
                                </div>
                            </div>
                            <div class="flex items-center gap-1 shrink-0">
                                <button type="button" data-qid="${Utils.escapeHTML(qItem.id)}" data-code="${safeCode}" data-name="${safeName}" onclick="ImageBatchMatcher.selectManualFromBtn(this)" class="px-2 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-ava-pink hover:text-ava-pink text-[11px] font-bold cursor-pointer">Chọn</button>
                                <button type="button" data-qid="${Utils.escapeHTML(qItem.id)}" data-code="${safeCode}" data-name="${safeName}" onclick="ImageBatchMatcher.quickAddFromBtn(this)" class="px-2 py-1 rounded-md ${addedCnt > 0 ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-ava-pink hover:bg-ava-dark'} text-white text-[11px] font-bold transition cursor-pointer">${addedCnt > 0 ? `✓ +Thêm (${addedCnt})` : '+ Thêm in'}</button>
                            </div>
                        </div>
                    `;
                }).join('');
            },

            async applyItemToPrint(id) {
                const qItem = this.queue.find((q) => q.id === id);
                if (!qItem || !qItem.selectedProduct) {
                    Utils.showToast('Vui lòng chọn sản phẩm trước khi thêm in.');
                    return;
                }
                const qty = Math.max(1, parseInt(qItem.qty, 10) || 1);
                await this.enqueueCatalogProduct(qItem.selectedProduct, qty);
                if (!Array.isArray(qItem.addedItems)) qItem.addedItems = [];
                qItem.addedItems.push({
                    code: String(qItem.selectedProduct.product_code || ''),
                    name: String(qItem.selectedProduct.product_name || ''),
                    price: this.formatMoney(qItem.selectedProduct.sale_price || qItem.selectedProduct.original_price),
                    qty
                });
                qItem.status = 'applied';
                this.render();
            },

            async applyAllMatched() {
                const targets = this.queue.filter((q) => (q.status === 'matched' || q.status === 'manual_selected') && q.selectedProduct);
                if (targets.length === 0) return;
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.addItemsBatchToQueue === 'function') {
                    const added = await window.AvakidsCatalog.addItemsBatchToQueue(
                        targets.map((q) => ({ item: q.selectedProduct, qty: q.qty || 1 }))
                    );
                    if (added > 0) {
                        targets.forEach((q) => { q.status = 'applied'; });
                    }
                } else {
                    for (const q of targets) {
                        await this.applyItemToPrint(q.id);
                    }
                }
                this.render();
            },

            computeStats() {
                const stats = {
                    total: this.queue.length,
                    queued: 0,
                    processing: 0,
                    matched: 0,
                    needs_review: 0,
                    manual_selected: 0,
                    applied: 0,
                    error: 0
                };
                for (const q of this.queue) {
                    if (stats[q.status] !== undefined) stats[q.status]++;
                }
                stats.done = stats.total - stats.queued - stats.processing;
                stats.percent = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
                return stats;
            },

            renderProgressOnly() {
                const stats = this.computeStats();
                const statusEl = document.getElementById('imgm-status-line');
                const pctEl = document.getElementById('imgm-percent-badge');
                const fillEl = document.getElementById('imgm-progress-fill');
                if (statusEl) statusEl.textContent = this.statusMessage;
                if (pctEl) pctEl.textContent = `${stats.percent}% (${stats.done}/${stats.total})`;
                if (fillEl) fillEl.style.width = `${stats.percent}%`;
            },

            getReviewReasonText(qItem) {
                if (qItem.status === 'error') return qItem.errorMessage || 'Lỗi xử lý ảnh';
                if (qItem.reviewReason === 'cors_blocked') return 'Nguồn ảnh danh mục bị chặn CORS trên trình duyệt — vui lòng tìm & chọn thủ công bên dưới.';
                if (qItem.reviewReason === 'no_reference') return 'Kho danh mục chưa có ảnh tham chiếu khả dụng — vui lòng chọn thủ công.';
                if (qItem.reviewReason === 'ambiguous_candidates') return 'Có nhiều sản phẩm gần giống nhau (độ chênh lệch thấp) — cần xác nhận lại.';
                if (qItem.reviewReason === 'below_threshold') return 'Độ khớp dưới ngưỡng rõ ràng (ảnh chụp lệch góc/nhiễu hoặc sản phẩm khác) — cần xác nhận.';
                return '';
            },

            getStatusPillHtml(qItem) {
                const map = {
                    queued: 'bg-slate-100 text-slate-600 border-slate-200',
                    processing: 'bg-sky-50 text-sky-700 border-sky-200',
                    matched: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    needs_review: 'bg-amber-50 text-amber-700 border-amber-200',
                    manual_selected: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                    applied: 'bg-pink-50 text-ava-pink border-pink-200',
                    error: 'bg-rose-50 text-rose-700 border-rose-200'
                };
                const label = qItem.status === 'error' && qItem.errorType === 'compare'
                    ? 'Không thể so sánh ảnh'
                    : (this.STATUS_LABELS[qItem.status] || qItem.status);
                const cls = map[qItem.status] || map.queued;
                return `<span class="text-[10.5px] font-extrabold px-2 py-0.5 rounded-full border ${cls}">${Utils.escapeHTML(label)}</span>`;
            },

            renderProductSummaryHtml(qItem, prod) {
                const pImg = this.resolveCatalogImage(prod);
                const safeName = Utils.escapeHTML(prod.product_name || '');
                const safeCode = Utils.escapeHTML(prod.product_code || '');
                const sale = this.formatMoney(prod.sale_price || prod.original_price);
                const orig = (Number(prod.original_price) > Number(prod.sale_price) && Number(prod.sale_price) > 0)
                    ? this.formatMoney(prod.original_price)
                    : '';
                const promo = this.getPromoText(prod);
                return `
                    <div class="flex items-start gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-lg p-2">
                        <div class="imgm-prod-thumb ${pImg ? 'cursor-zoom-in' : ''}" ${pImg ? `data-zoom-src="${Utils.escapeHTML(pImg)}" data-zoom-title="${safeName}" onmouseenter="window.AvakidsImageZoom && window.AvakidsImageZoom.show(this)" onmouseleave="window.AvakidsImageZoom && window.AvakidsImageZoom.hide()"` : ''}>
                            ${pImg ? `<img src="${Utils.escapeHTML(pImg)}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='IMG';">` : 'IMG'}
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-extrabold text-slate-800 leading-snug">${safeName}</div>
                            <div class="flex flex-wrap items-center gap-2 mt-1">
                                <span class="text-xs font-black text-ava-pink tabular-nums">${Utils.escapeHTML(sale)}</span>
                                ${orig ? `<span class="text-[11px] text-slate-400 line-through tabular-nums">${Utils.escapeHTML(orig)}</span>` : ''}
                                ${safeCode ? `<span class="text-[10px] font-mono bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500">#${safeCode}</span>` : ''}
                            </div>
                            ${promo ? `<div class="text-[11px] text-slate-600 mt-1 line-clamp-2" title="${Utils.escapeHTML(promo)}">🎁 ${Utils.escapeHTML(promo.replace(/\n+/g, ' • '))}</div>` : ''}
                        </div>
                    </div>
                `;
            },

            renderItemCardHtml(qItem, isClearGroup) {
                const safeFile = Utils.escapeHTML(qItem.fileName);
                const safePrev = Utils.escapeHTML(qItem.previewUrl || '');
                const sizeKb = Math.max(1, Math.round((qItem.fileSize || 0) / 1024));
                const showPicker = qItem.editingManual || (!isClearGroup && (qItem.status === 'needs_review' || qItem.status === 'error'));
                const prod = qItem.selectedProduct;
                const reasonText = this.getReviewReasonText(qItem);

                const ocrTags = Array.isArray(qItem.ocrBrandTags) ? qItem.ocrBrandTags : [];
                const ocrFilterBarHtml = qItem.ocrPending
                    ? `<div class="text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5"><span>🔎 Đang đọc chữ / thương hiệu trên ảnh...</span></div>`
                    : (ocrTags.length > 0
                        ? `<div class="rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-2 space-y-1.5">
                            <div class="text-[10.5px] font-bold text-sky-800 flex items-center justify-between gap-2">
                                <span>🏷️ Phát hiện chữ / hãng trên ảnh — bấm để lọc nhanh:</span>
                                <button type="button" onclick="ImageBatchMatcher.applyOcrTagFilter('${qItem.id}', '')" class="text-[10px] underline text-slate-500 hover:text-slate-800 cursor-pointer">Xem tất cả</button>
                            </div>
                            <div class="flex flex-wrap gap-1.5">
                                ${ocrTags.map((tg) => {
                                    const safeQ = Utils.escapeHTML(tg.query);
                                    const isActive = this.stripDiacritics(qItem.searchQuery || '') === this.stripDiacritics(tg.query);
                                    return `<button type="button" data-qid="${Utils.escapeHTML(qItem.id)}" data-q="${safeQ}" onclick="ImageBatchMatcher.applyOcrTagFilter(this.getAttribute('data-qid'), this.getAttribute('data-q'))" class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${isActive ? 'bg-ava-pink text-white border-ava-pink shadow-sm' : 'bg-white text-sky-800 border-sky-200 hover:border-ava-pink hover:text-ava-pink'}">${Utils.escapeHTML(tg.label)} (${tg.count})</button>`;
                                }).join('')}
                            </div>
                        </div>`
                        : '');

                const catalogSearchHtml = showPicker
                    ? `<div class="space-y-1.5 pt-2 border-t border-slate-100">
                        ${ocrFilterBarHtml}
                        <div class="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 flex items-center justify-between gap-2">
                            <span>Tìm &amp; chọn (hoặc bấm "+ Thêm in" nhiều SP từ ảnh này):</span>
                            ${safePrev && !qItem.ocrPending ? `<button type="button" onclick="ImageBatchMatcher.runOcrForItem('${qItem.id}')" class="text-[10.5px] normal-case font-bold text-sky-700 hover:text-ava-pink underline cursor-pointer">🔤 ${ocrTags.length > 0 ? 'Đọc lại chữ' : 'Đọc chữ tìm hãng'}</button>` : ''}
                        </div>
                        <input id="imgm-search-input-${qItem.id}" type="text" value="${Utils.escapeHTML(qItem.searchQuery || '')}" oninput="ImageBatchMatcher.updateSearchQuery('${qItem.id}', this.value)" placeholder="Gõ tên sản phẩm, mã SKU hoặc hãng..." class="ava-input !py-1.5 text-xs bg-white">
                        <div id="imgm-search-list-${qItem.id}" class="max-h-44 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                            ${this.buildCatalogSearchResultsHtml(qItem)}
                        </div>
                    </div>`
                    : '';

                const addedStripHtml = this.buildAddedItemsStripHtml(qItem);
                const isLargeReview = !isClearGroup && (qItem.status === 'needs_review' || qItem.status === 'error') && Boolean(safePrev);

                return `
                    <div class="imgm-card space-y-2.5" data-imgm-id="${qItem.id}">
                        <div class="flex items-start justify-between gap-3 flex-wrap">
                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                                ${isLargeReview ? '' : `<div class="imgm-thumb ${safePrev ? 'cursor-zoom-in' : ''}" ${safePrev ? `data-zoom-src="${safePrev}" data-zoom-title="${safeFile}" onmouseenter="window.AvakidsImageZoom && window.AvakidsImageZoom.show(this)" onmouseleave="window.AvakidsImageZoom && window.AvakidsImageZoom.hide()"` : ''}>
                                    ${safePrev ? `<img src="${safePrev}" alt="${safeFile}">` : '<span class="text-[9px] text-slate-400 font-bold">IMG</span>'}
                                </div>`}
                                <div class="min-w-0 flex-1">
                                    <div class="text-xs font-bold text-slate-800 truncate" title="${safeFile}">${safeFile}</div>
                                    <div class="flex flex-wrap items-center gap-1.5 mt-1">
                                        ${this.getStatusPillHtml(qItem)}
                                        ${qItem.confidenceLabel ? `<span class="text-[10.5px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">${Utils.escapeHTML(qItem.confidenceLabel)}</span>` : ''}
                                        <span class="text-[10px] text-slate-400 font-mono">${sizeKb} KB</span>
                                    </div>
                                    ${qItem.matchMetrics ? `<div class="text-[10.5px] text-slate-400 mt-0.5 tabular-nums">Độ khớp: ${qItem.matchMetrics.top1Score}${qItem.matchMetrics.visScore !== undefined && qItem.matchMetrics.ocrScore !== undefined ? ` (Ảnh: ${qItem.matchMetrics.visScore} • Chữ: ${qItem.matchMetrics.ocrScore})` : ''}${qItem.matchMetrics.top2Score !== null ? ` • Chênh Top 2: +${qItem.matchMetrics.margin}` : ''}</div>` : ''}
                                </div>
                            </div>

                            <div class="flex items-center gap-1.5 shrink-0 flex-wrap">
                                ${safePrev ? `<button type="button" onclick="ImageBatchMatcher.rotateQueueItem('${qItem.id}', 90)" class="ava-btn-secondary px-2.5 py-1 text-[11px]" title="Xoay ảnh 90° theo chiều kim đồng hồ rồi quét lại">↻ Xoay 90°</button>` : ''}
                                ${safePrev ? `<button type="button" onclick="ImageBatchMatcher.upscaleAndRescanItem('${qItem.id}')" class="ava-btn-secondary px-2.5 py-1 text-[11px]" title="Phóng to ảnh 2x để đọc chữ nét hơn rồi quét lại">🔍 Phóng to</button>` : ''}
                                ${safePrev ? `<button type="button" onclick="ImageBatchMatcher.openCropModal('${qItem.id}')" class="ava-btn-secondary px-2.5 py-1 text-[11px] border-pink-200 text-ava-pink hover:bg-ava-light/40" title="Khoanh từng sản phẩm, xoay hoặc scale ảnh rồi quét lại">✂ Khoanh / Xoay</button>` : ''}
                                ${prod ? `
                                    <input type="number" min="1" max="99" value="${qItem.qty || 1}" onchange="ImageBatchMatcher.updateItemQty('${qItem.id}', this.value)" title="Số lượng bản in" class="w-12 text-center font-bold text-xs border border-slate-200 rounded-lg py-1 bg-slate-50">
                                    <button type="button" onclick="ImageBatchMatcher.toggleManualPicker('${qItem.id}')" class="ava-btn-secondary px-2.5 py-1 text-[11px]">${qItem.editingManual ? 'Đóng chọn' : 'Đổi / Thêm SP'}</button>
                                    <button type="button" onclick="ImageBatchMatcher.applyItemToPrint('${qItem.id}')" class="ava-btn-primary px-3 py-1 text-[11px]">
                                        ${qItem.status === 'applied' ? '✓ Thêm lại' : '+ Áp dụng / Thêm in'}
                                    </button>
                                ` : `
                                    <button type="button" onclick="ImageBatchMatcher.rescanItem('${qItem.id}')" class="ava-btn-secondary px-2.5 py-1 text-[11px]">↺ Quét lại</button>
                                `}
                                <button type="button" onclick="ImageBatchMatcher.removeItem('${qItem.id}')" class="text-slate-400 hover:text-rose-500 p-1 rounded cursor-pointer" title="Xóa ảnh khỏi hàng đợi">✕</button>
                            </div>
                        </div>

                        ${isLargeReview ? `<div class="imgm-review-hero" onclick="ImageBatchMatcher.openCropModal('${qItem.id}')" title="Nhấn vào ảnh để khoanh nhiều sản phẩm nếu cần"><img src="${safePrev}" alt="${safeFile}"></div>` : ''}
                        <div id="imgm-added-strip-${qItem.id}" class="${addedStripHtml ? '' : 'hidden'} rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[11px]">${addedStripHtml}</div>
                        ${reasonText ? `<div class="text-[11px] ${qItem.status === 'error' ? 'text-rose-600 bg-rose-50 border-rose-200' : 'text-amber-800 bg-amber-50/70 border-amber-200/80'} border rounded-lg px-2.5 py-1.5">${Utils.escapeHTML(reasonText)}</div>` : ''}
                        ${prod ? this.renderProductSummaryHtml(qItem, prod) : ''}
                        ${catalogSearchHtml}
                    </div>
                `;
            },

            render() {
                const panel = document.getElementById('imgm-progress-panel');
                const statsPills = document.getElementById('imgm-stats-pills');
                const resultsWrap = document.getElementById('imgm-results-wrap');
                const corsBox = document.getElementById('imgm-cors-notice');
                if (!panel || !resultsWrap) return;

                const stats = this.computeStats();
                if (stats.total === 0) {
                    panel.classList.add('hidden');
                    if (corsBox) corsBox.classList.add('hidden');
                    resultsWrap.innerHTML = `<div id="imgm-empty-hint" class="text-center py-6 text-xs text-slate-400">Chưa có ảnh nào trong hàng đợi đối chiếu.</div>`;
                    return;
                }

                panel.classList.remove('hidden');
                this.renderProgressOnly();

                if (statsPills) {
                    statsPills.innerHTML = `
                        <span class="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">Tổng: ${stats.total}</span>
                        <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">Đã xong: ${stats.done}</span>
                        <span class="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">Đã khớp: ${stats.matched}</span>
                        <span class="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700">Cần chọn lại: ${stats.needs_review}</span>
                        <span class="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700">Đã chọn tay: ${stats.manual_selected}</span>
                        <span class="px-2 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-ava-pink">Đã áp dụng: ${stats.applied}</span>
                        <span class="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700">Lỗi: ${stats.error}</span>
                    `;
                }

                const btnStart = document.getElementById('imgm-btn-start');
                const btnCancel = document.getElementById('imgm-btn-cancel');
                const btnRetry = document.getElementById('imgm-btn-retry');
                const btnApplyAll = document.getElementById('imgm-btn-apply-matched');

                if (btnStart) {
                    btnStart.classList.toggle('hidden', this.isRunning || stats.queued === 0);
                    btnStart.textContent = `▶ Đối chiếu ${stats.queued} ảnh chờ`;
                }
                if (btnCancel) btnCancel.classList.toggle('hidden', !this.isRunning);
                if (btnRetry) btnRetry.classList.toggle('hidden', this.isRunning || stats.error === 0);
                if (btnApplyAll) {
                    const readyApply = stats.matched + stats.manual_selected;
                    btnApplyAll.classList.toggle('hidden', readyApply === 0);
                    btnApplyAll.textContent = `+ Áp dụng tất cả (${readyApply} SP)`;
                }

                if (corsBox) {
                    if (this.corsBlockedNotice) {
                        corsBox.classList.remove('hidden');
                        corsBox.textContent = `⚠ ${this.corsBlockedNotice}`;
                    } else {
                        corsBox.classList.add('hidden');
                    }
                }

                const clearGroup = this.queue.filter((q) => q.status === 'matched' || (q.selectedProduct && (q.status === 'applied' || q.status === 'manual_selected')));
                const reviewGroup = this.queue.filter((q) => q.status === 'needs_review' || q.status === 'error');
                const activeGroup = this.queue.filter((q) => q.status === 'queued' || q.status === 'processing');

                let html = '';
                if (activeGroup.length > 0) {
                    html += `
                        <div class="space-y-2">
                            <h4 class="text-xs font-extrabold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">⏳ Đang chờ / đang xử lý (${activeGroup.length})</h4>
                            <div class="space-y-2">${activeGroup.map((q) => this.renderItemCardHtml(q, false)).join('')}</div>
                        </div>
                    `;
                }
                if (clearGroup.length > 0) {
                    html += `
                        <div class="space-y-2">
                            <h4 class="text-xs font-extrabold uppercase tracking-wide text-emerald-700 flex items-center gap-1.5">✅ Nhóm Khớp rõ ràng &amp; Đã chọn SP (${clearGroup.length})</h4>
                            <div class="imgm-results-scroll space-y-2.5 custom-scrollbar">${clearGroup.map((q) => this.renderItemCardHtml(q, true)).join('')}</div>
                        </div>
                    `;
                }
                if (reviewGroup.length > 0) {
                    html += `
                        <div class="space-y-2">
                            <h4 class="text-xs font-extrabold uppercase tracking-wide text-amber-700 flex items-center gap-1.5">🔍 Nhóm Cần chọn lại (${reviewGroup.length})</h4>
                            <div class="space-y-3">${reviewGroup.map((q) => this.renderItemCardHtml(q, false)).join('')}</div>
                        </div>
                    `;
                }
                resultsWrap.innerHTML = html;
            }
        };

