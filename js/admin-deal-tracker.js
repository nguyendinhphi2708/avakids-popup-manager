        const AdminDealTracker = {
            rows: [],
            filteredRows: [],
            visibleLimit: 80,
            activeCommsPage: 'zalo-text',
            zaloDealImages: [],
            zaloAllCategories: [],
            dealSelectedGroups: new Set(),
            zaloMsgSelectedCategories: null,
            zaloSelectedCategories: null,
            zaloAlbumPages: [],
            zaloAlbumPageIndex: 0,
            zaloCategorySummaries: [],
            zaloDownloadMode: 'current',
            zaloPerCatPages: 3,
            zaloPageRangeText: '',
            yestSelectedCategories: null,
            yestAlbumPages: [],
            yestAlbumPageIndex: 0,
            yestCategorySummaries: [],
            yestDownloadMode: 'current',
            yestPerCatPages: 3,
            yestPageRangeText: '',
            yestFilterPrev: true,
            yestFilterAvg7: true,
            flashSelectedCategories: null,
            flashAlbumPages: [],
            flashAlbumPageIndex: 0,
            flashCategorySummaries: [],
            flashDownloadMode: 'current',
            flashPerCatPages: 3,
            flashPageRangeText: '',
            zaloStoreLine1: 'AVAKIDS 02 NGUYỄN SƠN - P. PHÚ THỌ HÒA, Q. TÂN PHÚ, TP.HCM',
            zaloStoreLine2: 'Mở cửa: 08:00 - 21:30 • Giao nhanh tận nhà • Nhắn Zalo tư vấn ngay',
            albumCustomSettings: {
                today: {
                    themeKey: 'pink',
                    headerStyle: 'shock2026',
                    customHeaderColor: '#DC1467',
                    customFooterColor: '#FACC15',
                    useCustomHeader: false,
                    useCustomFooter: false,
                    badgeText: '',
                    applyTime: '',
                    titleText: 'DEAL HOT HÔM NAY',
                    subTitleText: '',
                    packMode: 'fill'
                },
                yesterday: {
                    themeKey: 'pink',
                    headerStyle: 'shock2026',
                    customHeaderColor: '#DC1467',
                    customFooterColor: '#FACC15',
                    useCustomHeader: false,
                    useCustomFooter: false,
                    badgeText: '',
                    applyTime: '',
                    titleText: 'TOP SẢN PHẨM RẺ HƠN HÔM QUA & TỐT NHẤT 7 NGÀY',
                    subTitleText: '',
                    packMode: 'fill'
                },
                flash: {
                    themeKey: 'red',
                    headerStyle: 'flash_lightning',
                    customHeaderColor: '#DC2626',
                    customFooterColor: '#FACC15',
                    useCustomHeader: false,
                    useCustomFooter: false,
                    badgeText: 'FLASH SALE HÔM NAY',
                    applyTime: '',
                    titleText: 'FLASH SALES HÔM NAY',
                    subTitleText: '',
                    packMode: 'fill'
                }
            },
            zaloImagePage: 0,
            zaloImagesPerPage: 2,
            _isExportingZip: false,
            quickFilter: 'all',
            customTemplateBuffer: null,
            customTemplateName: '',
            usingFallbackCatalog: false,
            loadedOnce: false,
            _zaloOutsideListenerBound: false,

            init() {
                this.loadSavedStoreInfo();
                this.loadSavedAlbumCustomSettings();
                if (!this._zaloOutsideListenerBound && typeof document !== 'undefined' && document.addEventListener) {
                    this._zaloOutsideListenerBound = true;
                    document.addEventListener('click', (evt) => {
                        ['today', 'yesterday', 'flash'].forEach((sc) => {
                            const cfg = this.getAlbumScopeConfig(sc);
                            const wrap = document.getElementById(`${cfg.prefix}-cat-dropdown-wrap`);
                            const menu = document.getElementById(`${cfg.prefix}-cat-dropdown-menu`);
                            if (wrap && menu && !menu.classList.contains('hidden') && !wrap.contains(evt.target)) {
                                menu.classList.add('hidden');
                            }
                        });
                        const dgWrap = document.getElementById('deal-group-dropdown-wrap');
                        const dgMenu = document.getElementById('deal-group-dropdown-menu');
                        if (dgWrap && dgMenu && !dgMenu.classList.contains('hidden') && !dgWrap.contains(evt.target)) {
                            dgMenu.classList.add('hidden');
                        }
                        const tgWrap = document.getElementById('tg-cat-dropdown-wrap');
                        const tgMenu = document.getElementById('tg-cat-dropdown-menu');
                        if (tgWrap && tgMenu && !tgMenu.classList.contains('hidden') && !tgWrap.contains(evt.target)) {
                            tgMenu.classList.add('hidden');
                        }
                    });
                }
                if (!this.loadedOnce) {
                    this.loadedOnce = true;
                    this.loadAnalytics(false);
                }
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

            formatVnd(num) {
                if (num === null || num === undefined || num === '') return '--';
                const n = Number(num);
                if (!Number.isFinite(n)) return '--';
                return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
            },

            updateLoadProgressUI(opts = {}) {
                const bar = document.getElementById('deal-load-progress-bar');
                const stagePill = document.getElementById('deal-load-stage-pill');
                const statusEl = document.getElementById('deal-load-status-text');
                const countEl = document.getElementById('deal-load-count-text');
                const elapsedEl = document.getElementById('deal-load-elapsed');
                const pctEl = document.getElementById('deal-load-progress-pct');
                const fillEl = document.getElementById('deal-load-progress-fill');
                const detailEl = document.getElementById('deal-load-detail-text');
                const sampleBadge = document.getElementById('deal-sample-days-info');

                if (bar) bar.classList.toggle('hidden', opts.visible === false);

                const state = opts.state || 'loading'; // 'loading' | 'done' | 'error'
                const pct = Math.min(100, Math.max(0, Math.round(Number(opts.pct ?? 0))));

                const pinkLoader = document.getElementById('comms-pink-block-loader');
                const pinkBlocks = document.querySelectorAll('#comms-pink-blocks [data-block-idx]');
                const pinkPct = document.getElementById('comms-pink-block-pct');
                if (pinkLoader) {
                    const showPink = opts.visible !== false && state === 'loading';
                    pinkLoader.classList.toggle('hidden', !showPink);
                    if (showPink) {
                        const filled = Math.max(1, Math.min(10, Math.round(pct / 10)));
                        pinkBlocks.forEach((b, i) => {
                            b.className = i < filled
                                ? 'w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] bg-white shadow-sm transition-colors duration-150'
                                : 'w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] bg-white/25 transition-colors duration-150';
                        });
                        if (pinkPct) pinkPct.textContent = `${pct} %`;
                    }
                }
                if (pctEl) {
                    pctEl.textContent = `${pct}%`;
                    pctEl.className = state === 'error'
                        ? 'text-xs font-black text-rose-600'
                        : (state === 'done' ? 'text-xs font-black text-emerald-700' : 'text-xs font-black text-sky-700');
                }
                if (fillEl) {
                    fillEl.style.width = `${pct}%`;
                    fillEl.className = state === 'error'
                        ? 'h-full bg-rose-500 rounded-full transition-all duration-300'
                        : (state === 'done'
                            ? 'h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300'
                            : 'h-full bg-gradient-to-r from-sky-500 to-ava-pink rounded-full transition-all duration-300');
                }
                if (stagePill && opts.stage !== undefined) {
                    stagePill.textContent = opts.stage;
                    stagePill.className = state === 'error'
                        ? 'text-[10.5px] font-extrabold px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 border border-rose-200 shrink-0'
                        : (state === 'done'
                            ? 'text-[10.5px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 border border-emerald-200 shrink-0'
                            : 'text-[10.5px] font-extrabold px-2 py-0.5 rounded-md bg-sky-100 text-sky-700 border border-sky-200 shrink-0');
                }
                if (statusEl && opts.status !== undefined) statusEl.textContent = opts.status;
                if (detailEl && opts.detail !== undefined) detailEl.textContent = opts.detail;

                if (countEl && opts.loaded !== undefined) {
                    const loadedNum = Number(opts.loaded || 0).toLocaleString('vi-VN');
                    const totalNum = opts.total ? Number(opts.total).toLocaleString('vi-VN') : '';
                    countEl.textContent = totalNum ? `${loadedNum} / ${totalNum} SP` : `${loadedNum} SP`;
                }
                if (elapsedEl && opts.elapsedSec !== undefined) {
                    elapsedEl.textContent = `${Number(opts.elapsedSec).toFixed(1)}s`;
                }

                if (sampleBadge && state === 'loading') {
                    const loadedNum = opts.loaded ? Number(opts.loaded).toLocaleString('vi-VN') : '';
                    const totalNum = opts.total ? Number(opts.total).toLocaleString('vi-VN') : '';
                    if (loadedNum && totalNum) {
                        sampleBadge.textContent = `Đang tải ${loadedNum}/${totalNum} SP (${pct}%)`;
                    } else if (loadedNum) {
                        sampleBadge.textContent = `Đang tải ${loadedNum} SP (${pct}%)`;
                    } else {
                        sampleBadge.textContent = `Đang tải dữ liệu (${pct}%)...`;
                    }
                    sampleBadge.className = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200';
                }

                const pubStatus = document.getElementById('comms-public-load-status');
                const pubReloadBtn = document.getElementById('btn-comms-reload-data');
                if (pubStatus) {
                    if (state === 'loading') {
                        const loadedStr = opts.loaded ? Number(opts.loaded).toLocaleString('vi-VN') : '';
                        pubStatus.textContent = loadedStr ? `Đang tải giá (${loadedStr} SP • ${pct}%)...` : `Đang tải giá (${pct}%)...`;
                        pubStatus.className = 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 animate-pulse';
                    } else if (state === 'done') {
                        pubStatus.textContent = 'Đã tải xong';
                        pubStatus.className = 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200';
                    } else if (state === 'error') {
                        pubStatus.textContent = 'Lỗi tải dữ liệu — bấm Tải lại giá';
                        pubStatus.className = 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200';
                    }
                }
                if (pubReloadBtn) {
                    pubReloadBtn.disabled = state === 'loading';
                    const btnSpan = pubReloadBtn.querySelector('span');
                    if (btnSpan) btnSpan.textContent = state === 'loading' ? 'Đang tải...' : 'Tải lại giá';
                }
            },

            async fetchPagedSupabase(tableOrView, selectCols, orderCol, onProgress = null) {
                const all = [];
                const pageSize = 1000;
                let offset = 0;
                let totalCount = null;
                let batchIndex = 0;

                if (typeof onProgress === 'function') {
                    onProgress({ loaded: 0, total: null, batch: 1, pct: 6 });
                }

                while (true) {
                    batchIndex += 1;
                    const from = offset;
                    const to = offset + pageSize - 1;
                    const url = `${SUPABASE_URL}/rest/v1/${tableOrView}?select=${encodeURIComponent(selectCols)}&order=${encodeURIComponent(orderCol)}`;
                    const reqHeaders = {
                        apikey: SUPABASE_ANON_KEY,
                        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                        Range: `${from}-${to}`,
                        'Range-Unit': 'items'
                    };
                    if (offset === 0) {
                        reqHeaders.Prefer = 'count=exact';
                    }

                    const res = await fetch(url, { headers: reqHeaders });
                    if (!res.ok) {
                        const errText = await res.text();
                        const err = new Error(`HTTP ${res.status}: ${errText}`);
                        err.status = res.status;
                        throw err;
                    }

                    if (totalCount === null && res.headers && typeof res.headers.get === 'function') {
                        const cr = res.headers.get('content-range') || res.headers.get('Content-Range') || '';
                        const mTotal = String(cr).match(/\/(\d+)$/);
                        if (mTotal) totalCount = Number(mTotal[1]);
                    }

                    const chunk = await res.json();
                    if (!Array.isArray(chunk) || chunk.length === 0) break;
                    all.push(...chunk);

                    if (typeof onProgress === 'function') {
                        const pct = (totalCount && totalCount > 0)
                            ? Math.min(86, Math.max(8, Math.round(6 + (all.length / totalCount) * 80)))
                            : Math.min(82, Math.round(12 + 70 * (1 - Math.exp(-batchIndex * 0.35))));
                        onProgress({ loaded: all.length, total: totalCount, batch: batchIndex, pct });
                    }

                    if (chunk.length < pageSize) break;
                    offset += pageSize;
                }
                return all;
            },

            async loadAnalytics(forceToast = false) {
                if (this._isLoadingAnalytics) return;
                this._isLoadingAnalytics = true;

                const tbody = document.getElementById('deal-table-tbody');
                const noticeEl = document.getElementById('deal-migration-notice');
                const refreshBtn = document.getElementById('btn-refresh-deal-analytics');
                const refreshIcon = document.getElementById('deal-refresh-icon');

                if (this._hideLoadProgressTimer) {
                    clearTimeout(this._hideLoadProgressTimer);
                    this._hideLoadProgressTimer = null;
                }
                if (this._loadElapsedTimer) {
                    clearInterval(this._loadElapsedTimer);
                    this._loadElapsedTimer = null;
                }

                if (refreshBtn) refreshBtn.disabled = true;
                if (refreshIcon) refreshIcon.classList.add('animate-spin');
                if (tbody && this.rows.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="7" class="text-center p-10 text-slate-400">Đang tải dữ liệu phân tích biến động giá...</td></tr>';
                }

                const startedAt = Date.now();
                const getElapsed = () => (Date.now() - startedAt) / 1000;
                this.updateLoadProgressUI({
                    visible: true,
                    state: 'loading',
                    stage: 'Kết nối Supabase',
                    status: 'Đang kết nối dữ liệu biến động giá 7 ngày...',
                    detail: 'Đang gửi yêu cầu truy vấn bảng phân tích giá theo lô (1.000 SP/lần)...',
                    loaded: 0,
                    total: null,
                    elapsedSec: 0,
                    pct: 5
                });

                this._loadElapsedTimer = setInterval(() => {
                    const elapsedEl = document.getElementById('deal-load-elapsed');
                    if (elapsedEl) elapsedEl.textContent = `${getElapsed().toFixed(1)}s`;
                }, 150);

                try {
                    try {
                        const cols = 'sku,product_name,category_group,sub_category,brand,original_price,current_price,discount_pct,price_type,promo_text,is_flash_sale,updated_at,product_url,image_url,price_date,prev_day_price,prev_price_date,prev_promo_text,has_promo,promo_changed,avg_7d_price,sample_days_7d,min_7d_price,diff_vs_prev,pct_vs_prev,diff_vs_avg7d,pct_vs_avg7d,is_cheaper_than_prev,is_cheaper_than_avg7d,is_best_deal_today,is_7d_low';
                        const data = await this.fetchPagedSupabase('v_price_analytics_today', cols, 'sku.asc', (pg) => {
                            this.updateLoadProgressUI({
                                visible: true,
                                state: 'loading',
                                stage: `Lô #${pg.batch}`,
                                status: pg.loaded > 0 ? 'Đang tải dữ liệu biến động giá 7 ngày...' : 'Đang tải lô dữ liệu đầu tiên...',
                                detail: pg.total
                                    ? `Đã nhận ${pg.loaded.toLocaleString('vi-VN')} / ${pg.total.toLocaleString('vi-VN')} sản phẩm từ view phân tích...`
                                    : `Đã nhận ${pg.loaded.toLocaleString('vi-VN')} sản phẩm...`,
                                loaded: pg.loaded,
                                total: pg.total,
                                elapsedSec: getElapsed(),
                                pct: pg.pct
                            });
                        });
                        this.rows = data;
                        this.usingFallbackCatalog = false;
                        if (noticeEl) noticeEl.classList.add('hidden');
                        try {
                            const webRows = await this.fetchPagedSupabase('product_web_ids', 'product_code,web_product_id', 'product_code.asc');
                            const map = {};
                            (webRows || []).forEach((w) => {
                                const code = String(w.product_code || '').trim();
                                const wid = String(w.web_product_id || '').trim();
                                if (code && wid) map[code] = wid;
                            });
                            this.webIdBySku = map;
                            this.rows.forEach((r) => {
                                const k = String(r.sku || '').trim();
                                if (k && map[k]) r.web_id = map[k];
                            });
                        } catch (_) {}
                    } catch (err) {
                        // Fallback nhẹ nếu chưa chạy SQL migration v_price_analytics_today
                        try {
                            this.updateLoadProgressUI({
                                visible: true,
                                state: 'loading',
                                stage: 'Dự phòng',
                                status: 'Đang tải danh mục giá hiện tại (product_catalog)...',
                                detail: 'Chưa có view lịch sử 7 ngày, tự động chuyển sang tải bảng danh mục chuẩn...',
                                elapsedSec: getElapsed(),
                                pct: 20
                            });
                            const catCols = 'product_code,product_name,category_group,sub_category,brand,original_price,sale_price,discount_pct,price_type,promo_text,is_flash_sale,updated_at';
                            const rawCat = await this.fetchPagedSupabase('product_catalog', catCols, 'id.asc', (pg) => {
                                this.updateLoadProgressUI({
                                    visible: true,
                                    state: 'loading',
                                    stage: `Lô #${pg.batch}`,
                                    status: 'Đang tải dữ liệu từ product_catalog...',
                                    detail: pg.total
                                        ? `Đã nhận ${pg.loaded.toLocaleString('vi-VN')} / ${pg.total.toLocaleString('vi-VN')} sản phẩm...`
                                        : `Đã nhận ${pg.loaded.toLocaleString('vi-VN')} sản phẩm...`,
                                    loaded: pg.loaded,
                                    total: pg.total,
                                    elapsedSec: getElapsed(),
                                    pct: pg.pct
                                });
                            });
                            this.rows = rawCat.map((r) => {
                                const pTxt = String(r.promo_text || '').trim();
                                const hasPr = Boolean(pTxt && pTxt.toLowerCase() !== 'không có');
                                return {
                                    sku: r.product_code,
                                    product_name: r.product_name,
                                    category_group: r.category_group,
                                    sub_category: r.sub_category,
                                    brand: r.brand,
                                    original_price: Number(r.original_price || 0),
                                    current_price: Number(r.sale_price || 0),
                                    discount_pct: Number(r.discount_pct || 0),
                                    price_type: r.price_type,
                                    promo_text: pTxt || 'Không có',
                                    is_flash_sale: Boolean(r.is_flash_sale),
                                    updated_at: r.updated_at,
                                    product_url: r.product_code ? `https://www.avakids.com/tim-kiem?key=${encodeURIComponent(r.product_code)}` : 'https://www.avakids.com/',
                                    image_url: '',
                                    prev_day_price: null,
                                    prev_promo_text: null,
                                    has_promo: hasPr,
                                    promo_changed: false,
                                    avg_7d_price: null,
                                    sample_days_7d: 0,
                                    min_7d_price: Number(r.sale_price || 0),
                                    diff_vs_prev: null,
                                    pct_vs_prev: null,
                                    diff_vs_avg7d: null,
                                    pct_vs_avg7d: null,
                                    is_cheaper_than_prev: false,
                                    is_cheaper_than_avg7d: false,
                                    is_best_deal_today: false,
                                    is_7d_low: false
                                };
                            });
                            this.usingFallbackCatalog = true;
                            if (noticeEl) noticeEl.classList.remove('hidden');
                        } catch (fallbackErr) {
                            this.updateLoadProgressUI({
                                visible: true,
                                state: 'error',
                                stage: 'Lỗi tải',
                                status: 'Không thể tải dữ liệu từ Supabase',
                                detail: fallbackErr.message || 'Lỗi kết nối không xác định',
                                elapsedSec: getElapsed(),
                                pct: 100
                            });
                            if (tbody) {
                                tbody.innerHTML = `<tr><td colspan="7" class="text-center p-8 text-rose-600">Không tải được dữ liệu: ${Utils.escapeHTML(fallbackErr.message)}</td></tr>`;
                            }
                            return;
                        }
                    }

                    const totalRows = this.rows.length;
                    this.updateLoadProgressUI({
                        visible: true,
                        state: 'loading',
                        stage: 'Tổng hợp KPI',
                        status: 'Đang phân loại ngành hàng & tính biến động 7 ngày...',
                        detail: `Đang xử lý ${totalRows.toLocaleString('vi-VN')} sản phẩm, dựng bộ lọc và tạo trang ảnh Zalo...`,
                        loaded: totalRows,
                        total: totalRows,
                        elapsedSec: getElapsed(),
                        pct: 92
                    });
                    await new Promise((r) => setTimeout(r, 0));

                    this.populateCategoryFilter();
                    this.updateKPIsAndMeta();
                    const latestLoadedUpd = this.rows.find((r) => r.updated_at)?.updated_at || new Date().toLocaleString('vi-VN');
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Giá & Khuyến mãi được cập nhật từ website avakids.com lúc: ${latestLoadedUpd}`);
                    }
                    this.applyFiltersAndRender();

                    const totalSec = getElapsed();
                    this.updateLoadProgressUI({
                        visible: true,
                        state: 'done',
                        stage: 'Hoàn tất',
                        status: `Đã tải xong ${totalRows.toLocaleString('vi-VN')} sản phẩm`,
                        detail: `Dữ liệu biến động giá & thẻ deal Zalo đã sẵn sàng (${totalSec.toFixed(1)}s).`,
                        loaded: totalRows,
                        total: totalRows,
                        elapsedSec: totalSec,
                        pct: 100
                    });
                    this._hideLoadProgressTimer = setTimeout(() => {
                        const bar = document.getElementById('deal-load-progress-bar');
                        if (bar && !this._isLoadingAnalytics) bar.classList.add('hidden');
                    }, 4500);

                    if (forceToast) Utils.showToast(`Đã làm mới bảng biến động giá (${this.rows.length.toLocaleString('vi-VN')} SP)`);
                } finally {
                    this._isLoadingAnalytics = false;
                    if (this._loadElapsedTimer) {
                        clearInterval(this._loadElapsedTimer);
                        this._loadElapsedTimer = null;
                    }
                    if (refreshBtn) refreshBtn.disabled = false;
                    if (refreshIcon) refreshIcon.classList.remove('animate-spin');
                }
            },

            getAlbumScopeConfig(scope = 'today') {
                if (scope === 'yesterday') {
                    return {
                        scope: 'yesterday',
                        prefix: 'yest',
                        selectedKey: 'yestSelectedCategories',
                        pagesKey: 'yestAlbumPages',
                        pageIndexKey: 'yestAlbumPageIndex',
                        summariesKey: 'yestCategorySummaries',
                        modeKey: 'yestDownloadMode',
                        perCatKey: 'yestPerCatPages',
                        rangeKey: 'yestPageRangeText',
                        presetAttr: 'data-yest-per-cat-preset',
                        activeTabBtnCls: 'py-1 px-1 rounded-md bg-white text-pink-700 shadow-sm transition cursor-pointer truncate',
                        activePresetCls: 'px-2 py-0.5 rounded bg-pink-600 border border-pink-600 text-[10.5px] font-bold text-white transition cursor-pointer',
                        idlePresetCls: 'px-2 py-0.5 rounded bg-white border border-slate-200 text-[10.5px] font-bold text-slate-700 hover:border-pink-600 hover:text-pink-700 transition cursor-pointer',
                        zipPrefix: 'AVAKIDS_DEAL_HOM_QUA'
                    };
                }
                if (scope === 'flash') {
                    return {
                        scope: 'flash',
                        prefix: 'flash',
                        selectedKey: 'flashSelectedCategories',
                        pagesKey: 'flashAlbumPages',
                        pageIndexKey: 'flashAlbumPageIndex',
                        summariesKey: 'flashCategorySummaries',
                        modeKey: 'flashDownloadMode',
                        perCatKey: 'flashPerCatPages',
                        rangeKey: 'flashPageRangeText',
                        presetAttr: 'data-flash-per-cat-preset',
                        activeTabBtnCls: 'py-1 px-1 rounded-md bg-white text-rose-700 shadow-sm transition cursor-pointer truncate',
                        activePresetCls: 'px-2 py-0.5 rounded bg-rose-600 border border-rose-600 text-[10.5px] font-bold text-white transition cursor-pointer',
                        idlePresetCls: 'px-2 py-0.5 rounded bg-white border border-slate-200 text-[10.5px] font-bold text-slate-700 hover:border-rose-600 hover:text-rose-700 transition cursor-pointer',
                        zipPrefix: 'AVAKIDS_FLASH_SALES'
                    };
                }
                return {
                    scope: 'today',
                    prefix: 'zalo',
                    selectedKey: 'zaloSelectedCategories',
                    pagesKey: 'zaloAlbumPages',
                    pageIndexKey: 'zaloAlbumPageIndex',
                    summariesKey: 'zaloCategorySummaries',
                    modeKey: 'zaloDownloadMode',
                    perCatKey: 'zaloPerCatPages',
                    rangeKey: 'zaloPageRangeText',
                    presetAttr: 'data-per-cat-preset',
                    activeTabBtnCls: 'py-1 px-1 rounded-md bg-white text-sky-700 shadow-sm transition cursor-pointer truncate',
                    activePresetCls: 'px-2 py-0.5 rounded bg-ava-pink border border-ava-pink text-[10.5px] font-bold text-white transition cursor-pointer',
                    idlePresetCls: 'px-2 py-0.5 rounded bg-white border border-slate-200 text-[10.5px] font-bold text-slate-700 hover:border-ava-pink hover:text-ava-pink transition cursor-pointer',
                    zipPrefix: 'AVAKIDS_DEAL_HOT'
                };
            },

            switchCommsPage(pageName) {
                const pages = ['zalo-text', 'today', 'yesterday', 'flash'];
                const target = pages.includes(pageName) ? pageName : 'zalo-text';
                this.activeCommsPage = target;

                const btnStyles = {
                    'zalo-text': 'px-3.5 py-2 rounded-lg text-xs font-extrabold bg-white text-sky-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer',
                    today: 'px-3.5 py-2 rounded-lg text-xs font-extrabold bg-white text-sky-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer',
                    yesterday: 'px-3.5 py-2 rounded-lg text-xs font-extrabold bg-white text-pink-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer',
                    flash: 'px-3.5 py-2 rounded-lg text-xs font-extrabold bg-white text-rose-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer'
                };
                const idleBtn = 'px-3.5 py-2 rounded-lg text-xs font-extrabold text-slate-600 hover:text-slate-900 transition flex items-center gap-1.5 cursor-pointer';

                pages.forEach((p) => {
                    const panel = document.getElementById(`comms-page-${p}`);
                    const btn = document.getElementById(`btn-comms-page-${p}`);
                    if (panel) panel.classList.toggle('hidden', p !== target);
                    if (btn) btn.className = p === target ? btnStyles[p] : idleBtn;
                });

                const tabDescriptions = {
                    'zalo-text': 'Tin nhắn Zalo: Tổng hợp Deal Hot hôm nay & sản phẩm rẻ hơn hôm qua để copy gửi nhóm.',
                    today: 'Deal hot hôm nay: Giá & Khuyến mãi đang giảm sốc hôm nay.',
                    yesterday: '',
                    flash: 'Deal Flash sales: Sản phẩm Flash sales hôm nay.'
                };
                const descEl = document.getElementById('comms-active-tab-desc');
                if (descEl) { const dt = tabDescriptions[target] || ''; descEl.textContent = dt; descEl.classList.toggle('hidden', !dt); }

                if (target === 'today' && (this.zaloAlbumPages || []).length === 0 && (this.rows || []).length > 0) {
                    this.refreshAlbumImagesFromSelection('today');
                } else if (target === 'yesterday') {
                    this.refreshAlbumImagesFromSelection('yesterday');
                } else if (target === 'flash') {
                    this.refreshAlbumImagesFromSelection('flash');
                } else if (target === 'zalo-text') {
                    this.renderZaloMessage();
                }
                if (typeof feather !== 'undefined') feather.replace();
            },

            onCommsTabActivated() {
                this.switchCommsPage(this.activeCommsPage || 'zalo-text');
                if ((this.rows || []).length > 0) {
                    this.refreshAlbumImagesFromSelection('today');
                    this.refreshAlbumImagesFromSelection('yesterday');
                    this.refreshAlbumImagesFromSelection('flash');
                }
            },

            onCommsMsgFilterChange() {
                const msgSel = document.getElementById('zalo-msg-cat-select');
                if (msgSel) {
                    this.dealSelectedGroups = msgSel.value ? new Set([msgSel.value]) : new Set();
                    this.renderDealGroupCheckboxes();
                }
                this.applyFiltersAndRender();
            },

            isRowCheaperThanPrev(r) {
                if (!r) return false;
                if (r.is_cheaper_than_prev) return true;
                const cur = Number(r.current_price || 0);
                const prev = r.prev_day_price !== null && r.prev_day_price !== undefined ? Number(r.prev_day_price) : null;
                if (prev !== null && prev > 0 && cur > 0 && cur < prev) return true;
                if (r.diff_vs_prev !== null && r.diff_vs_prev !== undefined && Number(r.diff_vs_prev) < 0) return true;
                if (r.pct_vs_prev !== null && r.pct_vs_prev !== undefined && Number(r.pct_vs_prev) < 0) return true;
                return false;
            },

            isRowCheaperThanAvg7(r) {
                if (!r) return false;
                if (r.is_cheaper_than_avg7d) return true;
                const cur = Number(r.current_price || 0);
                const avg7 = r.avg_7d_price !== null && r.avg_7d_price !== undefined ? Number(r.avg_7d_price) : null;
                if (avg7 !== null && avg7 > 0 && cur > 0 && cur < avg7) return true;
                if (r.diff_vs_avg7d !== null && r.diff_vs_avg7d !== undefined && Number(r.diff_vs_avg7d) < 0) return true;
                if (r.pct_vs_avg7d !== null && r.pct_vs_avg7d !== undefined && Number(r.pct_vs_avg7d) < 0) return true;
                return false;
            },

            matchesYesterdayCriteria(r, usePrev, useAvg7) {
                if (!usePrev && !useAvg7) return false;
                const prevOk = this.isRowCheaperThanPrev(r);
                const avg7Ok = this.isRowCheaperThanAvg7(r);
                if (usePrev && useAvg7) return prevOk || avg7Ok;
                if (usePrev) return prevOk;
                return avg7Ok;
            },

            updateYesterdayDataStatusUI() {
                const rows = this.rows || [];
                const prevChk = document.getElementById('yest-cond-prev');
                const avg7Chk = document.getElementById('yest-cond-avg7');
                const usePrev = prevChk ? Boolean(prevChk.checked) : Boolean(this.yestFilterPrev);
                const useAvg7 = avg7Chk ? Boolean(avg7Chk.checked) : Boolean(this.yestFilterAvg7);
                this.yestFilterPrev = usePrev;
                this.yestFilterAvg7 = useAvg7;

                const cheaperPrevCount = rows.filter((r) => this.isRowCheaperThanPrev(r)).length;
                const cheaperAvg7Count = rows.filter((r) => this.isRowCheaperThanAvg7(r)).length;
                const prevHasDataCount = rows.filter((r) => r.prev_day_price !== null && r.prev_day_price !== undefined && Number(r.prev_day_price) > 0).length;
                const avg7HasDataCount = rows.filter((r) => r.avg_7d_price !== null && r.avg_7d_price !== undefined && Number(r.avg_7d_price) > 0).length;
                const maxSamples = rows.reduce((mx, r) => Math.max(mx, Number(r.sample_days_7d || 0)), 0);

                const prevCntEl = document.getElementById('yest-cond-prev-count');
                const avg7CntEl = document.getElementById('yest-cond-avg7-count');
                if (prevCntEl) prevCntEl.textContent = cheaperPrevCount.toLocaleString('vi-VN');
                if (avg7CntEl) avg7CntEl.textContent = cheaperAvg7Count.toLocaleString('vi-VN');

                const noticeEl = document.getElementById('yest-data-notice');
                if (!noticeEl) return;

                const msgs = [];
                if (rows.length > 0 && this.usingFallbackCatalog) {
                    msgs.push('Chưa có view lịch sử 7 ngày (v_price_analytics_today): thiếu dữ liệu so sánh hôm qua & TB 7 ngày.');
                } else if (rows.length > 0 && prevHasDataCount === 0 && avg7HasDataCount === 0) {
                    msgs.push('Chưa có dữ liệu so sánh hôm qua & TB 7 ngày (đang ở ngày đầu tiên ghi nhận giá).');
                } else if (!usePrev && !useAvg7) {
                    msgs.push('Vui lòng tích chọn ít nhất 1 tiêu chí ("Giá thấp hơn hôm qua" hoặc "Thấp hơn trung bình 7 ngày").');
                } else if (rows.length > 0) {
                    if (usePrev && prevHasDataCount === 0) {
                        msgs.push('Chưa có dữ liệu giá ngày hôm qua trong danh mục hiện tại.');
                    }
                    if (useAvg7 && maxSamples > 0 && maxSamples < 7) {
                        msgs.push(`Lịch sử 7 ngày mới tích lũy ${maxSamples}/7 ngày (đang lọc theo số ngày đã có mẫu).`);
                    } else if (useAvg7 && avg7HasDataCount === 0) {
                        msgs.push('Chưa có dữ liệu trung bình 7 ngày để đối chiếu.');
                    }
                }

                if (msgs.length > 0) {
                    noticeEl.textContent = msgs.join(' ');
                    noticeEl.classList.remove('hidden');
                } else {
                    noticeEl.textContent = '';
                    noticeEl.classList.add('hidden');
                }
            },

            onYesterdayCriteriaChange() {
                if (this._isExportingZip) return;
                const prevChk = document.getElementById('yest-cond-prev');
                const avg7Chk = document.getElementById('yest-cond-avg7');
                if (prevChk) this.yestFilterPrev = Boolean(prevChk.checked);
                if (avg7Chk) this.yestFilterAvg7 = Boolean(avg7Chk.checked);
                this.yestAlbumPageIndex = 0;
                this.refreshAlbumImagesFromSelection('yesterday');
            },

            toggleDealGroupDropdown(evt) {
                if (evt && evt.stopPropagation) evt.stopPropagation();
                const menu = document.getElementById('deal-group-dropdown-menu');
                if (menu) menu.classList.toggle('hidden');
            },

            renderDealGroupCheckboxes() {
                const listEl = document.getElementById('deal-group-checkbox-list');
                const lblEl = document.getElementById('deal-group-dropdown-label');
                const groups = this.zaloAllCategories || [];
                const valid = new Set(groups);
                if (!(this.dealSelectedGroups instanceof Set)) this.dealSelectedGroups = new Set();
                this.dealSelectedGroups = new Set(Array.from(this.dealSelectedGroups).filter((g) => valid.has(g)));

                if (listEl) {
                    if (groups.length === 0) {
                        listEl.innerHTML = '<div class="text-slate-400 text-[10.5px] py-2 text-center">Chưa có danh sách nhóm ngành.</div>';
                    } else {
                        listEl.innerHTML = groups.map((g, i) => {
                            const checked = this.dealSelectedGroups.has(g) ? 'checked' : '';
                            return `
                                <label class="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-pink-50/70 cursor-pointer select-none">
                                    <input type="checkbox" id="deal-group-cb-${i}" value="${Utils.escapeHTML(g)}" ${checked} onchange="AdminDealTracker.onDealGroupCheckboxChange()" class="w-3.5 h-3.5 rounded accent-ava-pink cursor-pointer shrink-0">
                                    <span class="truncate font-medium text-slate-700">${Utils.escapeHTML(g)}</span>
                                </label>
                            `;
                        }).join('');
                    }
                }
                if (lblEl) {
                    const cnt = this.dealSelectedGroups.size;
                    if (cnt === 0) lblEl.textContent = `-- Tất cả nhóm ngành (${groups.length}) --`;
                    else if (cnt === 1) lblEl.textContent = Array.from(this.dealSelectedGroups)[0];
                    else lblEl.textContent = `Đã chọn ${cnt}/${groups.length} nhóm ngành`;
                }
            },

            selectAllDealGroups(selectAll) {
                this.dealSelectedGroups = selectAll ? new Set(this.zaloAllCategories || []) : new Set();
                this.renderDealGroupCheckboxes();
                this.onFilterChange();
            },

            onDealGroupCheckboxChange() {
                const listEl = document.getElementById('deal-group-checkbox-list');
                const nextSet = new Set();
                if (listEl) {
                    listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
                        if (cb.checked) nextSet.add(cb.value);
                    });
                }
                this.dealSelectedGroups = nextSet;
                this.renderDealGroupCheckboxes();
                this.onFilterChange();
            },

            getCategoryPriorityRank(catName) {
                const norm = this.stripDiacritics(catName || '');
                if (!norm) return 900;
                if (norm.includes('sua')) return 1;
                if (norm.includes('bim') || /\bta\b/.test(norm)) return 2;
                if (norm.includes('thuc pham')) return 3;
                if (norm.includes('cham soc me') || norm.includes('my pham')) return 4;
                if (norm.includes('suc khoe') || norm.includes('vitamin')) return 5;
                if (norm.includes('gia dung') || norm.includes('do dung')) return 6;
                if (norm.includes('do choi')) return 7;
                if (norm.includes('thoi trang')) return 999;
                return 100;
            },

            sortCategoriesByPriority(list) {
                return [...(list || [])].sort((a, b) => {
                    const ra = this.getCategoryPriorityRank(a);
                    const rb = this.getCategoryPriorityRank(b);
                    if (ra !== rb) return ra - rb;
                    return String(a || '').localeCompare(String(b || ''), 'vi');
                });
            },

            populateCategoryFilter() {
                const groups = this.sortCategoriesByPriority(Array.from(new Set(this.rows.map((r) => r.category_group).filter(Boolean))));
                const prevAll = this.zaloAllCategories || [];
                this.zaloAllCategories = groups;
                const valid = new Set(groups);
                const syncCatSet = (curSet) => {
                    if (curSet === null) return new Set(groups);
                    if (prevAll.length > 0 && curSet.size === prevAll.length) return new Set(groups);
                    return new Set(Array.from(curSet).filter((g) => valid.has(g)));
                };
                this.zaloMsgSelectedCategories = syncCatSet(this.zaloMsgSelectedCategories);
                this.zaloSelectedCategories = syncCatSet(this.zaloSelectedCategories);
                this.yestSelectedCategories = syncCatSet(this.yestSelectedCategories);
                this.flashSelectedCategories = syncCatSet(this.flashSelectedCategories);
                this.renderDealGroupCheckboxes();
                this.renderZaloMsgCategoryCheckboxes();
                this.renderAlbumCategoryCheckboxes('today');
                this.renderAlbumCategoryCheckboxes('yesterday');
                this.renderAlbumCategoryCheckboxes('flash');
                if (typeof AdminTelegramManager !== 'undefined') {
                    AdminTelegramManager.renderCategoryCheckboxes();
                }
            },

            renderZaloMsgCategoryCheckboxes() {
                const listEl = document.getElementById('zalo-msg-cat-checkbox-list');
                const pillEl = document.getElementById('zalo-msg-cat-count-pill');
                const groups = this.zaloAllCategories || [];
                const selected = this.zaloMsgSelectedCategories || new Set();

                if (listEl) {
                    if (groups.length === 0) {
                        listEl.innerHTML = '<div class="text-slate-400 text-[11px] py-2 text-center">Chưa có danh sách ngành hàng.</div>';
                    } else {
                        listEl.innerHTML = groups.map((g, i) => {
                            const checked = selected.has(g) ? 'checked' : '';
                            return `
                                <label class="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-sky-50/70 cursor-pointer select-none">
                                    <input type="checkbox" id="zalo-msg-cat-cb-${i}" value="${Utils.escapeHTML(g)}" ${checked} onchange="AdminDealTracker.onZaloMsgCategoryCheckboxChange()" class="w-3.5 h-3.5 rounded accent-sky-600 cursor-pointer shrink-0">
                                    <span class="truncate font-medium text-slate-700">${Utils.escapeHTML(g)}</span>
                                </label>
                            `;
                        }).join('');
                    }
                }
                if (pillEl) {
                    const selCount = selected.size;
                    pillEl.textContent = (groups.length > 0 && selCount === groups.length)
                        ? `Tất cả (${groups.length})`
                        : `Đã chọn ${selCount}/${groups.length}`;
                }
            },

            selectAllZaloMsgCategories(selectAll) {
                this.zaloMsgSelectedCategories = selectAll ? new Set(this.zaloAllCategories || []) : new Set();
                this.renderZaloMsgCategoryCheckboxes();
                this.renderZaloMessage();
            },

            onZaloMsgCategoryCheckboxChange() {
                const listEl = document.getElementById('zalo-msg-cat-checkbox-list');
                const nextSet = new Set();
                if (listEl) {
                    listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
                        if (cb.checked) nextSet.add(cb.value);
                    });
                }
                this.zaloMsgSelectedCategories = nextSet;
                const pillEl = document.getElementById('zalo-msg-cat-count-pill');
                const total = (this.zaloAllCategories || []).length;
                if (pillEl) {
                    pillEl.textContent = (total > 0 && nextSet.size === total)
                        ? `Tất cả (${total})`
                        : `Đã chọn ${nextSet.size}/${total}`;
                }
                this.renderZaloMessage();
            },

            toggleAlbumCategoryDropdown(evt, scope = 'today') {
                if (evt && evt.stopPropagation) evt.stopPropagation();
                const cfg = this.getAlbumScopeConfig(scope);
                const menu = document.getElementById(`${cfg.prefix}-cat-dropdown-menu`);
                if (menu) menu.classList.toggle('hidden');
            },
            toggleZaloCategoryDropdown(evt) { return this.toggleAlbumCategoryDropdown(evt, 'today'); },

            renderAlbumCategoryCheckboxes(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const listEl = document.getElementById(`${cfg.prefix}-cat-checkbox-list`);
                const groups = this.zaloAllCategories || [];
                const selected = this[cfg.selectedKey] || new Set();

                if (listEl) {
                    if (groups.length === 0) {
                        listEl.innerHTML = '<div class="text-slate-400 text-[10.5px] py-2 text-center">Chưa có danh sách ngành hàng.</div>';
                    } else {
                        listEl.innerHTML = groups.map((g, i) => {
                            const checked = selected.has(g) ? 'checked' : '';
                            return `
                                <label class="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer select-none">
                                    <input type="checkbox" id="${cfg.prefix}-cat-cb-${i}" value="${Utils.escapeHTML(g)}" ${checked} onchange="AdminDealTracker.onAlbumCategoryCheckboxChange('${cfg.scope}')" class="w-3.5 h-3.5 rounded accent-ava-pink cursor-pointer shrink-0">
                                    <span class="truncate font-medium text-slate-700">${Utils.escapeHTML(g)}</span>
                                </label>
                            `;
                        }).join('');
                    }
                }
                this.updateAlbumCategoryDropdownLabel(scope);
            },
            renderZaloCategoryCheckboxes() { return this.renderAlbumCategoryCheckboxes('today'); },

            updateAlbumCategoryDropdownLabel(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const lbl = document.getElementById(`${cfg.prefix}-cat-dropdown-label`);
                if (!lbl) return;
                const total = (this.zaloAllCategories || []).length;
                const selArr = Array.from(this[cfg.selectedKey] || []);
                if (total === 0 || selArr.length === total) {
                    lbl.textContent = total > 0 ? `Ngành hàng ảnh: Tất cả (${total})` : 'Ngành hàng ảnh: Tất cả';
                } else if (selArr.length === 0) {
                    lbl.textContent = 'Ngành hàng ảnh: Chưa chọn (0)';
                } else if (selArr.length <= 2) {
                    lbl.textContent = `Ngành ảnh: ${selArr.join(', ')}`;
                } else {
                    lbl.textContent = `Ngành hàng ảnh: Đã chọn ${selArr.length}/${total}`;
                }
            },
            updateZaloCategoryDropdownLabel() { return this.updateAlbumCategoryDropdownLabel('today'); },

            selectAllAlbumCategories(selectAll, scope = 'today') {
                if (this._isExportingZip) return;
                const cfg = this.getAlbumScopeConfig(scope);
                this[cfg.selectedKey] = selectAll ? new Set(this.zaloAllCategories || []) : new Set();
                this.renderAlbumCategoryCheckboxes(scope);
                this[cfg.pageIndexKey] = 0;
                this.refreshAlbumImagesFromSelection(scope);
            },
            selectAllZaloCategories(selectAll) { return this.selectAllAlbumCategories(selectAll, 'today'); },

            onAlbumCategoryCheckboxChange(scope = 'today') {
                if (this._isExportingZip) return;
                const cfg = this.getAlbumScopeConfig(scope);
                const listEl = document.getElementById(`${cfg.prefix}-cat-checkbox-list`);
                const nextSet = new Set();
                if (listEl) {
                    listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
                        if (cb.checked) nextSet.add(cb.value);
                    });
                }
                this[cfg.selectedKey] = nextSet;
                this.updateAlbumCategoryDropdownLabel(scope);
                this[cfg.pageIndexKey] = 0;
                this.refreshAlbumImagesFromSelection(scope);
            },
            onZaloCategoryCheckboxChange() { return this.onAlbumCategoryCheckboxChange('today'); },

            toCategoryFileSlug(catName) {
                const ascii = this.stripDiacritics(catName || '')
                    .toUpperCase()
                    .replace(/[^A-Z0-9]+/g, '_')
                    .replace(/^_+|_+$/g, '');
                return ascii || 'NGANH_HANG';
            },

            extractPromoCashValue(promoText) {
                const raw = String(promoText || '');
                if (!raw) return 0;
                let maxVal = 0;
                const reDot = /(\d{1,3}(?:[.,]\d{3})+)\s*(?:đ|d|vnđ|vnd)?/gi;
                let m;
                while ((m = reDot.exec(raw)) !== null) {
                    const num = parseInt(m[1].replace(/[.,]/g, ''), 10) || 0;
                    if (num >= 5000 && num <= 5000000 && num > maxVal) maxVal = num;
                }
                const reK = /\b(\d{1,4})\s*k\b/gi;
                while ((m = reK.exec(raw)) !== null) {
                    const num = (parseInt(m[1], 10) || 0) * 1000;
                    if (num >= 5000 && num <= 5000000 && num > maxVal) maxVal = num;
                }
                return maxVal;
            },

            isEligiblePromotionalDeal(g) {
                if (!g) return false;
                const cur = Number(g.current_price || 0);
                const orig = Number(g.original_price || 0);
                const hasPromo = Boolean(g.cleanPromo && g.cleanPromo.trim());
                const hasDiscount = (orig > cur && cur > 0) || Number(g.discount_pct || 0) > 0;
                const isFlash = Boolean(g.is_flash_sale);
                const isPriceDrop = Boolean(g.is_best_deal_today) || Boolean(g.is_cheaper_than_prev) || Boolean(g.is_cheaper_than_avg7d) || Number(g.pct_vs_avg7d || 0) < 0 || Number(g.pct_vs_prev || 0) < 0;
                return hasPromo || isFlash || hasDiscount || isPriceDrop;
            },

            scoreDealAttractiveness(g, scope = 'today') {
                if (!g) return 0;
                const cur = Number(g.current_price || 0);
                const orig = Number(g.original_price || 0);
                const saveAmt = (orig > cur && cur > 0) ? (orig - cur) : 0;
                const savePct = (orig > cur && cur > 0)
                    ? ((orig - cur) / orig) * 100
                    : Math.max(0, Number(g.discount_pct || 0));
                const avg7DropPct = Number(g.pct_vs_avg7d || 0) < 0 ? Math.abs(Number(g.pct_vs_avg7d)) : 0;
                const avg7DropAmt = Number(g.diff_vs_avg7d || 0) < 0 ? Math.abs(Number(g.diff_vs_avg7d)) : 0;
                const prevDropPct = Number(g.pct_vs_prev || 0) < 0 ? Math.abs(Number(g.pct_vs_prev)) : 0;
                const prevDropAmt = Number(g.diff_vs_prev || 0) < 0 ? Math.abs(Number(g.diff_vs_prev)) : 0;

                if (scope === 'yesterday') {
                    let yScore = prevDropPct * 2.5 + avg7DropPct * 2.5 + savePct * 1.2;
                    if (g.is_cheaper_than_prev && g.is_cheaper_than_avg7d) yScore += 60;
                    if (g.is_best_deal_today) yScore += 24;
                    if (g.is_flash_sale) yScore += 18;
                    if (g.cleanPromo) yScore += 16;
                    yScore += Math.min(40, (prevDropAmt + avg7DropAmt) / 8000);
                    if (g.image_url && /^https?:\/\//i.test(g.image_url)) yScore += 1.5;
                    return yScore;
                }

                // Ưu tiên 1: Mức giảm giá (% giảm, Flash Sale, rẻ hơn TB7N)
                let score = savePct * 2.0 + avg7DropPct * 1.4;
                if (g.is_flash_sale) score += 28;
                if (g.is_best_deal_today) score += 14;

                // Ưu tiên 2: Chương trình khuyến mãi thực tế (quà tặng, combo, mua nhiều, voucher)
                const promo = String(g.cleanPromo || '').trim();
                const nameAndPromo = `${g.baseName || ''} ${promo}`;
                if (promo) {
                    score += 36;
                    if (/quà\s+tự\s+chọn|tặng/i.test(promo)) score += 8;
                }
                if (/combo|mua\s+\d+|thùng|lốc/i.test(nameAndPromo) && (promo || saveAmt > 0)) {
                    score += 6;
                }

                // Ưu tiên 3: Giá trị thực tế tiết kiệm được (tiền giảm + giá trị quà/PMH nếu dữ liệu có ghi)
                score += Math.min(45, saveAmt / 8000);
                score += Math.min(20, avg7DropAmt / 8000);
                score += Math.min(22, this.extractPromoCashValue(promo) / 10000);
                if (g.image_url && /^https?:\/\//i.test(g.image_url)) score += 1.5;

                return score;
            },

            mapDealItemToFlyerCard(g, fallbackCatName = '') {
                const sizes = this.sortSizesNatural(g.sizes || []);
                return {
                    url: String(g.image_url || '').trim(),
                    image_url: String(g.image_url || '').trim(),
                    title: g.baseName || g.product_name || g.sku || 'Deal AVAKids',
                    baseName: g.baseName || g.product_name || '',
                    sizeText: sizes.length > 0 ? `Size ${sizes.join(' / ')}` : '',
                    current_price: Number(g.current_price || 0),
                    original_price: Number(g.original_price || 0),
                    discount_pct: Number(g.discount_pct || 0),
                    is_flash_sale: Boolean(g.is_flash_sale),
                    is_cheaper_than_prev: Boolean(g.is_cheaper_than_prev),
                    is_cheaper_than_avg7d: Boolean(g.is_cheaper_than_avg7d),
                    pct_vs_prev: Number(g.pct_vs_prev || 0),
                    diff_vs_prev: Number(g.diff_vs_prev || 0),
                    pct_vs_avg7d: Number(g.pct_vs_avg7d || 0),
                    diff_vs_avg7d: Number(g.diff_vs_avg7d || 0),
                    cleanPromo: g.cleanPromo || '',
                    sku: g.sku || '',
                    web_id: g.web_id || '',
                    product_url: g.product_url || '',
                    category_group: g.category_group || fallbackCatName,
                    sub_category: g.sub_category || ''
                };
            },

            formatMixedPageCategoryLabel(catsArr) {
                const uniq = Array.from(new Set((catsArr || []).filter(Boolean)));
                if (uniq.length === 0) return 'TỔNG HỢP';
                if (uniq.length === 1) return uniq[0];
                if (uniq.length === 2) return `${uniq[0]} + ${uniq[1]}`;
                return `Tổng hợp ${uniq.length} ngành (${uniq[0]}...)`;
            },

            buildCategoryDealAlbumPages(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const isYesterday = cfg.scope === 'yesterday';
                const isFlash = cfg.scope === 'flash';
                const allCats = this.zaloAllCategories || [];
                const sel = this[cfg.selectedKey];
                const selectedCats = (sel === null)
                    ? [...allCats]
                    : allCats.filter((c) => sel.has(c));

                const packSelectEl = document.getElementById(`${cfg.prefix}-pack-mode-select`);
                const rawMode = packSelectEl?.value || this.albumCustomSettings[cfg.scope]?.packMode || 'fill';
                const packMode = rawMode === 'split' ? 'split' : 'fill';

                let usePrev = false;
                let useAvg7 = false;
                if (isYesterday) {
                    this.updateYesterdayDataStatusUI();
                    usePrev = this.yestFilterPrev;
                    useAvg7 = this.yestFilterAvg7;
                }
                if (isFlash) {
                    const flashBadgeEl = document.getElementById('flash-eligible-count-badge');
                    if (flashBadgeEl) {
                        const totalFlashRaw = (this.rows || []).filter((r) => Boolean(r.is_flash_sale)).length;
                        flashBadgeEl.textContent = `${totalFlashRaw.toLocaleString('vi-VN')} SP`;
                    }
                }

                const pageSize = 12;
                const pages = [];
                const summaries = [];
                let totalEligibleDeals = 0;

                const catBuckets = [];
                selectedCats.forEach((catName) => {
                    let catRows = (this.rows || []).filter((r) => r.category_group === catName);
                    if (isYesterday) {
                        catRows = catRows.filter((r) => this.matchesYesterdayCriteria(r, usePrev, useAvg7));
                    } else if (isFlash) {
                        catRows = catRows.filter((r) => Boolean(r.is_flash_sale));
                    }
                    const grouped = this.buildGroupedCustomerDeals(catRows);

                    const eligible = isYesterday
                        ? grouped
                        : (isFlash
                            ? grouped.filter((g) => Boolean(g.is_flash_sale))
                            : grouped.filter((g) => this.isEligiblePromotionalDeal(g)));

                    eligible.sort((a, b) => {
                        const sb = this.scoreDealAttractiveness(b, cfg.scope);
                        const sa = this.scoreDealAttractiveness(a, cfg.scope);
                        if (sb !== sa) return sb - sa;
                        const discB = b.original_price > b.current_price ? (b.original_price - b.current_price) : 0;
                        const discA = a.original_price > a.current_price ? (a.original_price - a.current_price) : 0;
                        return discB - discA;
                    });

                    // Bảo đảm không lặp lại sản phẩm trong cùng 1 ngành hàng
                    const seenSku = new Set();
                    const seenBase = new Set();
                    const dedupedEligible = [];
                    for (const g of eligible) {
                        const skuKey = String(g.sku || '').trim();
                        const baseKey = this.stripDiacritics(`${g.baseName || ''}||${Math.round(Number(g.current_price || 0))}`);
                        if (skuKey && seenSku.has(skuKey)) continue;
                        if (baseKey && seenBase.has(baseKey)) continue;
                        if (skuKey) seenSku.add(skuKey);
                        if (baseKey) seenBase.add(baseKey);
                        dedupedEligible.push(g);
                    }

                    summaries.push({
                        categoryName: catName,
                        eligibleCount: dedupedEligible.length,
                        pageCount: packMode === 'split' ? Math.ceil(dedupedEligible.length / pageSize) : 0
                    });
                    totalEligibleDeals += dedupedEligible.length;
                    if (dedupedEligible.length > 0) {
                        catBuckets.push({ catName, deals: dedupedEligible });
                    }
                });

                if (packMode === 'split') {
                    let fileCatOrder = 0;
                    catBuckets.forEach(({ catName, deals }) => {
                        const pageCount = Math.ceil(deals.length / pageSize);
                        if (pageCount === 0) return;
                        fileCatOrder += 1;
                        const catOrderStr = String(fileCatOrder).padStart(2, '0');
                        const catSlug = this.toCategoryFileSlug(catName);

                        for (let p = 0; p < pageCount; p++) {
                            const pageInCat = p + 1;
                            const pageStr = String(pageInCat).padStart(2, '0');
                            const sliceItems = deals.slice(p * pageSize, (p + 1) * pageSize).map((g) => this.mapDealItemToFlyerCard(g, catName));
                            pages.push({
                                globalIndex: pages.length,
                                variant: cfg.scope,
                                catOrder: fileCatOrder,
                                categoryName: catName,
                                pageInCat,
                                totalCatPages: pageCount,
                                fileName: isYesterday
                                    ? `YEST_${catOrderStr}_${catSlug}_PAGE_${pageStr}.png`
                                    : (isFlash
                                        ? `FLASH_${catOrderStr}_${catSlug}_PAGE_${pageStr}.png`
                                        : `${catOrderStr}_${catSlug}_PAGE_${pageStr}.png`),
                                items: sliceItems,
                                canvas: null,
                                pngBlob: null,
                                dataUrl: ''
                            });
                        }
                    });
                } else {
                    // Chế độ Lấp đầy: gom liên tục sản phẩm qua các ngành hàng đang chọn để mỗi trang luôn đầy 12 SP (trừ trang cuối)
                    const combinedCards = [];
                    const globalSeenSku = new Set();
                    const globalSeenBase = new Set();
                    catBuckets.forEach(({ catName, deals }) => {
                        deals.forEach((g) => {
                            const skuKey = String(g.sku || '').trim();
                            const baseKey = this.stripDiacritics(`${g.baseName || ''}||${Math.round(Number(g.current_price || 0))}`);
                            if (skuKey && globalSeenSku.has(skuKey)) return;
                            if (baseKey && globalSeenBase.has(baseKey)) return;
                            if (skuKey) globalSeenSku.add(skuKey);
                            if (baseKey) globalSeenBase.add(baseKey);
                            combinedCards.push(this.mapDealItemToFlyerCard(g, catName));
                        });
                    });

                    const totalFillPages = Math.ceil(combinedCards.length / pageSize);
                    for (let p = 0; p < totalFillPages; p++) {
                        const pageItems = combinedCards.slice(p * pageSize, (p + 1) * pageSize);
                        const pageStr = String(p + 1).padStart(2, '0');
                        const catLabel = this.formatMixedPageCategoryLabel(pageItems.map((it) => it.category_group));
                        pages.push({
                            globalIndex: pages.length,
                            variant: cfg.scope,
                            catOrder: 1,
                            categoryName: catLabel,
                            pageInCat: p + 1,
                            totalCatPages: totalFillPages,
                            fileName: isYesterday
                                ? `YEST_GOP_TRANG_${pageStr}.png`
                                : (isFlash
                                    ? `FLASH_GOP_TRANG_${pageStr}.png`
                                    : `GOP_TRANG_${pageStr}.png`),
                            items: pageItems,
                            canvas: null,
                            pngBlob: null,
                            dataUrl: ''
                        });
                    }
                }

                this[cfg.pagesKey] = pages;
                this[cfg.summariesKey] = summaries;
                this.applyAlbumCustomSettingsToPages(scope, pages);
                return {
                    selectedCatCount: selectedCats.length,
                    totalCatCount: allCats.length,
                    totalEligibleDeals,
                    totalPages: pages.length,
                    packMode,
                    summaries,
                    pages
                };
            },

            setAlbumStatus(message, tone = 'info', scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const el = document.getElementById(`${cfg.prefix}-album-status`);
                if (!el) return;
                if (!message) {
                    el.classList.add('hidden');
                    el.textContent = '';
                    return;
                }
                el.classList.remove('hidden', 'text-sky-700', 'bg-sky-50', 'border-sky-100', 'text-emerald-700', 'bg-emerald-50', 'border-emerald-200', 'text-amber-700', 'bg-amber-50', 'border-amber-200', 'text-rose-700', 'bg-rose-50', 'border-rose-200', 'text-pink-700', 'bg-pink-50');
                if (tone === 'success') {
                    el.classList.add('text-emerald-700', 'bg-emerald-50', 'border-emerald-200');
                } else if (tone === 'warn') {
                    el.classList.add('text-amber-700', 'bg-amber-50', 'border-amber-200');
                } else if (tone === 'error') {
                    el.classList.add('text-rose-700', 'bg-rose-50', 'border-rose-200');
                } else {
                    el.classList.add('text-sky-700', 'bg-sky-50', 'border-sky-100');
                }
                el.textContent = message;
            },
            setZaloAlbumStatus(message, tone = 'info') { return this.setAlbumStatus(message, tone, 'today'); },

            formatCleanDealCardTitle(rawTitle) {
                let t = String(rawTitle || '').trim();
                if (!t) return 'Deal hot AVAKids';
                // Loại bỏ hậu tố dài thừa kiểu "(Quy cách 3 - niêm yết 340.000đ)", "(Gói tiêu chuẩn - niêm yết ...)"
                t = t.replace(/\(\s*(?:[^)]*?\s*•\s*)?(?:Quy\s*cách\s*\d*|Gói\s*(?:lớn|nhỏ|tiêu\s*chuẩn|vừa)(?:\s*\d+)?)\s*[-–]\s*(?:niêm\s*yết|loại\s*giá)[^)]*\)/gi, '');
                t = t.replace(/\(\s*Loại\s+(\d+(?:[–-]\d+)?\s*miếng)[^)]*\)/gi, '($1)');
                t = t.replace(/\s*[-–•|]?\s*niêm\s*yết\s*[\d.,]+\s*đ?/gi, '');
                t = t.replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/[\s,\-–/]+$/g, '').trim();
                return t || String(rawTitle || '').trim();
            },

            parseAlbumPageSelection(totalPages, scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const maxP = Math.max(0, Number(totalPages) || 0);
                if (maxP === 0) {
                    return { valid: false, pageNumbers: [], error: 'Chưa có trang ảnh hợp lệ nào.' };
                }

                const mode = this[cfg.modeKey] || 'current';
                if (mode === 'all') {
                    return {
                        valid: true,
                        pageNumbers: Array.from({ length: maxP }, (_, idx) => idx + 1),
                        error: ''
                    };
                }

                if (mode === 'current') {
                    const curPage = Math.min(maxP, Math.max(1, (this[cfg.pageIndexKey] || 0) + 1));
                    return {
                        valid: true,
                        pageNumbers: [curPage],
                        error: ''
                    };
                }

                if (mode === 'per_cat') {
                    const rawLimit = document.getElementById(`${cfg.prefix}-per-cat-pages-input`)?.value ?? this[cfg.perCatKey];
                    const rawStr = String(rawLimit ?? '').trim();
                    if (!rawStr || !/^\d+$/.test(rawStr)) {
                        return {
                            valid: false,
                            pageNumbers: [],
                            error: 'Vui lòng nhập số trang đầu cho mỗi ngành (số nguyên ≥ 1, ví dụ: 3).'
                        };
                    }
                    const limitPerCat = parseInt(rawStr, 10);
                    if (limitPerCat < 1) {
                        return {
                            valid: false,
                            pageNumbers: [],
                            error: 'Số trang mỗi ngành phải lớn hơn hoặc bằng 1.'
                        };
                    }
                    const pagesArr = this[cfg.pagesKey] || [];
                    const picked = [];
                    pagesArr.forEach((pg, idx) => {
                        if (Number(pg.pageInCat || 1) <= limitPerCat) {
                            picked.push(idx + 1);
                        }
                    });
                    return {
                        valid: picked.length > 0,
                        pageNumbers: picked,
                        limitPerCat,
                        error: picked.length > 0 ? '' : 'Không có trang hợp lệ trong các ngành đã chọn.'
                    };
                }

                const rawText = String(document.getElementById(`${cfg.prefix}-page-range-input`)?.value ?? this[cfg.rangeKey] ?? '').trim();
                if (!rawText) {
                    return {
                        valid: false,
                        pageNumbers: [],
                        error: `Vui lòng nhập số trang cần tải (VD: 1, 2 hoặc 1-${Math.min(3, maxP)}).`
                    };
                }

                if (/[^0-9,\-\s]/.test(rawText)) {
                    return {
                        valid: false,
                        pageNumbers: [],
                        error: 'Chỉ được nhập số, dấu phẩy (,) và dấu gạch ngang (-). Ví dụ: 1, 2, 4 hoặc 1-3.'
                    };
                }

                const segments = rawText.split(',');
                const pickedSet = new Set();

                for (const seg of segments) {
                    const part = seg.trim();
                    if (!part) {
                        return {
                            valid: false,
                            pageNumbers: [],
                            error: 'Định dạng danh sách trang không hợp lệ (dư dấu phẩy).'
                        };
                    }
                    if (part.includes('-')) {
                        const bounds = part.split('-').map((x) => x.trim());
                        if (bounds.length !== 2 || !/^\d+$/.test(bounds[0]) || !/^\d+$/.test(bounds[1])) {
                            return {
                                valid: false,
                                pageNumbers: [],
                                error: `Khoảng trang "${part}" không hợp lệ. Ví dụ đúng: 1-3.`
                            };
                        }
                        const start = parseInt(bounds[0], 10);
                        const end = parseInt(bounds[1], 10);
                        if (start < 1 || end < 1 || start > maxP || end > maxP) {
                            return {
                                valid: false,
                                pageNumbers: [],
                                error: `Số trang phải nằm trong khoảng 1 đến ${maxP}.`
                            };
                        }
                        if (start > end) {
                            return {
                                valid: false,
                                pageNumbers: [],
                                error: `Khoảng trang "${part}" bị ngược (số đầu phải ≤ số cuối).`
                            };
                        }
                        for (let p = start; p <= end; p++) pickedSet.add(p);
                    } else {
                        if (!/^\d+$/.test(part)) {
                            return {
                                valid: false,
                                pageNumbers: [],
                                error: `Giá trị trang "${part}" không hợp lệ.`
                            };
                        }
                        const num = parseInt(part, 10);
                        if (num < 1 || num > maxP) {
                            return {
                                valid: false,
                                pageNumbers: [],
                                error: `Trang ${num} không tồn tại (chỉ có từ trang 1 đến ${maxP}).`
                            };
                        }
                        pickedSet.add(num);
                    }
                }

                const sorted = Array.from(pickedSet).sort((a, b) => a - b);
                return { valid: true, pageNumbers: sorted, error: '' };
            },
            parseZaloPageSelection(totalPages) { return this.parseAlbumPageSelection(totalPages, 'today'); },

            setAlbumDownloadMode(mode, scope = 'today') {
                if (this._isExportingZip) return;
                const cfg = this.getAlbumScopeConfig(scope);
                this[cfg.modeKey] = mode;
                const modes = ['current', 'per_cat', 'custom', 'all'];
                modes.forEach((m) => {
                    const btn = document.getElementById(`btn-${cfg.prefix}-dl-mode-${m}`);
                    if (!btn) return;
                    const active = m === mode;
                    btn.className = active
                        ? cfg.activeTabBtnCls
                        : 'py-1 px-1 rounded-md text-slate-500 hover:text-slate-800 transition cursor-pointer truncate';
                });
                const perCatWrap = document.getElementById(`${cfg.prefix}-per-cat-wrap`);
                if (perCatWrap) perCatWrap.classList.toggle('hidden', mode !== 'per_cat');
                const rangeWrap = document.getElementById(`${cfg.prefix}-page-range-wrap`);
                if (rangeWrap) {
                    rangeWrap.classList.toggle('hidden', mode !== 'custom');
                }
                if (mode === 'custom') {
                    const inp = document.getElementById(`${cfg.prefix}-page-range-input`);
                    const pages = this[cfg.pagesKey] || [];
                    if (inp && !inp.value.trim() && pages.length > 0) {
                        const cur = Math.min(pages.length, Math.max(1, (this[cfg.pageIndexKey] || 0) + 1));
                        inp.value = String(cur);
                        this[cfg.rangeKey] = inp.value;
                    }
                }
                this.updateAlbumPerCatPresetHighlights(scope);
                this.updateAlbumDownloadSelectionUI(scope);
            },
            setZaloDownloadMode(mode) { return this.setAlbumDownloadMode(mode, 'today'); },

            updateAlbumPerCatPresetHighlights(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const curVal = parseInt(String(document.getElementById(`${cfg.prefix}-per-cat-pages-input`)?.value ?? this[cfg.perCatKey] ?? ''), 10);
                if (typeof document.querySelectorAll !== 'function') return;
                document.querySelectorAll(`[${cfg.presetAttr}]`).forEach((btn) => {
                    const preset = parseInt(btn.getAttribute(cfg.presetAttr) || '0', 10);
                    const active = preset === curVal;
                    btn.className = active ? cfg.activePresetCls : cfg.idlePresetCls;
                });
            },
            updateZaloPerCatPresetHighlights() { return this.updateAlbumPerCatPresetHighlights('today'); },

            setAlbumPerCatPreset(num, scope = 'today') {
                if (this._isExportingZip) return;
                const cfg = this.getAlbumScopeConfig(scope);
                this[cfg.perCatKey] = num;
                const inp = document.getElementById(`${cfg.prefix}-per-cat-pages-input`);
                if (inp) inp.value = String(num);
                this.setAlbumDownloadMode('per_cat', scope);
            },
            setZaloPerCatPreset(num) { return this.setAlbumPerCatPreset(num, 'today'); },

            onAlbumPerCatInput(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const inp = document.getElementById(`${cfg.prefix}-per-cat-pages-input`);
                if (inp) this[cfg.perCatKey] = inp.value;
                this.updateAlbumPerCatPresetHighlights(scope);
                this.updateAlbumDownloadSelectionUI(scope);
            },
            onZaloPerCatInput() { return this.onAlbumPerCatInput('today'); },

            onAlbumPageRangeInput(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const inp = document.getElementById(`${cfg.prefix}-page-range-input`);
                if (inp) this[cfg.rangeKey] = inp.value;
                this.updateAlbumDownloadSelectionUI(scope);
            },
            onZaloPageRangeInput() { return this.onAlbumPageRangeInput('today'); },

            syncStoreInfoInputs() {
                ['zalo', 'yest', 'flash'].forEach((prefix) => {
                    const el1 = document.getElementById(`${prefix}-store-line1`);
                    const el2 = document.getElementById(`${prefix}-store-line2`);
                    const prev = document.getElementById(`${prefix}-store-info-preview`);
                    if (el1) el1.value = this.zaloStoreLine1;
                    if (el2) el2.value = this.zaloStoreLine2;
                    if (prev) prev.textContent = this.zaloStoreLine1;
                });
            },

            loadSavedStoreInfo() {
                try {
                    const s1 = localStorage.getItem('avakids_zalo_store_line1');
                    const s2 = localStorage.getItem('avakids_zalo_store_line2');
                    if (s1 && s1.trim()) this.zaloStoreLine1 = s1.trim();
                    if (s2 && s2.trim()) this.zaloStoreLine2 = s2.trim();
                } catch (_) {}
                this.syncStoreInfoInputs();
            },

            toggleStoreInfoEditor(scope = 'today') {
                const prefix = this.getAlbumScopeConfig(scope).prefix;
                const ed = document.getElementById(`${prefix}-store-info-editor`);
                const btn = document.getElementById(scope === 'yesterday' ? 'btn-toggle-yest-store-info' : (scope === 'flash' ? 'btn-toggle-flash-store-info' : 'btn-toggle-store-info'));
                if (!ed) return;
                const willOpen = ed.classList.contains('hidden');
                ed.classList.toggle('hidden', !willOpen);
                if (btn) btn.textContent = willOpen ? 'Thu gọn' : 'Sửa địa chỉ';
            },

            getStoreFooterLines(sourceScope = null) {
                let l1Raw = '';
                let l2Raw = '';
                if (sourceScope === 'yesterday') {
                    l1Raw = document.getElementById('yest-store-line1')?.value ?? this.zaloStoreLine1;
                    l2Raw = document.getElementById('yest-store-line2')?.value ?? this.zaloStoreLine2;
                } else if (sourceScope === 'flash') {
                    l1Raw = document.getElementById('flash-store-line1')?.value ?? this.zaloStoreLine1;
                    l2Raw = document.getElementById('flash-store-line2')?.value ?? this.zaloStoreLine2;
                } else {
                    l1Raw = document.getElementById('zalo-store-line1')?.value ?? document.getElementById('yest-store-line1')?.value ?? document.getElementById('flash-store-line1')?.value ?? this.zaloStoreLine1;
                    l2Raw = document.getElementById('zalo-store-line2')?.value ?? document.getElementById('yest-store-line2')?.value ?? document.getElementById('flash-store-line2')?.value ?? this.zaloStoreLine2;
                }
                return {
                    line1: String(l1Raw || '').trim() || 'AVAKIDS 02 NGUYỄN SƠN - P. PHÚ THỌ HÒA, Q. TÂN PHÚ, TP.HCM',
                    line2: String(l2Raw || '').trim() || 'Mở cửa: 08:00 - 21:30 • Giao nhanh tận nhà • Nhắn Zalo tư vấn ngay'
                };
            },

            onStoreInfoChange(sourceScope = 'today') {
                const { line1, line2 } = this.getStoreFooterLines(sourceScope);
                this.zaloStoreLine1 = line1;
                this.zaloStoreLine2 = line2;
                try {
                    localStorage.setItem('avakids_zalo_store_line1', line1);
                    localStorage.setItem('avakids_zalo_store_line2', line2);
                } catch (_) {}
                this.syncStoreInfoInputs();

                // Xóa cache canvas cũ của cả Hôm Nay, Hôm Qua & Flash Sales để render lại ngay với địa chỉ cửa hàng mới
                [...(this.zaloAlbumPages || []), ...(this.yestAlbumPages || []), ...(this.flashAlbumPages || [])].forEach((pg) => {
                    pg.canvas = null;
                    pg.pngBlob = null;
                    pg.dataUrl = '';
                });
                if (typeof HomeCommsManager !== 'undefined') {
                    HomeCommsManager.settings.storeLine1 = line1;
                    HomeCommsManager.settings.storeLine2 = line2;
                    if (typeof HomeCommsManager.syncInputsFromState === 'function') {
                        HomeCommsManager.syncInputsFromState();
                    }
                }
                clearTimeout(this._storeRedrawTimer);
                this._storeRedrawTimer = setTimeout(() => {
                    if ((this.zaloAlbumPages || []).length > 0) this.renderAlbumPreviewPage('today');
                    if ((this.yestAlbumPages || []).length > 0) this.renderAlbumPreviewPage('yesterday');
                    if ((this.flashAlbumPages || []).length > 0) this.renderAlbumPreviewPage('flash');
                }, 120);
            },

            getAlbumCustomStorageKey(scope = 'today') {
                if (scope === 'yesterday') return 'avakids_admin_comms_yesterday_v1';
                if (scope === 'flash') return 'avakids_admin_comms_flash_v1';
                return 'avakids_admin_comms_today_v1';
            },

            loadSavedAlbumCustomSettings() {
                ['today', 'yesterday', 'flash'].forEach((sc) => {
                    const s = this.albumCustomSettings[sc];
                    s.applyTime = '';
                    try {
                        const raw = localStorage.getItem(this.getAlbumCustomStorageKey(sc));
                        if (raw) {
                            const parsed = JSON.parse(raw);
                            if (parsed && typeof parsed === 'object') Object.assign(s, parsed);
                        }
                    } catch (_) {}
                    // Nếu trước đó lưu tự động chuỗi ngày dạng "Áp dụng: DD/MM/YYYY", đưa về rỗng để luôn lấy ngày tạo ảnh hôm nay
                    if (/^Áp dụng:\s*\d{1,2}\/\d{1,2}\/\d{4}$/i.test(String(s.applyTime || '').trim())) {
                        s.applyTime = '';
                    }
                    this.syncAlbumCustomInputs(sc);
                });
            },

            saveAlbumCustomSettings(scope = 'today') {
                const s = this.albumCustomSettings[scope];
                if (!s) return;
                try {
                    localStorage.setItem(this.getAlbumCustomStorageKey(scope), JSON.stringify(s));
                } catch (_) {}
            },

            syncAlbumCustomInputs(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                if (!s) return;
                const setVal = (id, val) => {
                    const el = document.getElementById(id);
                    if (el) el.value = val;
                };
                setVal(`${cfg.prefix}-badge-input`, s.badgeText);
                setVal(`${cfg.prefix}-apply-time-input`, s.applyTime);
                setVal(`${cfg.prefix}-title-input`, s.titleText);
                setVal(`${cfg.prefix}-subtitle-input`, s.subTitleText);
                setVal(`${cfg.prefix}-pack-mode-select`, s.packMode === 'split' ? 'split' : 'fill');
                setVal(`${cfg.prefix}-header-style-select`, FlyerThemeUtils.normalizeHeaderStyle(s.headerStyle));
                const showWebChk = document.getElementById(`${cfg.prefix}-show-web-id`);
                if (showWebChk) showWebChk.checked = (s.showWebId !== false);
                const baseTheme = FlyerThemeUtils.THEMES[s.themeKey] || FlyerThemeUtils.THEMES.pink;
                setVal(`${cfg.prefix}-color-header`, s.useCustomHeader ? s.customHeaderColor : baseTheme.headerColor);
                setVal(`${cfg.prefix}-color-footer`, s.useCustomFooter ? s.customFooterColor : baseTheme.footerColor);
                FlyerThemeUtils.updatePresetButtonsUI(cfg.prefix, s);
            },

            onAlbumHeaderStyleChange(scope = 'today', val = 'shock2026') {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                if (s) {
                    s.headerStyle = FlyerThemeUtils.normalizeHeaderStyle(val);
                    this.saveAlbumCustomSettings(cfg.scope);
                }
                this.scheduleAlbumCustomRedraw(cfg.scope);
            },

            onAlbumPackModeChange(scope = 'today', val = 'fill') {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                if (s) {
                    s.packMode = val === 'split' ? 'split' : 'fill';
                    this.saveAlbumCustomSettings(cfg.scope);
                }
                this[cfg.pageIndexKey] = 0;
                this.refreshAlbumImagesFromSelection(cfg.scope);
            },

            onAlbumShowWebIdChange(scope = 'today', checked = true) {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                if (s) {
                    s.showWebId = Boolean(checked);
                    this.saveAlbumCustomSettings(cfg.scope);
                }
                this.scheduleAlbumCustomRedraw(cfg.scope);
            },

            extractWebProductId(deal) {
                if (!deal) return '';
                const skuKey = String(deal.sku || deal.product_code || '').trim();
                const direct = String(deal.web_id || deal.web_product_id || (skuKey && this.webIdBySku && this.webIdBySku[skuKey]) || '').trim();
                if (/^\d{5,8}$/.test(direct)) return direct;
                const imgUrl = String(deal.image_url || '').trim();
                const mImg = imgUrl.match(/\/Products\/Images\/\d+\/(\d{5,8})\//i);
                if (mImg && mImg[1]) return mImg[1];
                const prodUrl = String(deal.product_url || '').trim();
                const mUrl = prodUrl.match(/(?:[?&](?:id|productId)=|-)(\d{5,8})(?:[/?#&]|$)/i);
                if (mUrl && mUrl[1]) return mUrl[1];
                return '';
            },

            selectAlbumTheme(scope = 'today', key = 'pink') {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                const t = FlyerThemeUtils.THEMES[key];
                if (!s || !t) return;
                s.themeKey = key;
                s.useCustomHeader = false;
                s.useCustomFooter = false;
                s.customHeaderColor = t.headerColor;
                s.customFooterColor = t.footerColor;
                const hInp = document.getElementById(`${cfg.prefix}-color-header`);
                const fInp = document.getElementById(`${cfg.prefix}-color-footer`);
                if (hInp) hInp.value = t.headerColor;
                if (fInp) fInp.value = t.footerColor;
                FlyerThemeUtils.updatePresetButtonsUI(cfg.prefix, s);
                this.saveAlbumCustomSettings(cfg.scope);
                this.scheduleAlbumCustomRedraw(cfg.scope);
            },

            onAlbumCustomColorChange(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                if (!s) return;
                const base = FlyerThemeUtils.THEMES[s.themeKey] || FlyerThemeUtils.THEMES.pink;
                const hInp = document.getElementById(`${cfg.prefix}-color-header`);
                const fInp = document.getElementById(`${cfg.prefix}-color-footer`);
                if (hInp && hInp.value) {
                    s.customHeaderColor = hInp.value;
                    s.useCustomHeader = hInp.value.toLowerCase() !== base.headerColor.toLowerCase();
                }
                if (fInp && fInp.value) {
                    s.customFooterColor = fInp.value;
                    s.useCustomFooter = fInp.value.toLowerCase() !== base.footerColor.toLowerCase();
                }
                FlyerThemeUtils.updatePresetButtonsUI(cfg.prefix, s);
                this.saveAlbumCustomSettings(cfg.scope);
                this.scheduleAlbumCustomRedraw(cfg.scope);
            },

            onAlbumCustomSettingInput(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                if (!s) return;
                s.badgeText = document.getElementById(`${cfg.prefix}-badge-input`)?.value ?? '';
                s.applyTime = document.getElementById(`${cfg.prefix}-apply-time-input`)?.value ?? '';
                s.titleText = document.getElementById(`${cfg.prefix}-title-input`)?.value ?? '';
                s.subTitleText = document.getElementById(`${cfg.prefix}-subtitle-input`)?.value ?? '';
                this.saveAlbumCustomSettings(cfg.scope);
                this.scheduleAlbumCustomRedraw(cfg.scope);
            },

            applyAlbumCustomSettingsToPages(scope = 'today', pagesList = null) {
                const cfg = this.getAlbumScopeConfig(scope);
                const s = this.albumCustomSettings[cfg.scope];
                const pages = pagesList || this[cfg.pagesKey] || [];
                if (!s || !Array.isArray(pages)) return;
                const theme = FlyerThemeUtils.resolveTheme(s);
                const badge = String(s.badgeText || '').trim();
                const applyTime = String(s.applyTime || '').trim();
                const defaultTitle = cfg.scope === 'yesterday'
                    ? 'TOP SẢN PHẨM RẺ HƠN HÔM QUA & TỐT NHẤT 7 NGÀY'
                    : (cfg.scope === 'flash' ? 'FLASH SALES HÔM NAY' : 'DEAL HOT HÔM NAY');
                const title = String(s.titleText || '').trim() || defaultTitle;
                const subTitle = String(s.subTitleText || '').trim();
                pages.forEach((pg) => {
                    pg.theme = theme;
                    pg.headerStyle = FlyerThemeUtils.normalizeHeaderStyle(s.headerStyle);
                    if (badge) pg.customCategoryPill = badge;
                    else delete pg.customCategoryPill;
                    pg.customApplyTime = applyTime;
                    pg.customTitle = title;
                    pg.customSubTitle = subTitle;
                    pg.showWebId = (s.showWebId !== false);
                    pg.canvas = null;
                    pg.pngBlob = null;
                    pg.dataUrl = '';
                });
            },

            scheduleAlbumCustomRedraw(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const timerKey = `_customRedrawTimer_${cfg.prefix}`;
                clearTimeout(this[timerKey]);
                this[timerKey] = setTimeout(() => {
                    const pages = this[cfg.pagesKey] || [];
                    this.applyAlbumCustomSettingsToPages(cfg.scope, pages);
                    if (pages.length > 0) this.renderAlbumPreviewPage(cfg.scope);
                }, 110);
            },

            updateAlbumDownloadSelectionUI(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const pages = this[cfg.pagesKey] || [];
                const total = pages.length;
                const mode = this[cfg.modeKey] || 'current';
                const dlBtn = document.getElementById(`btn-download-${cfg.prefix}-images`);
                const printBtn = document.getElementById(`btn-print-${cfg.prefix}-images`);
                const errEl = document.getElementById(`${cfg.prefix}-page-range-error`);
                const hintEl = document.getElementById(`${cfg.prefix}-page-total-hint`);
                const perCatSumEl = document.getElementById(`${cfg.prefix}-per-cat-summary`);

                if (hintEl) hintEl.textContent = `Tổng: ${total} trang`;

                if (total === 0) {
                    if (errEl) {
                        errEl.classList.add('hidden');
                        errEl.textContent = '';
                    }
                    if (perCatSumEl) perCatSumEl.textContent = 'Chưa có trang ảnh hợp lệ.';
                    if (dlBtn && !this._isExportingZip) {
                        dlBtn.textContent = 'TẢI BỘ ẢNH (0 TRANG)';
                        dlBtn.disabled = true;
                    }
                    if (printBtn && !this._isExportingZip) {
                        printBtn.disabled = true;
                    }
                    return;
                }

                const parsed = this.parseAlbumPageSelection(total, scope);
                if (errEl) {
                    if ((mode === 'custom' || mode === 'per_cat') && !parsed.valid) {
                        errEl.textContent = parsed.error;
                        errEl.classList.remove('hidden');
                    } else {
                        errEl.textContent = '';
                        errEl.classList.add('hidden');
                    }
                }

                if (perCatSumEl && mode === 'per_cat') {
                    if (parsed.valid) {
                        const catSet = new Set(parsed.pageNumbers.map((pNum) => pages[pNum - 1]?.categoryName).filter(Boolean));
                        perCatSumEl.textContent = `Lấy tối đa ${parsed.limitPerCat} trang đầu/ngành → ${parsed.pageNumbers.length} ảnh (${catSet.size} ngành)`;
                    } else {
                        perCatSumEl.textContent = 'Nhập số trang đầu ≥ 1 cho mỗi ngành';
                    }
                }

                if (dlBtn && !this._isExportingZip) {
                    if (!parsed.valid) {
                        dlBtn.textContent = 'TẢI BỘ ẢNH (LỖI TRANG)';
                        dlBtn.disabled = false;
                    } else if (mode === 'all') {
                        dlBtn.textContent = `TẢI BỘ ẢNH (${total} TRANG)`;
                        dlBtn.disabled = false;
                    } else if (parsed.pageNumbers.length === 1) {
                        dlBtn.textContent = `TẢI BỘ ẢNH (TRANG ${parsed.pageNumbers[0]})`;
                        dlBtn.disabled = false;
                    } else {
                        dlBtn.textContent = `TẢI BỘ ẢNH (${parsed.pageNumbers.length} TRANG)`;
                        dlBtn.disabled = false;
                    }
                }
                if (printBtn && !this._isExportingZip) {
                    printBtn.disabled = total === 0;
                }
            },
            updateZaloDownloadSelectionUI() { return this.updateAlbumDownloadSelectionUI('today'); },

            updateAlbumSummaryUI(plan, scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const catsEl = document.getElementById(`${cfg.prefix}-stat-cats`);
                const dealsEl = document.getElementById(`${cfg.prefix}-stat-deals`);
                const pagesEl = document.getElementById(`${cfg.prefix}-stat-pages`);
                const copyBtn = document.getElementById(`btn-copy-${cfg.prefix}-images`);

                if (catsEl) catsEl.textContent = `Đã chọn: ${plan.selectedCatCount}/${plan.totalCatCount} ngành hàng`;
                if (dealsEl) dealsEl.textContent = `Deal hợp lệ: ${plan.totalEligibleDeals} SP`;
                if (pagesEl) pagesEl.textContent = `Tổng số trang: ${plan.totalPages}`;

                if (!this._isExportingZip) {
                    if (copyBtn) copyBtn.disabled = plan.totalPages === 0;
                }
                this.updateAlbumDownloadSelectionUI(scope);

                const emptyCats = (plan.summaries || []).filter((s) => s.eligibleCount === 0).map((s) => s.categoryName);
                if (!this._isExportingZip) {
                    if (plan.selectedCatCount === 0) {
                        this.setAlbumStatus('Vui lòng tích chọn ít nhất 1 ngành hàng để tạo bộ ảnh Deal.', 'warn', scope);
                    } else if (plan.totalPages === 0) {
                        const zeroMsg = cfg.scope === 'yesterday'
                            ? 'Không có sản phẩm nào thỏa tiêu chí giá thấp hơn hôm qua / TB 7 ngày trong ngành đã chọn.'
                            : (cfg.scope === 'flash'
                                ? 'Không có sản phẩm Flash Sale hôm nay nào trong các ngành hàng đã chọn.'
                                : 'Không có sản phẩm có khuyến mãi/giảm giá phù hợp trong các ngành hàng đã chọn.');
                        this.setAlbumStatus(zeroMsg, 'warn', scope);
                    } else if (emptyCats.length > 0 && (cfg.scope === 'today' || cfg.scope === 'flash')) {
                        this.setAlbumStatus(`Lưu ý: Ngành "${emptyCats.join('", "')}" không có Deal hợp lệ nên không tạo trang.`, 'warn', scope);
                    } else {
                        this.setAlbumStatus('', 'info', scope);
                    }
                }
            },
            updateZaloAlbumSummaryUI(plan) { return this.updateAlbumSummaryUI(plan, 'today'); },

            refreshAlbumImagesFromSelection(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const plan = this.buildCategoryDealAlbumPages(scope);
                if (this[cfg.pageIndexKey] >= plan.totalPages) {
                    this[cfg.pageIndexKey] = Math.max(0, plan.totalPages - 1);
                }
                this.updateAlbumSummaryUI(plan, scope);
                this.renderAlbumPreviewPage(scope);
            },
            refreshZaloImagesFromSelection() { return this.refreshAlbumImagesFromSelection('today'); },

            updateKPIsAndMeta() {
                const total = this.rows.length;
                const cheaperPrev = this.rows.filter((r) => this.isRowCheaperThanPrev(r)).length;
                const cheaperAvg7 = this.rows.filter((r) => this.isRowCheaperThanAvg7(r)).length;
                const bestDeals = this.rows.filter((r) => r.is_best_deal_today).length;
                const maxSamples = this.rows.reduce((mx, r) => Math.max(mx, Number(r.sample_days_7d || 0)), 0);
                const latestUpd = this.rows.find((r) => r.updated_at)?.updated_at || '--';

                const setEl = (id, txt) => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = txt;
                };
                setEl('kpi-val-all', total.toLocaleString('vi-VN'));
                setEl('kpi-val-prev', cheaperPrev.toLocaleString('vi-VN'));
                setEl('kpi-val-avg7', cheaperAvg7.toLocaleString('vi-VN'));
                setEl('kpi-val-best', bestDeals.toLocaleString('vi-VN'));
                setEl('deal-latest-updated', latestUpd);
                setEl('comms-latest-updated-time', latestUpd);

                const commsPill = document.getElementById('comms-data-status-pill');
                if (commsPill) {
                    commsPill.textContent = total > 0
                        ? `${total.toLocaleString('vi-VN')} SP • Hôm qua: ${cheaperPrev} • TB 7N: ${cheaperAvg7}`
                        : 'Chưa có dữ liệu giá';
                }

                const sampleBadge = document.getElementById('deal-sample-days-info');
                if (sampleBadge) {
                    if (this.usingFallbackCatalog) {
                        sampleBadge.textContent = 'Chưa bật bảng lịch sử';
                        sampleBadge.className = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200';
                    } else if (maxSamples === 0) {
                        sampleBadge.textContent = 'Ngày đầu tiên (0 ngày trước)';
                        sampleBadge.className = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200';
                    } else {
                        sampleBadge.textContent = `Lịch sử so sánh: ${maxSamples}/7 ngày`;
                        sampleBadge.className = 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200';
                    }
                }
            },

            setQuickFilter(mode) {
                this.quickFilter = mode;
                const filterSel = document.getElementById('deal-filter-select');
                if (filterSel) filterSel.value = mode;

                const cardMap = {
                    all: 'kpi-card-all',
                    cheaper_prev: 'kpi-card-prev',
                    cheaper_avg7: 'kpi-card-avg7',
                    best: 'kpi-card-best'
                };
                Object.entries(cardMap).forEach(([k, id]) => {
                    const card = document.getElementById(id);
                    if (!card) return;
                    const active = k === mode;
                    card.classList.toggle('border-2', active);
                    card.classList.toggle('border-ava-pink', active);
                    card.classList.toggle('bg-ava-light/30', active);
                    card.classList.toggle('border', !active);
                    card.classList.toggle('border-slate-200', !active);
                    card.classList.toggle('bg-white', !active);
                });

                this.visibleLimit = 80;
                this.applyFiltersAndRender();
            },

            onFilterChange() {
                const filterSel = document.getElementById('deal-filter-select');
                if (filterSel) this.quickFilter = filterSel.value;
                this.visibleLimit = 80;
                this.applyFiltersAndRender();
            },

            applyFiltersAndRender() {
                const kw = this.stripDiacritics(document.getElementById('deal-search-input')?.value || '');
                const tokens = kw.split(/\s+/).filter(Boolean);
                const selectedGroups = this.dealSelectedGroups instanceof Set ? this.dealSelectedGroups : new Set();
                const filterMode = document.getElementById('deal-filter-select')?.value || 'all';
                const sortMode = document.getElementById('deal-sort-select')?.value || 'pct_avg7_desc';

                let list = this.rows.filter((r) => {
                    if (selectedGroups.size > 0 && !selectedGroups.has(r.category_group)) return false;
                    if (filterMode === 'best' && !r.is_best_deal_today) return false;
                    if (filterMode === 'cheaper_prev' && !r.is_cheaper_than_prev) return false;
                    if (filterMode === 'cheaper_avg7' && !r.is_cheaper_than_avg7d) return false;
                    if (filterMode === 'low_7d' && !r.is_7d_low) return false;
                    if (filterMode === 'has_promo' && !(r.has_promo || (r.promo_text && String(r.promo_text).trim().toLowerCase() !== 'không có'))) return false;
                    if (filterMode === 'promo_changed' && !r.promo_changed) return false;
                    if (tokens.length > 0) {
                        const hay = this.stripDiacritics(`${r.sku || ''} ${r.product_name || ''} ${r.brand || ''} ${r.sub_category || ''} ${r.promo_text || ''}`);
                        if (!tokens.every((t) => hay.includes(t))) return false;
                    }
                    return true;
                });

                list.sort((a, b) => {
                    if (sortMode === 'pct_avg7_desc') {
                        const da = a.pct_vs_avg7d !== null && a.pct_vs_avg7d !== undefined ? Number(a.pct_vs_avg7d) : 9999;
                        const db = b.pct_vs_avg7d !== null && b.pct_vs_avg7d !== undefined ? Number(b.pct_vs_avg7d) : 9999;
                        if (da !== db) return da - db; // Âm nhiều nhất (rẻ hơn % nhiều nhất) đứng đầu
                        return Number(a.diff_vs_avg7d || 99999999) - Number(b.diff_vs_avg7d || 99999999);
                    }
                    if (sortMode === 'diff_avg7_desc') {
                        const da = a.diff_vs_avg7d !== null && a.diff_vs_avg7d !== undefined ? Number(a.diff_vs_avg7d) : 99999999;
                        const db = b.diff_vs_avg7d !== null && b.diff_vs_avg7d !== undefined ? Number(b.diff_vs_avg7d) : 99999999;
                        return da - db;
                    }
                    if (sortMode === 'pct_prev_desc') {
                        const da = a.pct_vs_prev !== null && a.pct_vs_prev !== undefined ? Number(a.pct_vs_prev) : 9999;
                        const db = b.pct_vs_prev !== null && b.pct_vs_prev !== undefined ? Number(b.pct_vs_prev) : 9999;
                        return da - db;
                    }
                    if (sortMode === 'diff_prev_desc') {
                        const da = a.diff_vs_prev !== null && a.diff_vs_prev !== undefined ? Number(a.diff_vs_prev) : 99999999;
                        const db = b.diff_vs_prev !== null && b.diff_vs_prev !== undefined ? Number(b.diff_vs_prev) : 99999999;
                        return da - db;
                    }
                    return Number(a.current_price || 0) - Number(b.current_price || 0);
                });

                this.filteredRows = list;
                this.renderTable();
                this.renderZaloMessage();
            },

            showMore() {
                this.visibleLimit += 80;
                this.renderTable();
            },

            renderDeltaHtml(diff, pct) {
                if (diff === null || diff === undefined) {
                    return '<span class="text-[11px] text-slate-400">Chưa có mẫu</span>';
                }
                const d = Number(diff);
                const p = Number(pct || 0);
                if (d < 0) {
                    return `<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10.5px] tabular-nums">-${this.formatVnd(Math.abs(d))} (${p.toFixed(1)}%)</span>`;
                }
                if (d > 0) {
                    return `<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-semibold text-[10.5px] tabular-nums">+${this.formatVnd(d)} (+${p.toFixed(1)}%)</span>`;
                }
                return '<span class="text-[10.5px] text-slate-400 font-medium">Không đổi (0%)</span>';
            },

            renderTable() {
                const tbody = document.getElementById('deal-table-tbody');
                const countEl = document.getElementById('deal-filtered-count');
                const moreBar = document.getElementById('deal-load-more-bar');
                if (!tbody) return;

                const total = this.filteredRows.length;
                const slice = this.filteredRows.slice(0, this.visibleLimit);
                if (countEl) countEl.textContent = `${total.toLocaleString('vi-VN')} mã`;
                if (moreBar) moreBar.classList.toggle('hidden', total <= this.visibleLimit);

                if (slice.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="7" class="text-center p-10 text-slate-400">Không có sản phẩm nào khớp bộ lọc hiện tại.</td></tr>';
                    return;
                }

                tbody.innerHTML = slice.map((r) => {
                    const badges = [];
                    if (r.is_best_deal_today) badges.push('<span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">🔥 Deal tốt nhất</span>');
                    if (r.is_7d_low) badges.push('<span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-100 text-sky-800">📉 Đáy 7 ngày</span>');
                    if (r.is_flash_sale) badges.push('<span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-700">⚡ Flash Sale</span>');
                    if (r.promo_changed) badges.push('<span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">🔄 Đổi KM</span>');

                    const origHtml = Number(r.original_price || 0) > Number(r.current_price || 0)
                        ? `<div class="text-[11px] text-slate-400 line-through tabular-nums">${this.formatVnd(r.original_price)}</div>`
                        : '';

                    const prevPriceHtml = r.prev_day_price !== null && r.prev_day_price !== undefined
                        ? `<div class="font-semibold text-slate-700 tabular-nums">${this.formatVnd(r.prev_day_price)}</div>`
                        : '<div class="text-slate-400">--</div>';

                    const avgPriceHtml = r.avg_7d_price !== null && r.avg_7d_price !== undefined
                        ? `<div class="font-semibold text-slate-700 tabular-nums">${this.formatVnd(r.avg_7d_price)} <span class="text-[10px] text-slate-400 font-normal">(${r.sample_days_7d || 0}N)</span></div>`
                        : '<div class="text-slate-400">--</div>';

                    const min7Html = r.min_7d_price !== null && r.min_7d_price !== undefined
                        ? `<span class="font-bold text-slate-700 tabular-nums">${this.formatVnd(r.min_7d_price)}</span>`
                        : '--';

                    const promoToday = String(r.promo_text || '').trim();
                    const hasPromoToday = promoToday && promoToday.toLowerCase() !== 'không có';
                    const promoTodayHtml = hasPromoToday
                        ? `<div class="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 leading-snug">🎁 ${Utils.escapeHTML(promoToday)}</div>`
                        : '<span class="text-[11px] text-slate-400">Không có KM</span>';
                    const promoPrevHtml = r.promo_changed && r.prev_promo_text
                        ? `<div class="text-[10.5px] text-slate-500 mt-1 leading-snug"><span class="font-semibold">Hôm qua:</span> ${Utils.escapeHTML(r.prev_promo_text)}</div>`
                        : '';

                    const officialUrl = r.product_url && /^https?:\/\//i.test(r.product_url)
                        ? r.product_url
                        : `https://www.avakids.com/tim-kiem?key=${encodeURIComponent(r.sku || '')}`;
                    const imgUrl = r.image_url && /^https?:\/\//i.test(r.image_url) ? r.image_url : '';
                    const thumbHtml = imgUrl
                        ? `<img src="${Utils.escapeHTML(imgUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<div class=&quot;w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 text-[10px] font-bold shrink-0&quot;>IMG</div>'" class="w-11 h-11 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0">`
                        : `<div class="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 text-[10px] font-bold shrink-0">IMG</div>`;

                    return `
                        <tr>
                            <td data-label="Sản phẩm">
                                <div class="flex items-start gap-2.5">
                                    ${thumbHtml}
                                    <div class="min-w-0 flex-1">
                                        <div class="font-bold text-slate-900 leading-snug">${Utils.escapeHTML(r.product_name || '')}</div>
                                        <div class="flex flex-wrap items-center gap-1.5 mt-1">
                                            <span class="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">${Utils.escapeHTML(r.sku || '')}</span>
                                            <a href="${Utils.escapeHTML(officialUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-0.5 text-[10.5px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white border border-sky-200 font-bold transition" title="Mở trang chính thức trên AVAKids để đối chiếu giá">Link ↗</a>
                                            ${r.brand ? `<span class="text-[10.5px] px-1.5 py-0.5 rounded bg-pink-50 text-pink-700 font-semibold">${Utils.escapeHTML(r.brand)}</span>` : ''}
                                            ${badges.join('')}
                                        </div>
                                    </div>
                                </div>
                            </td>
                            <td class="text-right" data-label="Giá hôm nay">
                                <div class="font-black text-sm text-rose-600 tabular-nums">${this.formatVnd(r.current_price)}</div>
                                ${origHtml}
                            </td>
                            <td class="text-right" data-label="Hôm qua">
                                ${prevPriceHtml}
                                <div class="mt-0.5">${this.renderDeltaHtml(r.diff_vs_prev, r.pct_vs_prev)}</div>
                            </td>
                            <td class="text-right" data-label="TB 7 ngày">
                                ${avgPriceHtml}
                                <div class="mt-0.5">${this.renderDeltaHtml(r.diff_vs_avg7d, r.pct_vs_avg7d)}</div>
                            </td>
                            <td class="text-right" data-label="Thấp nhất 7N">
                                ${min7Html}
                            </td>
                            <td data-label="Khuyến mãi">
                                ${promoTodayHtml}
                                ${promoPrevHtml}
                            </td>
                            <td class="text-center" data-label="Thao tác">
                                <button type="button" onclick="AdminDealTracker.addDealToPrintQueue('${Utils.escapeHTML(r.sku || '')}')" class="ava-btn-primary !px-2.5 !py-1.5 text-[11px] whitespace-nowrap">+ Đưa vào DS in</button>
                            </td>
                        </tr>
                    `;
                }).join('');
            },

            async addDealToPrintQueue(sku) {
                const item = this.rows.find((r) => String(r.sku) === String(sku));
                if (!item) return;

                const saleNum = Number(item.current_price) || 0;
                const origNum = Number(item.original_price) || 0;
                const finalSale = saleNum > 0 ? Math.round(saleNum).toLocaleString('vi-VN') + ' Đ' : '';
                const finalOrig = (origNum > 0 && saleNum > 0 && origNum > saleNum)
                    ? Math.round(origNum).toLocaleString('vi-VN') + ' Đ'
                    : '';

                const safePromo = this.sanitizeFlashPromoText(item.promo_text || '', Boolean(item.is_flash_sale));
                const promoParts = [];
                if (item.is_flash_sale && !/flash\s*sale/i.test(safePromo)) {
                    promoParts.push('FLASH SALE');
                }
                if (safePromo) {
                    promoParts.push(safePromo);
                }

                await DBManager.addProduct({
                    name: String(item.product_name || '').trim(),
                    price: finalSale,
                    originalPrice: finalOrig,
                    promo: promoParts.join('\n'),
                    date: 'AVAKIDS',
                    quantity: 1,
                    product_code: String(item.sku || '').trim(),
                    image_url: String(item.image_url || '').trim()
                });
                await ProductController.loadProducts();
                Utils.showToast(`Đã đưa vào DS chờ in: ${item.product_name}`);
            },

            cleanCustomerProductName(rawName) {
                let s = String(rawName || '').trim();
                // Bỏ ghi chú kho vận khô khan (giao ngẫu nhiên, cộng miếng...)
                s = s.replace(/\s*[-–(]\s*(?:giao\s+)?(?:bao\s*bì|màu|mẫu|hình)[^)]*ngẫu\s+nhiên\)?.*$/gi, '');
                s = s.replace(/\s*\(?\s*giao\s+(?:bao\s*bì|màu|mẫu|hình).*?\)?\s*$/gi, '');
                s = s.replace(/\s+cộng\s+miếng\s+ngẫu\s+nhiên/gi, '');
                s = s.replace(/\s+ngẫu\s+nhiên\s*$/gi, '');
                s = s.replace(/\s{2,}/g, ' ').trim();

                let sizeLabel = '';
                let pieceCount = null;

                // Bắt cụm kiểu: "size M (6 - 11kg)", "size XL 48 miếng", "size L60"
                const mSizePack = s.match(/\bsize\s+(NB|S|M|L|XL|XXL|XXXL|\d+(?:-\d+)?)(?:\s*\(\s*[^)]*kg\s*\))?(?:\s*[-–]?\s*(\d{1,3})\s*(?:miếng|tã|cái))?\b/i);
                const mSizeCompact = s.match(/\b(?:size\s+)?(NB|S|M|L|XL|XXL|XXXL)(\d{1,3})\b(?:\s*\(\s*[^)]*kg\s*\))?/i);

                if (mSizeCompact && (!mSizePack || mSizeCompact.index <= mSizePack.index)) {
                    sizeLabel = mSizeCompact[1].toUpperCase();
                    pieceCount = parseInt(mSizeCompact[2], 10) || null;
                    s = (s.slice(0, mSizeCompact.index) + ' ' + s.slice(mSizeCompact.index + mSizeCompact[0].length)).replace(/\s{2,}/g, ' ').trim();
                } else if (mSizePack) {
                    sizeLabel = mSizePack[1].toUpperCase();
                    if (mSizePack[2]) pieceCount = parseInt(mSizePack[2], 10) || null;
                    s = (s.slice(0, mSizePack.index) + ' ' + s.slice(mSizePack.index + mSizePack[0].length)).replace(/\s{2,}/g, ' ').trim();
                }

                // Tách số miếng riêng lẻ (vd "76 miếng") để tránh ngăn gom size cùng dòng, nhưng giữ lại cho bước phân biệt
                if (!pieceCount) {
                    const mPieces = s.match(/\b(\d{2,3})\s*(?:miếng|tã)\b/i);
                    if (mPieces) {
                        pieceCount = parseInt(mPieces[1], 10) || null;
                        s = (s.slice(0, mPieces.index) + ' ' + s.slice(mPieces.index + mPieces[0].length)).replace(/\s{2,}/g, ' ').trim();
                    }
                }

                // Bỏ thông số cân nặng rời còn sót trong ngoặc kiểu "(9 - 14kg)"
                s = s.replace(/\(\s*\d+\s*[-–]\s*\d+\s*kg\s*\)/gi, '');
                s = s.replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/[\s,\-–/]+$/g, '').trim();
                return { baseName: s || rawName, sizeLabel, pieceCount };
            },

            sortSizesNatural(sizes) {
                const rank = { NB: 1, S: 2, M: 3, L: 4, XL: 5, XXL: 6, XXXL: 7 };
                return Array.from(new Set(sizes.filter(Boolean))).sort((a, b) => {
                    const ra = rank[a.toUpperCase()] || (100 + (parseInt(a, 10) || 0));
                    const rb = rank[b.toUpperCase()] || (100 + (parseInt(b, 10) || 0));
                    if (ra !== rb) return ra - rb;
                    return a.localeCompare(b, 'vi');
                });
            },

            formatNaturalVietnameseSentence(str) {
                let s = String(str || '').trim();
                if (!s) return '';
                const letters = s.replace(/[^a-zA-ZÀ-ỹ]/g, '');
                if (letters && letters === letters.toUpperCase()) {
                    s = s.toLowerCase();
                }
                // Giữ chuẩn viết hoa cho các từ viết tắt thông dụng
                s = s.replace(/\b(pmh|vip|uv|3d|4d|aa|aaa|usb|led|avakids)\b/gi, (m) => {
                    const low = m.toLowerCase();
                    if (low === 'avakids') return 'AVAKids';
                    return m.toUpperCase();
                });
                return s.charAt(0).toUpperCase() + s.slice(1);
            },

            toNaturalGiftName(rawGift) {
                let g = String(rawGift || '').trim();
                if (!g) return '';

                // Loại bỏ điều kiện nội bộ, số lựa chọn, mã kho, từ khóa thô
                g = g.replace(/\(\s*\d+\s*lựa\s*chọn\s*\)/gi, '');
                g = g.replace(/\(\s*SL\s*:\s*\d+\s*\)/gi, '');
                g = g.replace(/\(\s*trừ\s+thu\s+hộ[^)]*\)/gi, '');
                g = g.replace(/\btrừ\s+thu\s+hộ(?:\s*(?:hoặc|và|,|\/)\s*thẻ\s+cào)?(?=$|[\s,.;:!?)/-])/gi, '');
                g = g.replace(/\b(?:áp\s+dụng\s+)?mua\s+(?:all|tất\s+cả)\s+sản\s+phẩm\s+tại\s+av[a]?kids(?=$|[\s,.;:!?)/-])/gi, '');
                g = g.replace(/\btại\s+av[a]?kids(?=$|[\s,.;:!?)/-])/gi, '');
                g = g.replace(/\bmua\s+sản\s+phẩm\s+trên(?=$|[\s,.;:!?)/-])/gi, '');
                g = g.replace(/\s*[-_]\s*(?:KM|Khuyến\s*mãi)\b.*$/gi, '');
                g = g.replace(/\s*[-–(]\s*(?:GIAO\s+)?(?:MÀU|MẪU|HÌNH|BAO\s*BÌ)\s*NGẪU\s*NHIÊN\s*\)?/gi, '');
                g = g.replace(/\b(?:cho\s+bé|trẻ\s+em)(?=$|[\s,.;:!?)/-])/gi, '');
                g = g.replace(/\bphiếu\s+mua\s+hàng\b/gi, 'PMH');
                g = g.replace(/\.\.\.|…/g, '');
                g = g.replace(/\(\s*\)/g, '');
                g = g.replace(/\s{2,}/g, ' ').replace(/^[\s,\-–—/:•]+|[\s,\-–—/:•]+$/g, '').trim();
                if (!g) return '';

                // Bỏ hẳn các chuỗi chỉ còn câu điều kiện rỗng
                if (/^(mua\s+(?:1|2|hóa\s+đơn)|áp\s+dụng|khách\s+hàng|không\s+áp\s+dụng)$/i.test(g)) return '';
                return this.formatNaturalVietnameseSentence(g);
            },

            joinVietnameseItemsNatural(items) {
                const list = Array.from(new Set(items.map((x) => String(x || '').trim()).filter(Boolean)));
                if (list.length === 0) return '';
                if (list.length === 1) return list[0];
                const capped = list.slice(0, 6);
                // Viết thường chữ đầu của các phần tử đứng sau cho câu trôi chảy (trừ từ viết tắt như PMH)
                const formatted = capped.map((item, idx) => {
                    if (idx === 0) return item.charAt(0).toUpperCase() + item.slice(1);
                    if (/^(PMH|VIP|UV|3D|4D|Set|Bình|Thẻ|Voucher)/i.test(item)) {
                        if (/^(PMH|VIP|UV|3D|4D)/.test(item)) return item;
                    }
                    return item.charAt(0).toLowerCase() + item.slice(1);
                });
                return `${formatted.slice(0, -1).join(', ')} hoặc ${formatted[formatted.length - 1]}`;
            },

            cleanCustomerPromoText(rawPromo) {
                const raw = String(rawPromo || '').trim();
                if (!raw || /^không có$/i.test(raw)) return '';

                const branches = raw
                    .replace(/(?:•|\n)\s*(?:Tặng|Mua)\s+\d+\s+quà\s+(?:tự\s+)?chọn[^:]*:/gi, '| Mua 1 chọn 1 quà:')
                    .split('|')
                    .map((b) => b.trim())
                    .filter(Boolean);

                const choiceGifts = [];
                const fixedPerks = [];
                const seenKey = new Set();

                const pushUnique = (targetArr, item) => {
                    const clean = this.toNaturalGiftName(item);
                    if (!clean || /^thẻ\s+cào$/i.test(clean)) return;
                    const key = this.stripDiacritics(clean).replace(/\s+/g, ' ').trim();
                    if (!key || seenKey.has(key)) return;
                    seenKey.add(key);
                    targetArr.push(clean);
                };

                for (const b of branches) {
                    // Chuẩn hóa nhánh chỉ có PMH hoặc điều kiện thu hộ/thẻ cào
                    const cleanedBranch = b
                        .replace(/\(\s*\d+\s*lựa\s*chọn\s*\)/gi, '')
                        .replace(/\(\s*trừ\s+thu\s+hộ[^)]*\)/gi, '')
                        .replace(/[,;\s]*\btrừ\s+thu\s+hộ(?:\s*(?:hoặc|và|,|\/)\s*thẻ\s+cào)?/gi, '')
                        .replace(/\b(?:áp\s+dụng\s+)?mua\s+(?:all|tất\s+cả)\s+sản\s+phẩm\s+tại\s+av[a]?kids\b/gi, '')
                        .replace(/\s{2,}/g, ' ')
                        .trim();

                    if (!cleanedBranch) continue;

                    const colonIdx = cleanedBranch.indexOf(':');
                    if (colonIdx === -1) {
                        if (/(?:quà|tặng|pmh|phiếu\s+mua\s+hàng|giảm\s+thêm)/i.test(cleanedBranch)) {
                            pushUnique(/pmh|phiếu\s+mua\s+hàng/i.test(cleanedBranch) && choiceGifts.length > 0 ? choiceGifts : fixedPerks, cleanedBranch);
                        }
                        continue;
                    }

                    const cond = cleanedBranch.slice(0, colonIdx).trim();
                    const giftStr = cleanedBranch.slice(colonIdx + 1).trim();
                    const isChoice = /chọn|tự\s*chọn/i.test(cond);
                    const subItems = giftStr.split(',').map((x) => x.trim()).filter(Boolean);

                    if (isChoice) {
                        subItems.forEach((it) => pushUnique(choiceGifts, it));
                    } else if (/tặng|quà|km|pmh/i.test(cond)) {
                        subItems.forEach((it) => pushUnique(fixedPerks, it));
                    } else {
                        const fullItem = this.toNaturalGiftName(cleanedBranch.slice(colonIdx + 1));
                        if (fullItem) pushUnique(fixedPerks, fullItem);
                    }
                }

                // Nếu vừa có danh sách quà chọn vừa có 1 PMH rời, gộp PMH vào cuối lựa chọn cho gọn
                const extraFixed = [];
                for (const p of fixedPerks) {
                    if (choiceGifts.length > 0 && /^PMH\b/i.test(p)) {
                        choiceGifts.push(p);
                    } else {
                        extraFixed.push(p);
                    }
                }

                const parts = [];
                if (choiceGifts.length >= 2) {
                    parts.push(`Tặng 1 quà tự chọn: ${this.joinVietnameseItemsNatural(choiceGifts)}`);
                } else if (choiceGifts.length === 1) {
                    parts.push(`Tặng kèm: ${choiceGifts[0]}`);
                }

                if (extraFixed.length > 0) {
                    const mergedFixed = this.joinVietnameseItemsNatural(extraFixed);
                    if (parts.length > 0) {
                        parts.push(`kèm ${mergedFixed.charAt(0).toLowerCase() + mergedFixed.slice(1)}`);
                    } else if (/tặng|quà/i.test(raw) && !/^(?:giảm\s+thêm|pmh)\b/i.test(mergedFixed)) {
                        parts.push(`Tặng kèm: ${mergedFixed}`);
                    } else {
                        parts.push(`Ưu đãi kèm: ${mergedFixed}`);
                    }
                }

                return parts.join(', ').replace(/\.\.\.|…/g, '').trim();
            },

            disambiguateCustomerDealGroups(groups) {
                const byBase = new Map();
                for (const g of groups) {
                    const baseKey = this.stripDiacritics(g.baseName || '');
                    if (!byBase.has(baseKey)) byBase.set(baseKey, []);
                    byBase.get(baseKey).push(g);
                }

                const stopWords = new Set(['combo', 'ta', 'quan', 'dan', 'bim', 'sua', 'bot', 'goi', 'bich', 'loc', 'hop', 'thung', 'size', 'mieng', 'cho', 'be', 'cua', 'va', 'giao', 'bao', 'bi', 'ngau', 'nhien']);

                for (const [, cluster] of byBase.entries()) {
                    if (cluster.length <= 1) continue;

                    // Kiểm tra xem có thực sự khác giá hoặc khác khuyến mãi không
                    const distinctDisplay = new Set(cluster.map((c) => `${Math.round(c.current_price)}|${c.baseName}`));
                    if (distinctDisplay.size <= 1) continue;

                    // 1. Thử phân biệt bằng số miếng/quy cách lấy từ tên gốc (vd "68–76 miếng" vs "40–48 miếng")
                    const pieceLabels = cluster.map((c) => {
                        const nums = (c.pieceCounts || []).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
                        if (nums.length === 0) return '';
                        const minP = nums[0];
                        const maxP = nums[nums.length - 1];
                        return minP === maxP ? `Loại ${minP} miếng` : `Loại ${minP}–${maxP} miếng`;
                    });
                    const uniquePieceLabels = new Set(pieceLabels.filter(Boolean));
                    if (uniquePieceLabels.size === cluster.length) {
                        cluster.forEach((c, idx) => {
                            c.baseName = `${c.baseName} (${pieceLabels[idx]})`;
                        });
                        continue;
                    }

                    // 2. Thử tách từ khóa đặc trưng khác biệt từ rawNames (dòng sản phẩm / pack size)
                    const tokenSets = cluster.map((c) => {
                        const toks = new Set();
                        for (const rn of (c.rawNames || [])) {
                            const cleaned = String(rn || '').replace(/\bsize\s+[a-z0-9-]+\b/gi, '').replace(/\([^)]*\)/g, ' ');
                            cleaned.split(/[\s,/+\-–]+/).forEach((w) => {
                                const norm = this.stripDiacritics(w).replace(/[^a-z0-9]/g, '');
                                if (norm.length >= 2 && !stopWords.has(norm)) toks.add(norm + '::' + w.trim());
                            });
                        }
                        return toks;
                    });

                    const allNormCounts = new Map();
                    tokenSets.forEach((ts) => {
                        const seenInGroup = new Set();
                        for (const entry of ts) {
                            const norm = entry.split('::')[0];
                            if (!seenInGroup.has(norm)) {
                                seenInGroup.add(norm);
                                allNormCounts.set(norm, (allNormCounts.get(norm) || 0) + 1);
                            }
                        }
                    });

                    const uniqueDescPerGroup = tokenSets.map((ts) => {
                        const uniq = [];
                        for (const entry of ts) {
                            const [norm, rawTok] = entry.split('::');
                            if (allNormCounts.get(norm) === 1 && !uniq.some((u) => this.stripDiacritics(u) === norm)) {
                                uniq.push(rawTok);
                            }
                        }
                        return uniq.slice(0, 3).join(' ');
                    });

                    if (new Set(uniqueDescPerGroup.filter(Boolean)).size === cluster.length) {
                        cluster.forEach((c, idx) => {
                            c.baseName = `${c.baseName} - ${uniqueDescPerGroup[idx]}`;
                        });
                        continue;
                    }

                    // 3. Phân biệt gọn theo gói / số miếng (loại bỏ hậu tố dài "Quy cách X - niêm yết ...")
                    const byOrigDesc = [...cluster].sort((a, b) => (b.original_price || b.current_price) - (a.original_price || a.current_price));
                    const tierTags = new Map();
                    byOrigDesc.forEach((c, idx) => {
                        const rawPiece = pieceLabels[cluster.indexOf(c)] ? pieceLabels[cluster.indexOf(c)].replace(/^Loại\s+/i, '').trim() : '';
                        let tierWord = '';
                        if (cluster.length === 2) {
                            tierWord = idx === 0 ? 'Gói lớn' : 'Gói tiêu chuẩn';
                        } else if (cluster.length === 3) {
                            tierWord = idx === 0 ? 'Gói lớn' : (idx === 1 ? 'Gói vừa' : 'Gói nhỏ');
                        } else {
                            tierWord = idx === 0 ? 'Gói lớn' : (idx === cluster.length - 1 ? 'Gói nhỏ' : `Gói vừa ${idx}`);
                        }
                        tierTags.set(c, rawPiece || tierWord);
                    });

                    const checkUnique = new Set();
                    cluster.forEach((c) => {
                        let candidate = `${c.baseName} (${tierTags.get(c)})`;
                        if (checkUnique.has(candidate)) {
                            candidate = `${c.baseName} (${tierTags.get(c)} • ${this.formatVnd(c.current_price)})`;
                        }
                        checkUnique.add(candidate);
                        c.baseName = candidate;
                    });
                }

                return groups;
            },

            sanitizeFlashPromoText(rawPromo, isFlash = false) {
                const raw = String(rawPromo || '').trim();
                if (!raw || /^không có$/i.test(raw)) return '';
                if (!isFlash) return raw;
                const branches = raw.split('|').map((b) => b.trim()).filter(Boolean);
                return branches.filter((b) => /flash\s*sale/i.test(b)).join(' | ');
            },

            formatZaloPromoFromPrintLogic(itemOrRaw) {
                const rawPromo = typeof itemOrRaw === 'string'
                    ? itemOrRaw
                    : (itemOrRaw?.rawPromoText ?? itemOrRaw?.promo_text ?? '');
                const isFlash = typeof itemOrRaw === 'object' && itemOrRaw !== null ? Boolean(itemOrRaw.is_flash_sale) : false;
                const rawClean = this.sanitizeFlashPromoText(rawPromo, isFlash);
                if (!rawClean) return '';

                // Tái sử dụng trực tiếp logic rút gọn KM của phần In (in-sieu-toc.js -> window.AvakidsPromoHelper)
                const helper = (typeof window !== 'undefined' && window.AvakidsPromoHelper)
                    ? window.AvakidsPromoHelper
                    : (typeof AvakidsPromoHelper !== 'undefined' ? AvakidsPromoHelper : null);

                let compacted = '';
                if (helper && typeof helper.compactPromoText === 'function') {
                    compacted = helper.compactPromoText(rawClean);
                } else {
                    compacted = this.cleanCustomerPromoText(rawClean);
                }

                return String(compacted || '')
                    .split(/\r?\n+/)
                    .map((line) => line.replace(/\.\.\.|…/g, '').trim())
                    .filter(Boolean)
                    .join(' • ');
            },

            buildGroupedCustomerDeals(pool) {
                const groupsMap = new Map();
                for (const r of pool) {
                    const { baseName, sizeLabel, pieceCount } = this.cleanCustomerProductName(r.product_name || '');
                    const safePromoRaw = this.sanitizeFlashPromoText(r.promo_text || '', Boolean(r.is_flash_sale));
                    const cleanPromo = this.cleanCustomerPromoText(safePromoRaw);
                    const printCompactPromo = this.formatZaloPromoFromPrintLogic({ rawPromoText: safePromoRaw, is_flash_sale: Boolean(r.is_flash_sale) });
                    const priceKey = Math.round(Number(r.current_price || 0));
                    const key = `${this.stripDiacritics(baseName)}||${priceKey}||${this.stripDiacritics(cleanPromo)}`;

                    const rowPrevCheaper = this.isRowCheaperThanPrev(r);
                    const rowAvg7Cheaper = this.isRowCheaperThanAvg7(r);

                    if (!groupsMap.has(key)) {
                        groupsMap.set(key, {
                            baseName,
                            sizes: [],
                            pieceCounts: [],
                            rawNames: [],
                            current_price: Number(r.current_price || 0),
                            original_price: Number(r.original_price || 0),
                            discount_pct: Number(r.discount_pct || 0),
                            is_flash_sale: Boolean(r.is_flash_sale),
                            is_best_deal_today: Boolean(r.is_best_deal_today),
                            is_cheaper_than_prev: rowPrevCheaper,
                            is_cheaper_than_avg7d: rowAvg7Cheaper,
                            pct_vs_prev: r.pct_vs_prev !== null && r.pct_vs_prev !== undefined ? Number(r.pct_vs_prev) : 0,
                            diff_vs_prev: r.diff_vs_prev !== null && r.diff_vs_prev !== undefined ? Number(r.diff_vs_prev) : 0,
                            pct_vs_avg7d: r.pct_vs_avg7d !== null && r.pct_vs_avg7d !== undefined ? Number(r.pct_vs_avg7d) : 0,
                            diff_vs_avg7d: r.diff_vs_avg7d !== null && r.diff_vs_avg7d !== undefined ? Number(r.diff_vs_avg7d) : 0,
                            cleanPromo,
                            printCompactPromo,
                            rawPromoText: safePromoRaw,
                            image_url: r.image_url || '',
                            sku: r.sku || '',
                            product_url: r.product_url || '',
                            category_group: r.category_group || '',
                            sub_category: r.sub_category || ''
                        });
                    }
                    const g = groupsMap.get(key);
                    if (sizeLabel) g.sizes.push(sizeLabel);
                    if (pieceCount) g.pieceCounts.push(pieceCount);
                    if (r.product_name) g.rawNames.push(r.product_name);
                    if (r.is_flash_sale) g.is_flash_sale = true;
                    if (r.is_best_deal_today) g.is_best_deal_today = true;
                    if (rowPrevCheaper) g.is_cheaper_than_prev = true;
                    if (rowAvg7Cheaper) g.is_cheaper_than_avg7d = true;
                    if (Number(r.discount_pct || 0) > g.discount_pct) g.discount_pct = Number(r.discount_pct || 0);
                    if (!g.image_url && r.image_url) g.image_url = r.image_url;
                    if (Number(r.original_price || 0) > g.original_price) g.original_price = Number(r.original_price || 0);
                    if (r.pct_vs_prev !== null && r.pct_vs_prev !== undefined && Number(r.pct_vs_prev) < g.pct_vs_prev) {
                        g.pct_vs_prev = Number(r.pct_vs_prev);
                    }
                    if (r.diff_vs_prev !== null && r.diff_vs_prev !== undefined && Number(r.diff_vs_prev) < g.diff_vs_prev) {
                        g.diff_vs_prev = Number(r.diff_vs_prev);
                    }
                    if (r.pct_vs_avg7d !== null && r.pct_vs_avg7d !== undefined && Number(r.pct_vs_avg7d) < g.pct_vs_avg7d) {
                        g.pct_vs_avg7d = Number(r.pct_vs_avg7d);
                    }
                    if (r.diff_vs_avg7d !== null && r.diff_vs_avg7d !== undefined && Number(r.diff_vs_avg7d) < g.diff_vs_avg7d) {
                        g.diff_vs_avg7d = Number(r.diff_vs_avg7d);
                    }
                }

                const grouped = this.disambiguateCustomerDealGroups(Array.from(groupsMap.values()));

                // Sắp xếp theo điểm hấp dẫn tổng hợp (Mức giảm + Flash Sale + Khuyến mãi + Giá trị tiết kiệm thực tế)
                grouped.sort((a, b) => this.scoreDealAttractiveness(b) - this.scoreDealAttractiveness(a));
                return grouped;
            },

            formatCustomerDealLineBlock(g, numIdx) {
                const sortedSizes = this.sortSizesNatural(g.sizes);
                const sizeTxt = sortedSizes.length > 0 ? ` (Size ${sortedSizes.join(' / ')})` : '';
                const cur = Number(g.current_price || 0);
                const orig = Number(g.original_price || 0);
                const saleStr = this.formatVnd(cur);
                const saveNum = (orig > cur && cur > 0) ? (orig - cur) : 0;
                const savePct = (orig > cur && orig > 0)
                    ? Math.round((saveNum / orig) * 100)
                    : Math.max(0, Math.round(Number(g.discount_pct || 0)));
                const flashTag = g.is_flash_sale ? ' ⚡ Flash Sale' : '';
                const pctTag = savePct > 0 ? ` - ${savePct}%` : '';

                const itemLines = [`${numIdx}. ${g.baseName}${sizeTxt}${flashTag}${pctTag}`];
                if (saveNum > 0) {
                    itemLines.push(`🔥${this.formatVnd(orig)} => ${saleStr}`);
                } else {
                    itemLines.push(`🔥${saleStr}`);
                }
                const promoSummary = g.printCompactPromo || this.formatZaloPromoFromPrintLogic(g);
                if (promoSummary) {
                    const promoNorm = this.stripDiacritics(promoSummary);
                    if (/\b(tang|qua|pmh|voucher|coupon|combo|mien phi|freeship)\b/.test(promoNorm)) {
                        itemLines.push(`🎁 ${promoSummary}`);
                    }
                }
                return itemLines.join('\n');
            },

            classifyCategoryBucket(item) {
                const catGroup = this.stripDiacritics(item?.category_group || '');
                const subCat = this.stripDiacritics(item?.sub_category || '');
                const catCombined = `${catGroup} ${subCat}`.trim();

                // Loại trừ nhóm phụ kiện bình sữa / máy móc để không nhận nhầm sang sữa
                const isMilkHardware = /\b(binh sua|may ham sua|may pha sua|tui tru sua|may tiet trung|co binh sua|num ty)\b/.test(catCombined);

                if (catCombined) {
                    if (/\b(bim|ta|ta dan|ta quan|ta lot|mieng lot)\b/.test(catCombined)) {
                        return 'diaper';
                    }
                    if (!isMilkHardware && /\b(sua|sua bot|sua pha san|sua tuoi|sua hat|sua nuoc|sua chua)\b/.test(catCombined)) {
                        return 'milk';
                    }
                    // Đã có dữ liệu danh mục rõ ràng thuộc ngành hàng khác -> không đoán mò từ tên SP
                    return 'other';
                }

                // Fallback khi item thiếu hoàn toàn metadata danh mục
                const nameNorm = this.stripDiacritics(item?.baseName || item?.product_name || '');
                if (!nameNorm) return 'unknown';
                if (/\b(ta quan|ta dan|ta lot|bim)\b/.test(nameNorm)) return 'diaper';
                if (!/\b(binh sua|may ham sua|may pha sua|tui tru sua|may tiet trung|co binh sua|num ty)\b/.test(nameNorm) &&
                    /\b(sua bot|sua pha san|sua tuoi|sua non|sua hat|sua nuoc)\b/.test(nameNorm)) {
                    return 'milk';
                }
                return 'unknown';
            },

            resolveCustomerClosingLine(items, selectedGroupVal) {
                const DEFAULT_CTA = '💬 Nhắn em giữ suất ưu đãi hôm nay nhé!';
                const groupNorm = this.stripDiacritics(selectedGroupVal || '');

                // Ưu tiên bộ lọc nhóm ngành hàng đang chọn trên giao diện (nếu người dùng đang lọc 1 ngành cụ thể)
                if (groupNorm) {
                    const selectedBucket = this.classifyCategoryBucket({ category_group: selectedGroupVal, sub_category: '' });
                    if (selectedBucket === 'diaper') return '💬 Nhắn em giữ size cho bé nhé!';
                    if (selectedBucket === 'milk') return '💬 Nhắn em giữ thùng/hộp cho bé nhé!';
                    return DEFAULT_CTA;
                }

                const list = Array.isArray(items) ? items : [];
                if (list.length === 0) return DEFAULT_CTA;

                let diaperCount = 0;
                let milkCount = 0;
                let otherCount = 0;
                for (const it of list) {
                    const b = this.classifyCategoryBucket(it);
                    if (b === 'diaper') diaperCount++;
                    else if (b === 'milk') milkCount++;
                    else if (b === 'other') otherCount++;
                }

                if (diaperCount > 0 && milkCount === 0 && otherCount === 0) {
                    return '💬 Nhắn em giữ size cho bé nhé!';
                }
                if (milkCount > 0 && diaperCount === 0 && otherCount === 0) {
                    return '💬 Nhắn em giữ thùng/hộp cho bé nhé!';
                }
                return DEFAULT_CTA;
            },

            scoreDealForBiggestDrop(g, scope = 'today') {
                if (!g) return 0;
                const cur = Number(g.current_price || 0);
                const orig = Number(g.original_price || 0);
                const saveAmt = (orig > cur && cur > 0) ? (orig - cur) : 0;
                const savePct = (orig > cur && cur > 0)
                    ? ((orig - cur) / orig) * 100
                    : Math.max(0, Number(g.discount_pct || 0));
                const avg7DropPct = Number(g.pct_vs_avg7d || 0) < 0 ? Math.abs(Number(g.pct_vs_avg7d)) : 0;
                const avg7DropAmt = Number(g.diff_vs_avg7d || 0) < 0 ? Math.abs(Number(g.diff_vs_avg7d)) : 0;
                const prevDropPct = Number(g.pct_vs_prev || 0) < 0 ? Math.abs(Number(g.pct_vs_prev)) : 0;
                const prevDropAmt = Number(g.diff_vs_prev || 0) < 0 ? Math.abs(Number(g.diff_vs_prev)) : 0;

                if (scope === 'yesterday') {
                    let yScore = prevDropPct * 3.0 + avg7DropPct * 3.0 + savePct * 1.5 + Math.min(50, (prevDropAmt + avg7DropAmt) / 5000);
                    if (g.is_cheaper_than_prev && g.is_cheaper_than_avg7d) yScore += 60;
                    if (g.is_flash_sale) yScore += 14;
                    if (g.cleanPromo) yScore += 12;
                    return yScore;
                }

                let score = savePct * 2.6 + avg7DropPct * 1.8 + prevDropPct * 1.2 + Math.min(60, saveAmt / 5000) + Math.min(24, avg7DropAmt / 6000);
                if (g.is_flash_sale) score += 20;
                if (g.is_best_deal_today) score += 12;
                if (g.cleanPromo) score += 18 + Math.min(18, this.extractPromoCashValue(g.cleanPromo) / 10000);
                return score;
            },

            selectBalancedTopDealsByCategory(sourceRows, selectedCats, limit, scope = 'today') {
                const cats = Array.isArray(selectedCats) ? selectedCats.filter(Boolean) : [];
                if (cats.length === 0 || limit <= 0) {
                    return { items: [], perCatQuota: 0, byCatPicked: new Map() };
                }

                // Gom nhóm theo từng ngành và sắp xếp theo mức giảm giá sâu nhất (ưu tiên deal giảm nhiều nhất)
                const catBuckets = [];
                for (const catName of cats) {
                    const catRows = (sourceRows || []).filter((r) => r.category_group === catName);
                    if (catRows.length === 0) continue;
                    const grouped = this.buildGroupedCustomerDeals(catRows);
                    const filtered = scope === 'yesterday'
                        ? grouped
                        : (() => {
                            const elig = grouped.filter((g) => this.isEligiblePromotionalDeal(g));
                            return elig.length > 0 ? elig : grouped;
                        })();
                    filtered.sort((a, b) => this.scoreDealForBiggestDrop(b, scope) - this.scoreDealForBiggestDrop(a, scope));
                    if (filtered.length > 0) {
                        catBuckets.push({
                            catName,
                            deals: filtered,
                            cursor: 0,
                            topScore: this.scoreDealForBiggestDrop(filtered[0], scope)
                        });
                    }
                }

                if (catBuckets.length === 0) {
                    return { items: [], perCatQuota: 0, byCatPicked: new Map() };
                }

                // Chia đều định mức cho số ngành thực tế đang chọn (vd 2 ngành Top 20 => 10/ngành; 4 ngành Top 20 => 5/ngành)
                catBuckets.sort((a, b) => b.topScore - a.topScore);
                const k = catBuckets.length;
                const baseQuota = Math.floor(limit / k);
                const rem = limit % k;

                const picked = [];
                const seenKeys = new Set();
                const byCatPicked = new Map();

                const takeFromBucket = (bucket, maxTake) => {
                    let took = 0;
                    while (bucket.cursor < bucket.deals.length && took < maxTake) {
                        const d = bucket.deals[bucket.cursor++];
                        const uniq = `${d.sku || ''}||${this.stripDiacritics(d.baseName || '')}||${Math.round(d.current_price || 0)}`;
                        if (seenKeys.has(uniq)) continue;
                        seenKeys.add(uniq);
                        picked.push(d);
                        byCatPicked.set(bucket.catName, (byCatPicked.get(bucket.catName) || 0) + 1);
                        took++;
                    }
                };

                catBuckets.forEach((b, idx) => {
                    const targetQuota = baseQuota + (idx < rem ? 1 : 0);
                    if (targetQuota > 0) takeFromBucket(b, targetQuota);
                });

                // Nếu 1 ngành ít SP hơn định mức, bù vòng tròn từ các ngành còn lại để đủ tổng Top N
                let progressed = true;
                while (picked.length < limit && progressed) {
                    progressed = false;
                    for (const b of catBuckets) {
                        if (picked.length >= limit) break;
                        const before = picked.length;
                        takeFromBucket(b, 1);
                        if (picked.length > before) progressed = true;
                    }
                }

                picked.sort((a, b) => this.scoreDealForBiggestDrop(b, scope) - this.scoreDealForBiggestDrop(a, scope));
                return {
                    items: picked,
                    perCatQuota: baseQuota,
                    byCatPicked
                };
            },

            buildZaloSectionText(deals, dateStr, scope = 'today', selectedCats = []) {
                const isYesterday = scope === 'yesterday';
                const isFlash = scope === 'flash';
                if (!deals || deals.length === 0) {
                    if (isYesterday) {
                        return `Chưa có sản phẩm nào giảm giá hơn hôm qua (${dateStr}).`;
                    }
                    if (isFlash) {
                        return `Chưa có sản phẩm Flash Sales hôm nay (${dateStr}).`;
                    }
                    return `Chưa có dữ liệu Deal HOT & Flash Sales hôm nay (${dateStr}).`;
                }

                let shopBrand = 'Avakids 02 Nguyễn Sơn';
                try {
                    const line1 = String(document.getElementById('zalo-store-line1')?.value || localStorage.getItem('avakids_zalo_store_line1') || '').trim();
                    if (line1) {
                        const firstSeg = line1.split(/\s+-\s+/)[0].trim();
                        if (firstSeg) {
                            shopBrand = firstSeg
                                .toLowerCase()
                                .split(/\s+/)
                                .map((w) => w ? (w.charAt(0).toUpperCase() + w.slice(1)) : '')
                                .join(' ');
                        }
                    }
                } catch (_) {}

                const heading = isYesterday
                    ? 'Ba mẹ ơi ! Rất nhiều sản phẩm đang giảm giá hơn hôm qua  :'
                    : `Ba mẹ ơi ! ${shopBrand} hôm nay đang Deal Giảm Sốc - Flash Sales theo suất các sản phẩm sau :`;

                const lines = [heading, ''];
                deals.forEach((g, idx) => {
                    lines.push(this.formatCustomerDealLineBlock(g, idx + 1));
                    lines.push('');
                });

                lines.push('Ba mẹ quan tâm sản phẩm nào cứ inbox vào nhóm, shop sẽ inbox liền nha ^^');
                return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
            },

            renderZaloMessage() {
                const todayBox = document.getElementById('zalo-preview-today');
                const yestBox = document.getElementById('zalo-preview-yesterday');
                if (!todayBox && !yestBox) return;

                const limit = parseInt(document.getElementById('zalo-top-limit')?.value || '20', 10) || 20;
                const allCats = this.zaloAllCategories || [];
                const selSet = this.zaloMsgSelectedCategories;
                const selectedCats = (selSet === null)
                    ? [...allCats]
                    : allCats.filter((c) => selSet.has(c));

                const quotaHint = document.getElementById('zalo-msg-quota-hint');
                const msgCountEl = document.getElementById('zalo-msg-deal-count');
                const todayCountEl = document.getElementById('zalo-msg-today-count');
                const yestCountEl = document.getElementById('zalo-msg-yesterday-count');

                if (quotaHint) {
                    if (selectedCats.length === 0) {
                        quotaHint.textContent = 'Chưa chọn nhóm ngành nào — hãy tick ít nhất 1 ngành ở danh sách trên.';
                    } else {
                        const basePerCat = Math.floor(limit / selectedCats.length);
                        const rem = limit % selectedCats.length;
                        quotaHint.textContent = rem === 0
                            ? `Đang chọn ${selectedCats.length} ngành • Top ${limit} → ${basePerCat} SP / ngành (giảm nhiều nhất).`
                            : `Đang chọn ${selectedCats.length} ngành • Top ${limit} → ~${basePerCat}-${basePerCat + 1} SP / ngành (giảm nhiều nhất).`;
                    }
                }

                const todayStr = new Date().toLocaleDateString('vi-VN');
                const allRows = this.rows || [];
                const todayPool = allRows.filter((r) => !selectedCats.length || selectedCats.includes(r.category_group));
                const yestPool = todayPool.filter((r) => this.isRowCheaperThanPrev(r) && this.isRowCheaperThanAvg7(r));

                const todayPick = this.selectBalancedTopDealsByCategory(todayPool, selectedCats, limit, 'today');
                const yestPick = this.selectBalancedTopDealsByCategory(yestPool, selectedCats, limit, 'yesterday');

                this._lastCustomerGroupedDeals = todayPick.items;
                this._lastYesterdayGroupedDeals = yestPick.items;

                if (todayBox) todayBox.value = this.buildZaloSectionText(todayPick.items, todayStr, 'today', selectedCats);
                if (yestBox) yestBox.value = this.buildZaloSectionText(yestPick.items, todayStr, 'yesterday', selectedCats);

                if (todayCountEl) todayCountEl.textContent = `${todayPick.items.length} deal`;
                if (yestCountEl) yestCountEl.textContent = `${yestPick.items.length} deal`;
                if (msgCountEl) msgCountEl.textContent = `Hôm nay: ${todayPick.items.length} • Hôm qua: ${yestPick.items.length}`;

                this.refreshAlbumImagesFromSelection('today');
                this.refreshAlbumImagesFromSelection('yesterday');
                this.refreshAlbumImagesFromSelection('flash');
            },

            drawRoundedRectPath(ctx, x, y, w, h, r) {
                const rad = Math.min(r, w / 2, h / 2);
                ctx.beginPath();
                ctx.moveTo(x + rad, y);
                ctx.arcTo(x + w, y, x + w, y + h, rad);
                ctx.arcTo(x + w, y + h, x, y + h, rad);
                ctx.arcTo(x, y + h, x, y, rad);
                ctx.arcTo(x, y, x + w, y, rad);
                ctx.closePath();
            },

            wrapCanvasLines(ctx, text, maxWidth, maxLines) {
                const words = String(text || '').trim().split(/\s+/).filter(Boolean);
                if (words.length === 0) return [];
                const lines = [];
                let cur = words[0];

                for (let i = 1; i < words.length; i++) {
                    const test = cur + ' ' + words[i];
                    if (ctx.measureText(test).width <= maxWidth) {
                        cur = test;
                    } else {
                        lines.push(cur);
                        cur = words[i];
                        if (lines.length >= maxLines) break;
                    }
                }
                if (lines.length < maxLines && cur) lines.push(cur);

                if (lines.length === maxLines && words.length > lines.join(' ').split(/\s+/).length) {
                    let last = lines[maxLines - 1];
                    while (last.length > 4 && ctx.measureText(last + '…').width > maxWidth) {
                        last = last.slice(0, -1).trim();
                    }
                    lines[maxLines - 1] = last + '…';
                }
                return lines;
            },

            async loadCorsImageSafe(url) {
                if (!url || !/^https?:\/\//i.test(url)) return null;
                try {
                    const img = await new Promise((resolve, reject) => {
                        const el = new Image();
                        el.crossOrigin = 'anonymous';
                        el.referrerPolicy = 'no-referrer';
                        const timer = setTimeout(() => reject(new Error('timeout')), 6500);
                        el.onload = () => { clearTimeout(timer); resolve(el); };
                        el.onerror = () => { clearTimeout(timer); reject(new Error('img-error')); };
                        el.src = url;
                    });
                    return img;
                } catch (_) {
                    try {
                        const res = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' });
                        if (!res.ok) return null;
                        const blob = await res.blob();
                        return await createImageBitmap(blob);
                    } catch (__) {
                        return null;
                    }
                }
            },

            drawChatBubbleIcon(ctx, x, y, size) {
                ctx.save();
                const w = size;
                const h = Math.round(size * 0.82);
                ctx.fillStyle = '#0EA5E9';
                this.drawRoundedRectPath(ctx, x, y, w, h, Math.round(h * 0.42));
                ctx.fill();

                // Đuôi bong bóng chat nhỏ góc dưới trái
                ctx.beginPath();
                ctx.moveTo(x + Math.round(w * 0.22), y + h - 2);
                ctx.lineTo(x + Math.round(w * 0.10), y + h + Math.round(size * 0.20));
                ctx.lineTo(x + Math.round(w * 0.42), y + h - 1);
                ctx.closePath();
                ctx.fill();

                // 3 chấm trắng bên trong bong bóng
                ctx.fillStyle = '#FFFFFF';
                const dotY = y + h * 0.5;
                const dotR = Math.max(1.8, size * 0.075);
                [-0.23, 0, 0.23].forEach((offset) => {
                    ctx.beginPath();
                    ctx.arc(x + w * 0.5 + w * offset, dotY, dotR, 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.restore();
            },

            drawGiftBoxIcon(ctx, x, y, size) {
                ctx.save();
                ctx.strokeStyle = '#D97706';
                ctx.fillStyle = '#FDE68A';
                ctx.lineWidth = 2;
                const topH = Math.round(size * 0.26);
                const boxY = y + Math.round(size * 0.24);
                const boxH = size - Math.round(size * 0.24);
                // Thân hộp
                this.drawRoundedRectPath(ctx, x + 2, boxY + topH - 2, size - 4, boxH - topH + 2, 3);
                ctx.fill();
                ctx.stroke();
                // Nắp hộp
                this.drawRoundedRectPath(ctx, x, boxY, size, topH, 3);
                ctx.fill();
                ctx.stroke();
                // Dây ruy băng đứng & nơ trên
                ctx.beginPath();
                ctx.moveTo(x + size / 2, boxY);
                ctx.lineTo(x + size / 2, y + size);
                ctx.moveTo(x + size / 2, boxY);
                ctx.quadraticCurveTo(x + size * 0.22, y, x + size * 0.28, boxY);
                ctx.moveTo(x + size / 2, boxY);
                ctx.quadraticCurveTo(x + size * 0.78, y, x + size * 0.72, boxY);
                ctx.stroke();
                ctx.restore();
            },

            measureHeaderBadgesLayout(ctx, leftLabel, rightLabel, maxTotalW, pillH) {
                const fontChoices = [23, 21, 19, 17, 15];
                const padChoices = [24, 18, 14];
                const minGap = 16;

                for (const padX of padChoices) {
                    for (const fontSize of fontChoices) {
                        ctx.font = `800 ${fontSize}px "Segoe UI", Arial, sans-serif`;
                        const leftW = Math.ceil(ctx.measureText(leftLabel).width) + padX * 2;
                        const rightW = Math.ceil(ctx.measureText(rightLabel).width) + padX * 2;
                        if (leftW + minGap + rightW <= maxTotalW) {
                            return { fontSize, padX, leftW, rightW, rightLabel, pillH };
                        }
                    }
                }

                // Fallback an toàn tuyệt đối nếu chuỗi badge bên phải quá dài bất thường
                const fontSize = 15;
                const padX = 14;
                ctx.font = `800 ${fontSize}px "Segoe UI", Arial, sans-serif`;
                const leftW = Math.ceil(ctx.measureText(leftLabel).width) + padX * 2;
                const maxRightW = Math.max(120, maxTotalW - minGap - leftW);
                let trimmedRight = rightLabel;
                while (trimmedRight.length > 6 && (Math.ceil(ctx.measureText(trimmedRight + '…').width) + padX * 2) > maxRightW) {
                    trimmedRight = trimmedRight.slice(0, -1).trim();
                }
                const finalRightLabel = trimmedRight === rightLabel ? rightLabel : (trimmedRight + '…');
                const rightW = Math.min(maxRightW, Math.ceil(ctx.measureText(finalRightLabel).width) + padX * 2);
                return { fontSize, padX, leftW, rightW, rightLabel: finalRightLabel, pillH };
            },

            measurePricingLayout(ctx, saleStr, origStr, saveBadgeTxt, maxW) {
                const savePadX = 28;
                const origGap = 20;
                const saveGap = 16;

                // Thử xếp 1 hàng (ưu tiên bố cục gọn nhất)
                for (const saleSize of [58, 52, 46]) {
                    ctx.font = `900 ${saleSize}px "Segoe UI", Arial, sans-serif`;
                    const saleW = Math.ceil(ctx.measureText(saleStr).width);

                    let origW = 0;
                    const origSize = saleSize >= 56 ? 30 : 27;
                    if (origStr) {
                        ctx.font = `700 ${origSize}px "Segoe UI", Arial, sans-serif`;
                        origW = Math.ceil(ctx.measureText(origStr).width);
                    }

                    let saveW = 0;
                    const saveFont = 20;
                    if (saveBadgeTxt) {
                        ctx.font = `700 ${saveFont}px "Segoe UI", Arial, sans-serif`;
                        saveW = Math.ceil(ctx.measureText(saveBadgeTxt).width) + savePadX;
                    }

                    const singleRowW = saleW + (origStr ? origGap + origW : 0) + (saveBadgeTxt ? saveGap + saveW : 0);
                    if (singleRowW <= maxW) {
                        return {
                            mode: 'single',
                            saleSize,
                            saleW,
                            origSize,
                            origW,
                            saveFont,
                            saveW,
                            totalH: 64
                        };
                    }
                }

                // Thử 2 hàng: [Giá bán + Giá gốc] ở hàng 1, [Nhãn tiết kiệm] ở hàng 2
                for (const saleSize of [56, 50, 44]) {
                    ctx.font = `900 ${saleSize}px "Segoe UI", Arial, sans-serif`;
                    const saleW = Math.ceil(ctx.measureText(saleStr).width);
                    const origSize = saleSize >= 54 ? 29 : 26;
                    ctx.font = `700 ${origSize}px "Segoe UI", Arial, sans-serif`;
                    const origW = origStr ? Math.ceil(ctx.measureText(origStr).width) : 0;

                    ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
                    const saveW = saveBadgeTxt ? (Math.ceil(ctx.measureText(saveBadgeTxt).width) + savePadX) : 0;

                    if (saleW + (origStr ? origGap + origW : 0) <= maxW) {
                        return {
                            mode: 'split_savings',
                            saleSize,
                            saleW,
                            origSize,
                            origW,
                            saveFont: 20,
                            saveW,
                            totalH: saveBadgeTxt ? 108 : 62
                        };
                    }
                }

                // Dự phòng khi cả giá bán & giá gốc đều rất dài nhiều chữ số: Giá bán hàng 1, Giá gốc + Tiết kiệm hàng 2
                let finalSaleSize = 52;
                while (finalSaleSize > 34) {
                    ctx.font = `900 ${finalSaleSize}px "Segoe UI", Arial, sans-serif`;
                    if (ctx.measureText(saleStr).width <= maxW) break;
                    finalSaleSize -= 4;
                }
                const saleW = Math.ceil(ctx.measureText(saleStr).width);
                const origSize = 27;
                ctx.font = `700 ${origSize}px "Segoe UI", Arial, sans-serif`;
                const origW = origStr ? Math.ceil(ctx.measureText(origStr).width) : 0;
                ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
                const saveW = saveBadgeTxt ? (Math.ceil(ctx.measureText(saveBadgeTxt).width) + savePadX) : 0;

                return {
                    mode: 'stacked_orig',
                    saleSize: finalSaleSize,
                    saleW,
                    origSize,
                    origW,
                    saveFont: 20,
                    saveW,
                    totalH: (origStr || saveBadgeTxt) ? 110 : 62
                };
            },

            async renderDealCardCanvas(deal) {
                const W = 900;
                const PAD_X = 40;
                const INNER_W = W - PAD_X * 2; // 820px

                // Tạo canvas tạm để đo trước kích thước thực tế mọi khối chữ
                const measureCanvas = document.createElement('canvas');
                measureCanvas.width = W;
                measureCanvas.height = 100;
                const mCtx = measureCanvas.getContext('2d');

                const curPrice = Number(deal.current_price || 0);
                const origPrice = Number(deal.original_price || 0);
                const saveNum = origPrice > curPrice ? (origPrice - curPrice) : 0;
                const savePct = origPrice > curPrice ? Math.round((saveNum / origPrice) * 100) : 0;
                const pct7 = Number(deal.pct_vs_avg7d || 0);
                const pctPrev = Number(deal.pct_vs_prev || 0);

                const leftLabel = 'AVAKIDS • DEAL HOT HÔM NAY';
                let badgeLabel = 'GIÁ TỐT HÔM NAY';
                let badgeBg = '#0EA5E9';
                if (deal.is_flash_sale && savePct > 0) {
                    badgeLabel = `FLASH SALE -${savePct}%`;
                    badgeBg = '#E11D48';
                } else if (savePct > 0) {
                    badgeLabel = `GIẢM SỐC -${savePct}%`;
                    badgeBg = '#E11D48';
                } else if (pct7 <= -3) {
                    badgeLabel = `RẺ HƠN TB7N ${Math.abs(Math.round(pct7))}%`;
                    badgeBg = '#059669';
                } else if (deal.cleanPromo) {
                    badgeLabel = 'KÈM QUÀ TẶNG HOT';
                    badgeBg = '#D97706';
                }

                const headerCfg = this.measureHeaderBadgesLayout(mCtx, leftLabel, badgeLabel, INNER_W, 50);

                // Đo tiêu đề sản phẩm (tối đa 2 dòng)
                const titleFont = '800 32px "Segoe UI", Arial, sans-serif';
                mCtx.font = titleFont;
                const titleLines = this.wrapCanvasLines(mCtx, deal.title || deal.baseName || 'Deal hot AVAKids', INNER_W, 2);
                const titleLineH = 42;
                const titleH = Math.max(titleLineH, titleLines.length * titleLineH);

                // Đo pill Size nếu có
                let sizePillH = 0;
                let sizePillW = 0;
                let sizeFontSize = 21;
                if (deal.sizeText) {
                    mCtx.font = `700 ${sizeFontSize}px "Segoe UI", Arial, sans-serif`;
                    sizePillW = Math.ceil(mCtx.measureText(deal.sizeText).width) + 32;
                    if (sizePillW > INNER_W) {
                        sizeFontSize = 18;
                        mCtx.font = `700 ${sizeFontSize}px "Segoe UI", Arial, sans-serif`;
                        sizePillW = Math.min(INNER_W, Math.ceil(mCtx.measureText(deal.sizeText).width) + 28);
                    }
                    sizePillH = 36;
                }

                // Đo cụm Giá bán + Giá gốc + Nhãn tiết kiệm
                const priceStr = this.formatVnd(curPrice);
                const origStr = origPrice > curPrice ? this.formatVnd(origPrice) : '';
                const saveBadgeTxt = saveNum > 0 ? `Tiết kiệm ${this.formatVnd(saveNum)}` : '';
                const priceCfg = this.measurePricingLayout(mCtx, priceStr, origStr, saveBadgeTxt, INNER_W);

                // Đo khung Quà tặng nếu có
                let promoLines = [];
                let promoBoxH = 0;
                if (deal.cleanPromo) {
                    mCtx.font = '700 22px "Segoe UI", Arial, sans-serif';
                    promoLines = this.wrapCanvasLines(mCtx, deal.cleanPromo, INNER_W - 72, 2);
                    if (promoLines.length > 0) {
                        promoBoxH = promoLines.length === 1 ? 56 : 86;
                    }
                }

                // Đo chiều cao ảnh thật trước để tối ưu khung ảnh & tỷ lệ tổng thể đồng bộ cho album Zalo
                const imgObj = await this.loadCorsImageSafe(deal.image_url);
                let imgRatio = 1;
                if (imgObj) {
                    const iw = imgObj.naturalWidth || imgObj.width || 1;
                    const ih = imgObj.naturalHeight || imgObj.height || 1;
                    imgRatio = iw / Math.max(1, ih);
                }

                const TOP_Y = 30;
                const BOX_GAP_TOP = 18;
                const boxY = TOP_Y + headerCfg.pillH + BOX_GAP_TOP; // 98
                const IMG_TO_TITLE_GAP = 22;
                const TITLE_TO_SIZE_GAP = sizePillH > 0 ? 10 : 0;
                const TO_PRICE_GAP = 14;
                const TO_PROMO_GAP = promoBoxH > 0 ? 14 : 0;
                const BOTTOM_PAD = 28;

                const bottomContentH =
                    IMG_TO_TITLE_GAP +
                    titleH +
                    TITLE_TO_SIZE_GAP +
                    sizePillH +
                    TO_PRICE_GAP +
                    priceCfg.totalH +
                    TO_PROMO_GAP +
                    promoBoxH +
                    BOTTOM_PAD;

                // Giữ chiều cao thẻ gọn, đồng đều quanh 860–1020px (tỷ lệ hài hòa gần vuông, 0 khoảng trắng thừa ở đáy)
                const desiredBoxH = imgRatio > 1.35 ? 430 : 470;
                let boxH = desiredBoxH;
                const rawTotalH = boxY + boxH + bottomContentH;
                if (rawTotalH < 860) {
                    boxH = Math.min(545, desiredBoxH + (860 - rawTotalH));
                } else if (rawTotalH > 1020) {
                    boxH = Math.max(390, desiredBoxH - (rawTotalH - 1020));
                }
                const H = boxY + boxH + bottomContentH;

                const canvas = document.createElement('canvas');
                canvas.width = W;
                canvas.height = H;
                const ctx = canvas.getContext('2d');

                // Nền sáng sạch phong cách AVAKids (trắng + nhấn hồng pastel nhẹ ở đầu, tránh lạm dụng gradient)
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, W, H);
                const topTint = ctx.createLinearGradient(0, 0, 0, 220);
                topTint.addColorStop(0, '#FFF1F6');
                topTint.addColorStop(1, '#FFFFFF');
                ctx.fillStyle = topTint;
                ctx.fillRect(0, 0, W, 220);

                // Viền ngoài mảnh tinh tế
                ctx.strokeStyle = '#FCE7F3';
                ctx.lineWidth = 3;
                this.drawRoundedRectPath(ctx, 12, 12, W - 24, H - 24, 28);
                ctx.stroke();

                // 1. HEADER BADGES (đo động theo measureText, căn giữa tuyệt đối, không bao giờ tràn/chồng)
                ctx.font = `800 ${headerCfg.fontSize}px "Segoe UI", Arial, sans-serif`;
                ctx.textBaseline = 'middle';
                ctx.textAlign = 'center';

                ctx.fillStyle = '#EC4899';
                this.drawRoundedRectPath(ctx, PAD_X, TOP_Y, headerCfg.leftW, headerCfg.pillH, headerCfg.pillH / 2);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(leftLabel, PAD_X + headerCfg.leftW / 2, TOP_Y + headerCfg.pillH / 2 + 1);

                const rightX = W - PAD_X - headerCfg.rightW;
                ctx.fillStyle = badgeBg;
                this.drawRoundedRectPath(ctx, rightX, TOP_Y, headerCfg.rightW, headerCfg.pillH, headerCfg.pillH / 2);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(headerCfg.rightLabel, rightX + headerCfg.rightW / 2, TOP_Y + headerCfg.pillH / 2 + 1);
                ctx.textAlign = 'left';

                // 2. KHUNG ẢNH SẢN PHẨM TRUNG TÂM (nổi bật, bóng đổ nhẹ tinh tế, giữ nguyên tỷ lệ gốc)
                ctx.save();
                ctx.shadowColor = 'rgba(15, 23, 42, 0.055)';
                ctx.shadowBlur = 20;
                ctx.shadowOffsetY = 6;
                ctx.fillStyle = '#FFFFFF';
                this.drawRoundedRectPath(ctx, PAD_X, boxY, INNER_W, boxH, 24);
                ctx.fill();
                ctx.restore();

                ctx.strokeStyle = '#F1F5F9';
                ctx.lineWidth = 2;
                this.drawRoundedRectPath(ctx, PAD_X, boxY, INNER_W, boxH, 24);
                ctx.stroke();

                if (imgObj) {
                    const iw = imgObj.naturalWidth || imgObj.width || 1;
                    const ih = imgObj.naturalHeight || imgObj.height || 1;
                    const pad = 20;
                    const scale = Math.min((INNER_W - pad * 2) / iw, (boxH - pad * 2) / ih);
                    const dw = Math.round(iw * scale);
                    const dh = Math.round(ih * scale);
                    const dx = Math.round(PAD_X + (INNER_W - dw) / 2);
                    const dy = Math.round(boxY + (boxH - dh) / 2);
                    ctx.drawImage(imgObj, dx, dy, dw, dh);
                } else {
                    const phW = 320;
                    const phH = 176;
                    const phX = PAD_X + Math.round((INNER_W - phW) / 2);
                    const phY = boxY + Math.round((boxH - phH) / 2);
                    ctx.fillStyle = '#FFF1F6';
                    this.drawRoundedRectPath(ctx, phX, phY, phW, phH, 24);
                    ctx.fill();
                    ctx.fillStyle = '#E11D48';
                    ctx.font = '800 40px "Be Vietnam Pro", "Segoe UI", Arial, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('AVAKIDS', W / 2, phY + 88);
                    ctx.textAlign = 'left';
                }

                // 3. TÊN SẢN PHẨM & SIZE PILL
                let curY = boxY + boxH + IMG_TO_TITLE_GAP;
                ctx.fillStyle = '#0F172A';
                ctx.font = titleFont;
                ctx.textBaseline = 'top';
                titleLines.forEach((line) => {
                    ctx.fillText(line, PAD_X, curY);
                    curY += titleLineH;
                });

                if (sizePillH > 0) {
                    curY += TITLE_TO_SIZE_GAP;
                    ctx.fillStyle = '#EFF6FF';
                    this.drawRoundedRectPath(ctx, PAD_X, curY, sizePillW, sizePillH, 10);
                    ctx.fill();
                    ctx.fillStyle = '#1D4ED8';
                    ctx.font = `700 ${sizeFontSize}px "Segoe UI", Arial, sans-serif`;
                    ctx.textBaseline = 'middle';
                    ctx.fillText(deal.sizeText, PAD_X + 14, curY + sizePillH / 2 + 1);
                    ctx.textBaseline = 'top';
                    curY += sizePillH;
                }

                // 4. GIÁ KHUYẾN MÃI (Ưu tiên 1) + GIÁ GỐC GẠCH NGANG & NHÃN TIẾT KIỆM (Ưu tiên 3)
                curY += TO_PRICE_GAP;
                const drawOrigWithStrike = (ox, baselineY, fontSize) => {
                    if (!origStr) return 0;
                    ctx.fillStyle = '#64748B';
                    ctx.font = `700 ${fontSize}px "Segoe UI", Arial, sans-serif`;
                    ctx.textBaseline = 'alphabetic';
                    ctx.fillText(origStr, ox, baselineY);
                    const ow = Math.ceil(ctx.measureText(origStr).width);
                    const strikeY = baselineY - Math.round(fontSize * 0.34);
                    ctx.strokeStyle = '#64748B';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.moveTo(ox - 3, strikeY);
                    ctx.lineTo(ox + ow + 3, strikeY);
                    ctx.stroke();
                    return ow;
                };

                const drawSavingsPill = (sx, topY, fontSize, width) => {
                    if (!saveBadgeTxt) return;
                    const pillH = 34;
                    ctx.fillStyle = '#DCFCE7';
                    this.drawRoundedRectPath(ctx, sx, topY, width, pillH, 10);
                    ctx.fill();
                    ctx.fillStyle = '#166534';
                    ctx.font = `700 ${fontSize}px "Segoe UI", Arial, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(saveBadgeTxt, sx + width / 2, topY + pillH / 2 + 1);
                    ctx.textAlign = 'left';
                };

                ctx.fillStyle = '#E11D48';
                ctx.font = `900 ${priceCfg.saleSize}px "Segoe UI", Arial, sans-serif`;
                ctx.textBaseline = 'alphabetic';
                const row1Baseline = curY + Math.round(priceCfg.saleSize * 0.88);
                ctx.fillText(priceStr, PAD_X, row1Baseline);

                if (priceCfg.mode === 'single') {
                    let nextX = PAD_X + priceCfg.saleW + 20;
                    if (origStr) {
                        const ow = drawOrigWithStrike(nextX, row1Baseline - 4, priceCfg.origSize);
                        nextX += ow + 16;
                    }
                    if (saveBadgeTxt) {
                        drawSavingsPill(nextX, row1Baseline - 33, priceCfg.saveFont, priceCfg.saveW);
                    }
                } else if (priceCfg.mode === 'split_savings') {
                    if (origStr) {
                        drawOrigWithStrike(PAD_X + priceCfg.saleW + 20, row1Baseline - 4, priceCfg.origSize);
                    }
                    if (saveBadgeTxt) {
                        drawSavingsPill(PAD_X, curY + 68, priceCfg.saveFont, priceCfg.saveW);
                    }
                } else {
                    const row2Y = curY + 68;
                    let nextX = PAD_X;
                    if (origStr) {
                        const ow = drawOrigWithStrike(nextX, row2Y + 26, priceCfg.origSize);
                        nextX += ow + 16;
                    }
                    if (saveBadgeTxt) {
                        drawSavingsPill(nextX, row2Y + 2, priceCfg.saveFont, priceCfg.saveW);
                    }
                }
                curY += priceCfg.totalH;

                // 5. KHUNG QUÀ TẶNG KÈM (nếu có)
                if (promoBoxH > 0) {
                    curY += TO_PROMO_GAP;
                    ctx.fillStyle = '#FFFBEB';
                    this.drawRoundedRectPath(ctx, PAD_X, curY, INNER_W, promoBoxH, 16);
                    ctx.fill();
                    ctx.strokeStyle = '#FDE68A';
                    ctx.lineWidth = 2;
                    this.drawRoundedRectPath(ctx, PAD_X, curY, INNER_W, promoBoxH, 16);
                    ctx.stroke();

                    this.drawGiftBoxIcon(ctx, PAD_X + 18, curY + 15, 24);

                    ctx.fillStyle = '#92400E';
                    ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
                    ctx.textBaseline = 'top';
                    const textStartY = promoLines.length === 1 ? curY + 17 : curY + 14;
                    promoLines.forEach((pLine, idx) => {
                        ctx.fillText(pLine, PAD_X + 52, textStartY + idx * 30);
                    });
                    curY += promoBoxH;
                }

                return canvas;
            },

            trimImageWhitespaceBounds(imgObj) {
                const iw = imgObj.naturalWidth || imgObj.width || 1;
                const ih = imgObj.naturalHeight || imgObj.height || 1;
                const fallback = { sx: 0, sy: 0, sw: iw, sh: ih };
                try {
                    const maxDim = 360;
                    const scale = Math.min(1, maxDim / Math.max(iw, ih));
                    const tw = Math.max(12, Math.round(iw * scale));
                    const th = Math.max(12, Math.round(ih * scale));
                    const scanCanvas = document.createElement('canvas');
                    scanCanvas.width = tw;
                    scanCanvas.height = th;
                    const sCtx = scanCanvas.getContext('2d');
                    if (!sCtx || typeof sCtx.getImageData !== 'function') return fallback;
                    sCtx.drawImage(imgObj, 0, 0, tw, th);
                    const data = sCtx.getImageData(0, 0, tw, th).data;

                    let minX = tw;
                    let minY = th;
                    let maxX = -1;
                    let maxY = -1;
                    for (let y = 0; y < th; y++) {
                        const rowOffset = y * tw * 4;
                        for (let x = 0; x < tw; x++) {
                            const idx = rowOffset + x * 4;
                            const a = data[idx + 3];
                            if (a < 15) continue;
                            const r = data[idx];
                            const g = data[idx + 1];
                            const b = data[idx + 2];
                            // Bỏ viền trắng / gần trắng dư thừa quanh ảnh sản phẩm
                            if (r >= 244 && g >= 244 && b >= 244) continue;
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }

                    if (maxX <= minX || maxY <= minY) return fallback;
                    const rawBw = maxX - minX + 1;
                    const rawBh = maxY - minY + 1;
                    if (rawBw < tw * 0.12 || rawBh < th * 0.12) return fallback;

                    const padT = Math.max(2, Math.round(Math.max(tw, th) * 0.015));
                    minX = Math.max(0, minX - padT);
                    minY = Math.max(0, minY - padT);
                    maxX = Math.min(tw - 1, maxX + padT);
                    maxY = Math.min(th - 1, maxY + padT);

                    const sx = Math.max(0, Math.floor(minX / scale));
                    const sy = Math.max(0, Math.floor(minY / scale));
                    const sw = Math.min(iw - sx, Math.ceil((maxX - minX + 1) / scale));
                    const sh = Math.min(ih - sy, Math.ceil((maxY - minY + 1) / scale));
                    if (sw <= 10 || sh <= 10) return fallback;
                    return { sx, sy, sw, sh };
                } catch (_) {
                    return fallback;
                }
            },

            formatCardSingleLineGift(ctx, rawPromo, maxWidth, allowRawFallback = false) {
                let s = this.cleanCustomerPromoText(rawPromo || '');
                if (!s && allowRawFallback) {
                    s = String(rawPromo || '').trim();
                }
                if (!s) return '';
                // Loại bỏ mã model/SKU kỹ thuật còn sót trong ngoặc hoặc hậu tố mã kho và mọi dấu "..."
                s = s.replace(/\[[A-Z0-9_-]{3,}\]/gi, '');
                s = s.replace(/\(\s*(?:Mã|Code|Model|SKU)\s*[:#]?\s*[A-Z0-9_-]+\s*\)/gi, '');
                s = s.replace(/\s*[-–]\s*[A-Z]{2,}\d{2,}[A-Z0-9-]*\b/g, '');
                s = s.replace(/\.{2,}|…/g, '');
                s = s.replace(/\s{2,}/g, ' ').replace(/^[\s,;:\-–•]+|[\s,;:\-–•]+$/g, '').trim();
                if (!s) return '';

                if (ctx.measureText(s).width <= maxWidth) return s;

                // Nếu câu có danh sách quà phân tách bởi dấu phẩy / "hoặc", rút bớt từng món nguyên vẹn để không tạo "..."
                const colonIdx = s.indexOf(':');
                if (colonIdx !== -1) {
                    const prefix = s.slice(0, colonIdx + 1).trim();
                    const rest = s.slice(colonIdx + 1).trim();
                    const rawParts = rest.split(/,\s*|\s+hoặc\s+/i).map((p) => p.trim()).filter(Boolean);
                    for (let keep = rawParts.length - 1; keep >= 1; keep--) {
                        const sub = rawParts.slice(0, keep);
                        const joined = sub.length === 1
                            ? `${prefix} ${sub[0]}`
                            : `${prefix} ${sub.slice(0, -1).join(', ')} hoặc ${sub[sub.length - 1]}`;
                        if (ctx.measureText(joined).width <= maxWidth) return joined;
                    }
                }

                // Fallback cắt gọn theo ranh giới từ (không để dấu "..." lơ lửng)
                const words = s.split(/\s+/).filter(Boolean);
                let out = '';
                for (const w of words) {
                    const test = out ? `${out} ${w}` : w;
                    if (ctx.measureText(test).width <= maxWidth) {
                        out = test;
                    } else {
                        break;
                    }
                }
                return out || s;
            },

            drawProductContactShadow(ctx, centerX, baseY, productWidth) {
                const rx = Math.max(40, Math.round(productWidth * 0.40));
                const ry = 10;
                ctx.save();
                ctx.translate(centerX, baseY);
                ctx.scale(1, ry / rx);
                const grad = ctx.createRadialGradient(0, 0, Math.round(rx * 0.12), 0, 0, rx);
                grad.addColorStop(0, 'rgba(15, 23, 42, 0.16)');
                grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.07)');
                grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, rx, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            },

            AVAKIDS_ELEPHANT_LOGO_DATA_URL: 'data:image/png;base64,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',

            getAvakidsElephantLogoSafe() {
                if (this._avakidsLogoImgCache && this._avakidsLogoImgCache.complete && (this._avakidsLogoImgCache.naturalWidth || 0) > 0) {
                    return Promise.resolve(this._avakidsLogoImgCache);
                }
                if (this._avakidsLogoImgPromise) return this._avakidsLogoImgPromise;
                this._avakidsLogoImgPromise = new Promise((resolve) => {
                    let done = false;
                    const finish = (val) => {
                        if (done) return;
                        done = true;
                        clearTimeout(timer);
                        resolve(val);
                    };
                    const timer = setTimeout(() => finish(null), 1500);
                    try {
                        if (typeof Image === 'undefined') return finish(null);
                        const img = new Image();
                        img.onload = () => {
                            this._avakidsLogoImgCache = img;
                            finish(img);
                        };
                        img.onerror = () => finish(null);
                        img.src = this.AVAKIDS_ELEPHANT_LOGO_DATA_URL;
                        if (img.complete && (img.naturalWidth || 0) > 0) {
                            this._avakidsLogoImgCache = img;
                            finish(img);
                        }
                    } catch (_) {
                        finish(null);
                    }
                });
                return this._avakidsLogoImgPromise;
            },

            drawTopLeftAvakidsElephantLogo(ctx, x, y, size = 212, logoImg = null, theme = null) {
                // Vẽ vầng hào quang sáng dịu phía sau (100% trong suốt, không đóng khung vuông) để hợp mọi màu nền & mọi mẫu template
                const cx = x + size / 2;
                const cy = y + size / 2;
                const glowR = Math.round(size * 0.62);
                ctx.save();
                const halo = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, glowR);
                halo.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
                halo.addColorStop(0.6, 'rgba(255, 255, 255, 0.12)');
                halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = halo;
                ctx.beginPath();
                ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                ctx.save();
                ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
                ctx.shadowBlur = 12;
                ctx.shadowOffsetY = 4;
                if (logoImg) {
                    const nw = logoImg.naturalWidth || size;
                    const nh = logoImg.naturalHeight || size;
                    const sc = Math.min((size + 26) / nw, (size + 18) / nh);
                    const dw = Math.round(nw * sc);
                    const dh = Math.round(nh * sc);
                    const dx = Math.round(cx - dw / 2);
                    const dy = Math.round(cy - dh / 2);
                    ctx.drawImage(logoImg, dx, dy, dw, dh);
                } else {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.font = `900 ${Math.round(size * 0.16)}px "Be Vietnam Pro", Arial, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('AVAKids', cx, y + Math.round(size * 0.18));
                    ctx.save();
                    ctx.translate(cx, y + Math.round(size * 0.62));
                    const sc = size / 155;
                    ctx.scale(sc, sc);
                    this.drawAvakidsElephantMascot(ctx, 0, 0);
                    ctx.restore();
                }
                ctx.restore();
            },

            drawAvakidsElephantMascot(ctx, cx, cy) {
                // Vẽ biểu tượng linh vật voi con AVAKids vector gọn đẹp (an toàn CORS 100%)
                ctx.save();
                // Tai trái & tai phải
                ctx.fillStyle = '#FBCFE8';
                ctx.beginPath();
                ctx.arc(cx - 38, cy - 4, 24, 0, Math.PI * 2);
                ctx.arc(cx + 38, cy - 4, 24, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#F9A8D4';
                ctx.beginPath();
                ctx.arc(cx - 40, cy - 2, 13, 0, Math.PI * 2);
                ctx.arc(cx + 40, cy - 2, 13, 0, Math.PI * 2);
                ctx.fill();

                // Đầu voi tròn đáng yêu
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(cx, cy, 34, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FCE7F3';
                ctx.lineWidth = 3;
                ctx.stroke();

                // Mắt & má hồng
                ctx.fillStyle = '#0F172A';
                ctx.beginPath();
                ctx.arc(cx - 12, cy - 6, 4.2, 0, Math.PI * 2);
                ctx.arc(cx + 12, cy - 6, 4.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(cx - 13.3, cy - 7.3, 1.5, 0, Math.PI * 2);
                ctx.arc(cx + 10.7, cy - 7.3, 1.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#F9A8D4';
                ctx.beginPath();
                ctx.arc(cx - 21, cy + 5, 5.5, 0, Math.PI * 2);
                ctx.arc(cx + 21, cy + 5, 5.5, 0, Math.PI * 2);
                ctx.fill();

                // Vòi voi cong vui nhộn
                ctx.strokeStyle = '#F472B6';
                ctx.lineWidth = 10;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(cx, cy + 4);
                ctx.quadraticCurveTo(cx + 2, cy + 28, cx + 18, cy + 22);
                ctx.stroke();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 6;
                ctx.stroke();

                // Vương miện / ngôi sao nhỏ vàng trên đỉnh đầu
                ctx.fillStyle = '#FDE047';
                ctx.beginPath();
                ctx.arc(cx, cy - 38, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            },

            drawGridPlusIntersection(ctx, x, y, arm = 14, color = '#DB1467') {
                ctx.save();
                if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
                ctx.strokeStyle = color;
                ctx.lineWidth = 3.8;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(x - arm, y);
                ctx.lineTo(x + arm, y);
                ctx.moveTo(x, y - arm);
                ctx.lineTo(x, y + arm);
                ctx.stroke();
                ctx.restore();
            },

            drawPriceWithSuperDong(ctx, centerX, baseY, numText, fontWeight, fontSize, fontFamily, color, strikeThrough = false, measureOnly = false, boldHighlight = false) {
                const raw = String(numText || '').trim();
                const hasDigits = /\d/.test(raw);
                const coreText = hasDigits ? raw.replace(/\s*[đĐ]\s*$/u, '').trim() : raw;
                const dongSize = Math.max(12, Math.round(fontSize * 0.56));
                const gap = hasDigits ? Math.max(2, Math.round(fontSize * 0.045)) : 0;

                ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
                const coreW = ctx.measureText(coreText).width;
                let dongW = 0;
                if (hasDigits) {
                    ctx.font = `${fontWeight} ${dongSize}px ${fontFamily}`;
                    dongW = ctx.measureText('đ').width;
                }
                const totalW = coreW + gap + dongW;
                if (measureOnly) return totalW;

                const startX = centerX - totalW / 2;
                ctx.save();
                ctx.fillStyle = color;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'alphabetic';
                if (boldHighlight) {
                    ctx.shadowColor = 'rgba(225, 29, 72, 0.22)';
                    ctx.shadowBlur = 7;
                    ctx.shadowOffsetY = 2;
                }
                ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
                if (boldHighlight && typeof ctx.strokeText === 'function') {
                    ctx.strokeStyle = color;
                    ctx.lineJoin = 'round';
                    ctx.lineWidth = Math.max(1.3, Math.round(fontSize * 0.038));
                    ctx.strokeText(coreText, startX, baseY);
                }
                ctx.fillText(coreText, startX, baseY);

                if (hasDigits) {
                    ctx.font = `${fontWeight} ${dongSize}px ${fontFamily}`;
                    const dongY = baseY - Math.round(fontSize * 0.35);
                    if (boldHighlight && typeof ctx.strokeText === 'function') {
                        ctx.lineWidth = Math.max(0.9, Math.round(dongSize * 0.04));
                        ctx.strokeText('đ', startX + coreW + gap, dongY);
                    }
                    ctx.fillText('đ', startX + coreW + gap, dongY);
                }

                if (strikeThrough) {
                    const strikeY = baseY - Math.round(fontSize * 0.33);
                    ctx.shadowColor = 'transparent';
                    ctx.strokeStyle = color;
                    ctx.lineWidth = Math.max(1.9, Math.round(fontSize * 0.1));
                    ctx.beginPath();
                    ctx.moveTo(startX - 3, strikeY);
                    ctx.lineTo(startX + totalW + 3, strikeY);
                    ctx.stroke();
                }
                ctx.restore();
                return totalW;
            },

            drawRedDiscountCircleBadge(ctx, cx, cy, r, topText, bottomText, fontFamily) {
                ctx.save();
                ctx.shadowColor = 'rgba(220, 38, 38, 0.34)';
                ctx.shadowBlur = 11;
                ctx.shadowOffsetY = 3;
                const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
                grad.addColorStop(0, '#FF3B47');
                grad.addColorStop(0.65, '#EF1D28');
                grad.addColorStop(1, '#D91420');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                ctx.save();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
                ctx.stroke();

                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#FFFFFF';
                ctx.font = `900 ${Math.round(r * 0.36)}px ${fontFamily}`;
                ctx.fillText(topText, cx, cy - r * 0.28);

                let botSize = Math.round(r * 0.66);
                ctx.font = `900 ${botSize}px ${fontFamily}`;
                const maxBotW = r * 1.66;
                while (ctx.measureText(bottomText).width > maxBotW && botSize > 14) {
                    botSize -= 2;
                    ctx.font = `900 ${botSize}px ${fontFamily}`;
                }
                ctx.shadowColor = 'rgba(127, 29, 29, 0.45)';
                ctx.shadowBlur = 4;
                ctx.shadowOffsetY = 2;
                ctx.fillStyle = '#FDE047';
                ctx.fillText(bottomText, cx, cy + r * 0.26);
                ctx.restore();
            },

            drawGoldFoldedRibbon(ctx, centerX, centerY, text, fontFamily) {
                const label = String(text || 'ƯU ĐÃI ĐẶC BIỆT').trim().toUpperCase();
                let fontSize = 31;
                ctx.font = `900 ${fontSize}px ${fontFamily}`;
                const maxFaceW = 840;
                while (ctx.measureText(label).width > maxFaceW - 84 && fontSize > 20) {
                    fontSize -= 2;
                    ctx.font = `900 ${fontSize}px ${fontFamily}`;
                }
                const faceW = Math.max(430, Math.min(maxFaceW, Math.ceil(ctx.measureText(label).width) + 92));
                const faceH = 62;
                const halfW = faceW / 2;
                const topY = centerY - faceH / 2;
                const botY = centerY + faceH / 2;
                const tailDrop = 10;
                const tailOut = 42;
                const creaseW = 24;

                ctx.save();
                // Tail trái & phải gập ra sau (tạo hiệu ứng ruy-băng 3D kiểu tờ rơi)
                const drawTail = (dir) => {
                    const edgeX = centerX + dir * halfW;
                    ctx.fillStyle = '#CA8A04';
                    ctx.beginPath();
                    ctx.moveTo(edgeX - dir * creaseW, botY);
                    ctx.lineTo(edgeX + dir * tailOut, botY + tailDrop);
                    ctx.lineTo(edgeX + dir * (tailOut - 18), centerY + tailDrop * 0.6);
                    ctx.lineTo(edgeX + dir * tailOut, topY + tailDrop);
                    ctx.lineTo(edgeX, topY + tailDrop);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = '#A16207';
                    ctx.beginPath();
                    ctx.moveTo(edgeX - dir * creaseW, botY);
                    ctx.lineTo(edgeX, botY);
                    ctx.lineTo(edgeX, botY + tailDrop);
                    ctx.closePath();
                    ctx.fill();
                };
                drawTail(-1);
                drawTail(1);

                // Mặt chính ruy-băng vàng rực viền trắng sắc nét
                ctx.shadowColor = 'rgba(120, 53, 15, 0.28)';
                ctx.shadowBlur = 12;
                ctx.shadowOffsetY = 4;
                const ribGrad = ctx.createLinearGradient(centerX - halfW, topY, centerX + halfW, botY);
                ribGrad.addColorStop(0, '#FEF08A');
                ribGrad.addColorStop(0.5, '#FDE047');
                ribGrad.addColorStop(1, '#FACC15');
                ctx.fillStyle = ribGrad;
                ctx.beginPath();
                ctx.moveTo(centerX - halfW - 14, centerY);
                ctx.lineTo(centerX - halfW + 10, topY);
                ctx.lineTo(centerX + halfW - 10, topY);
                ctx.lineTo(centerX + halfW + 14, centerY);
                ctx.lineTo(centerX + halfW - 10, botY);
                ctx.lineTo(centerX - halfW + 10, botY);
                ctx.closePath();
                ctx.fill();

                ctx.shadowColor = 'transparent';
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
                ctx.lineWidth = 2.5;
                ctx.stroke();

                ctx.fillStyle = '#0B3B8C';
                ctx.font = `900 ${fontSize}px ${fontFamily}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(label, centerX, centerY + 1, faceW - 44);
                ctx.restore();
            },

            drawPercentCouponSticker(ctx, x, y, rotDeg, scale, fontFamily) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate((rotDeg * Math.PI) / 180);
                ctx.scale(scale, scale);

                const w = 68;
                const h = 42;
                ctx.shadowColor = 'rgba(131, 24, 67, 0.25)';
                ctx.shadowBlur = 8;
                ctx.shadowOffsetY = 3;
                const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
                grad.addColorStop(0, '#FEF08A');
                grad.addColorStop(1, '#F59E0B');
                ctx.fillStyle = grad;
                this.drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 8);
                ctx.fill();

                ctx.shadowColor = 'transparent';
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.lineWidth = 2;
                ctx.stroke();

                if (typeof ctx.setLineDash === 'function') ctx.setLineDash([3, 3]);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
                ctx.beginPath();
                ctx.moveTo(-w / 2 + 16, -h / 2 + 4);
                ctx.lineTo(-w / 2 + 16, h / 2 - 4);
                ctx.stroke();
                if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);

                ctx.fillStyle = '#B45309';
                ctx.font = `900 24px ${fontFamily}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('%', 6, 1);
                ctx.restore();
            },

            drawProductMiniCardOnSheet(ctx, deal, imgObj, cellX, cellY, cellW, cellH, theme = null, opts = null) {
                const FONT_FAMILY = '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif';
                const IN_PAD = 18;
                const innerW = cellW - IN_PAD * 2; // 366px cho lưới 4 cột (cellW = 402)
                const priceColor = (theme && theme.priceColor) ? theme.priceColor : '#E11D48';
                const placeholderBg = (theme && theme.placeholderBg) ? theme.placeholderBg : '#FFF1F6';

                const curPrice = Number(deal.current_price || 0);
                const origPrice = Number(deal.original_price || 0);
                const saveNum = (origPrice > curPrice && curPrice > 0) ? (origPrice - curPrice) : 0;
                const savePct = (origPrice > curPrice && curPrice > 0)
                    ? Math.round((saveNum / origPrice) * 100)
                    : Math.max(0, Math.round(Number(deal.discount_pct || 0)));
                const pct7 = Number(deal.pct_vs_avg7d || 0);
                const pctPrev = Number(deal.pct_vs_prev || 0);

                // 1. TÊN SẢN PHẨM ĐẬM RÕ NÉT + SIZE GỌN (Vùng trên cùng của ô)
                let curY = cellY + 18;
                const cleanTitle = this.formatCleanDealCardTitle(deal.title || deal.baseName || 'Deal hot AVAKids');
                ctx.fillStyle = '#0F2942';
                ctx.font = `800 20px ${FONT_FAMILY}`;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                const titleLines = this.wrapCanvasLines(ctx, cleanTitle, innerW, 2);
                titleLines.forEach((line) => {
                    ctx.fillText(line, cellX + IN_PAD, curY);
                    curY += 25;
                });

                if (deal.sizeText) {
                    curY += 3;
                    ctx.font = `700 14px ${FONT_FAMILY}`;
                    const szW = Math.min(innerW, Math.ceil(ctx.measureText(deal.sizeText).width) + 18);
                    ctx.fillStyle = '#EFF6FF';
                    this.drawRoundedRectPath(ctx, cellX + IN_PAD, curY, szW, 22, 7);
                    ctx.fill();
                    ctx.fillStyle = '#1D4ED8';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(deal.sizeText, cellX + IN_PAD + 9, curY + 12, szW - 12);
                    ctx.textBaseline = 'top';
                }

                // 2. KHU VỰC ẢNH SẢN PHẨM + HUY HIỆU TRÒN ĐỎ GÓC PHẢI TRÊN + QUÀ TẶNG BÊN DƯỚI (NẾU CÓ)
                const imgZoneY = cellY + 98;
                const imgZoneH = 294;
                ctx.font = `700 14.5px ${FONT_FAMILY}`;
                const compactGift = deal.cleanPromo ? this.formatCardSingleLineGift(ctx, deal.cleanPromo, 360, Boolean(deal.allowRawPromoFallback)) : '';
                const hasGiftBadge = Boolean(compactGift);

                const circleR = 44;
                const circleCx = cellX + cellW - IN_PAD - circleR;
                const circleCy = imgZoneY + circleR + 2;

                const giftColW = hasGiftBadge ? 148 : 0;
                const imgAreaX = cellX + IN_PAD;
                const imgAreaW = hasGiftBadge ? (innerW - giftColW - 8) : innerW;

                // Khung nền trắng sạch + giữ nguyên tỷ lệ ảnh gốc + bóng tiếp xúc dưới đáy SP
                if (imgObj) {
                    const crop = this.trimImageWhitespaceBounds(imgObj);
                    const padX = hasGiftBadge ? 6 : 16;
                    const padTop = 10;
                    const padBottom = 16;
                    const scale = Math.min((imgAreaW - padX * 2) / crop.sw, (imgZoneH - padTop - padBottom) / crop.sh);
                    const dw = Math.max(1, Math.round(crop.sw * scale));
                    const dh = Math.max(1, Math.round(crop.sh * scale));
                    const dx = Math.round(imgAreaX + (imgAreaW - dw) / 2);
                    const dy = Math.round(imgZoneY + padTop + (imgZoneH - padTop - padBottom - dh) / 2);

                    this.drawProductContactShadow(ctx, dx + dw / 2, dy + dh + 2, dw);
                    ctx.drawImage(imgObj, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
                } else {
                    const phW = Math.min(200, imgAreaW - 16);
                    const phH = 112;
                    const phX = imgAreaX + Math.round((imgAreaW - phW) / 2);
                    const phY = imgZoneY + Math.round((imgZoneH - phH) / 2);
                    ctx.fillStyle = placeholderBg;
                    this.drawRoundedRectPath(ctx, phX, phY, phW, phH, 16);
                    ctx.fill();
                    ctx.fillStyle = priceColor;
                    ctx.font = `800 24px ${FONT_FAMILY}`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('AVAKIDS', phX + phW / 2, phY + phH / 2);
                    ctx.textAlign = 'left';
                }

                // Badge quà tặng bo góc đặt gọn bên dưới tem tròn đỏ ở cột phải (không bao giờ đè nhau)
                if (hasGiftBadge) {
                    const gx = imgAreaX + imgAreaW + 8;
                    ctx.font = `700 14.5px ${FONT_FAMILY}`;
                    const giftLines = this.wrapCanvasLines(ctx, compactGift, giftColW - 18, 3);
                    const gBoxH = Math.min(130, 38 + giftLines.length * 19);
                    const minGiftY = imgZoneY + circleR * 2 + 12;
                    const gy = Math.min(
                        imgZoneY + imgZoneH - gBoxH - 4,
                        Math.max(minGiftY, imgZoneY + Math.round((imgZoneH - gBoxH) / 2) + 34)
                    );

                    ctx.save();
                    ctx.shadowColor = 'rgba(217, 119, 6, 0.12)';
                    ctx.shadowBlur = 8;
                    ctx.shadowOffsetY = 2;
                    ctx.fillStyle = '#FFFBEB';
                    this.drawRoundedRectPath(ctx, gx, gy, giftColW, gBoxH, 13);
                    ctx.fill();
                    ctx.restore();

                    ctx.strokeStyle = '#F59E0B';
                    ctx.lineWidth = 1.6;
                    this.drawRoundedRectPath(ctx, gx, gy, giftColW, gBoxH, 13);
                    ctx.stroke();

                    this.drawGiftBoxIcon(ctx, gx + 9, gy + 9, 16);
                    ctx.fillStyle = '#B45309';
                    ctx.font = `800 12.5px ${FONT_FAMILY}`;
                    ctx.textBaseline = 'middle';
                    ctx.fillText('QUÀ TẶNG', gx + 30, gy + 18);

                    ctx.fillStyle = '#92400E';
                    ctx.font = `700 14.5px ${FONT_FAMILY}`;
                    ctx.textBaseline = 'top';
                    giftLines.forEach((gl, i) => {
                        const cleanGl = gl.replace(/\.{2,}|…/g, '').trim();
                        ctx.fillText(cleanGl, gx + 9, gy + 34 + i * 19);
                    });
                }

                // Huy hiệu tròn đỏ GIẢM xx% (hoặc DEAL HOT) ở góc phải trên vùng ảnh
                let pctBadgeVal = savePct;
                if (pctBadgeVal <= 0 && pct7 <= -3) pctBadgeVal = Math.abs(Math.round(pct7));
                else if (pctBadgeVal <= 0 && pctPrev <= -3) pctBadgeVal = Math.abs(Math.round(pctPrev));
                const badgeTop = pctBadgeVal > 0 ? 'GIẢM' : 'DEAL';
                const badgeBottom = pctBadgeVal > 0 ? `${pctBadgeVal}%` : 'HOT';
                this.drawRedDiscountCircleBadge(ctx, circleCx, circleCy, circleR, badgeTop, badgeBottom, FONT_FAMILY);

                // 3. CỤM GIÁ CĂN GIỮA 100% PHÍA DƯỚI - FONT GIÁ GIẢM TO RÕ NỔI BẬT + CHỮ "đ" NHỎ CAO
                const priceAnchorY = cellY + 398;
                const cellCenterX = cellX + cellW / 2;
                const stripDong = (s) => String(s || '').replace(/\s*[đĐ]\s*$/u, '').trim();
                const saleCore = curPrice > 0 ? stripDong(this.formatVnd(curPrice)) : (stripDong(deal.rawPriceText) || '--');
                const origCore = (origPrice > curPrice && curPrice > 0) ? stripDong(this.formatVnd(origPrice)) : '';

                const priceMaxW = innerW - 10;
                let saleSize = 48;
                while (this.drawPriceWithSuperDong(ctx, cellCenterX, 0, saleCore, '900', saleSize, FONT_FAMILY, priceColor, false, true, true) > priceMaxW && saleSize > 28) {
                    saleSize -= 2;
                }
                const priceBaseY = priceAnchorY + Math.round(saleSize * 0.94);
                this.drawPriceWithSuperDong(ctx, cellCenterX, priceBaseY, saleCore, '900', saleSize, FONT_FAMILY, priceColor, false, false, true);

                // Giá gốc gạch ngang căn giữa ngay bên dưới giá bán (nhỏ gọn để làm nổi bật giá giảm)
                if (origCore) {
                    const origBaseY = priceBaseY + 26;
                    this.drawPriceWithSuperDong(ctx, cellCenterX, origBaseY, origCore, '700', 19, FONT_FAMILY, '#64748B', true, false, false);
                }

                // Mã web 6 số (#132221) ở góc dưới bên phải mỗi ô sản phẩm (khi bật trong Admin)
                if (opts && opts.showWebId) {
                    const webId = this.extractWebProductId(deal);
                    if (webId) {
                        const codeTxt = `#${webId}`;
                        ctx.save();
                        ctx.font = `700 15px ${FONT_FAMILY}`;
                        const padX = 7;
                        const pillH = 22;
                        const pillW = Math.ceil(ctx.measureText(codeTxt).width) + padX * 2;
                        const pillX = cellX + cellW - IN_PAD - pillW + 2;
                        const pillY = cellY + cellH - pillH - 12;
                        ctx.fillStyle = '#F1F5F9';
                        this.drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 6);
                        ctx.fill();
                        ctx.strokeStyle = '#CBD5E1';
                        ctx.lineWidth = 1;
                        ctx.stroke();
                        ctx.fillStyle = '#475569';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(codeTxt, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
                        ctx.restore();
                    }
                }
            },

            drawHeaderCenteredTypography(ctx, textCx, maxW, mainY, subY, mainHeadline, subHeadline, opts, FONT_FAMILY) {
                const {
                    mainColor = '#FFFFFF',
                    mainShadow = 'rgba(131, 24, 67, 0.45)',
                    mainStroke = null,
                    subColor = '#FDE047',
                    subShadow = 'rgba(131, 24, 67, 0.58)',
                    subStroke = 'rgba(131, 24, 67, 0.50)',
                    isYesterday = false,
                    hasCustomSub = false,
                    maxDiscPct = 0
                } = opts || {};

                let mainSize = (isYesterday || mainHeadline.length > 24) ? 40 : 48;
                ctx.font = `900 ${mainSize}px ${FONT_FAMILY}`;
                while (ctx.measureText(mainHeadline).width > maxW && mainSize > 24) {
                    mainSize -= 2;
                    ctx.font = `900 ${mainSize}px ${FONT_FAMILY}`;
                }
                ctx.save();
                ctx.shadowColor = mainShadow;
                ctx.shadowBlur = 12;
                ctx.shadowOffsetY = 4;
                ctx.font = `900 ${mainSize}px ${FONT_FAMILY}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'top';
                if (mainStroke && typeof ctx.strokeText === 'function') {
                    ctx.lineWidth = 4;
                    ctx.strokeStyle = mainStroke;
                    ctx.strokeText(mainHeadline, textCx, mainY, maxW);
                }
                ctx.fillStyle = mainColor;
                ctx.fillText(mainHeadline, textCx, mainY, maxW);
                ctx.restore();

                const safeSubY = Math.max(subY, mainY + Math.round(mainSize * 1.18) + 34);
                let subSize = hasCustomSub ? 78 : (maxDiscPct > 0 ? 96 : 60);
                ctx.font = `900 ${subSize}px ${FONT_FAMILY}`;
                while (ctx.measureText(subHeadline).width > maxW && subSize > 32) {
                    subSize -= 2;
                    ctx.font = `900 ${subSize}px ${FONT_FAMILY}`;
                }
                ctx.save();
                ctx.shadowColor = subShadow;
                ctx.shadowBlur = 14;
                ctx.shadowOffsetY = 6;
                ctx.font = `900 ${subSize}px ${FONT_FAMILY}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'top';
                if (subStroke && typeof ctx.strokeText === 'function') {
                    ctx.lineWidth = 6;
                    ctx.strokeStyle = subStroke;
                    ctx.strokeText(subHeadline, textCx, safeSubY, maxW);
                }
                ctx.fillStyle = subColor;
                ctx.fillText(subHeadline, textCx, safeSubY, maxW);
                ctx.restore();
                ctx.textAlign = 'left';
            },

            drawLightningBoltIcon(ctx, x, y, scale = 1, rotDeg = 0, color = '#FDE047') {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate((rotDeg * Math.PI) / 180);
                ctx.scale(scale, scale);
                ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
                ctx.shadowBlur = 10;
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.moveTo(8, -32);
                ctx.lineTo(-18, 4);
                ctx.lineTo(-2, 4);
                ctx.lineTo(-10, 32);
                ctx.lineTo(18, -4);
                ctx.lineTo(2, -4);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            },

            drawBuntingFlagsRow(ctx, startX, endX, topY) {
                const palette = ['#FDE047', '#FFFFFF', '#38BDF8', '#FB923C', '#F472B6', '#A3E635'];
                const count = 14;
                const step = (endX - startX) / count;
                ctx.save();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(startX, topY);
                ctx.quadraticCurveTo((startX + endX) / 2, topY + 14, endX, topY);
                ctx.stroke();

                for (let i = 0; i < count; i++) {
                    const fx1 = startX + i * step + 3;
                    const fx2 = startX + (i + 1) * step - 3;
                    const fmid = (fx1 + fx2) / 2;
                    const t = (i + 0.5) / count;
                    const archY = topY + Math.sin(t * Math.PI) * 10;
                    ctx.fillStyle = palette[i % palette.length];
                    ctx.beginPath();
                    ctx.moveTo(fx1, archY);
                    ctx.lineTo(fx2, archY);
                    ctx.lineTo(fmid, archY + 26);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();
            },

            drawTetBlossom(ctx, cx, cy, r = 12, isPeach = false) {
                ctx.save();
                ctx.translate(cx, cy);
                const petalColor = isPeach ? '#FDA4AF' : '#FACC15';
                const petalEdge = isPeach ? '#F43F5E' : '#F59E0B';
                for (let i = 0; i < 5; i++) {
                    ctx.save();
                    ctx.rotate((i * Math.PI * 2) / 5);
                    ctx.fillStyle = petalColor;
                    ctx.strokeStyle = petalEdge;
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.ellipse(0, -r * 0.62, r * 0.42, r * 0.56, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }
                ctx.fillStyle = isPeach ? '#FACC15' : '#DC2626';
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            },

            drawTetBranch(ctx, x, y, flipX = false, isPeach = false) {
                ctx.save();
                ctx.translate(x, y);
                if (flipX) ctx.scale(-1, 1);
                ctx.strokeStyle = '#78350F';
                ctx.lineWidth = 5;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(68, 22, 138, 10);
                ctx.moveTo(45, 13);
                ctx.quadraticCurveTo(75, 42, 112, 46);
                ctx.stroke();
                // Nụ hoa & lá non
                ctx.fillStyle = '#4ADE80';
                [[34, 8], [92, 16], [76, 36]].forEach(([lx, ly]) => {
                    ctx.beginPath();
                    ctx.ellipse(lx, ly, 7, 3.2, -0.4, 0, Math.PI * 2);
                    ctx.fill();
                });
                this.drawTetBlossom(ctx, 26, 4, 13, isPeach);
                this.drawTetBlossom(ctx, 72, 18, 15, isPeach);
                this.drawTetBlossom(ctx, 118, 12, 12, isPeach);
                this.drawTetBlossom(ctx, 104, 44, 11, isPeach);
                this.drawTetBlossom(ctx, 140, 8, 9, isPeach);
                ctx.restore();
            },

            drawTetLantern(ctx, cx, cy, scale = 1) {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(scale, scale);
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, -28);
                ctx.lineTo(0, -16);
                ctx.stroke();
                const g = ctx.createRadialGradient(-4, -2, 3, 0, 0, 20);
                g.addColorStop(0, '#F87171');
                g.addColorStop(0.65, '#DC2626');
                g.addColorStop(1, '#7F1D1D');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.ellipse(0, 0, 17, 15, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 1.8;
                ctx.stroke();
                ctx.fillStyle = '#FACC15';
                ctx.fillRect(-7, -16, 14, 4);
                ctx.fillRect(-7, 13, 14, 4);
                // Tua vàng dưới đèn lồng
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 1.8;
                [-4, 0, 4].forEach((tx) => {
                    ctx.beginPath();
                    ctx.moveTo(tx, 17);
                    ctx.lineTo(tx, 29);
                    ctx.stroke();
                });
                ctx.restore();
            },

            drawTetLionHead(ctx, cx, cy, scale = 1) {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(scale, scale);
                // Vòng bờm trắng/vàng
                ctx.fillStyle = '#FEF3C7';
                ctx.beginPath();
                ctx.arc(0, 2, 34, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 3;
                ctx.stroke();
                // Mặt lân đỏ son
                ctx.fillStyle = '#DC2626';
                ctx.beginPath();
                ctx.ellipse(0, 0, 27, 25, 0, 0, Math.PI * 2);
                ctx.fill();
                // Sừng vàng trên trán
                ctx.fillStyle = '#FACC15';
                ctx.beginPath();
                ctx.moveTo(-8, -22);
                ctx.lineTo(0, -37);
                ctx.lineTo(8, -22);
                ctx.closePath();
                ctx.fill();
                // Chấm gương trán
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(0, -14, 5, 0, Math.PI * 2);
                ctx.fill();
                // Mắt lân to vui nhộn
                [-11, 11].forEach((ex) => {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.ellipse(ex, -4, 6.5, 5.5, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#0F172A';
                    ctx.beginPath();
                    ctx.arc(ex, -4, 3, 0, Math.PI * 2);
                    ctx.fill();
                });
                // Mũi vàng & râu trắng
                ctx.fillStyle = '#FACC15';
                ctx.beginPath();
                ctx.ellipse(0, 5, 7, 5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.ellipse(0, 16, 17, 7, 0, 0, Math.PI);
                ctx.fill();
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            },

            drawTetBanhChungGiay(ctx, cx, cy, scale = 1) {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(scale, scale);
                // Đĩa đỏ viền vàng
                ctx.fillStyle = '#B91C1C';
                ctx.beginPath();
                ctx.ellipse(0, 18, 42, 11, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 2.2;
                ctx.stroke();
                // Bánh chưng vuông xanh lá dong
                ctx.save();
                ctx.translate(-12, 0);
                ctx.fillStyle = '#15803D';
                ctx.strokeStyle = '#14532D';
                ctx.lineWidth = 2;
                this.drawRoundedRectPath(ctx, -20, -18, 40, 34, 5);
                ctx.fill();
                ctx.stroke();
                // Lạt buộc vàng chữ thập
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(-20, -1); ctx.lineTo(20, -1);
                ctx.moveTo(0, -18); ctx.lineTo(0, 16);
                ctx.stroke();
                ctx.restore();
                // Bánh giày tròn trắng
                ctx.fillStyle = '#FFFDF7';
                ctx.strokeStyle = '#E2E8F0';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.ellipse(19, 8, 16, 11, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#DC2626';
                ctx.beginPath();
                ctx.arc(19, 6, 3.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            },

            drawGoldenCrownIcon(ctx, cx, cy, scale = 1) {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(scale, scale);
                ctx.shadowColor = 'rgba(250, 204, 21, 0.45)';
                ctx.shadowBlur = 10;
                const grad = ctx.createLinearGradient(-34, -22, 34, 22);
                grad.addColorStop(0, '#FEF08A');
                grad.addColorStop(0.5, '#FACC15');
                grad.addColorStop(1, '#D97706');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(-34, 16);
                ctx.lineTo(-40, -14);
                ctx.lineTo(-16, 2);
                ctx.lineTo(0, -24);
                ctx.lineTo(16, 2);
                ctx.lineTo(40, -14);
                ctx.lineTo(34, 16);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = '#E11D48';
                [[-40, -14], [0, -24], [40, -14]].forEach(([jx, jy]) => {
                    ctx.beginPath();
                    ctx.arc(jx, jy, 4, 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.restore();
            },

            drawTetRedEnvelope(ctx, cx, cy, scale = 1, angle = 0) {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(angle);
                ctx.scale(scale, scale);
                ctx.shadowColor = 'rgba(69, 10, 10, 0.35)';
                ctx.shadowBlur = 8;
                ctx.shadowOffsetY = 3;
                ctx.fillStyle = '#DC2626';
                this.drawRoundedRectPath(ctx, -16, -24, 32, 48, 5);
                ctx.fill();
                ctx.shadowColor = 'transparent';
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 2;
                ctx.stroke();
                // Nắp bao lì xì
                ctx.fillStyle = '#B91C1C';
                ctx.beginPath();
                ctx.moveTo(-16, -22);
                ctx.lineTo(0, -6);
                ctx.lineTo(16, -22);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 1.6;
                ctx.stroke();
                // Hình thoi vàng chữ Phúc
                ctx.fillStyle = '#FACC15';
                ctx.beginPath();
                ctx.moveTo(0, -4);
                ctx.lineTo(8, 5);
                ctx.lineTo(0, 14);
                ctx.lineTo(-8, 5);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            },

            drawTetFireworks(ctx, cx, cy, r = 36, color = '#FEF08A') {
                ctx.save();
                ctx.translate(cx, cy);
                const rays = 12;
                for (let i = 0; i < rays; i++) {
                    const a = (i * Math.PI * 2) / rays;
                    const len = (i % 2 === 0) ? r : r * 0.68;
                    ctx.strokeStyle = color;
                    ctx.lineWidth = (i % 2 === 0) ? 2.4 : 1.6;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(a) * (r * 0.22), Math.sin(a) * (r * 0.22));
                    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
                    ctx.stroke();
                    ctx.fillStyle = (i % 2 === 0) ? '#FDE047' : '#FCA5A5';
                    ctx.beginPath();
                    ctx.arc(Math.cos(a) * (len + 3), Math.sin(a) * (len + 3), 2.5, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            },

            drawTetDrum(ctx, cx, cy, scale = 1) {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(scale, scale);
                // Thân trống đỏ
                ctx.fillStyle = '#B91C1C';
                ctx.beginPath();
                ctx.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FACC15';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                // Mặt trống kem vàng
                ctx.fillStyle = '#FEF3C7';
                ctx.beginPath();
                ctx.ellipse(0, -2, 15, 11, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#D97706';
                ctx.lineWidth = 1.6;
                ctx.stroke();
                // Đinh vàng quanh tang trống
                ctx.fillStyle = '#FDE047';
                [-14, -7, 0, 7, 14].forEach((dx) => {
                    ctx.beginPath();
                    ctx.arc(dx, 10, 1.8, 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.restore();
            },

            drawTetPageBackdropDecor(ctx, W, H, hdrY, HEADER_H, footerY) {
                // Họa tiết sắc xuân dọc 2 mép lề ngoài & góc tờ rơi (không che nội dung sản phẩm)
                ctx.save();
                // Khung viền vàng Tết kép bao quanh toàn bộ tờ rơi
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
                ctx.lineWidth = 4;
                this.drawRoundedRectPath(ctx, 10, 10, W - 20, H - 20, 28);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
                ctx.lineWidth = 1.5;
                this.drawRoundedRectPath(ctx, 18, 18, W - 36, H - 36, 22);
                ctx.stroke();

                // Hoa Mai Vàng & Đào Hồng + Pháo hoa dọc 2 biên trái/phải
                const startY = hdrY + HEADER_H + 60;
                const endY = footerY - 30;
                const step = Math.max(180, Math.floor((endY - startY) / 5));
                for (let y = startY, idx = 0; y < endY; y += step, idx++) {
                    const isPeach = idx % 2 === 1;
                    this.drawTetBlossom(ctx, 20, y, 10, isPeach);
                    this.drawTetBlossom(ctx, W - 20, y + 36, 10, !isPeach);
                    this.drawSparkleStarIcon(ctx, 22, y + 66, 7, '#FDE047');
                    this.drawSparkleStarIcon(ctx, W - 22, y - 24, 7, '#FEF08A');
                }

                // Pháo hoa vàng ở 2 góc trên & 2 góc dưới ngoài lề
                this.drawTetFireworks(ctx, 34, 34, 24, 'rgba(254, 240, 138, 0.85)');
                this.drawTetFireworks(ctx, W - 34, 34, 24, 'rgba(254, 240, 138, 0.85)');
                this.drawTetFireworks(ctx, 34, H - 34, 22, 'rgba(254, 240, 138, 0.80)');
                this.drawTetFireworks(ctx, W - 34, H - 34, 22, 'rgba(254, 240, 138, 0.80)');
                ctx.restore();
            },

            drawSparkleStarIcon(ctx, cx, cy, size = 14, color = '#FEF08A') {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.moveTo(0, -size);
                ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
                ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
                ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
                ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            },

            async renderCategoryDealPageCanvas(pageObj, safeImagesOverride = null) {
                if (!pageObj || !pageObj.items || pageObj.items.length === 0) {
                    throw new Error('Trang không có sản phẩm để vẽ ảnh');
                }

                const FONT_FAMILY = '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif';
                // Tải song song ảnh sản phẩm + Logo Super Voi AVAKids an toàn CORS
                const [imgObjs, logoImg] = await Promise.all([
                    safeImagesOverride
                        ? Promise.resolve(safeImagesOverride)
                        : Promise.all(pageObj.items.map((it) => this.loadCorsImageSafe(it.image_url).catch(() => null))),
                    this.getAvakidsElephantLogoSafe().catch(() => null)
                ]);

                // Bố cục tờ rơi AVAKids: 4 cột x 3 hàng cho tối đa 12 sản phẩm
                const cols = 4;
                const OUTER_PAD = 36;
                const W = 1680;
                const INNER_W = W - OUTER_PAD * 2; // 1608px
                const CELL_W = Math.floor(INNER_W / cols); // 402px
                const CELL_H = 524;
                const HEADER_H = 348;
                const FOOTER_H = 136;
                const SEC_GAP = 18;

                const n = pageObj.items.length;
                const rowsCount = Math.ceil(n / cols); // 1, 2 hoặc 3 hàng
                const GRID_H = rowsCount * CELL_H;
                const H = OUTER_PAD + HEADER_H + SEC_GAP + GRID_H + SEC_GAP + FOOTER_H + OUTER_PAD;

                const canvas = document.createElement('canvas');
                canvas.width = W;
                canvas.height = H;
                const ctx = canvas.getContext('2d');

                const isYesterday = pageObj.variant === 'yesterday';
                const isFlash = pageObj.variant === 'flash';
                const theme = pageObj.theme || null;
                const headerStyle = FlyerThemeUtils.normalizeHeaderStyle(pageObj.headerStyle);
                const hdrX = OUTER_PAD;
                const hdrY = OUTER_PAD;
                const hdrStops = (theme && Array.isArray(theme.headerStops) && theme.headerStops.length === 3)
                    ? theme.headerStops
                    : ['#F02E82', '#DC1467', '#BE0E58'];

                // Vị trí chuẩn cho LOGO Super Voi AVAKids lớn rõ góc trái & vùng nội dung bên phải (không bao giờ đè nhau)
                const logoSize = 266;
                const logoX = hdrX + 10;
                const logoY = hdrY + 34;
                const textZoneX = hdrX + 294;
                const textZoneW = INNER_W - 294 - 16;
                const textCx = textZoneX + textZoneW / 2;

                // Tính mức giảm cao nhất trong tối đa 12 deal trên trang -> "GIẢM ĐẾN [X]%"
                let maxDiscPct = 0;
                for (const it of pageObj.items) {
                    const curP = Number(it.current_price || 0);
                    const origP = Number(it.original_price || 0);
                    let pct = (origP > curP && curP > 0)
                        ? Math.round(((origP - curP) / origP) * 100)
                        : Math.max(0, Math.round(Number(it.discount_pct || 0)));
                    if (pct === 0 && isYesterday) {
                        const dropPct = Math.min(Number(it.pct_vs_prev || 0), Number(it.pct_vs_avg7d || 0));
                        if (dropPct < 0) pct = Math.abs(Math.round(dropPct));
                    }
                    if (pct > maxDiscPct) maxDiscPct = pct;
                }

                // Nội dung chữ Header dùng chung cho cả 6 mẫu template
                const hasCustomCatPill = Object.prototype.hasOwnProperty.call(pageObj, 'customCategoryPill');
                const catTxt = hasCustomCatPill
                    ? String(pageObj.customCategoryPill || '').trim()
                    : String(pageObj.categoryName || '').toUpperCase();
                const todayStr = new Date().toLocaleDateString('vi-VN');
                const rawCustomApplyTime = String(pageObj.customApplyTime || '').trim();
                const dateTxt = rawCustomApplyTime ? rawCustomApplyTime : `Áp dụng: ${todayStr}`;
                const customMainTitle = String(pageObj.customTitle || '').trim();
                const mainHeadline = customMainTitle
                    ? customMainTitle
                    : (isFlash ? 'FLASH SALES HÔM NAY' : (isYesterday ? 'TOP SẢN PHẨM RẺ HƠN HÔM QUA & TỐT NHẤT 7 NGÀY' : 'DEAL HOT HÔM NAY'));
                const customSub = String(pageObj.customSubTitle || '').trim();
                const subHeadline = customSub
                    ? customSub
                    : (maxDiscPct > 0 ? `GIẢM ĐẾN ${maxDiscPct}%` : 'ƯU ĐÃI QUÀ TẶNG HẤP DẪN');

                const drawApplyDatePillTopRight = (yOffset = 4) => {
                    if (!dateTxt) return;
                    ctx.save();
                    ctx.font = `800 19px ${FONT_FAMILY}`;
                    const datePillW = Math.min(340, Math.ceil(ctx.measureText(dateTxt).width) + 38);
                    const datePillX = hdrX + INNER_W - 12 - datePillW;
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
                    this.drawRoundedRectPath(ctx, datePillX, hdrY + yOffset, datePillW, 38, 19);
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#FFFFFF';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(dateTxt, datePillX + datePillW / 2, hdrY + yOffset + 20, datePillW - 18);
                    ctx.restore();
                };

                const fillVibrantBackdrop = (topC, midC, botC) => {
                    const fullBgGrad = ctx.createLinearGradient(0, 0, 0, H);
                    fullBgGrad.addColorStop(0, topC);
                    fullBgGrad.addColorStop(0.26, midC);
                    fullBgGrad.addColorStop(1, botC);
                    ctx.fillStyle = fullBgGrad;
                    ctx.fillRect(0, 0, W, H);
                };

                if (headerStyle === 'shock2026') {
                    // === MẪU 1: GIÁ SỐC 2026 (NỀN RỰC + TIA SÁNG + STICKER % + RUY-BĂNG VÀNG GẬP MÉP) ===
                    fillVibrantBackdrop(hdrStops[0], hdrStops[1], hdrStops[2]);

                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, 0, W, hdrY + HEADER_H + SEC_GAP + 40);
                    ctx.clip();
                    const rayCx = textCx;
                    const rayCy = hdrY + 138;
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
                    for (let i = 0; i < 16; i++) {
                        const a1 = (i * Math.PI * 2) / 16;
                        const a2 = a1 + Math.PI / 22;
                        ctx.beginPath();
                        ctx.moveTo(rayCx, rayCy);
                        ctx.arc(rayCx, rayCy, 1100, a1, a2);
                        ctx.closePath();
                        ctx.fill();
                    }
                    ctx.restore();

                    this.drawPercentCouponSticker(ctx, textZoneX + 48, hdrY + 84, -15, 0.96, FONT_FAMILY);
                    this.drawPercentCouponSticker(ctx, hdrX + INNER_W - 64, hdrY + 96, 15, 1.0, FONT_FAMILY);
                    this.drawPercentCouponSticker(ctx, hdrX + INNER_W - 148, hdrY + 150, -13, 0.72, FONT_FAMILY);
                    this.drawSparkleStarIcon(ctx, textZoneX + 126, hdrY + 42, 12, '#FEF08A');
                    this.drawSparkleStarIcon(ctx, hdrX + INNER_W - 160, hdrY + 52, 11, '#FFFFFF');

                    drawApplyDatePillTopRight(4);
                    this.drawGoldFoldedRibbon(ctx, textCx, hdrY + 52, catTxt || 'ƯU ĐÃI ĐẶC BIỆT', FONT_FAMILY);
                    this.drawHeaderCenteredTypography(ctx, textCx, textZoneW - 44, hdrY + 104, hdrY + 196, mainHeadline, subHeadline, {
                        mainShadow: (theme && theme.textShadow) ? theme.textShadow : 'rgba(131, 24, 67, 0.45)',
                        subColor: (theme && theme.subTitleColor) ? theme.subTitleColor : '#FDE047',
                        subShadow: (theme && theme.textShadowStrong) ? theme.textShadowStrong : 'rgba(131, 24, 67, 0.58)',
                        subStroke: (theme && theme.textStroke) ? theme.textStroke : 'rgba(131, 24, 67, 0.50)',
                        isYesterday,
                        hasCustomSub: Boolean(customSub),
                        maxDiscPct
                    }, FONT_FAMILY);

                } else if (headerStyle === 'flash_lightning') {
                    // === MẪU 2: FLASH SALE TIA SÉT (NỀN TỐI TƯƠNG PHẢN + SỌC TỐC ĐỘ + TIA SÉT + BANNER XIÊN) ===
                    const deepTop = FlyerThemeUtils.adjustHexColor(hdrStops[2], -55);
                    fillVibrantBackdrop(deepTop, hdrStops[1], hdrStops[2]);

                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, 0, W, hdrY + HEADER_H + SEC_GAP + 30);
                    ctx.clip();
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
                    for (let sx = -200; sx < W + 200; sx += 96) {
                        ctx.beginPath();
                        ctx.moveTo(sx, 0);
                        ctx.lineTo(sx + 42, 0);
                        ctx.lineTo(sx - 80, hdrY + HEADER_H + 40);
                        ctx.lineTo(sx - 122, hdrY + HEADER_H + 40);
                        ctx.closePath();
                        ctx.fill();
                    }
                    ctx.restore();

                    this.drawLightningBoltIcon(ctx, textZoneX + 46, hdrY + 104, 1.15, -12, '#FACC15');
                    this.drawLightningBoltIcon(ctx, hdrX + INNER_W - 62, hdrY + 122, 1.25, 14, '#FDE047');
                    this.drawLightningBoltIcon(ctx, hdrX + INNER_W - 140, hdrY + 182, 0.8, -8, '#38BDF8');

                    // Banner hình bình hành nghiêng nổi bật nhãn ngành / Flash Sale
                    const skewLabel = (catTxt || 'FLASH SALE SỐC').toUpperCase();
                    ctx.save();
                    ctx.font = `900 26px ${FONT_FAMILY}`;
                    const skewW = Math.min(640, Math.max(340, Math.ceil(ctx.measureText(skewLabel).width) + 92));
                    const skX = textCx - skewW / 2;
                    const skY = hdrY + 46;
                    const skH = 52;
                    ctx.shadowColor = 'rgba(250, 204, 21, 0.45)';
                    ctx.shadowBlur = 14;
                    ctx.fillStyle = '#FACC15';
                    ctx.beginPath();
                    ctx.moveTo(skX + 20, skY);
                    ctx.lineTo(skX + skewW + 20, skY);
                    ctx.lineTo(skX + skewW - 20, skY + skH);
                    ctx.lineTo(skX - 20, skY + skH);
                    ctx.closePath();
                    ctx.fill();
                    ctx.strokeStyle = '#FFFFFF';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                    ctx.shadowColor = 'transparent';
                    ctx.fillStyle = '#0F172A';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(`⚡ ${skewLabel} ⚡`, textCx, skY + skH / 2 + 1, skewW - 40);
                    ctx.restore();

                    drawApplyDatePillTopRight(6);

                    this.drawHeaderCenteredTypography(ctx, textCx, textZoneW - 64, hdrY + 116, hdrY + 206, mainHeadline, subHeadline, {
                        mainColor: '#FFFFFF',
                        mainShadow: 'rgba(15, 23, 42, 0.72)',
                        subColor: '#FDE047',
                        subShadow: 'rgba(15, 23, 42, 0.85)',
                        subStroke: '#0F172A',
                        isYesterday,
                        hasCustomSub: Boolean(customSub),
                        maxDiscPct
                    }, FONT_FAMILY);

                } else if (headerStyle === 'festival_bunting') {
                    // === MẪU 3: LỄ HỘI CỜ ĐUÔI NHEO (DÂY CỜ TAM GIÁC + KHUNG BO TRÒN TƯƠI SÁNG) ===
                    fillVibrantBackdrop(hdrStops[0], hdrStops[1], hdrStops[2]);
                    this.drawBuntingFlagsRow(ctx, textZoneX + 10, hdrX + INNER_W - 14, hdrY + 4);

                    // Thẻ bảng chữ nền kem trắng bo tròn viền nét đứt vàng cực vui mắt
                    const cardX = textZoneX + 22;
                    const cardY = hdrY + 52;
                    const cardW = textZoneW - 44;
                    const cardH = HEADER_H - 64;
                    ctx.save();
                    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
                    ctx.shadowBlur = 16;
                    ctx.shadowOffsetY = 6;
                    ctx.fillStyle = '#FFFDF7';
                    this.drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 32);
                    ctx.fill();
                    ctx.restore();

                    ctx.save();
                    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([10, 7]);
                    ctx.strokeStyle = '#F59E0B';
                    ctx.lineWidth = 3;
                    this.drawRoundedRectPath(ctx, cardX + 9, cardY + 9, cardW - 18, cardH - 18, 25);
                    ctx.stroke();
                    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
                    ctx.restore();

                    // Pill nhãn ngành gài lên cạnh trên bảng trắng
                    const festLabel = catTxt || 'NGÀY HỘI MẸ & BÉ';
                    ctx.save();
                    ctx.font = `900 23px ${FONT_FAMILY}`;
                    const pillW = Math.min(620, Math.max(300, Math.ceil(ctx.measureText(festLabel).width) + 60));
                    ctx.fillStyle = (theme && theme.accentDark) ? theme.accentDark : '#DB1467';
                    this.drawRoundedRectPath(ctx, textCx - pillW / 2, cardY - 18, pillW, 40, 20);
                    ctx.fill();
                    ctx.strokeStyle = '#FFFFFF';
                    ctx.lineWidth = 2.5;
                    ctx.stroke();
                    ctx.fillStyle = '#FFFFFF';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(festLabel, textCx, cardY + 3, pillW - 24);
                    ctx.restore();

                    drawApplyDatePillTopRight(44);
                    this.drawSparkleStarIcon(ctx, cardX + 46, cardY + 60, 14, '#F59E0B');
                    this.drawSparkleStarIcon(ctx, cardX + cardW - 46, cardY + 60, 14, '#F59E0B');

                    this.drawHeaderCenteredTypography(ctx, textCx, cardW - 96, cardY + 42, cardY + 132, mainHeadline, subHeadline, {
                        mainColor: '#0F2942',
                        mainShadow: 'rgba(15, 23, 42, 0.10)',
                        subColor: (theme && theme.priceColor) ? theme.priceColor : '#E11D48',
                        subShadow: 'rgba(225, 29, 72, 0.22)',
                        subStroke: '#FEF08A',
                        isYesterday,
                        hasCustomSub: Boolean(customSub),
                        maxDiscPct
                    }, FONT_FAMILY);

                } else if (headerStyle === 'supermarket_ticket') {
                    // === MẪU 4: VÉ COUPON SIÊU THỊ (KHUNG VÉ RĂNG CƯA NÉT ĐỨT + TEM TRÒN CẮT VÉ) ===
                    fillVibrantBackdrop(hdrStops[0], hdrStops[1], hdrStops[2]);

                    const tkX = textZoneX + 18;
                    const tkY = hdrY + 26;
                    const tkW = textZoneW - 32;
                    const tkH = HEADER_H - 38;
                    ctx.save();
                    ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
                    ctx.shadowBlur = 16;
                    ctx.shadowOffsetY = 6;
                    ctx.fillStyle = '#FFFFFF';
                    this.drawRoundedRectPath(ctx, tkX, tkY, tkW, tkH, 20);
                    ctx.fill();
                    ctx.restore();

                    // Răng cưa khoét bán nguyệt ở 2 cạnh trái/phải cuống vé
                    ctx.save();
                    ctx.fillStyle = hdrStops[1];
                    for (let ny = tkY + 34; ny <= tkY + tkH - 34; ny += 34) {
                        ctx.beginPath();
                        ctx.arc(tkX, ny, 9, 0, Math.PI * 2);
                        ctx.arc(tkX + tkW, ny, 9, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    // Viền đứt coupon bên trong
                    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([8, 6]);
                    ctx.strokeStyle = (theme && theme.accentDark) ? theme.accentDark : '#DB1467';
                    ctx.lineWidth = 3;
                    this.drawRoundedRectPath(ctx, tkX + 18, tkY + 14, tkW - 36, tkH - 28, 14);
                    ctx.stroke();
                    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
                    ctx.restore();

                    // Dải tab đỏ/vàng nổi bật nhãn trên đỉnh vé
                    const tkLabel = catTxt || 'COUPON SIÊU HỜI';
                    ctx.save();
                    ctx.font = `900 24px ${FONT_FAMILY}`;
                    const tPillW = Math.min(660, Math.max(320, Math.ceil(ctx.measureText(tkLabel).width) + 66));
                    ctx.fillStyle = '#FACC15';
                    this.drawRoundedRectPath(ctx, textCx - tPillW / 2, tkY - 12, tPillW, 44, 12);
                    ctx.fill();
                    ctx.strokeStyle = (theme && theme.accentDark) ? theme.accentDark : '#DB1467';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                    ctx.fillStyle = '#991B1B';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(tkLabel, textCx, tkY + 11, tPillW - 24);
                    ctx.restore();

                    if (dateTxt) {
                        ctx.save();
                        ctx.font = `700 17px ${FONT_FAMILY}`;
                        const dpW = Math.min(280, Math.ceil(ctx.measureText(dateTxt).width) + 26);
                        const dpX = tkX + tkW - 28 - dpW;
                        ctx.fillStyle = '#FEF2F2';
                        this.drawRoundedRectPath(ctx, dpX, tkY + 24, dpW, 30, 15);
                        ctx.fill();
                        ctx.fillStyle = '#BE123C';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(dateTxt, dpX + dpW / 2, tkY + 40, dpW - 14);
                        ctx.restore();
                    }

                    this.drawHeaderCenteredTypography(ctx, textCx, tkW - 108, tkY + 58, tkY + 148, mainHeadline, subHeadline, {
                        mainColor: '#0F2942',
                        mainShadow: 'rgba(15, 23, 42, 0.08)',
                        subColor: (theme && theme.priceColor) ? theme.priceColor : '#D90429',
                        subShadow: 'rgba(217, 4, 41, 0.22)',
                        subStroke: '#FFFFFF',
                        isYesterday,
                        hasCustomSub: Boolean(customSub),
                        maxDiscPct
                    }, FONT_FAMILY);

                } else if (headerStyle === 'vip_gold') {
                    // === MẪU 5: VIP HOÀNG GIA ÁNH KIM (NỀN SÂU SANG TRỌNG + VIỀN VÀNG KIM + VƯƠNG MIỆN) ===
                    const royalTop = FlyerThemeUtils.adjustHexColor(hdrStops[2], -36);
                    fillVibrantBackdrop(royalTop, hdrStops[1], hdrStops[2]);

                    // Khung đôi ánh kim loại vàng bao quanh vùng nội dung bên phải logo
                    const vpX = textZoneX + 10;
                    const vpY = hdrY + 16;
                    const vpW = textZoneW - 16;
                    const vpH = HEADER_H - 22;
                    ctx.save();
                    const goldGrad = ctx.createLinearGradient(vpX, vpY, vpX + vpW, vpY + vpH);
                    goldGrad.addColorStop(0, '#FEF08A');
                    goldGrad.addColorStop(0.45, '#D97706');
                    goldGrad.addColorStop(0.75, '#FACC15');
                    goldGrad.addColorStop(1, '#FEF08A');
                    ctx.strokeStyle = goldGrad;
                    ctx.lineWidth = 4.5;
                    this.drawRoundedRectPath(ctx, vpX, vpY, vpW, vpH, 24);
                    ctx.stroke();

                    ctx.strokeStyle = 'rgba(254, 240, 138, 0.48)';
                    ctx.lineWidth = 1.5;
                    this.drawRoundedRectPath(ctx, vpX + 10, vpY + 10, vpW - 20, vpH - 20, 18);
                    ctx.stroke();
                    ctx.restore();

                    this.drawGoldenCrownIcon(ctx, textCx, vpY + 28, 0.92);
                    this.drawSparkleStarIcon(ctx, vpX + 42, vpY + 42, 14, '#FEF08A');
                    this.drawSparkleStarIcon(ctx, vpX + vpW - 42, vpY + vpH - 38, 14, '#FEF08A');
                    drawApplyDatePillTopRight(24);

                    // Nhãn VIP gold dưới vương miện
                    const vipLabel = catTxt || 'ĐẶC QUYỀN KHÁCH HÀNG VIP';
                    ctx.save();
                    ctx.font = `900 22px ${FONT_FAMILY}`;
                    const vPillW = Math.min(640, Math.max(300, Math.ceil(ctx.measureText(vipLabel).width) + 56));
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
                    this.drawRoundedRectPath(ctx, textCx - vPillW / 2, vpY + 52, vPillW, 38, 19);
                    ctx.fill();
                    ctx.strokeStyle = '#FACC15';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#FEF08A';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(vipLabel, textCx, vpY + 72, vPillW - 24);
                    ctx.restore();

                    this.drawHeaderCenteredTypography(ctx, textCx, vpW - 88, vpY + 104, vpY + 192, mainHeadline, subHeadline, {
                        mainColor: '#FFFFFF',
                        mainShadow: 'rgba(15, 23, 42, 0.65)',
                        subColor: '#FEF08A',
                        subShadow: 'rgba(120, 53, 15, 0.80)',
                        subStroke: '#92400E',
                        isYesterday,
                        hasCustomSub: Boolean(customSub),
                        maxDiscPct
                    }, FONT_FAMILY);

                } else if (headerStyle === 'tet_xuan') {
                    // === MẪU 7: XUÂN TẾT SUM VẦY (ĐỎ SON + MAI VÀNG ĐÀO HỒNG + LÂN TRỐNG + LÌ XÌ + PHÁO HOA + BÁNH CHƯNG BÁNH GIÀY) ===
                    const tetTop = '#7F1D1D';
                    const tetMid = '#DC2626';
                    const tetBot = '#991B1B';
                    fillVibrantBackdrop(tetTop, tetMid, tetBot);

                    // Vầng sáng vàng ấm & tia sáng lễ hội tỏa ra từ giữa Header
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, 0, W, hdrY + HEADER_H + SEC_GAP + 40);
                    ctx.clip();
                    const glowGrad = ctx.createRadialGradient(textCx, hdrY + 140, 20, textCx, hdrY + 140, 640);
                    glowGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
                    glowGrad.addColorStop(0.55, 'rgba(245, 158, 11, 0.12)');
                    glowGrad.addColorStop(1, 'rgba(127, 29, 29, 0)');
                    ctx.fillStyle = glowGrad;
                    ctx.fillRect(0, 0, W, hdrY + HEADER_H + SEC_GAP + 40);

                    ctx.fillStyle = 'rgba(254, 240, 138, 0.10)';
                    for (let i = 0; i < 20; i++) {
                        const a1 = (i * Math.PI * 2) / 20;
                        const a2 = a1 + Math.PI / 28;
                        ctx.beginPath();
                        ctx.moveTo(textCx, hdrY + 135);
                        ctx.arc(textCx, hdrY + 135, 1150, a1, a2);
                        ctx.closePath();
                        ctx.fill();
                    }
                    ctx.restore();

                    // Khung viền vàng Tết kép bo tròn nổi bật bên phải logo
                    ctx.save();
                    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
                    ctx.lineWidth = 3.5;
                    this.drawRoundedRectPath(ctx, textZoneX + 4, hdrY + 10, textZoneW - 10, HEADER_H - 12, 24);
                    ctx.stroke();
                    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
                    ctx.lineWidth = 1.5;
                    this.drawRoundedRectPath(ctx, textZoneX + 12, hdrY + 18, textZoneW - 26, HEADER_H - 28, 18);
                    ctx.stroke();
                    ctx.restore();

                    // Pháo hoa vàng nở rộ ở 2 góc trên Header
                    this.drawTetFireworks(ctx, textZoneX + 148, hdrY + 52, 34, '#FEF08A');
                    this.drawTetFireworks(ctx, hdrX + INNER_W - 156, hdrY + 52, 34, '#FEF08A');

                    // Cành Mai Vàng (trái) & Cành Đào Hồng (phải) lớn hơn + 4 Đèn lồng đỏ treo so le
                    ctx.save();
                    ctx.translate(textZoneX + 6, hdrY + 16);
                    ctx.scale(1.24, 1.24);
                    this.drawTetBranch(ctx, 0, 0, false, false);
                    ctx.restore();

                    ctx.save();
                    ctx.translate(hdrX + INNER_W - 8, hdrY + 16);
                    ctx.scale(1.24, 1.24);
                    this.drawTetBranch(ctx, 0, 0, true, true);
                    ctx.restore();

                    this.drawTetLantern(ctx, textZoneX + 30, hdrY + 66, 0.96);
                    this.drawTetLantern(ctx, textZoneX + 78, hdrY + 86, 0.72);
                    this.drawTetLantern(ctx, hdrX + INNER_W - 30, hdrY + 66, 0.96);
                    this.drawTetLantern(ctx, hdrX + INNER_W - 78, hdrY + 86, 0.72);

                    // Đầu Lân Sư Rồng + Trống Lân (góc trái) & Bánh Chưng Bánh Giày + Bao Lì Xì Đỏ (góc phải)
                    this.drawTetDrum(ctx, textZoneX + 34, hdrY + 286, 0.92);
                    this.drawTetLionHead(ctx, textZoneX + 88, hdrY + 266, 1.16);

                    this.drawTetRedEnvelope(ctx, hdrX + INNER_W - 36, hdrY + 276, 0.92, 0.16);
                    this.drawTetRedEnvelope(ctx, hdrX + INNER_W - 140, hdrY + 292, 0.80, -0.18);
                    this.drawTetBanhChungGiay(ctx, hdrX + INNER_W - 88, hdrY + 272, 1.14);

                    // Hoa mai/đào rơi & sao lấp lánh quanh tiêu đề
                    this.drawTetBlossom(ctx, textZoneX + 162, hdrY + 114, 10, false);
                    this.drawTetBlossom(ctx, textZoneX + 132, hdrY + 178, 8, true);
                    this.drawTetBlossom(ctx, hdrX + INNER_W - 166, hdrY + 114, 10, true);
                    this.drawTetBlossom(ctx, hdrX + INNER_W - 134, hdrY + 178, 8, false);
                    this.drawSparkleStarIcon(ctx, textZoneX + 206, hdrY + 46, 12, '#FEF08A');
                    this.drawSparkleStarIcon(ctx, hdrX + INNER_W - 210, hdrY + 46, 12, '#FEF08A');

                    drawApplyDatePillTopRight(6);
                    this.drawGoldFoldedRibbon(ctx, textCx, hdrY + 52, catTxt || 'CHÚC MỪNG NĂM MỚI', FONT_FAMILY);

                    this.drawHeaderCenteredTypography(ctx, textCx, textZoneW - 220, hdrY + 104, hdrY + 196, mainHeadline, subHeadline, {
                        mainColor: '#FFFFFF',
                        mainShadow: 'rgba(127, 29, 29, 0.78)',
                        subColor: '#FEF08A',
                        subShadow: 'rgba(69, 10, 10, 0.90)',
                        subStroke: '#7F1D1D',
                        isYesterday,
                        hasCustomSub: Boolean(customSub),
                        maxDiscPct
                    }, FONT_FAMILY);

                } else {
                    // === MẪU 6: CHUẨN AVAKIDS TRUYỀN THỐNG (NỀN SÁNG THANH LỊCH + HEADER BO GÓC) ===
                    ctx.fillStyle = (theme && theme.pageBg) ? theme.pageBg : (isYesterday ? '#FFF0F6' : '#FFF5F8');
                    ctx.fillRect(0, 0, W, H);

                    const hdrGrad = ctx.createLinearGradient(hdrX, hdrY, hdrX + INNER_W, hdrY + HEADER_H);
                    hdrGrad.addColorStop(0, hdrStops[0]);
                    hdrGrad.addColorStop(0.55, hdrStops[1]);
                    hdrGrad.addColorStop(1, hdrStops[2]);

                    ctx.save();
                    ctx.shadowColor = (theme && theme.headerShadow) ? theme.headerShadow : 'rgba(219, 20, 103, 0.24)';
                    ctx.shadowBlur = 24;
                    ctx.shadowOffsetY = 8;
                    ctx.fillStyle = hdrGrad;
                    this.drawRoundedRectPath(ctx, hdrX, hdrY, INNER_W, HEADER_H, 28);
                    ctx.fill();
                    ctx.restore();

                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
                    ctx.lineWidth = 2;
                    this.drawRoundedRectPath(ctx, hdrX + 6, hdrY + 6, INNER_W - 12, HEADER_H - 12, 24);
                    ctx.stroke();

                    ctx.fillStyle = 'rgba(253, 224, 71, 0.36)';
                    [[hdrX + INNER_W - 60, hdrY + 48, 9], [hdrX + INNER_W - 104, hdrY + 74, 6]].forEach(([sx, sy, sr]) => {
                        ctx.beginPath();
                        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
                        ctx.fill();
                    });

                    const hTextX = textZoneX + 12;
                    const hAvailW = textZoneW - 28;
                    ctx.font = `700 20px ${FONT_FAMILY}`;
                    const datePillW = dateTxt ? (Math.ceil(ctx.measureText(dateTxt).width) + 34) : 0;

                    if (catTxt) {
                        let catFont = 22;
                        ctx.font = `800 ${catFont}px ${FONT_FAMILY}`;
                        const maxCatW = datePillW > 0 ? Math.max(260, hAvailW - datePillW - 14) : hAvailW;
                        let catPillW = Math.ceil(ctx.measureText(catTxt).width) + 36;
                        while (catPillW > maxCatW && catFont > 15) {
                            catFont -= 2;
                            ctx.font = `800 ${catFont}px ${FONT_FAMILY}`;
                            catPillW = Math.ceil(ctx.measureText(catTxt).width) + 28;
                        }
                        catPillW = Math.min(maxCatW, catPillW);

                        ctx.fillStyle = '#FFFFFF';
                        this.drawRoundedRectPath(ctx, hTextX, hdrY + 24, catPillW, 42, 21);
                        ctx.fill();
                        ctx.fillStyle = (theme && theme.accentText) ? theme.accentText : '#BE185D';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(catTxt, hTextX + catPillW / 2, hdrY + 46, catPillW - 20);
                    }

                    if (dateTxt) {
                        const datePillX = hdrX + INNER_W - 36 - datePillW;
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
                        this.drawRoundedRectPath(ctx, datePillX, hdrY + 24, datePillW, 42, 21);
                        ctx.fill();
                        ctx.fillStyle = '#FFFFFF';
                        ctx.font = `700 20px ${FONT_FAMILY}`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(dateTxt, datePillX + datePillW / 2, hdrY + 46);
                    }
                    ctx.textAlign = 'left';

                    let mainHeadlineSize = (isYesterday || mainHeadline.length > 24) ? 42 : 50;
                    ctx.font = `900 ${mainHeadlineSize}px ${FONT_FAMILY}`;
                    while (ctx.measureText(mainHeadline).width > hAvailW && mainHeadlineSize > 24) {
                        mainHeadlineSize -= 2;
                        ctx.font = `900 ${mainHeadlineSize}px ${FONT_FAMILY}`;
                    }
                    const mainHeadlineY = (isYesterday || mainHeadline.length > 24) ? (hdrY + 96) : (hdrY + 92);

                    ctx.save();
                    ctx.shadowColor = (theme && theme.textShadow) ? theme.textShadow : 'rgba(131, 24, 67, 0.42)';
                    ctx.shadowBlur = 10;
                    ctx.shadowOffsetY = 4;
                    ctx.fillStyle = '#FFFFFF';
                    ctx.font = `900 ${mainHeadlineSize}px ${FONT_FAMILY}`;
                    ctx.textBaseline = 'top';
                    ctx.fillText(mainHeadline, hTextX, mainHeadlineY, hAvailW);
                    ctx.restore();

                    const classicSubY = Math.max(hdrY + 186, mainHeadlineY + Math.round(mainHeadlineSize * 1.18) + 34);
                    let subFontSize = customSub ? 78 : (maxDiscPct > 0 ? 96 : 60);
                    ctx.font = `900 ${subFontSize}px ${FONT_FAMILY}`;
                    while (ctx.measureText(subHeadline).width > hAvailW && subFontSize > 34) {
                        subFontSize -= 2;
                        ctx.font = `900 ${subFontSize}px ${FONT_FAMILY}`;
                    }
                    ctx.save();
                    ctx.shadowColor = (theme && theme.textShadowStrong) ? theme.textShadowStrong : 'rgba(131, 24, 67, 0.58)';
                    ctx.shadowBlur = 14;
                    ctx.shadowOffsetY = 6;
                    ctx.font = `900 ${subFontSize}px ${FONT_FAMILY}`;
                    ctx.textBaseline = 'top';
                    if (typeof ctx.strokeText === 'function') {
                        ctx.lineWidth = 5;
                        ctx.strokeStyle = (theme && theme.textStroke) ? theme.textStroke : 'rgba(131, 24, 67, 0.45)';
                        ctx.strokeText(subHeadline, hTextX, classicSubY, hAvailW);
                    }
                    ctx.fillStyle = (theme && theme.subTitleColor) ? theme.subTitleColor : '#FDE047';
                    ctx.fillText(subHeadline, hTextX, classicSubY, hAvailW);
                    ctx.restore();
                }

                // LOGO HÌNH VOI AVAKIDS CHÍNH THỨC Ở GÓC TRÁI TRÊN CỦA MỌI MẪU TEMPLATE
                this.drawTopLeftAvakidsElephantLogo(ctx, logoX, logoY, logoSize, logoImg, theme);

                // === 2. THÂN ẢNH (Lưới 4 cột x 3 hàng, nền trắng, đường ranh NÉT ĐỨT ĐẬM RÕ + dấu "+" sắc nét) ===
                const gridStartY = hdrY + HEADER_H + SEC_GAP;
                ctx.save();
                ctx.shadowColor = 'rgba(15, 23, 42, 0.09)';
                ctx.shadowBlur = 20;
                ctx.shadowOffsetY = 6;
                ctx.fillStyle = '#FFFFFF';
                this.drawRoundedRectPath(ctx, OUTER_PAD, gridStartY, INNER_W, GRID_H, 26);
                ctx.fill();
                ctx.restore();

                const accentHex = (theme && theme.accentDark) ? theme.accentDark : '#DB1467';
                const dividerHex = (theme && theme.gridDivider) ? theme.gridDivider : FlyerThemeUtils.mixHexWithWhite(accentHex, 0.25);

                ctx.strokeStyle = (headerStyle === 'classic')
                    ? ((theme && theme.gridBorder) ? theme.gridBorder : (isYesterday ? '#DB1467' : '#F472B6'))
                    : accentHex;
                ctx.lineWidth = 4;
                this.drawRoundedRectPath(ctx, OUTER_PAD, gridStartY, INNER_W, GRID_H, 26);
                ctx.stroke();

                // Vẽ tối đa 12 sản phẩm vào lưới 4 cột x 3 hàng
                for (let r = 0; r < rowsCount; r++) {
                    const rowStartIdx = r * cols;
                    const rowItems = pageObj.items.slice(rowStartIdx, rowStartIdx + cols);
                    const rowY = gridStartY + r * CELL_H;
                    const rowOffsetX = rowItems.length < cols ? Math.round((INNER_W - rowItems.length * CELL_W) / 2) : 0;

                    rowItems.forEach((item, cIdx) => {
                        const cellX = OUTER_PAD + rowOffsetX + cIdx * CELL_W;
                        const imgObj = imgObjs[rowStartIdx + cIdx] || null;
                        this.drawProductMiniCardOnSheet(ctx, item, imgObj, cellX, rowY, CELL_W, CELL_H, theme, { showWebId: pageObj.showWebId === true });
                    });
                }

                // Đường ranh NÉT ĐỨT ĐẬM RÕ chia 4 cột & 3 hàng + dấu "+" rắn nổi bật tại giao điểm lưới
                const fullRows = Math.floor(n / cols);
                const lastRowLen = n % cols;
                ctx.save();
                ctx.strokeStyle = dividerHex;
                ctx.lineWidth = 3;
                if (typeof ctx.setLineDash === 'function') ctx.setLineDash([11, 7]);

                // Kẻ dọc giữa các cột trên các hàng đủ 4 sản phẩm
                if (fullRows > 0) {
                    const vStartY = gridStartY + 18;
                    const vEndY = gridStartY + fullRows * CELL_H - (lastRowLen > 0 ? 0 : 18);
                    for (let c = 1; c < cols; c++) {
                        const vx = OUTER_PAD + c * CELL_W;
                        ctx.beginPath();
                        ctx.moveTo(vx, vStartY);
                        ctx.lineTo(vx, vEndY);
                        ctx.stroke();
                    }
                } else if (n >= 2) {
                    // Nếu chỉ có 1 hàng (< 4 SP), kẻ dọc giữa các ô đang căn giữa
                    const rowOffsetX = Math.round((INNER_W - n * CELL_W) / 2);
                    for (let c = 1; c < n; c++) {
                        const vx = OUTER_PAD + rowOffsetX + c * CELL_W;
                        ctx.beginPath();
                        ctx.moveTo(vx, gridStartY + 18);
                        ctx.lineTo(vx, gridStartY + CELL_H - 18);
                        ctx.stroke();
                    }
                }

                // Kẻ dọc cho hàng cuối nếu có 2 hoặc 3 SP trên >1 hàng
                if (fullRows > 0 && lastRowLen >= 2) {
                    const lastOffsetX = Math.round((INNER_W - lastRowLen * CELL_W) / 2);
                    const lastYTop = gridStartY + fullRows * CELL_H;
                    const lastYBottom = lastYTop + CELL_H - 18;
                    for (let c = 1; c < lastRowLen; c++) {
                        const vx = OUTER_PAD + lastOffsetX + c * CELL_W;
                        ctx.beginPath();
                        ctx.moveTo(vx, lastYTop);
                        ctx.lineTo(vx, lastYBottom);
                        ctx.stroke();
                    }
                }

                // Kẻ ngang giữa các hàng + vẽ dấu "+" ở tâm các giao điểm lưới
                for (let r = 1; r < rowsCount; r++) {
                    const lineY = gridStartY + r * CELL_H;
                    ctx.beginPath();
                    ctx.moveTo(OUTER_PAD + 20, lineY);
                    ctx.lineTo(OUTER_PAD + INNER_W - 20, lineY);
                    ctx.stroke();
                    if (r <= fullRows) {
                        for (let c = 1; c < cols; c++) {
                            this.drawGridPlusIntersection(ctx, OUTER_PAD + c * CELL_W, lineY, 14, accentHex);
                        }
                    }
                }
                ctx.restore();

                // === 3. FOOTER DẢI NỀN NỔI BẬT - DÒNG CỬA HÀNG & ĐỊA CHỈ ===
                const footerY = gridStartY + GRID_H + SEC_GAP;
                const fStops = (theme && Array.isArray(theme.footerStops) && theme.footerStops.length === 2)
                    ? theme.footerStops
                    : ['#FDE047', '#FACC15'];
                const fGrad = ctx.createLinearGradient(OUTER_PAD, footerY, OUTER_PAD + INNER_W, footerY + FOOTER_H);
                fGrad.addColorStop(0, fStops[0]);
                fGrad.addColorStop(1, fStops[1]);

                ctx.save();
                ctx.shadowColor = (theme && theme.footerShadow) ? theme.footerShadow : 'rgba(234, 179, 8, 0.24)';
                ctx.shadowBlur = 14;
                ctx.shadowOffsetY = 5;
                ctx.fillStyle = fGrad;
                this.drawRoundedRectPath(ctx, OUTER_PAD, footerY, INNER_W, FOOTER_H, 24);
                ctx.fill();
                ctx.restore();

                ctx.strokeStyle = (theme && theme.footerBorder) ? theme.footerBorder : '#EAB308';
                ctx.lineWidth = 2;
                this.drawRoundedRectPath(ctx, OUTER_PAD, footerY, INNER_W, FOOTER_H, 24);
                ctx.stroke();

                const storeInfo = pageObj.customStoreInfo || this.getStoreFooterLines(pageObj.variant || null);
                const qrUrl = String(storeInfo.qrUrl || '').trim();
                const hasQr = Boolean(qrUrl && typeof qrcode === 'function');
                const maxStoreW = hasQr ? (INNER_W - 230) : (INNER_W - 72);
                const textCenterX = hasQr ? (OUTER_PAD + (INNER_W - 155) / 2) : (W / 2);

                let l1Size = 34;
                ctx.font = `900 ${l1Size}px ${FONT_FAMILY}`;
                while (ctx.measureText(storeInfo.line1).width > maxStoreW && l1Size > 20) {
                    l1Size -= 2;
                    ctx.font = `900 ${l1Size}px ${FONT_FAMILY}`;
                }
                ctx.fillStyle = (theme && theme.footerLine1Color) ? theme.footerLine1Color : '#DC2626';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(storeInfo.line1, textCenterX, footerY + 46, maxStoreW);

                let l2Size = 23;
                ctx.font = `700 ${l2Size}px ${FONT_FAMILY}`;
                while (ctx.measureText(storeInfo.line2).width > maxStoreW && l2Size > 16) {
                    l2Size -= 2;
                    ctx.font = `700 ${l2Size}px ${FONT_FAMILY}`;
                }
                ctx.fillStyle = (theme && theme.footerLine2Color) ? theme.footerLine2Color : '#0F172A';
                ctx.fillText(storeInfo.line2, textCenterX, footerY + 96, maxStoreW);
                ctx.textAlign = 'left';

                if (hasQr) {
                    try {
                        const qr = qrcode(0, 'M');
                        qr.addData(qrUrl);
                        qr.make();
                        const count = qr.getModuleCount();
                        const qrBoxSize = 104;
                        const qrX = OUTER_PAD + INNER_W - qrBoxSize - 24;
                        const qrY = footerY + Math.round((FOOTER_H - qrBoxSize - 18) / 2);
                        ctx.fillStyle = '#FFFFFF';
                        this.drawRoundedRectPath(ctx, qrX - 6, qrY - 6, qrBoxSize + 12, qrBoxSize + 28, 10);
                        ctx.fill();
                        ctx.strokeStyle = '#E2E8F0';
                        ctx.lineWidth = 1.5;
                        ctx.stroke();

                        const cell = qrBoxSize / count;
                        ctx.fillStyle = '#0F172A';
                        for (let r = 0; r < count; r++) {
                            for (let c = 0; c < count; c++) {
                                if (qr.isDark(r, c)) {
                                    ctx.fillRect(qrX + c * cell, qrY + r * cell, Math.ceil(cell), Math.ceil(cell));
                                }
                            }
                        }
                        ctx.fillStyle = '#0F172A';
                        ctx.font = `800 13px ${FONT_FAMILY}`;
                        ctx.textAlign = 'center';
                        ctx.fillText('Quét đặt hàng', qrX + qrBoxSize / 2, qrY + qrBoxSize + 11);
                        ctx.textAlign = 'left';
                    } catch (_) {}
                }

                // Trang trí Sắc Xuân toàn trang + Footer khi dùng Mẫu Tết hoặc Tone Tết
                const isTetMode = headerStyle === 'tet_xuan' || (theme && theme.key === 'tet');
                if (isTetMode) {
                    this.drawTetPageBackdropDecor(ctx, W, H, hdrY, HEADER_H, footerY);
                    // Hoa mai, hoa đào, đèn lồng & bao lì xì trang trí Footer
                    this.drawTetLantern(ctx, OUTER_PAD + 34, footerY + 46, 0.78);
                    this.drawTetRedEnvelope(ctx, OUTER_PAD + 76, footerY + 86, 0.72, -0.15);
                    this.drawTetBlossom(ctx, OUTER_PAD + 114, footerY + 34, 10, false);
                    this.drawTetBlossom(ctx, OUTER_PAD + 126, footerY + 102, 8, true);

                    const rightDecorX = hasQr ? (OUTER_PAD + INNER_W - 178) : (OUTER_PAD + INNER_W - 44);
                    this.drawTetBlossom(ctx, rightDecorX - 42, footerY + 36, 10, true);
                    this.drawTetBlossom(ctx, rightDecorX - 54, footerY + 102, 8, false);
                    this.drawTetRedEnvelope(ctx, rightDecorX - 10, footerY + 84, 0.72, 0.14);
                    if (!hasQr) {
                        this.drawTetLantern(ctx, OUTER_PAD + INNER_W - 34, footerY + 46, 0.78);
                    }
                }

                // Viền xung quanh nổi bật riêng cho bản "DEAL HOT HÔM QUA"
                if (isYesterday) {
                    ctx.save();
                    ctx.strokeStyle = (theme && theme.accentDark) ? theme.accentDark : '#BE185D';
                    ctx.lineWidth = 14;
                    this.drawRoundedRectPath(ctx, 7, 7, W - 14, H - 14, 30);
                    ctx.stroke();

                    ctx.strokeStyle = (theme && theme.plusColor) ? theme.plusColor : '#F472B6';
                    ctx.lineWidth = 2.5;
                    this.drawRoundedRectPath(ctx, 18, 18, W - 36, H - 36, 26);
                    ctx.stroke();
                    ctx.restore();
                }

                return canvas;
            },

            isCanvasExportable(canvas) {
                try {
                    const test = document.createElement('canvas');
                    test.width = 2;
                    test.height = 2;
                    const tCtx = test.getContext('2d');
                    if (tCtx && typeof tCtx.getImageData === 'function') {
                        const probeCtx = canvas.getContext('2d');
                        if (probeCtx && typeof probeCtx.getImageData === 'function') {
                            probeCtx.getImageData(0, 0, 1, 1);
                        }
                    }
                    return true;
                } catch (_) {
                    return false;
                }
            },

            async ensureAlbumPageCanvasAndBlob(pageObj) {
                if (!pageObj) throw new Error('Không tìm thấy trang ảnh');

                const exportCanvasToPngBlob = (cvs) => new Promise((resolve, reject) => {
                    try {
                        cvs.toBlob((b) => {
                            if (b) resolve(b);
                            else reject(new Error('Không xuất được dữ liệu PNG'));
                        }, 'image/png');
                    } catch (err) {
                        reject(err);
                    }
                });

                if (!pageObj.canvas) {
                    pageObj.canvas = await this.renderCategoryDealPageCanvas(pageObj);
                }

                // Kiểm tra an toàn tainted canvas / CORS trước khi toBlob hoặc toDataURL
                if (!this.isCanvasExportable(pageObj.canvas)) {
                    const safeImgs = await Promise.all(
                        (pageObj.items || []).map(async (it) => {
                            const img = await this.loadCorsImageSafe(it.image_url).catch(() => null);
                            if (!img) return null;
                            try {
                                const probe = document.createElement('canvas');
                                probe.width = 2;
                                probe.height = 2;
                                const pCtx = probe.getContext('2d');
                                pCtx.drawImage(img, 0, 0, 2, 2);
                                if (typeof pCtx.getImageData === 'function') pCtx.getImageData(0, 0, 1, 1);
                                return img;
                            } catch (_) {
                                return null;
                            }
                        })
                    );
                    pageObj.canvas = await this.renderCategoryDealPageCanvas(pageObj, safeImgs);
                    pageObj.pngBlob = null;
                    pageObj.dataUrl = '';
                }

                if (!pageObj.pngBlob) {
                    try {
                        pageObj.pngBlob = await exportCanvasToPngBlob(pageObj.canvas);
                    } catch (_) {
                        // Fallback cuối: vẽ lại trang không kèm ảnh nguồn bị lỗi CORS để nút Copy/Tải không bao giờ treo
                        pageObj.canvas = await this.renderCategoryDealPageCanvas(
                            pageObj,
                            (pageObj.items || []).map(() => null)
                        );
                        pageObj.pngBlob = await exportCanvasToPngBlob(pageObj.canvas);
                    }
                }

                if (!pageObj.dataUrl && typeof pageObj.canvas.toDataURL === 'function') {
                    try {
                        pageObj.dataUrl = pageObj.canvas.toDataURL('image/png');
                    } catch (_) {
                        pageObj.dataUrl = '';
                    }
                }
                return pageObj;
            },

            updateAlbumImagesNavigation(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const pages = this[cfg.pagesKey] || [];
                const total = pages.length;
                const idx = Math.min(Math.max(0, this[cfg.pageIndexKey] || 0), Math.max(0, total - 1));
                this[cfg.pageIndexKey] = idx;

                const ind = document.getElementById(`${cfg.prefix}-images-indicator`);
                if (ind) {
                    if (total === 0) {
                        ind.textContent = 'Chưa có trang ảnh';
                    } else {
                        const pg = pages[idx];
                        ind.textContent = `Trang ${idx + 1}/${total} • ${pg.categoryName} (${pg.pageInCat}/${pg.totalCatPages})`;
                    }
                }

                const prevBtn = document.getElementById(`btn-${cfg.prefix}-img-prev`);
                const nextBtn = document.getElementById(`btn-${cfg.prefix}-img-next`);
                if (prevBtn) prevBtn.disabled = total <= 1 || idx <= 0;
                if (nextBtn) nextBtn.disabled = total <= 1 || idx >= total - 1;
            },
            updateZaloImagesNavigation() { return this.updateAlbumImagesNavigation('today'); },

            navigateAlbumImages(delta, scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const total = (this[cfg.pagesKey] || []).length;
                if (total <= 1) return;
                const nextIdx = Math.min(total - 1, Math.max(0, (this[cfg.pageIndexKey] || 0) + delta));
                if (nextIdx === this[cfg.pageIndexKey]) return;
                this[cfg.pageIndexKey] = nextIdx;
                this.updateAlbumDownloadSelectionUI(scope);
                this.renderAlbumPreviewPage(scope);
            },
            navigateZaloImages(delta) { return this.navigateAlbumImages(delta, 'today'); },

            async renderAlbumPreviewPage(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const isYesterday = cfg.scope === 'yesterday';
                const isFlash = cfg.scope === 'flash';
                const grid = document.getElementById(`${cfg.prefix}-images-grid`);
                if (!grid) return;

                const seqKey = `_renderSeq_${cfg.prefix}`;
                const seq = (this[seqKey] || 0) + 1;
                this[seqKey] = seq;

                const pages = this[cfg.pagesKey] || [];
                this.updateAlbumImagesNavigation(scope);

                if (pages.length === 0) {
                    const emptyTxt = isYesterday
                        ? 'Chưa có sản phẩm phù hợp với tiêu chí Giá thấp hơn hôm qua / TB 7 ngày trong các ngành hàng đã chọn.'
                        : (isFlash
                            ? 'Chưa có sản phẩm Flash Sale hôm nay nào trong các ngành hàng đã chọn.'
                            : 'Chưa có sản phẩm Deal đủ điều kiện trong ngành hàng đã chọn.');
                    const emptyBorderCls = isYesterday ? 'border-pink-300' : (isFlash ? 'border-rose-300' : 'border-slate-200');
                    grid.innerHTML = `<div class="text-xs text-slate-500 text-center py-8 bg-slate-50 rounded-xl border border-dashed ${emptyBorderCls} px-4">${emptyTxt}</div>`;
                    return;
                }

                const pageObj = pages[this[cfg.pageIndexKey]];
                if (!pageObj) return;

                const previewBoxId = `${cfg.prefix}-page-preview-box`;
                const outerWrapCls = isYesterday
                    ? 'border-2 border-pink-600 rounded-2xl p-3 bg-pink-50/40 space-y-2.5 shadow-sm'
                    : (isFlash
                        ? 'border-2 border-rose-600 rounded-2xl p-3 bg-rose-50/40 space-y-2.5 shadow-sm'
                        : 'border border-slate-200 rounded-2xl p-3 bg-slate-50 space-y-2.5 shadow-sm');
                const layoutLabel = isYesterday
                    ? `Deal Hot Hôm Qua (4×3 viền hồng đậm) • Trang ${pageObj.pageInCat}/${pageObj.totalCatPages}`
                    : (isFlash
                        ? `Flash Sales Hôm Nay (4×3 viền đỏ nổi bật) • Trang ${pageObj.pageInCat}/${pageObj.totalCatPages}`
                        : `Bố cục tờ rơi 4×3 AVAKids • Trang ${pageObj.pageInCat}/${pageObj.totalCatPages}`);
                const titleCls = isYesterday ? 'text-pink-900' : (isFlash ? 'text-rose-900' : 'text-slate-800');
                const boxBorderCls = isYesterday ? 'border-pink-400' : (isFlash ? 'border-rose-400' : 'border-slate-200');
                const labelCls = isYesterday ? 'text-pink-700' : (isFlash ? 'text-rose-700' : 'text-slate-500');
                const dlBtnCls = isYesterday
                    ? 'text-pink-700 hover:text-pink-900 border-pink-300'
                    : (isFlash ? 'text-rose-700 hover:text-rose-900 border-rose-300' : 'text-sky-700 hover:text-sky-900 border-slate-200');

                grid.innerHTML = `
                    <div class="${outerWrapCls}">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-extrabold ${titleCls} truncate">${Utils.escapeHTML(pageObj.categoryName)} (${pageObj.items.length} SP)</span>
                            <span class="font-mono text-[10.5px] text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded">${Utils.escapeHTML(pageObj.fileName)}</span>
                        </div>
                        <div id="${previewBoxId}" class="w-full min-h-[320px] bg-white rounded-xl border ${boxBorderCls} flex items-center justify-center overflow-hidden">
                            <span class="text-xs text-slate-400 font-semibold px-4 text-center">Đang tạo trang ảnh ${pageObj.categoryName} (${pageObj.pageInCat}/${pageObj.totalCatPages})...</span>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-[11px] font-semibold ${labelCls}">${layoutLabel}</span>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" onclick="AdminDealTracker.printSingleAlbumPageImage(${pageObj.globalIndex}, '${cfg.scope}')" class="text-[11px] font-bold text-slate-700 hover:text-slate-950 bg-white border border-slate-200 px-2.5 py-1 rounded-lg transition cursor-pointer">🖨️ In trang này</button>
                                <button type="button" onclick="AdminDealTracker.downloadSingleAlbumPageImage(${pageObj.globalIndex}, '${cfg.scope}')" class="text-[11px] font-bold ${dlBtnCls} bg-white border px-2.5 py-1 rounded-lg transition cursor-pointer">↓ Tải trang này</button>
                            </div>
                        </div>
                    </div>
                `;

                try {
                    await this.ensureAlbumPageCanvasAndBlob(pageObj);
                    if (this[seqKey] !== seq) return;
                    const box = document.getElementById(previewBoxId);
                    if (box && pageObj.dataUrl) {
                        box.classList.remove('min-h-[320px]');
                        box.innerHTML = `<img src="${pageObj.dataUrl}" alt="${Utils.escapeHTML(pageObj.fileName)}" class="w-full h-auto block">`;
                    }
                } catch (err) {
                    if (this[seqKey] !== seq) return;
                    const box = document.getElementById(previewBoxId);
                    if (box) {
                        box.innerHTML = `<span class="text-xs text-rose-600 font-semibold px-3 text-center">Lỗi tạo ảnh trang ${pageObj.pageInCat} (${Utils.escapeHTML(pageObj.categoryName)}): ${Utils.escapeHTML(err.message || String(err))}</span>`;
                    }
                }
            },
            async renderZaloAlbumPreviewPage() { return this.renderAlbumPreviewPage('today'); },

            async renderZaloImages() {
                this.refreshAlbumImagesFromSelection('today');
                this.refreshAlbumImagesFromSelection('yesterday');
                this.refreshAlbumImagesFromSelection('flash');
            },

            async copyCurrentAlbumPageImage(scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const pages = this[cfg.pagesKey] || [];
                const pageObj = pages[this[cfg.pageIndexKey] || 0];
                if (!pageObj) return;
                const copyBtn = document.getElementById(`btn-copy-${cfg.prefix}-images`);
                if (copyBtn) {
                    copyBtn.disabled = true;
                    copyBtn.textContent = 'Đang tạo ảnh...';
                }
                try {
                    await this.ensureAlbumPageCanvasAndBlob(pageObj);
                    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
                        throw new Error('Trình duyệt không hỗ trợ copy ảnh trực tiếp');
                    }
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pageObj.pngBlob })]);
                    Utils.showToast(`Đã copy ${pageObj.fileName}! Dán (Ctrl+V) thẳng vào Zalo.`);
                } catch (err) {
                    alert('Không copy trực tiếp được ảnh trên trình duyệt này (' + (err.message || err) + '). Hệ thống sẽ tải trang ảnh PNG về máy.');
                    await this.downloadSingleAlbumPageImage(pageObj.globalIndex, scope);
                } finally {
                    if (copyBtn) {
                        copyBtn.textContent = 'Copy trang này';
                        copyBtn.disabled = pages.length === 0 || this._isExportingZip;
                    }
                }
            },
            async copyCurrentZaloPageImage() { return this.copyCurrentAlbumPageImage('today'); },

            async downloadSingleAlbumPageImage(idx, scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const pageObj = (this[cfg.pagesKey] || [])[idx];
                if (!pageObj) return;
                try {
                    await this.ensureAlbumPageCanvasAndBlob(pageObj);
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
            async downloadSingleZaloPageImage(idx) { return this.downloadSingleAlbumPageImage(idx, 'today'); },

            async printAlbumPageObjects(targetPages) {
                if (!Array.isArray(targetPages) || targetPages.length === 0) return;
                const readyImgs = [];
                for (let i = 0; i < targetPages.length; i++) {
                    const pg = targetPages[i];
                    await this.ensureAlbumPageCanvasAndBlob(pg);
                    const imgSrc = pg.dataUrl || (pg.pngBlob ? URL.createObjectURL(pg.pngBlob) : '');
                    if (imgSrc) readyImgs.push({ src: imgSrc, title: pg.fileName });
                }
                if (readyImgs.length === 0) {
                    throw new Error('Không tạo được dữ liệu ảnh để in.');
                }
                const win = typeof window !== 'undefined' && window.open ? window.open('', '_blank', 'width=980,height=900') : null;
                if (!win) {
                    alert('Trình duyệt đang chặn cửa sổ bật lên (Pop-up). Vui lòng cho phép pop-up hoặc dùng nút Tải PNG về máy.');
                    return;
                }
                const imgTags = readyImgs.map((it) => `
                    <div class="print-page">
                        <img src="${it.src}" alt="${Utils.escapeHTML(it.title)}" />
                    </div>
                `).join('');
                win.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>In ảnh Deal AVAKids</title><style>
                    @page { size: A4 portrait; margin: 6mm; }
                    html, body { margin: 0; padding: 0; background: #fff; }
                    .print-page { width: 100%; height: 100vh; display: flex; align-items: center; justify-content: center; page-break-after: always; }
                    .print-page:last-child { page-break-after: auto; }
                    .print-page img { max-width: 100%; max-height: 282mm; width: auto; height: auto; object-fit: contain; display: block; }
                </style></head><body>${imgTags}<script>window.onload = function () { setTimeout(function () { window.print(); }, 180); };<\/script></body></html>`);
                win.document.close();
            },

            async _runPrintAlbumPages(targetPages, scope = 'today') {
                if (!Array.isArray(targetPages) || targetPages.length === 0) return;
                if (this._isExportingZip) return;
                this._isExportingZip = true;
                this.setAlbumExportControlsDisabled(true);
                try {
                    this.setAlbumStatus(`Đang chuẩn bị in ${targetPages.length} trang...`, 'info', scope);
                    await this.printAlbumPageObjects(targetPages);
                    this.setAlbumStatus(`Đã gửi lệnh in ${targetPages.length} trang ảnh.`, 'success', scope);
                } catch (err) {
                    this.setAlbumStatus(`Lỗi in ảnh: ${err.message || err}`, 'error', scope);
                } finally {
                    this._isExportingZip = false;
                    this.setAlbumExportControlsDisabled(false);
                    this.updateAlbumDownloadSelectionUI(scope);
                }
            },

            printSingleAlbumPageImage(idx, scope = 'today') {
                const cfg = this.getAlbumScopeConfig(scope);
                const pages = this[cfg.pagesKey] || [];
                const pageObj = pages[idx];
                if (!pageObj) return;
                const scopeTitle = cfg.scope === 'yesterday' ? 'Deal Hot Hôm Qua' : (cfg.scope === 'flash' ? 'Flash Sales Hôm Nay' : 'Deal Hot Hôm Nay');
                PrintRangeDialog.open({
                    title: `Chọn trang muốn in (${scopeTitle})`,
                    subtitle: `Tổng số ảnh đang có: ${pages.length} trang`,
                    totalPages: pages.length,
                    defaultMode: 'single',
                    defaultSingle: idx + 1,
                    defaultFrom: idx + 1,
                    defaultTo: pages.length,
                    onConfirm: (pageNumbers) => {
                        const targetPages = pageNumbers.map((num) => pages[num - 1]).filter(Boolean);
                        this._runPrintAlbumPages(targetPages, scope);
                    }
                });
            },

            printSelectedAlbumPages(scope = 'today') {
                if (this._isExportingZip) return;
                const cfg = this.getAlbumScopeConfig(scope);
                const pages = this[cfg.pagesKey] || [];
                if (pages.length === 0) {
                    Utils.showToast('Chưa có trang ảnh Deal nào để in.');
                    return;
                }
                const mode = this[cfg.modeKey] || 'current';
                const currentPageNum = Math.min(pages.length, Math.max(1, (this[cfg.pageIndexKey] || 0) + 1));
                let defaultMode = 'single';
                let defaultFrom = 1;
                let defaultTo = pages.length;
                if (mode === 'all') {
                    defaultMode = 'all';
                } else if (mode === 'custom') {
                    defaultMode = 'range';
                    const selCheck = this.parseAlbumPageSelection(pages.length, scope);
                    if (selCheck.valid && selCheck.pageNumbers.length > 0) {
                        defaultFrom = selCheck.pageNumbers[0];
                        defaultTo = selCheck.pageNumbers[selCheck.pageNumbers.length - 1];
                    }
                }
                const scopeTitle = cfg.scope === 'yesterday' ? 'Deal Hot Hôm Qua' : (cfg.scope === 'flash' ? 'Flash Sales Hôm Nay' : 'Deal Hot Hôm Nay');
                PrintRangeDialog.open({
                    title: `Chọn trang muốn in (${scopeTitle})`,
                    subtitle: `Tổng số ảnh đang có: ${pages.length} trang`,
                    totalPages: pages.length,
                    defaultMode,
                    defaultSingle: currentPageNum,
                    defaultFrom,
                    defaultTo,
                    onConfirm: (pageNumbers) => {
                        const targetPages = pageNumbers.map((num) => pages[num - 1]).filter(Boolean);
                        this._runPrintAlbumPages(targetPages, scope);
                    }
                });
            },

            setAlbumExportControlsDisabled(disabled) {
                ['today', 'yesterday', 'flash'].forEach((sc) => {
                    const cfg = this.getAlbumScopeConfig(sc);
                    const totalPages = (this[cfg.pagesKey] || []).length;
                    const copyBtn = document.getElementById(`btn-copy-${cfg.prefix}-images`);
                    const dlBtn = document.getElementById(`btn-download-${cfg.prefix}-images`);
                    const printBtn = document.getElementById(`btn-print-${cfg.prefix}-images`);
                    const dropBtn = document.getElementById(`${cfg.prefix}-cat-dropdown-btn`);
                    const rangeInp = document.getElementById(`${cfg.prefix}-page-range-input`);
                    const perCatInp = document.getElementById(`${cfg.prefix}-per-cat-pages-input`);
                    ['current', 'per_cat', 'custom', 'all'].forEach((m) => {
                        const b = document.getElementById(`btn-${cfg.prefix}-dl-mode-${m}`);
                        if (b) b.disabled = disabled;
                    });
                    if (typeof document.querySelectorAll === 'function') {
                        document.querySelectorAll(`[${cfg.presetAttr}]`).forEach((b) => { b.disabled = disabled; });
                    }
                    if (copyBtn) copyBtn.disabled = disabled || totalPages === 0;
                    if (dlBtn) dlBtn.disabled = disabled || totalPages === 0;
                    if (printBtn) printBtn.disabled = disabled || totalPages === 0;
                    if (dropBtn) dropBtn.disabled = disabled;
                    if (rangeInp) rangeInp.disabled = disabled;
                    if (perCatInp) perCatInp.disabled = disabled;
                });
            },
            setZaloExportControlsDisabled(disabled) { return this.setAlbumExportControlsDisabled(disabled); },

            async downloadAlbumPagesZip(scope = 'today') {
                if (this._isExportingZip) return;
                const cfg = this.getAlbumScopeConfig(scope);
                const pages = this[cfg.pagesKey] || [];
                const totalAll = pages.length;
                if (totalAll === 0) {
                    Utils.showToast('Chưa có trang ảnh Deal nào để tải.');
                    return;
                }

                // Kiểm tra & đọc danh sách trang do người dùng chọn (KHÔNG tự tải toàn bộ nếu chưa chọn Tất cả)
                const selCheck = this.parseAlbumPageSelection(totalAll, scope);
                if (!selCheck.valid || selCheck.pageNumbers.length === 0) {
                    const errMsg = selCheck.error || 'Vui lòng chọn trang hợp lệ trước khi tải.';
                    const errEl = document.getElementById(`${cfg.prefix}-page-range-error`);
                    if (errEl) {
                        errEl.textContent = errMsg;
                        errEl.classList.remove('hidden');
                    }
                    this.setAlbumStatus(errMsg, 'error', scope);
                    alert(errMsg);
                    return;
                }

                const targetPages = selCheck.pageNumbers.map((num) => pages[num - 1]).filter(Boolean);
                const targetCount = targetPages.length;
                if (targetCount === 0) {
                    const errMsg = 'Không tìm thấy trang hợp lệ trong danh sách đã chọn.';
                    this.setAlbumStatus(errMsg, 'error', scope);
                    return;
                }

                if (targetCount >= 2 && typeof JSZip === 'undefined') {
                    const errMsg = 'Chưa tải được thư viện JSZip để đóng gói file ZIP. Vui lòng tải lại trang và thử lại.';
                    this.setAlbumStatus(errMsg, 'error', scope);
                    alert(errMsg);
                    return;
                }

                this._isExportingZip = true;
                this.setAlbumExportControlsDisabled(true);
                const dlBtn = document.getElementById(`btn-download-${cfg.prefix}-images`);

                try {
                    // Nếu chỉ chọn 1 trang -> render & tải trực tiếp 1 file PNG sạch (không cần nén ZIP)
                    if (targetCount === 1) {
                        const onlyPage = targetPages[0];
                        this.setAlbumStatus(`Đang tạo ảnh trang ${selCheck.pageNumbers[0]} (${onlyPage.categoryName})...`, 'info', scope);
                        if (dlBtn) dlBtn.textContent = 'Đang tạo ảnh...';
                        await new Promise((r) => setTimeout(r, 15));

                        await this.ensureAlbumPageCanvasAndBlob(onlyPage);
                        if (!onlyPage.pngBlob || onlyPage.pngBlob.size === 0) {
                            throw new Error(`Ngành "${onlyPage.categoryName}" trang ${onlyPage.pageInCat}/${onlyPage.totalCatPages} (${onlyPage.fileName}): File PNG rỗng`);
                        }

                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(onlyPage.pngBlob);
                        a.download = onlyPage.fileName;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(a.href);

                        this.setAlbumStatus(`Hoàn tất: đã tải 1 ảnh (${onlyPage.fileName})`, 'success', scope);
                        Utils.showToast(`Đã tải trang ${selCheck.pageNumbers[0]}: ${onlyPage.fileName}`);
                        return;
                    }

                    // Chọn từ 2 trang trở lên -> chỉ tạo & đóng gói đúng các trang đã chọn vào 1 file ZIP
                    const zip = new JSZip();
                    for (let i = 0; i < targetCount; i++) {
                        const pageObj = targetPages[i];
                        const globalPageNum = selCheck.pageNumbers[i];
                        const progressText = `Đang tạo ảnh ${i + 1}/${targetCount} (Trang ${globalPageNum} • ${pageObj.categoryName})`;
                        this.setAlbumStatus(progressText, 'info', scope);
                        if (dlBtn) dlBtn.textContent = `Đang tạo ${i + 1}/${targetCount}...`;

                        await new Promise((r) => setTimeout(r, 15));

                        try {
                            await this.ensureAlbumPageCanvasAndBlob(pageObj);
                            if (!pageObj.pngBlob || pageObj.pngBlob.size === 0) {
                                throw new Error('File PNG rỗng');
                            }
                            zip.file(pageObj.fileName, pageObj.pngBlob);
                        } catch (pageErr) {
                            throw new Error(`Ngành "${pageObj.categoryName}" trang ${pageObj.pageInCat}/${pageObj.totalCatPages} (${pageObj.fileName}): ${pageErr.message || pageErr}`);
                        }
                    }

                    this.setAlbumStatus(`Đang đóng gói ${targetCount} ảnh đã chọn vào file ZIP...`, 'info', scope);
                    if (dlBtn) dlBtn.textContent = 'Đang nén ZIP...';
                    await new Promise((r) => setTimeout(r, 20));

                    const zipBlob = await zip.generateAsync({
                        type: 'blob',
                        compression: 'DEFLATE',
                        compressionOptions: { level: 6 }
                    });

                    const now = new Date();
                    const dd = String(now.getDate()).padStart(2, '0');
                    const mm = String(now.getMonth() + 1).padStart(2, '0');
                    const yyyy = now.getFullYear();
                    const zipName = `${cfg.zipPrefix}_${dd}-${mm}-${yyyy}.zip`;

                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(zipBlob);
                    a.download = zipName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);

                    this.setAlbumStatus(`Hoàn tất: ${zipName} (${targetCount} ảnh đã chọn)`, 'success', scope);
                    Utils.showToast(`Đã tải bộ ảnh gồm ${targetCount} trang đã chọn (${zipName})!`);
                } catch (err) {
                    const msg = `Lỗi xuất bộ ảnh: ${err.message || err}`;
                    this.setAlbumStatus(msg, 'error', scope);
                    alert(msg);
                } finally {
                    this._isExportingZip = false;
                    this.setAlbumExportControlsDisabled(false);
                    this.updateAlbumDownloadSelectionUI(scope);
                }
            },
            async downloadAllCategoryDealsZip() { return this.downloadAlbumPagesZip('today'); },

            async downloadTopDealImages() {
                return this.downloadAlbumPagesZip('today');
            },

            async copyZaloMessage(part = 'all') {
                const todayBox = document.getElementById('zalo-preview-today');
                const yestBox = document.getElementById('zalo-preview-yesterday');
                let text = '';
                if (part === 'today') {
                    text = String(todayBox?.value || '').trim();
                } else if (part === 'yesterday') {
                    text = String(yestBox?.value || '').trim();
                } else {
                    const p1 = String(todayBox?.value || '').trim();
                    const p2 = String(yestBox?.value || '').trim();
                    text = [p1, p2].filter(Boolean).join('\n\n────────────────────────\n\n');
                }
                if (!text) {
                    Utils.showToast('Chưa có nội dung để copy.');
                    return;
                }
                try {
                    await navigator.clipboard.writeText(text);
                } catch (_) {
                    const fallbackEl = part === 'yesterday' ? yestBox : todayBox;
                    if (fallbackEl) {
                        fallbackEl.select();
                        document.execCommand('copy');
                    }
                }
                const partLabel = part === 'today' ? 'Phần 1 (Hôm nay)' : (part === 'yesterday' ? 'Phần 2 (Hôm qua)' : 'cả 2 phần bản tin');
                Utils.showToast(`Đã copy ${partLabel}! Mở Zalo và nhấn Dán (Ctrl+V).`);
            },

            splitTelegramChunks(text, maxLen = 3800) {
                const raw = String(text || '').trim();
                if (!raw) return [];
                if (raw.length <= maxLen) return [raw];
                const blocks = raw.split(/\n{2,}/);
                const chunks = [];
                let cur = '';
                for (const b of blocks) {
                    if (!cur) {
                        cur = b;
                    } else if ((cur.length + b.length + 2) <= maxLen) {
                        cur += '\n\n' + b;
                    } else {
                        chunks.push(cur);
                        cur = b;
                    }
                }
                if (cur) chunks.push(cur);
                return chunks;
            },

            buildTelegramReportPayload(scope = 'today', maxPagesPerCategory = 3, textTopN = 20, options = {}) {
                const isYesterday = scope === 'yesterday';
                const isFlash = scope === 'flash';
                const allCats = this.zaloAllCategories && this.zaloAllCategories.length > 0
                    ? this.zaloAllCategories
                    : Array.from(new Set((this.rows || []).map((r) => r.category_group).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'vi'));
                this.zaloAllCategories = allCats;

                const requestedCats = Array.isArray(options?.categories)
                    ? options.categories.map((c) => String(c || '').trim()).filter(Boolean)
                    : [];
                const activeCats = requestedCats.length > 0
                    ? allCats.filter((c) => requestedCats.includes(c))
                    : allCats;

                const packMode = options?.packMode === 'fill' ? 'fill' : 'split';
                const minDropPct = Number(options?.minDropPct ?? 0) || 0;
                const minDropVnd = Number(options?.minDropVnd ?? 0) || 0;
                const matchesMinDrop = (item) => {
                    if (isFlash || (minDropPct <= 0 && minDropVnd <= 0)) return true;
                    const orig = Number(item.original_price || 0);
                    const cur = Number(item.current_price || 0);
                    const saveVnd = orig > cur ? (orig - cur) : 0;
                    const savePct = orig > cur && orig > 0 ? ((orig - cur) / orig) * 100 : Number(item.discount_pct || 0);
                    const prevVnd = Math.abs(Math.min(0, Number(item.diff_vs_prev || 0)));
                    const prevPct = Math.abs(Math.min(0, Number(item.pct_vs_prev || 0)));
                    const avg7Vnd = Math.abs(Math.min(0, Number(item.diff_vs_avg7d || 0)));
                    const avg7Pct = Math.abs(Math.min(0, Number(item.pct_vs_avg7d || 0)));
                    return (minDropPct > 0 && (savePct >= minDropPct || prevPct >= minDropPct || avg7Pct >= minDropPct))
                        || (minDropVnd > 0 && (saveVnd >= minDropVnd || prevVnd >= minDropVnd || avg7Vnd >= minDropVnd));
                };

                const todayStr = new Date().toLocaleDateString('vi-VN');
                const activeCatSet = new Set(activeCats);
                let sourceRows = (this.rows || []).filter((r) => !activeCatSet.size || activeCatSet.has(r.category_group));
                if (isYesterday) {
                    sourceRows = sourceRows.filter((r) => this.isRowCheaperThanPrev(r) && this.isRowCheaperThanAvg7(r));
                } else if (isFlash) {
                    sourceRows = sourceRows.filter((r) => Boolean(r.is_flash_sale));
                }

                const textPick = this.selectBalancedTopDealsByCategory(sourceRows, activeCats, Math.max(1, Number(textTopN) || 20), isFlash ? 'today' : scope);
                const tin1Text = this.buildZaloSectionText(textPick.items, todayStr, scope, activeCats);
                const textMessages = this.splitTelegramChunks(tin1Text, 3800);

                const applyPageStyleOverrides = (pagesArr) => {
                    this.applyAlbumCustomSettingsToPages(scope, pagesArr);
                    const customHeaderStyle = options?.headerStyle ? FlyerThemeUtils.normalizeHeaderStyle(options.headerStyle) : '';
                    const customTheme = (options?.themeKey && FlyerThemeUtils.THEMES[options.themeKey])
                        ? FlyerThemeUtils.resolveTheme({ themeKey: options.themeKey })
                        : null;
                    const hasApplyOverride = options && Object.prototype.hasOwnProperty.call(options, 'applyTime');
                    const customApplyTime = hasApplyOverride ? String(options.applyTime || '').trim() : null;

                    pagesArr.forEach((pg) => {
                        if (customHeaderStyle) pg.headerStyle = customHeaderStyle;
                        if (customTheme) pg.theme = customTheme;
                        if (customApplyTime !== null) pg.customApplyTime = customApplyTime;
                    });
                };

                const pagesByCategory = [];
                const pageSize = 12;
                const defaultLimitPages = Math.max(1, Number(maxPagesPerCategory) || 3);
                const perCatMap = (options?.perCategoryPages && typeof options.perCategoryPages === 'object')
                    ? options.perCategoryPages
                    : {};
                const getCatLimitPages = (catName) => {
                    const customVal = parseInt(perCatMap[catName], 10);
                    return (!isNaN(customVal) && customVal > 0) ? Math.min(99, customVal) : defaultLimitPages;
                };
                const catBuckets = [];

                activeCats.forEach((catName) => {
                    const catRows = sourceRows.filter((r) => r.category_group === catName);
                    if (catRows.length === 0) return;

                    const grouped = this.buildGroupedCustomerDeals(catRows);
                    const eligible = (isYesterday
                        ? grouped
                        : (isFlash
                            ? grouped.filter((g) => Boolean(g.is_flash_sale))
                            : grouped.filter((g) => this.isEligiblePromotionalDeal(g))))
                        .filter(matchesMinDrop);

                    eligible.sort((a, b) => this.scoreDealForBiggestDrop(b, scope) - this.scoreDealForBiggestDrop(a, scope));

                    const seenSku = new Set();
                    const seenBase = new Set();
                    const deduped = [];
                    for (const g of eligible) {
                        const skuKey = String(g.sku || '').trim();
                        const baseKey = this.stripDiacritics(`${g.baseName || ''}||${Math.round(Number(g.current_price || 0))}`);
                        if (skuKey && seenSku.has(skuKey)) continue;
                        if (baseKey && seenBase.has(baseKey)) continue;
                        if (skuKey) seenSku.add(skuKey);
                        if (baseKey) seenBase.add(baseKey);
                        deduped.push(g);
                    }
                    if (deduped.length === 0) return;
                    catBuckets.push({ catName, deduped });
                });

                if (packMode === 'fill') {
                    const combinedCards = [];
                    const globalSeenSku = new Set();
                    const globalSeenBase = new Set();
                    catBuckets.forEach(({ catName, deduped }) => {
                        const catMaxPages = getCatLimitPages(catName);
                        const catItemCap = catMaxPages >= 99 ? deduped.length : catMaxPages * pageSize;
                        let takenForCat = 0;
                        for (const g of deduped) {
                            if (takenForCat >= catItemCap) break;
                            const skuKey = String(g.sku || '').trim();
                            const baseKey = this.stripDiacritics(`${g.baseName || ''}||${Math.round(Number(g.current_price || 0))}`);
                            if (skuKey && globalSeenSku.has(skuKey)) continue;
                            if (baseKey && globalSeenBase.has(baseKey)) continue;
                            if (skuKey) globalSeenSku.add(skuKey);
                            if (baseKey) globalSeenBase.add(baseKey);
                            combinedCards.push(this.mapDealItemToFlyerCard(g, catName));
                            takenForCat += 1;
                        }
                    });

                    const totalFillPages = Math.ceil(combinedCards.length / pageSize);
                    const fillPages = [];
                    const scopePrefix = isYesterday ? 'TG_YEST' : (isFlash ? 'TG_FLASH' : 'TG_TODAY');

                    for (let p = 0; p < totalFillPages; p++) {
                        const sliceItems = combinedCards.slice(p * pageSize, (p + 1) * pageSize);
                        const pageStr = String(p + 1).padStart(2, '0');
                        fillPages.push({
                            globalIndex: p,
                            variant: scope,
                            catOrder: 1,
                            categoryName: this.formatMixedPageCategoryLabel(sliceItems.map((it) => it.category_group)),
                            pageInCat: p + 1,
                            totalCatPages: totalFillPages,
                            rawTotalCatPages: totalFillPages,
                            fileName: `${scopePrefix}_GOP_TRANG_${pageStr}.png`,
                            items: sliceItems,
                            canvas: null,
                            pngBlob: null,
                            dataUrl: ''
                        });
                    }
                    if (fillPages.length > 0) {
                        applyPageStyleOverrides(fillPages);
                        pagesByCategory.push({
                            categoryName: 'Tổng hợp (Lấp đầy 12 SP/trang)',
                            totalEligible: combinedCards.length,
                            rawTotalPages: totalFillPages,
                            pages: fillPages
                        });
                    }
                } else {
                    let fileCatOrder = 0;
                    catBuckets.forEach(({ catName, deduped }) => {
                        const rawPageCount = Math.ceil(deduped.length / pageSize);
                        const catMaxPages = getCatLimitPages(catName);
                        const takePages = Math.min(catMaxPages, rawPageCount);
                        fileCatOrder += 1;
                        const catOrderStr = String(fileCatOrder).padStart(2, '0');
                        const catSlug = this.toCategoryFileSlug(catName);
                        const catPages = [];

                        for (let p = 0; p < takePages; p++) {
                            const pageInCat = p + 1;
                            const pageStr = String(pageInCat).padStart(2, '0');
                            const sliceItems = deduped.slice(p * pageSize, (p + 1) * pageSize).map((g) => this.mapDealItemToFlyerCard(g, catName));
                            catPages.push({
                                globalIndex: p,
                                variant: scope,
                                catOrder: fileCatOrder,
                                categoryName: catName,
                                pageInCat,
                                totalCatPages: takePages,
                                rawTotalCatPages: rawPageCount,
                                fileName: isYesterday
                                    ? `TG_YEST_${catOrderStr}_${catSlug}_PAGE_${pageStr}.png`
                                    : (isFlash
                                        ? `TG_FLASH_${catOrderStr}_${catSlug}_PAGE_${pageStr}.png`
                                        : `TG_TODAY_${catOrderStr}_${catSlug}_PAGE_${pageStr}.png`),
                                items: sliceItems,
                                canvas: null,
                                pngBlob: null,
                                dataUrl: ''
                            });
                        }

                        applyPageStyleOverrides(catPages);
                        pagesByCategory.push({
                            categoryName: catName,
                            totalEligible: deduped.length,
                            rawTotalPages: rawPageCount,
                            pages: catPages
                        });
                    });
                }

                const totalPages = pagesByCategory.reduce((acc, c) => acc + c.pages.length, 0);
                return {
                    scope,
                    packMode,
                    dateStr: todayStr,
                    textMessages,
                    textDealsCount: textPick.items.length,
                    pagesByCategory,
                    totalPages
                };
            },

            handleCustomTemplate(event) {
                const file = event.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (e) => {
                    this.customTemplateBuffer = e.target.result;
                    this.customTemplateName = file.name;
                    const lbl = document.getElementById('deal-template-btn-label');
                    if (lbl) lbl.textContent = `Mẫu: ${file.name}`;
                    Utils.showToast(`Đã nạp file mẫu Excel: ${file.name}`);
                };
                reader.readAsArrayBuffer(file);
            },

            buildExportRowArray(r, idx) {
                const dealTags = [];
                if (r.is_best_deal_today) dealTags.push('Deal tốt nhất');
                else if (r.is_cheaper_than_prev) dealTags.push('Rẻ hơn hôm qua');
                else if (r.is_cheaper_than_avg7d) dealTags.push('Rẻ hơn TB 7N');
                if (r.is_7d_low) dealTags.push('Đáy 7 ngày');
                if (r.is_flash_sale) dealTags.push('Flash Sale');
                if (r.promo_changed) dealTags.push('Đổi KM');

                const officialUrl = r.product_url && /^https?:\/\//i.test(r.product_url)
                    ? String(r.product_url)
                    : `https://www.avakids.com/tim-kiem?key=${encodeURIComponent(r.sku || '')}`;

                return [
                    idx + 1,
                    String(r.sku || ''),
                    String(r.product_name || ''),
                    String(r.category_group || ''),
                    String(r.sub_category || ''),
                    String(r.brand || ''),
                    Number(r.original_price || 0),
                    Number(r.current_price || 0),
                    r.prev_day_price !== null && r.prev_day_price !== undefined ? Number(r.prev_day_price) : null,
                    r.diff_vs_prev !== null && r.diff_vs_prev !== undefined ? Number(r.diff_vs_prev) : null,
                    r.pct_vs_prev !== null && r.pct_vs_prev !== undefined ? Number(r.pct_vs_prev) : null,
                    r.avg_7d_price !== null && r.avg_7d_price !== undefined ? Number(r.avg_7d_price) : null,
                    Number(r.sample_days_7d || 0),
                    r.diff_vs_avg7d !== null && r.diff_vs_avg7d !== undefined ? Number(r.diff_vs_avg7d) : null,
                    r.pct_vs_avg7d !== null && r.pct_vs_avg7d !== undefined ? Number(r.pct_vs_avg7d) : null,
                    r.min_7d_price !== null && r.min_7d_price !== undefined ? Number(r.min_7d_price) : null,
                    String(r.promo_text || 'Không có'),
                    String(r.prev_promo_text || ''),
                    dealTags.join(' | ') || 'Ổn định',
                    officialUrl,
                    String(r.updated_at || '')
                ];
            },

            fillStyledSheet(ws, items, updatedLabel) {
                if (!ws) return;
                const row2Cell = ws.getCell('A2');
                if (row2Cell) {
                    row2Cell.value = `Cập nhật lúc: ${updatedLabel} • Tổng số dòng: ${items.length.toLocaleString('vi-VN')}`;
                }

                const templateRow = ws.getRow(4);
                const colCount = 21;
                const templateStyles = [];
                for (let c = 1; c <= colCount; c++) {
                    const cell = templateRow.getCell(c);
                    templateStyles.push({
                        font: cell.font ? JSON.parse(JSON.stringify(cell.font)) : undefined,
                        fill: cell.fill ? JSON.parse(JSON.stringify(cell.fill)) : undefined,
                        border: cell.border ? JSON.parse(JSON.stringify(cell.border)) : undefined,
                        alignment: cell.alignment ? JSON.parse(JSON.stringify(cell.alignment)) : undefined,
                        numFmt: cell.numFmt || undefined
                    });
                }
                const rowHeight = templateRow.height || 22;

                if (ws.rowCount >= 4) {
                    ws.spliceRows(4, ws.rowCount - 3);
                }

                items.forEach((item, idx) => {
                    const rowValues = this.buildExportRowArray(item, idx);
                    const excelRow = ws.getRow(4 + idx);
                    excelRow.height = rowHeight;
                    for (let c = 1; c <= colCount; c++) {
                        const cell = excelRow.getCell(c);
                        cell.value = rowValues[c - 1];
                        const st = templateStyles[c - 1];
                        if (st) {
                            if (st.font) cell.font = st.font;
                            if (st.fill && st.fill.type) cell.fill = st.fill;
                            if (st.border) cell.border = st.border;
                            if (st.alignment) cell.alignment = st.alignment;
                            if (st.numFmt) cell.numFmt = st.numFmt;
                        }
                    }
                });

                ws.autoFilter = `A3:U${Math.max(4, 3 + items.length)}`;
            },

            async exportSkuNameExcel() {
                if (!Array.isArray(this.rows) || this.rows.length === 0) {
                    alert('Chưa có dữ liệu sản phẩm để tải Excel!');
                    return;
                }
                if (typeof ExcelJS === 'undefined') {
                    alert('Thư viện ExcelJS đang tải hoặc không khả dụng. Vui lòng thử lại sau vài giây.');
                    return;
                }

                const btn = document.getElementById('btn-export-deal-sku-name');
                if (btn) btn.disabled = true;

                try {
                    const selected = (this.dealSelectedGroups instanceof Set && this.dealSelectedGroups.size > 0)
                        ? this.dealSelectedGroups
                        : null;

                    const items = this.rows.filter((r) => {
                        if (!r || !r.sku) return false;
                        if (selected && !selected.has(r.category_group)) return false;
                        return true;
                    });

                    if (items.length === 0) {
                        alert('Không có sản phẩm nào thuộc các ngành hàng đã chọn.');
                        return;
                    }

                    const wb = new ExcelJS.Workbook();
                    const ws = wb.addWorksheet('Danh sach SP');

                    ws.columns = [
                        { header: 'Mã sản phẩm', key: 'sku', width: 22 },
                        { header: 'Tên sản phẩm', key: 'name', width: 60 }
                    ];

                    // Định dạng dòng tiêu đề
                    const headerRow = ws.getRow(1);
                    headerRow.height = 24;
                    headerRow.eachCell((cell) => {
                        cell.font = { bold: true, size: 11, color: { argb: 'FF0F172A' } };
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
                        cell.alignment = { vertical: 'middle', horizontal: 'left' };
                        cell.border = {
                            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
                        };
                    });

                    // Ép cột A dạng Text (@) để giữ nguyên toàn bộ chữ số của Mã sản phẩm
                    ws.getColumn(1).numFmt = '@';

                    items.forEach((r) => {
                        const row = ws.addRow({
                            sku: String(r.sku || '').trim(),
                            name: String(r.product_name || '').trim()
                        });
                        const skuCell = row.getCell(1);
                        skuCell.value = String(r.sku || '').trim();
                        skuCell.numFmt = '@';
                        skuCell.alignment = { vertical: 'middle', horizontal: 'left' };
                        row.getCell(2).alignment = { vertical: 'middle', horizontal: 'left' };
                    });

                    ws.autoFilter = `A1:B${items.length + 1}`;

                    const outBuffer = await wb.xlsx.writeBuffer();
                    const blob = new Blob([outBuffer], {
                        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    });
                    const now = new Date();
                    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `AVAKids_MaSP_TenSP_${stamp}.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);

                    const catNote = selected ? `${selected.size} ngành hàng đã chọn` : 'tất cả ngành hàng';
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã tải Excel ${items.length.toLocaleString('vi-VN')} SP (${catNote})!`);
                    }
                } catch (err) {
                    alert('Lỗi xuất Excel (Mã SP + Tên SP): ' + err.message);
                } finally {
                    if (btn) btn.disabled = false;
                }
            },

            async exportToExcel() {
                if (this.rows.length === 0) {
                    alert('Chưa có dữ liệu giá để xuất Excel!');
                    return;
                }
                if (typeof ExcelJS === 'undefined') {
                    alert('Thư viện ExcelJS đang tải hoặc không khả dụng. Vui lòng thử lại sau vài giây.');
                    return;
                }

                const btn = document.getElementById('btn-export-deal-excel');
                if (btn) btn.disabled = true;

                try {
                    let buffer = this.customTemplateBuffer;
                    if (!buffer) {
                        const resp = await fetch(`Mau_Bien_Dong_Gia_AVAKids.xlsx?t=${Date.now()}`);
                        if (!resp.ok) {
                            throw new Error('Không tải được file mẫu Mau_Bien_Dong_Gia_AVAKids.xlsx');
                        }
                        buffer = await resp.arrayBuffer();
                    }

                    const wb = new ExcelJS.Workbook();
                    await wb.xlsx.load(buffer);

                    const updatedLabel = this.rows.find((r) => r.updated_at)?.updated_at || new Date().toLocaleString('vi-VN');
                    const bestDeals = this.rows
                        .filter((r) => r.is_best_deal_today)
                        .sort((a, b) => Number(a.pct_vs_avg7d || 0) - Number(b.pct_vs_avg7d || 0));

                    const wsBest = wb.getWorksheet('Deal tot nhat hom nay') || wb.worksheets[0];
                    const wsAll = wb.getWorksheet('Tat ca bien dong gia') || wb.worksheets[1];

                    if (wsBest) this.fillStyledSheet(wsBest, bestDeals, updatedLabel);
                    if (wsAll) this.fillStyledSheet(wsAll, this.filteredRows.length ? this.filteredRows : this.rows, updatedLabel);

                    const outBuffer = await wb.xlsx.writeBuffer();
                    const blob = new Blob([outBuffer], {
                        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    });
                    const now = new Date();
                    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `AVAKids_Bien_Dong_Gia_${stamp}.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);
                    Utils.showToast(`Đã xuất Excel (${bestDeals.length} deal tốt nhất / ${this.rows.length.toLocaleString('vi-VN')} SP)!`);
                } catch (err) {
                    alert('Lỗi xuất Excel: ' + err.message);
                } finally {
                    if (btn) btn.disabled = false;
                }
            }
        };

