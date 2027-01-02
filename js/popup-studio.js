        const ExcelImporter = {
            rawRows: [],
            headers: [],
            errors: [],

            
            showWarningModal() {
                document.getElementById("excel-warning-modal").classList.remove("hidden");
            },
            closeWarningModal() {
                document.getElementById("excel-warning-modal").classList.add("hidden");
            },
            acceptWarningAndSelectFile() {
                document.getElementById('excel-file-input').click();
            },
            
            handleFileSelected(event) {
                this.closeWarningModal();
                const file = event.target.files[0];
                if (!file) return;
                document.getElementById("excel-filename-display").innerText = file.name;

                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const data = new Uint8Array(e.target.result);
                        const workbook = XLSX.read(data, { type: "array" });
                        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                        const json = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

                        if (json.length < 2) {
                            alert("File Excel không có dữ liệu!");
                            return;
                        }

                        this.headers = json[0].map(h => String(h).trim());
                        this.rawRows = json.slice(1).filter(r => r.length > 0);
                        this.openMappingModal();
                    } catch(err) {
                        alert("Lỗi đọc file: " + err.message);
                    }
                };
                reader.readAsArrayBuffer(file);
            },

            openMappingModal() {
                const modal = document.getElementById("excel-mapping-modal");
                // Reset bulk label
                const mapBulkLabel = document.getElementById("map-bulk-label");
                if (mapBulkLabel) mapBulkLabel.value = "";

                ["map-col-name", "map-col-price", "map-col-original-price", "map-col-promo", "map-col-date"].forEach(id => {
                    const sel = document.getElementById(id);
                    if(sel) {
                        sel.innerHTML = `<option value="">-- Không chọn --</option>` + 
                            this.headers.map((h, idx) => `<option value="${idx}">${Utils.escapeHTML(h)}</option>`).join("");
                    }
                });

                this.headers.forEach((h, idx) => {
                    const low = h.toLowerCase();
                    if (low.includes("tên") || low.includes("sản phẩm")) document.getElementById("map-col-name").value = idx;
                    if (low.includes("giá giảm") || low.includes("giá bán") || low === "giá") document.getElementById("map-col-price").value = idx;
                    if (low.includes("giá gốc") || low.includes("giá cũ")) document.getElementById("map-col-original-price").value = idx;
                    if (low.includes("khuyến mãi") || low.includes("km")) document.getElementById("map-col-promo").value = idx;
                    if (document.getElementById("map-col-date") && (low.includes("ngày") || low.includes("thời gian") || low.includes("date"))) document.getElementById("map-col-date").value = idx;
                });

                modal.classList.remove("hidden");
                this.validateExcelData();
            },

            validateExcelData() {
                const priceIdx = document.getElementById("map-col-price").value;
                const nameIdx = document.getElementById("map-col-name").value;
                this.errors = [];

                if (priceIdx !== "") {
                    this.rawRows.forEach((row, index) => {
                        const rawPrice = row[priceIdx];
                        const name = nameIdx !== "" ? row[nameIdx] : `Dòng ${index+2}`;
                        const res = PriceParser.parse(rawPrice, false); // Excel parse = strict number
                        if (!res.valid) {
                            this.errors.push({
                                rowNum: index + 2,
                                productName: name || "(Trống)",
                                colName: this.headers[priceIdx],
                                rawVal: rawPrice !== undefined ? rawPrice : "(Trống)",
                                reason: res.error
                            });
                        }
                    });
                }

                const errBox = document.getElementById("excel-error-report");
                const tbody = document.getElementById("excel-error-tbody");
                tbody.innerHTML = "";

                if (this.errors.length > 0) {
                    errBox.classList.remove("hidden");
                    this.errors.slice(0, 50).forEach(e => {
                        tbody.innerHTML += `
                            <tr>
                                <td class="p-2 border-b border-rose-50">${e.rowNum}</td>
                                <td class="p-2 border-b border-rose-50 truncate max-w-[120px]" title="${Utils.escapeHTML(e.productName)}">${Utils.escapeHTML(e.productName)}</td>
                                <td class="p-2 border-b border-rose-50 text-rose-500 font-bold">${Utils.escapeHTML(e.rawVal)}</td>
                                <td class="p-2 border-b border-rose-50">${e.reason}</td>
                            </tr>
                        `;
                    });
                } else {
                    errBox.classList.add("hidden");
                }
            },

            closeModal() {
                document.getElementById("excel-mapping-modal").classList.add("hidden");
                document.getElementById("excel-file-input").value = "";
                document.getElementById("excel-filename-display").innerText = "Chưa chọn file nào";
            },

            async confirmImport() {
                const nameIdx = document.getElementById("map-col-name").value;
                const priceIdx = document.getElementById("map-col-price").value;
                const origIdx = document.getElementById("map-col-original-price").value;
                const promoIdx = document.getElementById("map-col-promo").value;
                const mapColDateElement = document.getElementById("map-col-date");
                const dateIdx = mapColDateElement ? mapColDateElement.value : "";
                
                const bulkLabelInput = document.getElementById("map-bulk-label");
                const bulkLabel = bulkLabelInput ? bulkLabelInput.value.trim() : "";

                if (nameIdx === "" || priceIdx === "") {
                    alert("Bắt buộc phải chọn Cột Tên sản phẩm và Cột Giá giảm!");
                    return;
                }

                const validProducts = [];
                this.rawRows.forEach((row) => {
                    const rawPrice = row[priceIdx];
                    const priceRes = PriceParser.parse(rawPrice, false);
                    const name = String(row[nameIdx] || "").trim();

                    if (name && priceRes.valid) {
                        let originalPriceFormatted = "";
                        
                        if (bulkLabel !== "") {
                            originalPriceFormatted = bulkLabel;
                        } 
                        else if (origIdx !== "" && row[origIdx]) {
                            const origRaw = String(row[origIdx]).trim();
                            if (/^[0-9.,]+$/.test(origRaw.replace(/\s/g, ''))) {
                                const origRes = PriceParser.parse(origRaw, false);
                                if (origRes.valid) originalPriceFormatted = origRes.formatted;
                            } else {
                                originalPriceFormatted = origRaw; 
                            }
                        }

                        validProducts.push({
                            name: name,
                            price: priceRes.formatted,
                            originalPrice: originalPriceFormatted,
                            promo: promoIdx !== "" && row[promoIdx] ? String(row[promoIdx]).trim() : "",
                            date: dateIdx !== "" && row[dateIdx] ? String(row[dateIdx]).trim() : `AVAKIDS`,
                            quantity: 1
                        });
                    }
                });

                if (validProducts.length === 0) {
                    alert("Không có dòng dữ liệu hợp lệ để nạp.");
                    return;
                }

                await DBManager.addProductsBatch(validProducts);
                this.closeModal();
                await ProductController.loadProducts();
                Utils.showToast(`Đã import thành công ${validProducts.length} sản phẩm!`);
            }
        };

        const ProductController = {
            products: [],
            async loadProducts() {
                this.products = await DBManager.getAllProducts();
                this.renderTable(this.products);
                this.updateCounters();
                this.syncRestoreButton();
            },

            resolveProductImage(p) {
                if (!p) return '';
                const direct = String(p.image_url || '').trim();
                if (/^https?:\/\//i.test(direct)) return direct;
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.getImageUrl === 'function') {
                    const viaCatalog = window.AvakidsCatalog.getImageUrl(p.product_code || p.sku || '', p.name || '', '');
                    if (viaCatalog) return viaCatalog;
                }
                if (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows) && AdminDealTracker.rows.length > 0) {
                    const sku = String(p.product_code || p.sku || '').trim();
                    let found = sku ? AdminDealTracker.rows.find((r) => String(r.sku || '') === sku && /^https?:\/\//i.test(r.image_url || '')) : null;
                    if (!found && p.name && typeof AdminDealTracker.stripDiacritics === 'function') {
                        const targetName = AdminDealTracker.stripDiacritics(p.name);
                        found = AdminDealTracker.rows.find((r) => AdminDealTracker.stripDiacritics(r.product_name || '') === targetName && /^https?:\/\//i.test(r.image_url || ''));
                    }
                    if (found) return String(found.image_url).trim();
                }
                return '';
            },

            buildQueueThumbHtml(p, imgUrl) {
                const safeName = Utils.escapeHTML(p?.name || '');
                const pidAttr = p?.id !== undefined && p?.id !== null ? `data-pid="${Utils.escapeHTML(String(p.id))}"` : '';
                if (imgUrl && /^https?:\/\//i.test(imgUrl)) {
                    const safeImg = Utils.escapeHTML(imgUrl);
                    return `<div ${pidAttr} data-zoom-src="${safeImg}" data-zoom-title="${safeName}" onmouseenter="window.AvakidsImageZoom && window.AvakidsImageZoom.show(this)" onmouseleave="window.AvakidsImageZoom && window.AvakidsImageZoom.hide()" class="ava-queue-thumb ava-queue-thumb--zoom"><img src="${safeImg}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" onerror="const box=this.parentElement;if(box){box.classList.remove('ava-queue-thumb--zoom');box.classList.add('ava-queue-thumb--empty');box.removeAttribute('data-zoom-src');}this.outerHTML='IMG';"></div>`;
                }
                return `<div ${pidAttr} class="ava-queue-thumb ava-queue-thumb--empty" title="Chưa có ảnh SP">IMG</div>`;
            },

            refreshThumbnails() {
                const tbody = document.getElementById("product-list-tbody");
                if (!tbody || !Array.isArray(this.products) || this.products.length === 0) return;
                tbody.querySelectorAll('.ava-queue-thumb[data-pid]:not([data-zoom-src])').forEach((slot) => {
                    const pid = slot.getAttribute('data-pid');
                    const prod = this.products.find((item) => String(item.id) === String(pid));
                    if (!prod) return;
                    const resolved = this.resolveProductImage(prod);
                    if (!resolved) return;
                    prod.image_url = resolved;
                    slot.outerHTML = this.buildQueueThumbHtml(prod, resolved);
                });
                this.resizeAllTextareas();
                if (typeof HomeCommsManager !== 'undefined' && HomeCommsManager.isOpen) {
                    HomeCommsManager.refreshFromQueue();
                }
            },

            renderTable(list) {
                const tbody = document.getElementById("product-list-tbody");
                tbody.innerHTML = "";

                if (list.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="10" class="text-center p-12 text-slate-400">
                        <div class="flex flex-col items-center justify-center gap-3">
                            <i data-feather="inbox" class="w-8 h-8 text-slate-300"></i>
                            <span>Chưa có sản phẩm. Thêm thủ công hoặc import Excel.</span>
                        </div>
                    </td></tr>`;
                    feather.replace();
                    if (window.SvgPopupStudio) SvgPopupStudio.syncFromProducts();
                    return;
                }

                list.forEach((p, idx) => {
                    const tr = document.createElement("tr");
                    tr.className = "hover:bg-slate-50 transition";
                    const pDate = p.date || `AVAKIDS`;
                    const imgUrl = this.resolveProductImage(p);
                    const thumbHtml = this.buildQueueThumbHtml(p, imgUrl);
                    
                    tr.innerHTML = `
                        <td class="text-center text-slate-400 font-mono" data-label="#">${idx + 1}</td>
                        <td data-label="Tên sản phẩm">
                            <div class="ava-queue-name-cell">
                                ${thumbHtml}
                                <textarea rows="1" oninput="ProductController.autoResizeTextarea(this)" onchange="ProductController.updateField(${p.id}, 'name', this.value)" class="tbl-wrap-input ava-queue-name-input font-bold text-slate-700">${Utils.escapeHTML(p.name)}</textarea>
                            </div>
                        </td>
                        <td class="text-right js-col-price-cell" data-label="Giá gốc / Nhãn">
                            <textarea rows="1" oninput="ProductController.autoResizeTextarea(this)" onchange="ProductController.updateField(${p.id}, 'originalPrice', this.value)" class="tbl-wrap-input text-right text-slate-500 w-full">${Utils.escapeHTML(p.originalPrice || '')}</textarea>
                        </td>
                        <td class="text-right js-col-price-cell" data-label="Giá giảm">
                            <input type="text" value="${Utils.escapeHTML(p.price)}" onchange="ProductController.updateField(${p.id}, 'price', this.value)" class="text-right font-black text-ava-pink w-full">
                        </td>
                        <td data-label="Ghi chú / KM">
                            <textarea rows="1" oninput="ProductController.autoResizeTextarea(this)" onchange="ProductController.updateField(${p.id}, 'promo', this.value)" class="tbl-wrap-input text-slate-600 w-full">${Utils.escapeHTML(p.promo || '')}</textarea>
                        </td>
                        <td data-label="Điều kiện">
                            <textarea rows="1" oninput="ProductController.autoResizeTextarea(this)" onchange="ProductController.updateField(${p.id}, 'dk', this.value)" placeholder="Nếu có..." class="tbl-wrap-input text-slate-600 text-xs w-full">${Utils.escapeHTML(p.dk || '')}</textarea>
                        </td>
                        <td data-label="Ngày in">
                            <textarea rows="1" data-hsd-id="${p.id}" oninput="ProductController.autoResizeTextarea(this)" onchange="ProductController.updateField(${p.id}, 'date', this.value)" placeholder="${p.isNearExpiry ? 'VD: 15022027' : ''}" class="tbl-wrap-input text-xs w-full ${p.isNearExpiry ? 'border-pink-400 bg-pink-50/70 font-bold text-[#be123c]' : 'text-slate-500'}">${Utils.escapeHTML(pDate)}</textarea>
                        </td>
                        <td class="text-center" data-label="Số lượng">
                            <input type="number" min="0" max="999" value="${p.quantity ?? 1}" onchange="ProductController.updateField(${p.id}, 'quantity', Math.max(0, parseInt(this.value, 10) || 0))" class="text-center font-bold text-slate-800 bg-slate-50 border border-slate-200 !py-1 min-w-[64px] w-full md:w-16">
                        </td>
                        <td class="text-center" data-label="Cận Date">
                            <input type="checkbox" ${p.isNearExpiry ? 'checked' : ''} onchange="ProductController.toggleRowNearExpiry(${p.id}, this.checked)" class="w-4 h-4 rounded accent-[#E60067] cursor-pointer" title="Cận Date: Giảm 50% & bỏ khuyến mãi">
                        </td>
                        <td class="text-center" data-label="Xóa">
                            <button type="button" onclick="ProductController.deleteProduct(${p.id})" title="Xóa mục này" aria-label="Xóa mục này" class="text-slate-500 hover:text-[var(--ava-red)] hover:bg-rose-50 p-2 rounded-lg transition w-full md:w-10 md:h-10 inline-flex items-center justify-center">
                                <i data-feather="trash-2" class="w-4 h-4 inline"></i>
                            </button>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
                this.resizeAllTextareas();
                requestAnimationFrame(() => this.resizeAllTextareas());
                feather.replace();
                if (window.SvgPopupStudio) SvgPopupStudio.syncFromProducts();
            },

            resizeAllTextareas() {
                const tbody = document.getElementById("product-list-tbody");
                if (!tbody) return;
                tbody.querySelectorAll('textarea.tbl-wrap-input').forEach(ta => this.autoResizeTextarea(ta));
            },

            autoResizeTextarea(el) {
                if (!el) return;
                if (el.offsetParent === null || el.clientWidth <= 20) {
                    el.style.height = 'auto';
                    return;
                }
                el.style.height = 'auto';
                el.style.height = (el.scrollHeight > 0 ? el.scrollHeight : 28) + 'px';
            },

            async toggleRowNearExpiry(id, checked) {
                const p = this.products.find((x) => x.id === id);
                if (!p) return;
                if (checked) {
                    p._beforeNear = {
                        price: p.price || '',
                        originalPrice: p.originalPrice || '',
                        promo: p.promo || '',
                        date: p.date || ''
                    };
                    const origNum = Utils.parseNumericPrice(p.originalPrice || '');
                    const saleNum = Utils.parseNumericPrice(p.price || '');
                    const base = (origNum && origNum > 0) ? origNum : (saleNum || 0);
                    if (base > 0) {
                        p.originalPrice = Math.round(base).toLocaleString('vi-VN');
                        p.price = Math.round(base * 0.5).toLocaleString('vi-VN');
                    }
                    p.promo = '';
                    if (!p.date || String(p.date).trim().toUpperCase() === 'AVAKIDS') {
                        p.date = '';
                    }
                    p.isNearExpiry = true;
                } else {
                    if (p._beforeNear) {
                        p.price = p._beforeNear.price;
                        p.originalPrice = p._beforeNear.originalPrice;
                        p.promo = p._beforeNear.promo;
                        if (p._beforeNear.date !== undefined) p.date = p._beforeNear.date;
                        delete p._beforeNear;
                    }
                    p.isNearExpiry = false;
                }
                await DBManager.updateProduct(p);
                await this.loadProducts();
                if (checked) {
                    requestAnimationFrame(() => {
                        const hsdInput = document.querySelector(`textarea[data-hsd-id="${id}"]`);
                        if (hsdInput) {
                            hsdInput.focus();
                            hsdInput.select?.();
                        }
                    });
                }
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(checked ? 'Đã bật Cận Date (-50% & bỏ KM) — hãy nhập Hạn sử dụng!' : 'Đã khôi phục giá trước Cận Date!');
                }
            },

            async updateField(id, field, value) {
                const target = this.products.find(p => p.id === id);
                if (target) {
                    target[field] = value;
                    await DBManager.updateProduct(target);
                    this.updateCounters();
                    Utils.showToast("Đã lưu thay đổi"); 
                }
            },

            async addManualProduct() {
                const name = document.getElementById("manual-name").value.trim();
                const priceRaw = document.getElementById("manual-price").value.trim();
                const origRaw = document.getElementById("manual-original-price").value.trim();
                let promo = document.getElementById("manual-promo").value.trim();
                const dkVal = (document.getElementById("manual-dk")?.value || "").trim();
                const dateVal = document.getElementById("manual-date").value.trim(); 
                const qty = parseInt(document.getElementById("manual-quantity").value) || 1;

                if (!name || !priceRaw) {
                    alert("Vui lòng điền Tên sản phẩm và Giá giảm/Chữ giảm giá!");
                    return;
                }

                let priceRes = PriceParser.parse(priceRaw, true);

                let origFormatted = "";
                if (origRaw) {
                    const origRes = PriceParser.parse(origRaw, true);
                    origFormatted = origRes.formatted;
                }
                if (document.getElementById("manual-near-expiry")?.checked) {
                    const origN = Utils.parseNumericPrice(origFormatted);
                    const saleN = Utils.parseNumericPrice(priceRes.formatted);
                    const base = (origN && origN > 0) ? origN : (saleN || 0);
                    if (base > 0) {
                        origFormatted = Math.round(base).toLocaleString('vi-VN');
                        priceRes = PriceParser.parse(String(Math.round(base * 0.5)), true);
                    }
                    promo = "";
                }

                const resolvedImg = this.resolveProductImage({ name });
                await DBManager.addProduct({
                    name,
                    price: priceRes.formatted,
                    originalPrice: origFormatted,
                    promo: promo || "", 
                    dk: dkVal || "",
                    date: dateVal || `AVAKIDS`,
                    quantity: qty,
                    image_url: resolvedImg
                });

                const nearChk = document.getElementById("manual-near-expiry");
                const isNearExpiry = Boolean(nearChk?.checked);
                if (nearChk) nearChk.checked = false;

                document.getElementById("manual-name").value = "";
                document.getElementById("manual-price").value = "";
                document.getElementById("manual-original-price").value = "";
                document.getElementById("manual-date").value = "AVAKIDS";
                document.getElementById("manual-promo").value = "";
                if (document.getElementById("manual-dk")) document.getElementById("manual-dk").value = "";
                document.getElementById("manual-name").focus();

                await this.loadProducts();

                if (typeof MobileScannerManager !== 'undefined' && MobileScannerManager._returnAfterManualAdd) {
                    const mSku = MobileScannerManager._manualReturnSku || name;
                    MobileScannerManager._returnAfterManualAdd = false;
                    MobileScannerManager._manualReturnSku = '';
                    const saleN = Utils.parseNumericPrice(priceRes.formatted) || 0;
                    const origN = Utils.parseNumericPrice(origFormatted) || 0;
                    MobileScannerManager.addProductToQueue({
                        product_code: mSku,
                        product_name: name,
                        sale_price: saleN,
                        original_price: origN,
                        promo_text: isNearExpiry ? '' : (promo || '')
                    }, qty, mSku);
                    App.switchView('mobile-scan');
                    Utils.showToast("Đã thêm sản phẩm & quay lại Scan Mã Sản Phẩm!");
                    return;
                }
                Utils.showToast("Đã thêm sản phẩm thành công!");
            },

            formatThousandInput(el) {
                if (!el) return;
                const raw = String(el.value || '');
                // Nếu người dùng gõ chữ (VD: GIẢM SỐC, 50%...) thì giữ nguyên
                if (/[^0-9.,\s]/.test(raw)) return;
                const digits = raw.replace(/\D/g, '');
                if (!digits) {
                    el.value = '';
                    return;
                }
                const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
                if (el.value !== formatted) {
                    el.value = formatted;
                }
            },

            onManualNearExpiryChange(checked) {
                if (!checked) return;
                const origEl = document.getElementById('manual-original-price');
                const priceEl = document.getElementById('manual-price');
                const promoEl = document.getElementById('manual-promo');
                if (!priceEl) return;

                const origNum = Utils.parseNumericPrice(origEl?.value || '');
                const saleNum = Utils.parseNumericPrice(priceEl.value || '');
                const base = (origNum && origNum > 0) ? origNum : ((saleNum && saleNum > 0) ? saleNum : 0);
                if (base > 0) {
                    if (origEl && (!origNum || origNum <= 0)) {
                        origEl.value = Math.round(base).toLocaleString('vi-VN');
                    }
                    priceEl.value = Math.round(base * 0.5).toLocaleString('vi-VN');
                }
                if (promoEl) promoEl.value = '';
                Utils.showToast('Đã áp dụng CẬN DATE: giảm 50% & bỏ khuyến mãi!');
            },

            async deleteProduct(id) {
                await DBManager.deleteProduct(id);
                await this.loadProducts();
                Utils.showToast("Đã xóa sản phẩm");
            },

            _historyKey: 'avakids_popup_undo_history_v1',
            saveSnapshot(items, reason = 'clear') {
                if (!Array.isArray(items) || items.length === 0) return false;
                if (typeof localStorage === 'undefined') return false;
                try {
                    const raw = localStorage.getItem(this._historyKey);
                    const list = raw ? JSON.parse(raw) : [];
                    const next = Array.isArray(list) ? list : [];
                    next.unshift({
                        savedAt: new Date().toISOString(),
                        reason,
                        items: items.map(({ id, ...rest }) => rest)
                    });
                    localStorage.setItem(this._historyKey, JSON.stringify(next.slice(0, 10)));
                    return true;
                } catch (_) {
                    return false;
                }
            },

            getHistory() {
                if (typeof localStorage === 'undefined') return [];
                try {
                    const raw = localStorage.getItem(this._historyKey);
                    const list = raw ? JSON.parse(raw) : [];
                    return Array.isArray(list) ? list : [];
                } catch (_) {
                    return [];
                }
            },

            applyPromoSticker(stickerText) {
                const el = document.getElementById('manual-promo');
                if (!el) return;
                el.value = String(stickerText || '').trim();
                el.focus();
                if (typeof TemplateEngine !== 'undefined' && typeof TemplateEngine.updateLivePreview === 'function') {
                    TemplateEngine.updateLivePreview();
                }
                if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
                    Utils.showToast(`Đã gắn sticker: ${el.value}`);
                }
            },

            syncRestoreButton() {
                if (typeof document === 'undefined') return;
                const btn = document.getElementById('btn-restore-last-list');
                if (!btn) return;
                const hasSnap = this.getHistory().length > 0;
                btn.classList.toggle('hidden', !hasSnap);
            },

            async restoreLastSnapshot(index = 0) {
                const history = this.getHistory();
                const snap = history[index];
                if (!snap || !Array.isArray(snap.items) || snap.items.length === 0) {
                    if (typeof Utils !== 'undefined') Utils.showToast("Chưa có lịch sử để khôi phục");
                    return 0;
                }
                await DBManager.clearAll();
                await DBManager.addProductsBatch(snap.items);
                await this.loadProducts();
                this.syncRestoreButton();
                if (typeof Utils !== 'undefined') Utils.showToast(`Đã khôi phục ${snap.items.length} sản phẩm gần nhất!`);
                return snap.items.length;
            },

            async clearAllProducts() {
                if (confirm("Bạn có chắc muốn xóa sạch danh sách chờ in?")) {
                    const hadItems = this.saveSnapshot(this.products, 'clear');
                    await DBManager.clearAll();
                    await this.loadProducts();
                    this.syncRestoreButton();
                    if (hadItems) {
                        Utils.showToast("Đã dọn dẹp danh sách", "Hoàn tác", () => this.restoreLastSnapshot(0));
                    } else {
                        Utils.showToast("Đã dọn dẹp danh sách");
                    }
                }
            },

            filterTable() {
                const kw = document.getElementById("search-product-box").value.toLowerCase().trim();
                const filtered = this.products.filter(p => p.name.toLowerCase().includes(kw));
                this.renderTable(filtered);
            },

            updateCounters() {
                const totalItems = this.products.length;
                const totalPrints = this.products.reduce((sum, p) => sum + (p.quantity || 1), 0);
                document.getElementById("badge-total-items").innerText = `${totalItems} SP`;
                document.getElementById("badge-total-prints").innerText = `${totalPrints} Bản in`;
                TemplateEngine.updateLivePreview();
                if (typeof HomeCommsManager !== 'undefined') {
                    HomeCommsManager.onQueueChanged();
                }
            }
        };

        const PrintRangeDialog = {
            _state: null,
            _mode: 'single',
            _keydownBound: false,

            open(opts = {}) {
                const modal = document.getElementById('print-range-modal');
                if (!modal) return;
                const totalPages = Math.max(1, parseInt(opts.totalPages, 10) || 1);
                const defMode = ['single', 'range', 'all'].includes(opts.defaultMode) ? opts.defaultMode : 'single';
                const clampPage = (n, fallback = 1) => {
                    const num = parseInt(n, 10);
                    if (isNaN(num)) return fallback;
                    return Math.min(totalPages, Math.max(1, num));
                };
                const defSingle = clampPage(opts.defaultSingle, 1);
                let defFrom = clampPage(opts.defaultFrom, 1);
                let defTo = clampPage(opts.defaultTo, totalPages);
                if (defFrom > defTo) { const t = defFrom; defFrom = defTo; defTo = t; }

                this._state = {
                    totalPages,
                    onConfirm: typeof opts.onConfirm === 'function' ? opts.onConfirm : null
                };

                const titleEl = document.getElementById('prm-title');
                const subEl = document.getElementById('prm-subtitle');
                const allBadge = document.getElementById('prm-all-badge');
                const sInp = document.getElementById('prm-single-input');
                const fInp = document.getElementById('prm-from-input');
                const tInp = document.getElementById('prm-to-input');

                if (titleEl) titleEl.textContent = opts.title || 'Chọn trang muốn in';
                if (subEl) subEl.textContent = opts.subtitle || `Tổng số hiện có: ${totalPages} trang`;
                if (allBadge) allBadge.textContent = `${totalPages} trang`;

                [sInp, fInp, tInp].forEach((inp) => {
                    if (!inp) return;
                    inp.min = '1';
                    inp.max = String(totalPages);
                });
                if (sInp) sInp.value = String(defSingle);
                if (fInp) fInp.value = String(defFrom);
                if (tInp) tInp.value = String(defTo);

                this.selectMode(defMode, { skipFocus: true });
                modal.classList.remove('hidden');
                if (typeof feather !== 'undefined') feather.replace();

                if (!this._keydownBound) {
                    this._keydownBound = true;
                    document.addEventListener('keydown', (e) => {
                        const m = document.getElementById('print-range-modal');
                        if (!m || m.classList.contains('hidden')) return;
                        if (e.key === 'Escape') {
                            e.preventDefault();
                            this.close();
                        } else if (e.key === 'Enter' && m.contains(document.activeElement) && document.activeElement?.tagName !== 'BUTTON') {
                            e.preventDefault();
                            this.confirm();
                        }
                    });
                }
            },

            close() {
                const modal = document.getElementById('print-range-modal');
                if (modal) modal.classList.add('hidden');
                this._state = null;
            },

            selectMode(mode, opts = {}) {
                if (!['single', 'range', 'all'].includes(mode)) mode = 'single';
                this._mode = mode;

                ['single', 'range', 'all'].forEach((m) => {
                    const radio = document.getElementById(`prm-radio-${m}`);
                    const card = document.getElementById(`prm-card-${m}`);
                    if (radio) radio.checked = (m === mode);
                    if (card) {
                        card.classList.toggle('border-2', m === mode);
                        card.classList.toggle('border-[var(--ava-pink)]', m === mode);
                        card.classList.toggle('bg-[var(--ava-pink-soft)]', m === mode);
                        card.classList.toggle('border', m !== mode);
                        card.classList.toggle('border-slate-200', m !== mode);
                        card.classList.toggle('bg-white', m !== mode);
                    }
                });

                if (!opts.skipFocus) {
                    if (mode === 'single') document.getElementById('prm-single-input')?.focus();
                    else if (mode === 'range') document.getElementById('prm-from-input')?.focus();
                }
                this.updatePreview();
            },

            getSelectedPages() {
                const total = this._state?.totalPages || 1;
                if (this._mode === 'all') {
                    const nums = [];
                    for (let i = 1; i <= total; i++) nums.push(i);
                    return { valid: true, pageNumbers: nums, label: `Tất cả ${total} trang (1-${total})` };
                }
                if (this._mode === 'single') {
                    const raw = document.getElementById('prm-single-input')?.value?.trim() || '';
                    const num = parseInt(raw, 10);
                    if (!/^\d+$/.test(raw) || isNaN(num) || num < 1 || num > total) {
                        return { valid: false, pageNumbers: [], error: `Vui lòng nhập số trang hợp lệ từ 1 đến ${total}.` };
                    }
                    return { valid: true, pageNumbers: [num], label: `Trang ${num} (1 trang)` };
                }
                const rawFrom = document.getElementById('prm-from-input')?.value?.trim() || '';
                const rawTo = document.getElementById('prm-to-input')?.value?.trim() || '';
                const from = parseInt(rawFrom, 10);
                const to = parseInt(rawTo, 10);
                if (!/^\d+$/.test(rawFrom) || !/^\d+$/.test(rawTo) || isNaN(from) || isNaN(to)) {
                    return { valid: false, pageNumbers: [], error: `Vui lòng nhập số trang bắt đầu và kết thúc từ 1 đến ${total}.` };
                }
                if (from < 1 || to < 1 || from > total || to > total) {
                    return { valid: false, pageNumbers: [], error: `Số trang phải nằm trong khoảng 1 - ${total}.` };
                }
                if (from > to) {
                    return { valid: false, pageNumbers: [], error: `Trang bắt đầu (${from}) phải nhỏ hơn hoặc bằng trang kết thúc (${to}).` };
                }
                const nums = [];
                for (let i = from; i <= to; i++) nums.push(i);
                const label = from === to ? `Trang ${from} (1 trang)` : `Từ trang ${from} đến trang ${to} (${nums.length} trang)`;
                return { valid: true, pageNumbers: nums, label };
            },

            updatePreview() {
                const sumEl = document.getElementById('prm-summary');
                const errEl = document.getElementById('prm-error');
                const btnEl = document.getElementById('prm-confirm-btn');
                const res = this.getSelectedPages();
                if (res.valid) {
                    if (sumEl) {
                        sumEl.textContent = `Sẽ in: ${res.label}`;
                        sumEl.classList.remove('hidden');
                    }
                    if (errEl) {
                        errEl.textContent = '';
                        errEl.classList.add('hidden');
                    }
                    if (btnEl) btnEl.disabled = false;
                } else {
                    if (sumEl) sumEl.classList.add('hidden');
                    if (errEl) {
                        errEl.textContent = res.error;
                        errEl.classList.remove('hidden');
                    }
                    if (btnEl) btnEl.disabled = true;
                }
                return res;
            },

            confirm() {
                const res = this.updatePreview();
                if (!res.valid || !res.pageNumbers.length) return;
                const cb = this._state?.onConfirm;
                this.close();
                if (typeof cb === 'function') cb(res.pageNumbers);
            }
        };

        const PrintEngine = {
            capacityMap: { 'A8': 15, 'A6': 4, 'NGANG': 4, 'GIAMNGAY': 4, 'TRON': 8 },

            clearPrintPageFilter() {
                document.querySelectorAll('#print-sheet-wrapper .print-page').forEach((el) => {
                    el.classList.remove('ava-print-skip', 'ava-print-last-visible');
                });
            },

            openPrintRangeChoice() {
                const sheets = Array.from(document.querySelectorAll('#print-sheet-wrapper .print-page'));
                const totalPages = sheets.length;
                if (totalPages === 0) {
                    alert('Không có trang nào để in!');
                    return;
                }
                PrintRangeDialog.open({
                    title: 'Chọn trang muốn in (Popup A4)',
                    subtitle: `Bản xem trước hiện có ${totalPages} trang A4`,
                    totalPages,
                    defaultMode: totalPages === 1 ? 'single' : 'all',
                    defaultSingle: 1,
                    defaultFrom: 1,
                    defaultTo: totalPages,
                    onConfirm: (pageNumbers) => this.executePrintRange(pageNumbers)
                });
            },

            executePrintRange(pageNumbers) {
                const sheets = Array.from(document.querySelectorAll('#print-sheet-wrapper .print-page'));
                if (!sheets.length) return;
                const keepSet = new Set(pageNumbers || []);
                let lastVisibleEl = null;
                sheets.forEach((el, idx) => {
                    el.classList.remove('ava-print-skip', 'ava-print-last-visible');
                    if (keepSet.size > 0 && !keepSet.has(idx + 1)) {
                        el.classList.add('ava-print-skip');
                    } else {
                        lastVisibleEl = el;
                    }
                });
                if (lastVisibleEl) lastVisibleEl.classList.add('ava-print-last-visible');

                const cleanup = () => {
                    this.clearPrintPageFilter();
                    window.removeEventListener('afterprint', cleanup);
                };
                window.addEventListener('afterprint', cleanup);
                window.print();
            },

            openPreviewModal() {
                this.clearPrintPageFilter();
                if (ProductController.products.length === 0) {
                    alert("Danh sách in đang trống!");
                    return;
                }

                const modal = document.getElementById("print-preview-modal");
                const wrapper = document.getElementById("print-sheet-wrapper");
                wrapper.innerHTML = "";

                const printList = [];
                ProductController.products.forEach(p => {
                    const qty = p.quantity || 1;
                    for (let i = 0; i < qty; i++) printList.push(p);
                });

                const format = TemplateEngine.activeFormat;
                const capacity = this.capacityMap[format] || 4;
                const totalPages = Math.ceil(printList.length / capacity);

                document.getElementById("preview-stat-summary").innerText = 
                    `Sẽ in ${printList.length} popup (${format}) dàn trên ${totalPages} trang giấy A4.`;

                const config = TemplateEngine.templates[format];

                for (let page = 0; page < totalPages; page++) {
                    const pageItems = printList.slice(page * capacity, (page + 1) * capacity);
                    const pageDiv = document.createElement("div");
                    pageDiv.className = `print-page layout-${format} bg-white shadow-xl border border-slate-200`;

                    pageItems.forEach(item => {
                        pageDiv.innerHTML += TemplateEngine.renderPopupHTML(item, config, true, format);
                    });

                    wrapper.appendChild(pageDiv);
                }

                modal.classList.remove("hidden");
                
                setTimeout(() => {
                    this.autoScaleTextToFit();
                }, 50); 
            },
            
            autoScaleTextToFit() {
                const wrap = document.getElementById('print-sheet-wrapper');
                if (wrap && typeof TemplateEngine !== 'undefined') {
                    TemplateEngine.autoScaleTextToFitNode(wrap);
                }
            },

            closeModal() {
                this.clearPrintPageFilter();
                document.getElementById("print-preview-modal").classList.add("hidden");
            },
            
            // LƯU Ý KHI USER CLICK DROPDOWN SẼ LÀM MẤT FOCUS VÙNG CHỮ. 
            // TA SẼ LƯU VÙNG CHỌN GẦN NHẤT.
            lastSelectionRange: null,

            saveSelection: function() {
                const selection = window.getSelection();
                if (selection.rangeCount > 0 && !selection.isCollapsed) {
                    this.lastSelectionRange = selection.getRangeAt(0).cloneRange();
                }
            },

            applyBlackStrikeThrough: function() {
                let range = null;
                const selection = window.getSelection();
                if (selection.rangeCount > 0 && !selection.isCollapsed) {
                    range = selection.getRangeAt(0);
                } else if (this.lastSelectionRange) {
                    range = this.lastSelectionRange;
                }
                
                if (!range) {
                    alert("Vui lòng bôi đen dòng chữ cần gạch ngang trước khi bấm!");
                    return;
                }
                
                const span = document.createElement("span");
                // MẶC ĐỊNH LUÔN LÀ ĐEN VÀ DÀY 3PX
                span.style.cssText = `text-decoration: line-through !important; text-decoration-color: #000000 !important; -webkit-text-decoration-color: #000000 !important; text-decoration-thickness: 3px !important; color: #000000 !important;`;
                
                try {
                    range.surroundContents(span);
                    window.getSelection().removeAllRanges();
                    this.lastSelectionRange = null;
                } catch(e) {
                    document.execCommand('strikeThrough', false, null);
                }
            },
            
            // Hàm thay đổi độ dày/màu ngay lập tức nếu đang bôi đen chữ đã gạch
            updateStrikeStyle: function() {
                if (!this.lastSelectionRange) return; // Không có vùng nhớ thì thôi
                
                let parentNode = this.lastSelectionRange.startContainer.parentElement;
                while (parentNode && parentNode.nodeName !== 'DIV' && !parentNode.classList.contains('autofit-text')) {
                    if (parentNode.style.textDecorationLine === 'line-through' || parentNode.style.textDecoration.includes('line-through')) {
                        const thickness = document.getElementById('strike-thickness-preview').value;
                        const sColor = document.getElementById('strike-color-picker-preview').value;
                        parentNode.style.textDecorationThickness = thickness + ' !important';
                        parentNode.style.textDecorationColor = sColor + ' !important';
                        return;
                    }
                    parentNode = parentNode.parentElement;
                }
            },
            
            changeStrikeThickness: function(val) {
                this.updateStrikeStyle();
            },
            
            changeStrikeColor: function(val) {
                this.updateStrikeStyle();
            },
            
            adjustFontSize(delta) {
                const selection = window.getSelection();
                if (!selection.rangeCount) return;
                
                const range = selection.getRangeAt(0);
                if (range.collapsed) return; 

                const span = document.createElement("span");
                let parentElem = selection.anchorNode.parentElement;
                let currentSize = 16; 
                if(parentElem) {
                     let sizeStr = window.getComputedStyle(parentElem).fontSize;
                     if(sizeStr) currentSize = parseFloat(sizeStr);
                }
                
                let newSize = currentSize + (delta * 2); 
                span.style.fontSize = newSize + "px";
                
                try {
                    range.surroundContents(span);
                } catch(e) {
                    let sizeCmd = delta > 0 ? 5 : 2; 
                    document.execCommand("fontSize", false, sizeCmd);
                }
            }
        };

