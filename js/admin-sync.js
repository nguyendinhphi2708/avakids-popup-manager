        const AdminSyncManager = {
            STORAGE_KEY: 'avakids_gas_webapp_url_v1',
            DEFAULT_WEBAPP_URL: 'https://script.google.com/macros/s/AKfycbzJXvS66oEJKVUAwhvzMpskxHMO5JBnhgDlvS1jkD3MrfFifpZWJjrPVEHicAHiYlj4/exec',
            isRunning: false,
            pollTimer: null,
            elapsedTimer: null,
            localStartedMs: null,
            lastCompletedJobId: null,

            init() {
                const urlInput = document.getElementById('gas-webapp-url');
                if (urlInput) {
                    urlInput.value = this.getWebAppUrl();
                }
                if (this.getWebAppUrl()) {
                    this.fetchStatus(true);
                } else {
                    const cfgPanel = document.getElementById('sync-config-panel');
                    if (cfgPanel) cfgPanel.classList.remove('hidden');
                }
            },

            getWebAppUrl() {
                const saved = localStorage.getItem(this.STORAGE_KEY);
                return (saved !== null ? saved : this.DEFAULT_WEBAPP_URL).trim();
            },

            toggleConfig() {
                const panel = document.getElementById('sync-config-panel');
                if (panel) panel.classList.toggle('hidden');
            },

            saveWebAppUrl() {
                const urlInput = document.getElementById('gas-webapp-url');
                const val = (urlInput ? urlInput.value : '').trim();
                if (val && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(val)) {
                    alert('URL Web App thường có dạng: https://script.google.com/macros/s/.../exec');
                }
                localStorage.setItem(this.STORAGE_KEY, val);
                Utils.showToast('Đã lưu URL Apps Script Web App!');
                if (val) {
                    const panel = document.getElementById('sync-config-panel');
                    if (panel) panel.classList.add('hidden');
                    this.fetchStatus(true);
                }
            },

            formatElapsed(seconds) {
                const sec = Math.max(0, Math.floor(Number(seconds) || 0));
                const mins = Math.floor(sec / 60);
                const rem = sec % 60;
                return mins > 0 ? `${mins}p ${String(rem).padStart(2, '0')}s` : `${sec}s`;
            },

            setControlsLocked(running) {
                this.isRunning = running;
                const triggerBtn = document.getElementById('btn-trigger-price-sync');
                const labelEl = document.getElementById('btn-trigger-sync-label');
                if (triggerBtn) triggerBtn.disabled = running;
                if (labelEl) labelEl.textContent = running ? 'Đang cập nhật giá...' : 'Cập nhật giá ngay';
            },

            startElapsedTimer(startedAtMs) {
                this.stopElapsedTimer();
                this.localStartedMs = startedAtMs || Date.now();
                const tick = () => {
                    const el = document.getElementById('sync-elapsed-live');
                    if (el && this.localStartedMs) {
                        el.textContent = this.formatElapsed((Date.now() - this.localStartedMs) / 1000);
                    }
                };
                tick();
                this.elapsedTimer = setInterval(tick, 1000);
            },

            stopElapsedTimer() {
                if (this.elapsedTimer) {
                    clearInterval(this.elapsedTimer);
                    this.elapsedTimer = null;
                }
            },

            startPolling() {
                this.stopPolling();
                this.pollTimer = setInterval(() => {
                    this.fetchStatus(true);
                }, 2000);
            },

            stopPolling() {
                if (this.pollTimer) {
                    clearInterval(this.pollTimer);
                    this.pollTimer = null;
                }
            },

            applyProgressUI(p, options = {}) {
                if (!p) return;
                const badgeEl = document.getElementById('sync-status-badge');
                const stepPillEl = document.getElementById('sync-step-pill');
                const stepTitleEl = document.getElementById('sync-step-title');
                const pctEl = document.getElementById('sync-progress-pct');
                const fillEl = document.getElementById('sync-progress-fill');
                const detailEl = document.getElementById('sync-step-detail');
                const startedEl = document.getElementById('sync-started-at');
                const elapsedEl = document.getElementById('sync-elapsed-live');
                const finishedEl = document.getElementById('sync-finished-at');
                const summaryEl = document.getElementById('sync-summary-result');
                const errBox = document.getElementById('sync-error-box');

                const status = p.status || 'idle';
                const pct = Math.min(100, Math.max(0, Number(p.progressPct) || 0));

                if (stepPillEl) stepPillEl.textContent = `Bước ${p.stepIndex || 0}/${p.totalSteps || 8}`;
                if (stepTitleEl) stepTitleEl.textContent = p.stepTitle || 'Sẵn sàng';
                if (pctEl) pctEl.textContent = `${pct}%`;
                if (fillEl) fillEl.style.width = `${pct}%`;
                if (detailEl) detailEl.textContent = p.detail || '';
                if (startedEl) startedEl.textContent = p.startedAtDisplay || '--';
                if (finishedEl) finishedEl.textContent = p.finishedAtDisplay || '--';

                if (status === 'running') {
                    this.setControlsLocked(true);
                    if (badgeEl) {
                        badgeEl.textContent = 'Đang chạy...';
                        badgeEl.className = 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700';
                    }
                    if (errBox) errBox.classList.add('hidden');
                    if (summaryEl) summaryEl.textContent = 'Đang xử lý...';
                    if (!this.elapsedTimer) {
                        this.startElapsedTimer(p.startedAtMs || Date.now());
                    }
                    if (!this.pollTimer) {
                        this.startPolling();
                    }
                } else if (status === 'completed') {
                    this.setControlsLocked(false);
                    this.stopElapsedTimer();
                    this.stopPolling();
                    if (badgeEl) {
                        badgeEl.textContent = 'Hoàn tất';
                        badgeEl.className = 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700';
                    }
                    if (errBox) errBox.classList.add('hidden');
                    if (elapsedEl && p.durationSec != null) {
                        elapsedEl.textContent = `${p.durationSec}s`;
                    }
                    if (summaryEl) {
                        const countStr = p.insertedCount != null ? `${Number(p.insertedCount).toLocaleString('vi-VN')} SP` : 'Đã cập nhật';
                        const durStr = p.durationSec != null ? `${p.durationSec}s` : '';
                        summaryEl.textContent = durStr ? `${countStr} • ${durStr}` : countStr;
                    }
                    if (options.refreshOnComplete && p.jobId && this.lastCompletedJobId !== p.jobId) {
                        this.lastCompletedJobId = p.jobId;
                        if (window.AvakidsCatalog && typeof window.AvakidsCatalog.refresh === 'function') {
                            window.AvakidsCatalog.refresh(true).then(() => {
                                Utils.showToast(`Đã cập nhật giá mới (${Number(p.insertedCount || 0).toLocaleString('vi-VN')} SP)!`);
                            }).catch(() => {});
                        }
                        if (typeof AdminDealTracker !== 'undefined') {
                            AdminDealTracker.loadAnalytics(true).catch(() => {});
                        }
                        if (typeof AdminTelegramManager !== 'undefined') {
                            AdminTelegramManager.loadConfig(true).catch(() => {});
                        }
                    }
                } else if (status === 'failed') {
                    this.setControlsLocked(false);
                    this.stopElapsedTimer();
                    this.stopPolling();
                    if (badgeEl) {
                        badgeEl.textContent = 'Thất bại';
                        badgeEl.className = 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700';
                    }
                    if (elapsedEl && p.durationSec != null) {
                        elapsedEl.textContent = `${p.durationSec}s`;
                    }
                    if (summaryEl) summaryEl.textContent = 'Gặp lỗi';
                    if (errBox) {
                        errBox.textContent = 'Lỗi chi tiết: ' + (p.error || 'Không xác định');
                        errBox.classList.remove('hidden');
                    }
                } else {
                    this.setControlsLocked(false);
                    this.stopElapsedTimer();
                    this.stopPolling();
                    if (badgeEl) {
                        badgeEl.textContent = 'Sẵn sàng';
                        badgeEl.className = 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600';
                    }
                    if (errBox) errBox.classList.add('hidden');
                }
            },

            async fetchStatus(silent = false) {
                const webAppUrl = this.getWebAppUrl();
                if (!webAppUrl) {
                    if (!silent) {
                        const cfgPanel = document.getElementById('sync-config-panel');
                        if (cfgPanel) cfgPanel.classList.remove('hidden');
                        alert('Vui lòng nhập URL Google Apps Script Web App trước.');
                    }
                    return null;
                }

                try {
                    const sep = webAppUrl.includes('?') ? '&' : '?';
                    const res = await fetch(`${webAppUrl}${sep}action=status&t=${Date.now()}`, {
                        method: 'GET',
                        cache: 'no-store'
                    });
                    const data = await res.json();
                    if (data && data.ok && data.progress) {
                        this.applyProgressUI(data.progress, { refreshOnComplete: this.isRunning || !silent });
                        if (!silent) Utils.showToast('Đã cập nhật trạng thái đồng bộ');
                        return data.progress;
                    }
                } catch (err) {
                    if (!silent) {
                        const errBox = document.getElementById('sync-error-box');
                        if (errBox) {
                            errBox.textContent = 'Không kết nối được Apps Script Web App: ' + err.message;
                            errBox.classList.remove('hidden');
                        }
                    }
                }
                return null;
            },

            async triggerSync() {
                if (this.isRunning) return;
                const webAppUrl = this.getWebAppUrl();
                if (!webAppUrl) {
                    const cfgPanel = document.getElementById('sync-config-panel');
                    if (cfgPanel) cfgPanel.classList.remove('hidden');
                    alert('Chưa có URL Google Apps Script Web App. Vui lòng dán URL Web App (/exec) và bấm Lưu URL.');
                    return;
                }

                if (!supabaseClient) {
                    alert('Chưa khởi tạo kết nối Supabase!');
                    return;
                }

                const { data: sessionData } = await supabaseClient.auth.getSession();
                const accessToken = sessionData && sessionData.session ? sessionData.session.access_token : '';
                if (!accessToken) {
                    alert('Phiên đăng nhập Admin đã hết hạn. Vui lòng đăng nhập lại!');
                    return;
                }

                const startedMs = Date.now();
                this.setControlsLocked(true);
                this.startElapsedTimer(startedMs);
                this.applyProgressUI({
                    status: 'running',
                    stepIndex: 1,
                    totalSteps: 8,
                    progressPct: 3,
                    stepTitle: 'Đang gửi lệnh tới Google Apps Script...',
                    detail: 'Đang xác thực Admin và khởi chạy tiến trình cào giá AVAKids...',
                    startedAtMs: startedMs,
                    startedAtDisplay: new Date(startedMs).toLocaleString('vi-VN'),
                    finishedAtDisplay: '',
                    error: null
                });
                this.startPolling();

                try {
                    const res = await fetch(webAppUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                        body: JSON.stringify({
                            action: 'trigger_sync',
                            accessToken: accessToken
                        })
                    });

                    const payload = await res.json();
                    if (payload && payload.progress) {
                        this.applyProgressUI(payload.progress, { refreshOnComplete: true });
                    }
                    if (!payload || !payload.ok) {
                        throw new Error((payload && payload.error) || 'Không thể chạy đồng bộ trên Apps Script.');
                    }
                    if (payload.alreadyRunning) {
                        Utils.showToast('Đang có tiến trình chạy sẵn, tiếp tục theo dõi tiến độ...');
                    }
                } catch (err) {
                    // Nếu POST bị rớt mạng/timeout trình duyệt nhưng GAS vẫn đang chạy ngầm, hỏi lại status trước khi báo lỗi
                    const latest = await this.fetchStatus(true);
                    if (latest && latest.status === 'running') {
                        return;
                    }
                    if (latest && latest.status === 'completed') {
                        this.applyProgressUI(latest, { refreshOnComplete: true });
                        return;
                    }
                    this.applyProgressUI({
                        status: 'failed',
                        stepIndex: 0,
                        totalSteps: 8,
                        progressPct: 0,
                        stepTitle: 'Không thể kích hoạt cập nhật giá',
                        detail: 'Kiểm tra lại URL Web App (đã Deploy quyền Anyone) hoặc mạng nội bộ.',
                        startedAtDisplay: new Date(startedMs).toLocaleString('vi-VN'),
                        finishedAtDisplay: new Date().toLocaleString('vi-VN'),
                        durationSec: Number(((Date.now() - startedMs) / 1000).toFixed(1)),
                        error: err.message
                    });
                }
            }
        };

        const AdminSubTabs = {
            active: 'sync-deals',
            switchTab(tabName) {
                const map = {
                    'sync-deals': { panelId: 'admin-subtab-sync', btnId: 'adm-subtab-btn-sync' },
                    comms: { panelId: 'admin-subtab-comms', btnId: 'adm-subtab-btn-comms' },
                    designer: { panelId: 'admin-subtab-designer', btnId: 'adm-subtab-btn-designer' },
                    'order-designer': { panelId: 'admin-subtab-order-designer', btnId: 'adm-subtab-btn-order-designer' },
                    'excel-images': { panelId: 'admin-subtab-excel-images', btnId: 'adm-subtab-btn-excel-images' },
                    'inventory-flyer': { panelId: 'admin-subtab-inventory-flyer', btnId: 'adm-subtab-btn-inventory-flyer' },
                    'gift-flyer': { panelId: 'admin-subtab-gift-flyer', btnId: 'adm-subtab-btn-gift-flyer' }
                };
                const targetKey = map[tabName] ? tabName : 'sync-deals';
                this.active = targetKey;

                const activeBtnCls = 'px-4 py-2 rounded-xl text-xs md:text-sm font-bold bg-ava-pink text-white shadow-sm transition flex items-center gap-2 cursor-pointer';
                const idleBtnCls = 'px-4 py-2 rounded-xl text-xs md:text-sm font-bold text-slate-600 hover:bg-slate-100 transition flex items-center gap-2 cursor-pointer';

                Object.entries(map).forEach(([key, cfg]) => {
                    const isActive = key === targetKey;
                    const panel = document.getElementById(cfg.panelId);
                    const btn = document.getElementById(cfg.btnId);
                    if (key === 'comms' && isActive && panel) {
                        const adminBox = document.getElementById('admin-panel-box');
                        const designerPanel = document.getElementById('admin-subtab-designer');
                        if (adminBox && panel.parentElement !== adminBox) {
                            adminBox.insertBefore(panel, designerPanel || null);
                        }
                    }
                    if (panel) panel.classList.toggle('hidden', !isActive);
                    if (btn) btn.className = isActive ? activeBtnCls : idleBtnCls;
                });

                if (targetKey === 'designer' && typeof VisualDesigner !== 'undefined') {
                    VisualDesigner.init();
                } else if (targetKey === 'order-designer' && typeof OrderReceiptDesigner !== 'undefined') {
                    OrderReceiptDesigner.init();
                } else if (targetKey === 'comms' && typeof AdminDealTracker !== 'undefined' && typeof AdminDealTracker.onCommsTabActivated === 'function') {
                    AdminDealTracker.onCommsTabActivated();
                } else if (targetKey === 'excel-images' && typeof AdminExcelImageTool !== 'undefined') {
                    AdminExcelImageTool.init();
                } else if (targetKey === 'inventory-flyer' && typeof AdminInventoryFlyer !== 'undefined') {
                    AdminInventoryFlyer.init();
                } else if (targetKey === 'gift-flyer' && typeof AdminGiftFlyer !== 'undefined') {
                    AdminGiftFlyer.init();
                }
                if (typeof feather !== 'undefined') feather.replace();
            }
        };

        const AdminGiantImageZoom = {
            el: null,
            ensureEl() {
                if (this.el) return this.el;
                const div = document.createElement('div');
                div.id = 'admin-giant-image-zoom';
                div.className = 'fixed z-[9999] pointer-events-none hidden bg-white rounded-2xl border-2 border-amber-400 shadow-2xl p-3 flex flex-col items-center gap-2';
                div.style.maxWidth = '85vw';
                div.style.maxHeight = '88vh';
                div.innerHTML = `
                    <img id="admin-giant-zoom-img" src="" referrerpolicy="no-referrer" class="w-[480px] h-[480px] max-w-[80vw] max-h-[75vh] object-contain rounded-xl bg-white" alt="">
                    <div id="admin-giant-zoom-caption" class="text-xs font-extrabold text-slate-800 text-center max-w-[460px] truncate px-2"></div>
                `;
                document.body.appendChild(div);
                this.el = div;
                return div;
            },
            show(target, customSrc, customTitle) {
                const src = customSrc || target?.getAttribute('data-zoom-src') || '';
                if (!src) return;
                const title = customTitle || target?.getAttribute('data-zoom-title') || '';
                const el = this.ensureEl();
                const img = document.getElementById('admin-giant-zoom-img');
                const cap = document.getElementById('admin-giant-zoom-caption');
                if (img) img.src = src;
                if (cap) {
                    cap.textContent = title;
                    cap.classList.toggle('hidden', !title);
                }
                el.classList.remove('hidden');
                // Đặt cố định ở góc phải/giữa màn hình để ảnh bự chảng không bị cắt
                el.style.left = '50%';
                el.style.top = '50%';
                el.style.transform = 'translate(-50%, -50%)';
            },
            hide() {
                if (this.el) this.el.classList.add('hidden');
            }
        };

        const AdminExcelImageTool = {
            rawBuffer: null,
            fileName: '',
            headers: [], // [{ col: 1, letter: 'A', label: 'Mã SP' }]
            maxCol: 0,
            lastRow: 0,
            cachedProducts: null,
            isProcessing: false,

            async init() {
                this.updateCatalogStatus();
                if (window.AvakidsCatalog && typeof window.AvakidsCatalog.refresh === 'function') {
                    try {
                        await window.AvakidsCatalog.refresh(false);
                    } catch (_) {}
                }
                if (typeof DBManager !== 'undefined' && typeof DBManager.getAllProducts === 'function' && !this.cachedProducts) {
                    try {
                        this.cachedProducts = await DBManager.getAllProducts();
                    } catch (_) {
                        this.cachedProducts = [];
                    }
                }
                this.updateCatalogStatus();
                if (this.rawBuffer) this.renderPreview();
            },

            updateCatalogStatus() {
                const badge = document.getElementById('eximg-catalog-status');
                if (!badge) return;
                const catCount = (window.AvakidsCatalog && Array.isArray(window.AvakidsCatalog.items)) ? window.AvakidsCatalog.items.length : 0;
                const dealCount = (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows)) ? AdminDealTracker.rows.length : 0;
                const dbCount = Array.isArray(this.cachedProducts) ? this.cachedProducts.length : 0;
                const total = Math.max(catCount, dealCount, dbCount);
                if (total > 0) {
                    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold shrink-0';
                    badge.textContent = `✓ Sẵn sàng (${total.toLocaleString('vi-VN')} SP có dữ liệu)`;
                } else {
                    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold shrink-0';
                    badge.textContent = 'Đang tải kho ảnh web...';
                }
            },

            colNumberToLetter(num) {
                let s = '';
                let n = num;
                while (n > 0) {
                    const m = (n - 1) % 26;
                    s = String.fromCharCode(65 + m) + s;
                    n = Math.floor((n - 1) / 26);
                }
                return s || 'A';
            },

            getCellText(cell) {
                if (!cell || cell.value === null || cell.value === undefined) return '';
                const v = cell.value;
                if (typeof v === 'object') {
                    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text || '').join('').trim();
                    if (v.result !== undefined && v.result !== null) return String(v.result).trim();
                    if (v.text !== undefined && v.text !== null) return String(v.text).trim();
                    if (v instanceof Date) return v.toLocaleDateString('vi-VN');
                    return String(v).trim();
                }
                return String(v).trim();
            },

            resolveImageByMsp(mspRaw) {
                const msp = String(mspRaw || '').trim();
                if (!msp) return '';
                const noZero = msp.replace(/^0+/, '');

                const tryResolve = (code) => {
                    if (!code) return '';
                    if (window.AvakidsCatalog && typeof window.AvakidsCatalog.getImageUrl === 'function') {
                        const url = window.AvakidsCatalog.getImageUrl(code, '', '');
                        if (url && /^https?:\/\//i.test(url)) return url;
                    }
                    if (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows)) {
                        const row = AdminDealTracker.rows.find((r) => String(r.sku || '').trim() === code && /^https?:\/\//i.test(r.image_url || ''));
                        if (row) return String(row.image_url).trim();
                    }
                    if (Array.isArray(this.cachedProducts)) {
                        const prod = this.cachedProducts.find((p) => String(p.product_code || p.sku || '').trim() === code && /^https?:\/\//i.test(p.image_url || ''));
                        if (prod) return String(prod.image_url).trim();
                    }
                    return '';
                };

                return tryResolve(msp) || (noZero && noZero !== msp ? tryResolve(noZero) : '');
            },

            async onFileSelected(file) {
                if (!file) return;
                if (typeof ExcelJS === 'undefined') {
                    alert('Thư viện ExcelJS chưa sẵn sàng. Vui lòng thử lại sau vài giây.');
                    return;
                }
                this.fileName = file.name;
                document.getElementById('eximg-file-name').textContent = file.name;
                document.getElementById('eximg-result-box').classList.add('hidden');
                this.rawBuffer = await file.arrayBuffer();
                await this.reloadHeaders();
            },

            async reloadHeaders() {
                if (!this.rawBuffer) return;
                const wb = new ExcelJS.Workbook();
                await wb.xlsx.load(this.rawBuffer);
                const ws = wb.worksheets[0];
                if (!ws) {
                    alert('File Excel không có sheet nào.');
                    return;
                }

                const headerRowInput = document.getElementById('eximg-header-row');
                const headerRowNum = Math.max(1, parseInt(headerRowInput?.value || '1', 10) || 1);
                const headerRow = ws.getRow(headerRowNum);

                this.maxCol = Math.max(ws.columnCount || 0, headerRow.cellCount || 0);
                this.lastRow = ws.rowCount || 0;
                this.headers = [];

                for (let c = 1; c <= this.maxCol; c++) {
                    const txt = this.getCellText(headerRow.getCell(c));
                    const letter = this.colNumberToLetter(c);
                    this.headers.push({
                        col: c,
                        letter,
                        label: txt || `(Cột ${letter} trống)`
                    });
                }

                const mspSelect = document.getElementById('eximg-msp-col');
                const imgSelect = document.getElementById('eximg-img-col');

                mspSelect.innerHTML = this.headers.map((h) => `<option value="${h.col}">${h.letter} — ${Utils.escapeHTML(h.label)}</option>`).join('');
                mspSelect.disabled = this.headers.length === 0;

                // Tự chọn cột nghi là Mã sản phẩm
                const autoMsp = this.headers.find((h) => /^(mã\s*sp|msp|sku|mã\s*sản\s*phẩm|product[_\s]*code|mã\s*hàng|code)/i.test(h.label))
                    || this.headers.find((h) => /(mã|msp|sku|code)/i.test(h.label));
                if (autoMsp) mspSelect.value = String(autoMsp.col);

                imgSelect.innerHTML = [
                    `<option value="__NEW_END__">✨ Tự động thêm 1 cột mới (cuối bảng - Cột ${this.colNumberToLetter(this.maxCol + 1)})</option>`,
                    `<option value="__NEW_NEXT_TO_MSP__">✨ Tự động thêm 1 cột mới (ngay cạnh MSP)</option>`,
                    ...this.headers.map((h) => `<option value="${h.col}">Ghi vào cột có sẵn: ${h.letter} — ${Utils.escapeHTML(h.label)}</option>`)
                ].join('');
                imgSelect.disabled = this.headers.length === 0;

                document.getElementById('eximg-btn-export').disabled = this.headers.length === 0;
                await this.renderPreview();
            },

            async renderPreview() {
                if (!this.rawBuffer) return;
                const mspCol = parseInt(document.getElementById('eximg-msp-col')?.value || '0', 10);
                const imgChoice = document.getElementById('eximg-img-col')?.value || '__NEW_END__';
                const headerRowNum = Math.max(1, parseInt(document.getElementById('eximg-header-row')?.value || '1', 10) || 1);
                if (!mspCol) return;

                const wb = new ExcelJS.Workbook();
                await wb.xlsx.load(this.rawBuffer);
                const ws = wb.worksheets[0];
                if (!ws) return;

                const totalDataRows = Math.max(0, ws.rowCount - headerRowNum);
                let matchedTotal = 0;
                const previewRows = [];

                for (let r = headerRowNum + 1; r <= ws.rowCount; r++) {
                    const row = ws.getRow(r);
                    const msp = this.getCellText(row.getCell(mspCol));
                    if (!msp) continue;
                    const imgUrl = this.resolveImageByMsp(msp);
                    if (imgUrl) matchedTotal++;
                    if (previewRows.length < 10) {
                        const cells = [];
                        for (let c = 1; c <= Math.min(this.maxCol, 5); c++) {
                            cells.push(this.getCellText(row.getCell(c)));
                        }
                        previewRows.push({ rowNum: r, msp, imgUrl, cells });
                    }
                }

                const destLabel = imgChoice === '__NEW_END__'
                    ? `Thêm cột mới ở cuối (${this.colNumberToLetter(this.maxCol + 1)})`
                    : (imgChoice === '__NEW_NEXT_TO_MSP__' ? 'Thêm cột mới ngay cạnh MSP' : `Cột ${this.colNumberToLetter(parseInt(imgChoice, 10))}`);

                document.getElementById('eximg-summary-text').innerHTML =
                    `Sheet đầu tiên: <strong>${Utils.escapeHTML(ws.name)}</strong> · ${totalDataRows} dòng · Đích: <strong>${Utils.escapeHTML(destLabel)}</strong>`;

                const previewWrap = document.getElementById('eximg-preview-wrap');
                const thead = document.getElementById('eximg-preview-thead');
                const tbody = document.getElementById('eximg-preview-tbody');
                const matchBadge = document.getElementById('eximg-preview-match-badge');

                matchBadge.textContent = `Khớp ảnh trên web: ${matchedTotal} mã`;

                const visibleHeaders = this.headers.slice(0, 5);
                thead.innerHTML = `<tr>
                    <th class="px-3 py-2 border-b border-slate-200 w-12">Dòng</th>
                    <th class="px-3 py-2 border-b border-slate-200 w-20">Ảnh sẽ gắn</th>
                    <th class="px-3 py-2 border-b border-slate-200">MSP đã chọn</th>
                    ${visibleHeaders.map((h) => `<th class="px-3 py-2 border-b border-slate-200">${Utils.escapeHTML(h.label)}</th>`).join('')}
                </tr>`;

                tbody.innerHTML = previewRows.map((pr) => `
                    <tr>
                        <td class="px-3 py-2 text-slate-400 font-mono">${pr.rowNum}</td>
                        <td class="px-3 py-2">
                            ${pr.imgUrl
                                ? `<img src="${Utils.escapeHTML(pr.imgUrl)}" referrerpolicy="no-referrer" data-zoom-src="${Utils.escapeHTML(pr.imgUrl)}" data-zoom-title="${Utils.escapeHTML(pr.msp)}" onmouseenter="AdminGiantImageZoom.show(this)" onmouseleave="AdminGiantImageZoom.hide()" class="w-14 h-14 object-contain rounded-lg border border-slate-200 bg-white cursor-zoom-in" alt="">`
                                : `<span class="inline-block px-2 py-1 rounded bg-slate-100 text-slate-400 text-[10px] font-bold">Chưa có</span>`
                            }
                        </td>
                        <td class="px-3 py-2 font-mono font-bold text-slate-800">${Utils.escapeHTML(pr.msp)}</td>
                        ${pr.cells.map((val) => `<td class="px-3 py-2 text-slate-600 max-w-[180px] truncate">${Utils.escapeHTML(val)}</td>`).join('')}
                    </tr>
                `).join('');

                previewWrap.classList.remove('hidden');
            },

            async fetchImageAsJpegBuffer(url) {
                const res = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const blob = await res.blob();
                const bitmap = await createImageBitmap(blob);

                const size = 220;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, size, size);

                const ratio = Math.min((size - 8) / bitmap.width, (size - 8) / bitmap.height);
                const drawW = Math.round(bitmap.width * ratio);
                const drawH = Math.round(bitmap.height * ratio);
                const dx = Math.round((size - drawW) / 2);
                const dy = Math.round((size - drawH) / 2);
                ctx.drawImage(bitmap, dx, dy, drawW, drawH);
                if (typeof bitmap.close === 'function') bitmap.close();

                const jpegBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
                return await jpegBlob.arrayBuffer();
            },

            async processAndDownload() {
                if (this.isProcessing || !this.rawBuffer) return;
                const mspColOrig = parseInt(document.getElementById('eximg-msp-col')?.value || '0', 10);
                const imgChoice = document.getElementById('eximg-img-col')?.value || '__NEW_END__';
                const headerRowNum = Math.max(1, parseInt(document.getElementById('eximg-header-row')?.value || '1', 10) || 1);
                if (!mspColOrig) {
                    alert('Vui lòng chọn cột Mã sản phẩm.');
                    return;
                }

                this.isProcessing = true;
                const btn = document.getElementById('eximg-btn-export');
                const progressWrap = document.getElementById('eximg-progress-wrap');
                const progressBar = document.getElementById('eximg-progress-bar');
                const progressPct = document.getElementById('eximg-progress-pct');
                const progressLabel = document.getElementById('eximg-progress-label');
                const resultBox = document.getElementById('eximg-result-box');

                btn.disabled = true;
                progressWrap.classList.remove('hidden');
                resultBox.classList.add('hidden');

                try {
                    const wb = new ExcelJS.Workbook();
                    await wb.xlsx.load(this.rawBuffer);
                    const ws = wb.worksheets[0];

                    let targetCol = 1;
                    if (imgChoice === '__NEW_NEXT_TO_MSP__') {
                        targetCol = mspColOrig + 1;
                        ws.spliceColumns(targetCol, 0, []);
                    } else if (imgChoice === '__NEW_END__') {
                        targetCol = Math.max(ws.columnCount || 0, this.maxCol) + 1;
                    } else {
                        targetCol = parseInt(imgChoice, 10);
                    }

                    // Đặt tiêu đề cột ảnh nếu là cột mới hoặc ô tiêu đề đang trống
                    const headerRow = ws.getRow(headerRowNum);
                    const headerCell = headerRow.getCell(targetCol);
                    if (imgChoice === '__NEW_END__' || imgChoice === '__NEW_NEXT_TO_MSP__' || !this.getCellText(headerCell)) {
                        headerCell.value = 'Hình ảnh SP';
                        const refCell = headerRow.getCell(mspColOrig);
                        if (refCell && refCell.style) {
                            headerCell.style = JSON.parse(JSON.stringify(refCell.style));
                        }
                    }

                    // Căn độ rộng cột ảnh đủ bự để nhìn rõ (110px)
                    const colObj = ws.getColumn(targetCol);
                    colObj.width = Math.max(colObj.width || 0, 19);

                    // Thu thập danh sách dòng cần gắn ảnh
                    const tasks = [];
                    const missingMsps = [];
                    for (let r = headerRowNum + 1; r <= ws.rowCount; r++) {
                        const row = ws.getRow(r);
                        const msp = this.getCellText(row.getCell(mspColOrig));
                        if (!msp) continue;
                        const imgUrl = this.resolveImageByMsp(msp);
                        if (imgUrl) {
                            tasks.push({ rowNum: r, msp, imgUrl });
                        } else {
                            missingMsps.push(msp);
                        }
                    }

                    // Tải ảnh theo batch 6 luồng & cache theo URL
                    const imageIdCache = new Map();
                    const failedMsps = [];
                    let done = 0;
                    let attachedCount = 0;
                    const batchSize = 6;

                    for (let i = 0; i < tasks.length; i += batchSize) {
                        const batch = tasks.slice(i, i + batchSize);
                        await Promise.all(batch.map(async (t) => {
                            try {
                                let imageId = imageIdCache.get(t.imgUrl);
                                if (imageId === undefined) {
                                    const buf = await this.fetchImageAsJpegBuffer(t.imgUrl);
                                    imageId = wb.addImage({ buffer: buf, extension: 'jpeg' });
                                    imageIdCache.set(t.imgUrl, imageId);
                                }
                                const row = ws.getRow(t.rowNum);
                                row.height = Math.max(row.height || 0, 92);
                                ws.addImage(imageId, {
                                    tl: { col: targetCol - 1 + 0.06, row: t.rowNum - 1 + 0.06 },
                                    ext: { width: 110, height: 110 },
                                    editAs: 'oneCell'
                                });
                                attachedCount++;
                            } catch (_) {
                                failedMsps.push(t.msp);
                            } finally {
                                done++;
                                const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 100;
                                progressBar.style.width = `${pct}%`;
                                progressPct.textContent = `${pct}%`;
                                progressLabel.textContent = `Đang gắn ảnh (${done}/${tasks.length})...`;
                            }
                        }));
                    }

                    if (tasks.length === 0) {
                        progressBar.style.width = '100%';
                        progressPct.textContent = '100%';
                    }

                    const outBuffer = await wb.xlsx.writeBuffer();
                    const blob = new Blob([outBuffer], {
                        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    });
                    const baseName = (this.fileName || 'Excel').replace(/\.xlsx$/i, '');
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `${baseName}_Co_Anh.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);

                    const uniqMissing = Array.from(new Set(missingMsps));
                    const uniqFailed = Array.from(new Set(failedMsps));
                    resultBox.className = 'rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 p-3.5 text-xs space-y-1';
                    resultBox.innerHTML = `
                        <div class="font-bold">✓ Đã xuất file <span class="font-mono">${Utils.escapeHTML(baseName)}_Co_Anh.xlsx</span> thành công!</div>
                        <div>• Đã gắn ảnh thành công: <strong>${attachedCount}</strong> dòng.</div>
                        ${uniqMissing.length ? `<div>• Mã chưa có ảnh trên web (${uniqMissing.length}): <span class="font-mono text-[11px]">${Utils.escapeHTML(uniqMissing.slice(0, 20).join(', '))}${uniqMissing.length > 20 ? '...' : ''}</span></div>` : ''}
                        ${uniqFailed.length ? `<div>• Mã lỗi tải ảnh mạng/CORS (${uniqFailed.length}): <span class="font-mono text-[11px]">${Utils.escapeHTML(uniqFailed.slice(0, 20).join(', '))}${uniqFailed.length > 20 ? '...' : ''}</span></div>` : ''}
                    `;
                    resultBox.classList.remove('hidden');
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã gắn ảnh ${attachedCount} sản phẩm vào Excel!`);
                    }
                } catch (err) {
                    resultBox.className = 'rounded-xl border border-rose-200 bg-rose-50 text-rose-900 p-3.5 text-xs';
                    resultBox.textContent = 'Lỗi xử lý file Excel: ' + err.message;
                    resultBox.classList.remove('hidden');
                } finally {
                    this.isProcessing = false;
                    btn.disabled = false;
                }
            }
        };

        const AdminInventoryFlyer = {
            allRows: [],
            filterMode: 'all', // 'all' | 'shortage' | 'surplus'
            sortBy: 'none', // 'none' | 'stock' | 'checked' | 'diff'
            renderedPages: [], // [{ pageNum, dataUrl, count }]
            fileName: '',
            isRendering: false,

            async init() {
                await AdminExcelImageTool.init();
                this.updateCatalogStatus();
            },

            updateCatalogStatus() {
                const badge = document.getElementById('inv-flyer-catalog-status');
                const srcBadge = document.getElementById('eximg-catalog-status');
                if (badge && srcBadge) {
                    badge.className = srcBadge.className;
                    badge.textContent = srcBadge.textContent;
                }
            },

            normalizeHeaderKey(str) {
                return String(str || '')
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/đ/g, 'd')
                    .replace(/Đ/g, 'D')
                    .toLowerCase()
                    .replace(/\s+/g, ' ')
                    .trim();
            },

            parseNumber(val) {
                if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
                const s = String(val || '').replace(/,/g, '').trim();
                const n = Number(s);
                return Number.isFinite(n) ? n : 0;
            },

            async onFileSelected(file) {
                if (!file) return;
                if (typeof XLSX === 'undefined') {
                    alert('Thư viện SheetJS (XLSX) chưa sẵn sàng.');
                    return;
                }
                this.fileName = file.name;
                document.getElementById('inv-flyer-file-name').textContent = file.name;

                let wb;
                if (/\.csv$/i.test(file.name)) {
                    const text = await file.text();
                    wb = XLSX.read(text, { type: 'string', raw: false });
                } else {
                    const buf = await file.arrayBuffer();
                    wb = XLSX.read(buf, { type: 'array', raw: false });
                }

                const firstSheet = wb.SheetNames[0];
                const ws = wb.Sheets[firstSheet];
                if (!ws) {
                    alert('File không có dữ liệu.');
                    return;
                }

                const rawJson = XLSX.utils.sheet_to_json(ws, { defval: '' });
                if (!rawJson.length) {
                    alert('Sheet đầu tiên không có dòng dữ liệu nào.');
                    return;
                }

                const keys = Object.keys(rawJson[0]);
                const findKey = (patterns, fallbackIdx) => {
                    for (const p of patterns) {
                        const hit = keys.find((k) => p.test(this.normalizeHeaderKey(k)));
                        if (hit) return hit;
                    }
                    return keys[fallbackIdx] || '';
                };

                const kMsp = findKey([/^ma san pham$/, /^ma sp$/, /^msp$/, /^sku$/, /ma.*sp|sku/], 0);
                const kName = findKey([/^ten san pham$/, /^ten sp$/, /ten/], 1);
                const kStatus = findKey([/^trang thai ton$/, /^trang thai$/, /trang thai/], 2);
                const kStock = findKey([/^so luong ton$/, /^sl ton$/, /ton$/], 3);
                const kChecked = findKey([/^so luong kiem$/, /^sl kiem$/, /kiem$/], 4);
                const kDiff = findKey([/^chenh lech/, /chenh lech/], 5);

                this.allRows = rawJson
                    .map((r) => {
                        const msp = String(r[kMsp] || '').trim();
                        if (!msp) return null;
                        const stock = this.parseNumber(r[kStock]);
                        const checked = this.parseNumber(r[kChecked]);
                        const diff = kDiff && r[kDiff] !== '' ? this.parseNumber(r[kDiff]) : (stock - checked);
                        return {
                            msp,
                            name: String(r[kName] || '').trim() || `Sản phẩm ${msp}`,
                            status: String(r[kStatus] || '').trim() || 'Mới',
                            stock,
                            checked,
                            diff
                        };
                    })
                    .filter(Boolean);

                this.setFilter('all', false);
                document.getElementById('inv-flyer-btn-render').disabled = this.allRows.length === 0;
                await this.renderAllPages();
            },

            getFilteredRows() {
                let list = this.allRows;
                if (this.filterMode === 'shortage') list = list.filter((r) => r.diff > 0);
                else if (this.filterMode === 'surplus') list = list.filter((r) => r.diff < 0);
                else list = [...list];

                if (this.sortBy === 'stock') {
                    list.sort((a, b) => b.stock - a.stock);
                } else if (this.sortBy === 'checked') {
                    list.sort((a, b) => b.checked - a.checked);
                } else if (this.sortBy === 'diff') {
                    list.sort((a, b) => (Math.abs(b.diff) - Math.abs(a.diff)) || (b.diff - a.diff));
                }
                return list;
            },

            toggleSort(field, checked) {
                this.sortBy = checked ? field : 'none';
                ['stock', 'checked', 'diff'].forEach((f) => {
                    const cb = document.getElementById(`inv-sort-${f}`);
                    if (cb) cb.checked = (this.sortBy === f);
                });
                if (this.allRows.length > 0) {
                    this.renderAllPages();
                }
            },

            setFilter(mode, shouldRender = true) {
                this.filterMode = mode;
                const activeCls = 'px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white shadow-sm transition cursor-pointer';
                const idleCls = 'px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer';
                document.getElementById('inv-filter-all').className = mode === 'all' ? activeCls : idleCls;
                document.getElementById('inv-filter-shortage').className = mode === 'shortage' ? activeCls : idleCls;
                document.getElementById('inv-filter-surplus').className = mode === 'surplus' ? activeCls : idleCls;

                const total = this.allRows.length;
                const shortage = this.allRows.filter((r) => r.diff > 0).length;
                const surplus = this.allRows.filter((r) => r.diff < 0).length;
                const shown = this.getFilteredRows().length;
                const pages = Math.max(1, Math.ceil(shown / 12));
                document.getElementById('inv-flyer-stats').innerHTML =
                    `Tổng: <strong>${total}</strong> SP · Thiếu: <strong class="text-rose-600">${shortage}</strong> · Thừa: <strong class="text-sky-600">${surplus}</strong> · Đang hiện: <strong>${shown}</strong> (${pages} ảnh)`;

                if (shouldRender && this.allRows.length > 0) {
                    this.renderAllPages();
                }
            },

            async loadImageBitmap(url, cache) {
                if (!url) return null;
                if (cache.has(url)) return cache.get(url);
                try {
                    const res = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' });
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    const blob = await res.blob();
                    const bmp = await createImageBitmap(blob);
                    cache.set(url, bmp);
                    return bmp;
                } catch (_) {
                    cache.set(url, null);
                    return null;
                }
            },

            drawRoundRect(ctx, x, y, w, h, r) {
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + w - r, y);
                ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                ctx.lineTo(x + w, y + h - r);
                ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                ctx.lineTo(x + r, y + h);
                ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
            },

            wrapTextLines(ctx, text, maxWidth, maxLines) {
                const words = String(text || '').split(/\s+/).filter(Boolean);
                const lines = [];
                let current = '';
                for (let i = 0; i < words.length; i++) {
                    const test = current ? `${current} ${words[i]}` : words[i];
                    if (ctx.measureText(test).width <= maxWidth) {
                        current = test;
                    } else {
                        if (current) lines.push(current);
                        current = words[i];
                        if (lines.length === maxLines - 1) {
                            // Ghép phần còn lại và cắt dấu ...
                            let rest = [current, ...words.slice(i + 1)].join(' ');
                            while (rest.length > 3 && ctx.measureText(rest + '...').width > maxWidth) {
                                rest = rest.slice(0, -1);
                            }
                            lines.push(rest + (rest.length < [current, ...words.slice(i + 1)].join(' ').length ? '...' : ''));
                            return lines;
                        }
                    }
                }
                if (current && lines.length < maxLines) lines.push(current);
                return lines;
            },

            async renderAllPages() {
                if (this.isRendering) return;
                const rows = this.getFilteredRows();
                const container = document.getElementById('inv-flyer-pages-container');
                const btnZip = document.getElementById('inv-flyer-btn-zip');
                const progressWrap = document.getElementById('inv-flyer-progress-wrap');
                const progressBar = document.getElementById('inv-flyer-progress-bar');
                const progressPct = document.getElementById('inv-flyer-progress-pct');
                const progressLabel = document.getElementById('inv-flyer-progress-label');

                if (!rows.length) {
                    container.innerHTML = `<div class="col-span-full text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">Không có sản phẩm nào trong bộ lọc này.</div>`;
                    btnZip.disabled = true;
                    return;
                }

                this.isRendering = true;
                this.renderedPages = [];
                btnZip.disabled = true;
                progressWrap.classList.remove('hidden');
                container.innerHTML = '';

                try {
                    // Tải trước ảnh sản phẩm theo batch 8
                    const imgCache = new Map();
                    const urls = rows.map((r) => AdminExcelImageTool.resolveImageByMsp(r.msp));
                    const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
                    let loaded = 0;

                    for (let i = 0; i < uniqueUrls.length; i += 8) {
                        const batch = uniqueUrls.slice(i, i + 8);
                        await Promise.all(batch.map(async (u) => {
                            await this.loadImageBitmap(u, imgCache);
                            loaded++;
                            const pct = Math.round((loaded / Math.max(1, uniqueUrls.length)) * 75);
                            progressBar.style.width = `${pct}%`;
                            progressPct.textContent = `${pct}%`;
                            progressLabel.textContent = `Đang tải ảnh sản phẩm (${loaded}/${uniqueUrls.length})...`;
                        }));
                    }

                    const pageSize = 12; // 3x4
                    const totalPages = Math.ceil(rows.length / pageSize);
                    const filterLabel = this.filterMode === 'shortage'
                        ? 'Hàng Thiếu'
                        : (this.filterMode === 'surplus' ? 'Hàng Thừa' : 'Tất cả');

                    for (let p = 0; p < totalPages; p++) {
                        const slice = rows.slice(p * pageSize, (p + 1) * pageSize);
                        const canvas = document.createElement('canvas');
                        canvas.width = 1200;
                        canvas.height = 1780;
                        const ctx = canvas.getContext('2d');

                        // Nền tổng thể
                        ctx.fillStyle = '#F1F5F9';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);

                        // Header Banner
                        const grad = ctx.createLinearGradient(0, 0, canvas.width, 140);
                        grad.addColorStop(0, '#1E1B4B');
                        grad.addColorStop(0.55, '#4338CA');
                        grad.addColorStop(1, '#BE185D');
                        ctx.fillStyle = grad;
                        ctx.fillRect(0, 0, canvas.width, 144);

                        ctx.fillStyle = '#FFFFFF';
                        ctx.font = '900 48px Inter, Arial, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText('CHÊNH LỆCH KIỂM KÊ', canvas.width / 2, 74);

                        ctx.fillStyle = '#E0E7FF';
                        ctx.font = '700 22px Inter, Arial, sans-serif';
                        const dateStr = new Date().toLocaleDateString('vi-VN');
                        ctx.fillText(`Trang ${p + 1}/${totalPages}  ·  ${filterLabel}  ·  ${slice.length} sản phẩm  ·  ${dateStr}`, canvas.width / 2, 114);

                        // Lưới 3x4
                        const cols = 3;
                        const padX = 28;
                        const padTop = 168;
                        const gapX = 20;
                        const gapY = 20;
                        const cardW = Math.floor((canvas.width - padX * 2 - gapX * (cols - 1)) / cols); // ~368
                        const cardH = 382;

                        slice.forEach((item, idx) => {
                            const col = idx % cols;
                            const row = Math.floor(idx / cols);
                            const x = padX + col * (cardW + gapX);
                            const y = padTop + row * (cardH + gapY);

                            // Khung thẻ
                            ctx.save();
                            this.drawRoundRect(ctx, x, y, cardW, cardH, 18);
                            ctx.fillStyle = '#FFFFFF';
                            ctx.fill();
                            ctx.lineWidth = 2;
                            ctx.strokeStyle = item.diff > 0 ? '#FECDD3' : (item.diff < 0 ? '#BAE6FD' : '#E2E8F0');
                            ctx.stroke();
                            ctx.restore();

                            // Badge MSP (trên trái)
                            ctx.fillStyle = '#F1F5F9';
                            this.drawRoundRect(ctx, x + 12, y + 12, 185, 28, 8);
                            ctx.fill();
                            ctx.fillStyle = '#0F172A';
                            ctx.font = '700 15px Consolas, monospace';
                            ctx.textAlign = 'left';
                            ctx.fillText(item.msp.slice(0, 16), x + 20, y + 31);

                            // Badge Trạng thái tồn (trên phải)
                            const isNew = /mới|moi/i.test(item.status);
                            ctx.fillStyle = isNew ? '#DCFCE7' : '#FEF3C7';
                            this.drawRoundRect(ctx, x + cardW - 116, y + 12, 104, 28, 8);
                            ctx.fill();
                            ctx.fillStyle = isNew ? '#166534' : '#92400E';
                            ctx.font = '700 14px Inter, Arial, sans-serif';
                            ctx.textAlign = 'center';
                            ctx.fillText(item.status.slice(0, 12), x + cardW - 64, y + 31);

                            // Hình ảnh sản phẩm
                            const imgBoxX = x + (cardW - 164) / 2;
                            const imgBoxY = y + 48;
                            const url = AdminExcelImageTool.resolveImageByMsp(item.msp);
                            const bmp = url ? imgCache.get(url) : null;
                            if (bmp) {
                                const ratio = Math.min(160 / bmp.width, 160 / bmp.height);
                                const dw = bmp.width * ratio;
                                const dh = bmp.height * ratio;
                                ctx.drawImage(bmp, imgBoxX + (164 - dw) / 2, imgBoxY + (160 - dh) / 2, dw, dh);
                            } else {
                                ctx.fillStyle = '#F8FAFC';
                                this.drawRoundRect(ctx, imgBoxX + 12, imgBoxY + 10, 140, 140, 12);
                                ctx.fill();
                                ctx.fillStyle = '#94A3B8';
                                ctx.font = '700 14px Inter, Arial, sans-serif';
                                ctx.textAlign = 'center';
                                ctx.fillText('Chưa có ảnh', x + cardW / 2, imgBoxY + 86);
                            }

                            // Tên sản phẩm (2 dòng)
                            ctx.fillStyle = '#0F172A';
                            ctx.font = '700 16px Inter, Arial, sans-serif';
                            ctx.textAlign = 'center';
                            const lines = this.wrapTextLines(ctx, item.name, cardW - 28, 2);
                            lines.forEach((ln, li) => {
                                ctx.fillText(ln, x + cardW / 2, y + 234 + li * 21);
                            });

                            // Đường kẻ ngăn cách số liệu
                            ctx.strokeStyle = '#F1F5F9';
                            ctx.lineWidth = 1.5;
                            ctx.beginPath();
                            ctx.moveTo(x + 14, y + 276);
                            ctx.lineTo(x + cardW - 14, y + 276);
                            ctx.stroke();

                            // 3 ô số liệu: SL TỒN | SL KIỂM | CHÊNH LỆCH
                            const metricY = y + 286;
                            const col1W = 92;
                            const col2W = 92;
                            const col3W = cardW - 24 - col1W - col2W - 12;

                            // SL Tồn
                            ctx.fillStyle = '#F8FAFC';
                            this.drawRoundRect(ctx, x + 12, metricY, col1W, 78, 10);
                            ctx.fill();
                            ctx.fillStyle = '#64748B';
                            ctx.font = '700 12px Inter, Arial, sans-serif';
                            ctx.textAlign = 'center';
                            ctx.fillText('SL TỒN', x + 12 + col1W / 2, metricY + 24);
                            ctx.fillStyle = '#0F172A';
                            ctx.font = '900 28px Inter, Arial, sans-serif';
                            ctx.fillText(String(item.stock), x + 12 + col1W / 2, metricY + 60);

                            // SL Kiểm
                            const c2X = x + 12 + col1W + 6;
                            ctx.fillStyle = '#F8FAFC';
                            this.drawRoundRect(ctx, c2X, metricY, col2W, 78, 10);
                            ctx.fill();
                            ctx.fillStyle = '#64748B';
                            ctx.font = '700 12px Inter, Arial, sans-serif';
                            ctx.fillText('SL KIỂM', c2X + col2W / 2, metricY + 24);
                            ctx.fillStyle = '#0F172A';
                            ctx.font = '900 28px Inter, Arial, sans-serif';
                            ctx.fillText(String(item.checked), c2X + col2W / 2, metricY + 60);

                            // Chênh lệch (Số âm = Thừa, Số dương = Thiếu)
                            const c3X = c2X + col2W + 6;
                            const isShortage = item.diff > 0;
                            const isSurplus = item.diff < 0;
                            ctx.fillStyle = isShortage ? '#FFE4E6' : (isSurplus ? '#E0F2FE' : '#F1F5F9');
                            this.drawRoundRect(ctx, c3X, metricY, col3W, 78, 10);
                            ctx.fill();

                            ctx.fillStyle = isShortage ? '#BE123C' : (isSurplus ? '#0369A1' : '#475569');
                            ctx.font = '800 13px Inter, Arial, sans-serif';
                            ctx.fillText(isShortage ? 'THIẾU' : (isSurplus ? 'THỪA' : 'ĐỦ'), c3X + col3W / 2, metricY + 24);

                            ctx.font = '900 28px Inter, Arial, sans-serif';
                            const diffText = isShortage ? `${item.diff}` : (isSurplus ? `${Math.abs(item.diff)}` : '0');
                            ctx.fillText(diffText, c3X + col3W / 2, metricY + 60);
                        });

                        const dataUrl = canvas.toDataURL('image/png');
                        this.renderedPages.push({ pageNum: p + 1, dataUrl, count: slice.length });

                        const cardEl = document.createElement('div');
                        cardEl.className = 'rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col';
                        cardEl.innerHTML = `
                            <div class="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                                <span class="text-xs font-extrabold text-slate-800">Trang ${p + 1}/${totalPages} (${slice.length} SP)</span>
                                <button type="button" onclick="AdminInventoryFlyer.downloadPage(${p})" class="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                                    <span>Tải ảnh PNG</span>
                                </button>
                            </div>
                            <div class="p-2 bg-slate-100 flex justify-center">
                                <img src="${dataUrl}" class="w-full h-auto rounded-lg border border-slate-200" alt="Trang ${p + 1}">
                            </div>
                        `;
                        container.appendChild(cardEl);

                        const pct = 75 + Math.round(((p + 1) / totalPages) * 25);
                        progressBar.style.width = `${pct}%`;
                        progressPct.textContent = `${pct}%`;
                        progressLabel.textContent = `Đang vẽ ảnh trang ${p + 1}/${totalPages}...`;
                    }

                    // Giải phóng ImageBitmap
                    imgCache.forEach((bmp) => { if (bmp && typeof bmp.close === 'function') bmp.close(); });
                    btnZip.disabled = this.renderedPages.length === 0;
                    progressLabel.textContent = `Hoàn tất ${totalPages} ảnh (lưới 3×4)!`;
                } finally {
                    this.isRendering = false;
                }
            },

            downloadPage(idx) {
                const pg = this.renderedPages[idx];
                if (!pg) return;
                const a = document.createElement('a');
                a.href = pg.dataUrl;
                a.download = `CHENH_LECH_KIEM_KE_Trang_${pg.pageNum}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            },

            async downloadAllZip() {
                if (!this.renderedPages.length) return;
                if (typeof JSZip === 'undefined') {
                    alert('Thư viện JSZip chưa sẵn sàng.');
                    return;
                }
                const zip = new JSZip();
                this.renderedPages.forEach((pg) => {
                    const base64 = pg.dataUrl.split(',')[1];
                    zip.file(`CHENH_LECH_KIEM_KE_Trang_${String(pg.pageNum).padStart(2, '0')}.png`, base64, { base64: true });
                });
                const blob = await zip.generateAsync({ type: 'blob' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `CHENH_LECH_KIEM_KE_${new Date().toISOString().slice(0, 10)}.zip`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(a.href);
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(`Đã tải xuống ${this.renderedPages.length} ảnh kiểm kê (.ZIP)!`);
                }
            }
        };

        const AdminGiftFlyer = {
            giftMap: new Map(), // product_code -> { product_code, gift_name, image_url, sample_parent_sku, sample_parent_name, promo_title }
            giftList: [],
            subMode: 'excel', // 'excel' | 'catalog'
            catalogStatusFilter: 'active', // 'active' | 'all'
            allRows: [],
            billFilter: 'all', // 'all' | '__NO_BILL__' | '__HAS_IMG__' | '__NO_IMG__' | 'BILL ...'
            sortStockDesc: false,
            renderedPages: [],
            fileName: '',
            isRendering: false,
            loadedGiftCatalog: false,
            expandedGiftCodes: new Set(),

            async init() {
                await AdminExcelImageTool.init();
                const ok = await this.loadGiftCatalog();
                if (ok) this.updateCatalogStatus();
                if (this.allRows.length > 0) {
                    this.renderBillFilterButtons();
                }
                if (this.subMode === 'catalog') {
                    this.renderGiftCatalogList();
                }
            },

            switchSubMode(mode) {
                this.subMode = mode === 'catalog' ? 'catalog' : 'excel';
                const excelWrap = document.getElementById('gift-mode-excel-wrap');
                const catalogWrap = document.getElementById('gift-mode-catalog-wrap');
                const btnExcel = document.getElementById('gift-tab-btn-excel');
                const btnCatalog = document.getElementById('gift-tab-btn-catalog');

                const activeCls = 'px-3 py-1.5 rounded-lg bg-white text-amber-700 shadow-sm cursor-pointer';
                const idleCls = 'px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer';

                if (excelWrap) excelWrap.classList.toggle('hidden', this.subMode !== 'excel');
                if (catalogWrap) catalogWrap.classList.toggle('hidden', this.subMode !== 'catalog');
                if (btnExcel) btnExcel.className = this.subMode === 'excel' ? activeCls : idleCls;
                if (btnCatalog) btnCatalog.className = this.subMode === 'catalog' ? activeCls : idleCls;

                if (this.subMode === 'catalog') {
                    this.renderGiftCatalogList();
                }
            },

            async sendToBuyGetPrint(giftName, parentName, promoTitle) {
                const buyLabel = parentName || 'Sản phẩm áp dụng';
                const dkLabel = String(promoTitle || '').replace(/:$/, '').trim();
                await DBManager.addProduct({
                    name: buyLabel,
                    price: '0',
                    originalPrice: '',
                    promo: String(giftName || '').trim(),
                    dk: dkLabel,
                    date: '',
                    quantity: 1
                });
                await ProductController.loadProducts();
                if (window.HomeCommsManager && HomeCommsManager.isOpen) HomeCommsManager.close();
                App.switchView('user');
                if (window.SvgPopupStudio) SvgPopupStudio.setKind('muatang');
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast('Đã đẩy sang mục In Mua gì tặng gì!');
                }
            },

            async refreshGiftCatalog() {
                await this.loadGiftCatalog(true);
                this.updateCatalogStatus();
                this.renderGiftCatalogList();
            },

            async loadGiftCatalog(force = false) {
                if (this.loadedGiftCatalog && !force) return true;
                try {
                    const url = `${SUPABASE_URL}/rest/v1/gift_catalog?select=product_code,gift_name,image_url,sample_parent_sku,sample_parent_name,promo_title,updated_at&order=gift_name.asc&limit=5000`;
                    const res = await fetch(url, {
                        headers: {
                            apikey: SUPABASE_ANON_KEY,
                            Authorization: `Bearer ${SUPABASE_ANON_KEY}`
                        }
                    });
                    if (!res.ok) {
                        this.updateCatalogStatus('Chưa có bảng gift_catalog (cần chạy SQL & đồng bộ)');
                        return false;
                    }
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        this.giftMap.clear();
                        this.giftList = [];
                        data.forEach((row) => {
                            const code = String(row.product_code || '').trim();
                            if (code) {
                                const item = {
                                    product_code: code,
                                    gift_name: String(row.gift_name || '').trim(),
                                    image_url: String(row.image_url || '').trim(),
                                    sample_parent_sku: String(row.sample_parent_sku || '').trim(),
                                    sample_parent_name: String(row.sample_parent_name || '').trim(),
                                    promo_title: String(row.promo_title || '').trim(),
                                    updated_at: String(row.updated_at || '').trim()
                                };
                                this.giftMap.set(code, item);
                                this.giftList.push(item);
                            }
                        });
                        this.loadedGiftCatalog = true;
                        const btnCatalog = document.getElementById('gift-tab-btn-catalog');
                        if (btnCatalog) btnCatalog.textContent = `Kho quà Web (${this.giftList.length})`;
                        return true;
                    }
                } catch (_) {}
                return false;
            },

            setCatalogStatusFilter(mode) {
                this.catalogStatusFilter = mode === 'all' ? 'all' : 'active';
                const btnAct = document.getElementById('gift-cat-filter-active');
                const btnAll = document.getElementById('gift-cat-filter-all');
                const onCls = 'px-2.5 py-1 rounded-lg bg-white text-emerald-700 shadow-sm cursor-pointer';
                const offCls = 'px-2.5 py-1 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer';
                if (btnAct) btnAct.className = this.catalogStatusFilter === 'active' ? onCls : offCls;
                if (btnAll) btnAll.className = this.catalogStatusFilter === 'all' ? onCls : offCls;
                this.renderGiftCatalogList();
            },

            findParentProductsForGift(gift) {
                const liveResults = [];
                const seen = new Set();
                const addLive = (sku, name, price, promo) => {
                    const s = String(sku || '').trim();
                    const n = String(name || '').trim();
                    if (!s && !n) return;
                    const key = s || n;
                    if (seen.has(key)) return;
                    seen.add(key);
                    liveResults.push({ sku: s, name: n, price: Number(price || 0), promo: String(promo || '').trim() });
                };

                const gNameNorm = AdminInventoryFlyer.normalizeHeaderKey(gift.gift_name);
                const pool = [];
                if (window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function') {
                    const catItems = window.AvakidsCatalog.getItems() || [];
                    catItems.forEach((p) => {
                        pool.push({
                            sku: p.product_code || p.sku,
                            name: p.product_name || p.name,
                            price: p.sale_price,
                            promo: p.promo_text
                        });
                    });
                }
                if (pool.length === 0 && typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows) && AdminDealTracker.rows.length > 0) {
                    AdminDealTracker.rows.forEach((r) => {
                        pool.push({
                            sku: r.sku,
                            name: r.product_name,
                            price: r.current_price,
                            promo: r.promo_text
                        });
                    });
                }

                if (gNameNorm && pool.length > 0) {
                    pool.forEach((p) => {
                        if (!p.promo || p.promo === 'Không có') return;
                        const pNorm = AdminInventoryFlyer.normalizeHeaderKey(p.promo);
                        if (pNorm.includes(gNameNorm)) {
                            addLive(p.sku, p.name, p.price, p.promo);
                        }
                    });
                }

                const isActiveToday = liveResults.length > 0;
                const fallbackParents = (!isActiveToday && (gift.sample_parent_sku || gift.sample_parent_name))
                    ? [{ sku: gift.sample_parent_sku, name: gift.sample_parent_name, price: 0, promo: gift.promo_title }]
                    : [];

                return {
                    isActiveToday,
                    parents: isActiveToday ? liveResults : fallbackParents
                };
            },

            toggleExpandGift(code) {
                if (this.expandedGiftCodes.has(code)) this.expandedGiftCodes.delete(code);
                else this.expandedGiftCodes.add(code);
                this.renderGiftCatalogList();
            },

            renderGiftCatalogList() {
                const tbody = document.getElementById('gift-catalog-tbody');
                const countEl = document.getElementById('gift-catalog-list-count');
                if (!tbody) return;

                const q = AdminInventoryFlyer.normalizeHeaderKey(document.getElementById('gift-catalog-search')?.value || '');
                const rowsWithParents = this.giftList.map((g) => {
                    const res = this.findParentProductsForGift(g);
                    return { gift: g, isActiveToday: res.isActiveToday, parents: res.parents };
                });

                const byStatus = this.catalogStatusFilter === 'active'
                    ? rowsWithParents.filter((x) => x.isActiveToday)
                    : rowsWithParents;

                const filtered = q ? byStatus.filter(({ gift, parents }) => {
                    const hay = AdminInventoryFlyer.normalizeHeaderKey(
                        `${gift.product_code} ${gift.gift_name} ${gift.promo_title} ${parents.map((p) => `${p.sku} ${p.name}`).join(' ')}`
                    );
                    return hay.includes(q);
                }) : byStatus;

                const activeCount = rowsWithParents.filter((x) => x.isActiveToday).length;
                const btnAct = document.getElementById('gift-cat-filter-active');
                const btnAll = document.getElementById('gift-cat-filter-all');
                if (btnAct) btnAct.textContent = `Đang chạy hôm nay (${activeCount})`;
                if (btnAll) btnAll.textContent = `Tất cả (${this.giftList.length})`;
                if (countEl) countEl.textContent = `${filtered.length} quà`;

                if (filtered.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">Không tìm thấy quà tặng phù hợp.</td></tr>`;
                    return;
                }

                tbody.innerHTML = filtered.map(({ gift, isActiveToday, parents }) => {
                    const isPlaceholderImg = !gift.image_url || String(gift.image_url).toLowerCase().includes('desktop150843.png');
                    const imgHtml = !isPlaceholderImg
                        ? `<img src="${Utils.escapeHTML(gift.image_url)}" referrerpolicy="no-referrer" loading="lazy" data-zoom-src="${Utils.escapeHTML(gift.image_url)}" data-zoom-title="${Utils.escapeHTML(`${gift.product_code} — ${gift.gift_name}`)}" onmouseenter="AdminGiantImageZoom.show(this)" onmouseleave="AdminGiantImageZoom.hide()" class="w-16 h-16 object-contain rounded-xl border border-slate-200 bg-white mx-auto cursor-zoom-in hover:border-amber-400 transition" alt="">`
                        : `<div class="w-16 h-16 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex flex-col items-center justify-center text-[9.5px] font-bold mx-auto text-center leading-tight px-1">Chưa có ảnh thật</div>`;

                    const statusBadge = isActiveToday
                        ? `<span class="inline-block px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold mb-1.5 mr-1">● Đang chạy hôm nay</span>`
                        : `<span class="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-500 text-[10.5px] font-bold mb-1.5 mr-1">○ Đã hết hạn trên web (lưu ảnh cũ)</span>`;
                    const condHtml = statusBadge + (gift.promo_title
                        ? `<div class="inline-block px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold mb-1.5">${Utils.escapeHTML(gift.promo_title)}</div>`
                        : '');

                    const isExpanded = this.expandedGiftCodes.has(gift.product_code);
                    const maxShow = 4;
                    const shownParents = isExpanded ? parents : parents.slice(0, maxShow);
                    const hiddenCount = parents.length - maxShow;
                    const safeCodeArg = JSON.stringify(gift.product_code).replace(/"/g, '&quot;');
                    const parentsHtml = shownParents.length > 0
                        ? `<ul class="space-y-1">
                            ${shownParents.map((p) => `
                                <li class="text-xs text-slate-700 flex flex-wrap items-center gap-1.5">
                                    <span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${Utils.escapeHTML(p.sku)}</span>
                                    <span class="font-semibold">${Utils.escapeHTML(p.name)}</span>
                                    ${p.price > 0 ? `<span class="text-rose-600 font-bold">(${Number(p.price).toLocaleString('vi-VN')}đ)</span>` : ''}
                                </li>
                            `).join('')}
                            ${hiddenCount > 0 ? `<li><button type="button" onclick="AdminGiftFlyer.toggleExpandGift(${safeCodeArg})" class="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-bold cursor-pointer transition">${isExpanded ? '▴ Thu gọn danh sách' : `▾ + Xem thêm ${hiddenCount} sản phẩm khác cũng tặng quà này`}</button></li>` : ''}
                           </ul>`
                        : `<span class="text-slate-400 italic">Chưa rõ sản phẩm áp dụng</span>`;

                    const firstParentName = parents[0] ? parents[0].name : '';
                    return `
                        <tr class="hover:bg-amber-50/30 transition">
                            <td class="px-3.5 py-2.5 align-top">${imgHtml}</td>
                            <td class="px-3.5 py-2.5 align-top space-y-1">
                                <div class="font-mono text-[11px] font-bold text-slate-500">${Utils.escapeHTML(gift.product_code)}</div>
                                <div class="font-bold text-slate-900">${Utils.escapeHTML(gift.gift_name)}</div>
                                <button type="button" onclick="AdminGiftFlyer.sendToBuyGetPrint(${JSON.stringify(gift.gift_name).replace(/"/g, '&quot;')}, ${JSON.stringify(firstParentName).replace(/"/g, '&quot;')}, ${JSON.stringify(gift.promo_title || '').replace(/"/g, '&quot;')})" class="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-[#E60067] text-[#E60067] hover:text-white border border-pink-200 text-[11px] font-extrabold transition cursor-pointer">
                                    + Đẩy sang In Mua gì tặng gì
                                </button>
                            </td>
                            <td class="px-3.5 py-2.5 align-top">
                                ${condHtml}
                                ${parentsHtml}
                            </td>
                        </tr>
                    `;
                }).join('');
            },

            updateCatalogStatus(customMsg) {
                const badge = document.getElementById('gift-flyer-catalog-status');
                if (!badge) return;
                if (customMsg) {
                    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold shrink-0';
                    badge.textContent = customMsg;
                    return;
                }
                if (this.giftMap.size > 0) {
                    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold shrink-0';
                    badge.textContent = `✓ Kho quà: ${this.giftMap.size.toLocaleString('vi-VN')} mã có dữ liệu`;
                } else {
                    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold shrink-0';
                    badge.textContent = 'Kho quà trống (hãy chạy đồng bộ giá)';
                }
            },

            resolveGiftImage(msp) {
                const code = String(msp || '').trim();
                if (!code) return '';
                const hit = this.giftMap.get(code) || this.giftMap.get(code.replace(/^0+/, ''));
                if (hit && /^https?:\/\//i.test(hit.image_url || '')) return hit.image_url;
                return AdminExcelImageTool.resolveImageByMsp(code);
            },

            async onFileSelected(file) {
                if (!file) return;
                if (typeof XLSX === 'undefined') {
                    alert('Thư viện SheetJS (XLSX) chưa sẵn sàng.');
                    return;
                }
                await this.loadGiftCatalog();
                this.fileName = file.name;
                document.getElementById('gift-flyer-file-name').textContent = file.name;

                let wb;
                if (/\.csv$/i.test(file.name)) {
                    const text = await file.text();
                    wb = XLSX.read(text, { type: 'string', raw: false });
                } else {
                    const buf = await file.arrayBuffer();
                    wb = XLSX.read(buf, { type: 'array', raw: false });
                }

                const ws = wb.Sheets[wb.SheetNames[0]];
                if (!ws) {
                    alert('File không có dữ liệu.');
                    return;
                }

                // Đọc dạng mảng 2 chiều để tránh ghi đè khi 2 cột cuối cùng đều tên "TỒN CRM" / "Tồn CRM"
                const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
                if (matrix.length < 2) {
                    alert('File không có dòng dữ liệu nào.');
                    return;
                }

                const header = matrix[0].map((h) => AdminInventoryFlyer.normalizeHeaderKey(h));
                const mspIdx = header.findIndex((h) => /^(ma san pham|ma sp|msp|sku)/.test(h));
                const nameIdx = header.findIndex((h) => /^(ten san pham|ten sp)/.test(h));
                const specIdx = header.findIndex((h) => /^(qui cach|quy cach)/.test(h));

                const cMsp = mspIdx >= 0 ? mspIdx : 0;
                const cName = nameIdx >= 0 ? nameIdx : 1;
                const cSpec = specIdx >= 0 ? specIdx : 2;
                const cBill = cSpec + 1 < matrix[0].length ? cSpec + 1 : 3;
                const cStock = cBill + 1 < matrix[0].length ? cBill + 1 : 4;

                this.allRows = matrix.slice(1).map((row) => {
                    const msp = String(row[cMsp] || '').trim();
                    if (!msp) return null;
                    const name = String(row[cName] || '').trim() || `Quà tặng ${msp}`;
                    const bill = String(row[cBill] || '').trim();
                    const stock = AdminInventoryFlyer.parseNumber(row[cStock]);
                    return { msp, name, bill, stock };
                }).filter(Boolean);

                this.billFilter = 'all';
                this.renderBillFilterButtons();
                document.getElementById('gift-flyer-btn-render').disabled = this.allRows.length === 0;
                await this.renderAllPages();
            },

            renderBillFilterButtons() {
                const wrap = document.getElementById('gift-flyer-bill-filters');
                if (!wrap) return;

                const bills = [];
                let hasNoBill = false;
                this.allRows.forEach((r) => {
                    if (r.bill) {
                        if (!bills.includes(r.bill)) bills.push(r.bill);
                    } else {
                        hasNoBill = true;
                    }
                });

                const btnList = [
                    { key: 'all', label: `Tất cả (${this.allRows.length})` },
                    ...bills.map((b) => ({
                        key: b,
                        label: `${b} (${this.allRows.filter((r) => r.bill === b).length})`
                    }))
                ];
                if (hasNoBill) {
                    btnList.push({
                        key: '__NO_BILL__',
                        label: `Chưa có Bill (${this.allRows.filter((r) => !r.bill).length})`
                    });
                }
                const withImg = this.allRows.filter((r) => Boolean(this.resolveGiftImage(r.msp))).length;
                btnList.push({ key: '__HAS_IMG__', label: `Có ảnh (${withImg})` });
                btnList.push({ key: '__NO_IMG__', label: `Chưa có ảnh (${this.allRows.length - withImg})` });

                wrap.innerHTML = btnList.map((b) => {
                    const isActive = this.billFilter === b.key;
                    const cls = isActive
                        ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 text-white shadow-sm cursor-pointer'
                        : 'px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer';
                    return `<button type="button" onclick="AdminGiftFlyer.setFilter(${JSON.stringify(b.key).replace(/"/g, '&quot;')})" class="${cls}">${Utils.escapeHTML(b.label)}</button>`;
                }).join('');

                this.updateStats();
            },

            updateStats() {
                const shown = this.getFilteredRows().length;
                const pages = Math.max(1, Math.ceil(shown / 12));
                const withImg = this.allRows.filter((r) => Boolean(this.resolveGiftImage(r.msp))).length;
                document.getElementById('gift-flyer-stats').innerHTML =
                    `Tổng: <strong>${this.allRows.length}</strong> quà · Có ảnh: <strong class="text-emerald-600">${withImg}</strong> · Đang hiện: <strong>${shown}</strong> (${pages} ảnh)`;
            },

            getFilteredRows() {
                let list = this.allRows;
                if (this.billFilter === '__NO_BILL__') {
                    list = list.filter((r) => !r.bill);
                } else if (this.billFilter === '__HAS_IMG__') {
                    list = list.filter((r) => Boolean(this.resolveGiftImage(r.msp)));
                } else if (this.billFilter === '__NO_IMG__') {
                    list = list.filter((r) => !this.resolveGiftImage(r.msp));
                } else if (this.billFilter !== 'all') {
                    list = list.filter((r) => r.bill === this.billFilter);
                } else {
                    list = [...list];
                }

                if (this.sortStockDesc) {
                    list.sort((a, b) => b.stock - a.stock);
                }
                return list;
            },

            setFilter(key) {
                this.billFilter = key;
                this.renderBillFilterButtons();
                if (this.allRows.length > 0) this.renderAllPages();
            },

            toggleSortStock(checked) {
                this.sortStockDesc = Boolean(checked);
                if (this.allRows.length > 0) this.renderAllPages();
            },

            async renderAllPages() {
                if (this.isRendering) return;
                const rows = this.getFilteredRows();
                const container = document.getElementById('gift-flyer-pages-container');
                const btnZip = document.getElementById('gift-flyer-btn-zip');
                const progressWrap = document.getElementById('gift-flyer-progress-wrap');
                const progressBar = document.getElementById('gift-flyer-progress-bar');
                const progressPct = document.getElementById('gift-flyer-progress-pct');
                const progressLabel = document.getElementById('gift-flyer-progress-label');

                this.updateStats();
                if (!rows.length) {
                    container.innerHTML = `<div class="col-span-full text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">Không có quà tặng nào trong bộ lọc này.</div>`;
                    btnZip.disabled = true;
                    return;
                }

                this.isRendering = true;
                this.renderedPages = [];
                btnZip.disabled = true;
                progressWrap.classList.remove('hidden');
                container.innerHTML = '';

                try {
                    const imgCache = new Map();
                    const uniqueUrls = Array.from(new Set(rows.map((r) => this.resolveGiftImage(r.msp)).filter(Boolean)));
                    let loaded = 0;

                    for (let i = 0; i < uniqueUrls.length; i += 8) {
                        const batch = uniqueUrls.slice(i, i + 8);
                        await Promise.all(batch.map(async (u) => {
                            await AdminInventoryFlyer.loadImageBitmap(u, imgCache);
                            loaded++;
                            const pct = Math.round((loaded / Math.max(1, uniqueUrls.length)) * 75);
                            progressBar.style.width = `${pct}%`;
                            progressPct.textContent = `${pct}%`;
                            progressLabel.textContent = `Đang tải ảnh quà tặng (${loaded}/${uniqueUrls.length})...`;
                        }));
                    }

                    const pageSize = 12;
                    const totalPages = Math.ceil(rows.length / pageSize);
                    const filterLabel = this.billFilter === 'all'
                        ? 'Tất cả'
                        : (this.billFilter === '__NO_BILL__' ? 'Chưa có Bill'
                            : (this.billFilter === '__HAS_IMG__' ? 'Có ảnh'
                                : (this.billFilter === '__NO_IMG__' ? 'Chưa có ảnh' : this.billFilter)));

                    for (let p = 0; p < totalPages; p++) {
                        const slice = rows.slice(p * pageSize, (p + 1) * pageSize);
                        const canvas = document.createElement('canvas');
                        canvas.width = 1200;
                        canvas.height = 1780;
                        const ctx = canvas.getContext('2d');

                        ctx.fillStyle = '#FFFBEB';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);

                        const grad = ctx.createLinearGradient(0, 0, canvas.width, 140);
                        grad.addColorStop(0, '#B45309');
                        grad.addColorStop(0.55, '#D97706');
                        grad.addColorStop(1, '#E11D48');
                        ctx.fillStyle = grad;
                        ctx.fillRect(0, 0, canvas.width, 144);

                        ctx.fillStyle = '#FFFFFF';
                        ctx.font = '900 48px Inter, Arial, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText('QUÀ KHUYẾN MÃI', canvas.width / 2, 74);

                        ctx.fillStyle = '#FEF3C7';
                        ctx.font = '700 22px Inter, Arial, sans-serif';
                        const dateStr = new Date().toLocaleDateString('vi-VN');
                        ctx.fillText(`Trang ${p + 1}/${totalPages}  ·  ${filterLabel}  ·  ${slice.length} quà  ·  ${dateStr}`, canvas.width / 2, 114);

                        const cols = 3;
                        const padX = 28;
                        const padTop = 168;
                        const gapX = 20;
                        const gapY = 20;
                        const cardW = Math.floor((canvas.width - padX * 2 - gapX * (cols - 1)) / cols);
                        const cardH = 382;

                        slice.forEach((item, idx) => {
                            const col = idx % cols;
                            const row = Math.floor(idx / cols);
                            const x = padX + col * (cardW + gapX);
                            const y = padTop + row * (cardH + gapY);

                            ctx.save();
                            AdminInventoryFlyer.drawRoundRect(ctx, x, y, cardW, cardH, 18);
                            ctx.fillStyle = '#FFFFFF';
                            ctx.fill();
                            ctx.lineWidth = 2;
                            ctx.strokeStyle = '#FDE68A';
                            ctx.stroke();
                            ctx.restore();

                            // MSP (góc trên trái)
                            ctx.fillStyle = '#F1F5F9';
                            AdminInventoryFlyer.drawRoundRect(ctx, x + 12, y + 12, 175, 28, 8);
                            ctx.fill();
                            ctx.fillStyle = '#0F172A';
                            ctx.font = '700 15px Consolas, monospace';
                            ctx.textAlign = 'left';
                            ctx.fillText(item.msp.slice(0, 16), x + 20, y + 31);

                            // Mức Bill (góc trên phải - nếu chưa có thì ẨN)
                            if (item.bill) {
                                ctx.fillStyle = '#FEF3C7';
                                AdminInventoryFlyer.drawRoundRect(ctx, x + cardW - 148, y + 12, 136, 28, 8);
                                ctx.fill();
                                ctx.fillStyle = '#B45309';
                                ctx.font = '800 13px Inter, Arial, sans-serif';
                                ctx.textAlign = 'center';
                                ctx.fillText(item.bill.slice(0, 16), x + cardW - 80, y + 31);
                            }

                            // Hình ảnh
                            const imgBoxX = x + (cardW - 176) / 2;
                            const imgBoxY = y + 48;
                            const url = this.resolveGiftImage(item.msp);
                            const bmp = url ? imgCache.get(url) : null;
                            if (bmp) {
                                const ratio = Math.min(170 / bmp.width, 170 / bmp.height);
                                const dw = bmp.width * ratio;
                                const dh = bmp.height * ratio;
                                ctx.drawImage(bmp, imgBoxX + (176 - dw) / 2, imgBoxY + (170 - dh) / 2, dw, dh);
                            } else {
                                ctx.fillStyle = '#F8FAFC';
                                AdminInventoryFlyer.drawRoundRect(ctx, imgBoxX + 18, imgBoxY + 12, 140, 140, 12);
                                ctx.fill();
                                ctx.fillStyle = '#94A3B8';
                                ctx.font = '700 14px Inter, Arial, sans-serif';
                                ctx.textAlign = 'center';
                                ctx.fillText('Chưa có ảnh', x + cardW / 2, imgBoxY + 88);
                            }

                            // Tên quà tặng (2 dòng)
                            ctx.fillStyle = '#0F172A';
                            ctx.font = '700 16px Inter, Arial, sans-serif';
                            ctx.textAlign = 'center';
                            const lines = AdminInventoryFlyer.wrapTextLines(ctx, item.name, cardW - 28, 2);
                            lines.forEach((ln, li) => {
                                ctx.fillText(ln, x + cardW / 2, y + 246 + li * 21);
                            });

                            // Đáy thẻ: Số lượng tồn
                            const footerY = y + 298;
                            ctx.fillStyle = '#FFF7ED';
                            AdminInventoryFlyer.drawRoundRect(ctx, x + 16, footerY, cardW - 32, 64, 12);
                            ctx.fill();
                            ctx.fillStyle = '#C2410C';
                            ctx.font = '900 24px Inter, Arial, sans-serif';
                            ctx.textAlign = 'center';
                            ctx.fillText(`SL TỒN: ${item.stock}`, x + cardW / 2, footerY + 41);
                        });

                        const dataUrl = canvas.toDataURL('image/png');
                        this.renderedPages.push({ pageNum: p + 1, dataUrl, count: slice.length });

                        const cardEl = document.createElement('div');
                        cardEl.className = 'rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col';
                        cardEl.innerHTML = `
                            <div class="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                                <span class="text-xs font-extrabold text-slate-800">Trang ${p + 1}/${totalPages} (${slice.length} quà)</span>
                                <button type="button" onclick="AdminGiftFlyer.downloadPage(${p})" class="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer">
                                    Tải ảnh PNG
                                </button>
                            </div>
                            <div class="p-2 bg-slate-100 flex justify-center">
                                <img src="${dataUrl}" class="w-full h-auto rounded-lg border border-slate-200" alt="Quà KM Trang ${p + 1}">
                            </div>
                        `;
                        container.appendChild(cardEl);

                        const pct = 75 + Math.round(((p + 1) / totalPages) * 25);
                        progressBar.style.width = `${pct}%`;
                        progressPct.textContent = `${pct}%`;
                        progressLabel.textContent = `Đang vẽ trang ${p + 1}/${totalPages}...`;
                    }

                    imgCache.forEach((bmp) => { if (bmp && typeof bmp.close === 'function') bmp.close(); });
                    btnZip.disabled = this.renderedPages.length === 0;
                    progressLabel.textContent = `Hoàn tất ${totalPages} ảnh Quà Khuyến Mãi (3×4)!`;
                } finally {
                    this.isRendering = false;
                }
            },

            downloadPage(idx) {
                const pg = this.renderedPages[idx];
                if (!pg) return;
                const a = document.createElement('a');
                a.href = pg.dataUrl;
                a.download = `QUA_KHUYEN_MAI_Trang_${pg.pageNum}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            },

            async downloadAllZip() {
                if (!this.renderedPages.length) return;
                if (typeof JSZip === 'undefined') {
                    alert('Thư viện JSZip chưa sẵn sàng.');
                    return;
                }
                const zip = new JSZip();
                this.renderedPages.forEach((pg) => {
                    const base64 = pg.dataUrl.split(',')[1];
                    zip.file(`QUA_KHUYEN_MAI_Trang_${String(pg.pageNum).padStart(2, '0')}.png`, base64, { base64: true });
                });
                const blob = await zip.generateAsync({ type: 'blob' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `QUA_KHUYEN_MAI_${new Date().toISOString().slice(0, 10)}.zip`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(a.href);
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(`Đã tải xuống ${this.renderedPages.length} ảnh Quà Khuyến Mãi (.ZIP)!`);
                }
            }
        };

        const FlyerThemeUtils = {
            HEADER_STYLES: ['shock2026', 'flash_lightning', 'festival_bunting', 'supermarket_ticket', 'vip_gold', 'classic', 'tet_xuan'],
            normalizeHeaderStyle(val) {
                return this.HEADER_STYLES.includes(val) ? val : 'shock2026';
            },
            THEMES: {
                pink: {
                    name: 'Hồng AVAKids',
                    pageBg: '#FFF5F8',
                    headerStops: ['#F02E82', '#DC1467', '#BE0E58'],
                    headerColor: '#DC1467',
                    headerShadow: 'rgba(219, 20, 103, 0.24)',
                    accentDark: '#DB1467',
                    accentText: '#BE185D',
                    subTitleColor: '#FDE047',
                    gridBorder: '#FBCFE8',
                    plusColor: '#F472B6',
                    priceColor: '#E11D48',
                    placeholderBg: '#FFF1F6',
                    footerStops: ['#FDE047', '#FACC15'],
                    footerColor: '#FACC15',
                    footerBorder: '#EAB308',
                    footerShadow: 'rgba(234, 179, 8, 0.24)',
                    footerLine1Color: '#DC2626',
                    footerLine2Color: '#0F172A',
                    textShadow: 'rgba(131, 24, 67, 0.42)',
                    textShadowStrong: 'rgba(131, 24, 67, 0.58)',
                    textStroke: 'rgba(131, 24, 67, 0.45)'
                },
                red: {
                    name: 'Đỏ Flash Sale',
                    pageBg: '#FEF2F2',
                    headerStops: ['#EF4444', '#DC2626', '#991B1B'],
                    headerColor: '#DC2626',
                    headerShadow: 'rgba(220, 38, 38, 0.24)',
                    accentDark: '#B91C1C',
                    accentText: '#991B1B',
                    subTitleColor: '#FDE047',
                    gridBorder: '#FECACA',
                    plusColor: '#F87171',
                    priceColor: '#DC2626',
                    placeholderBg: '#FEF2F2',
                    footerStops: ['#FDE047', '#FACC15'],
                    footerColor: '#FACC15',
                    footerBorder: '#EAB308',
                    footerShadow: 'rgba(234, 179, 8, 0.24)',
                    footerLine1Color: '#B91C1C',
                    footerLine2Color: '#0F172A',
                    textShadow: 'rgba(127, 29, 29, 0.45)',
                    textShadowStrong: 'rgba(127, 29, 29, 0.6)',
                    textStroke: 'rgba(127, 29, 29, 0.45)'
                },
                blue: {
                    name: 'Xanh Dương',
                    pageBg: '#F0F9FF',
                    headerStops: ['#38BDF8', '#0284C7', '#0369A1'],
                    headerColor: '#0284C7',
                    headerShadow: 'rgba(2, 132, 199, 0.24)',
                    accentDark: '#0369A1',
                    accentText: '#075985',
                    subTitleColor: '#FDE047',
                    gridBorder: '#BAE6FD',
                    plusColor: '#38BDF8',
                    priceColor: '#E11D48',
                    placeholderBg: '#EFF6FF',
                    footerStops: ['#FDE047', '#FACC15'],
                    footerColor: '#FACC15',
                    footerBorder: '#EAB308',
                    footerShadow: 'rgba(234, 179, 8, 0.24)',
                    footerLine1Color: '#0C4A6E',
                    footerLine2Color: '#0F172A',
                    textShadow: 'rgba(12, 74, 110, 0.45)',
                    textShadowStrong: 'rgba(12, 74, 110, 0.6)',
                    textStroke: 'rgba(12, 74, 110, 0.45)'
                },
                purple: {
                    name: 'Tím Lễ Hội',
                    pageBg: '#FAF5FF',
                    headerStops: ['#A855F7', '#7E22CE', '#581C87'],
                    headerColor: '#7E22CE',
                    headerShadow: 'rgba(126, 34, 206, 0.24)',
                    accentDark: '#6B21A8',
                    accentText: '#581C87',
                    subTitleColor: '#FDE047',
                    gridBorder: '#E9D5FF',
                    plusColor: '#C084FC',
                    priceColor: '#BE185D',
                    placeholderBg: '#FAF5FF',
                    footerStops: ['#FDE047', '#FACC15'],
                    footerColor: '#FACC15',
                    footerBorder: '#EAB308',
                    footerShadow: 'rgba(234, 179, 8, 0.24)',
                    footerLine1Color: '#581C87',
                    footerLine2Color: '#0F172A',
                    textShadow: 'rgba(59, 7, 100, 0.45)',
                    textShadowStrong: 'rgba(59, 7, 100, 0.6)',
                    textStroke: 'rgba(59, 7, 100, 0.45)'
                },
                orange: {
                    name: 'Cam Năng Động',
                    pageBg: '#FFF7ED',
                    headerStops: ['#FB923C', '#EA580C', '#C2410C'],
                    headerColor: '#EA580C',
                    headerShadow: 'rgba(234, 88, 12, 0.24)',
                    accentDark: '#C2410C',
                    accentText: '#9A3412',
                    subTitleColor: '#FEF08A',
                    gridBorder: '#FED7AA',
                    plusColor: '#FB923C',
                    priceColor: '#DC2626',
                    placeholderBg: '#FFF7ED',
                    footerStops: ['#FEF08A', '#FACC15'],
                    footerColor: '#FACC15',
                    footerBorder: '#EAB308',
                    footerShadow: 'rgba(234, 179, 8, 0.24)',
                    footerLine1Color: '#9A3412',
                    footerLine2Color: '#0F172A',
                    textShadow: 'rgba(124, 45, 18, 0.45)',
                    textShadowStrong: 'rgba(124, 45, 18, 0.6)',
                    textStroke: 'rgba(124, 45, 18, 0.45)'
                },
                tet: {
                    name: 'Đỏ Vàng Tết Xuân',
                    pageBg: '#FFFBEB',
                    headerStops: ['#DC2626', '#B91C1C', '#7F1D1D'],
                    headerColor: '#B91C1C',
                    headerShadow: 'rgba(185, 28, 28, 0.30)',
                    accentDark: '#991B1B',
                    accentText: '#991B1B',
                    subTitleColor: '#FEF08A',
                    gridBorder: '#FDE68A',
                    plusColor: '#F59E0B',
                    priceColor: '#DC2626',
                    placeholderBg: '#FEF3C7',
                    footerStops: ['#FEF08A', '#FACC15'],
                    footerColor: '#FACC15',
                    footerBorder: '#D97706',
                    footerShadow: 'rgba(217, 119, 6, 0.28)',
                    footerLine1Color: '#991B1B',
                    footerLine2Color: '#451A03',
                    textShadow: 'rgba(127, 29, 29, 0.55)',
                    textShadowStrong: 'rgba(69, 10, 10, 0.72)',
                    textStroke: 'rgba(127, 29, 29, 0.55)'
                }
            },

            adjustHexColor(hex, delta) {
                const clean = String(hex || '').replace('#', '');
                if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
                const clamp = (v) => Math.max(0, Math.min(255, v));
                const r = clamp(parseInt(clean.slice(0, 2), 16) + delta);
                const g = clamp(parseInt(clean.slice(2, 4), 16) + delta);
                const b = clamp(parseInt(clean.slice(4, 6), 16) + delta);
                return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
            },

            mixHexWithWhite(hex, ratio = 0.94) {
                const clean = String(hex || '').replace('#', '');
                if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#FFF5F8';
                const r = Math.round(parseInt(clean.slice(0, 2), 16) * (1 - ratio) + 255 * ratio);
                const g = Math.round(parseInt(clean.slice(2, 4), 16) * (1 - ratio) + 255 * ratio);
                const b = Math.round(parseInt(clean.slice(4, 6), 16) * (1 - ratio) + 255 * ratio);
                return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
            },

            isDarkHex(hex) {
                const clean = String(hex || '').replace('#', '');
                if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
                const r = parseInt(clean.slice(0, 2), 16);
                const g = parseInt(clean.slice(2, 4), 16);
                const b = parseInt(clean.slice(4, 6), 16);
                return (0.299 * r + 0.587 * g + 0.114 * b) < 138;
            },

            resolveTheme(settings) {
                const base = this.THEMES[settings?.themeKey] || this.THEMES.pink;
                const theme = {
                    ...base,
                    headerStops: [...base.headerStops],
                    footerStops: [...base.footerStops]
                };
                if (settings?.useCustomHeader && /^#[0-9a-fA-F]{6}$/.test(settings.customHeaderColor)) {
                    const hc = settings.customHeaderColor;
                    theme.headerStops = [this.adjustHexColor(hc, 24), hc, this.adjustHexColor(hc, -32)];
                    theme.pageBg = this.mixHexWithWhite(hc, 0.94);
                    theme.accentDark = hc;
                    theme.accentText = this.adjustHexColor(hc, -24);
                    theme.gridBorder = this.mixHexWithWhite(hc, 0.72);
                    theme.gridDivider = this.mixHexWithWhite(hc, 0.22);
                    theme.plusColor = hc;
                    theme.placeholderBg = this.mixHexWithWhite(hc, 0.90);
                    theme.headerShadow = 'rgba(15, 23, 42, 0.22)';
                }
                if (settings?.useCustomFooter && /^#[0-9a-fA-F]{6}$/.test(settings.customFooterColor)) {
                    const fc = settings.customFooterColor;
                    theme.footerStops = [this.adjustHexColor(fc, 16), fc];
                    theme.footerBorder = this.adjustHexColor(fc, -28);
                    theme.footerShadow = 'rgba(15, 23, 42, 0.16)';
                    if (this.isDarkHex(fc)) {
                        theme.footerLine1Color = '#FFFFFF';
                        theme.footerLine2Color = '#FDE047';
                    } else {
                        theme.footerLine1Color = '#DC2626';
                        theme.footerLine2Color = '#0F172A';
                    }
                }
                return theme;
            },

            updatePresetButtonsUI(prefix, settings) {
                const isCustom = Boolean(settings?.useCustomHeader || settings?.useCustomFooter);
                const baseTheme = this.THEMES[settings?.themeKey] || this.THEMES.pink;
                const lbl = document.getElementById(`${prefix}-theme-name-label`);
                if (lbl) lbl.textContent = isCustom ? `${baseTheme.name} (Tùy chỉnh)` : baseTheme.name;
                document.querySelectorAll(`[data-${prefix}-theme]`).forEach((btn) => {
                    const k = btn.getAttribute(`data-${prefix}-theme`);
                    const active = k === settings?.themeKey;
                    btn.className = active
                        ? 'flex flex-col items-center gap-1 p-1.5 rounded-xl border-2 border-ava-pink bg-pink-50/70 transition cursor-pointer'
                        : 'flex flex-col items-center gap-1 p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition cursor-pointer';
                });
            }
        };

