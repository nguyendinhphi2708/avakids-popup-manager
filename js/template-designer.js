        const TemplateEngine = {
            activeFormat: 'A8',
            defaultTemplates: {
                A8: {
                    name: "Popup A8 Nhỏ",
                    widthMm: 52,
                    heightMm: 53,
                    borderWidth: 2.5,
                    isOctagon: false,
                    layers: [
                        { id: "orig_price", name: "Giá gốc", text: "450.000 Đ", x: 2, y: 3, w: 48, h: 6, fontSize: 11, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000000", isStrike: true, isLocked: false, isVisible: true },
                        { id: "price", name: "Giá giảm", text: "250.000 Đ", x: 2, y: 10, w: 48, h: 10, fontSize: 19, fontWeight: "900", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "promo", name: "Khuyến mãi", text: "", x: 2, y: 22, w: 48, h: 5, fontSize: 6.5, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "prod_box", name: "Ô Tên SP", text: "CHẢO INOX GREEN COOK 20CM", x: 2, y: 44, w: 30, h: 6.5, fontSize: 6.5, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "left", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true },
                        { id: "date_box", name: "Ô Ngày In", text: "AVAKIDS", x: 33, y: 44, w: 17, h: 6.5, fontSize: 6, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true }
                    ]
                },
                A6: {
                    name: "Popup A6 Chuẩn",
                    widthMm: 105,
                    heightMm: 110,
                    borderWidth: 4,
                    isOctagon: false,
                    layers: [
                        { id: "orig_price", name: "Giá gốc", text: "680.000 Đ", x: 5, y: 8, w: 85, h: 12, fontSize: 22, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000000", isStrike: true, isLocked: false, isVisible: true },
                        { id: "price", name: "Giá giảm", text: "250.000 Đ", x: 5, y: 24, w: 85, h: 22, fontSize: 46, fontWeight: "900", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "promo", name: "Khuyến mãi", text: "", x: 5, y: 52, w: 85, h: 8, fontSize: 13, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "prod_box", name: "Ô Tên SP", text: "CHẢO INOX GREEN COOK 20CM", x: 5, y: 92, w: 56, h: 9, fontSize: 12, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "left", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true },
                        { id: "date_box", name: "Ô Ngày In", text: "AVAKIDS", x: 63, y: 92, w: 27, h: 9, fontSize: 11, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true }
                    ]
                },
                NGANG: {
                    name: "Popup Ngang",
                    widthMm: 120,
                    heightMm: 60,
                    borderWidth: 3,
                    isOctagon: false,
                    layers: [
                        { id: "orig_price", name: "Giá gốc", text: "680.000 Đ", x: 5, y: 4, w: 110, h: 8, fontSize: 14, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000000", isStrike: true, isLocked: false, isVisible: true },
                        { id: "price", name: "Giá giảm", text: "250.000 Đ", x: 5, y: 13, w: 110, h: 16, fontSize: 32, fontWeight: "900", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "promo", name: "Khuyến mãi", text: "", x: 5, y: 32, w: 110, h: 6, fontSize: 10, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "prod_box", name: "Ô Tên SP", text: "CHẢO INOX GREEN COOK 20CM", x: 5, y: 50, w: 75, h: 7, fontSize: 9.5, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "left", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true },
                        { id: "date_box", name: "Ô Ngày In", text: "AVAKIDS", x: 82, y: 50, w: 33, h: 7, fontSize: 9, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true }
                    ]
                },
                GIAMNGAY: {
                    name: "Popup Giảm Ngay",
                    widthMm: 120,
                    heightMm: 60,
                    borderWidth: 3,
                    isOctagon: false,
                    layers: [
                        { id: "orig_price", name: "Giá gốc / Nhãn dán", text: "GIẢM NGAY", x: 5, y: 4, w: 110, h: 8, fontSize: 16, fontWeight: "900", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#e11d48", isStrike: false, isLocked: false, isVisible: true },
                        { id: "price", name: "Giá giảm", text: "250.000 Đ", x: 5, y: 13, w: 110, h: 16, fontSize: 32, fontWeight: "900", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "promo", name: "Khuyến mãi", text: "", x: 5, y: 32, w: 110, h: 6, fontSize: 10, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "prod_box", name: "Ô Tên SP", text: "CHẢO INOX GREEN COOK 20CM", x: 5, y: 50, w: 75, h: 7, fontSize: 9.5, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "left", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true },
                        { id: "date_box", name: "Ô Ngày In", text: "AVAKIDS", x: 82, y: 50, w: 33, h: 7, fontSize: 9, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", hasBorder: true, isStrike: false, isLocked: false, isVisible: true }
                    ]
                },
                                TRON: {
                    name: "Popup Bát Giác",
                    widthMm: 70,
                    heightMm: 70,
                    borderWidth: 0,
                    isOctagon: true,
                    layers: [
                        { id: "lbl", name: "Tiêu đề", text: "GIẢM SỐC", x: 13, y: 7, w: 44, h: 7, fontSize: 16, fontWeight: "900", fontFamily: "'Oswald', sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "orig_price", name: "Giá cũ gạch", text: "450.000 Đ", x: 10, y: 15, w: 50, h: 6, fontSize: 11, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000000", isStrike: true, strikeThickness: "2px", strikeColor: "#000000", isLocked: false, isVisible: true },
                        { id: "price", name: "Giá giảm lớn", text: "250.000 Đ", x: 7, y: 21, w: 56, h: 13, fontSize: 24, fontWeight: "900", fontFamily: "'Oswald', sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "promo", name: "Khuyến mãi", text: "TẶNG 1 QUÀ CÙNG LOẠI", x: 9, y: 34, w: 52, h: 6, fontSize: 8, fontWeight: "900", fontFamily: "Arial, sans-serif", textAlign: "center", color: "#000", isStrike: false, isLocked: false, isVisible: true },
                        { id: "prod_box", name: "Tên sản phẩm", text: "CHẢO INOX GREEN COOK 20CM", x: 7, y: 48, w: 33, h: 10, fontSize: 7, fontWeight: "700", fontFamily: "Arial, sans-serif", textAlign: "left", color: "#000", hasBorder: false, isStrike: false, isLocked: false, isVisible: true },
                        { id: "date_box", name: "Thời gian áp dụng", text: "AVAKIDS", x: 41, y: 48, w: 22, h: 10, fontSize: 6.5, fontWeight: "600", fontFamily: "Arial, sans-serif", textAlign: "right", color: "#334155", hasBorder: false, isStrike: false, isLocked: false, isVisible: true }
                    ]
                }
            },
            templates: {},
            userTempMods: { fontFamily: null, sizeDelta: 0 },

            previewCurrentPage: 1,
            
            changePreviewPage: function(delta) {
                const format = this.activeFormat;
                const cap = PrintEngine.capacityMap[format] || 4;
                const totalItems = ProductController.products.reduce((sum, p) => sum + (p.quantity || 1), 0);
                const totalPages = totalItems > 0 ? Math.ceil(totalItems / cap) : 1;
                
                this.previewCurrentPage += delta;
                if (this.previewCurrentPage < 1) this.previewCurrentPage = 1;
                if (this.previewCurrentPage > totalPages) this.previewCurrentPage = totalPages;
                
                this.updateLivePreview();
            },
            
            updateLivePreview: function() {
                const previewContainer = document.getElementById('realtime-preview-content');
                const paper = document.getElementById('realtime-preview-paper');
                if (!previewContainer || !paper) return;
                
                const format = this.activeFormat;
                const config = this.templates[format];
                if (!config) return;
                
                // Cập nhật số trang UI
                const cap = PrintEngine.capacityMap[format] || 4;
                
                // Giải nén số lượng sản phẩm (Expand quantity)
                const printList = [];
                if (ProductController.products.length > 0) {
                    ProductController.products.forEach(p => {
                        const qty = p.quantity || 1;
                        for (let i = 0; i < qty; i++) printList.push(p);
                    });
                }
                
                const totalPages = printList.length > 0 ? Math.ceil(printList.length / cap) : 1;
                if (this.previewCurrentPage > totalPages) this.previewCurrentPage = totalPages;
                
                document.getElementById('preview-current-page').innerText = this.previewCurrentPage;
                document.getElementById('preview-total-pages').innerText = totalPages;
                
                // Tính khoảng sản phẩm cần lấy cho trang hiện tại
                const startIndex = (this.previewCurrentPage - 1) * cap;
                const endIndex = startIndex + cap;
                
                let productsToRender = [];
                if (printList.length > 0) {
                    productsToRender = printList.slice(startIndex, endIndex);
                } else {
                    // Dữ liệu mẫu nếu bảng trống
                    const dummyCount = format === 'TRON' ? 8 : (format === 'A8' ? 15 : 4);
                    for(let i=0; i<dummyCount; i++){
                        productsToRender.push({
                            name: "SẢN PHẨM MẪU AVAKIDS " + (i+1),
                            price: "250.000 Đ",
                            originalPrice: format === 'GIAMNGAY' ? "GIẢM SỐC" : "450.000 Đ",
                            promo: "MUA 2 TẶNG 1 ĐỒ CHƠI",
                            date: "AVAKIDS"
                        });
                    }
                }
                
                // TẠO LƯỚI GRID ĐỘC LẬP CHO LIVE PREVIEW ĐỂ NẰM LỌT KHUNG A4 KHÔNG CẦN THANH TRƯỢT
                previewContainer.className = "w-full h-full grid justify-center content-start";
                previewContainer.style.padding = "4mm 0";
                
                if (format === 'NGANG' || format === 'GIAMNGAY') {
                    previewContainer.style.gridTemplateColumns = "120mm";
                    previewContainer.style.gap = "5mm";
                } else if (format === 'A6') {
                    previewContainer.style.gridTemplateColumns = "105mm 105mm";
                    previewContainer.style.gap = "3mm 0mm";
                } else if (format === 'TRON') {
                    previewContainer.style.gridTemplateColumns = "70mm 70mm";
                    previewContainer.style.gap = "2mm 8mm";
                } else if (format === 'A8') {
                    previewContainer.style.gridTemplateColumns = "52mm 52mm 52mm";
                    previewContainer.style.gap = "4mm";
                }
                
                // Tự động tính tỷ lệ thu nhỏ để toàn bộ tờ A4 (210x297mm) nằm lọt hoàn toàn trong khung preview (co giãn theo cột trái)
                const viewport = document.getElementById('realtime-preview-viewport');
                const scaleBox = document.getElementById('realtime-preview-scale-box');
                const paperW = 210 * MM_TO_PX;
                const paperH = 297 * MM_TO_PX;
                const availW = (viewport && viewport.clientWidth > 40) ? (viewport.clientWidth - 24) : 280;
                const availH = (viewport && viewport.clientHeight > 40) ? (viewport.clientHeight - 28) : 340;
                const fitScale = Math.max(0.18, Math.min(availW / paperW, availH / paperH, 0.92));

                paper.style.transformOrigin = 'top left';
                paper.style.transform = `scale(${fitScale})`;
                if (scaleBox) {
                    scaleBox.style.width = `${Math.round(paperW * fitScale)}px`;
                    scaleBox.style.height = `${Math.round(paperH * fitScale)}px`;
                }
                
                let htmlStr = "";
                productsToRender.forEach(p => {
                    htmlStr += this.renderPopupHTML(p, config, true, format); // isPrintView = true để tắt contenteditable
                });
                
                previewContainer.innerHTML = htmlStr;
                
                // XÓA MỌI MARGIN/FLOAT KHÔNG CẦN THIẾT Ở LIVE PREVIEW (CHỈ ĐỂ GRID LÀM VIỆC)
                const cards = previewContainer.querySelectorAll('.popup-card');
                cards.forEach(c => {
                    c.style.float = 'none';
                    c.style.margin = '0';
                    c.style.position = 'relative'; // Bắt buộc
                });
                
                // Chạy autofit cho chữ trên màn hình Live
                setTimeout(() => { TemplateEngine.autoScaleTextToFitNode(previewContainer); }, 50);
                feather.replace();
                if (window.SvgPopupStudio) SvgPopupStudio.syncFromProducts();
            },
            
            autoScaleTextToFitNode: function(node) {
                if (!node) return;
                const fitAll = () => {
                    const textContainers = node.querySelectorAll('.autofit-text');
                    textContainers.forEach(container => {
                        const span = container.querySelector('span');
                        if (!span) return;
                        const initSz = parseFloat(container.dataset.initFontSize || window.getComputedStyle(container).fontSize) || 12;
                        container.dataset.initFontSize = String(initSz);
                        let currentFontSize = initSz;
                        container.style.fontSize = currentFontSize + 'px';
                        const minFontSize = 5;
                        const maxH = container.clientHeight + 1;
                        const maxW = container.clientWidth + 1;
                        while ((span.offsetHeight > maxH || span.scrollHeight > maxH || span.scrollWidth > maxW) && currentFontSize > minFontSize) {
                            currentFontSize -= 0.5;
                            container.style.fontSize = currentFontSize + 'px';
                        }
                    });
                };
                fitAll();
                if (document.fonts && document.fonts.ready) {
                    document.fonts.ready.then(fitAll).catch(() => {});
                }
            },
            
            init() {
                // ÉP TRÌNH DUYỆT XÓA SẠCH CACHE ĐỂ NHẬN CONFIG 70X70 CHUẨN
                localStorage.removeItem('draft_tpl_TRON');
                localStorage.removeItem('custom_default_TRON');
                this.templates = JSON.parse(JSON.stringify(this.defaultTemplates));
                
                // Mặc định luôn tải mẫu Bát Giác để user thấy ngay sự thay đổi 70x70
                setTimeout(() => {
                    this.setUserFormat('TRON');
                }, 100);
            },

            async fetchTemplatesOnline() {
                if (!supabaseClient) return;
                try {
                    const { data, error } = await supabaseClient.from("popup_templates").select("id, config");
                    if (error) throw error;
                    
                    // Nếu gọi data không bị lỗi (kể cả bảng chưa có dữ liệu - length = 0), thì xem như đã kết nối Trực Tuyến!
                    const statusBadge = document.getElementById("supabase-status-badge");
                    if (statusBadge) {
                        statusBadge.innerText = "Dữ liệu: đã kết nối";
                        statusBadge.className = "inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200";
                    }

                    if (data && data.length > 0) {
                        let dedicatedReceiptCfg = null;
                        let fallbackReceiptCfg = null;
                        data.forEach(row => {
                            if (row.id === 'RECEIPT_FORM_V1' && row.config) {
                                dedicatedReceiptCfg = row.config;
                            } else if (this.templates[row.id] && row.config) {
                                if (row.config._receiptFormV1) {
                                    fallbackReceiptCfg = row.config._receiptFormV1;
                                }
                                let cnf = row.config;
                                // Rào chắn vĩnh viễn bảo vệ TRON không bao giờ to hơn 70mm dù trên cloud có sai
                                if (row.id === 'TRON' && (cnf.widthMm > 70 || cnf.heightMm > 70)) {
                                    cnf.widthMm = 70;
                                    cnf.heightMm = 70;
                                }
                                this.templates[row.id] = cnf;
                            }
                        });
                        const receiptCfg = dedicatedReceiptCfg || fallbackReceiptCfg;
                        if (receiptCfg && typeof OrderReceiptDesigner !== 'undefined') {
                            OrderReceiptDesigner.setOnlineTemplate(receiptCfg);
                        }
                    }
                } catch(err) {
                    console.warn("Lỗi Supabase:", err.message);
                    const statusBadge = document.getElementById("supabase-status-badge");
                    if (statusBadge) {
                        statusBadge.innerText = "Supabase Lỗi: " + err.message;
                        statusBadge.className = "inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80";
                    }
                }
            },

            setUserFormat: function(format) {
                this.activeFormat = format;
                ['A8', 'A6', 'NGANG', 'GIAMNGAY', 'TRON'].forEach(f => {
                    const btn = document.getElementById('u-tab-' + f);
                    if (btn) {
                        if (f === format) {
                            btn.classList.add('active');
                        } else {
                            btn.classList.remove('active');
                        }
                    }
                });
                
                const previewNames = {
                    'A8': 'A8 nhỏ',
                    'A6': 'A6 chuẩn',
                    'NGANG': 'Ngang',
                    'GIAMNGAY': 'Giảm ngay',
                    'TRON': 'Bát giác'
                };
                
                const nameEl = document.getElementById('preview-template-name');
                if (nameEl) nameEl.innerText = previewNames[format];

                const capBadge = document.getElementById('preview-capacity-badge');
                if (capBadge && typeof PrintEngine !== 'undefined') {
                    const cap = PrintEngine.capacityMap[format] || 4;
                    capBadge.innerText = `${cap} tem/A4`;
                }

                const specMap = {
                    'A8': { title: 'Mẫu A8 (Khổ dọc nhỏ)', cap: '15 tem / trang A4' },
                    'A6': { title: 'Mẫu A6 (Khổ dọc chuẩn)', cap: '4 tem / trang A4' },
                    'NGANG': { title: 'Mẫu Ngang (Khổ ngang)', cap: '4 tem / trang A4' },
                    'GIAMNGAY': { title: 'Mẫu Giảm ngay (Nhãn nổi bật)', cap: '4 tem / trang A4' },
                    'TRON': { title: 'Mẫu Bát giác (Hình 8 cạnh)', cap: '8 tem / trang A4' }
                };
                const spec = specMap[format];
                if (spec) {
                    const st = document.getElementById('ava-spec-title');
                    const sc = document.getElementById('ava-spec-capacity');
                    if (st) st.textContent = spec.title;
                    if (sc) sc.textContent = spec.cap;
                }
                
                const lblOrigPrice = document.getElementById('manual-lbl-orig-price');
                const inputOrigPrice = document.getElementById('manual-original-price');
                const thOrigPrice = document.getElementById('th-orig-price');
                if (lblOrigPrice && inputOrigPrice) {
                    if (format === 'GIAMNGAY') {
                        lblOrigPrice.innerHTML = 'Nhãn dán <span class="text-slate-400 font-normal">(VD: GIẢM NGAY)</span>';
                        inputOrigPrice.placeholder = "Nhập GIẢM NGAY, GIẢM SỐC...";
                        if(thOrigPrice) thOrigPrice.innerText = "Giá gốc / Nhãn dán";
                    } else {
                        lblOrigPrice.innerHTML = 'Giá gốc <span class="text-slate-400 font-normal">(trống nếu ko có)</span>';
                        inputOrigPrice.placeholder = "VD: 450.000";
                        if(thOrigPrice) thOrigPrice.innerText = "Giá gốc";
                    }
                }
                
                this.previewCurrentPage = 1;
                this.updateLivePreview();
            },

            // KHU VỰC 1: DÙNG CHO MÀN HÌNH IN (CÓ AUTOFIT, KHÔNG EVENT)
            renderPopupHTML(product, tplConfig, isPrintView = false, explicitFormat = null) {
                const isOctagon = tplConfig.isOctagon;
                const userFont = this.userTempMods.fontFamily;
                const saleNum = Utils.parseNumericPrice(product.price);

                let layersHTML = "";
                tplConfig.layers.forEach(layer => {
                    if (!layer.isVisible) return;

                    const formatLegacyPrice = (val) => {
                        let s = String(val || '').trim();
                        if (!s) return '';
                        if (/[0-9]/.test(s)) {
                            if (/\s*[đĐ]\s*$/i.test(s)) {
                                s = s.replace(/\s*[đĐ]\s*$/i, 'Đ');
                            } else if (/^[\d.,\s]+$/.test(s)) {
                                s = s + 'Đ';
                            }
                        }
                        return s;
                    };
                    let content = layer.text;
                    if (layer.id === 'price') {
                        content = formatLegacyPrice(product.price);
                    } else if (layer.id === 'orig_price') {
                        if (!product.originalPrice || String(product.originalPrice).trim() === "") {
                            content = formatLegacyPrice(layer.text);
                        } else {
                            content = formatLegacyPrice(product.originalPrice);
                        }
                    } else if (layer.id === 'prod_box') {
                        content = product.name;
                    } else if (layer.id === 'promo') {
                        let pTxt = String(product.promo || "").trim();
                        if (pTxt && window.AvakidsPrintHelper && typeof window.AvakidsPrintHelper.compactPromoText === 'function') {
                            pTxt = window.AvakidsPrintHelper.compactPromoText(pTxt);
                        }
                        content = pTxt;
                    } else if (layer.id === 'date_box') {
                        content = product.date || `AVAKIDS`;
                    }

                    if (!content) return; 

                    const rawContentStr = String(content);
                    content = Utils.escapeHTML(rawContentStr);

                    const baseModernFont = (layer.id === 'price' || layer.id === 'orig_price') ? "'Lexend', 'Be Vietnam Pro', sans-serif" : "'Be Vietnam Pro', 'Lexend', sans-serif";
                    const finalFont = userFont || baseModernFont;
                    const borderStyle = layer.hasBorder ? 'border: 2px solid #000; padding: 1px 4px;' : '';
                    let shouldStrike = layer.isStrike;
                    if (layer.id === 'orig_price') {
                        const origNum = Utils.parseNumericPrice(rawContentStr);
                        shouldStrike = origNum !== null && origNum > 0 && (saleNum === null || origNum > saleNum);
                    }

                    let boxY = Number(layer.y || 0);
                    let boxH = Number(layer.h || 6);
                    if (layer.id === 'promo' && !isOctagon) {
                        const priceL = (tplConfig.layers || []).find(l => l.id === 'price' && l.isVisible);
                        const prodL = (tplConfig.layers || []).find(l => l.id === 'prod_box' && l.isVisible);
                        const minTop = priceL ? (Number(priceL.y || 0) + Number(priceL.h || 0) + 1.0) : boxY;
                        const maxBot = prodL ? (Number(prodL.y || 0) - 1.0) : (Number(tplConfig.heightMm || 60) - 2);
                        if (boxY < minTop) boxY = minTop;
                        if (boxY + boxH > maxBot) boxH = Math.max(4.5, maxBot - boxY);
                    }
                    layersHTML += `
                        <div class="layer-uppercase autofit-text" style="
                            position: absolute;
                            box-sizing: border-box;
                            left: ${layer.x}mm;
                            top: ${boxY}mm;
                            width: ${layer.w}mm;
                            height: ${boxH}mm;
                            font-family: ${finalFont};
                            font-size: ${layer.fontSize}px;
                            font-weight: ${layer.fontWeight};
                            text-align: ${layer.textAlign};
                            color: ${layer.color};
                            line-height: 1.15;
                            display: flex;
                            align-items: center;
                            justify-content: ${layer.textAlign === 'center' ? 'center' : (layer.textAlign === 'right' ? 'flex-end' : 'flex-start')};
                            overflow: hidden;
                            word-break: break-word;
                            ${borderStyle}
                        ">
                            <span ${isPrintView ? '' : 'contenteditable="true"'} style="outline: none; cursor: text; display: inline-block; width: 100%; pointer-events: ${isPrintView ? 'none' : 'auto'}; 
                            ${shouldStrike ? `text-decoration: line-through !important; text-decoration-thickness: 3px !important; text-decoration-color: #000000 !important; -webkit-text-decoration-color: #000000 !important;` : 'text-decoration: none !important;'}">${content}</span>
                        </div>
                    `;
                });

                if (isOctagon) {
                    const fixSize = 70; // Ép cứng kích thước 70 để không bị dữ liệu cũ (95) từ Supabase làm loạn
                    return `
                        <div class="popup-card card-tron" style="position: relative; width: ${fixSize}mm !important; height: ${fixSize}mm !important; min-width: ${fixSize}mm !important; max-width: ${fixSize}mm !important; min-height: ${fixSize}mm !important; max-height: ${fixSize}mm !important; background: transparent; border: none; overflow: hidden; margin: 0;">
                            <img src="images/lucgiac.jpg" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: contain; mix-blend-mode: multiply; pointer-events: none;" alt="Nền Bát Giác">
                            ${layersHTML}
                        </div>
                    `;
                }

                return `
                    <div class="popup-card card-${(explicitFormat || this.activeFormat).toLowerCase()}" style="
                        position: relative;
                        width: ${tplConfig.widthMm}mm !important; 
                        height: ${tplConfig.heightMm}mm !important;
                        min-width: ${tplConfig.widthMm}mm !important; 
                        max-width: ${tplConfig.widthMm}mm !important;
                        min-height: ${tplConfig.heightMm}mm !important; 
                        max-height: ${tplConfig.heightMm}mm !important;
                        background: transparent;
                        border: ${tplConfig.borderWidth}px solid #000;
                        margin: 0;
                    ">
                        ${layersHTML}
                    </div>
                `;
            }
        };

        const VisualDesigner = {
            currentFormat: 'A8',
            currentConfig: null,
            activeLayerId: null,
            zoom: 1.0,
            undoStack: [],
            redoStack: [],

            init() {
                this.loadConfigForFormat('A8');
                
                const stage = document.getElementById("visual-canvas-stage");
                if (stage) {
                    stage.onmousedown = () => {
                        if (this.activeLayerId !== null) {
                            this.activeLayerId = null;
                            this.renderLayersList();
                            this.updateInspectorUI();
                            document.querySelectorAll('.editor-canvas-stage > div').forEach(d => d.classList.remove('editor-layer-selected'));
                        }
                    };
                }
            },

            switchEditingFormat(format) {
                this.currentFormat = format;
                ['A8', 'A6', 'NGANG', 'GIAMNGAY', 'TRON'].forEach(f => {
                    const btn = document.getElementById('adm-btn-' + f);
                    if (btn) {
                        if (f === format) {
                            btn.classList.add('active');
                        } else {
                            btn.classList.remove('active');
                        }
                    }
                });
                this.loadConfigForFormat(format);
            },

            loadConfigForFormat(format) {
                this.currentConfig = JSON.parse(JSON.stringify(TemplateEngine.templates[format]));
                this.undoStack = [];
                this.redoStack = [];
                this.activeLayerId = this.currentConfig.layers[0]?.id || null;
                this.renderLayersList();
                this.renderCanvas(); // Render canvas for design
                this.updateInspectorUI();
                document.getElementById("canvas-physical-spec").innerText = `${this.currentConfig.widthMm} x ${this.currentConfig.heightMm} mm`;
            },

            recordSnapshot() {
                this.undoStack.push(JSON.stringify(this.currentConfig));
                if (this.undoStack.length > 25) this.undoStack.shift();
                this.redoStack = [];
            },

            undo() {
                if (this.undoStack.length === 0) return;
                this.redoStack.push(JSON.stringify(this.currentConfig));
                this.currentConfig = JSON.parse(this.undoStack.pop());
                this.renderLayersList();
                this.renderCanvas();
                this.updateInspectorUI();
            },

            redo() {
                if (this.redoStack.length === 0) return;
                this.undoStack.push(JSON.stringify(this.currentConfig));
                this.currentConfig = JSON.parse(this.redoStack.pop());
                this.renderLayersList();
                this.renderCanvas();
                this.updateInspectorUI();
            },

            setZoom(val) {
                this.zoom = val;
                const stage = document.getElementById("visual-canvas-stage");
                if (stage) stage.style.transform = `scale(${val})`;
                document.querySelectorAll('#canvas-zoom-controls .zoom-btn').forEach(btn => {
                    const btnZoom = parseFloat(btn.getAttribute('data-zoom'));
                    const isActive = Math.abs(btnZoom - val) < 0.01;
                    btn.className = isActive
                        ? 'zoom-btn px-2.5 py-1 text-xs font-bold text-ava-pink bg-white shadow-sm rounded-md transition'
                        : 'zoom-btn px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-white hover:shadow-sm rounded-md transition';
                });
            },
            
            // FIX P1: NÚT CĂN GIỮA THÔNG MINH
            alignActiveLayer(alignment) {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                if (!layer) return;
                this.recordSnapshot();
                
                if (alignment === 'center-x') {
                    layer.x = Math.round((this.currentConfig.widthMm - layer.w) / 2 * 10) / 10;
                } else if (alignment === 'center-y') {
                    layer.y = Math.round((this.currentConfig.heightMm - layer.h) / 2 * 10) / 10;
                }
                
                // Trực tiếp gán lại qua DOM cho mượt, hoặc re-render
                this.renderCanvas();
                this.updateInspectorUI();
            },

            renderLayersList() {
                const container = document.getElementById("layer-list-container");
                container.innerHTML = "";

                this.currentConfig.layers.forEach((layer) => {
                    const isSelected = layer.id === this.activeLayerId;
                    const item = document.createElement("div");
                    item.className = `p-2 rounded-lg flex items-center justify-between text-xs cursor-pointer border ${isSelected ? 'bg-ava-light border-ava-pink shadow-sm' : 'bg-white border-transparent hover:border-[#E9E9EF]'}`;
                    item.onclick = () => {
                        this.activeLayerId = layer.id;
                        this.renderLayersList();
                        
                        // Optimize: Chỉ add class cho Canvas thay vì re-render toàn bộ
                        document.querySelectorAll('.editor-canvas-stage > div').forEach(d => {
                            if (d.getAttribute('data-id') === layer.id) {
                                d.classList.add('editor-layer-selected');
                            } else {
                                d.classList.remove('editor-layer-selected');
                            }
                        });
                        
                        this.updateInspectorUI();
                    };

                    item.innerHTML = `
                        <div class="flex items-center gap-2 truncate">
                            <span class="text-slate-400 font-mono text-[10px] w-12 truncate" title="${layer.id}">${layer.id}</span>
                            <span class="truncate font-semibold ${isSelected ? 'text-ava-dark' : 'text-slate-700'}">${layer.name}</span>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <span class="text-[10px] px-1.5 py-0.5 rounded ${layer.isVisible ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}">${layer.isVisible ? 'Hiện' : 'Ẩn'}</span>
                            ${layer.isLocked ? '<i data-feather="lock" class="w-3 h-3 text-amber-500"></i>' : ''}
                        </div>
                    `;
                    container.appendChild(item);
                });
                feather.replace();
                if (window.SvgPopupStudio) SvgPopupStudio.syncFromProducts();
            },

            // KHU VỰC 2: DÙNG CHO MÀN HÌNH ADMIN THIẾT KẾ (CÓ EVENT KÉO THẢ MƯỢT MÀ)
            renderCanvas() {
                const stage = document.getElementById("visual-canvas-stage");
                stage.innerHTML = "";

                const wPx = this.currentConfig.widthMm * MM_TO_PX;
                const hPx = this.currentConfig.heightMm * MM_TO_PX;
                stage.style.width = `${wPx}px`;
                stage.style.height = `${hPx}px`;
                stage.style.border = `${this.currentConfig.borderWidth}px solid #000`;

                stage.style.clipPath = "none";
                if (this.currentConfig.isOctagon) {
                    stage.style.background = "transparent";
                    stage.style.border = "none";
                    
                    const bgImg = document.createElement("img");
                    bgImg.src = "images/lucgiac.jpg";
                    bgImg.style.position = "absolute";
                    bgImg.style.top = "0";
                    bgImg.style.left = "0";
                    bgImg.style.width = "100%";
                    bgImg.style.height = "100%";
                    bgImg.style.objectFit = "contain";
                    bgImg.style.pointerEvents = "none";
                    stage.appendChild(bgImg);
                }

                this.currentConfig.layers.forEach(layer => {
                    if (!layer.isVisible) return;

                    const lDiv = document.createElement("div");
                    const isSelected = layer.id === this.activeLayerId;
                    
                    lDiv.setAttribute('data-id', layer.id); // For selection binding

                    const leftPx = layer.x * MM_TO_PX;
                    const topPx = layer.y * MM_TO_PX;
                    const widthPx = layer.w * MM_TO_PX;
                    const heightPx = layer.h * MM_TO_PX;

                    lDiv.style.position = "absolute";
                    lDiv.style.left = `${leftPx}px`;
                    lDiv.style.top = `${topPx}px`;
                    lDiv.style.width = `${widthPx}px`;
                    lDiv.style.height = `${heightPx}px`;
                    lDiv.style.fontFamily = layer.fontFamily;
                    lDiv.style.fontSize = `${layer.fontSize}px`;
                    lDiv.style.fontWeight = layer.fontWeight;
                    lDiv.style.textAlign = layer.textAlign;
                    lDiv.style.color = layer.color;
                    lDiv.style.display = "flex";
                    lDiv.style.alignItems = "center";
                    lDiv.style.justifyContent = layer.textAlign === 'center' ? 'center' : (layer.textAlign === 'right' ? 'flex-end' : 'flex-start');
                    lDiv.style.overflow = "hidden";
                    lDiv.style.userSelect = "none";
                    lDiv.style.lineHeight = "1.15";
                    if (layer.hasBorder) lDiv.style.border = "2px solid #000";

                    lDiv.className = `${isSelected ? 'editor-layer-selected' : ''} ${layer.isLocked ? 'editor-layer-locked' : ''} layer-uppercase`;

                    const strikeClass = layer.isStrike ? 'price-strike-line' : '';
                    
                    // FIX P0: pointer-events: none MẶC ĐỊNH ĐỂ CHO PHÉP KÉO THẢ MƯỢT TỪ lDiv
                    lDiv.innerHTML = `<span class="${strikeClass}" style="outline: none; display: inline-block; width: 100%; pointer-events: none;">${Utils.escapeHTML(layer.text)}</span>`;

                    const span = lDiv.querySelector('span');

                    // FIX P0: NHẤP ĐÚP CHUỘT (DOUBLE CLICK) MỚI CHO PHÉP SỬA CHỮ
                    lDiv.ondblclick = (e) => {
                        e.stopPropagation();
                        if (layer.isLocked) return;
                        
                        lDiv.classList.add('editing-mode');
                        span.setAttribute("contenteditable", "true");
                        span.style.pointerEvents = 'auto'; // Mở khóa thẻ span để nhận text
                        span.style.cursor = 'text';
                        span.focus();
                        
                        // Tự động bôi đen toàn bộ chữ khi click vào
                        const range = document.createRange();
                        range.selectNodeContents(span);
                        const sel = window.getSelection();
                        sel.removeAllRanges();
                        sel.addRange(range);
                    };

                    // Khi người dùng click ra ngoài (Blur) -> Khóa lại về trạng thái Kéo Thả
                    span.onblur = () => {
                        lDiv.classList.remove('editing-mode');
                        span.removeAttribute("contenteditable");
                        span.style.pointerEvents = 'none'; // Khóa thẻ span lại
                        span.style.cursor = 'move';
                        
                        // Lưu dữ liệu vào config
                        layer.text = span.innerText;
                        this.updateInspectorUI();
                    };

                    // Đồng bộ live text lúc đang gõ (nếu cần)
                    span.oninput = () => {
                        layer.text = span.innerText;
                        const propText = document.getElementById("prop-text-content");
                        if (propText) propText.value = span.innerText;
                    };

                    // XỬ LÝ SỰ KIỆN KÉO THẢ TRÊN LỚP BỌC BÊN NGOÀI
                    lDiv.onmousedown = (e) => {
                        // Nếu đang ở chế độ gõ chữ thì dừng lệnh kéo thả
                        if (lDiv.classList.contains('editing-mode')) {
                            e.stopPropagation();
                            return; 
                        }
                        
                        e.stopPropagation();
                        
                        // Xử lý chọn (select) đối tượng mượt mà không re-render Canvas
                        const isChangingSelection = this.activeLayerId !== layer.id;
                        this.activeLayerId = layer.id;
                        this.renderLayersList();
                        this.updateInspectorUI();

                        if (isChangingSelection) {
                            document.querySelectorAll('.editor-canvas-stage > div').forEach(d => d.classList.remove('editor-layer-selected'));
                            lDiv.classList.add('editor-layer-selected');
                        }

                        if (layer.isLocked) return;

                        this.recordSnapshot();
                        
                        let lastMouseX = e.clientX;
                        let lastMouseY = e.clientY;

                        // FIX: Tính delta chia cho zoom để kéo chuẩn xác khi zoom 150%
                        const onMouseMove = (moveEvt) => {
                            const deltaXmm = (moveEvt.clientX - lastMouseX) / (MM_TO_PX * this.zoom);
                            const deltaYmm = (moveEvt.clientY - lastMouseY) / (MM_TO_PX * this.zoom);

                            lastMouseX = moveEvt.clientX;
                            lastMouseY = moveEvt.clientY;

                            let newX = Math.round((layer.x + deltaXmm) * 10) / 10;
                            let newY = Math.round((layer.y + deltaYmm) * 10) / 10;

                            // Chặn không cho kéo văng ra ngoài khung tem
                            newX = Math.max(0, Math.min(newX, this.currentConfig.widthMm - layer.w));
                            newY = Math.max(0, Math.min(newY, this.currentConfig.heightMm - layer.h));

                            layer.x = newX;
                            layer.y = newY;
                            
                            // Cập nhật DOM trực tiếp (KHÔNG RE-RENDER MẢNG) -> Đảm bảo siêu mượt
                            lDiv.style.left = `${layer.x * MM_TO_PX}px`;
                            lDiv.style.top = `${layer.y * MM_TO_PX}px`;
                            
                            // Cập nhật cột thuộc tính Real-time
                            this.updateInspectorGeometryInputs();
                        };

                        const onMouseUp = () => {
                            window.removeEventListener("mousemove", onMouseMove);
                            window.removeEventListener("mouseup", onMouseUp);
                        };

                        window.addEventListener("mousemove", onMouseMove);
                        window.addEventListener("mouseup", onMouseUp);
                    };

                    stage.appendChild(lDiv);
                });
            },

            updateInspectorUI() {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                // Fix lỗi: Khi không chọn layer nào thì làm rỗng các ô input
                if (!layer) {
                    document.getElementById("prop-layer-title").innerText = `Thuộc tính`;
                    document.getElementById("prop-text-content").value = "";
                    document.getElementById("prop-x").value = "";
                    document.getElementById("prop-y").value = "";
                    document.getElementById("prop-w").value = "";
                    document.getElementById("prop-h").value = "";
                    return;
                }

                document.getElementById("prop-layer-title").innerText = `Cấu hình: ${layer.name}`;
                document.getElementById("prop-text-content").value = layer.text;
                document.getElementById("prop-layer-lock").checked = !!layer.isLocked;
                document.getElementById("prop-layer-visible").checked = !!layer.isVisible;
                document.getElementById("prop-font-family").value = layer.fontFamily;
                document.getElementById("prop-font-size").value = layer.fontSize;
                document.getElementById("prop-font-weight").value = layer.fontWeight;
                document.getElementById("prop-text-align").value = layer.textAlign;
                // FIX VẤN ĐỀ CHẾT JS: Trả lại id prop-strikethrough đã được tái sinh ở HTML
                const strikeEl = document.getElementById("prop-strikethrough");
                if (strikeEl) strikeEl.value = layer.isStrike ? 'yes' : 'no';
                
                const colorInput = document.getElementById("prop-color");
                if (colorInput) colorInput.value = layer.color || "#000000";

                this.updateInspectorGeometryInputs();
            },

            updateInspectorGeometryInputs() {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                if (!layer) return;
                // FIX VẤN ĐỀ 1: Đồng bộ dữ liệu số vào ô input
                document.getElementById("prop-x").value = layer.x;
                document.getElementById("prop-y").value = layer.y;
                document.getElementById("prop-w").value = layer.w;
                document.getElementById("prop-h").value = layer.h;
            },

            updateActiveText(val) {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                if (layer) {
                    this.recordSnapshot();
                    layer.text = val;
                    this.renderCanvas(); // Cần render lại để thấy chữ thay đổi
                }
            },

            updateActiveGeometry(prop, val) {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                if (layer) {
                    this.recordSnapshot();
                    layer[prop] = val;
                    this.renderCanvas(); // Cần render lại để đổi kích thước khung bọc
                }
            },

            updateActiveStyle(prop, val) {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                if (layer) {
                    this.recordSnapshot();
                    
                    // Phục vụ gạch ngang dropdown Admin
                    if (prop === 'isStrike' && val === true) {
                        layer.isStrike = true;
                        if (!layer.strikeThickness) layer.strikeThickness = '2px';
                        if (!layer.strikeColor) layer.strikeColor = '#000000';
                    } else if (prop === 'isStrike' && val === false) {
                        layer.isStrike = false;
                    } else {
                        layer[prop] = val;
                    }
                    
                    this.renderCanvas(); 
                    if (prop === 'isStrike') this.updateInspectorUI();
                    
                    if (prop === 'strikeThickness' || prop === 'strikeColor' || prop === 'isStrike' || prop === 'color') {
                        TemplateEngine.templates[this.currentFormat] = this.currentConfig;
                        if(document.getElementById('realtime-preview-content')) {
                            TemplateEngine.updateLivePreview();
                        }
                    }
                }
            },



            toggleActiveLock(isLocked) {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                if (layer) {
                    layer.isLocked = isLocked;
                    this.renderLayersList();
                    this.renderCanvas();
                }
            },

            toggleActiveVisibility(isVisible) {
                const layer = this.currentConfig.layers.find(l => l.id === this.activeLayerId);
                if (layer) {
                    layer.isVisible = isVisible;
                    this.renderLayersList();
                    this.renderCanvas();
                }
            },

            setAsDefault() {
                if (confirm(`Lưu cấu hình hiện tại làm mốc mặc định mới cho mẫu ${this.currentFormat}?
(Sau này bấm Khôi phục gốc sẽ quay về mốc này)`)) {
                    TemplateEngine.customDefaultTemplates = TemplateEngine.customDefaultTemplates || {};
                    TemplateEngine.customDefaultTemplates[this.currentFormat] = JSON.parse(JSON.stringify(this.currentConfig));
                    localStorage.setItem(`custom_default_${this.currentFormat}`, JSON.stringify(this.currentConfig));
                    Utils.showToast("Đã lưu mốc mặc định thành công!");
                }
            },
            
            resetToDefault() {
                if (confirm(`Khôi phục mẫu ${this.currentFormat} về mốc nguyên bản?`)) {
                    this.recordSnapshot();
                    let baseConfig = TemplateEngine.defaultTemplates[this.currentFormat];
                    
                    // Nếu user có lưu mốc riêng trong LocalStorage thì ưu tiên dùng nó
                    const savedCustom = localStorage.getItem(`custom_default_${this.currentFormat}`);
                    if (savedCustom) {
                        baseConfig = JSON.parse(savedCustom);
                    } else if (TemplateEngine.customDefaultTemplates && TemplateEngine.customDefaultTemplates[this.currentFormat]) {
                        baseConfig = TemplateEngine.customDefaultTemplates[this.currentFormat];
                    }
                    
                    this.currentConfig = JSON.parse(JSON.stringify(baseConfig));
                    this.activeLayerId = this.currentConfig.layers[0]?.id || null;
                    this.renderLayersList();
                    this.renderCanvas();
                    this.updateInspectorUI();
                    Utils.showToast("Đã khôi phục cài đặt gốc!");
                }
            },

            saveDraft() {
                TemplateEngine.templates[this.currentFormat] = JSON.parse(JSON.stringify(this.currentConfig));
                localStorage.setItem(`draft_tpl_${this.currentFormat}`, JSON.stringify(this.currentConfig));
                Utils.showToast(`Đã lưu nháp mẫu ${this.currentFormat}!`);
            },

            async publishOnline() {
                if (!supabaseClient || !AuthManager.user) {
                    alert("Yêu cầu đăng nhập tài khoản Admin Supabase để xuất bản online!");
                    return;
                }

                try {
                    const payload = {
                        id: this.currentFormat,
                        name: this.currentConfig.name || `Mẫu ${this.currentFormat}`,
                        config: this.currentConfig,
                        updated_at: new Date().toISOString(),
                        updated_by: AuthManager.user.id
                    };

                    const { error } = await supabaseClient.from("popup_templates").upsert(payload);
                    if (error) throw error;

                    TemplateEngine.templates[this.currentFormat] = JSON.parse(JSON.stringify(this.currentConfig));
                    alert(`Xuất bản online thành công mẫu ${this.currentFormat}! Tất cả người dùng sẽ nhận cấu hình mới này.`);
                } catch(err) {
                    alert("Lỗi xuất bản: " + err.message);
                }
            }
        };

