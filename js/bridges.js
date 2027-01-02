        const AvaA4Bridge = {
            setStatus(elId, type, msg) {
                const el = elId ? document.getElementById(elId) : null;
                if (el) {
                    el.classList.remove('hidden');
                    el.className = type === 'error'
                        ? 'text-xs font-bold px-3 py-2 rounded-xl border bg-rose-50 border-rose-200 text-rose-700'
                        : (type === 'done'
                            ? 'text-xs font-bold px-3 py-2 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'text-xs font-bold px-3 py-2 rounded-xl border bg-amber-50 border-amber-200 text-amber-900');
                    el.textContent = msg;
                }
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(msg);
                }
            },

            resolveShop() {
                if (typeof OrderManager !== 'undefined' && typeof OrderManager.getSelectedShop === 'function') {
                    const s = OrderManager.getSelectedShop();
                    if (s && s.id) {
                        const lbl = document.getElementById('mobile-shop-id-lbl');
                        if (lbl) lbl.textContent = s.id;
                        return s;
                    }
                }
                let sid = '';
                try { sid = localStorage.getItem('avakids_order_shop_id') || ''; } catch (_) {}
                if (!sid) {
                    sid = prompt('Nhập Mã Shop của bạn (VD: 28415 — PHẢI TRÙNG với mã đã nhập ở file .bat trên máy tính quầy):', '') || '';
                    sid = String(sid).trim();
                    if (!sid) {
                        throw new Error('Bạn chưa nhập Mã Shop! Hãy bấm nút "🏪 Shop" để nhập Mã Shop của bạn.');
                    }
                    try { localStorage.setItem('avakids_order_shop_id', sid); } catch (_) {}
                }
                const lbl = document.getElementById('mobile-shop-id-lbl');
                if (lbl) lbl.textContent = sid;
                return { id: sid, name: sid };
            },

            changeShop() {
                let cur = 'AVK_HCM_PTB';
                try { cur = localStorage.getItem('avakids_order_shop_id') || cur; } catch (_) {}
                const next = prompt('Nhập Mã Shop mới khớp với file TRAMIN.BAT trên máy tính quầy (VD: 28415 hoặc AVK_HCM_PTB):', cur);
                if (next && next.trim()) {
                    const sid = next.trim();
                    try { localStorage.setItem('avakids_order_shop_id', sid); } catch (_) {}
                    const lbl = document.getElementById('mobile-shop-id-lbl');
                    if (lbl) lbl.textContent = sid;
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã đổi sang Shop: ${sid}`);
                    }
                }
            },

            async renderCardsPageToPngBase64(cards, sw = 210, sh = 297) {
                const dpiScale = 1654 / 210; // ~200 DPI trên khổ A4 (210x297mm)
                const isLandscape = sw > sh;
                const canvasW = 1654;
                const canvasH = 2339;
                const canvas = document.createElement('canvas');
                canvas.width = canvasW;
                canvas.height = canvasH;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvasW, canvasH);

                if (isLandscape) {
                    ctx.save();
                    ctx.translate(canvasW, 0);
                    ctx.rotate(Math.PI / 2);
                }

                for (const card of cards) {
                    const pxW = Math.max(120, Math.round(card.wMm * dpiScale));
                    const pxH = Math.max(80, Math.round(card.hMm * dpiScale));
                    const dataUrl = await SvgPopupStudio.svgToPngDataUrl(card.svg, pxW, pxH);
                    const img = await new Promise((resolve, reject) => {
                        const el = new Image();
                        el.onload = () => resolve(el);
                        el.onerror = () => reject(new Error('Không tải được ảnh tem SVG'));
                        el.src = dataUrl;
                    });
                    ctx.drawImage(img, Math.round(card.x * dpiScale), Math.round(card.y * dpiScale), pxW, pxH);
                }

                if (isLandscape) {
                    ctx.restore();
                }

                return canvas.toDataURL('image/png').replace(/^data:image\/\w+;base64,/i, '');
            },

            async sendA4Pages(pageCardGroups, statusElId, summaryTitle, sw = 210, sh = 297) {
                if (!pageCardGroups || pageCardGroups.length === 0) return;
                if (typeof supabaseClient === 'undefined') {
                    alert('Chưa kết nối Supabase!');
                    return;
                }
                const shop = this.resolveShop();
                const batchSig = PrintDeduplicator.computeBatchSignature(shop.id, summaryTitle, pageCardGroups);
                if (!PrintDeduplicator.tryAcquire(batchSig)) {
                    this.setStatus(statusElId, 'pending', '⏳ Lệnh in này vừa được gửi, đang xử lý (chống in trùng)...');
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast('⏳ Đang gửi lệnh in này, vui lòng không bấm đúp!');
                    }
                    return;
                }

                this.setStatus(statusElId, 'pending', `⏳ Đang tạo ${pageCardGroups.length} trang A4 (nhúng font chuẩn) & gửi tới máy INA4 (Shop ${shop.id})...`);

                try {
                    const jobIds = [];
                    const pendingRows = [];
                    for (let i = 0; i < pageCardGroups.length; i++) {
                        const base64Only = await this.renderCardsPageToPngBase64(pageCardGroups[i], sw, sh);
                        const idempotencyKey = `${batchSig}_p${i + 1}`;
                        const jobRow = {
                            shop_id: shop.id,
                            shop_name: shop.name || shop.id,
                            printer_slot: 99,
                            printer_name: 'INA4',
                            printer_ip: 'WINDOWS_A4',
                            printer_port: 0,
                            paper_width_mm: 210,
                            image_base64: base64Only,
                            order_summary: {
                                custName: summaryTitle || 'In Popup A4',
                                custPhone: `Trang ${i + 1}/${pageCardGroups.length}`,
                                total: 0,
                                staffName: '',
                                idempotency_key: idempotencyKey
                            },
                            status: 'pending'
                        };
                        pendingRows.push(jobRow);
                    }

                    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                        OfflinePrintQueue.enqueueMany(pendingRows);
                        this.setStatus(statusElId, 'error', `📶 Đang mất mạng — đã lưu ${pendingRows.length} tờ A4 vào hàng đợi offline, sẽ tự gửi khi có mạng lại!`);
                        return;
                    }

                    for (let i = 0; i < pendingRows.length; i++) {
                        const jobRow = pendingRows[i];
                        try {
                            const { data, error } = await supabaseClient.from('print_jobs').insert(jobRow).select('id, status').single();
                            if (error) throw error;
                            if (data?.id) jobIds.push(data.id);
                        } catch (netErr) {
                            const msg = String(netErr?.message || netErr || '');
                            if (/fetch|network|offline|failed/i.test(msg) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
                                const remaining = pendingRows.slice(i);
                                OfflinePrintQueue.enqueueMany(remaining);
                                this.setStatus(statusElId, 'error', `📶 Mất kết nối mạng — đã lưu ${remaining.length} tờ A4 còn lại vào hàng đợi offline để tự gửi lại!`);
                                return;
                            }
                            throw netErr;
                        }
                    }

                    this.setStatus(statusElId, 'pending', `📡 Đã gửi ${jobIds.length} tờ A4 tới Shop ${shop.id}. Đang chờ máy Brother INA4 in...`);
                    const lastId = jobIds[jobIds.length - 1];
                    for (let attempt = 0; attempt < 18; attempt++) {
                        await new Promise((r) => setTimeout(r, 1000));
                        const { data: stRow } = await supabaseClient.from('print_jobs').select('status, error_message, printer_name').eq('id', lastId).single();
                        if (!stRow) continue;
                        if (stRow.status === 'done') {
                            this.setStatus(statusElId, 'done', `✅ Đã gửi & in xong ${jobIds.length} tờ A4 trên máy ${stRow.printer_name || 'INA4'}!`);
                            return;
                        }
                        if (stRow.status === 'error') {
                            this.setStatus(statusElId, 'error', `❌ Lỗi in INA4: ${stRow.error_message || 'Không in được'}`);
                            return;
                        }
                    }
                    this.setStatus(statusElId, 'error', `⚠️ Chưa thấy Trạm In tại Shop ${shop.id} phản hồi. Hãy kiểm tra file CAI_TRAM_IN_AVAKIDS_95SHOP.bat đang chạy trên máy tính có máy in INA4.`);
                } catch (err) {
                    this.setStatus(statusElId, 'error', `❌ Lỗi gửi lệnh in A4: ${err?.message || err}`);
                } finally {
                    PrintDeduplicator.releaseInFlight(batchSig);
                }
            },

            async checkBridgeStatus(shopId) {
                if (typeof supabaseClient === 'undefined' || !supabaseClient) {
                    return { supported: false, online: false, lastSeenAt: null };
                }
                const targetShop = String(shopId || this.resolveShop()?.id || '').trim();
                if (!targetShop) return { supported: false, online: false, lastSeenAt: null };
                try {
                    const { data, error } = await supabaseClient
                        .from('print_bridge_heartbeats')
                        .select('shop_id, last_seen_at, printer_a4_name')
                        .eq('shop_id', targetShop)
                        .maybeSingle();
                    if (error) return { supported: false, online: false, lastSeenAt: null };
                    if (!data || !data.last_seen_at) return { supported: true, online: false, lastSeenAt: null };
                    const ageMs = Date.now() - new Date(data.last_seen_at).getTime();
                    return { supported: true, online: ageMs >= 0 && ageMs <= 90000, lastSeenAt: data.last_seen_at, printerA4Name: data.printer_a4_name || '' };
                } catch (_) {
                    return { supported: false, online: false, lastSeenAt: null };
                }
            },

            async refreshStatusBadge(elId = 'mobile-bridge-status-badge') {
                if (typeof document === 'undefined') return;
                const el = document.getElementById(elId);
                if (!el) return;
                const st = await this.checkBridgeStatus();
                if (!st.supported) {
                    el.textContent = '⚪ Trạm In: Chưa bật Heartbeat';
                    el.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold cursor-pointer';
                    return;
                }
                if (st.online) {
                    el.textContent = `🟢 Trạm In: Online${st.printerA4Name ? ' (' + st.printerA4Name + ')' : ''}`;
                    el.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold cursor-pointer';
                } else {
                    el.textContent = '🔴 Trạm In: Offline';
                    el.className = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-extrabold cursor-pointer';
                }
            },

            async printSvgStudio(statusElId = '') {
                if (typeof SvgPopupStudio === 'undefined') return;
                await SvgPopupStudio.ensureBrowserFontsLoaded();
                await SvgPopupStudio.getEmbeddedFontCss();
                MAUIN.clearMetrics();
                const items = SvgPopupStudio.getActiveQueueItems();
                const rk = SvgPopupStudio.activeRenderKind();
                const cfg = SvgPopupStudio.KINDS[rk];
                if (!cfg || items.length === 0) {
                    alert('Chưa có sản phẩm nào có số lượng > 0 để in!');
                    return;
                }
                const paper = 'A4';
                const perPage = cfg.perPage[paper] || 12;
                const cols = cfg.cols[paper] || 2;
                const sw = cfg.sheetW[paper] || 210;
                const sh = cfg.sheetH[paper] || 297;
                const totalPages = Math.ceil(items.length / perPage);

                let padX = 2, padY = 2.5, colGap = 3, rowGap = 2.5;
                if (rk === 'lucgiac') { padX = 2; padY = 3; colGap = 2.5; rowGap = 3.5; }
                else if (rk === 'a8') { padX = 2; padY = 2.5; colGap = 1.6; rowGap = 2.2; }
                else if (rk === 'a8t') { padX = 3; padY = 1.5; colGap = 3; rowGap = 1.5; }

                const pageCardGroups = [];
                for (let p = 0; p < totalPages; p++) {
                    const slice = items.slice(p * perPage, (p + 1) * perPage);
                    const cards = slice.map((it, idx) => {
                        const col = idx % cols;
                        const row = Math.floor(idx / cols);
                        return {
                            x: padX + col * (cfg.wMm + colGap),
                            y: padY + row * (cfg.hMm + rowGap),
                            wMm: cfg.wMm,
                            hMm: cfg.hMm,
                            svg: MAUIN.render(rk, SvgPopupStudio.tplIndex, it, true)
                        };
                    });
                    pageCardGroups.push(cards);
                }
                await this.sendA4Pages(pageCardGroups, statusElId, `In Popup (${items.length} tem)`, sw, sh);
            },

            async printPromoStudio(statusElId = '') {
                if (typeof PublicPromoPrintStudio === 'undefined' || PublicPromoPrintStudio.queue.length === 0) {
                    alert('Danh sách chờ in Khuyến Mãi đang trống!');
                    return;
                }
                if (typeof SvgPopupStudio !== 'undefined') {
                    await SvgPopupStudio.ensureBrowserFontsLoaded();
                    await SvgPopupStudio.getEmbeddedFontCss();
                }
                const jobs = PublicPromoPrintStudio.queue;
                const perPage = 8;
                const totalPages = Math.ceil(jobs.length / perPage);
                const pageCardGroups = [];
                for (let p = 0; p < totalPages; p++) {
                    const slice = jobs.slice(p * perPage, (p + 1) * perPage);
                    const cards = slice.map((j, idx) => {
                        const col = idx % 2;
                        const row = Math.floor(idx / 2);
                        return {
                            x: 3.5 + col * (100 + 3),
                            y: 10 + row * (58 + 5),
                            wMm: 100,
                            hMm: 58,
                            svg: PublicPromoPrintStudio.renderSvgCard(j.tplIdx ?? PublicPromoPrintStudio.tplIndex, j.payload, true)
                        };
                    });
                    pageCardGroups.push(cards);
                }
                await this.sendA4Pages(pageCardGroups, statusElId, `In Tem KM (${jobs.length} tem)`, 210, 297);
            }
        };
        if (typeof window !== 'undefined') window.AvaA4Bridge = AvaA4Bridge;

        const SharePopupLink = {
            encode(obj) {
                const json = JSON.stringify(obj);
                return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
            },
            decode(str) {
                const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
                const json = decodeURIComponent(escape(atob(b64)));
                return JSON.parse(json);
            },
            async copyLink() {
                const list = (typeof ProductController !== 'undefined' && Array.isArray(ProductController.products)) ? ProductController.products : [];
                if (list.length === 0) {
                    alert('Danh sách chờ in đang trống! Hãy thêm sản phẩm trước khi tạo link chia sẻ.');
                    return;
                }
                const payload = {
                    k: SvgPopupStudio.kind,
                    a8: SvgPopupStudio.a8Variant,
                    t: SvgPopupStudio.tplIndex,
                    p: SvgPopupStudio.paper,
                    items: list.map((x) => [
                        x.name || '',
                        x.originalPrice || '',
                        x.price || '',
                        x.promo || '',
                        x.dk || '',
                        x.date || '',
                        x.quantity ?? 1
                    ])
                };
                const token = this.encode(payload);
                const base = window.location.href.split('#')[0].split('?')[0];
                const url = `${base}#share=${token}`;
                try {
                    await navigator.clipboard.writeText(url);
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã copy link chia sẻ (${list.length} SP)! Gửi vào nhóm Zalo cho 95 shop bấm in ngay.`);
                    }
                } catch (_) {
                    prompt('Copy đường link chia sẻ bên dưới:', url);
                }
            },
            async checkUrlAndImport() {
                const hash = window.location.hash || '';
                if (hash === '#mobile-scan') {
                    document.getElementById('ava-welcome-launcher')?.classList.add('hidden');
                    App.switchView('mobile-scan');
                    return;
                }
                const search = window.location.search || '';

                // Hỗ trợ link siêu gọn #m=SKU.SL,SKU2g và link cũ #mprint=... -> luôn tra giá & KM mới nhất
                let mShort = '';
                if (hash.includes('m=')) mShort = hash.split('m=')[1].split('&')[0];
                else if (search.includes('m=')) mShort = new URLSearchParams(search).get('m') || '';

                let mToken = '';
                if (hash.includes('mprint=')) mToken = hash.split('mprint=')[1].split('&')[0];
                else if (search.includes('mprint=')) mToken = new URLSearchParams(search).get('mprint') || '';

                if (mShort || mToken) {
                    try {
                        const data = mShort
                            ? {
                                items: mShort.split(',').filter(Boolean).map((seg) => {
                                    const [mainPart, nearMeta] = seg.split('~');
                                    const isGift = mainPart.endsWith('g');
                                    const clean = isGift ? mainPart.slice(0, -1) : mainPart;
                                    const [code, qStr] = clean.split('.');
                                    const isNear = Boolean(nearMeta && nearMeta.startsWith('c'));
                                    const hsdRaw = isNear ? decodeURIComponent(nearMeta.slice(1)).replace(/-/g, '/') : '';
                                    return [code, Math.max(1, parseInt(qStr, 10) || 1), '', isGift ? 1 : 0, isNear ? 1 : 0, hsdRaw];
                                })
                              }
                            : this.decode(mToken);
                        if (data && Array.isArray(data.items) && data.items.length > 0) {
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
                            catalog.forEach((c) => {
                                const code = String(c.product_code || c.sku || '').trim();
                                if (code) byCode.set(code, c);
                            });

                            const normalPairs = data.items.filter((pair) => !pair[3]);
                            const giftPairs = data.items.filter((pair) => Boolean(pair[3]));
                            const hasNearExpiry = normalPairs.some((pair) => Boolean(pair[4]));

                            if (normalPairs.length > 0) {
                                const products = normalPairs.map((pair) => {
                                    const code = String(pair[0] || '').trim();
                                    const qty = Math.max(1, parseInt(pair[1], 10) || 1);
                                    const isNear = Boolean(pair[4]);
                                    const hsd = String(pair[5] || '').trim();
                                    const live = byCode.get(code);
                                    if (live) {
                                        const rawSale = Number(live.sale_price || live.original_price || 0);
                                        const rawOrig = Number(live.original_price || 0);
                                        const base = rawOrig > 0 ? rawOrig : rawSale;
                                        const saleNum = isNear ? Math.round(base * 0.5) : rawSale;
                                        const origNum = isNear ? base : rawOrig;
                                        const rawPromo = isNear ? '' : String(live.promo_text || '').trim();
                                        return {
                                            product_code: code,
                                            name: String(live.product_name || code).trim(),
                                            price: saleNum > 0 ? Math.round(saleNum).toLocaleString('vi-VN') : '',
                                            originalPrice: origNum > saleNum ? Math.round(origNum).toLocaleString('vi-VN') : '',
                                            promo: (rawPromo && rawPromo !== 'Không có') ? rawPromo : '',
                                            dk: '',
                                            date: isNear ? hsd : 'AVAKIDS',
                                            isNearExpiry: isNear,
                                            quantity: qty
                                        };
                                    }
                                    return {
                                        product_code: code,
                                        name: String(pair[2] || code).trim(),
                                        price: '',
                                        originalPrice: '',
                                        promo: '',
                                        dk: '',
                                        date: isNear ? hsd : 'AVAKIDS',
                                        isNearExpiry: isNear,
                                        quantity: qty
                                    };
                                });
                                await DBManager.clearAll();
                                await DBManager.addProductsBatch(products);
                                await ProductController.loadProducts();
                            }

                            let addedGifts = 0;
                            if (giftPairs.length > 0 && typeof MobileScannerManager !== 'undefined') {
                                addedGifts = await MobileScannerManager.pushGiftsToPromoStudio(
                                    giftPairs.map((pair) => ({ code: pair[0], qty: pair[1] }))
                                );
                            }

                            document.getElementById('ava-welcome-launcher')?.classList.add('hidden');
                            if (giftPairs.length > 0 && normalPairs.length === 0) {
                                App.switchView('promo');
                                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                                    Utils.showToast(`Đã mở link Scan (${addedGifts} Tem Khuyến Mãi)!`);
                                }
                            } else {
                                App.switchView('user');
                                if (hasNearExpiry && window.SvgPopupStudio && typeof window.SvgPopupStudio.setKind === 'function') {
                                    window.SvgPopupStudio.setKind('lucgiac');
                                }
                                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                                    const note = addedGifts > 0 ? ` & ${addedGifts} Tem KM (ở mục Hàng hóa → Khuyến Mãi)` : '';
                                    Utils.showToast(`Đã mở link Scan (${normalPairs.length} SP giá mới nhất${note})!`);
                                }
                            }
                            return;
                        }
                    } catch (err) {
                        console.warn('Lỗi giải mã link mprint:', err);
                    }
                }

                let token = '';
                if (hash.includes('share=')) token = hash.split('share=')[1].split('&')[0];
                else if (search.includes('share=')) token = new URLSearchParams(search).get('share') || '';
                if (!token) return;
                try {
                    const data = this.decode(token);
                    if (!data || !Array.isArray(data.items) || data.items.length === 0) return;
                    const products = data.items.map((a) => ({
                        name: a[0] || '',
                        originalPrice: a[1] || '',
                        price: a[2] || '',
                        promo: a[3] || '',
                        dk: a[4] || '',
                        date: a[5] || '',
                        quantity: a[6] ?? 1
                    }));
                    await DBManager.clearAll();
                    await DBManager.addProductsBatch(products);
                    await ProductController.loadProducts();
                    document.getElementById('ava-welcome-launcher')?.classList.add('hidden');
                    App.switchView('user');
                    if (data.k) SvgPopupStudio.setKind(data.k);
                    if (data.k === 'a8' && data.a8) SvgPopupStudio.setA8Variant(data.a8);
                    if (typeof data.t === 'number') SvgPopupStudio.selectTemplate(data.t);
                    if (data.p) SvgPopupStudio.setPaper(data.p);
                    if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`Đã tự động nạp bộ tem chia sẻ (${products.length} SP)!`);
                    }
                } catch (_) {}
            }
        };
        if (typeof window !== 'undefined') window.SharePopupLink = SharePopupLink;

        const OfflinePrintQueue = {
            STORAGE_KEY: 'avakids_offline_print_queue_v1',
            MAX_ITEMS: 30,
            _flushing: false,

            getQueue(storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
                if (!storage) return [];
                try {
                    const raw = storage.getItem(this.STORAGE_KEY);
                    const arr = raw ? JSON.parse(raw) : [];
                    return Array.isArray(arr) ? arr : [];
                } catch (_) {
                    return [];
                }
            },

            saveQueue(items, storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
                if (!storage) return;
                try {
                    storage.setItem(this.STORAGE_KEY, JSON.stringify((items || []).slice(-this.MAX_ITEMS)));
                } catch (_) {}
            },

            enqueueMany(rows, storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
                if (!Array.isArray(rows) || rows.length === 0) return 0;
                const current = this.getQueue(storage);
                const stamped = rows.map((r) => ({ ...r, _queuedAt: Date.now() }));
                this.saveQueue([...current, ...stamped], storage);
                return stamped.length;
            },

            async flush(submitFn = null, storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
                if (this._flushing) return { sent: 0, remaining: this.getQueue(storage).length };
                const queue = this.getQueue(storage);
                if (queue.length === 0) return { sent: 0, remaining: 0 };

                const sender = submitFn || (async (row) => {
                    if (typeof supabaseClient === 'undefined' || !supabaseClient) throw new Error('No Supabase');
                    const { _queuedAt, ...cleanRow } = row;
                    const { error } = await supabaseClient.from('print_jobs').insert(cleanRow);
                    if (error) throw error;
                });

                this._flushing = true;
                let sent = 0;
                const remaining = [];
                try {
                    for (let i = 0; i < queue.length; i++) {
                        try {
                            await sender(queue[i]);
                            sent++;
                        } catch (_) {
                            remaining.push(...queue.slice(i));
                            break;
                        }
                    }
                    this.saveQueue(remaining, storage);
                } finally {
                    this._flushing = false;
                }
                return { sent, remaining: remaining.length };
            }
        };

        const PrintDeduplicator = {
            _inFlight: new Set(),
            _recent: new Map(),
            COOLDOWN_MS: 4000,

            computeBatchSignature(shopId, summaryTitle, pageCardGroups) {
                const count = Array.isArray(pageCardGroups) ? pageCardGroups.length : 0;
                const firstItem = count > 0 && Array.isArray(pageCardGroups[0]) && pageCardGroups[0][0]
                    ? String(pageCardGroups[0][0].name || pageCardGroups[0][0].product_code || pageCardGroups[0].length)
                    : '';
                const totalCards = (pageCardGroups || []).reduce((s, g) => s + (Array.isArray(g) ? g.length : 0), 0);
                return `${String(shopId || '')}|${String(summaryTitle || '')}|${count}|${totalCards}|${firstItem}`;
            },

            tryAcquire(sig, now = Date.now()) {
                if (!sig) return true;
                if (this._inFlight.has(sig)) return false;
                const prev = this._recent.get(sig);
                if (prev && (now - prev) < this.COOLDOWN_MS) return false;
                this._inFlight.add(sig);
                this._recent.set(sig, now);
                return true;
            },

            releaseInFlight(sig) {
                if (sig) this._inFlight.delete(sig);
            }
        };

        if (typeof window !== 'undefined') {
            window.OfflinePrintQueue = OfflinePrintQueue;
            window.PrintDeduplicator = PrintDeduplicator;
            window.addEventListener('online', () => {
                OfflinePrintQueue.flush().then((res) => {
                    if (res.sent > 0 && typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                        Utils.showToast(`📶 Đã có mạng lại — tự động gửi ${res.sent} lệnh in từ hàng đợi offline!`);
                    }
                }).catch(() => {});
            });
        }

        if (typeof document !== 'undefined') {
            document.addEventListener('DOMContentLoaded', () => {
                if (typeof SvgPopupStudio !== 'undefined') SvgPopupStudio.init();
                if (typeof SavedPopupSets !== 'undefined') SavedPopupSets.renderSelect();
                setTimeout(() => SharePopupLink.checkUrlAndImport(), 350);

                if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof location !== 'undefined' && /^https?:$/i.test(location.protocol)) {
                    navigator.serviceWorker.register('./sw.js').catch(() => {});
                }
                if (typeof navigator === 'undefined' || navigator.onLine !== false) {
                    OfflinePrintQueue.flush().catch(() => {});
                }
                if (typeof AvaA4Bridge !== 'undefined' && typeof AvaA4Bridge.refreshStatusBadge === 'function') {
                    setTimeout(() => AvaA4Bridge.refreshStatusBadge(), 800);
                    setInterval(() => AvaA4Bridge.refreshStatusBadge(), 30000);
                }
            });
        }

        if (typeof module !== 'undefined' && module.exports) {
            module.exports = { OfflinePrintQueue, PrintDeduplicator };
        }
