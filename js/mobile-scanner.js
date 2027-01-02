        const MobileScannerManager = {
            STORAGE_KEY: 'avakids_mobile_scan_queue_v1',
            barcodeMap: null,
            catalogByCode: new Map(),
            queue: [],
            qrScanner: null,
            isScanning: false,
            lastScannedCode: '',
            lastScannedAt: 0,
            initialized: false,

            giftByCode: new Map(),
            GUIDE_SKIP_KEY: 'avakids_mobile_guide_skip_v1',

            openWithGuide() {
                let skip = false;
                let curShop = '';
                try {
                    skip = localStorage.getItem(this.GUIDE_SKIP_KEY) === '1';
                    curShop = localStorage.getItem('avakids_order_shop_id') || '';
                } catch (_) {}
                const shopInput = document.getElementById('mobile-guide-shop-input');
                if (shopInput) shopInput.value = curShop;
                if (skip && curShop) {
                    App.switchView('mobile-scan');
                    return;
                }
                const modal = document.getElementById('mobile-print-guide-modal');
                if (modal) {
                    modal.classList.remove('hidden');
                } else {
                    App.switchView('mobile-scan');
                }
            },

            confirmGuideAndOpen() {
                const shopInput = document.getElementById('mobile-guide-shop-input');
                const typedShop = String(shopInput?.value || '').trim();
                if (typedShop) {
                    try { localStorage.setItem('avakids_order_shop_id', typedShop); } catch (_) {}
                    const lbl = document.getElementById('mobile-shop-id-lbl');
                    if (lbl) lbl.textContent = typedShop;
                }
                const chk = document.getElementById('mobile-guide-skip-chk');
                if (chk && chk.checked) {
                    try { localStorage.setItem(this.GUIDE_SKIP_KEY, '1'); } catch (_) {}
                }
                document.getElementById('mobile-print-guide-modal')?.classList.add('hidden');
                App.switchView('mobile-scan');
            },

            syncQuickSelectors() {
                if (typeof SvgPopupStudio === 'undefined') return;
                const kSel = document.getElementById('mobile-popup-kind-sel');
                const tSel = document.getElementById('mobile-popup-tpl-sel');
                if (kSel && SvgPopupStudio.kind && SvgPopupStudio.kind !== 'legacy') {
                    kSel.value = SvgPopupStudio.kind;
                }
                if (tSel) {
                    const maxT = (SvgPopupStudio.kind === 'ngang' || SvgPopupStudio.kind === 'muatang') ? 10 : 8;
                    const curOpts = tSel.options.length;
                    if (curOpts !== maxT) {
                        tSel.innerHTML = Array.from({ length: maxT }, (_, i) => `<option value="${i}">Mẫu ${i + 1}</option>`).join('');
                    }
                    tSel.value = String(Math.min(maxT - 1, Number(SvgPopupStudio.tplIndex || 0)));
                }
                this.renderDemoTemplatePreview();
            },

            renderDemoTemplatePreview() {
                const box = document.getElementById('mobile-demo-template-preview');
                const lbl = document.getElementById('mobile-demo-template-label');
                if (!box || typeof SvgPopupStudio === 'undefined' || typeof MAUIN === 'undefined') return;
                const rk = SvgPopupStudio.activeRenderKind();
                const tplIdx = Number(SvgPopupStudio.tplIndex || 0);
                if (lbl) lbl.textContent = `${SvgPopupStudio.KINDS[rk]?.label || rk} · Mẫu ${tplIdx + 1}`;

                const firstNormal = (this.queue || []).find((it) => !it.isGift);
                let sampleRaw = null;
                if (firstNormal) {
                    const live = this.catalogByCode.get(firstNormal.product_code);
                    const rawSale = Number(live ? (live.sale_price || live.original_price) : firstNormal.sale_price) || 0;
                    const rawOrig = Number(live ? live.original_price : firstNormal.original_price) || 0;
                    const isNear = Boolean(firstNormal.nearExpiry);
                    const base = rawOrig > 0 ? rawOrig : rawSale;
                    const saleNum = isNear ? Math.round(base * 0.5) : rawSale;
                    const origNum = isNear ? base : rawOrig;
                    const rawPromo = isNear ? '' : (live ? String(live.promo_text || '').trim() : (firstNormal.promo_text || ''));
                    sampleRaw = {
                        name: (live ? live.product_name : firstNormal.name) || firstNormal.product_code,
                        price: saleNum > 0 ? Math.round(saleNum).toLocaleString('vi-VN') : '',
                        originalPrice: origNum > saleNum ? Math.round(origNum).toLocaleString('vi-VN') : '',
                        promo: (rawPromo && rawPromo !== 'Không có') ? rawPromo : '',
                        dk: '',
                        date: isNear ? String(firstNormal.hsd || '').trim() : 'AVAKIDS',
                        isNearExpiry: isNear
                    };
                }
                const item = sampleRaw ? SvgPopupStudio.toMauinItem(sampleRaw) : SvgPopupStudio.getSampleItem();
                box.innerHTML = MAUIN.render(rk, tplIdx, item, true);
            },

            onQuickKindChange(kind) {
                if (typeof SvgPopupStudio !== 'undefined' && typeof SvgPopupStudio.setKind === 'function') {
                    SvgPopupStudio.setKind(kind);
                }
                this.syncQuickSelectors();
            },

            onQuickTplChange(idx) {
                if (typeof SvgPopupStudio !== 'undefined' && typeof SvgPopupStudio.selectTemplate === 'function') {
                    SvgPopupStudio.selectTemplate(Number(idx) || 0);
                }
                this.renderDemoTemplatePreview();
            },

            async init() {
                this.loadQueue();
                this.renderQueue();
                this.syncQuickSelectors();
                await Promise.all([this.ensureBarcodeMap(), this.ensureCatalog(), this.ensureGifts()]);
                this.initialized = true;
            },

            async ensureGifts() {
                if (this.giftByCode.size > 0) return;
                if (typeof PublicPromoCatalog !== 'undefined') {
                    if (!PublicPromoCatalog.loaded && typeof PublicPromoCatalog.loadFromSupabase === 'function') {
                        try { await PublicPromoCatalog.loadFromSupabase(); } catch (_) {}
                    }
                    (PublicPromoCatalog.giftList || []).forEach((g) => {
                        const code = String(g.product_code || '').trim();
                        if (code) this.giftByCode.set(code, g);
                    });
                }
            },

            _readBarcodeCache(cacheKey) {
                return new Promise((resolve) => {
                    if (typeof indexedDB === 'undefined') return resolve(null);
                    try {
                        const req = indexedDB.open('avakids_barcode_cache_v1', 1);
                        req.onupgradeneeded = () => {
                            const db = req.result;
                            if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
                        };
                        req.onerror = () => resolve(null);
                        req.onsuccess = () => {
                            try {
                                const db = req.result;
                                const tx = db.transaction('kv', 'readonly');
                                const getReq = tx.objectStore('kv').get(cacheKey);
                                getReq.onsuccess = () => resolve(getReq.result || null);
                                getReq.onerror = () => resolve(null);
                            } catch (_) {
                                resolve(null);
                            }
                        };
                    } catch (_) {
                        resolve(null);
                    }
                });
            },

            _writeBarcodeCache(cacheKey, data) {
                if (typeof indexedDB === 'undefined' || !data) return;
                try {
                    const req = indexedDB.open('avakids_barcode_cache_v1', 1);
                    req.onupgradeneeded = () => {
                        const db = req.result;
                        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
                    };
                    req.onsuccess = () => {
                        try {
                            const db = req.result;
                            const tx = db.transaction('kv', 'readwrite');
                            tx.objectStore('kv').put(data, cacheKey);
                        } catch (_) {}
                    };
                } catch (_) {}
            },

            async ensureBarcodeMap() {
                const statusEl = document.getElementById('mobile-barcode-status');
                const BARCODE_VER = '20270102full';
                const CACHE_KEY = `barcode_map_${BARCODE_VER}`;
                if (this.barcodeMap) {
                    if (statusEl) statusEl.textContent = `✓ Đã nạp ${Object.keys(this.barcodeMap).length.toLocaleString('vi-VN')} mã NCC`;
                    return;
                }
                try {
                    const cached = await this._readBarcodeCache(CACHE_KEY);
                    if (cached && typeof cached === 'object' && Object.keys(cached).length > 0) {
                        this.barcodeMap = cached;
                        if (statusEl) {
                            statusEl.textContent = `✓ Đã nạp ${Object.keys(this.barcodeMap).length.toLocaleString('vi-VN')} mã NCC (cache)`;
                        }
                        return;
                    }
                    const res = await fetch(`barcode-avakids.json?v=${BARCODE_VER}`, { cache: 'default' });
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    this.barcodeMap = await res.json();
                    this._writeBarcodeCache(CACHE_KEY, this.barcodeMap);
                    if (statusEl) {
                        statusEl.textContent = `✓ Đã nạp ${Object.keys(this.barcodeMap).length.toLocaleString('vi-VN')} mã NCC`;
                    }
                } catch (err) {
                    this.barcodeMap = {};
                    if (statusEl) statusEl.textContent = '⚠ Không tải được bảng mã NCC (' + err.message + ')';
                }
            },

            async ensureCatalog() {
                const catEl = document.getElementById('mobile-catalog-status');
                if (window.AvakidsCatalog && typeof window.AvakidsCatalog.refresh === 'function') {
                    const cur = window.AvakidsCatalog.getItems ? window.AvakidsCatalog.getItems() : [];
                    if (!cur || cur.length === 0) {
                        try { await window.AvakidsCatalog.refresh(false); } catch (_) {}
                    }
                }
                const items = (window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function')
                    ? (window.AvakidsCatalog.getItems() || [])
                    : [];
                this.catalogByCode.clear();
                items.forEach((it) => {
                    const code = String(it.product_code || it.sku || '').trim();
                    if (code) this.catalogByCode.set(code, it);
                });
                if (catEl) {
                    catEl.textContent = `✓ Kho giá mới nhất: ${this.catalogByCode.size.toLocaleString('vi-VN')} SP`;
                }
            },

            loadQueue() {
                try {
                    const raw = localStorage.getItem(this.STORAGE_KEY);
                    const arr = raw ? JSON.parse(raw) : [];
                    this.queue = Array.isArray(arr) ? arr : [];
                } catch (_) {
                    this.queue = [];
                }
            },

            saveQueue() {
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.queue)); } catch (_) {}
            },

            _audioCtx: null,
            _torchOn: false,
            _currentZoom: 1,

            playBeep() {
                try {
                    if (navigator.vibrate) navigator.vibrate(60);
                    const Ctx = window.AudioContext || window.webkitAudioContext;
                    if (!Ctx) return;
                    if (!this._audioCtx) this._audioCtx = new Ctx();
                    if (this._audioCtx.state === 'suspended') this._audioCtx.resume().catch(() => {});
                    const osc = this._audioCtx.createOscillator();
                    const gain = this._audioCtx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = 1120;
                    gain.gain.value = 0.08;
                    osc.connect(gain);
                    gain.connect(this._audioCtx.destination);
                    osc.start();
                    osc.stop(this._audioCtx.currentTime + 0.08);
                } catch (_) {}
            },

            showFeedback(msg, isOk = true) {
                const el = document.getElementById('mobile-scan-feedback');
                if (!el) return;
                el.className = isOk
                    ? 'text-xs font-bold px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'text-xs font-bold px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700';
                el.textContent = msg;
                el.classList.remove('hidden');
            },

            async toggleCamera() {
                if (this.isScanning) {
                    await this.stopCamera();
                } else {
                    await this.startCamera();
                }
            },

            async startCamera() {
                if (this.isScanning) return;
                if (typeof Html5Qrcode === 'undefined') {
                    alert('Thư viện quét camera đang tải hoặc chưa sẵn sàng. Bạn có thể nhập mã trực tiếp vào ô bên dưới.');
                    return;
                }
                const box = document.getElementById('mobile-qr-reader');
                const lbl = document.getElementById('mobile-cam-btn-label');
                const controls = document.getElementById('mobile-cam-controls');
                const torchBtn = document.getElementById('mobile-cam-torch-btn');
                const zoomGroup = document.getElementById('mobile-cam-zoom-group');
                const engineBadge = document.getElementById('mobile-cam-engine-badge');
                if (box) box.classList.remove('hidden');
                try {
                    const formats = (typeof Html5QrcodeSupportedFormats !== 'undefined')
                        ? [
                            Html5QrcodeSupportedFormats.QR_CODE,
                            Html5QrcodeSupportedFormats.EAN_13,
                            Html5QrcodeSupportedFormats.EAN_8,
                            Html5QrcodeSupportedFormats.UPC_A,
                            Html5QrcodeSupportedFormats.UPC_E,
                            Html5QrcodeSupportedFormats.CODE_128,
                            Html5QrcodeSupportedFormats.CODE_39,
                            Html5QrcodeSupportedFormats.ITF
                        ].filter((f) => f !== undefined)
                        : undefined;
                    const scannerCfg = {
                        verbose: false,
                        experimentalFeatures: { useBarCodeDetectorIfSupported: true }
                    };
                    if (formats && formats.length > 0) scannerCfg.formatsToSupport = formats;

                    this.qrScanner = new Html5Qrcode('mobile-qr-reader', scannerCfg);
                    this._torchOn = false;
                    this._currentZoom = 1;

                    await this.qrScanner.start(
                        { facingMode: { ideal: 'environment' } },
                        {
                            fps: 20,
                            qrbox: (vw, vh) => ({
                                width: Math.max(200, Math.round(vw * 0.90)),
                                height: Math.max(120, Math.round(vh * 0.84))
                            }),
                            videoConstraints: {
                                facingMode: { ideal: 'environment' },
                                width: { ideal: 1280 },
                                height: { ideal: 720 }
                            },
                            disableFlip: false
                        },
                        (decodedText) => {
                            const code = String(decodedText || '').trim();
                            const now = Date.now();
                            if (!code || (code === this.lastScannedCode && now - this.lastScannedAt < 1500)) return;
                            this.lastScannedCode = code;
                            this.lastScannedAt = now;
                            this.lookupCode(code, true);
                            if (!this.continuousMode) {
                                this.stopCamera();
                            }
                        },
                        () => {}
                    );

                    this.isScanning = true;
                    if (lbl) lbl.textContent = 'Tắt Camera';
                    if (controls) controls.classList.remove('hidden');

                    const hasNativeBD = typeof window.BarcodeDetector !== 'undefined';
                    if (engineBadge) {
                        engineBadge.textContent = hasNativeBD ? '⚡ Siêu tốc (Native HD)' : '📷 Chuẩn HD (20 FPS)';
                    }

                    // Kích hoạt AutoFocus liên tục, Đèn Flash & Zoom nếu thiết bị hỗ trợ
                    try {
                        const caps = typeof this.qrScanner.getRunningTrackCapabilities === 'function'
                            ? this.qrScanner.getRunningTrackCapabilities()
                            : {};
                        if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
                            await this.qrScanner.applyVideoConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
                        }
                        if (torchBtn) {
                            torchBtn.classList.toggle('hidden', !caps.torch);
                            torchBtn.textContent = '🔦 Đèn Flash';
                        }
                        if (zoomGroup) {
                            const canZoom = Boolean(caps.zoom && Number(caps.zoom.max) >= 1.5);
                            zoomGroup.classList.toggle('hidden', !canZoom);
                            this._zoomCaps = caps.zoom || null;
                            this.updateZoomButtons(1);
                        }
                    } catch (_) {}

                    this.showFeedback('Camera HD đang bật — đưa mã vạch/QR vào khung để quét siêu tốc.', true);
                } catch (err) {
                    if (box) box.classList.add('hidden');
                    if (controls) controls.classList.add('hidden');
                    this.showFeedback('Không mở được Camera (' + (err?.message || err) + '). Hãy cấp quyền Camera hoặc nhập mã tay.', false);
                }
            },

            async toggleTorch() {
                if (!this.qrScanner || !this.isScanning) return;
                try {
                    const next = !this._torchOn;
                    await this.qrScanner.applyVideoConstraints({ advanced: [{ torch: next }] });
                    this._torchOn = next;
                    const btn = document.getElementById('mobile-cam-torch-btn');
                    if (btn) {
                        btn.textContent = next ? '💡 Tắt Flash' : '🔦 Đèn Flash';
                        btn.className = next
                            ? 'px-2.5 py-1 rounded-lg bg-amber-400 border border-amber-500 text-slate-950 font-extrabold cursor-pointer'
                            : 'px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold hover:bg-amber-50 cursor-pointer';
                    }
                } catch (_) {}
            },

            updateZoomButtons(val) {
                const group = document.getElementById('mobile-cam-zoom-group');
                if (!group) return;
                group.querySelectorAll('button[data-zoom]').forEach((b) => {
                    const z = Number(b.getAttribute('data-zoom'));
                    b.className = Math.abs(z - val) < 0.05
                        ? 'px-2 py-0.5 rounded bg-[#E60067] text-white font-bold cursor-pointer'
                        : 'px-2 py-0.5 rounded text-slate-700 font-bold hover:bg-slate-100 cursor-pointer';
                });
            },

            continuousMode: true,
            toggleContinuousMode() {
                this.continuousMode = !this.continuousMode;
                const btn = document.getElementById('mobile-cam-continuous-btn');
                if (btn) {
                    btn.textContent = this.continuousMode ? '🔁 Quét liên tục: BẬT' : '1️⃣ Quét từng mã: TẮT liên tục';
                    btn.className = this.continuousMode
                        ? 'px-2.5 py-1 rounded-lg bg-emerald-600 border border-emerald-700 text-white font-bold cursor-pointer'
                        : 'px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold hover:bg-slate-50 cursor-pointer';
                }
            },

            async setZoom(val) {
                if (!this.qrScanner || !this.isScanning) return;
                try {
                    const minZ = Number(this._zoomCaps?.min || 1);
                    const maxZ = Number(this._zoomCaps?.max || 3);
                    const target = Math.min(maxZ, Math.max(minZ, Number(val) || 1));
                    await this.qrScanner.applyVideoConstraints({ advanced: [{ zoom: target }] });
                    this._currentZoom = target;
                    this.updateZoomButtons(val);
                } catch (_) {}
            },

            async stopCamera() {
                const box = document.getElementById('mobile-qr-reader');
                const lbl = document.getElementById('mobile-cam-btn-label');
                const controls = document.getElementById('mobile-cam-controls');
                if (this.qrScanner && this.isScanning) {
                    if (this._torchOn) {
                        try { await this.qrScanner.applyVideoConstraints({ advanced: [{ torch: false }] }); } catch (_) {}
                    }
                    try { await this.qrScanner.stop(); } catch (_) {}
                    try { this.qrScanner.clear(); } catch (_) {}
                }
                this._torchOn = false;
                this._currentZoom = 1;
                this.isScanning = false;
                if (box) box.classList.add('hidden');
                if (controls) controls.classList.add('hidden');
                if (lbl) lbl.textContent = 'Bật Camera Quét Mã';
            },

            async lookupCode(rawInput, fromCamera = false) {
                const code = String(rawInput || '').trim();
                if (!code) return;
                await Promise.all([this.ensureBarcodeMap(), this.ensureCatalog(), this.ensureGifts()]);

                let skus = [];
                const mapped = this.barcodeMap ? this.barcodeMap[code] : null;
                if (Array.isArray(mapped)) skus = mapped;
                else if (typeof mapped === 'string' && mapped) skus = [mapped];
                else if (this.catalogByCode.has(code) || this.giftByCode.has(code)) skus = [code];

                const matches = skus.map((s) => this.catalogByCode.get(s)).filter(Boolean);
                const giftMatches = skus.map((s) => this.giftByCode.get(s)).filter(Boolean);
                const resultBox = document.getElementById('mobile-scan-result');
                const inputEl = document.getElementById('mobile-barcode-input');
                if (inputEl && !fromCamera) inputEl.value = '';

                if (matches.length === 0 && giftMatches.length > 0) {
                    this.playBeep();
                    const g = giftMatches[0];
                    const autoAdd = Boolean(document.getElementById('mobile-auto-add-chk')?.checked);
                    const info = (typeof PublicPromoCatalog !== 'undefined' && PublicPromoCatalog.getParentsForGift)
                        ? PublicPromoCatalog.getParentsForGift(g)
                        : { isActiveToday: false, parents: [] };
                    const liveParents = (info.parents || [])
                        .map((p) => this.catalogByCode.get(String(p.sku || '').trim()))
                        .filter(Boolean);

                    if (autoAdd) {
                        this.addGiftToQueue(g, 1, code);
                        this.showFeedback(`✓ Đã thêm Tem Khuyến Mãi: ${g.gift_name}`, true);
                        if (resultBox) resultBox.classList.add('hidden');
                        return;
                    }

                    const safeGiftCode = JSON.stringify(String(g.product_code || '')).replace(/"/g, '&quot;');
                    const safeBc = JSON.stringify(code).replace(/"/g, '&quot;');
                    this.showFeedback(`🎁 Mã "${code}" là QUÀ KHUYẾN MÃI: ${g.gift_name}`, true);
                    if (resultBox) {
                        resultBox.classList.remove('hidden');
                        resultBox.innerHTML = `
                            <div class="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
                                <div class="flex items-start justify-between gap-2">
                                    <div class="min-w-0">
                                        <span class="inline-block px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-[10.5px] font-extrabold">🎁 TEM KHUYẾN MÃI · ${Utils.escapeHTML(g.product_code)}</span>
                                        <div class="text-xs sm:text-sm font-extrabold text-slate-900 mt-1">${Utils.escapeHTML(g.gift_name)}</div>
                                        <div class="text-[11px] font-semibold text-amber-900 mt-0.5">${Utils.escapeHTML(g.promo_title || 'Quà tặng kèm sản phẩm')} (${liveParents.length} SP áp dụng)</div>
                                    </div>
                                    <button type="button" onclick="MobileScannerManager.addGiftByCode(${safeGiftCode}, ${safeBc})" class="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-yellow-300 text-xs font-extrabold shrink-0 cursor-pointer shadow-sm">
                                        + Thêm Tem KM
                                    </button>
                                </div>
                                ${liveParents.length > 0 ? `
                                    <div class="text-[11px] font-bold text-slate-700 pt-1.5 border-t border-amber-200">Hoặc chọn sản phẩm bán bên dưới để in tem giá:</div>
                                    <div class="space-y-1.5 max-h-48 overflow-y-auto">
                                        ${liveParents.map((m) => {
                                            const sale = Number(m.sale_price || m.original_price || 0);
                                            const safeSku = JSON.stringify(String(m.product_code || '')).replace(/"/g, '&quot;');
                                            return `
                                                <div class="p-2 rounded-lg bg-white border border-amber-200 flex items-center justify-between gap-2">
                                                    <div class="min-w-0">
                                                        <div class="text-[11px] font-mono text-slate-500">${Utils.escapeHTML(m.product_code)} · <strong class="text-rose-600">${sale > 0 ? Math.round(sale).toLocaleString('vi-VN') + 'đ' : ''}</strong></div>
                                                        <div class="text-xs font-bold text-slate-900 truncate">${Utils.escapeHTML(m.product_name)}</div>
                                                    </div>
                                                    <button type="button" onclick="MobileScannerManager.addBySku(${safeSku}, ${safeBc})" class="px-3 py-1.5 rounded-lg bg-[#E60067] hover:bg-[#b9055f] text-white text-[11px] font-extrabold shrink-0 cursor-pointer">+ Thêm SP</button>
                                                </div>
                                            `;
                                        }).join('')}
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }
                    return;
                }

                if (matches.length === 0 && skus.length > 0) {
                    this.playBeep();
                    this.showFeedback(`✓ Đã tìm thấy Mã SP: ${skus.join(', ')} (từ Barcode NCC "${code}"), nhưng mã này chưa có giá bán trên web AVAKids.`, true);
                    if (resultBox) {
                        resultBox.classList.remove('hidden');
                        resultBox.innerHTML = skus.map((s) => `
                            <div class="p-3 rounded-xl bg-slate-50 border border-slate-300 flex items-center justify-between gap-3">
                                <div class="min-w-0">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="font-mono text-xs px-2 py-0.5 rounded bg-slate-900 text-white font-bold">MSP: ${Utils.escapeHTML(s)}</span>
                                        <span class="text-[11px] text-slate-500 font-mono">NCC: ${Utils.escapeHTML(code)}</span>
                                    </div>
                                    <div class="text-xs text-slate-600 mt-1">Mã này có trong danh mục tổng nhưng chưa đồng bộ giá bán trên web AVAKids.</div>
                                </div>
                                <button type="button" onclick="MobileScannerManager._returnAfterManualAdd=true; MobileScannerManager._manualReturnSku='${Utils.escapeHTML(s)}'; App.switchView('user'); setTimeout(() => { document.querySelectorAll('.ist-tab-btn, .tab-btn').forEach(b => { if(/gõ tay/i.test(b.textContent)) b.click(); }); const nm=document.getElementById('manual-name'); if(nm){ nm.value='${Utils.escapeHTML(s)}'; nm.focus(); } }, 80);" class="px-3 py-2 rounded-xl bg-[#E60067] hover:bg-[#b9055f] text-white text-xs font-extrabold shrink-0 cursor-pointer">
                                    Gõ giá in
                                </button>
                            </div>
                        `).join('');
                    }
                    return;
                }

                if (matches.length === 0) {
                    this.showFeedback(`Không tìm thấy mã "${code}" trong toàn bộ dữ liệu barcode.`, false);
                    if (resultBox) resultBox.classList.add('hidden');
                    return;
                }

                this.playBeep();
                const autoAdd = Boolean(document.getElementById('mobile-auto-add-chk')?.checked);
                if (autoAdd && matches.length === 1) {
                    this.addProductToQueue(matches[0], 1, code);
                    this.showFeedback(`✓ Đã thêm: ${matches[0].product_name} (${matches[0].product_code})`, true);
                    if (resultBox) resultBox.classList.add('hidden');
                    return;
                }

                this.showFeedback(`Tìm thấy ${matches.length} sản phẩm khớp mã "${code}" — bấm "+ Thêm" để đưa vào DS in.`, true);
                if (resultBox) {
                    resultBox.classList.remove('hidden');
                    resultBox.innerHTML = matches.map((m) => {
                        const sale = Number(m.sale_price || m.original_price || 0);
                        const orig = Number(m.original_price || 0);
                        const promo = (m.promo_text && m.promo_text !== 'Không có') ? m.promo_text : '';
                        const safeSku = JSON.stringify(String(m.product_code || '')).replace(/"/g, '&quot;');
                        const safeBc = JSON.stringify(code).replace(/"/g, '&quot;');
                        return `
                            <div class="p-3 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-3">
                                <div class="min-w-0">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-900 text-yellow-300 font-bold">${Utils.escapeHTML(m.product_code)}</span>
                                        <span class="text-[11px] text-slate-500 font-mono">NCC: ${Utils.escapeHTML(code)}</span>
                                    </div>
                                    <div class="text-xs sm:text-sm font-extrabold text-slate-900 mt-1">${Utils.escapeHTML(m.product_name)}</div>
                                    <div class="flex items-center gap-2 mt-1 text-xs">
                                        <span class="font-black text-rose-600">${sale > 0 ? Math.round(sale).toLocaleString('vi-VN') + 'đ' : 'Liên hệ'}</span>
                                        ${orig > sale ? `<span class="line-through text-slate-400">${Math.round(orig).toLocaleString('vi-VN')}đ</span>` : ''}
                                        ${promo ? `<span class="px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 text-[10px] font-bold">${Utils.escapeHTML(promo)}</span>` : ''}
                                    </div>
                                </div>
                                <button type="button" onclick="MobileScannerManager.addBySku(${safeSku}, ${safeBc})" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shrink-0 cursor-pointer">
                                    + Thêm
                                </button>
                            </div>
                        `;
                    }).join('');
                }
            },

            addGiftByCode(giftCode, barcode = '') {
                const g = this.giftByCode.get(String(giftCode || '').trim());
                if (!g) return;
                this.addGiftToQueue(g, 1, barcode);
                this.showFeedback(`✓ Đã thêm Tem Khuyến Mãi: ${g.gift_name}`, true);
            },

            addGiftToQueue(gift, qty = 1, barcode = '') {
                const code = String(gift.product_code || '').trim();
                const existing = this.queue.find((q) => q.isGift && q.product_code === code);
                if (existing) {
                    existing.qty = Math.max(1, Number(existing.qty || 1) + qty);
                } else {
                    this.queue.unshift({
                        isGift: true,
                        product_code: code,
                        barcode: barcode || code,
                        name: String(gift.gift_name || code).trim(),
                        promo_title: String(gift.promo_title || '').trim(),
                        qty: Math.max(1, qty)
                    });
                }
                this.saveQueue();
                this.renderQueue();
            },

            addBySku(sku, barcode = '') {
                const item = this.catalogByCode.get(String(sku || '').trim());
                if (!item) return;
                this.addProductToQueue(item, 1, barcode);
                this.showFeedback(`✓ Đã thêm: ${item.product_name}`, true);
            },

            addProductToQueue(item, qty = 1, barcode = '') {
                const code = String(item.product_code || '').trim();
                const isNear = Boolean(document.getElementById('mobile-near-expiry-chk')?.checked);
                const rawSale = Number(item.sale_price || item.original_price || 0);
                const rawOrig = Number(item.original_price || 0);
                const base = rawOrig > 0 ? rawOrig : rawSale;
                const finalSale = isNear ? Math.round(base * 0.5) : rawSale;
                const finalOrig = isNear ? base : rawOrig;
                const finalPromo = isNear ? '' : ((item.promo_text && item.promo_text !== 'Không có') ? String(item.promo_text).trim() : '');

                const existing = this.queue.find((q) => !q.isGift && q.product_code === code);
                if (existing) {
                    existing.qty = Math.max(1, Number(existing.qty || 1) + qty);
                    if (isNear) {
                        existing.nearExpiry = true;
                        existing.sale_price = finalSale;
                        existing.original_price = finalOrig;
                        existing.promo_text = '';
                    }
                } else {
                    this.queue.unshift({
                        product_code: code,
                        barcode: barcode || code,
                        name: String(item.product_name || item.name || code).trim(),
                        sale_price: finalSale,
                        original_price: finalOrig,
                        promo_text: finalPromo,
                        nearExpiry: isNear,
                        hsd: '',
                        qty: Math.max(1, qty)
                    });
                }
                this.saveQueue();
                this.renderQueue();
                if (isNear) {
                    requestAnimationFrame(() => {
                        const input = document.querySelector(`input[data-mobile-hsd-code="${CSS.escape(code)}"]`);
                        if (input && !input.value) input.focus();
                    });
                }
            },

            toggleQueueNearExpiry(idx, checked) {
                const it = this.queue[idx];
                if (!it || it.isGift) return;
                it.nearExpiry = Boolean(checked);
                if (!it.nearExpiry) {
                    const live = this.catalogByCode.get(it.product_code);
                    if (live) {
                        it.sale_price = Number(live.sale_price || live.original_price || 0);
                        it.original_price = Number(live.original_price || 0);
                        it.promo_text = (live.promo_text && live.promo_text !== 'Không có') ? String(live.promo_text).trim() : '';
                    }
                } else {
                    const live = this.catalogByCode.get(it.product_code) || it;
                    const rawSale = Number(live.sale_price || live.original_price || 0);
                    const rawOrig = Number(live.original_price || 0);
                    const base = rawOrig > 0 ? rawOrig : rawSale;
                    it.original_price = base;
                    it.sale_price = Math.round(base * 0.5);
                    it.promo_text = '';
                }
                this.saveQueue();
                this.renderQueue();
                if (checked) {
                    requestAnimationFrame(() => {
                        const inp = document.querySelector(`input[data-mobile-hsd-idx="${idx}"]`);
                        if (inp) inp.focus();
                    });
                }
            },

            updateQueueHsd(idx, val) {
                if (!this.queue[idx]) return;
                this.queue[idx].hsd = String(val || '').trim();
                this.saveQueue();
            },

            setQueueHsdFromPicker(idx, isoVal) {
                if (!isoVal || !this.queue[idx]) return;
                const [y, m, d] = String(isoVal).split('-');
                const formatted = (y && m && d) ? `${d}/${m}/${y}` : isoVal;
                this.queue[idx].hsd = formatted;
                this.saveQueue();
                this.renderQueue();
            },

            changeQty(idx, delta) {
                if (!this.queue[idx]) return;
                this.queue[idx].qty = Math.max(1, Number(this.queue[idx].qty || 1) + delta);
                this.saveQueue();
                this.renderQueue();
            },

            removeItem(idx) {
                this.queue.splice(idx, 1);
                this.saveQueue();
                this.renderQueue();
            },

            clearQueue() {
                if (this.queue.length === 0) return;
                if (!confirm(`Xóa toàn bộ ${this.queue.length} sản phẩm đã quét?`)) return;
                this.queue = [];
                this.saveQueue();
                this.renderQueue();
            },

            renderQueue() {
                const listEl = document.getElementById('mobile-scan-queue-list');
                const cntBadge = document.getElementById('mobile-queue-count-badge');
                const btnCnt = document.getElementById('mobile-copy-btn-count');
                if (cntBadge) cntBadge.textContent = `${this.queue.length} SP`;
                if (btnCnt) btnCnt.textContent = String(this.queue.length);
                const openLbl = document.getElementById('mobile-open-print-label');
                if (openLbl) {
                    const hasNormal = this.queue.some((it) => !it.isGift);
                    const hasGift = this.queue.some((it) => it.isGift);
                    if (hasGift && !hasNormal) openLbl.textContent = 'Mở In Tem KM';
                    else if (hasGift && hasNormal) openLbl.textContent = 'Mở In Popup & Tem KM';
                    else openLbl.textContent = 'Mở In Popup';
                }
                if (!listEl) return;
                if (this.queue.length === 0) {
                    listEl.innerHTML = '<div class="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">Chưa có sản phẩm nào. Hãy bật Camera hoặc nhập mã NCC để quét.</div>';
                    return;
                }
                listEl.innerHTML = this.queue.map((it, idx) => {
                    if (it.isGift) {
                        return `
                            <div class="p-2.5 rounded-xl bg-amber-50/70 border border-amber-300 flex items-center justify-between gap-2 shadow-sm">
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="px-1.5 py-0.5 rounded bg-slate-900 text-yellow-300 text-[10px] font-black">TEM KM</span>
                                        <span class="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-white border border-amber-200 text-slate-700 font-bold">${Utils.escapeHTML(it.product_code)}</span>
                                    </div>
                                    <div class="text-xs font-bold text-slate-900 truncate mt-0.5">${Utils.escapeHTML(it.name)}</div>
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    <button type="button" onclick="MobileScannerManager.changeQty(${idx}, -1)" class="w-7 h-7 rounded-lg bg-white border border-amber-200 hover:bg-amber-100 font-black text-xs cursor-pointer">−</button>
                                    <span class="w-6 text-center text-xs font-extrabold tabular-nums">${it.qty}</span>
                                    <button type="button" onclick="MobileScannerManager.changeQty(${idx}, 1)" class="w-7 h-7 rounded-lg bg-white border border-amber-200 hover:bg-amber-100 font-black text-xs cursor-pointer">+</button>
                                    <button type="button" onclick="MobileScannerManager.removeItem(${idx})" class="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 font-bold text-xs cursor-pointer" title="Xóa">✕</button>
                                </div>
                            </div>
                        `;
                    }
                    const live = this.catalogByCode.get(it.product_code) || it;
                    const rawSale = Number(live.sale_price || live.original_price || it.sale_price || 0);
                    const rawOrig = Number(live.original_price || it.original_price || 0);
                    const base = rawOrig > 0 ? rawOrig : rawSale;
                    const isNear = Boolean(it.nearExpiry);
                    const displaySale = isNear ? Math.round(base * 0.5) : rawSale;
                    const displayOrig = isNear ? base : (rawOrig > rawSale ? rawOrig : 0);
                    const safeHsd = Utils.escapeHTML(it.hsd || '');
                    return `
                        <div class="p-2.5 rounded-xl ${isNear ? 'bg-pink-50/70 border-pink-300' : 'bg-white border-slate-200'} border shadow-sm space-y-2">
                            <div class="flex items-center justify-between gap-2">
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">${Utils.escapeHTML(it.product_code)}</span>
                                        <span class="text-xs font-black text-rose-600">${displaySale > 0 ? Math.round(displaySale).toLocaleString('vi-VN') + 'đ' : ''}</span>
                                        ${displayOrig > displaySale ? `<span class="text-[10.5px] line-through text-slate-400">${Math.round(displayOrig).toLocaleString('vi-VN')}đ</span>` : ''}
                                        ${isNear ? '<span class="px-1.5 py-0.5 rounded bg-[#E60067] text-white text-[10px] font-black">-50% CẬN DATE</span>' : ''}
                                    </div>
                                    <div class="text-xs font-bold text-slate-900 truncate mt-0.5">${Utils.escapeHTML(live.product_name || it.name)}</div>
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    <button type="button" onclick="MobileScannerManager.changeQty(${idx}, -1)" class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 font-black text-xs cursor-pointer">−</button>
                                    <span class="w-6 text-center text-xs font-extrabold tabular-nums">${it.qty}</span>
                                    <button type="button" onclick="MobileScannerManager.changeQty(${idx}, 1)" class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 font-black text-xs cursor-pointer">+</button>
                                    <button type="button" onclick="MobileScannerManager.removeItem(${idx})" class="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 font-bold text-xs cursor-pointer" title="Xóa">✕</button>
                                </div>
                            </div>
                            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1.5 border-t ${isNear ? 'border-pink-200' : 'border-slate-100'}">
                                <label class="inline-flex items-center gap-1.5 text-[11px] font-bold ${isNear ? 'text-[#be123c]' : 'text-slate-600'} cursor-pointer select-none shrink-0">
                                    <input type="checkbox" ${isNear ? 'checked' : ''} onchange="MobileScannerManager.toggleQueueNearExpiry(${idx}, this.checked)" class="w-3.5 h-3.5 rounded accent-[#E60067] cursor-pointer">
                                    <span>Cận date (-50%)</span>
                                </label>
                                ${isNear ? `
                                    <div class="flex items-center gap-1.5 w-full sm:w-auto sm:justify-end">
                                        <span class="text-[11px] font-extrabold text-[#be123c] shrink-0">HSD:</span>
                                        <input type="text" data-mobile-hsd-idx="${idx}" data-mobile-hsd-code="${Utils.escapeHTML(it.product_code)}" value="${safeHsd}" oninput="MobileScannerManager.updateQueueHsd(${idx}, this.value)" placeholder="VD: 15022027" class="ava-input text-xs py-1 px-2 flex-1 sm:w-28 font-bold text-[#be123c] border-pink-300 bg-white">
                                        <input type="date" onchange="MobileScannerManager.setQueueHsdFromPicker(${idx}, this.value)" class="w-7 h-7 rounded-lg border border-pink-200 bg-white text-xs cursor-pointer p-0.5 shrink-0" title="Chọn nhanh ngày HSD từ lịch">
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('');
                this.renderDemoTemplatePreview();
            },

            async copyPrintLink() {
                if (this.queue.length === 0) {
                    alert('Danh sách đã quét đang trống! Hãy quét ít nhất 1 sản phẩm trước.');
                    return;
                }
                // Mã hóa siêu gọn: #m=SKU.SL~c15-02-2027,SKU2g (c = Cận Date + HSD, g = Tem KM)
                const compactParts = this.queue.map((it) => {
                    const code = String(it.product_code || '').trim();
                    const qty = Math.max(1, parseInt(it.qty, 10) || 1);
                    const qtyPart = qty > 1 ? `.${qty}` : '';
                    const giftPart = it.isGift ? 'g' : '';
                    let nearPart = '';
                    if (!it.isGift && it.nearExpiry) {
                        const cleanHsd = String(it.hsd || '').trim().replace(/\//g, '-').replace(/[~,]/g, '');
                        nearPart = `~c${encodeURIComponent(cleanHsd)}`;
                    }
                    return `${code}${qtyPart}${giftPart}${nearPart}`;
                });
                const base = window.location.href.split('#')[0].split('?')[0];
                const url = `${base}#m=${compactParts.join(',')}`;
                try {
                    await navigator.clipboard.writeText(url);
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã Copy Link In (${this.queue.length} SP)! Gửi qua Zalo để mở in với giá mới nhất.`);
                    }
                } catch (_) {
                    prompt('Copy đường link in bên dưới gửi qua Zalo:', url);
                }
            },

            async pushGiftsToPromoStudio(giftEntries) {
                if (!giftEntries || giftEntries.length === 0) return 0;
                if (typeof PublicPromoCatalog !== 'undefined' && typeof PublicPromoCatalog.init === 'function') {
                    await PublicPromoCatalog.init();
                }
                if (typeof PublicPromoPrintStudio === 'undefined') return 0;
                let added = 0;
                giftEntries.forEach((entry) => {
                    const code = String(entry.code || entry.product_code || '').trim();
                    const qty = Math.max(1, parseInt(entry.qty, 10) || 1);
                    const gift = (PublicPromoCatalog.giftList || []).find((g) => g.product_code === code);
                    if (!gift) return;
                    PublicPromoPrintStudio.loadGift(code);
                    const payload = PublicPromoPrintStudio.buildPayload(gift);
                    for (let i = 0; i < qty; i++) {
                        PublicPromoPrintStudio.queue.push({ tplIdx: PublicPromoPrintStudio.tplIndex, payload });
                        added++;
                    }
                    PublicPromoPrintStudio.activeGiftCode = code;
                });
                PublicPromoPrintStudio.renderQueue();
                if (PublicPromoPrintStudio.activeGiftCode) {
                    PublicPromoPrintStudio.loadGift(PublicPromoPrintStudio.activeGiftCode);
                }
                return added;
            },

            async sendToDesktopPrint(autoPrint = false) {
                if (this.queue.length === 0) {
                    alert('Danh sách đã quét đang trống!');
                    return;
                }
                if (this.catalogByCode.size === 0 || (this.queue.some((it) => it.isGift) && this.giftByCode.size === 0)) {
                    await Promise.all([this.ensureCatalog(), this.ensureGifts()]);
                }
                const normalItems = this.queue.filter((it) => !it.isGift);
                const giftItems = this.queue.filter((it) => it.isGift);
                const hasNearExpiry = normalItems.some((it) => Boolean(it.nearExpiry));

                let productsToSave = [];
                if (normalItems.length > 0) {
                    productsToSave = normalItems.map((it, idx) => {
                        const live = this.catalogByCode.get(it.product_code);
                        const rawSale = Number(live ? (live.sale_price || live.original_price) : it.sale_price) || 0;
                        const rawOrig = Number(live ? live.original_price : it.original_price) || 0;
                        const isNear = Boolean(it.nearExpiry);
                        const base = rawOrig > 0 ? rawOrig : rawSale;
                        const saleNum = isNear ? Math.round(base * 0.5) : rawSale;
                        const origNum = isNear ? base : rawOrig;
                        const rawPromo = isNear ? '' : (live ? String(live.promo_text || '').trim() : (it.promo_text || ''));
                        return {
                            id: Date.now() + idx,
                            product_code: it.product_code,
                            name: (live ? live.product_name : it.name) || it.product_code,
                            price: saleNum > 0 ? Math.round(saleNum).toLocaleString('vi-VN') : '',
                            originalPrice: origNum > saleNum ? Math.round(origNum).toLocaleString('vi-VN') : '',
                            promo: (rawPromo && rawPromo !== 'Không có') ? rawPromo : '',
                            dk: '',
                            date: isNear ? String(it.hsd || '').trim() : 'AVAKIDS',
                            isNearExpiry: isNear,
                            quantity: it.qty || 1
                        };
                    });

                    // Cập nhật đồng bộ ngay trong bộ nhớ để giữ nguyên User Gesture cho window.print() trên Android Chrome
                    if (typeof ProductController !== 'undefined') {
                        ProductController.products = productsToSave;
                        ProductController.renderTable(productsToSave);
                        ProductController.updateCounters();
                    }
                }

                if (giftItems.length > 0 && normalItems.length === 0) {
                    await this.pushGiftsToPromoStudio(giftItems);
                    App.switchView('promo');
                    if (autoPrint) {
                        PublicPromoPrintStudio.printNow(false);
                    } else if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã chuyển ${giftItems.length} Tem Khuyến Mãi sang mục Khuyến Mãi!`);
                    }
                } else {
                    App.switchView('user');
                    if (hasNearExpiry && window.SvgPopupStudio && typeof window.SvgPopupStudio.setKind === 'function') {
                        window.SvgPopupStudio.setKind('lucgiac');
                    } else if (window.SvgPopupStudio && typeof window.SvgPopupStudio.syncFromProducts === 'function') {
                        window.SvgPopupStudio.syncFromProducts();
                    }
                    if (autoPrint && window.SvgPopupStudio && typeof window.SvgPopupStudio.printSheetsNow === 'function') {
                        window.SvgPopupStudio.printSheetsNow();
                    }
                    if (productsToSave.length > 0) {
                        await DBManager.clearAll();
                        await DBManager.addProductsBatch(productsToSave);
                    }
                    if (giftItems.length > 0) {
                        await this.pushGiftsToPromoStudio(giftItems);
                    }
                    if (!autoPrint && typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã chuyển ${normalItems.length} SP (giá mới nhất) sang trang In Popup!`);
                    }
                }
                return;
            },

            async printDirectA4Bridge() {
                if (this.queue.length === 0) {
                    alert('Danh sách đã quét đang trống!');
                    return;
                }
                if (this.catalogByCode.size === 0 || (this.queue.some((it) => it.isGift) && this.giftByCode.size === 0)) {
                    await Promise.all([this.ensureCatalog(), this.ensureGifts()]);
                }
                const normalItems = this.queue.filter((it) => !it.isGift);
                const giftItems = this.queue.filter((it) => it.isGift);

                if (normalItems.length > 0 && typeof AvaA4Bridge !== 'undefined') {
                    const hasNearExpiry = normalItems.some((it) => Boolean(it.nearExpiry));
                    if (hasNearExpiry && window.SvgPopupStudio && SvgPopupStudio.kind !== 'lucgiac') {
                        SvgPopupStudio.setKind('lucgiac');
                        this.syncQuickSelectors();
                    }
                    const products = normalItems.map((it, idx) => {
                        const live = this.catalogByCode.get(it.product_code);
                        const rawSale = Number(live ? (live.sale_price || live.original_price) : it.sale_price) || 0;
                        const rawOrig = Number(live ? live.original_price : it.original_price) || 0;
                        const isNear = Boolean(it.nearExpiry);
                        const base = rawOrig > 0 ? rawOrig : rawSale;
                        const saleNum = isNear ? Math.round(base * 0.5) : rawSale;
                        const origNum = isNear ? base : rawOrig;
                        const rawPromo = isNear ? '' : (live ? String(live.promo_text || '').trim() : (it.promo_text || ''));
                        return {
                            id: Date.now() + idx,
                            product_code: it.product_code,
                            name: (live ? live.product_name : it.name) || it.product_code,
                            price: saleNum > 0 ? Math.round(saleNum).toLocaleString('vi-VN') : '',
                            originalPrice: origNum > saleNum ? Math.round(origNum).toLocaleString('vi-VN') : '',
                            promo: (rawPromo && rawPromo !== 'Không có') ? rawPromo : '',
                            dk: '',
                            date: isNear ? String(it.hsd || '').trim() : 'AVAKIDS',
                            isNearExpiry: isNear,
                            quantity: it.qty || 1
                        };
                    });
                    if (typeof ProductController !== 'undefined') {
                        ProductController.products = products;
                    }
                    // Gửi lệnh in thẳng tới Trạm In INA4 và giữ nguyên màn hình In Bằng Điện Thoại
                    await AvaA4Bridge.printSvgStudio('mobile-a4-bridge-status');
                } else if (giftItems.length > 0 && typeof AvaA4Bridge !== 'undefined') {
                    await this.pushGiftsToPromoStudio(giftItems);
                    await AvaA4Bridge.printPromoStudio('mobile-a4-bridge-status');
                }
            }
        };
        window.MobileScannerManager = MobileScannerManager;

