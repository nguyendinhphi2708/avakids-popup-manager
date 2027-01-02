        const PublicForecastExport = {
            selectedGroups: new Set(),
            items: [],
            groups: [],

            async init() {
                if (window.AvakidsCatalog && typeof window.AvakidsCatalog.refresh === 'function') {
                    const cur = window.AvakidsCatalog.getItems ? window.AvakidsCatalog.getItems() : [];
                    if (!cur || cur.length === 0) {
                        try { await window.AvakidsCatalog.refresh(false); } catch (_) {}
                    }
                }
                this.loadItems();
                this.renderCategories();
            },

            loadItems() {
                let list = [];
                if (window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function') {
                    list = window.AvakidsCatalog.getItems() || [];
                }
                if ((!list || list.length === 0) && typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows)) {
                    list = AdminDealTracker.rows.map((r) => ({
                        product_code: r.sku || '',
                        product_name: r.product_name || '',
                        category_group: r.category_group || ''
                    }));
                }
                this.items = (list || []).filter((x) => x && String(x.product_code || '').trim());
                const gSet = new Set();
                this.items.forEach((it) => {
                    const g = String(it.category_group || '').trim() || 'Khác';
                    gSet.add(g);
                });
                this.groups = Array.from(gSet).sort((a, b) => a.localeCompare(b, 'vi'));
            },

            renderCategories() {
                const grid = document.getElementById('forecast-category-grid');
                if (!grid) return;
                if (this.groups.length === 0) {
                    grid.innerHTML = '<div class="col-span-full text-center py-8 text-xs text-slate-400">Chưa có dữ liệu nhóm ngành hàng từ kho.</div>';
                    this.updateSummary();
                    return;
                }

                grid.innerHTML = this.groups.map((g, i) => {
                    const count = this.items.filter((it) => (String(it.category_group || '').trim() || 'Khác') === g).length;
                    const checked = this.selectedGroups.has(g);
                    return `
                        <label class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border ${checked ? 'border-[#E60067] bg-pink-50/70' : 'border-slate-200 bg-white hover:border-pink-300'} cursor-pointer select-none transition">
                            <span class="flex items-center gap-2.5 min-w-0">
                                <input type="checkbox" id="forecast-cb-${i}" value="${Utils.escapeHTML(g)}" ${checked ? 'checked' : ''} onchange="PublicForecastExport.onToggle(this.value, this.checked)" class="w-4 h-4 rounded accent-[#E60067] cursor-pointer shrink-0">
                                <span class="text-xs font-bold text-slate-800 truncate">${Utils.escapeHTML(g)}</span>
                            </span>
                            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0 tabular-nums">${count} SP</span>
                        </label>
                    `;
                }).join('');
                this.updateSummary();
            },

            onToggle(groupName, isChecked) {
                if (isChecked) this.selectedGroups.add(groupName);
                else this.selectedGroups.delete(groupName);
                this.renderCategories();
            },

            selectAll(flag) {
                this.selectedGroups = flag ? new Set(this.groups) : new Set();
                this.renderCategories();
            },

            getSelectedItems() {
                if (this.selectedGroups.size === 0) return [];
                return this.items.filter((it) => {
                    const g = String(it.category_group || '').trim() || 'Khác';
                    return this.selectedGroups.has(g);
                });
            },

            updateSummary() {
                const badge = document.getElementById('forecast-summary-badge');
                const btn = document.getElementById('forecast-btn-download');
                const btnLbl = document.getElementById('forecast-btn-label');
                const chosen = this.getSelectedItems();
                if (badge) {
                    badge.textContent = `Đã chọn ${this.selectedGroups.size}/${this.groups.length} nhóm ngành · ${chosen.length.toLocaleString('vi-VN')} SP`;
                }
                if (btn) btn.disabled = chosen.length === 0;
                if (btnLbl) {
                    btnLbl.textContent = chosen.length > 0
                        ? `Tải Excel (${chosen.length.toLocaleString('vi-VN')} SP)`
                        : 'Chọn ít nhất 1 nhóm ngành để tải Excel';
                }
            },

            async downloadExcel() {
                const chosen = this.getSelectedItems();
                if (chosen.length === 0) {
                    alert('Vui lòng tích chọn ít nhất 1 nhóm ngành hàng!');
                    return;
                }
                if (typeof ExcelJS === 'undefined') {
                    alert('Thư viện ExcelJS đang tải hoặc không khả dụng. Vui lòng thử lại sau vài giây.');
                    return;
                }
                const btn = document.getElementById('forecast-btn-download');
                if (btn) btn.disabled = true;

                try {
                    const wb = new ExcelJS.Workbook();
                    const ws = wb.addWorksheet('Xin Du Tru');
                    ws.columns = [
                        { header: 'Mã sản phẩm', key: 'sku', width: 22 },
                        { header: 'Tên sản phẩm', key: 'name', width: 62 }
                    ];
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
                    ws.getColumn(1).numFmt = '@';

                    chosen.forEach((it) => {
                        const sku = String(it.product_code || '').trim();
                        const name = String(it.product_name || '').trim();
                        const row = ws.addRow({ sku, name });
                        const c1 = row.getCell(1);
                        c1.value = sku;
                        c1.numFmt = '@';
                        c1.alignment = { vertical: 'middle', horizontal: 'left' };
                        row.getCell(2).alignment = { vertical: 'middle', horizontal: 'left' };
                    });
                    ws.autoFilter = `A1:B${chosen.length + 1}`;

                    const outBuffer = await wb.xlsx.writeBuffer();
                    const blob = new Blob([outBuffer], {
                        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    });
                    const now = new Date();
                    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `AVAKids_Xin_Du_Tru_${stamp}.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(a.href);
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã tải Excel Xin Dự Trù (${chosen.length.toLocaleString('vi-VN')} SP)!`);
                    }
                } catch (err) {
                    alert('Lỗi tải Excel Xin Dự Trù: ' + err.message);
                } finally {
                    if (btn) btn.disabled = false;
                }
            },

            _lookupTimer: null,

            onLookupInput() {
                clearTimeout(this._lookupTimer);
                const val = String(document.getElementById('forecast-lookup-input')?.value || '').trim();
                if (!val) {
                    const box = document.getElementById('forecast-lookup-result');
                    if (box) { box.innerHTML = ''; box.classList.add('hidden'); }
                    return;
                }
                if (val.length < 2) return;
                this._lookupTimer = setTimeout(() => {
                    this.lookupCode();
                }, 180);
            },

            clearLookup() {
                clearTimeout(this._lookupTimer);
                const inp = document.getElementById('forecast-lookup-input');
                const box = document.getElementById('forecast-lookup-result');
                if (inp) { inp.value = ''; inp.focus(); }
                if (box) { box.innerHTML = ''; box.classList.add('hidden'); }
            },

            async lookupCode() {
                const inp = document.getElementById('forecast-lookup-input');
                const box = document.getElementById('forecast-lookup-result');
                const rawQuery = String(inp?.value || '').trim();
                if (!box) return;
                if (!rawQuery) {
                    box.classList.add('hidden');
                    return;
                }
                box.classList.remove('hidden');
                box.innerHTML = '<div class="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-500">Đang tìm kiếm sản phẩm / mã NCC / Tem KM...</div>';

                if (typeof MobileScannerManager !== 'undefined') {
                    await Promise.all([
                        MobileScannerManager.ensureBarcodeMap(),
                        MobileScannerManager.ensureCatalog(),
                        MobileScannerManager.ensureGifts()
                    ]);
                } else {
                    if (window.AvakidsCatalog && typeof window.AvakidsCatalog.refresh === 'function') {
                        const cur = window.AvakidsCatalog.getItems ? window.AvakidsCatalog.getItems() : [];
                        if (!cur || cur.length === 0) { try { await window.AvakidsCatalog.refresh(false); } catch (_) {} }
                    }
                    if (typeof PublicPromoCatalog !== 'undefined' && !PublicPromoCatalog.loaded) {
                        try { await PublicPromoCatalog.loadFromSupabase(); } catch (_) {}
                    }
                }

                const bMap = (typeof MobileScannerManager !== 'undefined' && MobileScannerManager.barcodeMap) ? MobileScannerManager.barcodeMap : {};
                const mapped = bMap[rawQuery];
                let mappedSkus = [];
                if (Array.isArray(mapped)) mappedSkus = mapped;
                else if (typeof mapped === 'string' && mapped) mappedSkus = [mapped];

                const catalogItems = (window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function')
                    ? (window.AvakidsCatalog.getItems() || [])
                    : [];
                const byCode = new Map();
                catalogItems.forEach((it) => {
                    const k = String(it.product_code || it.sku || '').trim();
                    if (k) byCode.set(k, it);
                });

                const giftList = (typeof PublicPromoCatalog !== 'undefined' && Array.isArray(PublicPromoCatalog.giftList))
                    ? PublicPromoCatalog.giftList
                    : [];
                const giftByCode = new Map();
                giftList.forEach((g) => {
                    const k = String(g.product_code || '').trim();
                    if (k) giftByCode.set(k, g);
                });

                // 1) Khớp chính xác theo Mã NCC / MSP
                const exactSell = [];
                const exactGift = [];
                const seenSell = new Set();
                const seenGift = new Set();
                const pushSell = (it) => {
                    if (!it) return;
                    const k = String(it.product_code || it.sku || '').trim();
                    if (!k || seenSell.has(k)) return;
                    seenSell.add(k);
                    exactSell.push(it);
                };
                const pushGift = (g) => {
                    if (!g) return;
                    const k = String(g.product_code || '').trim();
                    if (!k || seenGift.has(k)) return;
                    seenGift.add(k);
                    exactGift.push(g);
                };

                mappedSkus.forEach((s) => {
                    const k = String(s).trim();
                    pushSell(byCode.get(k));
                    pushGift(giftByCode.get(k));
                });
                pushSell(byCode.get(rawQuery));
                pushGift(giftByCode.get(rawQuery));

                // 2) Nếu chưa khớp chính xác (hoặc người dùng gõ tên sản phẩm), tìm theo tên / mã gần đúng
                let totalSellMatched = exactSell.length;
                let totalGiftMatched = exactGift.length;
                if (exactSell.length === 0 && exactGift.length === 0) {
                    const normQ = (typeof AdminInventoryFlyer !== 'undefined' && AdminInventoryFlyer.normalizeHeaderKey)
                        ? AdminInventoryFlyer.normalizeHeaderKey(rawQuery)
                        : rawQuery.toLowerCase();
                    const terms = normQ.split(/\s+/).filter(Boolean);
                    const matchesTerms = (hay) => terms.every((t) => hay.includes(t));

                    const matchedSell = catalogItems.filter((it) => {
                        const rawHay = `${it.product_code || it.sku || ''} ${it.product_name || it.name || ''} ${it.brand || ''}`;
                        const normHay = (typeof AdminInventoryFlyer !== 'undefined' && AdminInventoryFlyer.normalizeHeaderKey)
                            ? AdminInventoryFlyer.normalizeHeaderKey(rawHay)
                            : rawHay.toLowerCase();
                        return matchesTerms(normHay);
                    });
                    totalSellMatched = matchedSell.length;
                    matchedSell.slice(0, 25).forEach(pushSell);

                    const matchedGifts = giftList.filter((g) => {
                        const rawHay = `${g.product_code || ''} ${g.gift_name || ''}`;
                        const normHay = (typeof AdminInventoryFlyer !== 'undefined' && AdminInventoryFlyer.normalizeHeaderKey)
                            ? AdminInventoryFlyer.normalizeHeaderKey(rawHay)
                            : rawHay.toLowerCase();
                        return matchesTerms(normHay);
                    });
                    totalGiftMatched = matchedGifts.length;
                    matchedGifts.slice(0, 10).forEach(pushGift);
                }

                if (exactSell.length === 0 && exactGift.length === 0) {
                    box.innerHTML = `<div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">Không tìm thấy sản phẩm / mã <span class="font-mono">${Utils.escapeHTML(rawQuery)}</span> trong kho giá bán hay kho quà khuyến mãi.</div>`;
                    return;
                }

                const parts = [];
                if (totalSellMatched + totalGiftMatched > 1) {
                    const shownCount = exactSell.length + exactGift.length;
                    const totalAll = totalSellMatched + totalGiftMatched;
                    parts.push(`<div class="text-[11px] font-bold text-slate-600 px-1">Tìm thấy <strong>${totalAll}</strong> kết quả${totalAll > shownCount ? ` (đang hiện ${shownCount} kết quả đầu)` : ''}:</div>`);
                }

                exactSell.forEach((it) => {
                    const sku = String(it.product_code || it.sku || '').trim();
                    const saleNum = Number(it.sale_price || it.original_price || 0);
                    const origNum = Number(it.original_price || 0);
                    const pct = origNum > saleNum && saleNum > 0 ? Math.round(((origNum - saleNum) / origNum) * 100) : Math.round(Number(it.discount_pct || 0));
                    const resolvedImg = (typeof ProductController !== 'undefined' && ProductController.resolveProductImage)
                        ? ProductController.resolveProductImage({ product_code: sku, name: it.product_name, image_url: it.image_url })
                        : '';
                    const img = String(it.image_url || resolvedImg || '').trim();
                    const promo = (it.promo_text && it.promo_text !== 'Không có') ? String(it.promo_text).trim() : '';
                    const url = it.product_url ? String(it.product_url) : `https://www.avakids.com/tim-kiem?key=${encodeURIComponent(sku)}`;
                    parts.push(`
                        <div class="p-3 rounded-xl bg-white border border-pink-200 shadow-sm flex flex-wrap sm:flex-nowrap items-start gap-3">
                            ${img ? `<img src="${Utils.escapeHTML(img)}" referrerpolicy="no-referrer" loading="lazy" data-zoom-src="${Utils.escapeHTML(img)}" data-zoom-title="${Utils.escapeHTML(it.product_name || sku)}" onmouseenter="AdminGiantImageZoom.show(this)" onmouseleave="AdminGiantImageZoom.hide()" onerror="this.style.display='none'" class="w-14 h-14 object-contain rounded-xl border border-slate-200 bg-white cursor-zoom-in shrink-0" alt="">` : '<div class="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">NO IMG</div>'}
                            <div class="flex-1 min-w-0 space-y-1">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">SẢN PHẨM BÁN</span>
                                    <span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">#${Utils.escapeHTML(sku)}</span>
                                    ${mappedSkus.length > 0 && rawQuery !== sku ? `<span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">NCC: ${Utils.escapeHTML(rawQuery)}</span>` : ''}
                                    ${it.category_group ? `<span class="text-[11px] font-bold text-slate-500">${Utils.escapeHTML(it.category_group)}</span>` : ''}
                                    ${it.is_flash_sale ? '<span class="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">Flash Sale</span>' : ''}
                                </div>
                                <div class="text-xs sm:text-sm font-extrabold text-slate-900">${Utils.escapeHTML(it.product_name || sku)}</div>
                                <div class="flex flex-wrap items-baseline gap-2">
                                    <span class="text-base font-black text-[#E60067]">${saleNum > 0 ? Math.round(saleNum).toLocaleString('vi-VN') + 'đ' : 'Liên hệ'}</span>
                                    ${origNum > saleNum ? `<span class="text-xs line-through text-slate-400">${Math.round(origNum).toLocaleString('vi-VN')}đ</span>` : ''}
                                    ${pct > 0 ? `<span class="px-1.5 py-0.5 rounded bg-pink-100 text-[#E60067] text-[10.5px] font-black">-${pct}%</span>` : ''}
                                </div>
                                ${promo ? `<div class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 font-semibold">🎁 ${Utils.escapeHTML(promo)}</div>` : ''}
                            </div>
                            <a href="${Utils.escapeHTML(url)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0">Xem Web ↗</a>
                        </div>
                    `);
                });

                exactGift.forEach((g) => {
                    const info = (typeof PublicPromoCatalog !== 'undefined' && PublicPromoCatalog.getParentsForGift)
                        ? PublicPromoCatalog.getParentsForGift(g)
                        : { isActiveToday: false, parents: [] };
                    const cond = (typeof PublicPromoCatalog !== 'undefined' && PublicPromoCatalog.normalizePromoCondition)
                        ? PublicPromoCatalog.normalizePromoCondition(g.promo_title)
                        : (g.promo_title || 'Khi mua sản phẩm áp dụng');
                    const payload = {
                        giftCode: g.product_code,
                        giftName: g.gift_name,
                        condText: cond,
                        items: (info.parents || []).slice(0, 5)
                    };
                    const svgHtml = (typeof PublicPromoPrintStudio !== 'undefined' && PublicPromoPrintStudio.renderSvgCard)
                        ? PublicPromoPrintStudio.renderSvgCard(PublicPromoPrintStudio.tplIndex || 0, payload, false)
                        : '';
                    const isPlaceholder = typeof PublicPromoCatalog !== 'undefined' && PublicPromoCatalog.isPlaceholderImage(g.image_url);
                    parts.push(`
                        <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-300 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                            <div class="lg:col-span-7 flex items-start gap-3 min-w-0">
                                ${!isPlaceholder ? `<img src="${Utils.escapeHTML(g.image_url)}" referrerpolicy="no-referrer" loading="lazy" data-zoom-src="${Utils.escapeHTML(g.image_url)}" data-zoom-title="${Utils.escapeHTML(g.gift_name)}" onmouseenter="AdminGiantImageZoom.show(this)" onmouseleave="AdminGiantImageZoom.hide()" class="w-14 h-14 object-contain rounded-xl border border-amber-200 bg-white cursor-zoom-in shrink-0" alt="">` : '<div class="w-14 h-14 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-[10px] font-bold text-amber-800 shrink-0">TEM KM</div>'}
                                <div class="min-w-0 space-y-1">
                                    <div class="flex flex-wrap items-center gap-1.5">
                                        <span class="px-2 py-0.5 rounded bg-slate-900 text-yellow-300 text-[10px] font-black">TEM KHUYẾN MÃI</span>
                                        <span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white border border-amber-200 text-slate-700 font-bold">#${Utils.escapeHTML(g.product_code)}</span>
                                        <span class="px-2 py-0.5 rounded ${info.isActiveToday ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'} text-[10px] font-bold">${info.isActiveToday ? '● Đang chạy' : '○ Hết hạn'}</span>
                                    </div>
                                    <div class="text-xs sm:text-sm font-extrabold text-slate-900">${Utils.escapeHTML(g.gift_name)}</div>
                                    <div class="text-xs font-bold text-amber-900">Điều kiện: ${Utils.escapeHTML(cond)} · ${(info.parents || []).length} SP áp dụng</div>
                                    ${(info.parents || []).slice(0, 2).map((p) => `<div class="text-[11px] text-slate-700 truncate">• #${Utils.escapeHTML(p.sku)} — ${Utils.escapeHTML(p.name)}</div>`).join('')}
                                </div>
                            </div>
                            <div class="lg:col-span-5">
                                ${svgHtml ? `<div class="rounded-lg overflow-hidden border border-amber-300 bg-white shadow-sm">${svgHtml}</div>` : ''}
                            </div>
                        </div>
                    `);
                });

                box.innerHTML = parts.join('');
            }
        };
        if (typeof window !== 'undefined') window.PublicForecastExport = PublicForecastExport;

        const PublicGoodsManager = {
            subTab: 'forecast',
            switchSubTab(tab) {
                this.subTab = tab === 'promo' ? 'promo' : 'forecast';
                const paneForecast = document.getElementById('goods-pane-forecast');
                const promoShell = document.getElementById('goods-promo-shell');
                const panePromo = document.getElementById('goods-pane-promo');
                const btnForecast = document.getElementById('goods-tab-forecast');
                const btnPromo = document.getElementById('goods-tab-promo');

                const forecastOnCls = 'px-3.5 py-1.5 rounded-lg bg-white text-[#EA580C] font-extrabold text-xs shadow-sm transition cursor-pointer';
                const forecastOffCls = 'px-3.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white font-extrabold text-xs transition cursor-pointer';
                const promoOnCls = 'px-4 py-1.5 rounded-lg bg-amber-300 text-slate-950 font-black text-xs shadow-md ring-2 ring-white transition cursor-pointer';
                const promoOffCls = 'px-4 py-1.5 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 font-black text-xs shadow-sm transition cursor-pointer';

                if (paneForecast) paneForecast.classList.toggle('hidden', this.subTab !== 'forecast');
                if (promoShell) promoShell.classList.toggle('hidden', this.subTab !== 'promo');
                if (panePromo) panePromo.classList.toggle('hidden', this.subTab !== 'promo');
                if (btnForecast) btnForecast.className = this.subTab === 'forecast' ? forecastOnCls : forecastOffCls;
                if (btnPromo) btnPromo.className = this.subTab === 'promo' ? promoOnCls : promoOffCls;

                if (this.subTab === 'promo') {
                    PublicPromoCatalog.init();
                } else {
                    PublicForecastExport.init();
                }
            }
        };
        if (typeof window !== 'undefined') window.PublicGoodsManager = PublicGoodsManager;

        const PublicPromoCatalog = {
            MAX_CHECKED: 5,
            giftList: [],
            loaded: false,
            statusFilter: 'active',
            selectedCategories: new Set(),
            hasUserTouchedCategories: false,
            expandedCodes: new Set(),
            selectedSkusByGift: new Map(),
            parentsCache: new Map(),

            getCategoryRank(catName) {
                const norm = AdminInventoryFlyer.normalizeHeaderKey(catName || '');
                if (!norm || norm === 'chua phan loai') return 999;
                if (norm.includes('the gioi sua') || norm === 'sua') return 1;
                if (norm.includes('bim') || norm.includes('ta')) return 2;
                if (norm.includes('thoi trang')) return 900;
                return 50;
            },

            sortCategoryNames(names) {
                return [...names].sort((a, b) => {
                    const ra = this.getCategoryRank(a);
                    const rb = this.getCategoryRank(b);
                    if (ra !== rb) return ra - rb;
                    return String(a).localeCompare(String(b), 'vi');
                });
            },

            isPlaceholderImage(url) {
                const s = String(url || '').trim().toLowerCase();
                return !s || s.includes('desktop150843.png');
            },

            normalizePromoCondition(rawTitle) {
                const s = String(rawTitle || '').replace(/:+$/, '').trim();
                if (!s) return 'Khi mua sản phẩm áp dụng';
                const m = s.match(/mua\s*(\d+)/i);
                if (m) return `Khi mua ${m[1]} sản phẩm`;
                return s;
            },

            setPinkLoader(pct, visible = true) {
                const loader = document.getElementById('promo-pink-block-loader');
                if (!loader) return;
                loader.classList.toggle('hidden', !visible);
                if (!visible) return;
                const clamped = Math.min(100, Math.max(0, Math.round(Number(pct || 0))));
                const filled = Math.max(1, Math.min(10, Math.round(clamped / 10)));
                const blocks = document.querySelectorAll('#promo-pink-blocks [data-block-idx]');
                blocks.forEach((b, i) => {
                    b.className = i < filled
                        ? 'w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] bg-white shadow-sm transition-colors duration-150'
                        : 'w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] bg-white/25 transition-colors duration-150';
                });
                const pctEl = document.getElementById('promo-pink-block-pct');
                if (pctEl) pctEl.textContent = `${clamped} %`;
            },

            async init() {
                const needsLoad = !this.loaded;
                if (needsLoad) this.setPinkLoader(15, true);
                if (window.AvakidsCatalog && typeof window.AvakidsCatalog.refresh === 'function') {
                    const cur = window.AvakidsCatalog.getItems ? window.AvakidsCatalog.getItems() : [];
                    if (!cur || cur.length === 0) {
                        if (needsLoad) this.setPinkLoader(30, true);
                        try { await window.AvakidsCatalog.refresh(false); } catch (_) {}
                    }
                }
                if (needsLoad) {
                    await this.loadFromSupabase();
                }
                this.renderList();
                this.setPinkLoader(100, false);
                PublicPromoPrintStudio.init();
                PublicPromoPrintStudio.syncFromMobileScanner();
            },

            async refresh() {
                this.loaded = false;
                this.parentsCache.clear();
                this.setPinkLoader(20, true);
                await this.loadFromSupabase();
                this.renderList();
                this.setPinkLoader(100, false);
            },

            async loadFromSupabase() {
                const wrap = document.getElementById('public-promo-list-wrap');
                if (wrap && !this.loaded) {
                    wrap.innerHTML = '';
                }
                this.setPinkLoader(50, true);
                try {
                    const url = `${SUPABASE_URL}/rest/v1/gift_catalog?select=product_code,gift_name,image_url,sample_parent_sku,sample_parent_name,promo_title,updated_at&order=gift_name.asc&limit=5000`;
                    const res = await fetch(url, {
                        cache: 'no-store',
                        headers: {
                            apikey: SUPABASE_ANON_KEY,
                            Authorization: `Bearer ${SUPABASE_ANON_KEY}`
                        }
                    });
                    this.setPinkLoader(80, true);
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        this.giftList = data
                            .filter((r) => r && String(r.product_code || '').trim())
                            .map((r) => ({
                                product_code: String(r.product_code || '').trim(),
                                gift_name: String(r.gift_name || '').trim(),
                                image_url: String(r.image_url || '').trim(),
                                sample_parent_sku: String(r.sample_parent_sku || '').trim(),
                                sample_parent_name: String(r.sample_parent_name || '').trim(),
                                promo_title: String(r.promo_title || '').trim(),
                                updated_at: String(r.updated_at || '').trim()
                            }));
                        this.loaded = true;
                        this.parentsCache.clear();
                    }
                    this.setPinkLoader(100, true);
                } catch (err) {
                    this.setPinkLoader(100, false);
                    if (wrap) {
                        wrap.innerHTML = `<div class="p-8 text-center text-xs text-rose-500">Không tải được Kho quà Web (${Utils.escapeHTML(err.message)}).</div>`;
                    }
                }
            },

            setStatusFilter(mode) {
                this.statusFilter = mode === 'all' ? 'all' : 'active';
                const btnAct = document.getElementById('public-promo-filter-active');
                const btnAll = document.getElementById('public-promo-filter-all');
                const onCls = 'px-2.5 py-1 rounded-lg bg-white text-emerald-700 shadow-sm cursor-pointer';
                const offCls = 'px-2.5 py-1 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer';
                if (btnAct) btnAct.className = this.statusFilter === 'active' ? onCls : offCls;
                if (btnAll) btnAll.className = this.statusFilter === 'all' ? onCls : offCls;
                this.renderList();
            },

            toggleCategory(catName, isChecked) {
                this.hasUserTouchedCategories = true;
                if (isChecked) this.selectedCategories.add(catName);
                else this.selectedCategories.delete(catName);
                this.renderList();
            },

            selectAllCategories(flag) {
                this.hasUserTouchedCategories = true;
                if (flag) {
                    const allCats = this.getAvailableCategories();
                    this.selectedCategories = new Set(allCats);
                } else {
                    this.selectedCategories = new Set();
                }
                this.renderList();
            },

            getAvailableCategories() {
                const cats = new Set();
                const rows = this.giftList.map((g) => ({ gift: g, ...this.getParentsForGift(g) }));
                const byStatus = this.statusFilter === 'active' ? rows.filter((x) => x.isActiveToday) : rows;
                byStatus.forEach((x) => {
                    (x.categories || []).forEach((c) => cats.add(c));
                });
                return this.sortCategoryNames(cats);
            },

            getParentsForGift(gift) {
                if (this.parentsCache.has(gift.product_code)) {
                    return this.parentsCache.get(gift.product_code);
                }
                const liveResults = [];
                const seen = new Set();
                const catCounts = new Map();
                const addCat = (cat) => {
                    const c = String(cat || '').trim() || 'Chưa phân loại';
                    catCounts.set(c, (catCounts.get(c) || 0) + 1);
                };

                const addLive = (sku, name, price, catGroup) => {
                    const s = String(sku || '').trim();
                    const n = String(name || '').trim();
                    if (!s && !n) return;
                    const key = s || n;
                    if (seen.has(key)) return;
                    seen.add(key);
                    const c = String(catGroup || '').trim() || 'Chưa phân loại';
                    addCat(c);
                    liveResults.push({ sku: s, name: n, price: Number(price || 0), category_group: c });
                };

                const gNameNorm = AdminInventoryFlyer.normalizeHeaderKey(gift.gift_name);
                const pool = (window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function')
                    ? (window.AvakidsCatalog.getItems() || [])
                    : [];

                if (gNameNorm && pool.length > 0) {
                    const gWords = gNameNorm.split(/\s+/).filter((w) => w.length >= 2 && w !== 'km' && w !== 'qua' && w !== 'tang');
                    pool.forEach((p) => {
                        const promoStr = String(p.promo_text || '').trim();
                        if (!promoStr || promoStr === 'Không có') return;
                        const pNorm = AdminInventoryFlyer.normalizeHeaderKey(promoStr);
                        if (pNorm.includes(gNameNorm) || (gWords.length >= 3 && gWords.slice(0, Math.min(4, gWords.length)).every((w) => pNorm.includes(w)))) {
                            addLive(p.product_code || p.sku, p.product_name || p.name, p.sale_price, p.category_group);
                        }
                    });
                }

                const isActiveToday = liveResults.length > 0;
                const finalParents = [...liveResults];
                if (finalParents.length === 0 && (gift.sample_parent_sku || gift.sample_parent_name)) {
                    let fallbackCat = 'Chưa phân loại';
                    if (gift.sample_parent_sku && pool.length > 0) {
                        const matched = pool.find((p) => String(p.product_code || p.sku || '').trim() === gift.sample_parent_sku);
                        if (matched && matched.category_group) fallbackCat = String(matched.category_group).trim();
                    }
                    addCat(fallbackCat);
                    finalParents.push({ sku: gift.sample_parent_sku, name: gift.sample_parent_name, price: 0, category_group: fallbackCat });
                }

                if (catCounts.size === 0) addCat('Chưa phân loại');
                const sortedCats = this.sortCategoryNames(catCounts.keys());
                // Pick primary category by highest count, breaking ties with priority rank
                let primaryCategory = sortedCats[0] || 'Chưa phân loại';
                let bestScore = -1;
                for (const c of sortedCats) {
                    const cnt = catCounts.get(c) || 0;
                    if (cnt > bestScore) {
                        bestScore = cnt;
                        primaryCategory = c;
                    }
                }

                const result = { isActiveToday, parents: finalParents, primaryCategory, categories: sortedCats };
                this.parentsCache.set(gift.product_code, result);
                return result;
            },

            ensureGiftSelection(giftCode, parents) {
                if (!this.selectedSkusByGift.has(giftCode)) {
                    const initSet = new Set();
                    // Quy tắc: <= 5 SP áp dụng -> tự tick chọn sẵn; > 5 SP -> bỏ trống để người dùng tự chọn
                    if (Array.isArray(parents) && parents.length <= this.MAX_CHECKED) {
                        parents.forEach((p) => {
                            const key = p.sku || p.name;
                            if (key) initSet.add(key);
                        });
                    }
                    this.selectedSkusByGift.set(giftCode, initSet);
                }
                return this.selectedSkusByGift.get(giftCode);
            },

            toggleProduct(giftCode, prodKey, checked) {
                const gift = this.giftList.find((g) => g.product_code === giftCode);
                if (!gift) return;
                const { parents } = this.getParentsForGift(gift);
                const sel = this.ensureGiftSelection(giftCode, parents);

                if (checked) {
                    if (sel.size >= this.MAX_CHECKED && !sel.has(prodKey)) {
                        if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                            Utils.showToast(`Tối đa ${this.MAX_CHECKED} sản phẩm cho mỗi tem khuyến mãi!`);
                        }
                        this.renderList();
                        return;
                    }
                    sel.add(prodKey);
                } else {
                    sel.delete(prodKey);
                }
                this.renderList();
                if (PublicPromoPrintStudio.activeGiftCode === giftCode) {
                    PublicPromoPrintStudio.syncFromGift(giftCode);
                }
            },

            quickSelectGiftProducts(giftCode, takeFirstFive) {
                const gift = this.giftList.find((g) => g.product_code === giftCode);
                if (!gift) return;
                const { parents } = this.getParentsForGift(gift);
                const next = new Set();
                if (takeFirstFive) {
                    parents.slice(0, this.MAX_CHECKED).forEach((p) => {
                        const k = p.sku || p.name;
                        if (k) next.add(k);
                    });
                }
                this.selectedSkusByGift.set(giftCode, next);
                this.renderList();
                if (PublicPromoPrintStudio.activeGiftCode === giftCode) {
                    PublicPromoPrintStudio.syncFromGift(giftCode);
                }
            },

            rowQtyMap: {},

            setRowQty(giftCode, val) {
                const n = Math.max(1, parseInt(val, 10) || 1);
                this.rowQtyMap[giftCode] = n;
            },

            addGiftRowToPrint(giftCode) {
                const gift = this.giftList.find((g) => g.product_code === giftCode);
                if (!gift) return;
                const { parents } = this.getParentsForGift(gift);
                const sel = this.ensureGiftSelection(giftCode, parents);

                if (parents.length > this.MAX_CHECKED && sel.size === 0) {
                    this.expandedCodes.add(giftCode);
                    this.renderList();
                    alert(`Quà "${gift.gift_name}" có ${parents.length} sản phẩm áp dụng (>5). Vui lòng tick chọn từ 1 đến 5 sản phẩm trước khi bấm + Thêm!`);
                    return;
                }

                const qty = Math.max(1, parseInt(this.rowQtyMap[giftCode], 10) || 1);
                PublicPromoPrintStudio.addGiftToQueue(gift, qty);
            },

            toggleExpand(giftCode) {
                if (this.expandedCodes.has(giftCode)) this.expandedCodes.delete(giftCode);
                else this.expandedCodes.add(giftCode);
                this.renderList();
            },

            selectGiftForPrint(giftCode) {
                PublicPromoPrintStudio.loadGift(giftCode);
                this.renderList();
            },

            renderCategoryFilters(byStatusRows) {
                const box = document.getElementById('public-promo-cat-checkboxes');
                const summary = document.getElementById('public-promo-cat-summary');
                if (!box) return;

                const catGiftCounts = new Map();
                byStatusRows.forEach(({ categories }) => {
                    (categories || []).forEach((c) => {
                        catGiftCounts.set(c, (catGiftCounts.get(c) || 0) + 1);
                    });
                });

                const orderedCats = this.sortCategoryNames(catGiftCounts.keys());
                if (!this.hasUserTouchedCategories) {
                    this.selectedCategories = new Set(orderedCats);
                }

                if (summary) {
                    summary.textContent = `Đang chọn ${this.selectedCategories.size}/${orderedCats.length} ngành hàng`;
                }

                if (orderedCats.length === 0) {
                    box.innerHTML = '<span class="text-xs text-slate-400 italic">Chưa có dữ liệu ngành hàng.</span>';
                    return;
                }

                box.innerHTML = orderedCats.map((cat) => {
                    const checked = this.selectedCategories.has(cat);
                    const count = catGiftCounts.get(cat) || 0;
                    const rank = this.getCategoryRank(cat);
                    const isTopPriority = rank <= 2;
                    const isFashion = rank >= 900 && rank < 999;
                    const safeCatArg = JSON.stringify(cat).replace(/"/g, '&quot;');
                    const pillCls = checked
                        ? (isTopPriority
                            ? 'bg-pink-50 border-[#E60067] text-[#E60067]'
                            : (isFashion ? 'bg-slate-100 border-slate-400 text-slate-800' : 'bg-amber-50 border-amber-400 text-amber-900'))
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300';
                    return `
                        <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition select-none ${pillCls}">
                            <input type="checkbox" ${checked ? 'checked' : ''} onchange="PublicPromoCatalog.toggleCategory(${safeCatArg}, this.checked)" class="w-3.5 h-3.5 rounded accent-[#E60067] cursor-pointer">
                            <span>${Utils.escapeHTML(cat)}</span>
                            <span class="px-1.5 py-0.2 rounded-full bg-white/80 border border-current/20 text-[10px] font-extrabold">${count}</span>
                        </label>
                    `;
                }).join('');
            },

            renderList() {
                const wrap = document.getElementById('public-promo-list-wrap');
                const badge = document.getElementById('public-promo-count-badge');
                if (!wrap) return;

                const q = AdminInventoryFlyer.normalizeHeaderKey(document.getElementById('public-promo-search')?.value || '');
                const rows = this.giftList.map((g) => {
                    const info = this.getParentsForGift(g);
                    return {
                        gift: g,
                        isActiveToday: info.isActiveToday,
                        parents: info.parents,
                        primaryCategory: info.primaryCategory,
                        categories: info.categories
                    };
                });

                const byStatus = this.statusFilter === 'active' ? rows.filter((x) => x.isActiveToday) : rows;
                this.renderCategoryFilters(byStatus);

                const byCategory = this.selectedCategories.size > 0
                    ? byStatus.filter((x) => (x.categories || []).some((c) => this.selectedCategories.has(c)))
                    : [];

                const filtered = q ? byCategory.filter(({ gift, parents, primaryCategory }) => {
                    const hay = AdminInventoryFlyer.normalizeHeaderKey(
                        `${gift.product_code} ${gift.gift_name} ${gift.promo_title} ${primaryCategory} ${parents.map((p) => `${p.sku} ${p.name}`).join(' ')}`
                    );
                    return hay.includes(q);
                }) : byCategory;

                // Sort: Sữa & Tã -> Ngành hàng khác -> Thời trang cuối cùng
                filtered.sort((a, b) => {
                    const ra = this.getCategoryRank(a.primaryCategory);
                    const rb = this.getCategoryRank(b.primaryCategory);
                    if (ra !== rb) return ra - rb;
                    const catCmp = String(a.primaryCategory).localeCompare(String(b.primaryCategory), 'vi');
                    if (catCmp !== 0) return catCmp;
                    return String(a.gift.gift_name).localeCompare(String(b.gift.gift_name), 'vi');
                });

                const activeCount = rows.filter((x) => x.isActiveToday).length;
                const btnAct = document.getElementById('public-promo-filter-active');
                const btnAll = document.getElementById('public-promo-filter-all');
                if (btnAct) btnAct.textContent = `Đang chạy hôm nay (${activeCount})`;
                if (btnAll) btnAll.textContent = `Tất cả (${this.giftList.length})`;
                if (badge) badge.textContent = `${filtered.length} quà`;

                if (filtered.length === 0) {
                    const emptyMsg = this.selectedCategories.size === 0
                        ? 'Bạn đã bỏ chọn hết ngành hàng. Hãy tích chọn ít nhất 1 ngành hàng ở trên để xem khuyến mãi.'
                        : 'Không tìm thấy quà khuyến mãi phù hợp.';
                    wrap.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">${emptyMsg}</div>`;
                    return;
                }

                let lastCategoryHeader = null;
                wrap.innerHTML = filtered.map(({ gift, isActiveToday, parents, primaryCategory }) => {
                    const catHeaderHtml = primaryCategory !== lastCategoryHeader
                        ? `<div class="sticky top-0 z-10 px-4 py-2 bg-slate-100/95 backdrop-blur border-y border-slate-200 flex items-center justify-between">
                                <span class="text-xs font-black text-slate-800 uppercase tracking-wide">🏷️ ${Utils.escapeHTML(primaryCategory)}</span>
                           </div>`
                        : '';
                    lastCategoryHeader = primaryCategory;

                    const isPlaceholder = this.isPlaceholderImage(gift.image_url);
                    const imgHtml = !isPlaceholder
                        ? `<img src="${Utils.escapeHTML(gift.image_url)}" referrerpolicy="no-referrer" loading="lazy" data-zoom-src="${Utils.escapeHTML(gift.image_url)}" data-zoom-title="${Utils.escapeHTML(`${gift.product_code} — ${gift.gift_name}`)}" onmouseenter="AdminGiantImageZoom.show(this)" onmouseleave="AdminGiantImageZoom.hide()" class="w-12 h-12 object-contain rounded-xl border border-slate-200 bg-white cursor-zoom-in hover:border-pink-400 transition shrink-0" alt="">`
                        : `<div class="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex flex-col items-center justify-center text-[9.5px] font-bold text-center leading-tight px-1 shrink-0" title="Quà chưa có hình thật trên web AVAKids">TEM KM</div>`;

                    const sel = this.ensureGiftSelection(gift.product_code, parents);
                    const isAtCap = sel.size >= this.MAX_CHECKED;
                    const condText = this.normalizePromoCondition(gift.promo_title);
                    const safeCodeArg = JSON.stringify(gift.product_code).replace(/"/g, '&quot;');
                    const isExpanded = this.expandedCodes.has(gift.product_code);
                    const rowQty = Math.max(1, parseInt(this.rowQtyMap[gift.product_code], 10) || 1);
                    const needManualSelect = parents.length > this.MAX_CHECKED && sel.size === 0;

                    return `${catHeaderHtml}
                        <div class="p-3 sm:px-4 transition hover:bg-pink-50/25">
                            <div class="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
                                <div class="flex items-start gap-3 min-w-0 flex-1">
                                    ${imgHtml}
                                    <div class="min-w-0 flex-1">
                                        <div class="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">${Utils.escapeHTML(gift.gift_name)}</div>
                                        <div class="flex items-center gap-1.5 flex-wrap mt-1">
                                            <span class="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">#${Utils.escapeHTML(gift.product_code)}</span>
                                            <span class="text-[11px] font-semibold text-slate-500">${Utils.escapeHTML(primaryCategory)}</span>
                                            <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10.5px] font-extrabold">${Utils.escapeHTML(condText)}</span>
                                            ${parents.length > 0 ? `<span class="text-[10.5px] font-bold ${needManualSelect ? 'text-rose-600' : 'text-emerald-700'}">(${sel.size}/${Math.min(this.MAX_CHECKED, parents.length)} SP)</span>` : ''}
                                        </div>

                                        <!-- Giữ nguyên nút Xem chi tiết (không hiển thị trước 2 dòng quà) -->
                                        ${parents.length > 0 ? `
                                            <div class="mt-1.5">
                                                <button type="button" onclick="PublicPromoCatalog.toggleExpand(${safeCodeArg})" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${isExpanded ? 'bg-slate-200 text-slate-800' : 'bg-pink-50 hover:bg-pink-100 text-[#E60067] border border-pink-200'} text-[11px] font-bold transition cursor-pointer">
                                                    ${isExpanded ? '▲ Thu gọn chi tiết' : `▼ Xem chi tiết (${parents.length} SP)`}
                                                </button>
                                            </div>
                                        ` : ''}

                                        ${isExpanded && parents.length > 0 ? `
                                            <div class="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                                                <div class="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-200">
                                                    <span class="text-[11px] font-bold ${isAtCap ? 'text-amber-700' : 'text-slate-700'}">
                                                        Đã chọn: <strong>${sel.size}/${this.MAX_CHECKED}</strong> SP ${parents.length > this.MAX_CHECKED ? '(>5 SP: tự tick chọn tối đa 5 SP)' : ''}
                                                    </span>
                                                    <div class="flex items-center gap-2 text-[11px]">
                                                        <button type="button" onclick="PublicPromoCatalog.quickSelectGiftProducts(${safeCodeArg}, true)" class="font-bold text-[#E60067] hover:underline cursor-pointer">Chọn 5 SP đầu</button>
                                                        <span class="text-slate-300">|</span>
                                                        <button type="button" onclick="PublicPromoCatalog.quickSelectGiftProducts(${safeCodeArg}, false)" class="font-bold text-slate-500 hover:underline cursor-pointer">Bỏ chọn</button>
                                                    </div>
                                                </div>
                                                <ul class="space-y-0.5 max-h-56 overflow-y-auto">
                                                    ${parents.map((p) => {
                                                        const key = p.sku || p.name;
                                                        const isChecked = sel.has(key);
                                                        const disabled = !isChecked && isAtCap;
                                                        const safeKeyArg = JSON.stringify(key).replace(/"/g, '&quot;');
                                                        return `
                                                            <li>
                                                                <label class="flex items-start gap-2 text-xs ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-white'} px-1.5 py-1 rounded-lg transition">
                                                                    <input type="checkbox" ${isChecked ? 'checked' : ''} ${disabled ? 'disabled' : ''} onchange="PublicPromoCatalog.toggleProduct(${safeCodeArg}, ${safeKeyArg}, this.checked)" class="mt-0.5 w-3.5 h-3.5 rounded accent-[#E60067] shrink-0">
                                                                    <span class="flex flex-wrap items-center gap-1.5 min-w-0">
                                                                        <span class="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">${Utils.escapeHTML(p.sku)}</span>
                                                                        <span class="font-semibold text-slate-800">${Utils.escapeHTML(p.name)}</span>
                                                                        ${p.price > 0 ? `<span class="text-rose-600 font-bold">(${Number(p.price).toLocaleString('vi-VN')}đ)</span>` : ''}
                                                                    </span>
                                                                </label>
                                                            </li>
                                                        `;
                                                    }).join('')}
                                                </ul>
                                            </div>
                                        ` : ''}
                                    </div>
                                </div>

                                <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                    <input type="number" min="1" value="${rowQty}" onchange="PublicPromoCatalog.setRowQty(${safeCodeArg}, this.value)" class="w-14 text-center text-xs font-bold py-1.5 rounded-lg border border-slate-200 bg-white" title="Số lượng tem">
                                    <button type="button" onclick="PublicPromoCatalog.addGiftRowToPrint(${safeCodeArg})" class="px-3.5 py-1.5 rounded-lg bg-[#E60067] hover:bg-[#b9055f] text-white text-xs font-extrabold shadow-sm transition cursor-pointer">
                                        + Thêm
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        };
        if (typeof window !== 'undefined') window.PublicPromoCatalog = PublicPromoCatalog;

        const PublicPromoPrintStudio = {
            activeGiftCode: '',
            tplIndex: 0,
            condText: 'Khi mua 1 sản phẩm',
            queue: [],

            TEMPLATE_NAMES: [
                'Mẫu 1: Quà trên + Bảng rộng',
                'Mẫu 2: Điều kiện trên + Thẻ bo',
                'Mẫu 3: Ruy băng trên',
                'Mẫu 4: Thẻ treo lỗ đục',
                'Mẫu 5: Tiêu đề đôi + Sọc rộng',
                'Mẫu 6: Sọc cảnh báo + Quà nổi',
                'Mẫu 7: Bảng + Thanh dưới',
                'Mẫu 8: Khung viền nổi'
            ],

            syncFromMobileScanner() {
                if (typeof MobileScannerManager === 'undefined') return;
                if (!MobileScannerManager.queue || MobileScannerManager.queue.length === 0) {
                    MobileScannerManager.loadQueue();
                }
                const giftItems = (MobileScannerManager.queue || []).filter((it) => it && it.isGift);
                if (giftItems.length === 0) return;

                let changed = false;
                giftItems.forEach((it) => {
                    const code = String(it.product_code || '').trim();
                    const desiredQty = Math.max(1, parseInt(it.qty, 10) || 1);
                    const gift = (PublicPromoCatalog.giftList || []).find((g) => g.product_code === code);
                    if (!gift) return;
                    const existingCount = this.queue.filter((q) => q.fromMobileScan && q.payload && q.payload.giftCode === code).length;
                    if (existingCount < desiredQty) {
                        this.loadGift(code);
                        const payload = this.buildPayload(gift);
                        for (let i = existingCount; i < desiredQty; i++) {
                            this.queue.push({ tplIdx: this.tplIndex, payload, fromMobileScan: true });
                            changed = true;
                        }
                        this.activeGiftCode = code;
                    }
                });
                if (changed) {
                    this.renderQueue();
                    if (this.activeGiftCode) this.loadGift(this.activeGiftCode);
                }
            },

            init() {
                this.renderTemplateGrid();
                if (!this.activeGiftCode && PublicPromoCatalog.giftList.length > 0) {
                    const first = PublicPromoCatalog.giftList.find((g) => PublicPromoCatalog.getParentsForGift(g).isActiveToday) || PublicPromoCatalog.giftList[0];
                    if (first) this.loadGift(first.product_code);
                } else {
                    this.renderLivePreview();
                }
                this.renderQueue();
            },

            loadGift(giftCode) {
                const gift = PublicPromoCatalog.giftList.find((g) => g.product_code === giftCode);
                if (!gift) return;
                this.activeGiftCode = giftCode;
                this.condText = PublicPromoCatalog.normalizePromoCondition(gift.promo_title);
                const condInput = document.getElementById('public-promo-cond-input');
                if (condInput) condInput.value = this.condText;
                this.syncFromGift(giftCode);
            },

            syncFromGift(giftCode) {
                const gift = PublicPromoCatalog.giftList.find((g) => g.product_code === giftCode);
                if (!gift) return;
                const data = this.buildPayload(gift);
                const infoEl = document.getElementById('public-promo-active-info');
                const cntEl = document.getElementById('public-promo-selected-count');
                if (cntEl) cntEl.textContent = `${data.items.length}/5 SP`;
                if (infoEl) {
                    infoEl.innerHTML = `
                        <div class="font-extrabold text-slate-900">🎁 ${Utils.escapeHTML(data.giftName)}</div>
                        <div class="text-[11px] text-slate-600 mt-0.5">Mã quà: <span class="font-mono font-bold">${Utils.escapeHTML(data.giftCode)}</span> · Đang chọn <strong>${data.items.length}/5</strong> sản phẩm</div>
                    `;
                }
                this.renderTemplateGrid();
                this.renderLivePreview();
            },

            onConditionInput(val) {
                this.condText = String(val || '').trim() || 'Khi mua sản phẩm áp dụng';
                this.renderLivePreview();
            },

            page: 1,

            setTemplate(idx) {
                this.tplIndex = Math.max(0, Math.min(7, Number(idx) || 0));
                const lbl = document.getElementById('public-promo-tpl-name');
                if (lbl) lbl.textContent = `Mẫu ${this.tplIndex + 1}`;
                this.queue.forEach((entry) => { entry.tplIdx = this.tplIndex; });
                this.renderTemplateGrid();
                this.renderQueue();
            },

            buildPayload(gift) {
                const info = PublicPromoCatalog.getParentsForGift(gift);
                const sel = PublicPromoCatalog.ensureGiftSelection(gift.product_code, info.parents);
                const chosen = info.parents.filter((p) => sel.has(p.sku || p.name)).slice(0, 5);
                return {
                    giftCode: gift.product_code,
                    giftName: gift.gift_name,
                    giftImage: gift.image_url || '',
                    condText: this.condText || PublicPromoCatalog.normalizePromoCondition(gift.promo_title),
                    items: chosen
                };
            },

            esc(s) {
                return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            },

            cleanTrailingPunctuation(str) {
                return String(str || '')
                    .replace(/(\.{2,}|…)+/g, ' ')
                    .replace(/[()]/g, ' ')
                    .replace(/\s*[-–,]\s*$/g, '')
                    .replace(/^\s*[-–,]\s*/g, '')
                    .replace(/\s{2,}/g, ' ')
                    .trim();
            },

            wrapText(str, maxChars, maxLines) {
                const cleaned = this.cleanTrailingPunctuation(str);
                const words = cleaned.split(/\s+/).filter(Boolean);
                if (words.length === 0) return [''];
                const lines = [];
                let cur = '';
                for (let i = 0; i < words.length; i++) {
                    const w = words[i];
                    const test = cur ? `${cur} ${w}` : w;
                    if (test.length <= maxChars) {
                        cur = test;
                    } else {
                        if (cur) {
                            lines.push(this.cleanTrailingPunctuation(cur));
                            cur = w;
                        } else {
                            // Nếu 1 từ đơn quá dài thì giữ nguyên từ đó để fitFontSize tự thu nhỏ, tuyệt đối không cắt nửa từ
                            lines.push(this.cleanTrailingPunctuation(w));
                            cur = '';
                        }
                        if (lines.length >= maxLines) {
                            cur = '';
                            break;
                        }
                    }
                }
                if (cur && lines.length < maxLines) {
                    lines.push(this.cleanTrailingPunctuation(cur));
                }
                return lines.length > 0 ? lines : [''];
            },

            shortenGiftName(raw) {
                let s = String(raw || '').trim();
                if (!s) return 'Quà tặng khuyến mãi';
                s = s.replace(/\s*[-–(]\s*(?:giao\s+)?(?:bao\s*bì|màu|mẫu|hình|họa\s*tiết)[^)]*ngẫu\s+nhiên\)?.*$/gi, '');
                s = s.replace(/\s*,?\s*(?:giao\s+)?(?:bao\s*bì|màu|mẫu|hình|họa\s*tiết)\s+ngẫu\s+nhiên.*$/gi, '');
                s = s.replace(/\s*[-–]\s*KM\b.*$/gi, '');
                s = s.replace(/\s*\(\s*KM[^)]*\)\s*/gi, ' ');
                return this.cleanTrailingPunctuation(s) || String(raw || '').trim();
            },

            shortenProductName(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    // Bỏ ghi chú giao ngẫu nhiên / họa tiết ngẫu nhiên / cộng miếng
    s = s.replace(/\s*[-–(]\s*(?:giao\s+)?(?:bao\s*bì|màu|mẫu|hình|họa\s*tiết)[^)]*ngẫu\s+nhiên\)?.*$/gi, '');
    s = s.replace(/\s*,?\s*(?:giao\s+)?(?:bao\s*bì|màu|mẫu|hình|họa\s*tiết)\s+ngẫu\s+nhiên.*$/gi, '');
    s = s.replace(/\s*[-–]\s*họa\s*tiết\s+ngẫu\s+nhiên.*$/gi, '');
    s = s.replace(/\s*\(?\s*giao\s+(?:bao\s*bì|màu|mẫu|hình).*?\)?\s*$/gi, '');
    s = s.replace(/\s+cộng\s+miếng\s+ngẫu\s+nhiên/gi, '');
    s = s.replace(/\s+ngẫu\s+nhiên\s*$/gi, '');
    // Bỏ ngoặc (hoặc ngoặc thiếu đóng) chứa tuổi/cân nặng/combo/quy cách lặp lại ở sữa & tã
    s = s.replace(/\s*[-–]?\(\s*(?:cho\s+)?(?:trẻ|bé|từ)?\s*\d+(?:[.,]\d+)?\s*[-–]\s*\d+(?:[.,]\d+)?\s*(?:tháng|tuổi|kg|m|y)[^)]*\)?/gi, '');
    s = s.replace(/\s*[-–]?\(\s*(?:trên|từ|dưới)\s*\d+(?:[.,]\d+)?\s*(?:tháng|tuổi|kg)[^)]*\)?/gi, '');
    s = s.replace(/\(\s*(?:combo\s*\d+|\d+\s*(?:bịch|gói|lốc|hộp|lon|chai|túi|miếng)|\d+(?:[.,]\d+)?\s*(?:g|gr|kg|ml|l)|sữa\s+non|đạm\s+quý\s+a2|dạng\s+bột[^)]*|dạng\s+thanh[^)]*)[^)]*\)/gi, '');
    // Bỏ mô tả đối tượng / công dụng dài dòng ở sữa
    s = s.replace(/\b(?:dành\s+)?cho\s+(?:trẻ|bé)\s+(?:suy\s+dinh\s+dưỡng[^,\-–(]*|biếng\s+ăn|táo\s+bón|nhẹ\s+cân|tiêu\s+hóa\s+kém)(?:,\s*thấp\s+còi)?/gi, '');
    s = s.replace(/\b(?:dành\s+cho\s+người\s+lớn|cho\s+người\s+lớn|dành\s+cho\s+mẹ\s+bầu|cho\s+mẹ\s+bầu|dành\s+cho\s+bé|dành\s+cho\s+trẻ|cho\s+bé|cho\s+trẻ)\b/gi, '');
    // Bỏ từ mô tả dài dòng ở tã & sữa
    s = s.replace(/\b(?:platinum\s+nature\s+made|platinum|nature\s+made|siêu\s+cao\s+cấp|cực\s+đại|xua\s+muỗi|nội\s+địa\s+nhật|có\s+muỗng|dạng\s+thanh|tiệt\s+trùng|thanh\s+trùng)\b/gi, '');
    s = s.replace(/\bhương\s+kem\s+vanilla\s+tự\s+nhiên\b/gi, 'vani');
    s = s.replace(/\bhương\s+(vani|dâu|cam|socola|ngũ\s+cốc)\b/gi, '$1');
    s = s.replace(/\s*\/\s*(?:bịch|gói|túi)\b/gi, '');
    // Rút gọn size + số miếng (+ tặng thêm) và khoảng trắng đơn vị (110 ml -> 110ml)
    s = s.replace(/\bsize\s+(NB|S|M|L|XL|XXL|XXXL)\s+(\d{1,3})(?:\s*\+\s*(\d{1,3}))?\s*(?:miếng|tã)?\b/gi, (_, sz, cnt, bonus) => `${sz.toUpperCase()}${cnt}${bonus ? '+' + bonus : ''}`);
    s = s.replace(/\b(\d+(?:[.,]\d+)?)\s+(ml|g|gr|kg)\b/gi, '$1$2');
    s = s.replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/[\s,\-–/]+$/g, '').trim();
    return this.cleanTrailingPunctuation(s) || String(raw || '').trim();
            },

            fmtPrice(p) {
                const n = Number(p || 0);
                return n > 0 ? `${n.toLocaleString('vi-VN')}đ` : '';
            },

            giftIconSvg(x, y, size, color = '#ffffff') {
                const s = size / 24;
                return `<g transform="translate(${x},${y}) scale(${s})">` +
                    `<rect x="3" y="8" width="18" height="4" rx="1" fill="${color}"/>` +
                    `<rect x="4.5" y="12" width="15" height="9" rx="1" fill="none" stroke="${color}" stroke-width="2"/>` +
                    `<line x1="12" y1="8" x2="12" y2="21" stroke="${color}" stroke-width="2"/>` +
                    `<path d="M12 8C12 5 9.5 3.5 7.5 4.5C6 5.3 6.5 7.5 9 8H12ZM12 8C12 5 14.5 3.5 16.5 4.5C18 5.3 17.5 7.5 15 8H12Z" fill="none" stroke="${color}" stroke-width="1.8"/>` +
                    `</g>`;
            },

            fitFontSize(text, maxWidthMm, baseSize, minSize = 1.45) {
                const len = String(text || '').length;
                if (!len) return baseSize;
                const estW = len * baseSize * 0.56;
                if (estW <= maxWidthMm) return baseSize;
                const scaled = (maxWidthMm / (len * 0.56));
                return Math.max(minSize, Number(scaled.toFixed(2)));
            },

            renderSvgCard(tplIdx, payload, forPrint = false) {
                // Thiết kế tối ưu in mực Đen trên GIẤY MÀU VÀNG (không đổ mực vàng gây trỗi màu)
                const PAPER = forPrint ? 'none' : '#FFE600';
                const KNOCKOUT = forPrint ? '#ffffff' : '#FFE600';
                const K = '#111111';
                const W = forPrint ? 'none' : '#ffffff';
                const F = "font-family=\"'Be Vietnam Pro', 'Lexend', Arial, sans-serif\"";
                const items = (payload.items || []).slice(0, 5);
                const rawCond = this.cleanTrailingPunctuation(String(payload.condText || 'Khi mua 1 sản phẩm').toUpperCase());
                const cond = this.esc(rawCond);
                const cleanGiftName = this.shortenGiftName(payload.giftName || 'Quà tặng khuyến mãi');
                const gNameSideLines = this.wrapText(cleanGiftName, 17, 3);
                const gNameWideLines = this.wrapText(cleanGiftName, 36, 2);
                const gCode = this.esc(payload.giftCode || '');

                const renderRows = (x, yStart, w, rowH, gap, style = 'plain') => {
                    // Khung SKU rộng rãi (18.4mm) để mã 13 số nằm thỏm gọn bên trong
                    const skuW = 18.4;
                    const priceW = 13.8;
                    const nameX = x + skuW + 2.2;
                    const nameMaxW = Math.max(16, w - skuW - priceW - 3.4);
                    const maxCharsPerLine = Math.max(15, Math.floor(nameMaxW / 1.08));

                    return items.map((it, idx) => {
                        const y = yStart + idx * (rowH + gap);
                        const cy = y + rowH / 2;
                        const priceStr = this.esc(this.fmtPrice(it.price));
                        const skuStr = this.esc(it.sku || '');
                        const shortNm = this.shortenProductName(it.name || '');
                        const lines = this.wrapText(shortNm, maxCharsPerLine, 2);

                        let bg = '';
                        if (style === 'pill') bg = `<rect x="${x}" y="${y}" width="${w}" height="${rowH}" rx="1.4" fill="none" stroke="${K}" stroke-width=".4"/>`;
                        else if (style === 'zebra') bg = idx % 2 === 1 ? `<rect x="${x}" y="${y}" width="${w}" height="${rowH}" fill="rgba(17,17,17,0.06)"/>` : '';
                        else if (style === 'divider' && idx > 0) bg = `<line x1="${x}" y1="${y - gap / 2}" x2="${x + w}" y2="${y - gap / 2}" stroke="${K}" stroke-width=".25" stroke-dasharray="0.9 0.6"/>`;

                        // Mã sản phẩm nằm thỏm gọn trong khung (padding trái phải rộng rãi)
                        const skuBadge = style === 'sku-black'
                            ? `<rect x="${x + 0.6}" y="${y + 1.0}" width="${skuW}" height="${rowH - 2.0}" rx="1.1" fill="${K}"/><text x="${x + 0.6 + skuW / 2}" y="${cy}" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="1.62" font-weight="800" ${F}>${skuStr}</text>`
                            : `<rect x="${x + 0.6}" y="${y + 1.0}" width="${skuW}" height="${rowH - 2.0}" rx="1.1" fill="none" stroke="${K}" stroke-width=".35"/><text x="${x + 0.6 + skuW / 2}" y="${cy}" dominant-baseline="central" text-anchor="middle" fill="${K}" font-size="1.62" font-weight="700" ${F}>${skuStr}</text>`;

                        const priceBadge = (style === 'price-pill' || style === 'zebra') && priceStr
                            ? `<rect x="${x + w - priceW}" y="${y + 0.9}" width="${priceW - 0.6}" height="${rowH - 1.8}" rx="1.2" fill="${K}"/><text x="${x + w - priceW / 2 - 0.3}" y="${cy}" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="1.95" font-weight="900" ${F}>${priceStr}</text>`
                            : `<text x="${x + w - 0.8}" y="${cy}" dominant-baseline="central" text-anchor="end" fill="${K}" font-size="2.1" font-weight="900" ${F}>${priceStr}</text>`;

                        let nameSvg = '';
                        if (lines.length >= 2 && rowH >= 6.4) {
                            const sz1 = this.fitFontSize(lines[0], nameMaxW, 1.9, 1.45);
                            const sz2 = this.fitFontSize(lines[1], nameMaxW, 1.9, 1.45);
                            const fSz = Math.min(sz1, sz2);
                            nameSvg = `<text x="${nameX}" y="${cy - 1.15}" dominant-baseline="central" fill="${K}" font-size="${fSz}" font-weight="700" ${F}>${this.esc(lines[0])}</text>` +
                                      `<text x="${nameX}" y="${cy + 1.15}" dominant-baseline="central" fill="${K}" font-size="${fSz}" font-weight="700" ${F}>${this.esc(lines[1])}</text>`;
                        } else {
                            const single = lines[0] || '';
                            const fSz = this.fitFontSize(single, nameMaxW, 2.0, 1.45);
                            nameSvg = `<text x="${nameX}" y="${cy}" dominant-baseline="central" fill="${K}" font-size="${fSz}" font-weight="700" ${F}>${this.esc(single)}</text>`;
                        }

                        return `${bg}${skuBadge}${nameSvg}${priceBadge}`;
                    }).join('');
                };

                let body = `<rect x="0" y="0" width="100" height="58" fill="${PAPER}"/>`;
                const heroGiftLines = this.wrapText(cleanGiftName, 26, 2);
                const heroSz = (maxW, base = 3.55, min = 2.05) => this.fitFontSize(heroGiftLines[0] || '', maxW, base, min);
                const hero2Sz = (maxW, base = 2.75, min = 1.75) => this.fitFontSize(heroGiftLines[1] || '', maxW, base, min);

                if (tplIdx === 0) {
                    // Mẫu 1: Nhãn TẶNG NGAY trên + Tên quà TO NỔI BẬT bên dưới + Điều kiện + 5 dòng SP
                    const gSz1 = heroSz(76, 3.65, 2.05);
                    const gSz2 = hero2Sz(76, 2.7, 1.75);
                    const condSz = this.fitFontSize(rawCond, 88, 2.75, 1.9);
                    body += `<rect x="1.8" y="1.8" width="96.4" height="54.4" rx="2.2" fill="none" stroke="${K}" stroke-width=".9"/>` +
                        `<rect x="3" y="3" width="94" height="11.4" rx="1.4" fill="${K}"/>` +
                        this.giftIconSvg(4.6, 4.8, 7.6, KNOCKOUT) +
                        `<text x="13.5" y="5.1" dominant-baseline="central" fill="${KNOCKOUT}" font-size="2.0" font-weight="900" ${F}>TẶNG NGAY · MÃ QUÀ ${gCode}</text>` +
                        `<text x="13.5" y="${heroGiftLines[1] ? 8.6 : 10.0}" dominant-baseline="central" fill="#ffffff" font-size="${gSz1}" font-weight="900" ${F}>${this.esc(heroGiftLines[0] || '')}</text>` +
                        (heroGiftLines[1] ? `<text x="13.5" y="12.2" dominant-baseline="central" fill="#ffffff" font-size="${gSz2}" font-weight="800" ${F}>${this.esc(heroGiftLines[1])}</text>` : '') +
                        `<rect x="3" y="15.1" width="94" height="4.6" rx="1.0" fill="none" stroke="${K}" stroke-width=".55"/><text x="50" y="17.4" dominant-baseline="central" text-anchor="middle" fill="${K}" font-size="${condSz}" font-weight="900" ${F}>${cond}</text>` +
                        renderRows(3, 20.3, 94, 6.6, 0.5, 'divider');
                } else if (tplIdx === 1) {
                    // Mẫu 2: Điều kiện trên + 5 thẻ bo + Chân Quà đen dưới cùng với Tên quà TO BỰ
                    const condSz = this.fitFontSize(rawCond, 88, 2.9, 2.0);
                    const gSz1 = heroSz(78, 3.4, 1.95);
                    const gSz2 = hero2Sz(78, 2.55, 1.7);
                    body += `<rect x="1.8" y="1.8" width="96.4" height="54.4" rx="2.2" fill="none" stroke="${K}" stroke-width=".9"/>` +
                        `<rect x="3" y="3" width="94" height="5.6" rx="1.2" fill="${K}"/><text x="50" y="5.8" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="${condSz}" font-weight="900" ${F}>${cond}</text>` +
                        renderRows(3.2, 9.3, 93.6, 6.3, 0.55, 'pill') +
                        `<rect x="3" y="44.2" width="94" height="10.6" rx="1.4" fill="${K}"/>` +
                        this.giftIconSvg(4.8, 46.1, 6.8, KNOCKOUT) +
                        `<text x="13" y="46.2" dominant-baseline="central" fill="${KNOCKOUT}" font-size="1.95" font-weight="900" ${F}>TẶNG NGAY · MÃ QUÀ ${gCode}</text>` +
                        `<text x="13" y="${heroGiftLines[1] ? 49.5 : 50.8}" dominant-baseline="central" fill="#ffffff" font-size="${gSz1}" font-weight="900" ${F}>${this.esc(heroGiftLines[0] || '')}</text>` +
                        (heroGiftLines[1] ? `<text x="13" y="52.9" dominant-baseline="central" fill="#ffffff" font-size="${gSz2}" font-weight="800" ${F}>${this.esc(heroGiftLines[1])}</text>` : '');
                } else if (tplIdx === 2) {
                    const gSz1 = heroSz(64, 3.45, 1.95);
                    const gSz2 = hero2Sz(64, 2.55, 1.7);
                    const condSz = this.fitFontSize(rawCond, 88, 2.8, 1.95);
                    body += `<rect x="1.8" y="1.8" width="96.4" height="54.4" rx="2.2" fill="none" stroke="${K}" stroke-width=".85"/>` +
                        `<polygon points="6,4 11,4 11,14 6,14 8.5,9" fill="#333"/>` +
                        `<polygon points="94,4 89,4 89,14 94,14 91.5,9" fill="#333"/>` +
                        `<rect x="10" y="2.8" width="80" height="11.6" rx="1.5" fill="${K}"/>` +
                        this.giftIconSvg(11.8, 4.7, 7.5, KNOCKOUT) +
                        `<text x="21" y="4.9" dominant-baseline="central" fill="${KNOCKOUT}" font-size="1.95" font-weight="900" ${F}>TẶNG NGAY · ${gCode}</text>` +
                        `<text x="21" y="${heroGiftLines[1] ? 8.5 : 9.9}" dominant-baseline="central" fill="#ffffff" font-size="${gSz1}" font-weight="900" ${F}>${this.esc(heroGiftLines[0] || '')}</text>` +
                        (heroGiftLines[1] ? `<text x="21" y="12.1" dominant-baseline="central" fill="#ffffff" font-size="${gSz2}" font-weight="800" ${F}>${this.esc(heroGiftLines[1])}</text>` : '') +
                        `<text x="50" y="17.2" dominant-baseline="central" text-anchor="middle" fill="${K}" font-size="${condSz}" font-weight="900" ${F}>${cond}</text>` +
                        renderRows(4, 20.0, 92, 6.5, 0.7, 'pill');
                } else if (tplIdx === 3) {
                    const condSz = this.fitFontSize(rawCond, 76, 2.75, 1.9);
                    const gSz1 = heroSz(69, 3.25, 1.9);
                    const gSz2 = hero2Sz(69, 2.45, 1.65);
                    body += `<path d="M10,2 H96 A2,2 0 0 1 98,4 V54 A2,2 0 0 1 96,56 H10 L2,36 V22 Z" fill="none" stroke="${K}" stroke-width=".9"/>` +
                        `<circle cx="6.2" cy="29" r="2.1" fill="#ffffff" stroke="${K}" stroke-width=".7"/>` +
                        `<rect x="13" y="3.8" width="82" height="5.6" rx="2.8" fill="${K}"/><text x="54" y="6.6" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="${condSz}" font-weight="900" ${F}>${cond}</text>` +
                        renderRows(12.5, 10.4, 83, 6.2, 0.65, 'divider') +
                        `<rect x="13" y="44.4" width="82" height="9.8" rx="2" fill="${K}"/>` +
                        this.giftIconSvg(14.8, 46.1, 6.2, KNOCKOUT) +
                        `<text x="22.5" y="46.4" dominant-baseline="central" fill="${KNOCKOUT}" font-size="1.9" font-weight="900" ${F}>TẶNG NGAY · ${gCode}</text>` +
                        `<text x="22.5" y="${heroGiftLines[1] ? 49.4 : 50.6}" dominant-baseline="central" fill="#ffffff" font-size="${gSz1}" font-weight="900" ${F}>${this.esc(heroGiftLines[0] || '')}</text>` +
                        (heroGiftLines[1] ? `<text x="22.5" y="52.4" dominant-baseline="central" fill="#ffffff" font-size="${gSz2}" font-weight="800" ${F}>${this.esc(heroGiftLines[1])}</text>` : '');
                } else if (tplIdx === 4) {
                    // Mẫu 5: Tiêu đề đôi Quà đen trái + Điều kiện phải (Tên quà TO BỰ dưới TẶNG NGAY)
                    const gBoxLines = this.wrapText(cleanGiftName, 20, 2);
                    const condLines = this.wrapText(rawCond, 18, 2);
                    const g1Sz = this.fitFontSize(gBoxLines[0] || '', 45.5, 3.3, 1.9);
                    const g2Sz = this.fitFontSize(gBoxLines[1] || '', 45.5, 2.5, 1.65);
                    const c1Sz = this.fitFontSize(condLines[0] || '', 30, 2.4, 1.75);
                    body += `<rect x="1.8" y="1.8" width="96.4" height="54.4" rx="2.2" fill="none" stroke="${K}" stroke-width=".9"/>` +
                        `<rect x="3" y="3" width="58" height="14.2" rx="1.5" fill="${K}"/>` +
                        this.giftIconSvg(4.6, 5.2, 7.2, KNOCKOUT) +
                        `<text x="13" y="5.5" dominant-baseline="central" fill="${KNOCKOUT}" font-size="1.95" font-weight="900" ${F}>TẶNG NGAY · ${gCode}</text>` +
                        `<text x="13" y="${gBoxLines[1] ? 9.5 : 11.4}" dominant-baseline="central" fill="#ffffff" font-size="${g1Sz}" font-weight="900" ${F}>${this.esc(gBoxLines[0] || '')}</text>` +
                        (gBoxLines[1] ? `<text x="13" y="13.8" dominant-baseline="central" fill="#ffffff" font-size="${g2Sz}" font-weight="800" ${F}>${this.esc(gBoxLines[1])}</text>` : '') +
                        `<rect x="62.2" y="3" width="34.8" height="14.2" rx="1.5" fill="none" stroke="${K}" stroke-width=".7"/>` +
                        `<text x="79.6" y="${condLines[1] ? 7.8 : 10.1}" dominant-baseline="central" text-anchor="middle" fill="${K}" font-size="${c1Sz}" font-weight="900" ${F}>${this.esc(condLines[0] || '')}</text>` +
                        (condLines[1] ? `<text x="79.6" y="12.5" dominant-baseline="central" text-anchor="middle" fill="${K}" font-size="${this.fitFontSize(condLines[1], 30, 2.25, 1.7)}" font-weight="900" ${F}>${this.esc(condLines[1])}</text>` : '') +
                        renderRows(3, 18.2, 94, 6.9, 0.5, 'sku-black');
                } else if (tplIdx === 5) {
                    // Mẫu 6: Sọc chéo cảnh báo 2 bên + Hộp Quà đen nổi giữa (Tên quà TO BỰ dưới TẶNG NGAY)
                    const gLines = this.wrapText(cleanGiftName, 24, 2);
                    const g1Sz = this.fitFontSize(gLines[0] || '', 55, 3.6, 2.0);
                    const g2Sz = gLines[1] ? this.fitFontSize(gLines[1], 55, 2.65, 1.7) : g1Sz;
                    const condSz = this.fitFontSize(rawCond, 88, 2.75, 1.9);

                    const stripes = [];
                    [4.2, 8.0, 11.8, 15.6, 80.6, 84.4, 88.2, 92.0].forEach((sx) => {
                        stripes.push(`<polygon points="${sx},15.8 ${sx + 2.1},5.2 ${sx + 4.1},5.2 ${sx + 2.0},15.8" fill="${K}"/>`);
                    });

                    const rowsSvg = items.map((it, idx) => {
                        const rowH = 6.5;
                        const y = 23.4 + idx * rowH;
                        const cy = y + rowH / 2;
                        const priceStr = this.esc(this.fmtPrice(it.price));
                        const skuStr = this.esc(it.sku || '');
                        const shortNm = this.shortenProductName(it.name || '');
                        const skuW = 18.4;
                        const priceW = 15.2;
                        const nameX = 3.2 + skuW + 1.5;
                        const nameMaxW = 93.6 - skuW - priceW - 3.2;
                        const lines = this.wrapText(shortNm, Math.floor(nameMaxW / 1.08), 2);

                        const rowBg = idx % 2 === 0 ? `<rect x="2.2" y="${y}" width="95.6" height="${rowH}" fill="rgba(17,17,17,0.05)"/>` : '';
                        const rowLine = idx > 0 ? `<line x1="2.2" y1="${y}" x2="97.8" y2="${y}" stroke="${K}" stroke-width=".3"/>` : '';
                        const skuBox = `<rect x="3.2" y="${y + 1.15}" width="${skuW}" height="${rowH - 2.3}" rx="1.0" fill="none" stroke="${K}" stroke-width=".32"/><text x="${3.2 + skuW / 2}" y="${cy}" dominant-baseline="central" text-anchor="middle" fill="${K}" font-size="1.6" font-weight="700" ${F}>${skuStr}</text>`;
                        const pricePill = priceStr
                            ? `<rect x="${96.8 - priceW}" y="${y + 1.0}" width="${priceW}" height="${rowH - 2.0}" rx="2.2" fill="none" stroke="${K}" stroke-width=".48"/><text x="${96.8 - priceW / 2}" y="${cy}" dominant-baseline="central" text-anchor="middle" fill="${K}" font-size="2.0" font-weight="900" ${F}>${priceStr}</text>`
                            : '';

                        let nmSvg = '';
                        if (lines.length >= 2) {
                            const fSz = Math.min(this.fitFontSize(lines[0], nameMaxW, 1.85, 1.45), this.fitFontSize(lines[1], nameMaxW, 1.85, 1.45));
                            nmSvg = `<text x="${nameX}" y="${cy - 1.1}" dominant-baseline="central" fill="${K}" font-size="${fSz}" font-weight="800" ${F}>${this.esc(lines[0])}</text>` +
                                    `<text x="${nameX}" y="${cy + 1.1}" dominant-baseline="central" fill="${K}" font-size="${fSz}" font-weight="800" ${F}>${this.esc(lines[1])}</text>`;
                        } else {
                            const fSz = this.fitFontSize(lines[0] || '', nameMaxW, 1.95, 1.45);
                            nmSvg = `<text x="${nameX}" y="${cy}" dominant-baseline="central" fill="${K}" font-size="${fSz}" font-weight="800" ${F}>${this.esc(lines[0] || '')}</text>`;
                        }
                        return `${rowBg}${rowLine}${skuBox}${nmSvg}${pricePill}`;
                    }).join('');

                    body += `<rect x="1.8" y="1.8" width="96.4" height="54.4" rx="2.5" fill="none" stroke="${K}" stroke-width="1.0"/>` +
                        stripes.join('') +
                        `<rect x="20" y="2.6" width="60" height="14.8" rx="2.0" fill="${K}"/>` +
                        `<text x="50" y="5.1" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="2.2" font-weight="900" ${F}>TẶNG NGAY · ${gCode}</text>` +
                        `<text x="50" y="${gLines[1] ? 9.3 : 11.2}" dominant-baseline="central" text-anchor="middle" fill="#ffffff" font-size="${g1Sz}" font-weight="900" ${F}>${this.esc(gLines[0] || '')}</text>` +
                        (gLines[1] ? `<text x="50" y="13.8" dominant-baseline="central" text-anchor="middle" fill="#ffffff" font-size="${g2Sz}" font-weight="800" ${F}>${this.esc(gLines[1])}</text>` : '') +
                        `<rect x="2.2" y="18.2" width="95.6" height="4.8" fill="${K}"/>` +
                        `<text x="50" y="20.6" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="${condSz}" font-weight="900" ${F}>${cond}</text>` +
                        rowsSvg;
                } else if (tplIdx === 6) {
                    const condSz = this.fitFontSize(rawCond, 88, 2.85, 1.95);
                    const gSz1 = heroSz(79, 3.4, 1.95);
                    const gSz2 = hero2Sz(79, 2.55, 1.7);
                    body += `<rect x="1.8" y="1.8" width="96.4" height="54.4" rx="2.2" fill="none" stroke="${K}" stroke-width=".85"/>` +
                        `<rect x="3" y="3" width="94" height="5.8" rx="1.2" fill="${K}"/>` +
                        `<text x="50" y="5.9" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="${condSz}" font-weight="900" ${F}>${cond}</text>` +
                        `<rect x="3" y="9.5" width="94" height="33.8" rx="1.2" fill="none" stroke="${K}" stroke-width=".45"/>` +
                        renderRows(3.8, 10.1, 92.4, 6.0, 0.6, 'divider') +
                        `<rect x="3" y="44.2" width="94" height="10.6" rx="1.4" fill="${K}"/>` +
                        this.giftIconSvg(4.8, 46.1, 6.8, KNOCKOUT) +
                        `<text x="13" y="46.2" dominant-baseline="central" fill="${KNOCKOUT}" font-size="1.95" font-weight="900" ${F}>TẶNG NGAY · MÃ QUÀ ${gCode}</text>` +
                        `<text x="13" y="${heroGiftLines[1] ? 49.5 : 50.8}" dominant-baseline="central" fill="#ffffff" font-size="${gSz1}" font-weight="900" ${F}>${this.esc(heroGiftLines[0] || '')}</text>` +
                        (heroGiftLines[1] ? `<text x="13" y="52.9" dominant-baseline="central" fill="#ffffff" font-size="${gSz2}" font-weight="800" ${F}>${this.esc(heroGiftLines[1])}</text>` : '');
                } else {
                    const gSz1 = heroSz(64, 3.5, 2.0);
                    const gSz2 = hero2Sz(64, 2.6, 1.7);
                    const condSz = this.fitFontSize(rawCond, 88, 2.6, 1.85);
                    body += `<rect x="1.8" y="1.8" width="96.4" height="54.4" rx="2.2" fill="none" stroke="${K}" stroke-width=".85"/>` +
                        `<rect x="3" y="3" width="94" height="11.6" rx="1.5" fill="none" stroke="${K}" stroke-width=".75"/>` +
                        `<rect x="4.5" y="4.6" width="16" height="8.4" rx="1" fill="${K}"/><text x="12.5" y="8.8" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="2.2" font-weight="900" ${F}>TẶNG NGAY</text>` +
                        this.giftIconSvg(21.8, 5.4, 6.8, K) +
                        `<text x="30" y="5.1" dominant-baseline="central" fill="#334155" font-size="1.85" font-weight="800" ${F}>MÃ QUÀ: ${gCode}</text>` +
                        `<text x="30" y="${heroGiftLines[1] ? 8.8 : 10.2}" dominant-baseline="central" fill="${K}" font-size="${gSz1}" font-weight="900" ${F}>${this.esc(heroGiftLines[0] || '')}</text>` +
                        (heroGiftLines[1] ? `<text x="30" y="12.3" dominant-baseline="central" fill="${K}" font-size="${gSz2}" font-weight="800" ${F}>${this.esc(heroGiftLines[1])}</text>` : '') +
                        `<rect x="3" y="15.3" width="94" height="5.0" rx="1" fill="${K}"/><text x="50" y="17.8" dominant-baseline="central" text-anchor="middle" fill="${KNOCKOUT}" font-size="${condSz}" font-weight="900" ${F}>${cond}</text>` +
                        renderRows(3, 21.0, 94, 6.5, 0.4, 'zebra');
                }

                return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 58" class="w-full h-auto block">${body}</svg>`;
            },

            renderTemplateGrid() {
                const grid = document.getElementById('public-promo-tpl-grid');
                if (!grid) return;
                const samplePayload = {
                    giftCode: '9912880001218',
                    giftName: 'Bộ 2 thớt kháng khuẩn Yoko',
                    condText: 'Khi mua 1 sản phẩm',
                    items: [
                        { sku: '1053140000551', name: 'Sữa bột Similac Eye-Q Plus số 4 850g', price: 807000 },
                        { sku: '1053140000552', name: 'Sữa bột Similac 5G số 4 850g', price: 815000 },
                        { sku: '1053140000553', name: 'Sữa bột Similac Total Protection 850g', price: 845000 }
                    ]
                };

                grid.innerHTML = this.TEMPLATE_NAMES.map((name, i) => {
                    const active = i === this.tplIndex;
                    return `
                        <button type="button" onclick="PublicPromoPrintStudio.setTemplate(${i})" class="p-2 rounded-xl border-2 ${active ? 'border-[#E60067] bg-pink-50/70 ring-2 ring-pink-200' : 'border-slate-200 bg-white hover:border-pink-300'} transition text-left cursor-pointer" title="${Utils.escapeHTML(name)}">
                            <div class="rounded overflow-hidden">${this.renderSvgCard(i, samplePayload, false)}</div>
                            <div class="text-[11px] font-extrabold ${active ? 'text-[#E60067]' : 'text-slate-700'} truncate mt-1.5 text-center">Mẫu ${i + 1}</div>
                        </button>
                    `;
                }).join('');
            },

            renderLivePreview() {
                this.renderA4Preview();
            },

            addGiftToQueue(gift, qty = 1) {
                if (!gift) return;
                this.activeGiftCode = gift.product_code;
                this.condText = PublicPromoCatalog.normalizePromoCondition(gift.promo_title);
                const payload = this.buildPayload(gift);
                if (payload.items.length === 0) {
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast('Vui lòng tick chọn ít nhất 1 sản phẩm (tối đa 5 SP)!');
                    }
                    return;
                }
                const count = Math.max(1, parseInt(qty, 10) || 1);
                for (let i = 0; i < count; i++) {
                    this.queue.push({ tplIdx: this.tplIndex, payload: JSON.parse(JSON.stringify(payload)) });
                }
                this.page = Math.max(1, Math.ceil(this.queue.length / 8));
                this.renderQueue();
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(`Đã thêm ${count} tem "${payload.giftName}" vào danh sách chờ in!`);
                }
            },

            addToQueue() {
                const gift = PublicPromoCatalog.giftList.find((g) => g.product_code === this.activeGiftCode);
                if (!gift) {
                    alert('Vui lòng chọn 1 quà ở Bước 2 trước!');
                    return;
                }
                this.addGiftToQueue(gift, 1);
            },

            updateQueueCondition(index, val) {
                if (!this.queue[index]) return;
                this.queue[index].payload.condText = String(val || '').trim() || 'Khi mua sản phẩm áp dụng';
                this.renderA4Preview();
            },

            changePage(delta) {
                const totalPages = Math.max(1, Math.ceil(this.queue.length / 8));
                this.page = Math.min(totalPages, Math.max(1, (this.page || 1) + delta));
                this.renderA4Preview();
            },

            removeFromQueue(index) {
                this.queue.splice(index, 1);
                this.renderQueue();
            },

            clearQueue() {
                if (this.queue.length === 0) return;
                this.queue = [];
                this.page = 1;
                this.renderQueue();
            },

            renderA4Preview() {
                const preview = document.getElementById('public-promo-a4-preview');
                const pageInfo = document.getElementById('public-promo-page-info');
                if (!preview) return;
                const perPage = 8;
                if (this.queue.length === 0) {
                    if (pageInfo) pageInfo.textContent = 'Tờ 1 trên 1';
                    const samplePayload = {
                        giftCode: '9912880001218',
                        giftName: 'Bộ 2 thớt kháng khuẩn Yoko',
                        condText: 'Khi mua 1 sản phẩm',
                        items: [
                            { sku: '1053140000551', name: 'Sữa bột Similac Eye-Q Plus số 4 850g', price: 807000 },
                            { sku: '1053140000552', name: 'Sữa bột Similac 5G số 4 850g', price: 815000 }
                        ]
                    };
                    preview.innerHTML = `
                        <div class="grid grid-cols-2 gap-1.5 w-full">
                            <div class="rounded overflow-hidden">${this.renderSvgCard(this.tplIndex, samplePayload, false)}</div>
                        </div>
                    `;
                    return;
                }
                const totalPages = Math.max(1, Math.ceil(this.queue.length / perPage));
                this.page = Math.min(totalPages, Math.max(1, this.page || 1));
                if (pageInfo) pageInfo.textContent = `Tờ ${this.page} trên ${totalPages}`;
                const slice = this.queue.slice((this.page - 1) * perPage, this.page * perPage);
                preview.innerHTML = `
                    <div class="grid grid-cols-2 gap-1.5 w-full">
                        ${slice.map((entry) => `<div class="rounded overflow-hidden">${this.renderSvgCard(entry.tplIdx ?? this.tplIndex, entry.payload, false)}</div>`).join('')}
                    </div>
                `;
            },

            renderQueue() {
                const cntBadge = document.getElementById('public-promo-queue-count-badge');
                const printBtn = document.getElementById('public-promo-btn-print-all');
                const bridgeBtn = document.getElementById('public-promo-btn-bridge-a4');
                const list = document.getElementById('public-promo-queue-list');
                if (cntBadge) cntBadge.textContent = `${this.queue.length} tem`;
                if (printBtn) printBtn.disabled = this.queue.length === 0;
                if (bridgeBtn) bridgeBtn.disabled = this.queue.length === 0;
                if (!list) return;

                if (this.queue.length === 0) {
                    list.innerHTML = '<div class="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">Chưa có tem khuyến mãi nào. Hãy bấm <strong>"+ Thêm"</strong> ở Bước 2!</div>';
                    this.renderA4Preview();
                    return;
                }

                list.innerHTML = this.queue.map((entry, idx) => {
                    const gObj = entry.payload.giftImage
                        ? null
                        : (PublicPromoCatalog.giftList || []).find((g) => g.product_code === entry.payload.giftCode);
                    const imgUrl = entry.payload.giftImage || (gObj ? gObj.image_url : '');
                    const isPlaceholder = PublicPromoCatalog.isPlaceholderImage(imgUrl);
                    const thumbHtml = !isPlaceholder
                        ? `<img src="${Utils.escapeHTML(imgUrl)}" referrerpolicy="no-referrer" loading="lazy" data-zoom-src="${Utils.escapeHTML(imgUrl)}" data-zoom-title="${Utils.escapeHTML(entry.payload.giftName)}" onmouseenter="AdminGiantImageZoom.show(this)" onmouseleave="AdminGiantImageZoom.hide()" class="w-11 h-11 object-contain rounded-lg border border-slate-200 bg-white cursor-zoom-in shrink-0" alt="">`
                        : `<div class="w-11 h-11 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center text-[9px] font-black shrink-0">QUÀ</div>`;

                    return `
                        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <div class="flex items-start gap-2.5">
                                ${thumbHtml}
                                <div class="min-w-0 flex-1">
                                    <div class="text-xs font-extrabold text-slate-900 leading-snug">${idx + 1}. ${Utils.escapeHTML(entry.payload.giftName)}</div>
                                    <div class="text-[10.5px] text-slate-500 mt-0.5">Mã: <span class="font-mono font-bold">${Utils.escapeHTML(entry.payload.giftCode)}</span> · ${entry.payload.items.length} SP · Mẫu ${(entry.tplIdx ?? this.tplIndex) + 1}</div>
                                </div>
                                <button type="button" onclick="PublicPromoPrintStudio.removeFromQueue(${idx})" class="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 font-bold text-xs cursor-pointer shrink-0" title="Xóa">✕</button>
                            </div>
                            <input type="text" value="${Utils.escapeHTML(entry.payload.condText || '')}" oninput="PublicPromoPrintStudio.updateQueueCondition(${idx}, this.value)" class="ava-input text-xs py-1 px-2.5 w-full font-semibold bg-white" placeholder="Điều kiện tặng quà...">
                        </div>
                    `;
                }).join('');
                this.renderA4Preview();
            },

            printNow(singleCurrent) {
                let jobs = [];
                if (singleCurrent) {
                    const gift = PublicPromoCatalog.giftList.find((g) => g.product_code === this.activeGiftCode);
                    if (!gift) {
                        alert('Vui lòng chọn 1 quà ở Bước 2 trước!');
                        return;
                    }
                    const payload = this.buildPayload(gift);
                    if (payload.items.length === 0) {
                        alert('Vui lòng tick chọn ít nhất 1 sản phẩm!');
                        return;
                    }
                    jobs = [{ tplIdx: this.tplIndex, payload }];
                } else {
                    if (this.queue.length === 0) {
                        alert('Danh sách chờ in Khuyến Mãi đang trống!');
                        return;
                    }
                    jobs = this.queue;
                }

                const perPage = 8; // 2 cột x 4 hàng (100x58mm) trên khổ A4
                const pages = [];
                for (let i = 0; i < jobs.length; i += perPage) {
                    pages.push(jobs.slice(i, i + perPage));
                }

                const pagesHtml = pages.map((pg) => `
                    <div class="a4-sheet">
                        ${pg.map((j) => `<div class="promo-slot">${this.renderSvgCard(j.tplIdx, j.payload, true)}</div>`).join('')}
                    </div>
                `).join('');

                const w = window.open('', '_blank', 'width=980,height=780');
                if (!w) {
                    alert('Trình duyệt đang chặn cửa sổ bật lên (Popup). Vui lòng cho phép để in!');
                    return;
                }
                w.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>In Tem Khuyến Mãi AVAKids (Giấy Vàng)</title>
                <link rel="preconnect" href="https://fonts.googleapis.com">
                <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
                <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@600;700;800;900&family=Lexend:wght@700;800;900&display=swap" rel="stylesheet">
                <style>
                    @page { size: A4 portrait; margin: 0; }
                    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    body { margin: 0; padding: 0; background: #f1f5f9; font-family: 'Be Vietnam Pro', 'Lexend', Arial, sans-serif; }
                    .a4-sheet { width: 210mm; height: 296.4mm; margin: 6mm auto; background: #fff; display: grid; grid-template-columns: repeat(2, 97mm); grid-auto-rows: 58mm; gap: 3.5mm; justify-content: center; align-content: start; padding: 5mm; overflow: hidden; page-break-after: always; break-after: page; }
                    .a4-sheet:last-child { page-break-after: auto; break-after: auto; }
                    .promo-slot { width: 97mm; height: 58mm; overflow: hidden; }
                    .promo-slot svg { width: 100%; height: 100%; display: block; }
                    @media print { body { background: #fff; } .a4-sheet { margin: 0; } }
                </style></head><body>${pagesHtml}<script>window.onload=function(){ var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve(); ready.then(function(){ setTimeout(function(){ window.print(); }, 250); }); };<\/script></body></html>`);
                w.document.close();
            },

            async printToA4Bridge() {
                if (typeof AvaA4Bridge === 'undefined') return;
                await AvaA4Bridge.printPromoStudio();
            }
        };
        if (typeof window !== 'undefined') window.PublicPromoPrintStudio = PublicPromoPrintStudio;

                const SvgPopupStudio = {
            kind: 'ngang', // 'lucgiac' | 'ngang' | 'muatang' | 'a8' | 'legacy'
            a8Variant: 'tall', // 'tall' (50x70.5) | 'short' (52.5x50)
            tplIndex: 0,
            paper: 'A4', // 'A4' | 'A5'
            page: 1,
            showPct: true,
            showGift: true,
            showDk: true,

            KINDS: {
                lucgiac: { label: 'Popup Lục Giác', wMm: 66, hMm: 57.4, perPage: { A4: 12, A5: 6 }, cols: { A4: 3, A5: 3 }, sheetW: { A4: 210, A5: 210 }, sheetH: { A4: 297, A5: 148 } },
                ngang: { label: 'Popup Ngang', wMm: 100, hMm: 46, perPage: { A4: 12, A5: 6 }, cols: { A4: 2, A5: 2 }, sheetW: { A4: 210, A5: 210 }, sheetH: { A4: 297, A5: 148 } },
                muatang: { label: 'Mua gì tặng gì', wMm: 100, hMm: 46, perPage: { A4: 12, A5: 6 }, cols: { A4: 2, A5: 2 }, sheetW: { A4: 210, A5: 210 }, sheetH: { A4: 297, A5: 148 } },
                a8: { label: 'In Popup A8', wMm: 50, hMm: 70.5, perPage: { A4: 16, A5: 8 }, cols: { A4: 4, A5: 4 }, sheetW: { A4: 210, A5: 210 }, sheetH: { A4: 297, A5: 148 } },
                a8t: { label: 'In Popup A8 Thấp', wMm: 52.5, hMm: 50, perPage: { A4: 20, A5: 8 }, cols: { A4: 5, A5: 2 }, sheetW: { A4: 297, A5: 148 }, sheetH: { A4: 210, A5: 210 } }
            },

            activeRenderKind() {
                return (this.kind === 'a8' && this.a8Variant === 'short') ? 'a8t' : this.kind;
            },

            embeddedFontCssPromise: null,

            async ensureBrowserFontsLoaded() {
                if (!document.fonts || typeof document.fonts.load !== 'function') return;
                const specs = [
                    "800 40px 'Lexend'",
                    "400 40px 'Anton'",
                    "800 40px 'Barlow Condensed'",
                    "800 40px 'Baloo 2'",
                    "400 40px 'Alfa Slab One'",
                    "900 40px 'Saira Extra Condensed'"
                ];
                try {
                    await Promise.all(specs.flatMap((sp) => [
                        document.fonts.load(sp, 'A9'),
                        document.fonts.load(sp, 'ĐẢƯĂƠÊÔ')
                    ]));
                } catch (_) {}
            },

            async getEmbeddedFontCss() {
                if (this.embeddedFontCssPromise) return this.embeddedFontCssPromise;
                this.embeddedFontCssPromise = (async () => {
                    try {
                        const cssUrl = 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@600;700;800;900&family=Lexend:wght@700;800;900&family=Barlow+Condensed:wght@800&family=Baloo+2:wght@800&family=Alfa+Slab+One&family=Saira+Extra+Condensed:wght@900&family=Anton&display=swap';
                        const res = await fetch(cssUrl);
                        if (!res.ok) return '';
                        let cssText = await res.text();
                        const urls = Array.from(new Set(cssText.match(/https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2/g) || []));
                        const map = new Map();
                        await Promise.all(urls.map(async (u) => {
                            try {
                                const r = await fetch(u);
                                if (!r.ok) return;
                                const blob = await r.blob();
                                const b64 = await new Promise((resolve) => {
                                    const fr = new FileReader();
                                    fr.onload = () => resolve(fr.result);
                                    fr.readAsDataURL(blob);
                                });
                                map.set(u, b64);
                            } catch (_) {}
                        }));
                        map.forEach((b64, u) => {
                            cssText = cssText.split(u).join(b64);
                        });
                        return cssText;
                    } catch (_) {
                        return '';
                    }
                })();
                return this.embeddedFontCssPromise;
            },

            init() {
                this.setKind('ngang');
                this.ensureBrowserFontsLoaded().then(() => {
                    MAUIN.clearMetrics();
                    this.renderTemplateGrid();
                    this.renderSheetPreview();
                });
                if (document.fonts && document.fonts.ready) {
                    document.fonts.ready.then(() => {
                        MAUIN.clearMetrics();
                        this.renderTemplateGrid();
                        this.renderSheetPreview();
                    });
                }
            },

            esc(s) {
                return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            },

            parseNum(val) {
                const digits = String(val || '').replace(/[^\d]/g, '');
                return digits ? Number(digits) : 0;
            },

            formatHsdValue(rawVal) {
                const s = String(rawVal || '').trim().replace(/^hsd\s*[:：]?\s*/i, '').trim();
                if (!s || /^AVAKIDS$/i.test(s)) return '';
                const digitsOnly = s.replace(/\s+/g, '');
                if (/^\d{8}$/.test(digitsOnly)) {
                    return `${digitsOnly.slice(0, 2)}/${digitsOnly.slice(2, 4)}/${digitsOnly.slice(4, 8)}`;
                }
                if (/^\d{6}$/.test(digitsOnly)) {
                    return `${digitsOnly.slice(0, 2)}/${digitsOnly.slice(2, 4)}/20${digitsOnly.slice(4, 6)}`;
                }
                return s.replace(/-/g, '/');
            },

            toMauinItem(raw) {
                const gia = this.parseNum(raw?.price);
                const cuRaw = this.parseNum(raw?.originalPrice);
                const cu = cuRaw > gia ? cuRaw : 0;
                const rawDate = String(raw?.date || '').trim();
                const isNear = Boolean(raw?.isNearExpiry);
                const formattedHsd = this.formatHsdValue(rawDate);
                const cleanAd = /^AVAKIDS$/i.test(rawDate)
                    ? ''
                    : (isNear && formattedHsd ? `HSD : ${formattedHsd}` : rawDate.replace(/\s+[-–]\s+/, ' đến '));
                return {
                    n: String(raw?.name || '').trim() || 'Tên sản phẩm',
                    gia: gia > 0 ? gia : 489000,
                    cu,
                    kpt: !this.showPct,
                    hsd: formattedHsd || (isNear ? '' : '15/02/2027'),
                    qua: this.kind !== 'muatang' && !this.showGift ? '' : String(raw?.promo || '').trim(),
                    dk: !this.showDk ? '' : String(raw?.dk || '').trim(),
                    ad: cleanAd,
                    mua: String(raw?.name || '').trim() || '5 lon sữa Nan'
                };
            },

            getSampleItem() {
                const list = (typeof ProductController !== 'undefined' && Array.isArray(ProductController.products)) ? ProductController.products : [];
                const first = list.find((p) => Number(p.quantity ?? 1) > 0 && p.promo) || list.find((p) => Number(p.quantity ?? 1) > 0) || list[0];
                if (first) return this.toMauinItem(first);
                if (this.kind === 'lucgiac') return { n: 'Sữa bột Similac 5G 850g', gia: 41000, cu: 82000, kpt: !this.showPct, hsd: '15/02/2027', qua: '', dk: '', ad: '' };
                if (this.kind === 'muatang') return { n: '5 lon sữa Nan', gia: 0, cu: 0, kpt: true, hsd: '', qua: 'Nồi chiên không dầu', dk: '', ad: '01/01 - 31/01', mua: '5 lon sữa Nan' };
                return { n: 'Sữa bột Similac 5G 2+ 850g', gia: 692700, cu: 815000, kpt: !this.showPct, hsd: '', qua: this.showGift ? 'Đèn bàn LED' : '', dk: '', ad: '01/01 đến 31/01', mua: '' };
            },

            getActiveQueueItems() {
                const list = (typeof ProductController !== 'undefined' && Array.isArray(ProductController.products)) ? ProductController.products : [];
                const expanded = [];
                list.forEach((p) => {
                    const qty = Math.max(0, parseInt(p.quantity ?? 1, 10) || 0);
                    if (qty <= 0) return;
                    const item = this.toMauinItem(p);
                    for (let q = 0; q < qty; q++) expanded.push(item);
                });
                return expanded;
            },

            setA8Variant(variant) {
                this.a8Variant = variant === 'short' ? 'short' : 'tall';
                this.page = 1;
                const bTall = document.getElementById('svg-a8-btn-tall');
                const bShort = document.getElementById('svg-a8-btn-short');
                const onCls = 'px-3 py-1.5 rounded-lg bg-[#e0086f] text-white shadow-sm cursor-pointer';
                const offCls = 'px-3 py-1.5 rounded-lg bg-white border border-pink-200 text-[#6b2149] hover:border-[#e0086f] cursor-pointer';
                if (bTall) bTall.className = this.a8Variant === 'tall' ? onCls : offCls;
                if (bShort) bShort.className = this.a8Variant === 'short' ? onCls : offCls;

                const rk = this.activeRenderKind();
                const cfg = this.KINDS[rk];
                const badge = document.getElementById('svg-kind-spec-badge');
                if (badge) badge.classList.add('hidden');

                this.renderTemplateGrid();
                this.renderSheetPreview();
            },

            setKind(kind) {
                this.kind = this.KINDS[kind] || kind === 'legacy' ? kind : 'ngang';
                this.tplIndex = 0;
                this.page = 1;

                ['lucgiac', 'ngang', 'muatang', 'a8', 'legacy'].forEach((k) => {
                    const btn = document.getElementById(`svg-kind-btn-${k}`);
                    if (btn) btn.classList.toggle('active', k === this.kind);
                });

                const isLegacy = this.kind === 'legacy';
                const svgCard = document.getElementById('svg-template-selector-card');
                const oldStep1 = document.getElementById('ava-step1-template-card');
                const svgPreviewCol = document.getElementById('svg-sticky-preview-col');
                const oldPreviewCol = document.getElementById('ava-live-preview-col');
                const step2Card = document.getElementById('ava-step2-input-card');
                const step3Card = document.getElementById('ava-step3-queue-card');
                const stepper = document.getElementById('ava-popup-stepper');
                const leftCol = document.getElementById('ava-step-left-col');
                const stickyBar = document.getElementById('home-sticky-queue-bar');
                const a8Bar = document.getElementById('svg-a8-size-bar');

                if (svgCard) svgCard.classList.toggle('hidden', isLegacy);
                if (svgPreviewCol) svgPreviewCol.classList.toggle('hidden', isLegacy);
                if (oldStep1) oldStep1.classList.toggle('hidden', !isLegacy);
                if (oldPreviewCol) oldPreviewCol.classList.toggle('hidden', !isLegacy);
                if (stepper) stepper.classList.add('hidden');
                if (a8Bar) a8Bar.classList.toggle('hidden', this.kind !== 'a8');
                if (leftCol) {
                    leftCol.classList.remove('lg:col-span-12');
                    leftCol.classList.add('lg:col-span-8', 'xl:col-span-9');
                }
                if (step2Card) step2Card.classList.remove('hidden');
                if (step3Card) step3Card.classList.remove('hidden');
                if (stickyBar) stickyBar.classList.add('hidden');
                const legacyPrintBtn = document.getElementById('home-open-preview-btn');
                if (legacyPrintBtn) legacyPrintBtn.classList.toggle('hidden', !isLegacy);

                if (isLegacy) {
                    if (window.TemplateEngine && typeof TemplateEngine.renderLivePreview === 'function') {
                        TemplateEngine.renderLivePreview();
                    }
                    return;
                }

                const rk = this.activeRenderKind();
                const cfg = this.KINDS[rk];
                const names = MAUIN.names(rk);
                const badge = document.getElementById('svg-kind-spec-badge');
                if (badge) badge.classList.add('hidden');

                const pctWrap = document.getElementById('svg-opt-pct-wrap');
                const giftWrap = document.getElementById('svg-opt-gift-wrap');
                const dkWrap = document.getElementById('svg-opt-dk-wrap');
                if (pctWrap) pctWrap.classList.toggle('hidden', this.kind === 'muatang');
                if (giftWrap) giftWrap.classList.toggle('hidden', this.kind === 'lucgiac' || this.kind === 'muatang');
                if (dkWrap) dkWrap.classList.toggle('hidden', this.kind === 'lucgiac');

                this.syncQueueTableColumns();
                this.renderTemplateGrid();
                this.renderSheetPreview();
            },

            syncQueueTableColumns() {
                const isMuaTang = this.kind === 'muatang';
                const isLucGiac = this.kind === 'lucgiac';
                const thName = document.getElementById('th-col-name');
                const thPromo = document.getElementById('th-col-promo');
                const thDate = document.getElementById('th-col-date');
                const thOrig = document.getElementById('th-orig-price');
                const thSale = document.getElementById('th-sale-price');
                if (thName) thName.textContent = isMuaTang ? 'Mua gì' : 'Tên sản phẩm';
                if (thPromo) thPromo.textContent = isMuaTang ? 'Tặng gì' : 'Khuyến mãi';
                if (thDate) thDate.textContent = isLucGiac ? 'Hạn sử dụng (HSD)' : 'TG áp dụng';
                if (thOrig) thOrig.classList.toggle('hidden', isMuaTang);
                if (thSale) thSale.classList.toggle('hidden', isMuaTang);
                document.querySelectorAll('.js-col-price-cell').forEach((td) => {
                    td.classList.toggle('hidden', isMuaTang);
                });
            },

            selectTemplate(idx) {
                this.tplIndex = idx;
                this.renderTemplateGrid();
                this.renderSheetPreview();
            },

            setPaper(paper) {
                this.paper = paper === 'A5' ? 'A5' : 'A4';
                this.page = 1;
                const b4 = document.getElementById('svg-paper-A4');
                const b5 = document.getElementById('svg-paper-A5');
                const onCls = 'px-2.5 py-1 rounded-md bg-[#e0086f] text-white cursor-pointer';
                const offCls = 'px-2.5 py-1 rounded-md text-[#6b2149] hover:text-[#e0086f] cursor-pointer';
                if (b4) b4.className = this.paper === 'A4' ? onCls : offCls;
                if (b5) b5.className = this.paper === 'A5' ? onCls : offCls;
                this.renderSheetPreview();
            },

            onOptionChange() {
                this.showPct = Boolean(document.getElementById('svg-opt-show-pct')?.checked);
                this.showGift = Boolean(document.getElementById('svg-opt-show-gift')?.checked);
                this.showDk = Boolean(document.getElementById('svg-opt-show-dk')?.checked);
                this.renderTemplateGrid();
                this.renderSheetPreview();
            },

            async toggleAllQuantities() {
                if (typeof ProductController === 'undefined' || !Array.isArray(ProductController.products)) return;
                const hasAny = ProductController.products.some((p) => Number(p.quantity ?? 1) > 0);
                const nextQty = hasAny ? 0 : 1;
                ProductController.products.forEach((p) => { p.quantity = nextQty; });
                const btn = document.getElementById('svg-btn-toggle-qty');
                if (btn) btn.textContent = nextQty === 0 ? 'Mỗi món 1 tem' : 'Bỏ chọn hết';
                ProductController.renderTable(ProductController.products);
                ProductController.updateCounters();
            },

            syncFromProducts() {
                if (this.kind === 'legacy') return;
                const btn = document.getElementById('svg-btn-toggle-qty');
                if (btn && typeof ProductController !== 'undefined') {
                    const hasAny = ProductController.products.some((p) => Number(p.quantity ?? 1) > 0);
                    btn.textContent = hasAny ? 'Bỏ chọn hết' : 'Mỗi món 1 tem';
                }
                this.syncQueueTableColumns();
                this.renderTemplateGrid();
                this.renderSheetPreview();
            },

            changePage(delta) {
                const items = this.getActiveQueueItems();
                const cfg = this.KINDS[this.activeRenderKind()];
                if (!cfg) return;
                const perPage = cfg.perPage[this.paper] || 12;
                const totalPages = Math.max(1, Math.ceil(items.length / perPage));
                this.page = Math.min(totalPages, Math.max(1, this.page + delta));
                this.renderSheetPreview();
            },

            renderTemplateGrid() {
                if (this.kind === 'legacy') return;
                const grid = document.getElementById('svg-template-grid');
                if (!grid) return;
                grid.className = this.kind === 'a8'
                    ? 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5'
                    : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5';
                const rk = this.activeRenderKind();
                const names = MAUIN.names(rk);
                const sample = this.getSampleItem();
                grid.innerHTML = names.map((tplName, idx) => {
                    const active = idx === this.tplIndex;
                    return `
                        <button type="button" onclick="SvgPopupStudio.selectTemplate(${idx})" class="svg-tpl-card ${active ? 'active' : ''}">
                            <div class="svg-tpl-thumb">${MAUIN.render(rk, idx, sample, true)}</div>
                            <div class="text-[11px] font-extrabold text-center ${active ? 'text-[#e0086f]' : 'text-slate-700'} truncate">
                                Mẫu ${idx + 1}
                            </div>
                        </button>
                    `;
                }).join('');
            },

            renderSheetPreview() {
                if (this.kind === 'legacy') return;
                const rk = this.activeRenderKind();
                const cfg = this.KINDS[rk];
                const paperEl = document.getElementById('svg-sheet-paper');
                const indEl = document.getElementById('svg-page-indicator');
                const btnPrint = document.getElementById('svg-btn-print');
                const btnPdf = document.getElementById('svg-btn-pdf');
                const btnBridgeA4 = document.getElementById('svg-btn-bridge-a4');
                if (!cfg || !paperEl) return;

                const items = this.getActiveQueueItems();
                const perPage = cfg.perPage[this.paper] || 12;
                const cols = cfg.cols[this.paper] || 2;
                const sw = cfg.sheetW[this.paper] || 210;
                const sh = cfg.sheetH[this.paper] || 297;
                const totalPages = Math.max(1, Math.ceil(items.length / perPage));
                if (this.page > totalPages) this.page = totalPages;

                if (indEl) indEl.textContent = `Tờ ${this.page} trên ${totalPages}`;
                paperEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
                paperEl.style.aspectRatio = `${sw} / ${sh}`;

                if (items.length === 0) {
                    const sample = this.getSampleItem();
                    paperEl.innerHTML = `<div class="col-span-full opacity-60 max-w-[260px] mx-auto">${MAUIN.render(rk, this.tplIndex, sample, true)}</div>`;
                    if (btnPrint) { btnPrint.disabled = true; btnPrint.textContent = 'Nhập số lượng để in'; }
                    if (btnPdf) btnPdf.disabled = true;
                    if (btnBridgeA4) btnBridgeA4.disabled = true;
                    return;
                }

                const slice = items.slice((this.page - 1) * perPage, this.page * perPage);
                let overflowCount = 0;
                paperEl.innerHTML = slice.map((it) => {
                    const ov = checkCardTextOverflow(it, rk);
                    if (ov.hasOverflow) {
                        overflowCount++;
                        const tip = typeof Utils !== 'undefined' ? Utils.escapeHTML(ov.warnings.join(' | ')) : ov.warnings.join(' | ');
                        return `<div class="relative ring-2 ring-amber-400 rounded" title="${tip}"><span class="absolute top-0.5 right-0.5 z-10 px-1 py-0.5 rounded bg-amber-500 text-white text-[9px] font-black leading-none shadow pointer-events-none">⚠ Chữ dài</span>${MAUIN.render(rk, this.tplIndex, it, true)}</div>`;
                    }
                    return `<div>${MAUIN.render(rk, this.tplIndex, it, true)}</div>`;
                }).join('');

                if (overflowCount > 0 && typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(`⚠️ Có ${overflowCount} tem chữ hơi dài — kiểm tra viền vàng trên preview!`);
                }

                if (btnPrint) {
                    btnPrint.disabled = false;
                    btnPrint.textContent = `In ${items.length} tem, ${totalPages} tờ ${this.paper}`;
                }
                if (btnPdf) btnPdf.disabled = false;
                if (btnBridgeA4) btnBridgeA4.disabled = false;
            },

            async printToA4Bridge() {
                if (typeof AvaA4Bridge === 'undefined') return;
                await AvaA4Bridge.printSvgStudio();
            },

            printSheetsNow() {
                MAUIN.clearMetrics();
                const items = this.getActiveQueueItems();
                const rk = this.activeRenderKind();
                const cfg = this.KINDS[rk];
                if (!cfg || items.length === 0) return;

                const host = document.getElementById('svg-print-host');
                if (!host) return;
                const perPage = cfg.perPage[this.paper] || 12;
                const cols = cfg.cols[this.paper] || 2;
                const sw = cfg.sheetW[this.paper] || 210;
                const sh = cfg.sheetH[this.paper] || 297;
                const totalPages = Math.ceil(items.length / perPage);

                let styleEl = document.getElementById('svg-print-page-style');
                if (!styleEl) {
                    styleEl = document.createElement('style');
                    styleEl.id = 'svg-print-page-style';
                    document.head.appendChild(styleEl);
                }
                styleEl.textContent = `@media print { @page { size: ${sw}mm ${sh}mm; margin: 0; } }`;

                // Tính chính xác padding & gap cho từng khổ tem để tổng kích thước luôn nhỏ hơn khổ giấy (chống nhảy trang)
                let padCss = '3mm 2mm';
                let colGap = 3;
                let rowGap = 2.5;
                if (rk === 'ngang' || rk === 'muatang') {
                    padCss = this.paper === 'A5' ? '1.5mm 2mm' : '2.5mm 2mm';
                    colGap = 3;
                    rowGap = this.paper === 'A5' ? 1.8 : 2.5;
                } else if (rk === 'lucgiac') {
                    padCss = '3mm 2mm';
                    colGap = 2.5;
                    rowGap = 3.5;
                } else if (rk === 'a8') {
                    padCss = this.paper === 'A5' ? '1.5mm 2mm' : '2.5mm 2mm';
                    colGap = 1.6;
                    rowGap = this.paper === 'A5' ? 1.8 : 2.2;
                } else if (rk === 'a8t') {
                    padCss = '1.5mm 3mm';
                    colGap = 3;
                    rowGap = 1.5;
                }
                const safePageH = Number((sh - 0.6).toFixed(1));

                const pageHtml = [];
                for (let p = 0; p < totalPages; p++) {
                    const slice = items.slice(p * perPage, (p + 1) * perPage);
                    const cards = slice.map((it) => `<div style="width:${cfg.wMm}mm;height:${cfg.hMm}mm;overflow:hidden;">${MAUIN.render(rk, this.tplIndex, it, false)}</div>`).join('');
                    pageHtml.push(`<div class="svg-print-page" style="grid-template-columns:repeat(${cols},${cfg.wMm}mm);grid-auto-rows:${cfg.hMm}mm;column-gap:${colGap}mm;row-gap:${rowGap}mm;padding:${padCss};width:${sw}mm;height:${safePageH}mm;">${cards}</div>`);
                }
                host.innerHTML = pageHtml.join('');

                document.body.classList.add('printing-svg-studio');
                void host.offsetHeight;
                const cleanup = () => {
                    document.body.classList.remove('printing-svg-studio');
                    window.removeEventListener('afterprint', cleanup);
                };
                window.addEventListener('afterprint', cleanup);
                window.print();
            },

            async printSheets() {
                if (this._fontsReady) {
                    this.printSheetsNow();
                    return;
                }
                await this.ensureBrowserFontsLoaded();
                this._fontsReady = true;
                this.printSheetsNow();
            },

            async svgToPngDataUrl(svgMarkup, pxW, pxH) {
                await this.ensureBrowserFontsLoaded();
                const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
                const svgEl = doc.documentElement;
                const vb = (svgEl.getAttribute('viewBox') || '0 0 100 58').trim().split(/[\s,]+/).map(Number);
                const vw = vb[2] || 100;
                const vh = vb[3] || 58;

                // 1) Vẽ toàn bộ hình khối vector (bỏ <text>) bằng SVG -> Canvas
                const shapesDoc = doc.cloneNode(true);
                const shapesSvg = shapesDoc.documentElement;
                shapesSvg.setAttribute('width', String(pxW));
                shapesSvg.setAttribute('height', String(pxH));
                shapesSvg.setAttribute('preserveAspectRatio', 'none');
                shapesSvg.querySelectorAll('text').forEach((t) => t.remove());
                const shapesMarkup = new XMLSerializer().serializeToString(shapesSvg);

                const blob = new Blob([shapesMarkup], { type: 'image/svg+xml;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                try {
                    const img = await new Promise((resolve, reject) => {
                        const el = new Image();
                        el.onload = () => resolve(el);
                        el.onerror = reject;
                        el.src = url;
                    });
                    const canvas = document.createElement('canvas');
                    canvas.width = pxW;
                    canvas.height = pxH;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(0, 0, pxW, pxH);
                    ctx.drawImage(img, 0, 0, pxW, pxH);

                    // 2) Vẽ toàn bộ <text> trực tiếp bằng Canvas 2D (dùng đúng document.fonts đã nạp -> khớp 100% với phép đo MAUIN)
                    const sx = pxW / vw;
                    const sy = pxH / vh;
                    ctx.save();
                    ctx.scale(sx, sy);

                    const clipMap = new Map();
                    svgEl.querySelectorAll('clipPath[id]').forEach((cp) => {
                        const p = cp.querySelector('path[d]');
                        if (p) clipMap.set(cp.getAttribute('id'), p.getAttribute('d'));
                    });

                    const parseTransforms = (attr) => {
                        const ops = [];
                        const s = String(attr || '');
                        const re = /(translate|scale)\(([^)]+)\)/g;
                        let m;
                        while ((m = re.exec(s)) !== null) {
                            const nums = m[2].trim().split(/[\s,]+/).map(Number);
                            ops.push({ type: m[1], nums });
                        }
                        return ops;
                    };

                    const drawNode = (node) => {
                        if (!node || node.nodeType !== 1) return;
                        const tag = node.tagName.toLowerCase();
                        if (tag === 'defs' || tag === 'clippath') return;

                        if (tag === 'g') {
                            ctx.save();
                            const tr = node.getAttribute('transform');
                            if (tr) {
                                for (const op of parseTransforms(tr)) {
                                    if (op.type === 'translate') ctx.translate(op.nums[0] || 0, op.nums[1] || 0);
                                    else if (op.type === 'scale') ctx.scale(op.nums[0] ?? 1, op.nums[1] ?? op.nums[0] ?? 1);
                                }
                            }
                            const cpAttr = node.getAttribute('clip-path') || '';
                            const cpMatch = cpAttr.match(/url\(#([^)]+)\)/);
                            if (cpMatch && clipMap.has(cpMatch[1]) && typeof Path2D !== 'undefined') {
                                ctx.clip(new Path2D(clipMap.get(cpMatch[1])));
                            }
                            Array.from(node.children).forEach(drawNode);
                            ctx.restore();
                            return;
                        }

                        if (tag === 'text') {
                            const txt = node.textContent || '';
                            if (!txt) return;
                            const x = Number(node.getAttribute('x') || 0);
                            const y = Number(node.getAttribute('y') || 0);
                            const fz = Number(node.getAttribute('font-size') || 4);
                            const fw = node.getAttribute('font-weight') || '700';
                            const ff = node.getAttribute('font-family') || "'Be Vietnam Pro', sans-serif";
                            const fill = node.getAttribute('fill') || '#111111';
                            const anchor = node.getAttribute('text-anchor') || 'start';
                            const db = node.getAttribute('dominant-baseline') || '';

                            ctx.save();
                            // Scale 100px font down by fz/100 để tránh làm tròn subpixel khi fz nhỏ (2..10mm)
                            const sc = fz / 100;
                            ctx.translate(x, y);
                            ctx.scale(sc, sc);
                            ctx.font = `${fw} 100px ${ff}`;
                            ctx.fillStyle = fill;
                            ctx.textAlign = anchor === 'middle' ? 'center' : (anchor === 'end' ? 'right' : 'left');
                            ctx.textBaseline = db === 'central' ? 'middle' : 'alphabetic';
                            ctx.fillText(txt, 0, 0);
                            ctx.restore();
                            return;
                        }

                        if (tag === 'svg') {
                            Array.from(node.children).forEach(drawNode);
                        }
                    };

                    drawNode(svgEl);
                    ctx.restore();
                    return canvas.toDataURL('image/png');
                } finally {
                    URL.revokeObjectURL(url);
                }
            },

            async downloadPdf() {
                const items = this.getActiveQueueItems();
                const rk = this.activeRenderKind();
                const cfg = this.KINDS[rk];
                if (!cfg || items.length === 0) return;
                if (typeof window.jspdf === 'undefined' || !window.jspdf.jsPDF) {
                    alert('Thư viện jsPDF đang tải. Vui lòng thử lại sau vài giây.');
                    return;
                }

                const btn = document.getElementById('svg-btn-pdf');
                if (btn) { btn.disabled = true; btn.textContent = 'Đang tạo file PDF...'; }

                try {
                    await this.ensureBrowserFontsLoaded();
                    MAUIN.clearMetrics();
                    await this.getEmbeddedFontCss();
                    const sw = cfg.sheetW[this.paper] || 210;
                    const sh = cfg.sheetH[this.paper] || 297;
                    const isLand = sw > sh;
                    const fmt = this.paper === 'A5' ? 'a5' : 'a4';
                    const doc = new window.jspdf.jsPDF({
                        orientation: isLand ? 'landscape' : 'portrait',
                        unit: 'mm',
                        format: fmt
                    });
                    const perPage = cfg.perPage[this.paper] || 12;
                    const cols = cfg.cols[this.paper] || 2;
                    const totalPages = Math.ceil(items.length / perPage);
                    const gapMm = rk === 'a8t' ? 1.5 : 2;
                    const totalGridW = cols * cfg.wMm + (cols - 1) * gapMm;
                    const startX = Math.max(4, (sw - totalGridW) / 2);
                    const startY = 6;
                    const pxW = Math.round(cfg.wMm * 10);
                    const pxH = Math.round(cfg.hMm * 10);

                    for (let p = 0; p < totalPages; p++) {
                        if (p > 0) doc.addPage(fmt, isLand ? 'landscape' : 'portrait');
                        const slice = items.slice(p * perPage, (p + 1) * perPage);
                        for (let i = 0; i < slice.length; i++) {
                            const c = i % cols;
                            const r = Math.floor(i / cols);
                            const x = startX + c * (cfg.wMm + gapMm);
                            const y = startY + r * (cfg.hMm + gapMm);
                            const svg = MAUIN.render(rk, this.tplIndex, slice[i], false);
                            const png = await this.svgToPngDataUrl(svg, pxW, pxH);
                            doc.addImage(png, 'PNG', x, y, cfg.wMm, cfg.hMm);
                        }
                    }
                    doc.save(`AVAKids_Popup_${rk}_${this.paper}.pdf`);
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã tải PDF (${items.length} tem, ${totalPages} tờ ${this.paper})!`);
                    }
                } catch (err) {
                    alert('Lỗi tạo PDF: ' + err.message);
                } finally {
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = '📄 Tải PDF';
                    }
                }
            }
        };
        if (typeof window !== 'undefined') window.SvgPopupStudio = SvgPopupStudio;

        const SavedPopupSets = {
            KEY: 'avakids_saved_popup_sets_v1',
            getAll() {
                try {
                    const raw = localStorage.getItem(this.KEY);
                    const arr = raw ? JSON.parse(raw) : [];
                    return Array.isArray(arr) ? arr : [];
                } catch (_) { return []; }
            },
            saveAll(arr) {
                try { localStorage.setItem(this.KEY, JSON.stringify(arr)); } catch (_) {}
                this.renderSelect();
            },
            renderSelect() {
                const sel = document.getElementById('saved-sets-select');
                if (!sel) return;
                const list = this.getAll();
                const curVal = sel.value;
                sel.innerHTML = `<option value="">-- Chọn bộ tem đã lưu (${list.length}) --</option>` +
                    list.map((s) => `<option value="${Utils.escapeHTML(s.id)}">${Utils.escapeHTML(s.name)} (${(s.items || []).length} SP)</option>`).join('');
                if (curVal && list.some((s) => s.id === curVal)) sel.value = curVal;
            },
            saveCurrent() {
                const list = (typeof ProductController !== 'undefined' && Array.isArray(ProductController.products)) ? ProductController.products : [];
                if (list.length === 0) {
                    alert('Danh sách chờ in đang trống, hãy thêm ít nhất 1 sản phẩm trước khi lưu!');
                    return;
                }
                const defName = `Bộ tem ${new Date().toLocaleDateString('vi-VN')} (${list.length} SP)`;
                const name = prompt('Đặt tên cho bộ tem này (VD: Kệ Sữa đầu tháng, Quầy line A8):', defName);
                if (!name || !name.trim()) return;
                const all = this.getAll();
                all.unshift({
                    id: 'set_' + Date.now(),
                    name: name.trim(),
                    kind: SvgPopupStudio.kind,
                    a8Variant: SvgPopupStudio.a8Variant,
                    tplIndex: SvgPopupStudio.tplIndex,
                    paper: SvgPopupStudio.paper,
                    items: list.map((p) => ({
                        product_code: p.product_code || p.sku || '',
                        name: p.name || '',
                        price: p.price || '',
                        originalPrice: p.originalPrice || '',
                        promo: p.promo || '',
                        dk: p.dk || '',
                        date: p.date || '',
                        quantity: p.quantity ?? 1
                    }))
                });
                this.saveAll(all.slice(0, 30));
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(`Đã lưu bộ tem "${name.trim()}"!`);
                }
            },
            async loadSelected() {
                const sel = document.getElementById('saved-sets-select');
                const id = sel?.value;
                if (!id) {
                    alert('Vui lòng chọn 1 bộ tem đã lưu trong danh sách.');
                    return;
                }
                const found = this.getAll().find((s) => s.id === id);
                if (!found) return;

                // Luôn lấy dữ liệu giá & KM mới nhất từ kho AvakidsCatalog
                if (window.AvakidsCatalog && typeof window.AvakidsCatalog.refresh === 'function') {
                    const cur = window.AvakidsCatalog.getItems ? window.AvakidsCatalog.getItems() : [];
                    if (!cur || cur.length === 0) {
                        try { await window.AvakidsCatalog.refresh(false); } catch (_) {}
                    }
                }
                const catalog = (window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function')
                    ? (window.AvakidsCatalog.getItems() || [])
                    : [];
                const byCode = new Map();
                const byName = new Map();
                const normName = (s) => (typeof AdminInventoryFlyer !== 'undefined' && AdminInventoryFlyer.normalizeHeaderKey)
                    ? AdminInventoryFlyer.normalizeHeaderKey(s)
                    : String(s || '').toLowerCase().trim();
                catalog.forEach((c) => {
                    const code = String(c.product_code || c.sku || '').trim();
                    const nm = normName(c.product_name || c.name || '');
                    if (code) byCode.set(code, c);
                    if (nm && !byName.has(nm)) byName.set(nm, c);
                });

                let updatedCount = 0;
                const freshItems = (Array.isArray(found.items) ? found.items : []).map((it) => {
                    const code = String(it.product_code || it.sku || '').trim();
                    const nm = normName(it.name || '');
                    const live = (code && byCode.get(code)) || (nm && byName.get(nm)) || null;
                    if (!live) return { ...it };

                    updatedCount += 1;
                    const saleNum = Number(live.sale_price || live.original_price || 0);
                    const origNum = Number(live.original_price || 0);
                    const rawPromo = String(live.promo_text || '').trim();
                    const cleanPromo = (rawPromo && rawPromo !== 'Không có') ? rawPromo : '';
                    return {
                        ...it,
                        product_code: String(live.product_code || code).trim(),
                        name: String(live.product_name || it.name || '').trim(),
                        price: saleNum > 0 ? Math.round(saleNum).toLocaleString('vi-VN') : (it.price || ''),
                        originalPrice: origNum > saleNum ? Math.round(origNum).toLocaleString('vi-VN') : '',
                        promo: cleanPromo
                    };
                });

                await DBManager.clearAll();
                if (freshItems.length > 0) {
                    await DBManager.addProductsBatch(freshItems);
                }
                await ProductController.loadProducts();
                if (found.kind) SvgPopupStudio.setKind(found.kind);
                if (found.kind === 'a8' && found.a8Variant) SvgPopupStudio.setA8Variant(found.a8Variant);
                if (typeof found.tplIndex === 'number') SvgPopupStudio.selectTemplate(found.tplIndex);
                if (found.paper) SvgPopupStudio.setPaper(found.paper);
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    const note = updatedCount > 0 ? ` (đã cập nhật giá mới cho ${updatedCount}/${freshItems.length} SP)` : '';
                    Utils.showToast(`Đã nạp bộ tem "${found.name}"${note}!`);
                }
            },
            deleteSelected() {
                const sel = document.getElementById('saved-sets-select');
                const id = sel?.value;
                if (!id) return;
                if (!confirm('Xóa bộ tem đã lưu này?')) return;
                const next = this.getAll().filter((s) => s.id !== id);
                this.saveAll(next);
            }
        };
        if (typeof window !== 'undefined') window.SavedPopupSets = SavedPopupSets;

        function checkCardTextOverflow(item, kind = 'a8') {
            const it = item || {};
            const isSmall = ['a8', 'a8t', 'lucgiac'].includes(String(kind || '').toLowerCase());
            const nameLimit = isSmall ? 52 : 80;
            const promoLimit = isSmall ? 42 : 60;
            const dkLimit = isSmall ? 48 : 65;

            const name = String(it.name || it.product_name || '').trim();
            const promo = String(it.promo || '').trim();
            const dk = String(it.dk || '').trim();
            const warnings = [];

            if (name.length > nameLimit) {
                warnings.push(`Tên SP dài (${name.length}/${nameLimit} ký tự)`);
            }
            if (promo.length > promoLimit) {
                warnings.push(`Khuyến mãi dài (${promo.length}/${promoLimit} ký tự)`);
            }
            if (dk.length > dkLimit) {
                warnings.push(`Điều kiện dài (${dk.length}/${dkLimit} ký tự)`);
            }
            return { hasOverflow: warnings.length > 0, warnings };
        }
        if (typeof window !== 'undefined') window.checkCardTextOverflow = checkCardTextOverflow;
        if (typeof module !== 'undefined' && module.exports) {
            module.exports = { checkCardTextOverflow };
        }

