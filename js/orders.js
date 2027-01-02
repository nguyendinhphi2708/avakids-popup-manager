        const OrderReceiptDesigner = {
            STORAGE_KEY: 'avakids_receipt_form_v1',
            SUPABASE_ID: 'RECEIPT_FORM_V1',
            defaultConfig: {
                paperWidthMm: 80,
                printableWidthMm: 72,
                paddingYmm: 2,
                paddingXmm: 1,
                lineHeightScale: 1.35,
                logoSizePx: 24,
                fontFamily: "Arial, 'Roboto', sans-serif",
                baseFontSize: 11.5,
                brandTitle: 'AVAKids',
                receiptTitle: 'BIÊN NHẬN KIỂM PHIẾU GIAO HÀNG',
                showWarehouseLine: true,
                warehouseLine: 'Kho xuất: AVK_HCM_PTB - 02 Nguyễn Sơn',
                showCustomerLine: true,
                customerLabel: 'Khách hàng:',
                orderCodePrefix: '28313SO',
                orderCodeLabel: 'Mã đơn hàng:',
                orderCodeCustom: '',
                printInfoLabel: 'Lần in:',
                showLogo: true,
                showDeliveryContact: true,
                deliveryContactLabel: 'Liên hệ giao hàng:',
                showAddress: true,
                addressLabel: 'Địa chỉ giao:',
                showDeliveryTimeBox: true,
                deliveryTimeLabel: 'Giờ giao:',
                maskPhone: true,
                colHeaderPrice: 'Đơn giá',
                colHeaderQty: 'Số lượng',
                colHeaderTotal: 'Thành tiền',
                showOriginalPrice: true,
                showFlashSaleBadge: true,
                flashSaleLabel: 'FLASH SALE',
                showAddonBadge: true,
                addonLabel: 'BÁN KÈM ƯU ĐÃI',
                showPromoText: true,
                promoPrefix: 'KM:',
                showTotalRow: true,
                totalLabel: 'Tổng tiền:',
                showPaidRow: true,
                paidLabel: 'Đã thanh toán:',
                showVoucherRow: true,
                voucherLabel: 'Tiền PMH:',
                showRemainingBox: true,
                remainingLabel: 'Còn lại phải thu:',
                showMonthlyPromo: true,
                monthlyPromoTitle: '',
                monthlyPromoBody: 'Đơn hàng tạm lập khi hệ thống bảo trì • Quý khách kiểm tra kỹ hàng trước khi thanh toán.',
                showVatNote: true,
                vatNoteText: 'AVA Kids chỉ xuất hoá đơn trong ngày. Quý khách in bản sao HĐ VAT tại https://hddt.avakids.com',
                showInvoiceSection: true,
                invoiceSectionTitle: 'Thông tin hoá đơn:',
                showInvoiceIds: true,
                voucherCodeLabel: 'Mã phiếu xuất:',
                voucherCodePrefix: '28415OV',
                voucherCodeCustom: '',
                lookupCodeLabel: 'Mã tra cứu hóa đơn:',
                lookupCodeCustom: '',
                showQrCode: true,
                qrBaseUrl: 'https://hddt.avakids.com',
                qrSizePx: 62,
                showPolicyNote: true,
                policyIntroText: 'Cảm ơn Quý Khách hàng đã đồng ý với chính sách xử lý dữ liệu cá nhân của Chúng tôi tại:',
                policyUrl: 'https://avaw.vn/csxldlcn',
                showHotlines: true,
                hotlineGopYLabel: 'Tổng đài góp ý/khiếu nại:',
                hotlineGopY: '1900866894',
                hotlineBanHangLabel: 'Tổng đài bán hàng:',
                hotlineBanHang: '1900866874',
                showReturnNote: true,
                returnNote: 'Sản phẩm KHÔNG áp dụng đổi trả, vui lòng kiểm tra trước khi thanh toán.',
                showOrderMeta: true,
                staffNameLabel: 'Nhân viên bán hàng:',
                staffPhoneLabel: 'SĐT NV:',
                defaultStaffName: '',
                defaultStaffPhone: '',
                showFooterNote: true,
                footerNote: 'Hệ thống QR tích điểm đang tạm gián đoạn, đơn hàng này sẽ được tích điểm tự động vào số điện thoại {PHONE}. Vui lòng liên hệ 1900866894 nếu quý khách không yêu cầu tích điểm.',
                shops: [
                    {
                        id: 'AVK_HCM_PTB',
                        name: 'Siêu thị 28415 - AVK_HCM_PTB (02 Nguyễn Sơn)',
                        printer1Name: 'Máy In Nhiệt 1',
                        printer1Ip: '10.100.100.45',
                        printer1Port: 9100,
                        printer2Name: 'Máy In Nhiệt 2',
                        printer2Ip: '10.100.100.46',
                        printer2Port: 9100
                    }
                ]
            },
            config: null,
            initialized: false,

            getConfig() {
                if (!this.config) {
                    let saved = null;
                    try {
                        const raw = localStorage.getItem(this.STORAGE_KEY);
                        if (raw) saved = JSON.parse(raw);
                    } catch (_) {}
                    this.config = Object.assign({}, this.defaultConfig, saved || {});
                    if (!Array.isArray(this.config.shops) || this.config.shops.length === 0) {
                        this.config.shops = JSON.parse(JSON.stringify(this.defaultConfig.shops));
                    }
                    // Đảm bảo bỏ dòng chữ tiêu đề khuyến mãi trong tháng kể cả khi máy đã lưu bản cũ
                    this.config.monthlyPromoTitle = '';
                }
                return this.config;
            },

            setOnlineTemplate(cloudCfg) {
                if (!cloudCfg || typeof cloudCfg !== 'object') return;
                this.config = Object.assign({}, this.defaultConfig, cloudCfg);
                if (!Array.isArray(this.config.shops) || this.config.shops.length === 0) {
                    this.config.shops = JSON.parse(JSON.stringify(this.defaultConfig.shops));
                }
                this.config.monthlyPromoTitle = '';
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.config)); } catch (_) {}
                if (this.initialized) {
                    this.syncInputsFromConfig();
                    this.renderDesignerPreview();
                }
                if (typeof OrderManager !== 'undefined') {
                    OrderManager.generateNewCodes();
                    OrderManager.renderShopSelector();
                    OrderManager.renderAll();
                }
            },

            init() {
                this.getConfig();
                this.initialized = true;
                this.syncInputsFromConfig();
                this.renderDesignerPreview();
            },

            syncInputsFromConfig() {
                const c = this.getConfig();
                const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
                const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };

                setVal('od-paper-width', c.paperWidthMm);
                setVal('od-printable-width', c.printableWidthMm);
                setVal('od-font-size', c.baseFontSize);
                setVal('od-pad-y', c.paddingYmm);
                setVal('od-pad-x', c.paddingXmm);
                setVal('od-logo-size', c.logoSizePx);
                setVal('od-font-family', c.fontFamily);
                setVal('od-line-height', String(c.lineHeightScale || 1.35));

                setVal('od-brand-title', c.brandTitle);
                setVal('od-receipt-title', c.receiptTitle);
                setVal('od-warehouse-line', c.warehouseLine);
                setVal('od-customer-label', c.customerLabel);
                setVal('od-delivery-contact-label', c.deliveryContactLabel);
                setVal('od-address-label', c.addressLabel);
                setVal('od-delivery-time-label', c.deliveryTimeLabel);

                setVal('od-col-price', c.colHeaderPrice);
                setVal('od-col-qty', c.colHeaderQty);
                setVal('od-col-total', c.colHeaderTotal);
                setVal('od-flash-label', c.flashSaleLabel);
                setVal('od-addon-label', c.addonLabel);
                setVal('od-promo-prefix', c.promoPrefix);
                setVal('od-total-label', c.totalLabel);
                setVal('od-paid-label', c.paidLabel);
                setVal('od-voucher-label', c.voucherLabel);
                setVal('od-remaining-label', c.remainingLabel);

                setVal('od-monthly-promo', c.monthlyPromoBody);
                setVal('od-vat-note', c.vatNoteText);
                setVal('od-invoice-title', c.invoiceSectionTitle);
                setVal('od-qr-size', c.qrSizePx);
                setVal('od-voucher-code-label', c.voucherCodeLabel);
                setVal('od-voucher-prefix', c.voucherCodePrefix);
                setVal('od-voucher-custom', c.voucherCodeCustom);
                setVal('od-lookup-code-label', c.lookupCodeLabel);
                setVal('od-lookup-custom', c.lookupCodeCustom);
                setVal('od-qr-url', c.qrBaseUrl);

                setVal('od-policy-intro', c.policyIntroText);
                setVal('od-policy-url', c.policyUrl);
                setVal('od-hotline-gopy-label', c.hotlineGopYLabel);
                setVal('od-hotline-gopy', c.hotlineGopY);
                setVal('od-hotline-banhang-label', c.hotlineBanHangLabel);
                setVal('od-hotline-banhang', c.hotlineBanHang);
                setVal('od-return-note', c.returnNote);
                setVal('od-staff-name-label', c.staffNameLabel);
                setVal('od-staff-phone-label', c.staffPhoneLabel);
                setVal('od-default-staff-name', c.defaultStaffName);
                setVal('od-default-staff-phone', c.defaultStaffPhone);
                setVal('od-footer-note', c.footerNote);

                setChk('od-show-logo', c.showLogo);
                setChk('od-show-warehouse', c.showWarehouseLine);
                setChk('od-show-customer', c.showCustomerLine);
                setChk('od-show-delivery-contact', c.showDeliveryContact);
                setChk('od-show-address', c.showAddress);
                setChk('od-show-time-box', c.showDeliveryTimeBox);
                setChk('od-mask-phone', c.maskPhone);

                setChk('od-show-orig-price', c.showOriginalPrice);
                setChk('od-show-flash', c.showFlashSaleBadge);
                setChk('od-show-addon', c.showAddonBadge);
                setChk('od-show-promo', c.showPromoText);
                setChk('od-show-total-row', c.showTotalRow);
                setChk('od-show-paid-row', c.showPaidRow);
                setChk('od-show-voucher-row', c.showVoucherRow);
                setChk('od-show-remaining-box', c.showRemainingBox);

                setChk('od-show-monthly-promo', c.showMonthlyPromo);
                setChk('od-show-vat-note', c.showVatNote);
                setChk('od-show-invoice-section', c.showInvoiceSection);
                setChk('od-show-invoice-ids', c.showInvoiceIds);
                setChk('od-show-qr', c.showQrCode);
                setChk('od-show-policy', c.showPolicyNote);
                setChk('od-show-hotlines', c.showHotlines);
                setChk('od-show-return-note', c.showReturnNote);
                setChk('od-show-order-meta', c.showOrderMeta);
                setChk('od-show-footer-note', c.showFooterNote);

                const b80 = document.getElementById('ord-btn-paper-80');
                const b58 = document.getElementById('ord-btn-paper-58');
                if (b80) b80.classList.toggle('active', Number(c.paperWidthMm) >= 70);
                if (b58) b58.classList.toggle('active', Number(c.paperWidthMm) < 70);

                const spec = document.getElementById('od-spec-badge');
                if (spec) spec.textContent = `${c.paperWidthMm}mm (vùng in ${c.printableWidthMm}mm)`;
                this.renderShopsEditor();
            },

            renderShopsEditor() {
                const wrap = document.getElementById('od-shops-list');
                if (!wrap) return;
                const c = this.getConfig();
                const shops = Array.isArray(c.shops) ? c.shops : [];
                wrap.innerHTML = shops.map((s, idx) => `
                    <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-extrabold text-sky-900">Shop #${idx + 1}</span>
                            <div class="flex items-center gap-2">
                                <button type="button" onclick="OrderReceiptDesigner.downloadInstallerForShop(${idx})" class="text-[10.5px] font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded cursor-pointer">⬇ Tải file cài Trạm In (.bat)</button>
                                ${shops.length > 1 ? `<button type="button" onclick="OrderReceiptDesigner.removeShopConfig(${idx})" class="text-[10.5px] font-bold text-rose-600 hover:underline cursor-pointer">Xóa Shop</button>` : ''}
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                                <label class="text-[10px] font-bold text-slate-500 block">Mã Shop (trùng shopId Trạm In)</label>
                                <input type="text" value="${Utils.escapeHTML(s.id || '')}" onchange="OrderReceiptDesigner.updateShopField(${idx}, 'id', this.value)" class="ava-input bg-white font-mono text-xs !py-1.5">
                            </div>
                            <div>
                                <label class="text-[10px] font-bold text-slate-500 block">Tên hiển thị Shop</label>
                                <input type="text" value="${Utils.escapeHTML(s.name || '')}" onchange="OrderReceiptDesigner.updateShopField(${idx}, 'name', this.value)" class="ava-input bg-white text-xs font-semibold !py-1.5">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div class="bg-white rounded-lg border border-slate-200 p-2 space-y-1">
                                <div class="text-[10px] font-extrabold text-slate-700">Máy in 1 (TCP/IP LAN 9100)</div>
                                <div class="grid grid-cols-12 gap-1.5">
                                    <input type="text" value="${Utils.escapeHTML(s.printer1Name || 'Máy In Nhiệt 1')}" onchange="OrderReceiptDesigner.updateShopField(${idx}, 'printer1Name', this.value)" placeholder="Tên máy in 1" class="col-span-6 ava-input text-[11px] !py-1 !px-2">
                                    <input type="text" value="${Utils.escapeHTML(s.printer1Ip || '')}" onchange="OrderReceiptDesigner.updateShopField(${idx}, 'printer1Ip', this.value)" placeholder="IP (VD: 10.100.100.45)" class="col-span-6 ava-input font-mono text-[11px] !py-1 !px-2">
                                </div>
                            </div>
                            <div class="bg-white rounded-lg border border-slate-200 p-2 space-y-1">
                                <div class="text-[10px] font-extrabold text-slate-700">Máy in 2 (TCP/IP LAN 9100)</div>
                                <div class="grid grid-cols-12 gap-1.5">
                                    <input type="text" value="${Utils.escapeHTML(s.printer2Name || 'Máy In Nhiệt 2')}" onchange="OrderReceiptDesigner.updateShopField(${idx}, 'printer2Name', this.value)" placeholder="Tên máy in 2" class="col-span-6 ava-input text-[11px] !py-1 !px-2">
                                    <input type="text" value="${Utils.escapeHTML(s.printer2Ip || '')}" onchange="OrderReceiptDesigner.updateShopField(${idx}, 'printer2Ip', this.value)" placeholder="IP (VD: 10.100.100.46)" class="col-span-6 ava-input font-mono text-[11px] !py-1 !px-2">
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('');
            },

            addShopConfig() {
                const c = this.getConfig();
                if (!Array.isArray(c.shops)) c.shops = [];
                const num = c.shops.length + 1;
                c.shops.push({
                    id: `SHOP_${num}`,
                    name: `Siêu thị #${num}`,
                    printer1Name: 'Máy In Nhiệt 1',
                    printer1Ip: '10.100.100.45',
                    printer1Port: 9100,
                    printer2Name: 'Máy In Nhiệt 2',
                    printer2Ip: '10.100.100.46',
                    printer2Port: 9100
                });
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
                this.renderShopsEditor();
                if (typeof OrderManager !== 'undefined') OrderManager.renderShopSelector();
            },

            updateShopField(idx, field, val) {
                const c = this.getConfig();
                if (!Array.isArray(c.shops) || !c.shops[idx]) return;
                c.shops[idx][field] = String(val || '').trim();
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
                if (typeof OrderManager !== 'undefined') OrderManager.renderShopSelector();
            },

            removeShopConfig(idx) {
                const c = this.getConfig();
                if (!Array.isArray(c.shops) || c.shops.length <= 1) return;
                c.shops.splice(idx, 1);
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
                this.renderShopsEditor();
                if (typeof OrderManager !== 'undefined') OrderManager.renderShopSelector();
            },

            downloadInstallerForShop(idx) {
                const c = this.getConfig();
                const shop = (Array.isArray(c.shops) && c.shops[idx]) ? c.shops[idx] : null;
                if (!shop || typeof OrderManager === 'undefined') return;
                OrderManager.downloadShopBridgeInstaller(shop.id);
            },

            setPaperWidth(mm) {
                const c = this.getConfig();
                c.paperWidthMm = mm === 58 ? 58 : 80;
                c.printableWidthMm = mm === 58 ? 50 : 72;
                c.baseFontSize = mm === 58 ? 10 : 11.5;
                this.syncInputsFromConfig();
                this.renderDesignerPreview();
                if (typeof OrderManager !== 'undefined') OrderManager.renderReceiptPreview();
            },

            updateField(key, value) {
                const c = this.getConfig();
                if (typeof value === 'number' && Number.isNaN(value)) return;
                c[key] = value;
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
                this.renderDesignerPreview();
                if (typeof OrderManager !== 'undefined') OrderManager.renderReceiptPreview();
            },

            renderDesignerPreview() {
                const stage = document.getElementById('order-designer-preview-stage');
                if (!stage || typeof OrderManager === 'undefined') return;
                const sampleOrder = OrderManager.getSampleOrderData();
                OrderManager.renderReceiptIntoElement(stage, sampleOrder, this.getConfig());
                const spec = document.getElementById('od-spec-badge');
                const c = this.getConfig();
                if (spec) spec.textContent = `${c.paperWidthMm}mm (vùng in ${c.printableWidthMm}mm)`;
            },

            saveDraft() {
                try {
                    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.getConfig()));
                    Utils.showToast('Đã lưu nháp Form Đơn Hàng trên máy này!');
                } catch (_) {}
            },

            resetToDefault() {
                if (!confirm('Khôi phục Form Đơn Hàng về mặc định ban đầu?')) return;
                this.config = JSON.parse(JSON.stringify(this.defaultConfig));
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.config)); } catch (_) {}
                this.syncInputsFromConfig();
                this.renderDesignerPreview();
                if (typeof OrderManager !== 'undefined') {
                    OrderManager.generateNewCodes();
                    OrderManager.renderReceiptPreview();
                }
                Utils.showToast('Đã khôi phục Form Đơn Hàng mặc định!');
            },

            async publishOnline() {
                const cfg = this.getConfig();
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
                if (!supabaseClient) {
                    alert('Chưa khởi tạo kết nối Supabase!');
                    return;
                }

                let activeUser = (typeof AuthManager !== 'undefined') ? AuthManager.user : null;
                if (!activeUser && supabaseClient.auth && typeof supabaseClient.auth.getSession === 'function') {
                    try {
                        const { data: ses } = await supabaseClient.auth.getSession();
                        if (ses && ses.session && ses.session.user) {
                            activeUser = ses.session.user;
                            if (typeof AuthManager !== 'undefined') AuthManager.user = activeUser;
                        }
                    } catch (_) {}
                }
                if (!activeUser) {
                    alert('Yêu cầu đăng nhập tài khoản Admin Supabase để xuất bản Form Đơn Hàng online!');
                    return;
                }

                try {
                    const nowIso = new Date().toISOString();
                    const payload = {
                        id: this.SUPABASE_ID,
                        name: 'Form Đơn Hàng (EPSON TM-T81III)',
                        config: cfg,
                        updated_at: nowIso,
                        updated_by: activeUser.id
                    };

                    const { error } = await supabaseClient.from('popup_templates').upsert(payload, { onConflict: 'id' });
                    if (error) {
                        // Nếu bảng popup_templates ràng buộc id theo các mẫu cũ, lưu dự phòng vào bản ghi mẫu đang có
                        const tplStore = (typeof TemplateEngine !== 'undefined' && TemplateEngine.templates) ? TemplateEngine.templates : {};
                        const fallbackId = ['GIAMNGAY', 'A8', 'A6', 'NGANG', 'TRON'].find((k) => tplStore[k]) || 'A8';
                        const baseTpl = JSON.parse(JSON.stringify(tplStore[fallbackId] || {}));
                        baseTpl._receiptFormV1 = cfg;
                        const fbPayload = {
                            id: fallbackId,
                            name: baseTpl.name || `Mẫu ${fallbackId}`,
                            config: baseTpl,
                            updated_at: nowIso,
                            updated_by: activeUser.id
                        };
                        const { error: fbErr } = await supabaseClient.from('popup_templates').upsert(fbPayload, { onConflict: 'id' });
                        if (fbErr) throw error;
                        if (typeof TemplateEngine !== 'undefined' && TemplateEngine.templates) {
                            TemplateEngine.templates[fallbackId] = baseTpl;
                        }
                    }

                    Utils.showToast('Đã xuất bản Form Đơn Hàng lên Cloud thành công!');
                    alert('Xuất bản Form Đơn Hàng lên Cloud thành công! Tất cả thiết bị sẽ nhận cấu hình mới.');
                } catch (err) {
                    alert('Lỗi lưu Form Đơn Hàng lên Supabase: ' + (err.message || err));
                }
            }
        };

        const OrderManager = {
            SEARCH_HISTORY_KEY: 'avakids_order_search_history_v1',
            SHOP_STORAGE_KEY: 'avakids_order_selected_shop_v1',
            STEP_META: {
                1: { title: 'TÌM KIẾM SẢN PHẨM' },
                2: { title: 'BÁN SP NHẬP NGOÀI' },
                3: { title: 'SẢN PHẨM BÁN KÈM' },
                4: { title: 'THÔNG TIN KHÁCH HÀNG & TT' },
                5: { title: 'TẠO ĐƠN HÀNG & IN' }
            },
            currentStep: 1,
            cart: [],
            cartSeq: 0,
            searchQuery: '',
            addonSearchQuery: '',
            searchHistory: [],
            selectedShopId: '',
            orderCode: '',
            voucherCode: '',
            lookupCode: '',
            printCount: 1,
            paidAmount: 0,
            voucherAmount: 0,
            initialized: false,

            init() {
                if (this.initialized) return;
                this.initialized = true;
                try {
                    const rawHist = localStorage.getItem(this.SEARCH_HISTORY_KEY);
                    if (rawHist) {
                        const parsed = JSON.parse(rawHist);
                        if (Array.isArray(parsed)) this.searchHistory = parsed.slice(0, 12);
                    }
                    this.selectedShopId = localStorage.getItem(this.SHOP_STORAGE_KEY) || '';
                } catch (_) {}

                this.generateNewCodes();
                const delivEl = document.getElementById('order-delivery-time');
                if (delivEl && !delivEl.value) {
                    delivEl.value = this.formatDateTimeNow();
                }
                window.addEventListener('avakids-catalog-updated', () => {
                    this.updateCatalogStatus();
                    if (document.getElementById('order-view') && !document.getElementById('order-view').classList.contains('hidden')) {
                        this.renderSearchResults();
                        this.renderAddonSearchResults();
                    }
                });
                this.updateCatalogStatus();
                this.renderShopSelector();
                this.renderSearchHistory();
                this.renderAddonSearchResults();
                this.goToStep(1, false);
                this.renderAll();
            },

            onActivated() {
                this.updateCatalogStatus();
                this.renderShopSelector();
                this.renderSearchHistory();
                this.renderSearchResults();
                this.renderAddonSearchResults();
                this.renderAll();
            },

            getShops() {
                const cfg = (typeof OrderReceiptDesigner !== 'undefined') ? OrderReceiptDesigner.getConfig() : {};
                if (Array.isArray(cfg.shops) && cfg.shops.length > 0) return cfg.shops;
                return (typeof OrderReceiptDesigner !== 'undefined' && Array.isArray(OrderReceiptDesigner.defaultConfig.shops))
                    ? OrderReceiptDesigner.defaultConfig.shops
                    : [{ id: 'AVK_HCM_PTB', name: 'Siêu thị 28415 - AVK_HCM_PTB', printer1Name: 'Máy In Nhiệt 1', printer1Ip: '10.100.100.45', printer1Port: 9100, printer2Name: 'Máy In Nhiệt 2', printer2Ip: '10.100.100.46', printer2Port: 9100 }];
            },

            getActiveShop() {
                const shops = this.getShops();
                const code = String(this.selectedShopId || '').trim();
                const found = shops.find((s) => String(s.id || '').toLowerCase() === code.toLowerCase());
                if (found) return found;
                if (code) {
                    return {
                        id: code,
                        name: `Shop ${code}`,
                        printer1Name: 'Máy In Nhiệt 1',
                        printer1Ip: 'AUTO_SLOT_1',
                        printer1Port: 9100,
                        printer2Name: 'Máy In Nhiệt 2',
                        printer2Ip: 'AUTO_SLOT_2',
                        printer2Port: 9100
                    };
                }
                return shops[0];
            },

            onShopChange(shopId) {
                if (shopId === '__CUSTOM__') {
                    const inp = document.getElementById('order-shop-code-input');
                    if (inp) {
                        inp.focus();
                        inp.select();
                    }
                    return;
                }
                this.selectedShopId = String(shopId || '').trim();
                try { localStorage.setItem(this.SHOP_STORAGE_KEY, this.selectedShopId); } catch (_) {}
                this.renderShopSelector();
            },

            onCustomShopInput(val) {
                const clean = String(val || '').trim();
                this.selectedShopId = clean;
                try { localStorage.setItem(this.SHOP_STORAGE_KEY, clean); } catch (_) {}
                this.renderShopSelector(true);
            },

            renderShopSelector(fromTextInput = false) {
                const shops = this.getShops();
                const active = this.getActiveShop();
                if (active && !this.selectedShopId && !fromTextInput) this.selectedShopId = active.id;
                const matchedPreset = shops.find((s) => active && s.id === active.id);

                const codeInp = document.getElementById('order-shop-code-input');
                if (codeInp && !fromTextInput && active) {
                    codeInp.value = active.id || '';
                }

                const sel = document.getElementById('order-shop-select');
                if (sel) {
                    const presetOpts = shops.map((s) => `<option value="${Utils.escapeHTML(s.id)}">${Utils.escapeHTML(s.name || s.id)} (${Utils.escapeHTML(s.id)})</option>`).join('');
                    sel.innerHTML = `<option value="__CUSTOM__">-- Hoặc chọn Shop mẫu --</option>` + presetOpts;
                    sel.value = matchedPreset ? matchedPreset.id : '__CUSTOM__';
                }
                const guideSel = document.getElementById('order-guide-shop-select');
                if (guideSel) {
                    const presetOpts = shops.map((s) => `<option value="${Utils.escapeHTML(s.id)}">${Utils.escapeHTML(s.name || s.id)} (${Utils.escapeHTML(s.id)})</option>`).join('');
                    guideSel.innerHTML = `<option value="__CUSTOM__">-- Tải bản dùng chung 95 shop (hỏi Mã Shop khi cài) --</option>` + presetOpts;
                    guideSel.value = matchedPreset && this.selectedShopId ? matchedPreset.id : '__CUSTOM__';
                }
                const headerLbl = document.getElementById('order-active-shop-label');
                if (headerLbl && active) headerLbl.textContent = active.name || active.id;

                const infoEl = document.getElementById('order-shop-printers-info');
                if (infoEl && active) {
                    const p1Txt = /^AUTO/i.test(active.printer1Ip || '') ? 'Tự nhận từ Trạm In shop' : `${active.printer1Ip}:9100`;
                    const p2Txt = /^AUTO/i.test(active.printer2Ip || '') ? 'Tự nhận từ Trạm In shop' : `${active.printer2Ip}:9100`;
                    infoEl.textContent = `Máy 1: ${p1Txt}  |  Máy 2: ${p2Txt}`;
                }

                const step5Pill = document.getElementById('order-step5-shop-pill');
                if (step5Pill && active) step5Pill.textContent = `Shop: ${active.id}`;

                const p1Title = document.getElementById('order-p1-btn-title');
                const p1Ip = document.getElementById('order-p1-btn-ip');
                const p2Title = document.getElementById('order-p2-btn-title');
                const p2Ip = document.getElementById('order-p2-btn-ip');
                if (active) {
                    if (p1Title) p1Title.textContent = `IN ${(active.printer1Name || 'MÁY IN 1').toUpperCase()}`;
                    if (p1Ip) p1Ip.textContent = /^AUTO/i.test(active.printer1Ip || '') ? `Tự nhận IP Shop ${active.id}` : `${active.printer1Ip}:${active.printer1Port || 9100}`;
                    if (p2Title) p2Title.textContent = `IN ${(active.printer2Name || 'MÁY IN 2').toUpperCase()}`;
                    if (p2Ip) p2Ip.textContent = /^AUTO/i.test(active.printer2Ip || '') ? `Tự nhận IP Shop ${active.id}` : `${active.printer2Ip}:${active.printer2Port || 9100}`;
                }
            },

            goToStep(step, doScroll = true) {
                const target = Math.max(1, Math.min(5, parseInt(step, 10) || 1));
                this.currentStep = target;
                for (let i = 1; i <= 5; i++) {
                    const panel = document.getElementById(`order-step-panel-${i}`);
                    if (panel) panel.classList.toggle('hidden', i !== target);

                    const tab = document.getElementById(`order-step-tab-${i}`);
                    if (tab) {
                        if (i === target) {
                            tab.className = 'order-step-tab shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold transition cursor-pointer bg-[#ec008c] text-white shadow-sm';
                        } else if (i === 5) {
                            tab.className = 'order-step-tab shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50';
                        } else {
                            tab.className = 'order-step-tab shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer bg-white text-slate-600 border border-slate-200 hover:bg-slate-50';
                        }
                    }
                }

                const hTitle = document.getElementById('order-step-header-title');
                const hBadge = document.getElementById('order-step-badge');
                if (hTitle) hTitle.textContent = this.STEP_META[target]?.title || 'TẠO ĐƠN HÀNG';
                if (hBadge) hBadge.textContent = `Bước ${target}/5`;

                // Trên mobile (< lg) chỉ mở khung xem trước bill ở Bước 5; trên Laptop (lg:flex) luôn hiện
                const previewCol = document.getElementById('order-preview-column');
                if (previewCol) {
                    previewCol.classList.toggle('hidden', target !== 5);
                    if (target === 5) previewCol.classList.add('flex');
                }

                const prevBtn = document.getElementById('order-btn-prev-step');
                const nextBtn = document.getElementById('order-btn-next-step');
                const stickySaveBtn = document.getElementById('order-btn-sticky-save');
                if (prevBtn) prevBtn.classList.toggle('hidden', target === 1);
                if (nextBtn) nextBtn.classList.toggle('hidden', target === 5);
                if (stickySaveBtn) stickySaveBtn.classList.toggle('hidden', target !== 5);

                if (target === 2) {
                    document.getElementById('order-manual-add-box')?.classList.remove('hidden');
                } else if (target === 3) {
                    this.renderAddonSearchResults();
                } else if (target === 4) {
                    this.renderShopSelector();
                } else if (target === 5) {
                    this.renderAll();
                }

                if (doScroll && typeof window !== 'undefined' && window.innerWidth < 1024) {
                    document.getElementById('order-view')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            },

            nextStep() {
                this.goToStep(this.currentStep + 1);
            },

            prevStep() {
                this.goToStep(this.currentStep - 1);
            },

            saveSearchHistory(query) {
                const clean = String(query || '').trim();
                if (clean.length < 2) return;
                this.searchHistory = [clean, ...this.searchHistory.filter((x) => this.stripDiacritics(x) !== this.stripDiacritics(clean))].slice(0, 10);
                try { localStorage.setItem(this.SEARCH_HISTORY_KEY, JSON.stringify(this.searchHistory)); } catch (_) {}
                this.renderSearchHistory();
            },

            applySearchHistory(idx) {
                const q = this.searchHistory[idx];
                if (!q) return;
                const inp = document.getElementById('order-prod-search');
                if (inp) inp.value = q;
                this.onSearchInput(q);
            },

            clearSearchHistory() {
                this.searchHistory = [];
                try { localStorage.removeItem(this.SEARCH_HISTORY_KEY); } catch (_) {}
                this.renderSearchHistory();
            },

            renderSearchHistory() {
                const wrap = document.getElementById('order-search-history-wrap');
                const box = document.getElementById('order-search-history-chips');
                if (!wrap || !box) return;
                if (this.searchHistory.length === 0) {
                    box.innerHTML = `<span class="text-[11px] text-slate-400 italic">Chưa có từ khóa gần đây</span>`;
                    return;
                }
                box.innerHTML = this.searchHistory.map((q, idx) => `
                    <button type="button" onclick="OrderManager.applySearchHistory(${idx})" class="shrink-0 px-3 py-1 rounded-full border border-purple-300 bg-white hover:bg-purple-50 text-[11.5px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap">${Utils.escapeHTML(q)}</button>
                `).join('');
            },

            clearSearchInput() {
                const inp = document.getElementById('order-prod-search');
                if (inp) inp.value = '';
                this.onSearchInput('');
            },

            formatDateTimeNow() {
                const d = new Date();
                const p2 = (n) => String(n).padStart(2, '0');
                return `${p2(d.getHours())}:${p2(d.getMinutes())} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
            },

            generateNewCodes() {
                const cfg = (typeof OrderReceiptDesigner !== 'undefined') ? OrderReceiptDesigner.getConfig() : { orderCodePrefix: '28313SO', voucherCodePrefix: '28415OV' };
                const d = new Date();
                const p2 = (n) => String(n).padStart(2, '0');
                const stamp = `${String(d.getFullYear()).slice(-2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
                const rand = String(Math.floor(100 + Math.random() * 900));
                this.orderCode = `${(cfg.orderCodePrefix || '28313SO').trim()}${stamp.slice(0, 8)}${rand}`;
                this.voucherCode = `${(cfg.voucherCodePrefix || '28415OV').trim()}${stamp.slice(0, 6)}${rand}`;
                this.lookupCode = Math.random().toString(36).substring(2, 12).toUpperCase();
                this.printCount = 1;
            },

            formatNum(num) {
                const n = Math.round(Number(num) || 0);
                return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
            },

            formatCommaNum(num) {
                const n = Math.round(Number(num) || 0);
                return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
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

            maskPhoneNumber(phone, shouldMask) {
                const clean = String(phone || '').trim();
                if (!clean) return '093*****05';
                if (!shouldMask || clean.length < 7) return clean;
                return `${clean.slice(0, 3)}*****${clean.slice(-2)}`;
            },

            getCatalogItems() {
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.getItems === 'function') {
                    const list = window.AvakidsCatalog.getItems();
                    if (Array.isArray(list) && list.length > 0) return list;
                }
                if (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.rows) && AdminDealTracker.rows.length > 0) {
                    return AdminDealTracker.rows.map((r) => ({
                        product_code: r.sku || '',
                        product_name: r.product_name || '',
                        brand: r.brand || '',
                        original_price: r.original_price || 0,
                        sale_price: r.current_price || r.sale_price || 0,
                        promo_text: r.promo_text || '',
                        is_flash_sale: Boolean(r.is_flash_sale),
                        image_url: r.image_url || ''
                    }));
                }
                return [];
            },

            resolveImg(item) {
                if (!item) return '';
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.getImageUrl === 'function') {
                    return window.AvakidsCatalog.getImageUrl(item.product_code, item.product_name, item.image_url);
                }
                return /^https?:\/\//i.test(String(item.image_url || '')) ? String(item.image_url).trim() : '';
            },

            getPromoString(item) {
                if (!item) return '';
                if (typeof window !== 'undefined' && window.AvakidsCatalog && typeof window.AvakidsCatalog.formatPromo === 'function') {
                    const formatted = String(window.AvakidsCatalog.formatPromo(item) || '').trim();
                    // Loại bỏ dòng FLASH SALE lặp lại vì đã có badge riêng
                    return formatted.split('\n').filter((l) => !/^flash\s*sale$/i.test(l.trim())).join(' • ');
                }
                if (typeof AdminDealTracker !== 'undefined' && typeof AdminDealTracker.sanitizeFlashPromoText === 'function') {
                    return AdminDealTracker.sanitizeFlashPromoText(item.promo_text || '', Boolean(item.is_flash_sale));
                }
                const raw = String(item.promo_text || '').trim();
                return /^không có$/i.test(raw) ? '' : raw;
            },

            updateCatalogStatus() {
                const el = document.getElementById('order-catalog-count');
                if (!el) return;
                const list = this.getCatalogItems();
                el.textContent = list.length > 0 ? `${list.length.toLocaleString('vi-VN')} SP sẵn sàng` : 'Đang chờ nạp kho SP...';
            },

            filterCatalogMatches(query, maxItems = 30) {
                const catalog = this.getCatalogItems();
                if (catalog.length === 0) return [];
                const tokens = this.stripDiacritics(query).replace(/['’]/g, '').split(/\s+/).filter(Boolean);
                if (tokens.length === 0) return catalog.slice(0, Math.min(12, maxItems));
                const matches = [];
                for (let i = 0; i < catalog.length && matches.length < maxItems; i++) {
                    const c = catalog[i];
                    const hay = this.stripDiacritics(`${c.product_code || ''} ${c.product_name || ''} ${c.brand || ''}`).replace(/['’]/g, '');
                    if (tokens.every((t) => hay.includes(t))) matches.push(c);
                }
                return matches;
            },

            onSearchInput(val) {
                this.searchQuery = val || '';
                this.renderSearchResults();
            },

            onAddonSearchInput(val) {
                this.addonSearchQuery = val || '';
                this.renderAddonSearchResults();
            },

            renderSearchRowHtml(c, key, isAddonList = false) {
                const img = this.resolveImg(c);
                const sale = Number(c.sale_price) || Number(c.original_price) || 0;
                const orig = Number(c.original_price) || 0;
                const hasOrig = orig > sale && sale > 0;
                const promo = this.getPromoString(c);
                const safeName = Utils.escapeHTML(c.product_name || '');
                const safeCode = Utils.escapeHTML(c.product_code || '');
                const safeImg = Utils.escapeHTML(img);
                return `
                    <div class="flex items-center justify-between gap-2 p-2 rounded-xl border ${isAddonList ? 'border-violet-200 hover:border-violet-400 hover:bg-violet-50/20' : 'border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/20'} bg-white transition">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <div class="w-11 h-11 min-w-[44px] rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden p-0.5 ${img ? 'cursor-zoom-in' : ''}" ${img ? `data-zoom-src="${safeImg}" data-zoom-title="${safeName}" onmouseenter="window.AvakidsImageZoom && window.AvakidsImageZoom.show(this)" onmouseleave="window.AvakidsImageZoom && window.AvakidsImageZoom.hide()"` : ''}>
                                ${img ? `<img src="${safeImg}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" class="w-full h-full object-contain block" onerror="this.outerHTML='IMG';">` : '<span class="text-[9px] font-bold text-slate-400">IMG</span>'}
                            </div>
                            <div class="min-w-0 flex-1">
                                <div class="text-xs font-extrabold text-slate-800 leading-snug">
                                    ${c.is_flash_sale ? '<span class="inline-block bg-rose-600 text-white text-[9.5px] font-black px-1.5 py-0.5 rounded mr-1 uppercase">⚡ FLASH SALE</span>' : ''}
                                    <span>${safeName}</span>
                                </div>
                                <div class="flex flex-wrap items-center gap-2 mt-0.5 text-[11px]">
                                    <span class="font-black ${isAddonList ? 'text-violet-700' : 'text-emerald-700'} tabular-nums">${this.formatNum(sale)} đ</span>
                                    ${hasOrig ? `<span class="text-slate-400 line-through tabular-nums">${this.formatNum(orig)} đ</span>` : ''}
                                    ${safeCode ? `<span class="font-mono text-[10px] text-slate-400">#${safeCode}</span>` : ''}
                                </div>
                                ${promo ? `<div class="text-[10.5px] text-amber-700 mt-0.5 truncate" title="${Utils.escapeHTML(promo)}">🎁 ${Utils.escapeHTML(promo)}</div>` : ''}
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            ${isAddonList ? `
                                <button type="button" onclick="OrderManager.addAddonSearchMatch('${key}')" class="bg-violet-600 hover:bg-violet-700 text-white font-bold px-3 py-1.5 rounded-lg text-[11.5px] transition cursor-pointer whitespace-nowrap">+ Chọn bán kèm</button>
                            ` : `
                                <button type="button" onclick="OrderManager.addSearchMatch('${key}', false)" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1.5 rounded-lg text-[11.5px] transition cursor-pointer whitespace-nowrap">+ Thêm vào đơn</button>
                                <button type="button" onclick="OrderManager.addSearchMatch('${key}', true)" class="bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 font-bold px-2 py-1.5 rounded-lg text-[11px] transition cursor-pointer whitespace-nowrap" title="Thêm làm SP bán kèm ưu đãi (có thể chỉnh giá)">+ Bán kèm</button>
                            `}
                        </div>
                    </div>
                `;
            },

            renderSearchResults() {
                const box = document.getElementById('order-search-results');
                if (!box) return;
                const catalog = this.getCatalogItems();
                if (catalog.length === 0) {
                    box.innerHTML = `<div class="text-xs text-slate-400 text-center py-4">Kho sản phẩm chưa tải xong (hoặc bấm "+ Nhập SP ngoài kho").</div>`;
                    return;
                }
                const matches = this.filterCatalogMatches(this.searchQuery, 30);
                if (matches.length === 0) {
                    box.innerHTML = `<div class="text-xs text-slate-400 text-center py-4">Không tìm thấy sản phẩm nào khớp từ khóa.</div>`;
                    return;
                }
                this._visibleSearchMap = new Map();
                box.innerHTML = matches.map((c, idx) => {
                    const key = `sr_${idx}`;
                    this._visibleSearchMap.set(key, c);
                    return this.renderSearchRowHtml(c, key, false);
                }).join('');
            },

            renderAddonSearchResults() {
                const box = document.getElementById('order-addon-results');
                if (!box) return;
                const catalog = this.getCatalogItems();
                if (catalog.length === 0) {
                    box.innerHTML = `<div class="text-xs text-slate-400 text-center py-3">Kho SP chưa tải xong (có thể bấm "+ Nhập SP bán kèm ngoài").</div>`;
                    return;
                }
                const matches = this.filterCatalogMatches(this.addonSearchQuery, 20);
                if (matches.length === 0) {
                    box.innerHTML = `<div class="text-xs text-slate-400 text-center py-3">Không tìm thấy sản phẩm bán kèm khớp từ khóa.</div>`;
                    return;
                }
                this._visibleAddonSearchMap = new Map();
                box.innerHTML = matches.map((c, idx) => {
                    const key = `asr_${idx}`;
                    this._visibleAddonSearchMap.set(key, c);
                    return this.renderSearchRowHtml(c, key, true);
                }).join('');
            },

            addSearchMatch(key, asAddon = false) {
                const item = this._visibleSearchMap && this._visibleSearchMap.get(key);
                if (!item) return;
                if (this.searchQuery) this.saveSearchHistory(this.searchQuery);
                this.addCatalogProductToOrder(item, asAddon);
            },

            addAddonSearchMatch(key) {
                const item = this._visibleAddonSearchMap && this._visibleAddonSearchMap.get(key);
                if (!item) return;
                this.addCatalogProductToOrder(item, true);
            },

            addCatalogProductToOrder(item, asAddon = false) {
                const code = String(item.product_code || '').trim();
                const name = String(item.product_name || '').trim();
                const imageUrl = this.resolveImg(item);
                const salePrice = Number(item.sale_price) || Number(item.original_price) || 0;
                const origPrice = Number(item.original_price) || salePrice || 0;
                const promoText = this.getPromoString(item);
                const isFlashSale = Boolean(item.is_flash_sale);
                const isAddon = Boolean(asAddon);

                const existing = this.cart.find((c) => Boolean(c.isAddon) === isAddon && !c.isManual && ((code && c.code === code) || (!code && this.stripDiacritics(c.name) === this.stripDiacritics(name))));
                let targetId = '';
                if (existing) {
                    existing.qty += 1;
                    targetId = existing.id;
                } else {
                    targetId = `ord_it_${++this.cartSeq}`;
                    this.cart.push({
                        id: targetId,
                        code,
                        name,
                        imageUrl,
                        salePrice,
                        origPrice: origPrice >= salePrice ? origPrice : 0,
                        promoText,
                        isFlashSale,
                        isAddon,
                        isManual: false,
                        qty: 1
                    });
                }
                this.renderAll();
                if (isAddon && targetId) {
                    if (this.currentStep !== 3) this.goToStep(3);
                    setTimeout(() => {
                        const inp = document.getElementById(`addon-price-input-${targetId}`);
                        if (inp) {
                            inp.focus();
                            inp.select();
                        }
                    }, 40);
                }
                Utils.showToast(isAddon ? `Đã thêm SP bán kèm (hãy chỉnh giá ưu đãi): ${name}` : `Đã thêm vào đơn: ${name}`);
            },

            toggleManualAddBox(forceOpen = null) {
                if (forceOpen === true && this.currentStep !== 2) {
                    this.goToStep(2);
                }
                const box = document.getElementById('order-manual-add-box');
                if (!box) return;
                if (forceOpen === true) box.classList.remove('hidden');
                else if (forceOpen === false) box.classList.add('hidden');
                else box.classList.toggle('hidden');
            },

            openManualAddonBox() {
                this.goToStep(2);
                this.toggleManualAddBox(true);
                const chk = document.getElementById('order-man-addon');
                if (chk) chk.checked = true;
                document.getElementById('order-man-name')?.focus();
            },

            addManualItemToOrder() {
                const name = (document.getElementById('order-man-name')?.value || '').trim();
                const origPrice = Math.max(0, Number(document.getElementById('order-man-orig')?.value) || 0);
                const rawSale = Number(document.getElementById('order-man-price')?.value);
                const salePrice = (!Number.isNaN(rawSale) && document.getElementById('order-man-price')?.value !== '') ? Math.max(0, rawSale) : origPrice;
                const qty = Math.max(1, parseInt(document.getElementById('order-man-qty')?.value, 10) || 1);
                const promoText = (document.getElementById('order-man-promo')?.value || '').trim();
                const isFlashSale = Boolean(document.getElementById('order-man-flash')?.checked);
                const isAddon = Boolean(document.getElementById('order-man-addon')?.checked);

                if (!name || (salePrice <= 0 && !isAddon && origPrice <= 0)) {
                    alert('Vui lòng nhập Tên sản phẩm và Giá giảm (hoặc Giá gốc) hợp lệ!');
                    return;
                }
                const targetId = `ord_it_${++this.cartSeq}`;
                this.cart.push({
                    id: targetId,
                    code: '',
                    name,
                    imageUrl: '',
                    salePrice,
                    origPrice: origPrice > salePrice ? origPrice : 0,
                    promoText,
                    isFlashSale,
                    isAddon,
                    isManual: !isAddon,
                    qty
                });
                ['order-man-name', 'order-man-price', 'order-man-orig', 'order-man-promo'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });
                const qtyEl = document.getElementById('order-man-qty');
                if (qtyEl) qtyEl.value = '1';
                const flEl = document.getElementById('order-man-flash');
                if (flEl) flEl.checked = false;
                const adEl = document.getElementById('order-man-addon');
                if (adEl) adEl.checked = false;
                this.renderAll();
                if (isAddon) this.goToStep(3);
                Utils.showToast(`Đã thêm ${isAddon ? 'SP bán kèm' : 'SP ngoài kho'}: ${name}`);
            },

            changeItemQty(id, delta) {
                const it = this.cart.find((c) => c.id === id);
                if (!it) return;
                it.qty = Math.max(1, (it.qty || 1) + delta);
                this.renderAll();
            },

            setItemQty(id, val) {
                const it = this.cart.find((c) => c.id === id);
                if (!it) return;
                it.qty = Math.max(1, parseInt(val, 10) || 1);
                this.renderAll();
            },

            onItemPriceInput(id, val, source = 'cart') {
                const it = this.cart.find((c) => c.id === id);
                if (!it) return;
                it.salePrice = Math.max(0, Number(val) || 0);
                ['cart-price-input-', 'addon-price-input-', 'main-price-input-', 'man-price-input-'].forEach((prefix) => {
                    const srcPrefix = source === 'addon' ? 'addon-price-input-' : (source === 'main' ? 'main-price-input-' : (source === 'manual' ? 'man-price-input-' : 'cart-price-input-'));
                    if (prefix === srcPrefix) return;
                    const inp = document.getElementById(`${prefix}${id}`);
                    if (inp) inp.value = String(it.salePrice);
                });

                const lineTotal = Math.round(it.salePrice * (Number(it.qty) || 1));
                ['cart-line-total-', 'addon-line-total-', 'main-line-total-', 'man-line-total-'].forEach((prefix) => {
                    const el = document.getElementById(`${prefix}${id}`);
                    if (el) el.textContent = `${this.formatNum(lineTotal)} đ`;
                });

                this.renderPaymentTotals();
                this.renderReceiptPreview();
            },

            setItemPrice(id, val) {
                const it = this.cart.find((c) => c.id === id);
                if (!it) return;
                it.salePrice = Math.max(0, Number(val) || 0);
                this.renderAll();
            },

            toggleItemAddon(id, isAddon) {
                const it = this.cart.find((c) => c.id === id);
                if (!it) return;
                it.isAddon = Boolean(isAddon);
                if (it.isAddon) it.isManual = false;
                this.renderAll();
            },

            removeCartItem(id) {
                this.cart = this.cart.filter((c) => c.id !== id);
                this.renderAll();
            },

            clearCart() {
                if (this.cart.length === 0) return;
                this.cart = [];
                this.renderAll();
            },

            getTotalAmount() {
                return this.cart.reduce((sum, it) => sum + Math.round((Number(it.salePrice) || 0) * (Number(it.qty) || 1)), 0);
            },

            setPaidPreset(mode) {
                const total = this.getTotalAmount();
                const paidEl = document.getElementById('order-paid-amount');
                if (mode === 'full') {
                    const v = Number(document.getElementById('order-voucher-amount')?.value) || 0;
                    const amt = Math.max(0, total - v);
                    if (paidEl) paidEl.value = String(amt);
                } else {
                    if (paidEl) paidEl.value = '0';
                }
                this.onPaymentFieldChange();
            },

            onCustomerFieldChange() {
                this.renderReceiptPreview();
            },

            onPaymentFieldChange() {
                this.paidAmount = Math.max(0, Number(document.getElementById('order-paid-amount')?.value) || 0);
                this.voucherAmount = Math.max(0, Number(document.getElementById('order-voucher-amount')?.value) || 0);
                this.renderPaymentTotals();
                this.renderReceiptPreview();
            },

            renderPaymentTotals() {
                const total = this.getTotalAmount();
                const paid = Math.max(0, Number(document.getElementById('order-paid-amount')?.value) || 0);
                const voucher = Math.max(0, Number(document.getElementById('order-voucher-amount')?.value) || 0);
                const remaining = Math.max(0, total - paid - voucher);

                const subEl = document.getElementById('order-subtotal-display');
                const remEl = document.getElementById('order-remaining-display');
                if (subEl) subEl.textContent = `${this.formatNum(total)} đ`;
                if (remEl) remEl.textContent = `${this.formatNum(remaining)} đ`;

                const stickyTotalEl = document.getElementById('order-sticky-total');
                if (stickyTotalEl) stickyTotalEl.textContent = `${this.formatCommaNum(total)}đ`;

                const totalQty = this.cart.reduce((s, it) => s + (Number(it.qty) || 1), 0);
                const qtyEl = document.getElementById('order-bar-total-qty');
                if (qtyEl) qtyEl.textContent = String(totalQty);
            },

            renderMainCart() {
                const listEl = document.getElementById('order-main-cart-list');
                const mainItems = this.cart.filter((it) => !it.isAddon && !it.isManual);
                const cnt1 = document.getElementById('order-main-cart-count');
                const tabCnt1 = document.getElementById('order-step-cnt-1');
                if (cnt1) cnt1.textContent = String(mainItems.length);
                if (tabCnt1) tabCnt1.textContent = String(mainItems.length);
                if (!listEl) return;

                if (mainItems.length === 0) {
                    listEl.innerHTML = `<div class="text-xs text-slate-400 text-center py-5">Chưa có sản phẩm chính nào. Tìm và chọn sản phẩm ở trên.</div>`;
                    return;
                }

                listEl.innerHTML = mainItems.map((it) => {
                    const lineTotal = Math.round((Number(it.salePrice) || 0) * (Number(it.qty) || 1));
                    const safeName = Utils.escapeHTML(it.name);
                    const safeImg = Utils.escapeHTML(it.imageUrl || '');
                    return `
                        <div class="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2 shadow-xs">
                            <div class="flex items-start gap-2.5">
                                <div class="w-14 h-14 min-w-[56px] rounded-lg border border-slate-200 bg-white relative overflow-hidden flex items-center justify-center p-0.5">
                                    ${safeImg ? `<img src="${safeImg}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" class="w-full h-full object-contain block" onerror="this.outerHTML='IMG';">` : '<span class="text-[9px] font-bold text-slate-400">SP</span>'}
                                    <span class="absolute bottom-0 left-0 right-0 text-center text-[8.5px] font-black text-white ${it.isFlashSale ? 'bg-rose-600' : 'bg-[#ec008c]'} leading-tight py-0.5">${it.isFlashSale ? 'FLASH' : 'Mới'}</span>
                                </div>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-start justify-between gap-1.5">
                                        <div class="text-xs font-extrabold text-slate-900 uppercase leading-snug line-clamp-2">${safeName}</div>
                                        <button type="button" onclick="OrderManager.removeCartItem('${it.id}')" class="text-slate-400 hover:text-rose-500 px-1 font-bold cursor-pointer">✕</button>
                                    </div>
                                    <div class="flex flex-wrap items-center gap-2 mt-1">
                                        <span class="text-xs font-black text-slate-900 tabular-nums">${this.formatCommaNum(it.salePrice)}đ</span>
                                        ${it.origPrice > it.salePrice ? `<span class="text-[11px] text-slate-400 line-through tabular-nums">${this.formatCommaNum(it.origPrice)}đ</span>` : ''}
                                        <span id="main-line-total-${it.id}" class="ml-auto text-xs font-black text-[#ec008c] tabular-nums">${this.formatNum(lineTotal)} đ</span>
                                    </div>
                                    ${it.promoText ? `<div class="text-[10.5px] text-amber-700 mt-0.5 truncate">🎁 ${Utils.escapeHTML(it.promoText)}</div>` : ''}
                                </div>
                            </div>
                            <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                                <div class="flex items-center gap-1.5">
                                    <span class="text-[10px] font-semibold text-slate-400">Giá:</span>
                                    <input type="number" id="main-price-input-${it.id}" min="0" value="${it.salePrice}" oninput="OrderManager.onItemPriceInput('${it.id}', this.value, 'main')" onchange="OrderManager.setItemPrice('${it.id}', this.value)" class="w-24 ava-input !py-1 !px-2 text-xs font-bold text-slate-800 tabular-nums bg-slate-50">
                                </div>
                                <div class="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                                    <button type="button" onclick="OrderManager.changeItemQty('${it.id}', -1)" class="w-8 h-7 font-black text-slate-700 hover:bg-slate-200 cursor-pointer">-</button>
                                    <input type="number" min="1" value="${it.qty}" onchange="OrderManager.setItemQty('${it.id}', this.value)" class="w-9 text-center bg-white font-black text-xs outline-none tabular-nums h-7">
                                    <button type="button" onclick="OrderManager.changeItemQty('${it.id}', 1)" class="w-8 h-7 font-black text-slate-700 hover:bg-slate-200 cursor-pointer">+</button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            },

            renderManualCart() {
                const listEl = document.getElementById('order-manual-cart-list');
                const manualItems = this.cart.filter((it) => it.isManual && !it.isAddon);
                const cntEl = document.getElementById('order-manual-cart-count');
                const tabCnt = document.getElementById('order-step-cnt-2');
                const barCnt = document.getElementById('order-bar-cnt-2');
                if (cntEl) cntEl.textContent = String(manualItems.length);
                if (tabCnt) tabCnt.textContent = String(manualItems.length);
                if (barCnt) barCnt.textContent = String(manualItems.length);
                if (!listEl) return;

                if (manualItems.length === 0) {
                    listEl.innerHTML = `<div class="text-xs text-slate-400 text-center py-4">Chưa có sản phẩm nhập ngoài nào. Bấm Tiếp tục nếu không cần thêm.</div>`;
                    return;
                }

                listEl.innerHTML = manualItems.map((it) => {
                    const lineTotal = Math.round((Number(it.salePrice) || 0) * (Number(it.qty) || 1));
                    return `
                        <div class="rounded-xl border border-amber-200 bg-amber-50/20 p-2.5 space-y-2">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0 flex-1">
                                    <div class="text-xs font-extrabold text-slate-800">
                                        ${it.isFlashSale ? '<span class="inline-block bg-rose-600 text-white text-[9.5px] font-black px-1.5 py-0.5 rounded mr-1 uppercase">⚡ FLASH SALE</span>' : ''}
                                        <span>${Utils.escapeHTML(it.name)}</span>
                                    </div>
                                    ${it.origPrice > it.salePrice ? `<div class="text-[11px] text-slate-400 line-through tabular-nums">Giá gốc: ${this.formatNum(it.origPrice)} đ</div>` : ''}
                                    ${it.promoText ? `<div class="text-[11px] text-amber-700">🎁 ${Utils.escapeHTML(it.promoText)}</div>` : ''}
                                </div>
                                <button type="button" onclick="OrderManager.removeCartItem('${it.id}')" class="text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer font-bold">✕</button>
                            </div>
                            <div class="grid grid-cols-12 gap-2 items-center pt-1 border-t border-amber-100">
                                <div class="col-span-5">
                                    <label class="text-[10px] font-semibold text-slate-500 block">Giá giảm (đ)</label>
                                    <input type="number" id="man-price-input-${it.id}" min="0" value="${it.salePrice}" oninput="OrderManager.onItemPriceInput('${it.id}', this.value, 'manual')" onchange="OrderManager.setItemPrice('${it.id}', this.value)" class="ava-input !py-1 !px-2 text-xs font-bold bg-white tabular-nums">
                                </div>
                                <div class="col-span-4 flex flex-col items-center">
                                    <label class="text-[10px] font-semibold text-slate-400 block">SL</label>
                                    <div class="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                                        <button type="button" onclick="OrderManager.changeItemQty('${it.id}', -1)" class="w-6 h-7 font-black text-slate-700 hover:bg-slate-100 cursor-pointer">-</button>
                                        <input type="number" min="1" value="${it.qty}" onchange="OrderManager.setItemQty('${it.id}', this.value)" class="w-8 text-center font-black text-xs outline-none tabular-nums">
                                        <button type="button" onclick="OrderManager.changeItemQty('${it.id}', 1)" class="w-6 h-7 font-black text-slate-700 hover:bg-slate-100 cursor-pointer">+</button>
                                    </div>
                                </div>
                                <div class="col-span-3 text-right">
                                    <span class="text-[10px] font-semibold text-slate-400 block">Thành tiền</span>
                                    <span id="man-line-total-${it.id}" class="text-xs font-black text-emerald-700 tabular-nums">${this.formatNum(lineTotal)} đ</span>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            },

            renderAddonSelectedList() {
                const wrap = document.getElementById('order-addon-selected-wrap');
                const listEl = document.getElementById('order-addon-selected-list');
                const countEl = document.getElementById('order-addon-count');
                const tabCnt3 = document.getElementById('order-step-cnt-3');
                const barCnt3 = document.getElementById('order-bar-cnt-3');
                const addons = this.cart.filter((it) => it.isAddon);
                if (countEl) countEl.textContent = String(addons.length);
                if (tabCnt3) tabCnt3.textContent = String(addons.length);
                if (barCnt3) barCnt3.textContent = String(addons.length);
                if (!wrap || !listEl) return;

                if (addons.length === 0) {
                    wrap.classList.add('hidden');
                    listEl.innerHTML = '';
                    return;
                }

                wrap.classList.remove('hidden');
                listEl.innerHTML = addons.map((it) => {
                    const lineTotal = Math.round((Number(it.salePrice) || 0) * (Number(it.qty) || 1));
                    const safeName = Utils.escapeHTML(it.name);
                    return `
                        <div class="rounded-xl border border-violet-200 bg-white p-2.5 space-y-2">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0 flex-1">
                                    <div class="text-xs font-extrabold text-slate-800">
                                        <span class="inline-block bg-violet-600 text-white text-[9.5px] font-black px-1.5 py-0.5 rounded mr-1 uppercase">🎁 BÁN KÈM</span>
                                        <span>${safeName}</span>
                                    </div>
                                    ${it.origPrice > it.salePrice ? `<div class="text-[11px] text-slate-400 line-through mt-0.5 tabular-nums">Giá niêm yết: ${this.formatNum(it.origPrice)} đ</div>` : ''}
                                </div>
                                <button type="button" onclick="OrderManager.removeCartItem('${it.id}')" class="text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer font-bold">✕</button>
                            </div>
                            <div class="grid grid-cols-12 gap-2 items-center">
                                <div class="col-span-6 sm:col-span-5">
                                    <label class="text-[10px] font-bold text-violet-700 block">Giá bán kèm ưu đãi (đ)</label>
                                    <input type="number" id="addon-price-input-${it.id}" min="0" value="${it.salePrice}" oninput="OrderManager.onItemPriceInput('${it.id}', this.value, 'addon')" onchange="OrderManager.setItemPrice('${it.id}', this.value)" class="ava-input !py-1 !px-2 text-xs font-black text-violet-800 tabular-nums bg-violet-50/70 border-violet-300">
                                </div>
                                <div class="col-span-3 sm:col-span-4 flex flex-col items-center">
                                    <label class="text-[10px] font-semibold text-slate-400 block">SL</label>
                                    <div class="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                                        <button type="button" onclick="OrderManager.changeItemQty('${it.id}', -1)" class="w-6 h-7 font-black text-slate-700 hover:bg-slate-100 cursor-pointer">-</button>
                                        <input type="number" min="1" value="${it.qty}" onchange="OrderManager.setItemQty('${it.id}', this.value)" class="w-8 text-center font-black text-xs outline-none tabular-nums">
                                        <button type="button" onclick="OrderManager.changeItemQty('${it.id}', 1)" class="w-6 h-7 font-black text-slate-700 hover:bg-slate-100 cursor-pointer">+</button>
                                    </div>
                                </div>
                                <div class="col-span-3 text-right">
                                    <span class="text-[10px] font-semibold text-slate-400 block">Thành tiền</span>
                                    <span id="addon-line-total-${it.id}" class="text-xs font-black text-violet-700 tabular-nums">${this.formatNum(lineTotal)} đ</span>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            },

            renderCart() {
                const listEl = document.getElementById('order-cart-list');
                const countEl = document.getElementById('order-cart-count');
                if (countEl) countEl.textContent = String(this.cart.length);
                if (!listEl) return;

                if (this.cart.length === 0) {
                    listEl.innerHTML = `<div class="text-xs text-slate-400 text-center py-4">Chưa có sản phẩm nào trong đơn. Quay lại Bước 1–3 để thêm SP.</div>`;
                    return;
                }

                listEl.innerHTML = this.cart.map((it) => {
                    const lineTotal = Math.round((Number(it.salePrice) || 0) * (Number(it.qty) || 1));
                    const safeName = Utils.escapeHTML(it.name);
                    return `
                        <div class="rounded-xl border ${it.isAddon ? 'border-violet-200 bg-violet-50/20' : 'border-slate-200 bg-white'} p-3 space-y-2">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0 flex-1">
                                    <div class="text-xs font-extrabold text-slate-800">
                                        ${it.isFlashSale ? '<span class="inline-block bg-rose-600 text-white text-[9.5px] font-black px-1.5 py-0.5 rounded mr-1 uppercase">⚡ FLASH SALE</span>' : ''}
                                        ${it.isAddon ? '<span class="inline-block bg-violet-600 text-white text-[9.5px] font-black px-1.5 py-0.5 rounded mr-1 uppercase">🎁 BÁN KÈM</span>' : ''}
                                        <span>${safeName}</span>
                                    </div>
                                    ${it.origPrice > it.salePrice ? `<div class="text-[11px] text-slate-400 line-through mt-0.5 tabular-nums">Giá gốc: ${this.formatNum(it.origPrice)} đ</div>` : ''}
                                    ${it.promoText ? `<div class="text-[11px] text-amber-700 mt-0.5">🎁 ${Utils.escapeHTML(it.promoText)}</div>` : ''}
                                </div>
                                <div class="flex items-center gap-1.5 shrink-0">
                                    <label class="text-[10px] font-bold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded cursor-pointer flex items-center gap-1" title="Đánh dấu sản phẩm bán kèm ưu đãi">
                                        <input type="checkbox" ${it.isAddon ? 'checked' : ''} onchange="OrderManager.toggleItemAddon('${it.id}', this.checked)" class="accent-violet-600"> Bán kèm
                                    </label>
                                    <button type="button" onclick="OrderManager.removeCartItem('${it.id}')" class="text-slate-400 hover:text-rose-500 p-1 cursor-pointer font-bold">✕</button>
                                </div>
                            </div>
                            <div class="grid grid-cols-12 gap-2 items-center pt-1 border-t border-slate-100">
                                <div class="col-span-5 sm:col-span-4">
                                    <label class="text-[10px] font-semibold ${it.isAddon ? 'text-violet-700' : 'text-slate-400'} block">${it.isAddon ? 'Giá bán kèm (đ)' : 'Đơn giá (đ)'}</label>
                                    <input type="number" id="cart-price-input-${it.id}" min="0" value="${it.salePrice}" oninput="OrderManager.onItemPriceInput('${it.id}', this.value, 'cart')" onchange="OrderManager.setItemPrice('${it.id}', this.value)" class="ava-input !py-1 !px-2 text-xs font-bold text-slate-800 tabular-nums bg-slate-50">
                                </div>
                                <div class="col-span-4 sm:col-span-4 flex flex-col items-center">
                                    <label class="text-[10px] font-semibold text-slate-400 block">Số lượng</label>
                                    <div class="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                                        <button type="button" onclick="OrderManager.changeItemQty('${it.id}', -1)" class="w-7 h-7 font-black text-slate-700 hover:bg-slate-100 cursor-pointer">-</button>
                                        <input type="number" min="1" value="${it.qty}" onchange="OrderManager.setItemQty('${it.id}', this.value)" class="w-9 text-center font-black text-xs outline-none tabular-nums">
                                        <button type="button" onclick="OrderManager.changeItemQty('${it.id}', 1)" class="w-7 h-7 font-black text-slate-700 hover:bg-slate-100 cursor-pointer">+</button>
                                    </div>
                                </div>
                                <div class="col-span-3 sm:col-span-4 text-right">
                                    <span class="text-[10px] font-semibold text-slate-400 block">Thành tiền</span>
                                    <span id="cart-line-total-${it.id}" class="text-xs sm:text-sm font-black text-emerald-700 tabular-nums">${this.formatNum(lineTotal)} đ</span>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            },

            getSampleOrderData() {
                const cfg = (typeof OrderReceiptDesigner !== 'undefined') ? OrderReceiptDesigner.getConfig() : {};
                const sampleOrderCode = `${(cfg.orderCodePrefix || '28313SO').trim()}26121307309`;
                const sampleVoucherCode = (cfg.voucherCodeCustom || '').trim() || `${(cfg.voucherCodePrefix || '28415OV').trim()}26120035589`;
                const sampleLookupCode = (cfg.lookupCodeCustom || '').trim() || '34D0C0DBAE';
                return {
                    custName: 'Chị Hương',
                    custPhone: '0931234505',
                    address: '',
                    deliveryTime: this.formatDateTimeNow(),
                    staffName: (cfg.defaultStaffName || '').trim() || 'Nguyễn Văn A',
                    staffPhone: (cfg.defaultStaffPhone || '').trim() || '0901234567',
                    orderCode: sampleOrderCode,
                    voucherCode: sampleVoucherCode,
                    lookupCode: sampleLookupCode,
                    printCount: 1,
                    printedAt: this.formatDateTimeNow(),
                    items: [
                        {
                            name: 'STT TH MILK IĐ BỊCH 220ML TH48 - Mới',
                            origPrice: 460000,
                            salePrice: 435000,
                            qty: 1,
                            isFlashSale: true,
                            isAddon: false,
                            promoText: 'Mua 1 thùng tặng 1 lốc'
                        },
                        {
                            name: 'Khăn ướt Bobby 100 miếng (Mua kèm ưu đãi)',
                            origPrice: 42000,
                            salePrice: 19000,
                            qty: 1,
                            isFlashSale: false,
                            isAddon: true,
                            promoText: ''
                        }
                    ],
                    total: 454000,
                    paid: 454000,
                    voucher: 0,
                    remaining: 0
                };
            },

            getCurrentOrderData() {
                const cfg = (typeof OrderReceiptDesigner !== 'undefined') ? OrderReceiptDesigner.getConfig() : {};
                const custPhone = (document.getElementById('order-cust-phone')?.value || '').trim();
                const custName = (document.getElementById('order-cust-name')?.value || '').trim();
                const address = (document.getElementById('order-cust-address')?.value || '').trim();
                const deliveryTime = (document.getElementById('order-delivery-time')?.value || '').trim() || this.formatDateTimeNow();
                const staffName = (document.getElementById('order-staff-name')?.value || '').trim() || (cfg.defaultStaffName || '').trim();
                const staffPhone = (document.getElementById('order-staff-phone')?.value || '').trim() || (cfg.defaultStaffPhone || '').trim();
                const total = this.getTotalAmount();
                const paid = Math.max(0, Number(document.getElementById('order-paid-amount')?.value) || 0);
                const voucher = Math.max(0, Number(document.getElementById('order-voucher-amount')?.value) || 0);
                const remaining = Math.max(0, total - paid - voucher);

                return {
                    custName: custName || 'Khách lẻ',
                    custPhone: custPhone || 'Chưa nhập SĐT',
                    rawPhone: custPhone,
                    address,
                    deliveryTime,
                    staffName,
                    staffPhone,
                    orderCode: this.orderCode,
                    voucherCode: (cfg.voucherCodeCustom || '').trim() || this.voucherCode,
                    lookupCode: (cfg.lookupCodeCustom || '').trim() || this.lookupCode,
                    printCount: this.printCount,
                    printedAt: this.formatDateTimeNow(),
                    items: this.cart.slice(),
                    total,
                    paid,
                    voucher,
                    remaining
                };
            },

            createQrSvg(text, px = 68) {
                if (typeof window !== 'undefined' && typeof window.qrcode === 'function') {
                    try {
                        const qr = window.qrcode(0, 'M');
                        qr.addData(String(text || 'https://hddt.avakids.com'));
                        qr.make();
                        const cnt = qr.getModuleCount();
                        const cell = Math.max(1, Math.floor(px / (cnt + 2)));
                        const realSize = cell * cnt;
                        let rects = '';
                        for (let r = 0; r < cnt; r++) {
                            for (let c = 0; c < cnt; c++) {
                                if (qr.isDark(r, c)) {
                                    rects += `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="#000"/>`;
                                }
                            }
                        }
                        return `<svg width="${realSize}" height="${realSize}" viewBox="0 0 ${realSize} ${realSize}" style="display:block;background:#fff;">${rects}</svg>`;
                    } catch (_) {}
                }
                return `<div style="width:${px}px;height:${px}px;border:1.5px solid #000;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;">QR</div>`;
            },

            buildReceiptHtml(order, cfg) {
                const phoneDisplay = order.rawPhone === '' && !order.custPhone.startsWith('0')
                    ? order.custPhone
                    : this.maskPhoneNumber(order.custPhone, cfg.maskPhone);
                const items = Array.isArray(order.items) ? order.items : [];
                const fs = Number(cfg.baseFontSize) || 11.5;
                const smFs = Math.max(8.5, fs - 1.5);
                const titleFs = Math.round(fs * 1.38);
                const lhScale = Number(cfg.lineHeightScale) || 1.35;
                const padXmm = (cfg.paddingXmm === 0 || cfg.paddingXmm) ? Number(cfg.paddingXmm) : 1;
                const padYmm = (cfg.paddingYmm === 0 || cfg.paddingYmm) ? Number(cfg.paddingYmm) : 2;
                const logoPx = Math.max(12, Math.min(60, parseInt(cfg.logoSizePx, 10) || 24));
                const qrPx = Math.max(32, Math.min(140, parseInt(cfg.qrSizePx, 10) || 62));

                const flashBadgeText = (cfg.flashSaleLabel || 'FLASH SALE').trim();
                const addonBadgeText = (cfg.addonLabel || 'BÁN KÈM ƯU ĐÃI').trim();
                const promoPrefixText = (cfg.promoPrefix !== undefined ? String(cfg.promoPrefix) : 'KM:').trim();

                const itemsHtml = items.length > 0
                    ? items.map((it) => {
                        const unit = Math.round(Number(it.salePrice) || 0);
                        const orig = Math.round(Number(it.origPrice) || 0);
                        const qty = Math.max(1, Number(it.qty) || 1);
                        const lineTotal = unit * qty;
                        return `
                            <div style="margin-top:4px;page-break-inside:avoid;">
                                <div style="font-weight:600;line-height:1.25;">
                                    ${cfg.showFlashSaleBadge && it.isFlashSale && flashBadgeText ? `<span class="receipt-flash-tag">${Utils.escapeHTML(flashBadgeText)}</span>` : ''}
                                    ${cfg.showAddonBadge && it.isAddon && addonBadgeText ? `<span class="receipt-flash-tag">${Utils.escapeHTML(addonBadgeText)}</span>` : ''}
                                    <span>${Utils.escapeHTML(it.name)}</span>
                                </div>
                                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;align-items:baseline;margin-top:2px;">
                                    <div style="text-align:center;">
                                        ${cfg.showOriginalPrice && orig > unit ? `<span style="text-decoration:line-through;font-size:${smFs}px;opacity:0.75;margin-right:3px;">${this.formatCommaNum(orig)}</span>` : ''}
                                        <span style="font-weight:700;">${this.formatCommaNum(unit)}</span>
                                    </div>
                                    <div style="text-align:center;">${qty}</div>
                                    <div style="text-align:right;font-weight:700;">${this.formatCommaNum(lineTotal)}</div>
                                </div>
                                ${cfg.showPromoText && it.promoText ? `<div style="font-size:${smFs}px;font-style:italic;margin-top:1px;">${promoPrefixText ? `${Utils.escapeHTML(promoPrefixText)} ` : ''}${Utils.escapeHTML(it.promoText)}</div>` : ''}
                            </div>
                        `;
                    }).join('')
                    : `<div style="text-align:center;padding:8px 0;font-style:italic;font-size:${smFs}px;">(Chưa có sản phẩm trong đơn)</div>`;

                const qrTarget = `${cfg.qrBaseUrl || 'https://hddt.avakids.com'}?code=${encodeURIComponent(order.lookupCode || order.orderCode)}`;
                const footerResolved = String(cfg.footerNote || '').replace(/\{PHONE\}/g, phoneDisplay);
                const showInvoiceBlock = (cfg.showInvoiceSection !== false) && (cfg.showInvoiceIds !== false || cfg.showQrCode);

                return `
                    <div style="width:${cfg.printableWidthMm || 72}mm;margin:0 auto;padding:${padYmm}mm ${padXmm}mm;font-family:${cfg.fontFamily};font-size:${fs}px;line-height:${lhScale};color:#000;">
                        ${cfg.showLogo ? `
                            <div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:4px;">
                                <img src="LOGO.jpg" alt="AVAKids" style="width:${logoPx}px;height:${logoPx}px;border-radius:50%;object-fit:cover;filter:grayscale(100%) contrast(1.4);" onerror="this.style.display='none';">
                                <span style="font-size:${Math.round(fs * 1.75)}px;font-weight:900;letter-spacing:0.3px;">${Utils.escapeHTML(cfg.brandTitle || 'AVAKids')}</span>
                            </div>
                        ` : ''}

                        ${cfg.receiptTitle ? `
                            <div style="text-align:center;font-weight:900;font-size:${titleFs}px;line-height:1.2;text-transform:uppercase;margin-bottom:6px;">
                                ${Utils.escapeHTML(cfg.receiptTitle)}
                            </div>
                        ` : ''}

                        <div style="line-height:${lhScale};">
                            ${cfg.showWarehouseLine !== false && cfg.warehouseLine ? `<div>${Utils.escapeHTML(cfg.warehouseLine)}</div>` : ''}
                            ${cfg.showCustomerLine !== false ? `<div>${Utils.escapeHTML(cfg.customerLabel || 'Khách hàng:')} <strong>${Utils.escapeHTML(order.custName)} - ${Utils.escapeHTML(phoneDisplay)}</strong></div>` : ''}
                            ${cfg.showDeliveryContact ? `<div><strong>${Utils.escapeHTML(cfg.deliveryContactLabel || 'Liên hệ giao hàng:')}</strong> ${Utils.escapeHTML(order.custName)} - ${Utils.escapeHTML(phoneDisplay)}</div>` : ''}
                            ${cfg.showAddress ? `<div>${Utils.escapeHTML(cfg.addressLabel || 'Địa chỉ giao:')} ${Utils.escapeHTML(order.address || '.')}</div>` : ''}
                        </div>

                        ${cfg.showDeliveryTimeBox ? `
                            <div class="receipt-box-border" style="margin:5px 0 6px 0;font-weight:800;">
                                ${Utils.escapeHTML(cfg.deliveryTimeLabel || 'Giờ giao:')} ${Utils.escapeHTML(order.deliveryTime)}
                            </div>
                        ` : ''}

                        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;font-weight:700;border-bottom:1px dashed #000;padding-bottom:2px;margin-top:4px;">
                            <div style="text-align:center;">${Utils.escapeHTML(cfg.colHeaderPrice || 'Đơn giá')}</div>
                            <div style="text-align:center;">${Utils.escapeHTML(cfg.colHeaderQty || 'Số lượng')}</div>
                            <div style="text-align:right;">${Utils.escapeHTML(cfg.colHeaderTotal || 'Thành tiền')}</div>
                        </div>

                        ${itemsHtml}

                        <div style="border-top:1px dashed #000;margin-top:6px;padding-top:4px;padding-left:20%;">
                            ${cfg.showTotalRow !== false ? `
                                <div style="display:flex;justify-content:space-between;">
                                    <span>${Utils.escapeHTML(cfg.totalLabel || 'Tổng tiền:')}</span>
                                    <strong>${this.formatCommaNum(order.total)}</strong>
                                </div>
                            ` : ''}
                            ${cfg.showPaidRow ? `
                                <div style="display:flex;justify-content:space-between;">
                                    <span>${Utils.escapeHTML(cfg.paidLabel || 'Đã thanh toán:')}</span>
                                    <span>${this.formatCommaNum(order.paid)}</span>
                                </div>
                            ` : ''}
                            ${cfg.showVoucherRow ? `
                                <div style="display:flex;justify-content:space-between;font-style:italic;">
                                    <span>${Utils.escapeHTML(cfg.voucherLabel || 'Tiền PMH:')}</span>
                                    <span>${this.formatCommaNum(order.voucher)}</span>
                                </div>
                            ` : ''}
                            ${cfg.showRemainingBox ? `
                                <div class="receipt-box-border" style="display:flex;justify-content:space-between;font-weight:900;margin-top:3px;">
                                    <span>${Utils.escapeHTML(cfg.remainingLabel || 'Còn lại phải thu:')}</span>
                                    <span>${this.formatCommaNum(order.remaining)}</span>
                                </div>
                            ` : ''}
                        </div>

                        ${cfg.showMonthlyPromo && cfg.monthlyPromoBody ? `
                            <div style="margin-top:7px;line-height:1.3;font-weight:700;">
                                ${Utils.escapeHTML(cfg.monthlyPromoBody)}
                            </div>
                        ` : ''}

                        ${cfg.showVatNote && cfg.vatNoteText ? `
                            <div style="margin-top:6px;font-style:italic;font-size:${smFs}px;line-height:1.3;">
                                ${Utils.escapeHTML(cfg.vatNoteText)}
                            </div>
                        ` : ''}

                        ${showInvoiceBlock ? `
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:7px;">
                                <div style="min-width:0;flex:1;line-height:1.35;">
                                    ${cfg.invoiceSectionTitle ? `<div style="font-weight:800;margin-bottom:2px;">${Utils.escapeHTML(cfg.invoiceSectionTitle)}</div>` : ''}
                                    ${cfg.showInvoiceIds !== false ? `
                                        <div style="font-size:${smFs}px;">${Utils.escapeHTML(cfg.voucherCodeLabel || 'Mã phiếu xuất:')} ${Utils.escapeHTML(order.voucherCode)}</div>
                                        <div style="font-size:${smFs}px;">${Utils.escapeHTML(cfg.lookupCodeLabel || 'Mã tra cứu hóa đơn:')} ${Utils.escapeHTML(order.lookupCode)}</div>
                                    ` : ''}
                                </div>
                                ${cfg.showQrCode ? `<div style="flex-shrink:0;">${this.createQrSvg(qrTarget, qrPx)}</div>` : ''}
                            </div>
                        ` : ''}

                        ${cfg.showPolicyNote !== false && cfg.policyUrl ? `
                            <div style="margin-top:7px;font-style:italic;font-size:${smFs}px;line-height:1.3;">
                                ${Utils.escapeHTML(cfg.policyIntroText || 'Cảm ơn Quý Khách hàng đã đồng ý với chính sách xử lý dữ liệu cá nhân của Chúng tôi tại:')} <span style="text-decoration:underline;">${Utils.escapeHTML(cfg.policyUrl)}</span>
                            </div>
                        ` : ''}

                        ${cfg.showHotlines !== false && (cfg.hotlineGopY || cfg.hotlineBanHang) ? `
                            <div style="text-align:center;font-weight:900;margin-top:6px;line-height:1.35;">
                                ${cfg.hotlineGopY ? `<div>${Utils.escapeHTML(cfg.hotlineGopYLabel || 'Tổng đài góp ý/khiếu nại:')} ${Utils.escapeHTML(cfg.hotlineGopY)}</div>` : ''}
                                ${cfg.hotlineBanHang ? `<div>${Utils.escapeHTML(cfg.hotlineBanHangLabel || 'Tổng đài bán hàng:')} ${Utils.escapeHTML(cfg.hotlineBanHang)}</div>` : ''}
                            </div>
                        ` : ''}

                        ${cfg.showReturnNote !== false && cfg.returnNote ? `
                            <div style="margin-top:6px;font-style:italic;font-size:${smFs}px;line-height:1.3;">
                                ${Utils.escapeHTML(cfg.returnNote)}
                            </div>
                        ` : ''}

                        ${cfg.showOrderMeta !== false ? `
                            <div style="margin-top:6px;font-size:${smFs}px;line-height:1.35;">
                                <div>${Utils.escapeHTML(cfg.staffNameLabel || 'Nhân viên bán hàng:')} ${Utils.escapeHTML(order.staffName || '')}</div>
                                <div>${Utils.escapeHTML(cfg.staffPhoneLabel || 'SĐT NV:')} ${Utils.escapeHTML(order.staffPhone || '')}</div>
                            </div>
                        ` : ''}

                        ${cfg.showFooterNote && footerResolved ? `
                            <div style="margin-top:5px;font-size:${Math.max(8, smFs - 1)}px;line-height:1.3;">
                                ${Utils.escapeHTML(footerResolved)}
                            </div>
                        ` : ''}
                    </div>
                `;
            },

            renderReceiptIntoElement(el, order, cfg) {
                if (!el) return;
                el.style.width = `${cfg.paperWidthMm || 80}mm`;
                el.innerHTML = this.buildReceiptHtml(order, cfg);
            },

            renderReceiptPreview() {
                const stage = document.getElementById('order-live-receipt-stage');
                if (!stage) return;
                const cfg = OrderReceiptDesigner.getConfig();
                const order = this.getCurrentOrderData();
                this.renderReceiptIntoElement(stage, order, cfg);

                const b80 = document.getElementById('order-quick-80');
                const b58 = document.getElementById('order-quick-58');
                const is80 = Number(cfg.paperWidthMm) >= 70;
                if (b80) b80.className = is80 ? 'px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-600 text-white cursor-pointer' : 'px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer';
                if (b58) b58.className = !is80 ? 'px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-600 text-white cursor-pointer' : 'px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer';
            },

            quickSwitchPaper(mm) {
                OrderReceiptDesigner.setPaperWidth(mm);
                this.renderReceiptPreview();
            },

            renderAll() {
                this.renderMainCart();
                this.renderManualCart();
                this.renderAddonSelectedList();
                this.renderCart();
                this.renderPaymentTotals();
                this.renderReceiptPreview();
            },

            resetOrderForm() {
                this.cart = [];
                this.generateNewCodes();
                ['order-cust-phone', 'order-cust-name', 'order-cust-address'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });
                const deliv = document.getElementById('order-delivery-time');
                if (deliv) deliv.value = this.formatDateTimeNow();
                const paid = document.getElementById('order-paid-amount');
                if (paid) paid.value = '0';
                const vch = document.getElementById('order-voucher-amount');
                if (vch) vch.value = '0';
                this.setBridgeStatus('', '');
                this.goToStep(1, false);
                this.renderAll();
                Utils.showToast('Đã tạo form đơn hàng mới!');
            },

            validateBeforeExport(isSample) {
                if (isSample) return true;
                if (this.cart.length === 0) {
                    alert('Vui lòng thêm ít nhất 1 sản phẩm vào đơn hàng!');
                    return false;
                }
                const phone = (document.getElementById('order-cust-phone')?.value || '').trim();
                if (!phone) {
                    document.getElementById('order-cust-phone')?.focus();
                    Utils.showToast('Gợi ý: Bạn chưa nhập SĐT khách hàng (vẫn xuất đơn bình thường).');
                }
                return true;
            },

            /** In nhiệt qua hộp thoại In trình duyệt với kích thước @page đúng bằng chiều rộng & chiều dài bill để máy tự cắt */
            printReceipt(isSample = false) {
                if (!this.validateBeforeExport(isSample)) return;
                const cfg = OrderReceiptDesigner.getConfig();
                const order = isSample ? this.getSampleOrderData() : this.getCurrentOrderData();
                const sheet = document.getElementById('order-print-sheet');
                if (!sheet) return;

                if (!isSample) {
                    order.printCount = this.printCount;
                    this.printCount++;
                }

                const paperMm = Number(cfg.paperWidthMm) || 80;
                sheet.innerHTML = this.buildReceiptHtml(order, cfg);
                sheet.classList.remove('hidden');
                sheet.style.position = 'fixed';
                sheet.style.left = '-9999px';
                sheet.style.top = '0';
                sheet.style.width = `${paperMm}mm`;

                const pxHeight = sheet.scrollHeight || 520;
                const heightMm = Math.max(55, Math.ceil(pxHeight / MM_TO_PX) + 4);

                sheet.style.position = '';
                sheet.style.left = '';
                sheet.style.top = '';

                let pageStyle = document.getElementById('order-print-page-style');
                if (!pageStyle) {
                    pageStyle = document.createElement('style');
                    pageStyle.id = 'order-print-page-style';
                    document.head.appendChild(pageStyle);
                }
                pageStyle.textContent = `@page { size: ${paperMm}mm ${heightMm}mm; margin: 0; }`;
                document.documentElement.style.setProperty('--receipt-paper-w', `${paperMm}mm`);
                document.body.classList.add('printing-receipt');

                const cleanup = () => {
                    document.body.classList.remove('printing-receipt');
                    sheet.classList.add('hidden');
                    if (pageStyle && pageStyle.parentNode) pageStyle.parentNode.removeChild(pageStyle);
                    window.removeEventListener('afterprint', cleanup);
                };
                window.addEventListener('afterprint', cleanup);
                setTimeout(() => {
                    window.print();
                    setTimeout(cleanup, 1200);
                }, 40);
                if (!isSample) this.renderReceiptPreview();
            },

            /** Tạo Canvas PNG 203 DPI dùng chung cho Tải ảnh / Chia sẻ iOS & Android / Gửi Trạm In Bridge LAN */
            async buildReceiptCanvasOutput(isSample = false) {
                const cfg = OrderReceiptDesigner.getConfig();
                const order = isSample ? this.getSampleOrderData() : this.getCurrentOrderData();
                const is80 = Number(cfg.paperWidthMm) >= 70;
                const canvasW = is80 ? 576 : 416; // 203 DPI thermal roll width
                const scaleF = canvasW / ((Number(cfg.paperWidthMm) || 80) * 3.78);
                const cfgPadX = (cfg.paddingXmm === 0 || cfg.paddingXmm) ? Number(cfg.paddingXmm) : 1;
                const padX = Math.max(8, Math.round((is80 ? 18 : 12) + cfgPadX * 7));
                const innerW = canvasW - padX * 2;
                const fontFam = cfg.fontFamily || 'Arial, sans-serif';
                const fs = Math.round((Number(cfg.baseFontSize) || 11.5) * scaleF);
                const smFs = Math.max(12, Math.round(fs * 0.86));
                const lhScale = Number(cfg.lineHeightScale) || 1.35;
                const phoneDisplay = order.rawPhone === '' && !order.custPhone.startsWith('0')
                    ? order.custPhone
                    : this.maskPhoneNumber(order.custPhone, cfg.maskPhone);

                const wrapLines = (ctx, text, maxW) => {
                    const out = [];
                    const paragraphs = String(text || '').split('\n');
                    for (const para of paragraphs) {
                        const words = para.trim().split(/\s+/).filter(Boolean);
                        if (words.length === 0) continue;
                        let line = words[0];
                        for (let i = 1; i < words.length; i++) {
                            const test = line + ' ' + words[i];
                            if (ctx.measureText(test).width <= maxW) line = test;
                            else { out.push(line); line = words[i]; }
                        }
                        out.push(line);
                    }
                    return out;
                };

                let logoImg = null;
                if (cfg.showLogo) {
                    try {
                        logoImg = await new Promise((res) => {
                            const im = new Image();
                            im.onload = () => res(im);
                            im.onerror = () => res(null);
                            im.src = 'LOGO.jpg';
                        });
                    } catch (_) {}
                }

                const renderCanvas = (targetCtx, dryRun) => {
                    let y = Math.max(12, Math.round(((cfg.paddingYmm === 0 || cfg.paddingYmm) ? Number(cfg.paddingYmm) : 2) * 8));
                    const drawTextLines = (lines, x, lh, align = 'left') => {
                        if (!dryRun) targetCtx.textAlign = align;
                        for (const ln of lines) {
                            if (!dryRun) targetCtx.fillText(ln, x, y);
                            y += lh;
                        }
                    };

                    if (cfg.showLogo) {
                        const brandFont = `900 ${Math.round(fs * 1.7)}px ${fontFam}`;
                        targetCtx.font = brandFont;
                        const bw = targetCtx.measureText(cfg.brandTitle || 'AVAKids').width;
                        const iconS = Math.max(20, Math.round((parseInt(cfg.logoSizePx, 10) || 24) * 1.55));
                        const totalBW = bw + (logoImg ? iconS + 10 : 0);
                        const bx = Math.round((canvasW - totalBW) / 2);
                        if (!dryRun) {
                            if (logoImg) {
                                targetCtx.save();
                                targetCtx.beginPath();
                                targetCtx.arc(bx + iconS / 2, y + iconS / 2, iconS / 2, 0, Math.PI * 2);
                                targetCtx.clip();
                                targetCtx.filter = 'grayscale(100%) contrast(1.4)';
                                targetCtx.drawImage(logoImg, bx, y, iconS, iconS);
                                targetCtx.restore();
                            }
                            targetCtx.fillStyle = '#000';
                            targetCtx.textBaseline = 'middle';
                            targetCtx.textAlign = 'left';
                            targetCtx.fillText(cfg.brandTitle || 'AVAKids', bx + (logoImg ? iconS + 10 : 0), y + iconS / 2);
                            targetCtx.textBaseline = 'top';
                        }
                        y += iconS + 12;
                    }

                    targetCtx.fillStyle = '#000';
                    targetCtx.textBaseline = 'top';
                    if (cfg.receiptTitle) {
                        targetCtx.font = `900 ${Math.round(fs * 1.32)}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, String(cfg.receiptTitle).toUpperCase(), innerW), canvasW / 2, Math.round(fs * 1.62), 'center');
                        y += 8;
                    }

                    targetCtx.font = `500 ${fs}px ${fontFam}`;
                    const lh = Math.round(fs * lhScale);
                    if (cfg.showWarehouseLine !== false && cfg.warehouseLine) {
                        drawTextLines(wrapLines(targetCtx, cfg.warehouseLine, innerW), padX, lh);
                    }
                    if (cfg.showCustomerLine !== false) {
                        targetCtx.font = `700 ${fs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, `${cfg.customerLabel || 'Khách hàng:'} ${order.custName} - ${phoneDisplay}`, innerW), padX, lh);
                    }
                    if (cfg.showDeliveryContact) {
                        targetCtx.font = `500 ${fs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, `${cfg.deliveryContactLabel || 'Liên hệ giao hàng:'} ${order.custName} - ${phoneDisplay}`, innerW), padX, lh);
                    }
                    if (cfg.showAddress) {
                        targetCtx.font = `500 ${fs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, `${cfg.addressLabel || 'Địa chỉ giao:'} ${order.address || '.'}`, innerW), padX, lh);
                    }

                    if (cfg.showDeliveryTimeBox) {
                        y += 4;
                        const boxH = Math.round(fs * 1.8);
                        if (!dryRun) {
                            targetCtx.strokeStyle = '#000';
                            targetCtx.lineWidth = 2;
                            targetCtx.strokeRect(padX, y, innerW, boxH);
                            targetCtx.font = `800 ${fs}px ${fontFam}`;
                            targetCtx.textAlign = 'left';
                            targetCtx.fillText(`${cfg.deliveryTimeLabel || 'Giờ giao:'} ${order.deliveryTime}`, padX + 8, y + Math.round((boxH - fs) / 2));
                        }
                        y += boxH + 10;
                    }

                    targetCtx.font = `700 ${fs}px ${fontFam}`;
                    if (!dryRun) {
                        targetCtx.textAlign = 'center';
                        targetCtx.fillText(cfg.colHeaderPrice || 'Đơn giá', padX + innerW * 0.2, y);
                        targetCtx.fillText(cfg.colHeaderQty || 'Số lượng', padX + innerW * 0.52, y);
                        targetCtx.textAlign = 'right';
                        targetCtx.fillText(cfg.colHeaderTotal || 'Thành tiền', padX + innerW, y);
                    }
                    y += lh + 4;
                    if (!dryRun) {
                        targetCtx.save();
                        targetCtx.setLineDash([4, 3]);
                        targetCtx.strokeStyle = '#000';
                        targetCtx.beginPath();
                        targetCtx.moveTo(padX, y);
                        targetCtx.lineTo(padX + innerW, y);
                        targetCtx.stroke();
                        targetCtx.restore();
                    }
                    y += 8;

                    const flashBadgeText = (cfg.flashSaleLabel || 'FLASH SALE').trim();
                    const addonBadgeText = (cfg.addonLabel || 'BÁN KÈM ƯU ĐÃI').trim();
                    const promoPrefixText = (cfg.promoPrefix !== undefined ? String(cfg.promoPrefix) : 'KM:').trim();
                    const items = Array.isArray(order.items) ? order.items : [];
                    for (const it of items) {
                        const unit = Math.round(Number(it.salePrice) || 0);
                        const orig = Math.round(Number(it.origPrice) || 0);
                        const qty = Math.max(1, Number(it.qty) || 1);
                        const lineTotal = unit * qty;
                        let prefix = '';
                        if (cfg.showFlashSaleBadge && it.isFlashSale && flashBadgeText) prefix += `[${flashBadgeText}] `;
                        if (cfg.showAddonBadge && it.isAddon && addonBadgeText) prefix += `[${addonBadgeText}] `;
                        targetCtx.font = `700 ${fs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, prefix + it.name, innerW), padX, lh);

                        if (!dryRun) {
                            targetCtx.textAlign = 'center';
                            if (cfg.showOriginalPrice && orig > unit) {
                                const origTxt = this.formatCommaNum(orig);
                                const unitTxt = this.formatCommaNum(unit);
                                targetCtx.font = `500 ${smFs}px ${fontFam}`;
                                const ow = targetCtx.measureText(origTxt).width;
                                targetCtx.font = `700 ${fs}px ${fontFam}`;
                                const uw = targetCtx.measureText(unitTxt).width;
                                const sx = padX + innerW * 0.2 - (ow + uw + 6) / 2;
                                targetCtx.textAlign = 'left';
                                targetCtx.font = `500 ${smFs}px ${fontFam}`;
                                targetCtx.fillText(origTxt, sx, y + 2);
                                targetCtx.fillRect(sx, y + Math.round(smFs * 0.6), ow, 1.5);
                                targetCtx.font = `700 ${fs}px ${fontFam}`;
                                targetCtx.fillText(unitTxt, sx + ow + 6, y);
                            } else {
                                targetCtx.font = `700 ${fs}px ${fontFam}`;
                                targetCtx.fillText(this.formatCommaNum(unit), padX + innerW * 0.2, y);
                            }
                            targetCtx.textAlign = 'center';
                            targetCtx.font = `500 ${fs}px ${fontFam}`;
                            targetCtx.fillText(String(qty), padX + innerW * 0.52, y);
                            targetCtx.textAlign = 'right';
                            targetCtx.font = `700 ${fs}px ${fontFam}`;
                            targetCtx.fillText(this.formatCommaNum(lineTotal), padX + innerW, y);
                        }
                        y += lh;

                        if (cfg.showPromoText && it.promoText) {
                            targetCtx.font = `italic 500 ${smFs}px ${fontFam}`;
                            const kmLine = promoPrefixText ? `${promoPrefixText} ${it.promoText}` : it.promoText;
                            drawTextLines(wrapLines(targetCtx, kmLine, innerW), padX, Math.round(smFs * lhScale));
                        }
                        y += 4;
                    }

                    y += 4;
                    const sumX = padX + Math.round(innerW * 0.22);
                    const sumRow = (lbl, val, bold = false) => {
                        targetCtx.font = `${bold ? '800' : '500'} ${fs}px ${fontFam}`;
                        if (!dryRun) {
                            targetCtx.textAlign = 'left';
                            targetCtx.fillText(lbl, sumX, y);
                            targetCtx.textAlign = 'right';
                            targetCtx.fillText(val, padX + innerW, y);
                        }
                        y += lh;
                    };
                    if (cfg.showTotalRow !== false) sumRow(cfg.totalLabel || 'Tổng tiền:', this.formatCommaNum(order.total), true);
                    if (cfg.showPaidRow) sumRow(cfg.paidLabel || 'Đã thanh toán:', this.formatCommaNum(order.paid), false);
                    if (cfg.showVoucherRow) sumRow(cfg.voucherLabel || 'Tiền PMH:', this.formatCommaNum(order.voucher), false);
                    if (cfg.showRemainingBox) {
                        y += 2;
                        const rH = Math.round(fs * 1.85);
                        if (!dryRun) {
                            targetCtx.strokeStyle = '#000';
                            targetCtx.lineWidth = 2.2;
                            targetCtx.strokeRect(sumX - 6, y, padX + innerW - (sumX - 6), rH);
                            targetCtx.font = `900 ${fs}px ${fontFam}`;
                            targetCtx.textAlign = 'left';
                            targetCtx.fillText(cfg.remainingLabel || 'Còn lại phải thu:', sumX, y + Math.round((rH - fs) / 2));
                            targetCtx.textAlign = 'right';
                            targetCtx.fillText(this.formatCommaNum(order.remaining), padX + innerW - 4, y + Math.round((rH - fs) / 2));
                        }
                        y += rH + 10;
                    }

                    if (cfg.showMonthlyPromo && cfg.monthlyPromoBody) {
                        targetCtx.font = `700 ${fs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, cfg.monthlyPromoBody, innerW), padX, lh);
                        y += 6;
                    }

                    if (cfg.showVatNote && cfg.vatNoteText) {
                        targetCtx.font = `italic 500 ${smFs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, cfg.vatNoteText, innerW), padX, Math.round(smFs * lhScale));
                        y += 6;
                    }

                    const showInvoiceBlock = (cfg.showInvoiceSection !== false) && (cfg.showInvoiceIds !== false || cfg.showQrCode);
                    if (showInvoiceBlock) {
                        const qrS = Math.max(48, Math.round((parseInt(cfg.qrSizePx, 10) || 62) * 1.55));
                        const leftW = cfg.showQrCode ? (innerW - qrS - 12) : innerW;
                        const qrStartY = y;
                        if (cfg.invoiceSectionTitle) {
                            targetCtx.font = `800 ${fs}px ${fontFam}`;
                            drawTextLines(wrapLines(targetCtx, cfg.invoiceSectionTitle, leftW), padX, lh);
                        }
                        if (cfg.showInvoiceIds !== false) {
                            targetCtx.font = `500 ${smFs}px ${fontFam}`;
                            drawTextLines(wrapLines(targetCtx, `${cfg.voucherCodeLabel || 'Mã phiếu xuất:'} ${order.voucherCode}`, leftW), padX, Math.round(smFs * lhScale));
                            drawTextLines(wrapLines(targetCtx, `${cfg.lookupCodeLabel || 'Mã tra cứu hóa đơn:'} ${order.lookupCode}`, leftW), padX, Math.round(smFs * lhScale));
                        }
                        if (cfg.showQrCode && !dryRun && typeof window.qrcode === 'function') {
                            try {
                                const qr = window.qrcode(0, 'M');
                                qr.addData(`${cfg.qrBaseUrl || 'https://hddt.avakids.com'}?code=${encodeURIComponent(order.lookupCode || order.orderCode)}`);
                                qr.make();
                                const cnt = qr.getModuleCount();
                                const cs = qrS / cnt;
                                const qx = padX + innerW - qrS;
                                targetCtx.fillStyle = '#000';
                                for (let r = 0; r < cnt; r++) {
                                    for (let c = 0; c < cnt; c++) {
                                        if (qr.isDark(r, c)) targetCtx.fillRect(qx + c * cs, qrStartY + r * cs, Math.ceil(cs), Math.ceil(cs));
                                    }
                                }
                            } catch (_) {}
                        }
                        y = Math.max(y, qrStartY + (cfg.showQrCode ? qrS : 0)) + 10;
                    }

                    if (cfg.showPolicyNote !== false && cfg.policyUrl) {
                        targetCtx.font = `italic 500 ${smFs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, `${cfg.policyIntroText || 'Cảm ơn Quý Khách hàng đã đồng ý với chính sách xử lý dữ liệu cá nhân của Chúng tôi tại:'} ${cfg.policyUrl}`, innerW), padX, Math.round(smFs * lhScale));
                        y += 8;
                    }
                    if (cfg.showHotlines !== false && (cfg.hotlineGopY || cfg.hotlineBanHang)) {
                        targetCtx.font = `900 ${fs}px ${fontFam}`;
                        if (cfg.hotlineGopY) drawTextLines([`${cfg.hotlineGopYLabel || 'Tổng đài góp ý/khiếu nại:'} ${cfg.hotlineGopY}`], canvasW / 2, lh, 'center');
                        if (cfg.hotlineBanHang) drawTextLines([`${cfg.hotlineBanHangLabel || 'Tổng đài bán hàng:'} ${cfg.hotlineBanHang}`], canvasW / 2, lh, 'center');
                        y += 8;
                    }
                    if (cfg.showReturnNote !== false && cfg.returnNote) {
                        targetCtx.font = `italic 500 ${smFs}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, cfg.returnNote, innerW), padX, Math.round(smFs * lhScale));
                        y += 8;
                    }
                    if (cfg.showOrderMeta !== false) {
                        targetCtx.font = `500 ${smFs}px ${fontFam}`;
                        drawTextLines([`${cfg.staffNameLabel || 'Nhân viên bán hàng:'} ${order.staffName || ''}`, `${cfg.staffPhoneLabel || 'SĐT NV:'} ${order.staffPhone || ''}`], padX, Math.round(smFs * lhScale));
                    }
                    if (cfg.showFooterNote && cfg.footerNote) {
                        y += 4;
                        const fTxt = String(cfg.footerNote).replace(/\{PHONE\}/g, phoneDisplay);
                        targetCtx.font = `500 ${Math.max(11, smFs - 2)}px ${fontFam}`;
                        drawTextLines(wrapLines(targetCtx, fTxt, innerW), padX, Math.round(smFs * 1.25));
                    }
                    return y + 22;
                };

                const measCanvas = document.createElement('canvas');
                measCanvas.width = canvasW;
                measCanvas.height = 100;
                const totalH = renderCanvas(measCanvas.getContext('2d'), true);
                measCanvas.width = 0; measCanvas.height = 0;

                const finalCanvas = document.createElement('canvas');
                finalCanvas.width = canvasW;
                finalCanvas.height = totalH;
                const ctx = finalCanvas.getContext('2d');
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvasW, totalH);
                renderCanvas(ctx, false);

                const dataUrl = finalCanvas.toDataURL('image/png');
                const blob = await new Promise((res) => finalCanvas.toBlob(res, 'image/png'));
                finalCanvas.width = 0; finalCanvas.height = 0;
                return { blob, dataUrl, fileName: `DonHang_${order.orderCode}.png`, order, cfg };
            },

            /** Xuất ảnh PNG 203 DPI — hỗ trợ Web Share Sheet gốc trên iOS/Android & Tải trực tiếp trên Desktop */
            async saveOrderAsPng(isSample = false) {
                if (!this.validateBeforeExport(isSample)) return;
                const out = await this.buildReceiptCanvasOutput(isSample);
                if (!out || !out.blob) return;

                const isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
                if (isMobile && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
                    try {
                        const file = new File([out.blob], out.fileName, { type: 'image/png' });
                        if (navigator.canShare({ files: [file] })) {
                            await navigator.share({
                                files: [file],
                                title: `Đơn hàng ${out.order.custName || ''}`.trim()
                            });
                            Utils.showToast(`Đã chia sẻ / lưu ảnh: ${out.fileName}`);
                            return;
                        }
                    } catch (err) {
                        // Nếu người dùng bấm hủy Share Sheet thì không tự tải lại; chỉ fallback khi trình duyệt không hỗ trợ
                        if (err && err.name === 'AbortError') return;
                    }
                }

                const a = document.createElement('a');
                a.href = URL.createObjectURL(out.blob);
                a.download = out.fileName;
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                Utils.showToast(`Đã lưu ảnh đơn hàng: ${out.fileName}`);
            },

            setBridgeStatus(state, message) {
                const box = document.getElementById('order-bridge-status');
                if (!box) return;
                if (!message) {
                    box.classList.add('hidden');
                    box.textContent = '';
                    return;
                }
                const clsMap = {
                    pending: 'rounded-xl border border-amber-200 bg-amber-50 text-amber-800 px-3 py-2 text-xs font-semibold',
                    done: 'rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-2 text-xs font-bold',
                    error: 'rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-xs font-semibold'
                };
                box.className = clsMap[state] || clsMap.pending;
                box.textContent = message;
            },

            /** Gửi lệnh in qua Supabase tới Trạm In Bridge Windows của Shop -> In trực tiếp LAN IP cổng 9100 + Tự cắt giấy */
            async printViaBridge(slot = 1) {
                if (!this.validateBeforeExport(false)) return;
                if (!supabaseClient) {
                    alert('Chưa kết nối Supabase để gửi lệnh Trạm In Bridge!');
                    return;
                }
                const shop = this.getActiveShop();
                if (!shop || !shop.id) {
                    alert('Vui lòng nhập Mã Shop ở Bước 4 trước khi in!');
                    return;
                }
                const isSlot2 = Number(slot) === 2;
                const printerName = isSlot2 ? (shop.printer2Name || 'Máy In Nhiệt 2') : (shop.printer1Name || 'Máy In Nhiệt 1');
                const rawIp = String(isSlot2 ? (shop.printer2Ip || '') : (shop.printer1Ip || '')).trim();
                const printerIp = rawIp || (isSlot2 ? 'AUTO_SLOT_2' : 'AUTO_SLOT_1');
                const printerPort = parseInt(isSlot2 ? shop.printer2Port : shop.printer1Port, 10) || 9100;
                const ipLabel = /^AUTO/i.test(printerIp) ? `Tự nhận IP tại Shop ${shop.id}` : printerIp;

                this.setBridgeStatus('pending', `⏳ Đang tạo ảnh bill & gửi tới ${printerName} (${ipLabel})...`);
                try {
                    const out = await this.buildReceiptCanvasOutput(false);
                    const base64Only = String(out.dataUrl || '').replace(/^data:image\/\w+;base64,/i, '');
                    const jobRow = {
                        shop_id: shop.id,
                        shop_name: shop.name || shop.id,
                        printer_slot: isSlot2 ? 2 : 1,
                        printer_name: printerName,
                        printer_ip: printerIp,
                        printer_port: printerPort,
                        paper_width_mm: Number(out.cfg.paperWidthMm) || 80,
                        image_base64: base64Only,
                        order_summary: {
                            custName: out.order.custName,
                            custPhone: out.order.custPhone,
                            total: out.order.total,
                            staffName: out.order.staffName || ''
                        },
                        status: 'pending'
                    };

                    const { data, error } = await supabaseClient.from('print_jobs').insert(jobRow).select('id, status').single();
                    if (error) throw error;

                    const jobId = data?.id;
                    this.setBridgeStatus('pending', `📡 Đã gửi lệnh in tới Trạm In (Shop ${shop.id} → ${ipLabel}). Đang chờ máy in phản hồi...`);

                    let finalStatus = 'pending';
                    let finalErr = '';
                    for (let attempt = 0; attempt < 15; attempt++) {
                        await new Promise((r) => setTimeout(r, 900));
                        const { data: stRow } = await supabaseClient.from('print_jobs').select('status, error_message, printer_ip, printer_name').eq('id', jobId).single();
                        if (!stRow) continue;
                        finalStatus = stRow.status;
                        finalErr = stRow.error_message || '';
                        const resolvedIp = stRow.printer_ip || printerIp;
                        const resolvedName = stRow.printer_name || printerName;
                        if (finalStatus === 'done') {
                            this.setBridgeStatus('done', `✅ Đã in & cắt giấy thành công trên ${resolvedName} (${resolvedIp})!`);
                            Utils.showToast(`Đã in xong tại ${resolvedName}!`);
                            return;
                        }
                        if (finalStatus === 'error') {
                            this.setBridgeStatus('error', `❌ Lỗi in tại ${resolvedIp}: ${finalErr || 'Không kết nối được máy in LAN'}`);
                            return;
                        }
                    }

                    this.setBridgeStatus('error', `⚠️ Chưa thấy Trạm In Bridge (Shop ${shop.id}) phản hồi sau 13s. Kiểm tra Trạm In chạy ngầm trên máy thu ngân hoặc dùng nút Lưu Ảnh / In trình duyệt.`);
                } catch (err) {
                    const msg = String(err?.message || err);
                    if (/print_jobs/i.test(msg)) {
                        this.setBridgeStatus('error', `❌ Chưa tạo bảng print_jobs trên Supabase. Vui lòng chạy file supabase_print_jobs_migration.sql (hoặc dùng nút Lưu Ảnh / In trình duyệt).`);
                    } else {
                        this.setBridgeStatus('error', `❌ Lỗi gửi Trạm In: ${msg}`);
                    }
                }
            },

            buildShopBridgeInstallerBat(shopId = '') {
                const cleanShopId = String(shopId || '').replace(/["'`&|<>^]/g, '').trim();
                const sbUrl = (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : 'https://anknaltyafulhkoaupyc.supabase.co').replace(/["'`]/g, '');
                const sbKey = (typeof SUPABASE_ANON_KEY !== 'undefined' ? SUPABASE_ANON_KEY : '').replace(/["'`]/g, '');
                const lines = [
                    '@echo off',
                    `title Cai Dat Tram In Ngam AVAKids${cleanShopId ? ` - Shop ${cleanShopId}` : ' (Dung Chung 95 Shop)'}`,
                    'set "INSTALL_DIR=C:\\AVAKidsPrintBridge"',
                    `set "SHOP_ID=${cleanShopId}"`,
                    '',
                    'echo ============================================================',
                    'echo   CAI DAT TRAM IN CHAY NGAM AVAKIDS (DUNG CHUNG 95 SHOP)',
                    'echo   - Tu dong quet IP 2 may in EPSON tu Windows',
                    'echo   - Tu dong chay ngam moi khi mo may tinh thu ngan',
                    'echo ============================================================',
                    'echo.',
                    'if "%SHOP_ID%"=="" goto :ask_shop',
                    'goto :check_node',
                    '',
                    ':ask_shop',
                    'set /p "SHOP_ID=Nhap Ma Shop cua ban (VD: 28415 hoac AVK_HCM_PTB, Enter = AVK_HCM_PTB): "',
                    'if "%SHOP_ID%"=="" set "SHOP_ID=AVK_HCM_PTB"',
                    '',
                    ':check_node',
                    'echo [1/5] Kiem tra Node.js...',
                    'where node >nul 2>nul',
                    'if not errorlevel 1 goto :prep_dir',
                    'if exist "C:\\Program Files\\nodejs\\node.exe" set "PATH=%PATH%;C:\\Program Files\\nodejs"',
                    'where node >nul 2>nul',
                    'if not errorlevel 1 goto :prep_dir',
                    '',
                    'echo May chua co Node.js. Dang thu tu cai Node.js LTS...',
                    'where winget >nul 2>nul',
                    'if errorlevel 1 goto :no_node',
                    'winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements',
                    'if exist "C:\\Program Files\\nodejs\\node.exe" set "PATH=%PATH%;C:\\Program Files\\nodejs"',
                    'where node >nul 2>nul',
                    'if errorlevel 1 goto :no_node',
                    '',
                    ':prep_dir',
                    'echo [2/5] Tai print-bridge.js vao %INSTALL_DIR%...',
                    'if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"',
                    `powershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing -Headers @{'Cache-Control'='no-cache'} 'https://raw.githubusercontent.com/nguyendinhphi2708/avakids-popup-manager/main/print-bridge/print-bridge.js?t=${Date.now()}' -OutFile '%INSTALL_DIR%\\print-bridge.js'"`,
                    'if not exist "%INSTALL_DIR%\\print-bridge.js" goto :no_bridge',
                    '',
                    'echo [3/5] Tu quet may in LAN & may in A4 va ghi cau hinh cho Shop [%SHOP_ID%]...',
                    `powershell -NoProfile -Command "$allP = @(Get-CimInstance Win32_Printer -ErrorAction SilentlyContinue); $ips = @(); $ip37Name = ''; Get-Printer -ErrorAction SilentlyContinue | ForEach-Object { $p = $_; $pt = Get-PrinterPort -Name $p.PortName -ErrorAction SilentlyContinue; if ($pt -and $pt.PrinterHostAddress -eq '10.100.100.37' -and -not $ip37Name) { $ip37Name = $p.Name }; if ($pt -and $pt.PrinterHostAddress -match '^\\d+\\.\\d+\\.\\d+\\.\\d+$') { if (-not ($ips | Where-Object { $_.ip -eq $pt.PrinterHostAddress })) { $ips += [PSCustomObject]@{ name=$p.Name; ip=$pt.PrinterHostAddress; port=$(if ($pt.PortNumber) { [int]$pt.PortNumber } else { 9100 }) } } } }; $p1 = if ($ips.Count -ge 1) { $ips[0] } else { @{ name='May In Nhiet 1'; ip=''; port=9100 } }; $p2 = if ($ips.Count -ge 2) { $ips[1] } else { @{ name='May In Nhiet 2'; ip=''; port=9100 } }; $a4Obj = ($allP | Where-Object { $_.Name -match 'INA4' } | Select-Object -First 1); if (-not $a4Obj -and $ip37Name) { $a4Obj = [PSCustomObject]@{ Name=$ip37Name } }; if (-not $a4Obj) { $a4Obj = ($allP | Where-Object { ($_.Name + ' ' + $_.DriverName + ' ' + $_.PortName) -match '10\\.100\\.100\\.37|Brother|HL-L23|MFC-|DCP-|POSM|Canon|HP ' } | Select-Object -First 1) }; if (-not $a4Obj) { $a4Obj = ($allP | Where-Object { $_.Default -and $_.Name -notmatch 'Fax|XPS|PDF|OneNote' } | Select-Object -First 1) }; $a4Name = if ($a4Obj) { $a4Obj.Name } elseif ($ip37Name) { $ip37Name } else { 'INA4' }; Write-Host ('  -> May in 1 : ' + $p1.name + ' (' + $p1.ip + ')'); Write-Host ('  -> May in 2 : ' + $p2.name + ' (' + $p2.ip + ')'); Write-Host ('  -> May in A4: ' + $a4Name); $cfg = [ordered]@{ supabaseUrl='${sbUrl}'; supabaseKey='${sbKey}'; shopId='%SHOP_ID%'; printer1Name=$p1.name; printer1Ip=$p1.ip; printer1Port=$p1.port; printer2Name=$p2.name; printer2Ip=$p2.ip; printer2Port=$p2.port; printerA4Name=$a4Name; pollIntervalMs=1200; threshold=175; feedLinesAfterCut=4; timeoutMs=7000; maxJobAgeMinutes=15 }; [System.IO.File]::WriteAllText('%INSTALL_DIR%\\config.json', ($cfg | ConvertTo-Json), [System.Text.UTF8Encoding]::new($false))"`,
                    '',
                    'echo [4/5] Cai tu chay ngam khi mo may tinh Windows...',
                    'if exist "%INSTALL_DIR%\\bridge.pid" (for /f "usebackq delims=" %%p in ("%INSTALL_DIR%\\bridge.pid") do taskkill /F /PID %%p >nul 2>nul)',
                    'powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \'Name = \\"node.exe\\"\' | Where-Object { $_.CommandLine -like \'*AVAKidsPrintBridge*print-bridge.js*\' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"',
                    '(',
                    '  echo @echo off',
                    '  echo cd /d "C:\\AVAKidsPrintBridge"',
                    '  echo if exist "C:\\Program Files\\nodejs\\node.exe" set "PATH=%%PATH%%;C:\\Program Files\\nodejs"',
                    '  echo node --use-system-ca "C:\\AVAKidsPrintBridge\\print-bridge.js" ^>^> "C:\\AVAKidsPrintBridge\\bridge.log" 2^>^&1',
                    '  echo if errorlevel 1 node "C:\\AVAKidsPrintBridge\\print-bridge.js" ^>^> "C:\\AVAKidsPrintBridge\\bridge.log" 2^>^&1',
                    ') > "%INSTALL_DIR%\\run-hidden.cmd"',
                    '(',
                    '  echo Set WshShell = CreateObject("WScript.Shell"^)',
                    '  echo WshShell.Run """C:\\AVAKidsPrintBridge\\run-hidden.cmd""", 0, False',
                    ') > "%INSTALL_DIR%\\run-silent.vbs"',
                    'powershell -NoProfile -Command "try { $ws = New-Object -ComObject WScript.Shell; $lnk = $ws.CreateShortcut(\\"$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\AVAKidsPrintBridge.lnk\\"); $lnk.TargetPath = \'wscript.exe\'; $lnk.Arguments = \'\\"C:\\AVAKidsPrintBridge\\run-silent.vbs\\"\'; $lnk.WorkingDirectory = \'C:\\AVAKidsPrintBridge\'; $lnk.Save() } catch {}" >nul 2>nul',
                    'reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "AVAKidsPrintBridge" /t REG_SZ /d "wscript.exe \\"C:\\AVAKidsPrintBridge\\run-silent.vbs\\"" /f >nul 2>nul',
                    '',
                    'echo [5/5] Khoi chay ngam Tram In ngay bay gio...',
                    'wscript.exe "%INSTALL_DIR%\\run-silent.vbs"',
                    'echo.',
                    'echo ============================================================',
                    'echo   HOAN TAT! TRAM IN DANG CHAY NGAM CHO SHOP [%SHOP_ID%]',
                    'echo   Tu nay may tinh mo len la tu chay ngam, khong hien cua so den.',
                    'echo   Dien thoai Android / iPhone nhap Ma Shop [%SHOP_ID%] la IN ngay.',
                    'echo ============================================================',
                    'echo.',
                    'pause',
                    'exit /b 0',
                    '',
                    ':no_node',
                    'echo [LOI] May chua co Node.js. Dang mo trang tai Node.js...',
                    'start https://nodejs.org/en/download',
                    'echo Hay cai Node.js LTS xong roi mo lai file nay 1 lan nua.',
                    'pause',
                    'exit /b 1',
                    '',
                    ':no_bridge',
                    'echo [LOI] Khong tai duoc print-bridge.js. Vui long kiem tra mang Internet.',
                    'pause',
                    'exit /b 1',
                    ''
                ];
                return lines.join('\r\n');
            },

            downloadUniversalBridgeInstaller() {
                const content = this.buildShopBridgeInstallerBat('');
                const safeFile = 'CAI_TRAM_IN_AVAKIDS_95SHOP.bat';
                const blob = new Blob([content], { type: 'application/octet-stream' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = safeFile;
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                Utils.showToast('Đã tải file cài Trạm In dùng chung 95 shop: ' + safeFile);
            },

            downloadShopBridgeInstaller(explicitShopId = '') {
                const guideSelVal = document.getElementById('order-guide-shop-select')?.value || '';
                const cleanSel = guideSelVal === '__CUSTOM__' ? '' : guideSelVal;
                const shopId = String(explicitShopId || cleanSel || '').trim();
                if (!shopId) {
                    this.downloadUniversalBridgeInstaller();
                    return;
                }
                const content = this.buildShopBridgeInstallerBat(shopId);
                const safeFile = `CAI_TRAM_IN_${shopId.replace(/[^a-zA-Z0-9_-]/g, '_')}.bat`;
                const blob = new Blob([content], { type: 'application/octet-stream' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = safeFile;
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                Utils.showToast(`Đã tải bộ cài chạy ngầm cho Shop ${shopId}: ${safeFile}`);
            },

            openPrinterGuide() {
                this.renderShopSelector();
                document.getElementById('order-printer-guide-modal')?.classList.remove('hidden');
                if (typeof feather !== 'undefined') feather.replace();
            },
            closePrinterGuide() {
                document.getElementById('order-printer-guide-modal')?.classList.add('hidden');
            }
        };

