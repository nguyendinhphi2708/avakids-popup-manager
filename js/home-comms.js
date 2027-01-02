        const HomeCommsManager = {
            SETTINGS_KEY: 'avakids_home_comms_settings_v1',
            isOpen: false,
            pages: [],
            pageIndex: 0,
            downloadMode: 'current',
            pageRangeText: '',
            isExporting: false,
            renderSeq: 0,
            redrawTimer: null,

            settings: {
                themeKey: 'pink',
                customHeaderColor: '#DC1467',
                customFooterColor: '#FACC15',
                useCustomHeader: false,
                useCustomFooter: false,
                headerStyle: 'shock2026',
                badgeText: 'ƯU ĐÃI ĐẶC BIỆT',
                applyTime: '',
                titleText: 'DEAL HOT HÔM NAY',
                subTitleText: '',
                packMode: 'fill',
                storeLine1: 'AVAKIDS 02 NGUYỄN SƠN - P. PHÚ THỌ HÒA, Q. TÂN PHÚ, TP.HCM',
                storeLine2: 'Mở cửa: 08:00 - 21:30 • Giao nhanh tận nhà • Nhắn Zalo tư vấn ngay',
                qrUrl: ''
            },

            init() {
                this.loadSavedSettings();
                this.syncInputsFromState();
                window.addEventListener('avakids-catalog-updated', () => {
                    if (this.isOpen) this.refreshFromQueue();
                });
                if (typeof window !== 'undefined') {
                    window.HomeCommsManager = this;
                }
            },

            loadSavedSettings() {
                this.settings.applyTime = '';
                try {
                    const raw = localStorage.getItem(this.SETTINGS_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && typeof parsed === 'object') {
                            Object.assign(this.settings, parsed);
                        }
                    }
                    if (/^Áp dụng:\s*\d{1,2}\/\d{1,2}\/\d{4}$/i.test(String(this.settings.applyTime || '').trim())) {
                        this.settings.applyTime = '';
                    }
                    const s1 = localStorage.getItem('avakids_zalo_store_line1');
                    const s2 = localStorage.getItem('avakids_zalo_store_line2');
                    if (s1 && s1.trim()) this.settings.storeLine1 = s1.trim();
                    if (s2 && s2.trim()) this.settings.storeLine2 = s2.trim();
                } catch (_) {}
            },

            saveSettings() {
                try {
                    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify({
                        themeKey: this.settings.themeKey,
                        customHeaderColor: this.settings.customHeaderColor,
                        customFooterColor: this.settings.customFooterColor,
                        useCustomHeader: this.settings.useCustomHeader,
                        useCustomFooter: this.settings.useCustomFooter,
                        headerStyle: FlyerThemeUtils.normalizeHeaderStyle(this.settings.headerStyle),
                        badgeText: this.settings.badgeText,
                        applyTime: this.settings.applyTime,
                        titleText: this.settings.titleText,
                        subTitleText: this.settings.subTitleText,
                        qrUrl: this.settings.qrUrl || '',
                        packMode: this.settings.packMode === 'split' ? 'split' : 'fill'
                    }));
                } catch (_) {}
            },

            syncInputsFromState() {
                const setVal = (id, val) => {
                    const el = document.getElementById(id);
                    if (el) el.value = val;
                };
                setVal('hcm-header-style-select', FlyerThemeUtils.normalizeHeaderStyle(this.settings.headerStyle));
                setVal('hcm-badge-input', this.settings.badgeText);
                setVal('hcm-apply-time-input', this.settings.applyTime);
                setVal('hcm-title-input', this.settings.titleText);
                setVal('hcm-subtitle-input', this.settings.subTitleText);
                setVal('hcm-pack-mode-select', this.settings.packMode === 'split' ? 'split' : 'fill');
                setVal('hcm-store-line1', this.settings.storeLine1);
                setVal('hcm-store-line2', this.settings.storeLine2);
                setVal('hcm-qr-url-input', this.settings.qrUrl || '');
                const baseTheme = FlyerThemeUtils.THEMES[this.settings.themeKey] || FlyerThemeUtils.THEMES.pink;
                setVal('hcm-color-header', this.settings.useCustomHeader ? this.settings.customHeaderColor : baseTheme.headerColor);
                setVal('hcm-color-footer', this.settings.useCustomFooter ? this.settings.customFooterColor : baseTheme.footerColor);
                this.updateThemePresetUI();
            },

            updateThemePresetUI() {
                FlyerThemeUtils.updatePresetButtonsUI('hcm', this.settings);
            },

            getActiveTheme() {
                return FlyerThemeUtils.resolveTheme(this.settings);
            },

            selectTheme(key) {
                const t = FlyerThemeUtils.THEMES[key];
                if (!t) return;
                this.settings.themeKey = key;
                this.settings.useCustomHeader = false;
                this.settings.useCustomFooter = false;
                this.settings.customHeaderColor = t.headerColor;
                this.settings.customFooterColor = t.footerColor;
                const hInp = document.getElementById('hcm-color-header');
                const fInp = document.getElementById('hcm-color-footer');
                if (hInp) hInp.value = t.headerColor;
                if (fInp) fInp.value = t.footerColor;
                this.updateThemePresetUI();
                this.saveSettings();
                this.scheduleRedraw();
            },

            onCustomColorChange() {
                const hInp = document.getElementById('hcm-color-header');
                const fInp = document.getElementById('hcm-color-footer');
                const base = FlyerThemeUtils.THEMES[this.settings.themeKey] || FlyerThemeUtils.THEMES.pink;
                if (hInp && hInp.value) {
                    this.settings.customHeaderColor = hInp.value;
                    this.settings.useCustomHeader = hInp.value.toLowerCase() !== base.headerColor.toLowerCase();
                }
                if (fInp && fInp.value) {
                    this.settings.customFooterColor = fInp.value;
                    this.settings.useCustomFooter = fInp.value.toLowerCase() !== base.footerColor.toLowerCase();
                }
                this.updateThemePresetUI();
                this.saveSettings();
                this.scheduleRedraw();
            },

            onSettingInput() {
                this.settings.badgeText = document.getElementById('hcm-badge-input')?.value ?? '';
                this.settings.applyTime = document.getElementById('hcm-apply-time-input')?.value ?? '';
                this.settings.titleText = document.getElementById('hcm-title-input')?.value ?? '';
                this.settings.subTitleText = document.getElementById('hcm-subtitle-input')?.value ?? '';
                this.saveSettings();
                this.scheduleRedraw();
            },

            onQrUrlChange() {
                this.settings.qrUrl = String(document.getElementById('hcm-qr-url-input')?.value ?? '').trim();
                this.saveSettings();
                this.scheduleRedraw();
            },

            onStoreInfoChange() {
                const l1 = String(document.getElementById('hcm-store-line1')?.value ?? '').trim()
                    || 'AVAKIDS 02 NGUYỄN SƠN - P. PHÚ THỌ HÒA, Q. TÂN PHÚ, TP.HCM';
                const l2 = String(document.getElementById('hcm-store-line2')?.value ?? '').trim()
                    || 'Mở cửa: 08:00 - 21:30 • Giao nhanh tận nhà • Nhắn Zalo tư vấn ngay';
                this.settings.storeLine1 = l1;
                this.settings.storeLine2 = l2;
                try {
                    localStorage.setItem('avakids_zalo_store_line1', l1);
                    localStorage.setItem('avakids_zalo_store_line2', l2);
                } catch (_) {}
                if (typeof AdminDealTracker !== 'undefined') {
                    AdminDealTracker.zaloStoreLine1 = l1;
                    AdminDealTracker.zaloStoreLine2 = l2;
                    if (typeof AdminDealTracker.syncStoreInfoInputs === 'function') {
                        AdminDealTracker.syncStoreInfoInputs();
                    }
                }
                this.scheduleRedraw();
            },

            scheduleRedraw() {
                clearTimeout(this.redrawTimer);
                this.redrawTimer = setTimeout(() => {
                    this.applySettingsToPages();
                    if (this.pages.length > 0) this.renderPreviewPage();
                }, 100);
            },

            applySettingsToPages() {
                const theme = this.getActiveTheme();
                const badge = String(this.settings.badgeText || '').trim();
                const applyTime = String(this.settings.applyTime || '').trim();
                const title = String(this.settings.titleText || '').trim() || 'DEAL HOT HÔM NAY';
                const subTitle = String(this.settings.subTitleText || '').trim();
                const storeInfo = {
                    line1: String(this.settings.storeLine1 || '').trim() || 'AVAKIDS 02 NGUYỄN SƠN - P. PHÚ THỌ HÒA, Q. TÂN PHÚ, TP.HCM',
                    line2: String(this.settings.storeLine2 || '').trim() || 'Mở cửa: 08:00 - 21:30 • Giao nhanh tận nhà • Nhắn Zalo tư vấn ngay',
                    qrUrl: String(this.settings.qrUrl || '').trim()
                };
                const headerStyle = FlyerThemeUtils.normalizeHeaderStyle(this.settings.headerStyle);
                this.pages.forEach((pg) => {
                    pg.categoryName = pg.splitCategoryName || badge || 'TRUYỀN THÔNG';
                    pg.theme = theme;
                    pg.headerStyle = headerStyle;
                    pg.customCategoryPill = pg.splitCategoryName ? pg.splitCategoryName.toUpperCase() : badge;
                    pg.customApplyTime = applyTime;
                    pg.customTitle = title;
                    pg.customSubTitle = subTitle;
                    pg.customStoreInfo = storeInfo;
                    pg.canvas = null;
                    pg.pngBlob = null;
                    pg.dataUrl = '';
                });
            },

            onHeaderStyleChange(val) {
                this.settings.headerStyle = FlyerThemeUtils.normalizeHeaderStyle(val);
                this.saveSettings();
                this.scheduleRedraw();
            },

            onPackModeChange(val) {
                this.settings.packMode = val === 'split' ? 'split' : 'fill';
                this.saveSettings();
                this.pageIndex = 0;
                this.refreshFromQueue(false);
            },

            commsMode: 'auto',

            setMode(mode = 'auto') {
                const nextMode = mode === 'manual' ? 'manual' : 'auto';
                this.commsMode = nextMode;

                const modeBar = document.getElementById('ava-comms-mode-bar');
                const autoHost = document.getElementById('public-comms-auto-host');
                const manualWs = document.getElementById('home-comms-workspace');
                const commsPanel = document.getElementById('admin-subtab-comms');
                const btnAuto = document.getElementById('btn-comms-mode-auto');
                const btnManual = document.getElementById('btn-comms-mode-manual');

                const activeCls = 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-white text-[#D81B76] shadow-sm transition cursor-pointer';
                const idleCls = 'px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer';
                if (btnAuto) btnAuto.className = nextMode === 'auto' ? activeCls : idleCls;
                if (btnManual) btnManual.className = nextMode === 'manual' ? activeCls : idleCls;
                if (modeBar) modeBar.classList.remove('hidden');

                if (nextMode === 'auto') {
                    if (manualWs) manualWs.classList.add('hidden');
                    if (autoHost && commsPanel) {
                        if (commsPanel.parentElement !== autoHost) {
                            autoHost.appendChild(commsPanel);
                        }
                        commsPanel.classList.remove('hidden');
                        autoHost.classList.remove('hidden');
                    }
                    if (typeof AdminDealTracker !== 'undefined') {
                        if ((AdminDealTracker.rows || []).length === 0 && !AdminDealTracker._isLoadingAnalytics) {
                            AdminDealTracker.loadAnalytics(false);
                        } else if (typeof AdminDealTracker.onCommsTabActivated === 'function') {
                            AdminDealTracker.onCommsTabActivated();
                        }
                    }
                } else {
                    if (autoHost) autoHost.classList.add('hidden');
                    if (manualWs) manualWs.classList.remove('hidden');
                    this.loadSavedSettings();
                    this.syncInputsFromState();
                    this.refreshFromQueue(false);
                }
                if (typeof feather !== 'undefined') feather.replace();
            },

            open() {
                this.isOpen = true;
                const step1Banner = document.getElementById('ava-step1-banner');
                if (step1Banner) step1Banner.classList.add('hidden');
                const kindBar = document.getElementById('svg-popup-kind-bar');
                const topGrid = document.getElementById('user-popup-top-grid');
                const qCard = document.getElementById('ava-step3-queue-card');
                const stepper = document.getElementById('ava-popup-stepper');
                if (kindBar) kindBar.classList.add('hidden');
                if (topGrid) topGrid.classList.add('hidden');
                if (qCard) qCard.classList.add('hidden');
                if (stepper) stepper.classList.add('hidden');
                if (typeof App !== 'undefined' && typeof App.syncHeaderNavButtons === 'function') App.syncHeaderNavButtons('comms');
                this.setMode('auto');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            },

            close() {
                this.isOpen = false;
                const kindBar = document.getElementById('svg-popup-kind-bar');
                const topGrid = document.getElementById('user-popup-top-grid');
                const qCard = document.getElementById('ava-step3-queue-card');
                const modeBar = document.getElementById('ava-comms-mode-bar');
                const autoHost = document.getElementById('public-comms-auto-host');
                const ws = document.getElementById('home-comms-workspace');
                if (modeBar) modeBar.classList.add('hidden');
                if (autoHost) autoHost.classList.add('hidden');
                if (ws) ws.classList.add('hidden');
                const step1Banner = document.getElementById('ava-step1-banner');
                if (step1Banner) step1Banner.classList.remove('hidden');
                if (kindBar) kindBar.classList.remove('hidden');
                if (topGrid) topGrid.classList.remove('hidden');
                if (qCard) qCard.classList.remove('hidden');
                if (typeof App !== 'undefined' && typeof App.syncHeaderNavButtons === 'function') App.syncHeaderNavButtons('user');
                if (window.SvgPopupStudio) SvgPopupStudio.setKind(SvgPopupStudio.kind);
                TemplateEngine.updateLivePreview();
                ProductController.resizeAllTextareas();
                if (typeof feather !== 'undefined') feather.replace();
            },

            onQueueChanged() {
                if (this.isOpen) {
                    this.refreshFromQueue(false);
                }
            },

            parseNumericPrice(raw) {
                if (raw === null || raw === undefined) return 0;
                const res = PriceParser.parse(raw, false);
                if (res && res.valid && typeof res.value === 'number' && Number.isFinite(res.value)) {
                    return res.value;
                }
                const digits = String(raw).replace(/[^\d]/g, '');
                if (digits && /^\d+$/.test(digits)) {
                    const num = parseInt(digits, 10);
                    return Number.isFinite(num) ? num : 0;
                }
                return 0;
            },

            resolveCategoryForQueueProduct(p) {
                if (!p) return 'Sản phẩm khác';
                const direct = String(p.category_group || p.categoryGroup || '').trim();
                if (direct) return direct;
                const sku = String(p.product_code || p.sku || '').trim();
                const normName = AdminDealTracker.stripDiacritics(p.name || p.product_name || '');

                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function') {
                    const catList = window.AvakidsCatalog.getItems() || [];
                    let hit = sku ? catList.find((it) => String(it.product_code || it.sku || '').trim() === sku && it.category_group) : null;
                    if (!hit && normName) {
                        hit = catList.find((it) => AdminDealTracker.stripDiacritics(it.product_name || '') === normName && it.category_group);
                    }
                    if (hit && hit.category_group) return String(hit.category_group).trim();
                }

                if (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows) && AdminDealTracker.rows.length > 0) {
                    let hit = sku ? AdminDealTracker.rows.find((r) => String(r.sku || '').trim() === sku && r.category_group) : null;
                    if (!hit && normName) {
                        hit = AdminDealTracker.rows.find((r) => AdminDealTracker.stripDiacritics(r.product_name || '') === normName && r.category_group);
                    }
                    if (hit && hit.category_group) return String(hit.category_group).trim();
                }
                return 'Sản phẩm khác';
            },

            buildItemsFromQueue() {
                const list = Array.isArray(ProductController.products) ? ProductController.products : [];
                return list.map((p) => {
                    const curPrice = this.parseNumericPrice(p.price);
                    const origPrice = this.parseNumericPrice(p.originalPrice);
                    const parsedName = AdminDealTracker.cleanCustomerProductName(p.name || '');
                    const discountPct = (origPrice > curPrice && curPrice > 0)
                        ? Math.round(((origPrice - curPrice) / origPrice) * 100)
                        : 0;
                    return {
                        title: parsedName.baseName || p.name || 'Sản phẩm AVAKids',
                        baseName: parsedName.baseName || p.name || '',
                        sizeText: parsedName.sizeLabel ? `Size ${parsedName.sizeLabel}` : '',
                        current_price: curPrice,
                        original_price: origPrice,
                        rawPriceText: String(p.price || '').trim(),
                        discount_pct: discountPct,
                        cleanPromo: String(p.promo || '').trim(),
                        allowRawPromoFallback: true,
                        category_group: this.resolveCategoryForQueueProduct(p),
                        image_url: ProductController.resolveProductImage(p)
                    };
                });
            },

            refreshFromQueue(showNotify = false) {
                const items = this.buildItemsFromQueue();
                const chunkSize = 12;
                const packSel = document.getElementById('hcm-pack-mode-select');
                const packMode = (packSel?.value || this.settings.packMode) === 'split' ? 'split' : 'fill';
                this.settings.packMode = packMode;

                const pages = [];
                if (packMode === 'split' && items.length > 0) {
                    const catOrder = [];
                    const byCat = new Map();
                    items.forEach((it) => {
                        const cat = it.category_group || 'Sản phẩm khác';
                        if (!byCat.has(cat)) {
                            byCat.set(cat, []);
                            catOrder.push(cat);
                        }
                        byCat.get(cat).push(it);
                    });

                    catOrder.forEach((catName) => {
                        const catItems = byCat.get(catName) || [];
                        const catPages = Math.ceil(catItems.length / chunkSize);
                        const slug = AdminDealTracker.toCategoryFileSlug(catName);
                        for (let p = 0; p < catPages; p++) {
                            const chunk = catItems.slice(p * chunkSize, (p + 1) * chunkSize);
                            pages.push({
                                globalIndex: pages.length,
                                pageInCat: p + 1,
                                totalCatPages: catPages,
                                splitCategoryName: catName,
                                categoryName: catName,
                                fileName: `AVAKids_TruyenThong_${slug}_Trang_${p + 1}.png`,
                                items: chunk,
                                canvas: null,
                                pngBlob: null,
                                dataUrl: ''
                            });
                        }
                    });
                } else {
                    const totalFillPages = items.length > 0 ? Math.ceil(items.length / chunkSize) : 0;
                    for (let i = 0; i < totalFillPages; i++) {
                        const chunk = items.slice(i * chunkSize, (i + 1) * chunkSize);
                        pages.push({
                            globalIndex: i,
                            pageInCat: i + 1,
                            totalCatPages: totalFillPages,
                            splitCategoryName: '',
                            categoryName: 'TRUYỀN THÔNG',
                            fileName: `AVAKids_TruyenThong_Trang_${i + 1}.png`,
                            items: chunk,
                            canvas: null,
                            pngBlob: null,
                            dataUrl: ''
                        });
                    }
                }

                const totalPages = pages.length;
                this.pages = pages;
                if (this.pageIndex >= pages.length) {
                    this.pageIndex = Math.max(0, pages.length - 1);
                }
                this.applySettingsToPages();

                const badgeEl = document.getElementById('hcm-queue-badge');
                if (badgeEl) badgeEl.textContent = `${items.length} SP • ${totalPages} trang`;

                this.updateSelectionUI();
                this.renderPreviewPage();
                if (showNotify) {
                    Utils.showToast(items.length > 0
                        ? `Đã đồng bộ ${items.length} sản phẩm (${totalPages} trang)!`
                        : 'Danh sách chờ in đang trống.');
                }
            },

            updateNavigation() {
                const total = this.pages.length;
                const idx = Math.min(Math.max(0, this.pageIndex || 0), Math.max(0, total - 1));
                this.pageIndex = idx;

                const ind = document.getElementById('hcm-images-indicator');
                if (ind) {
                    if (total === 0) {
                        ind.textContent = 'Chưa có sản phẩm chờ in';
                    } else {
                        const pg = this.pages[idx];
                        ind.textContent = `Trang ${idx + 1}/${total} • ${pg.items.length} sản phẩm`;
                    }
                }
                const prevBtn = document.getElementById('btn-hcm-img-prev');
                const nextBtn = document.getElementById('btn-hcm-img-next');
                if (prevBtn) prevBtn.disabled = total <= 1 || idx <= 0;
                if (nextBtn) nextBtn.disabled = total <= 1 || idx >= total - 1;
            },

            navigatePages(delta) {
                const total = this.pages.length;
                if (total <= 1) return;
                const nextIdx = Math.min(total - 1, Math.max(0, this.pageIndex + delta));
                if (nextIdx === this.pageIndex) return;
                this.pageIndex = nextIdx;
                this.updateSelectionUI();
                this.renderPreviewPage();
            },

            setDownloadMode(mode) {
                if (this.isExporting) return;
                this.downloadMode = mode;
                ['current', 'custom', 'all'].forEach((m) => {
                    const btn = document.getElementById(`btn-hcm-dl-mode-${m}`);
                    if (!btn) return;
                    btn.className = (m === mode)
                        ? 'py-1 px-1 rounded-md bg-white text-ava-pink shadow-sm transition cursor-pointer truncate'
                        : 'py-1 px-1 rounded-md text-slate-500 hover:text-slate-800 transition cursor-pointer truncate';
                });
                const rangeWrap = document.getElementById('hcm-page-range-wrap');
                if (rangeWrap) rangeWrap.classList.toggle('hidden', mode !== 'custom');
                if (mode === 'custom') {
                    const inp = document.getElementById('hcm-page-range-input');
                    if (inp && !inp.value.trim() && this.pages.length > 0) {
                        inp.value = String(this.pageIndex + 1);
                        this.pageRangeText = inp.value;
                    }
                }
                this.updateSelectionUI();
            },

            onPageRangeInput() {
                const inp = document.getElementById('hcm-page-range-input');
                if (inp) this.pageRangeText = inp.value;
                this.updateSelectionUI();
            },

            parseSelectedPages() {
                const maxP = this.pages.length;
                if (maxP === 0) return { valid: false, pageNumbers: [], error: 'Danh sách chờ in đang trống.' };
                if (this.downloadMode === 'all') {
                    return { valid: true, pageNumbers: Array.from({ length: maxP }, (_, i) => i + 1), error: '' };
                }
                if (this.downloadMode === 'current') {
                    return { valid: true, pageNumbers: [Math.min(maxP, Math.max(1, this.pageIndex + 1))], error: '' };
                }
                const rawText = String(document.getElementById('hcm-page-range-input')?.value ?? this.pageRangeText ?? '').trim();
                if (!rawText) {
                    return { valid: false, pageNumbers: [], error: `Vui lòng nhập số trang (VD: 1, 2 hoặc 1-${Math.min(3, maxP)}).` };
                }
                if (/[^0-9,\-\s]/.test(rawText)) {
                    return { valid: false, pageNumbers: [], error: 'Chỉ nhập số, dấu phẩy (,) và dấu gạch ngang (-).' };
                }
                const pickedSet = new Set();
                for (const seg of rawText.split(',')) {
                    const part = seg.trim();
                    if (!part) return { valid: false, pageNumbers: [], error: 'Định dạng trang bị dư dấu phẩy.' };
                    if (part.includes('-')) {
                        const bounds = part.split('-').map((x) => x.trim());
                        if (bounds.length !== 2 || !/^\d+$/.test(bounds[0]) || !/^\d+$/.test(bounds[1])) {
                            return { valid: false, pageNumbers: [], error: `Khoảng trang "${part}" không hợp lệ.` };
                        }
                        const start = parseInt(bounds[0], 10);
                        const end = parseInt(bounds[1], 10);
                        if (start < 1 || end < 1 || start > maxP || end > maxP || start > end) {
                            return { valid: false, pageNumbers: [], error: `Khoảng trang "${part}" nằm ngoài 1-${maxP}.` };
                        }
                        for (let p = start; p <= end; p++) pickedSet.add(p);
                    } else {
                        if (!/^\d+$/.test(part)) return { valid: false, pageNumbers: [], error: `Số trang "${part}" không hợp lệ.` };
                        const num = parseInt(part, 10);
                        if (num < 1 || num > maxP) return { valid: false, pageNumbers: [], error: `Trang ${num} không tồn tại (1-${maxP}).` };
                        pickedSet.add(num);
                    }
                }
                return { valid: true, pageNumbers: Array.from(pickedSet).sort((a, b) => a - b), error: '' };
            },

            updateSelectionUI() {
                const total = this.pages.length;
                const hintEl = document.getElementById('hcm-page-total-hint');
                const errEl = document.getElementById('hcm-page-range-error');
                const copyBtn = document.getElementById('btn-copy-hcm-images');
                const dlBtn = document.getElementById('btn-download-hcm-images');
                const printBtn = document.getElementById('btn-print-hcm-images');

                if (hintEl) hintEl.textContent = `Tổng: ${total} trang`;
                if (total === 0) {
                    if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }
                    if (copyBtn) copyBtn.disabled = true;
                    if (dlBtn) { dlBtn.textContent = 'TẢI ẢNH (0 TRANG)'; dlBtn.disabled = true; }
                    if (printBtn) printBtn.disabled = true;
                    return;
                }
                const sel = this.parseSelectedPages();
                if (errEl) {
                    errEl.classList.toggle('hidden', sel.valid);
                    errEl.textContent = sel.valid ? '' : sel.error;
                }
                if (copyBtn) copyBtn.disabled = this.isExporting;
                if (printBtn) printBtn.disabled = this.isExporting;
                if (dlBtn && !this.isExporting) {
                    if (!sel.valid) {
                        dlBtn.textContent = 'TẢI ẢNH (LỖI)';
                        dlBtn.disabled = true;
                    } else {
                        const cnt = sel.pageNumbers.length;
                        dlBtn.textContent = cnt === 1 ? 'TẢI 1 ẢNH (PNG)' : `TẢI BỘ ẢNH (${cnt} TRANG)`;
                        dlBtn.disabled = false;
                    }
                }
            },

            setStatus(msg, type = 'info') {
                const el = document.getElementById('hcm-status');
                if (!el) return;
                if (!msg) {
                    el.classList.add('hidden');
                    el.textContent = '';
                    return;
                }
                el.classList.remove('hidden');
                el.className = type === 'error'
                    ? 'text-[10.5px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1'
                    : (type === 'success'
                        ? 'text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1'
                        : 'text-[10.5px] font-semibold text-sky-700 bg-sky-50 border border-sky-100 rounded-lg px-2 py-1');
                el.textContent = msg;
            },

            async renderPreviewPage() {
                const grid = document.getElementById('hcm-images-grid');
                if (!grid) return;

                const seq = ++this.renderSeq;
                this.updateNavigation();

                if (this.pages.length === 0) {
                    grid.innerHTML = `
                        <div class="text-xs text-slate-500 text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300 px-4 space-y-2">
                            <div class="font-bold text-slate-700">Chưa có sản phẩm nào trong "Sản phẩm chờ in"</div>
                            <div>Hãy quay lại chọn sản phẩm từ <b>Chọn từ danh sách</b>, <b>Tải Excel</b>, <b>In từ ảnh</b> hoặc <b>Nhập tay</b> rồi mở lại <b>Tờ rơi</b>.</div>
                        </div>`;
                    return;
                }

                const pageObj = this.pages[this.pageIndex];
                if (!pageObj) return;

                grid.innerHTML = `
                    <div class="border border-slate-200 rounded-2xl p-3 bg-slate-50 space-y-2.5 shadow-sm">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-extrabold text-slate-800 truncate">${Utils.escapeHTML(pageObj.customTitle || 'DEAL HOT HÔM NAY')} (${pageObj.items.length} SP)</span>
                            <span class="font-mono text-[10.5px] text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded">${Utils.escapeHTML(pageObj.fileName)}</span>
                        </div>
                        <div id="hcm-page-preview-box" class="w-full min-h-[320px] bg-white rounded-xl border border-slate-200 flex items-center justify-center overflow-hidden">
                            <span class="text-xs text-slate-400 font-semibold px-4 text-center">Đang tạo trang ảnh ${pageObj.pageInCat}/${pageObj.totalCatPages}...</span>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-[11px] font-semibold text-slate-500">Bố cục tờ rơi 4×3 AVAKids • Trang ${pageObj.pageInCat}/${pageObj.totalCatPages}</span>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" onclick="HomeCommsManager.printSinglePage(${pageObj.globalIndex})" class="text-[11px] font-bold text-slate-700 hover:text-slate-950 bg-white border border-slate-200 px-2.5 py-1 rounded-lg transition cursor-pointer">🖨️ In trang này</button>
                                <button type="button" onclick="HomeCommsManager.downloadSinglePage(${pageObj.globalIndex})" class="text-[11px] font-bold text-sky-700 hover:text-sky-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg transition cursor-pointer">↓ Tải trang này</button>
                            </div>
                        </div>
                    </div>
                `;

                try {
                    await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pageObj);
                    if (this.renderSeq !== seq) return;
                    const box = document.getElementById('hcm-page-preview-box');
                    if (box && pageObj.dataUrl) {
                        box.classList.remove('min-h-[320px]');
                        box.innerHTML = `<img src="${pageObj.dataUrl}" alt="${Utils.escapeHTML(pageObj.fileName)}" class="w-full h-auto block">`;
                    }
                } catch (err) {
                    if (this.renderSeq !== seq) return;
                    const box = document.getElementById('hcm-page-preview-box');
                    if (box) {
                        box.innerHTML = `<span class="text-xs text-rose-600 font-semibold px-3 text-center">Lỗi tạo ảnh trang ${pageObj.pageInCat}: ${Utils.escapeHTML(err.message || String(err))}</span>`;
                    }
                }
            },

            async copyCurrentPageImage() {
                const pageObj = this.pages[this.pageIndex];
                if (!pageObj) return;
                const copyBtn = document.getElementById('btn-copy-hcm-images');
                if (copyBtn) {
                    copyBtn.disabled = true;
                    copyBtn.textContent = 'Đang tạo ảnh...';
                }
                try {
                    await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pageObj);
                    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
                        throw new Error('Trình duyệt không hỗ trợ copy ảnh trực tiếp');
                    }
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pageObj.pngBlob })]);
                    Utils.showToast(`Đã copy ${pageObj.fileName}! Dán (Ctrl+V) thẳng vào Zalo.`);
                } catch (err) {
                    alert('Không copy trực tiếp được ảnh trên trình duyệt này (' + (err.message || err) + '). Hệ thống sẽ tải trang ảnh PNG về máy.');
                    await this.downloadSinglePage(pageObj.globalIndex);
                } finally {
                    if (copyBtn) {
                        copyBtn.textContent = 'Copy trang này';
                        copyBtn.disabled = this.pages.length === 0 || this.isExporting;
                    }
                }
            },

            async downloadSinglePage(idx) {
                const pageObj = this.pages[idx];
                if (!pageObj) return;
                try {
                    await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pageObj);
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(pageObj.pngBlob);
                    a.download = pageObj.fileName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);
                    Utils.showToast(`Đã tải: ${pageObj.fileName}`);
                } catch (err) {
                    Utils.showToast(`Lỗi tải trang ${pageObj.fileName}: ${err.message || err}`);
                }
            },

            async downloadSelectedPages() {
                if (this.isExporting || this.pages.length === 0) return;
                const sel = this.parseSelectedPages();
                if (!sel.valid || sel.pageNumbers.length === 0) {
                    alert(sel.error || 'Vui lòng chọn trang hợp lệ.');
                    return;
                }
                const targetPages = sel.pageNumbers.map((n) => this.pages[n - 1]).filter(Boolean);
                if (targetPages.length >= 2 && typeof JSZip === 'undefined') {
                    alert('Chưa tải được thư viện JSZip để đóng gói file ZIP.');
                    return;
                }

                this.isExporting = true;
                this.updateSelectionUI();
                const dlBtn = document.getElementById('btn-download-hcm-images');
                try {
                    if (targetPages.length === 1) {
                        const pg = targetPages[0];
                        this.setStatus(`Đang tạo ảnh trang ${sel.pageNumbers[0]}...`, 'info');
                        if (dlBtn) dlBtn.textContent = 'Đang tạo ảnh...';
                        await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pg);
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(pg.pngBlob);
                        a.download = pg.fileName;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(a.href);
                        this.setStatus(`Hoàn tất: đã tải ${pg.fileName}`, 'success');
                        Utils.showToast(`Đã tải ${pg.fileName}`);
                        return;
                    }

                    const zip = new JSZip();
                    for (let i = 0; i < targetPages.length; i++) {
                        const pg = targetPages[i];
                        this.setStatus(`Đang tạo ảnh ${i + 1}/${targetPages.length}...`, 'info');
                        if (dlBtn) dlBtn.textContent = `Đang tạo ${i + 1}/${targetPages.length}...`;
                        await new Promise((r) => setTimeout(r, 15));
                        await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pg);
                        zip.file(pg.fileName, pg.pngBlob);
                    }
                    this.setStatus('Đang nén file ZIP...', 'info');
                    if (dlBtn) dlBtn.textContent = 'Đang nén ZIP...';
                    const zipBlob = await zip.generateAsync({
                        type: 'blob',
                        compression: 'DEFLATE',
                        compressionOptions: { level: 6 }
                    });
                    const now = new Date();
                    const dd = String(now.getDate()).padStart(2, '0');
                    const mm = String(now.getMonth() + 1).padStart(2, '0');
                    const yyyy = now.getFullYear();
                    const zipName = `AVAKids_TruyenThong_${dd}-${mm}-${yyyy}.zip`;
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(zipBlob);
                    a.download = zipName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);
                    this.setStatus(`Hoàn tất: ${zipName} (${targetPages.length} ảnh)`, 'success');
                    Utils.showToast(`Đã tải bộ ảnh ${targetPages.length} trang!`);
                } catch (err) {
                    const msg = `Lỗi xuất ảnh: ${err.message || err}`;
                    this.setStatus(msg, 'error');
                    alert(msg);
                } finally {
                    this.isExporting = false;
                    this.updateSelectionUI();
                }
            },

            async _runPrintPages(targetPages) {
                if (!Array.isArray(targetPages) || targetPages.length === 0 || this.isExporting) return;
                this.isExporting = true;
                this.updateSelectionUI();
                try {
                    this.setStatus(`Đang chuẩn bị in ${targetPages.length} trang...`, 'info');
                    await AdminDealTracker.printAlbumPageObjects(targetPages);
                    this.setStatus(`Đã gửi lệnh in ${targetPages.length} trang.`, 'success');
                } catch (err) {
                    this.setStatus(`Lỗi in ảnh: ${err.message || err}`, 'error');
                } finally {
                    this.isExporting = false;
                    this.updateSelectionUI();
                }
            },

            printSinglePage(idx) {
                const pg = this.pages[idx];
                if (!pg || this.isExporting) return;
                PrintRangeDialog.open({
                    title: 'Chọn trang muốn in (Tờ rơi 4×3)',
                    subtitle: `Tổng số ảnh đang có: ${this.pages.length} trang`,
                    totalPages: this.pages.length,
                    defaultMode: 'single',
                    defaultSingle: idx + 1,
                    defaultFrom: idx + 1,
                    defaultTo: this.pages.length,
                    onConfirm: (pageNumbers) => {
                        const targetPages = pageNumbers.map((n) => this.pages[n - 1]).filter(Boolean);
                        this._runPrintPages(targetPages);
                    }
                });
            },

            printSelectedPages() {
                if (this.isExporting || this.pages.length === 0) return;
                const currentPageNum = Math.min(this.pages.length, Math.max(1, (this.pageIndex || 0) + 1));
                let defaultMode = 'single';
                let defaultFrom = 1;
                let defaultTo = this.pages.length;
                if (this.downloadMode === 'all') {
                    defaultMode = 'all';
                } else if (this.downloadMode === 'custom') {
                    defaultMode = 'range';
                    const sel = this.parseSelectedPages();
                    if (sel.valid && sel.pageNumbers.length > 0) {
                        defaultFrom = sel.pageNumbers[0];
                        defaultTo = sel.pageNumbers[sel.pageNumbers.length - 1];
                    }
                }
                PrintRangeDialog.open({
                    title: 'Chọn trang muốn in (Tờ rơi 4×3)',
                    subtitle: `Tổng số ảnh đang có: ${this.pages.length} trang`,
                    totalPages: this.pages.length,
                    defaultMode,
                    defaultSingle: currentPageNum,
                    defaultFrom,
                    defaultTo,
                    onConfirm: (pageNumbers) => {
                        const targetPages = pageNumbers.map((n) => this.pages[n - 1]).filter(Boolean);
                        this._runPrintPages(targetPages);
                    }
                });
            }
        };

