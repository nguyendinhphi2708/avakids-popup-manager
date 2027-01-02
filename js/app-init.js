        const App = {
            async init() {
                TemplateEngine.init();
                await DBManager.init();
                await TemplateEngine.fetchTemplatesOnline();
                await ProductController.loadProducts();
                await AuthManager.checkSession();
                ImageBatchMatcher.init();
                HomeCommsManager.init();
                OrderReceiptDesigner.init();
                OrderManager.init();
                this.bindEvents();
                
            },
            bindEvents() {
                const manualTab = document.getElementById('manual-input-tab');
                if(manualTab) {
                    manualTab.addEventListener('keypress', function(e) {
                        if (e.key === 'Enter') {
                            ProductController.addManualProduct();
                        }
                    });
                }
                const loginBox = document.getElementById('admin-login-box');
                if (loginBox) {
                    loginBox.addEventListener('keypress', function(e) {
                        if (e.key === 'Enter') {
                            AuthManager.login();
                        }
                    });
                }
                window.addEventListener('resize', () => {
                    TemplateEngine.updateLivePreview();
                    ProductController.resizeAllTextareas();
                });
                if (document.fonts && document.fonts.ready) {
                    document.fonts.ready.then(() => ProductController.resizeAllTextareas());
                }
                if (typeof ResizeObserver !== 'undefined') {
                    let resizeRaf = null;
                    const scheduleRefit = () => {
                        if (resizeRaf) cancelAnimationFrame(resizeRaf);
                        resizeRaf = requestAnimationFrame(() => TemplateEngine.updateLivePreview());
                    };
                    const ro = new ResizeObserver(scheduleRefit);
                    const topLeftCol = document.querySelector('#user-view .lg\\:col-span-8');
                    const previewVp = document.getElementById('realtime-preview-viewport');
                    if (topLeftCol) ro.observe(topLeftCol);
                    if (previewVp) ro.observe(previewVp);
                }
            },
            syncHeaderNavButtons(activeKey) {
                const homeBtn = document.getElementById('header-home-entry-btn');
                const commsBtn = document.getElementById('btn-open-launcher');
                const forecastBtn = document.getElementById('header-forecast-btn');
                const adminBtn = document.getElementById('header-admin-entry-btn');
                const onCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold bg-white text-[#e0086f] shadow-sm transition cursor-pointer';
                const offCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/30 transition cursor-pointer';
                const zaloOnCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-2 text-xs font-extrabold bg-white text-[#056b3c] ring-2 ring-emerald-300 shadow-sm transition cursor-pointer';
                const zaloOffCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-2 text-xs font-extrabold bg-gradient-to-r from-[#12a862] to-[#056b3c] hover:brightness-110 text-white border border-emerald-200/70 shadow-sm transition cursor-pointer';
                if (homeBtn) homeBtn.className = activeKey === 'user' ? onCls : offCls;
                if (commsBtn) commsBtn.className = activeKey === 'comms' ? zaloOnCls : zaloOffCls;
                const forecastOnCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold bg-white text-[#EA580C] ring-2 ring-orange-300 shadow-sm transition cursor-pointer';
                const forecastOffCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white border border-amber-200/80 shadow-sm transition cursor-pointer';
                if (forecastBtn) forecastBtn.className = activeKey === 'forecast' ? forecastOnCls : forecastOffCls;
                const promoBtn = document.getElementById('header-promo-popup-btn');
                const promoOnCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold bg-white text-amber-800 ring-2 ring-amber-300 shadow-sm transition cursor-pointer';
                const promoOffCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold bg-amber-300 hover:bg-amber-200 text-slate-950 border border-amber-200 shadow-sm transition cursor-pointer';
                if (promoBtn) promoBtn.className = activeKey === 'promo' ? promoOnCls : promoOffCls;
                const mobileBtn = document.getElementById('header-mobile-scan-btn');
                const mobileOnCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold bg-white text-indigo-700 ring-2 ring-indigo-300 shadow-sm transition cursor-pointer';
                const mobileOffCls = 'px-3.5 h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 text-white border border-indigo-200/80 shadow-sm transition cursor-pointer';
                if (mobileBtn) mobileBtn.className = activeKey === 'mobile-scan' ? mobileOnCls : mobileOffCls;
                if (adminBtn) adminBtn.className = activeKey === 'admin' ? onCls : offCls;
            },
            switchView(viewName) {
                const navKey = viewName === 'admin' ? 'admin' : (viewName === 'promo' ? 'promo' : (viewName === 'forecast' ? 'forecast' : (viewName === 'mobile-scan' ? 'mobile-scan' : (viewName === 'order' ? 'order' : (window.HomeCommsManager && HomeCommsManager.isOpen ? 'comms' : 'user')))));
                this.syncHeaderNavButtons(navKey);
                const userView = document.getElementById("user-view");
                const forecastView = document.getElementById("forecast-view");
                const mobileScanView = document.getElementById("mobile-scan-view");
                const orderView = document.getElementById("order-view");
                const adminView = document.getElementById("admin-view");
                if (forecastView) forecastView.classList.toggle("hidden", viewName !== 'forecast' && viewName !== 'promo');
                if (mobileScanView) mobileScanView.classList.toggle("hidden", viewName !== 'mobile-scan');
                const mainNavGroup = document.getElementById("header-main-nav-group");
                if (mainNavGroup) mainNavGroup.classList.toggle("hidden", viewName === 'mobile-scan');
                if (viewName !== 'mobile-scan' && typeof MobileScannerManager !== 'undefined') MobileScannerManager.stopCamera();
                const btnUser = document.getElementById("btn-view-user");
                const btnOrder = document.getElementById("btn-view-order");
                const btnAdmin = document.getElementById("btn-view-admin");

                if (viewName === 'user') {
                    userView.classList.remove("hidden");
                    if (orderView) orderView.classList.add("hidden");
                    adminView.classList.add("hidden");
                    
                    btnUser.classList.add('bg-white', 'text-ava-pink', 'shadow-sm');
                    btnUser.classList.remove('text-slate-500', 'hover:text-slate-800');
                    
                    btnAdmin.classList.add('text-slate-500', 'hover:text-slate-800');
                    btnAdmin.classList.remove('bg-white', 'text-ava-pink', 'shadow-sm');
                    if (btnOrder) btnOrder.classList.remove('ring-2', 'ring-emerald-300', 'ring-offset-1');

                    ProductController.resizeAllTextareas();
                    setTimeout(() => {
                        TemplateEngine.updateLivePreview();
                        ProductController.resizeAllTextareas();
                    }, 30);
                } else if (viewName === 'mobile-scan') {
                    userView.classList.add("hidden");
                    adminView.classList.add("hidden");
                    if (orderView) orderView.classList.add("hidden");
                    if (typeof MobileScannerManager !== 'undefined') MobileScannerManager.init();
                    if (typeof feather !== 'undefined') feather.replace();
                } else if (viewName === 'promo') {
                    userView.classList.add("hidden");
                    adminView.classList.add("hidden");
                    if (orderView) orderView.classList.add("hidden");
                    const bTitle = document.getElementById('goods-banner-title');
                    if (bTitle) bTitle.textContent = 'In Popup Khuyến Mãi';
                    if (typeof PublicGoodsManager !== 'undefined') PublicGoodsManager.switchSubTab('promo');
                    if (typeof feather !== 'undefined') feather.replace();
                } else if (viewName === 'forecast') {
                    userView.classList.add("hidden");
                    adminView.classList.add("hidden");
                    if (orderView) orderView.classList.add("hidden");
                    const bTitle = document.getElementById('goods-banner-title');
                    if (bTitle) bTitle.textContent = 'File Xin Dự Trù';
                    if (typeof PublicGoodsManager !== 'undefined') PublicGoodsManager.switchSubTab('forecast');
                    if (typeof feather !== 'undefined') feather.replace();
                } else if (viewName === 'order') {
                    userView.classList.add("hidden");
                    adminView.classList.add("hidden");
                    if (orderView) orderView.classList.remove("hidden");

                    btnUser.classList.add('text-slate-500', 'hover:text-slate-800');
                    btnUser.classList.remove('bg-white', 'text-ava-pink', 'shadow-sm');
                    btnAdmin.classList.add('text-slate-500', 'hover:text-slate-800');
                    btnAdmin.classList.remove('bg-white', 'text-ava-pink', 'shadow-sm');
                    if (btnOrder) btnOrder.classList.add('ring-2', 'ring-emerald-300', 'ring-offset-1');

                    if (typeof OrderManager !== 'undefined') OrderManager.onActivated();
                    if (typeof feather !== 'undefined') feather.replace();
                } else {
                    userView.classList.add("hidden");
                    if (orderView) orderView.classList.add("hidden");
                    adminView.classList.remove("hidden");
                    
                    btnAdmin.classList.add('bg-white', 'text-ava-pink', 'shadow-sm');
                    btnAdmin.classList.remove('text-slate-500', 'hover:text-slate-800');
                    
                    btnUser.classList.add('text-slate-500', 'hover:text-slate-800');
                    btnUser.classList.remove('bg-white', 'text-ava-pink', 'shadow-sm');
                    if (btnOrder) btnOrder.classList.remove('ring-2', 'ring-emerald-300', 'ring-offset-1');
                    
                    if (AuthManager.user) {
                        VisualDesigner.init();
                        OrderReceiptDesigner.init();
                        AdminSyncManager.init();
                        AdminDealTracker.init();
                        AdminTelegramManager.init();
                    }
                }
            }
        };

        window.App = App;

        window.addEventListener("DOMContentLoaded", () => {
            App.init();

            // Read-only DOM observers for header nav active tab & queue chip (no state or core logic changes)
            const syncHeaderNavState = () => {
                const userView = document.getElementById("user-view");
                const orderView = document.getElementById("order-view");
                const adminView = document.getElementById("admin-view");
                const commsWs = document.getElementById("home-comms-workspace");
                const commsAuto = document.getElementById("public-comms-auto-host");
                const btnUser = document.getElementById("btn-view-user");
                const btnComms = document.getElementById("u-tab-TRUYENTHONG");
                const btnOrder = document.getElementById("home-btn-create-order");
                const btnAdmin = document.getElementById("btn-view-admin");

                const isOrder = orderView && !orderView.classList.contains("hidden");
                const isAdmin = adminView && !adminView.classList.contains("hidden");
                const isUser = userView && !userView.classList.contains("hidden");
                const isComms = isUser && ((commsWs && !commsWs.classList.contains("hidden")) || (commsAuto && !commsAuto.classList.contains("hidden")));

                if (btnUser) btnUser.classList.toggle("ava-nav-active", Boolean(isUser && !isComms));
                if (btnComms) btnComms.classList.toggle("ava-nav-active", Boolean(isComms));
                if (btnOrder) btnOrder.classList.toggle("ava-nav-active", Boolean(isOrder));
                if (btnAdmin) btnAdmin.classList.toggle("ava-nav-active", Boolean(isAdmin));
                const sectionPill = document.getElementById("ava-current-section-pill");
                if (sectionPill) {
                    sectionPill.textContent = isAdmin ? "Đang mở: Quản trị" : (isOrder ? "Đang mở: Đơn hàng" : (isComms ? "Đang mở: Tờ rơi Zalo" : "Đang mở: In Popup"));
                }
                const headerCommsBtn = document.getElementById("btn-open-launcher");
                if (headerCommsBtn) headerCommsBtn.classList.toggle("hidden", Boolean(isComms));
                const headerAdminBtn = document.getElementById("header-admin-entry-btn");
                if (headerAdminBtn) headerAdminBtn.classList.toggle("hidden", Boolean(isAdmin));
                const stickyBar = document.getElementById("home-sticky-queue-bar");
                if (stickyBar) stickyBar.classList.toggle("hidden", Boolean(isComms) || (window.AvaPopupStepper && AvaPopupStepper.currentStep === 1));
                const stepperEl = document.getElementById("ava-popup-stepper");
                if (stepperEl) stepperEl.classList.toggle("hidden", Boolean(isComms));
                if (isUser && !isComms && window.AvaPopupStepper) {
                    AvaPopupStepper.goTo(AvaPopupStepper.currentStep);
                }
            };

            const viewObs = new MutationObserver(syncHeaderNavState);
            ["user-view", "order-view", "admin-view", "home-comms-workspace", "public-comms-auto-host"].forEach((id) => {
                const el = document.getElementById(id);
                if (el) viewObs.observe(el, { attributes: true, attributeFilter: ["class"] });
            });
            syncHeaderNavState();

            const syncHeaderQueueChip = () => {
                const itemsText = document.getElementById("badge-total-items")?.textContent || "0";
                const printsText = document.getElementById("badge-total-prints")?.textContent || "0";
                const itemsN = parseInt(itemsText.replace(/[^\d]/g, ""), 10) || 0;
                const printsM = parseInt(printsText.replace(/[^\d]/g, ""), 10) || 0;
                const chip = document.getElementById("header-queue-chip");
                if (chip) chip.textContent = `Chờ in: ${itemsN} mục · ${printsM} bản`;
                const stickyChip = document.getElementById("sticky-queue-summary");
                if (stickyChip) stickyChip.textContent = `Chờ in: ${itemsN} mục · ${printsM} bản`;
                const hcmGuide = document.getElementById("hcm-empty-guide-banner");
                if (hcmGuide) hcmGuide.classList.toggle("hidden", itemsN > 0);
            };

            const queueObs = new MutationObserver(syncHeaderQueueChip);
            ["badge-total-items", "badge-total-prints"].forEach((id) => {
                const el = document.getElementById(id);
                if (el) queueObs.observe(el, { childList: true, characterData: true, subtree: true });
            });
            syncHeaderQueueChip();

            document.addEventListener("click", (e) => {
                const helpMenu = document.getElementById("header-help-menu");
                if (helpMenu && helpMenu.hasAttribute("open") && !helpMenu.contains(e.target)) {
                    helpMenu.removeAttribute("open");
                }
            });

            // Popup chọn chức năng khi mới vào trang (không ảnh hưởng logic hiện tại)
            const launcherEl = document.getElementById("ava-welcome-launcher");
            const closeLauncher = () => {
                if (!launcherEl) return;
                launcherEl.classList.add("hidden");
                try { sessionStorage.setItem("ava_launcher_dismissed", "1"); } catch (e) {}
            };
            const openLauncher = () => {
                if (!launcherEl) return;
                launcherEl.classList.remove("hidden");
            };
            window.AvaLauncher = { open: openLauncher, close: closeLauncher };

            if (launcherEl) {
                document.getElementById("ava-launcher-close")?.addEventListener("click", closeLauncher);
                launcherEl.addEventListener("click", (e) => {
                    if (e.target === launcherEl) closeLauncher();
                });
                launcherEl.querySelectorAll("[data-target-btn]").forEach((card) => {
                    card.addEventListener("click", () => {
                        const targetId = card.getAttribute("data-target-btn");
                        const adminSubtab = card.getAttribute("data-admin-subtab");
                        closeLauncher();
                        const targetBtn = targetId ? document.getElementById(targetId) : null;
                        if (targetBtn) targetBtn.click();
                        if (adminSubtab && window.AdminSubTabs && typeof AdminSubTabs.switchTab === "function") {
                            setTimeout(() => AdminSubTabs.switchTab(adminSubtab), 80);
                        }
                    });
                });
                document.addEventListener("keydown", (e) => {
                    if (e.key === "Escape" && !launcherEl.classList.contains("hidden")) {
                        closeLauncher();
                    }
                });
                let dismissed = false;
                try { dismissed = sessionStorage.getItem("ava_launcher_dismissed") === "1"; } catch (e) {}
                if (!dismissed) openLauncher();
            }

            // Quy trình 3 bước cho In popup (ẩn các khối thừa ở từng bước)
            const AvaPopupStepper = {
                currentStep: 1,
                goTo(step) {
                    const s = [1, 2, 3].includes(Number(step)) ? Number(step) : 1;
                    this.currentStep = s;
                    [1, 2, 3].forEach((n) => {
                        document.getElementById(`ava-step-btn-${n}`)?.classList.toggle("active", n === s);
                    });

                    const topGrid = document.getElementById("user-popup-top-grid");
                    const leftCol = document.getElementById("ava-step-left-col");
                    const step1Card = document.getElementById("ava-step1-template-card");
                    const step2Card = document.getElementById("ava-step2-input-card");
                    const previewCol = document.getElementById("ava-live-preview-col");
                    const step3Card = document.getElementById("ava-step3-queue-card");
                    const stickyBar = document.getElementById("home-sticky-queue-bar");
                    const nextStep3Btn = document.getElementById("sticky-next-step3-btn");
                    const stickyPrintBtn = document.getElementById("sticky-open-preview-btn");
                    const commsWs = document.getElementById("home-comms-workspace");
                    const commsAuto = document.getElementById("public-comms-auto-host");
                    const isComms = (commsWs && !commsWs.classList.contains("hidden")) || (commsAuto && !commsAuto.classList.contains("hidden"));

                    if (topGrid) topGrid.classList.toggle("hidden", s === 3 || Boolean(isComms));
                    if (true) {
                        if (step2Card) step2Card.classList.remove("hidden");
                        if (step3Card) step3Card.classList.remove("hidden");
                        if (stickyBar) stickyBar.classList.add("hidden");
                        if (window.SvgPopupStudio && SvgPopupStudio.kind !== "legacy") {
                            if (step1Card) step1Card.classList.add("hidden");
                            if (previewCol) previewCol.classList.add("hidden");
                        }
                        return;
                    }
                    if (step1Card) step1Card.classList.toggle("hidden", s !== 1);
                    if (step2Card) step2Card.classList.toggle("hidden", s !== 2);
                    if (previewCol) previewCol.classList.toggle("hidden", s === 2);
                    if (leftCol) {
                        leftCol.classList.toggle("lg:col-span-8", s === 1);
                        leftCol.classList.toggle("lg:col-span-12", s === 2);
                    }
                    if (step3Card) step3Card.classList.toggle("hidden", s !== 3);
                    if (stickyBar) stickyBar.classList.toggle("hidden", s === 1 || Boolean(isComms));
                    if (nextStep3Btn) nextStep3Btn.classList.toggle("hidden", s !== 2);
                    if (stickyPrintBtn) stickyPrintBtn.classList.toggle("hidden", s !== 3);
                    if (s === 3) {
                        if (window.TemplateEngine && typeof TemplateEngine.renderLivePreview === "function") {
                            try { TemplateEngine.renderLivePreview(); } catch (e) {}
                        }
                        requestAnimationFrame(() => {
                            if (window.ProductController && typeof ProductController.resizeAllTextareas === "function") {
                                try { ProductController.resizeAllTextareas(); } catch (e) {}
                            }
                        });
                    }
                }
            };
            window.AvaPopupStepper = AvaPopupStepper;
            AvaPopupStepper.goTo(1);
        });

        const MAUIN = (() => {
            const FF = {
                an: "400 100px Anton",
                bc: "800 100px 'Barlow Condensed'",
                ba: "800 100px 'Baloo 2'",
                al: "900 100px 'Be Vietnam Pro'",
                sa: "900 100px 'Saira Extra Condensed'",
                le: "800 100px Lexend"
            };
            const cx = document.createElement('canvas').getContext('2d');
            let mW = {}, mC = {};
            const W = (t, f) => mW[f + t] || (cx.font = FF[f], mW[f + t] = cx.measureText(t).width / 100);
            const CAP = (f) => mC[f] || (cx.font = FF[f], mC[f] = (cx.measureText('H').actualBoundingBoxAscent || 72) / 100);
            const U = (t) => String(t || '').toLocaleUpperCase('vi-VN');
            const es = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            const SO = (v) => Math.round(v).toLocaleString('vi-VN');
            const PTR = (p) => !p.kpt && p.cu > p.gia ? Math.round((p.cu - p.gia) / p.cu * 100) : 0;
            const st = (f) => {
                const m = FF[f].match(/^(\d+) 100px (.+)$/);
                return `font-family="'${m[2].replace(/'/g, '')}', sans-serif" font-weight="${m[1]}"`;
            };

            let V = 1, DY = 0, CH = 0;
            const UN = (x, f) => {
                if (V === 1 && !DY) return f(1);
                const v = V, d = DY;
                V = 1; DY = 0;
                const s = f(v);
                V = v; DY = d;
                return `<g transform="translate(${(x * (1 - v)).toFixed(3)} ${d.toFixed(3)}) scale(${v})">${s}</g>`;
            };
            const SH = (s) => (V === 1 && !DY) ? s : `<g transform="translate(0 ${DY.toFixed(3)}) scale(1 ${V})">${s}</g>`;

            const T = (t, x, yc, z, f, c, a = 'middle', e = '') =>
                UN(x, () => `<text x="${x.toFixed(2)}" y="${(yc + CAP(f) * z / 2).toFixed(2)}" font-size="${z.toFixed(2)}" ${st(f)} fill="${c}" text-anchor="${a}" ${e}>${es(t)}</text>`);
            const fit = (t, f, max, w) => Math.min(max, w / Math.max(0.01, W(t, f)));
            const T1 = (t, x, yc, max, w, f, c, a, e) => UN(x, (v) => T(t, x, yc, fit(t, f, max, w / v), f, c, a, e));
            const TEN = (t, x, yc, w, h, max, f, c, a = 'middle', ld = 1.22) => UN(x, (v) => TEN0(t, x, yc, w / v, h, max, f, c, a, ld));
            const TEN0 = (t, x, yc, w, h, max, f, c, a, ld) => {
                const A = String(t || '').split(' ');
                for (let z = max; z > 1.5; z -= 0.1) {
                    const L = [];
                    let d = '';
                    for (const s of A) {
                        const k = d ? d + ' ' + s : s;
                        if (W(k, f) * z > w && d) { L.push(d); d = s; } else d = k;
                    }
                    L.push(d);
                    if (L.length > 1) {
                        for (let q = w; q > w * 0.55; q -= 0.6) {
                            const M = [];
                            let e = '';
                            for (const s of A) {
                                const k = e ? e + ' ' + s : s;
                                if (W(k, f) * z > q && e) { M.push(e); e = s; } else e = k;
                            }
                            M.push(e);
                            if (M.length > L.length || M.some((l) => W(l, f) * z > q)) break;
                            L.splice(0, L.length, ...M);
                        }
                    }
                    if (L.length * z * ld <= h + z * 0.22 && L.every((l) => W(l, f) * z <= w + 0.01)) {
                        return L.map((l, i) => T(l, x, yc + (i - (L.length - 1) / 2) * z * ld, z, f, c, a)).join('');
                    }
                }
                return '';
            };
            const GIA = (v, x, yc, w, h, f, c, o) => UN(x, (k) => GIA0(v, x, yc, w / k, h, f, c, o));
            const GIA0 = (v, x, yc, w, h, f, c, o = {}) => {
                const s = SO(v), k = CAP(f);
                if (o.m === 'full' || s.length <= 4) {
                    const t = s + 'Đ', z = Math.min(h / k, w / Math.max(0.01, W(t, f)));
                    return T(t, x, yc, z, f, c, o.a || 'middle', o.e || '');
                }
                const A = s.slice(0, -4), B = s.slice(-4), r = o.r || 0.5, D = B + 'Đ';
                const z = Math.min(h / k, w / (W(A, f) + W(D, f) * r + 0.025));
                const wa = W(A, f) * z, wt = wa + (W(D, f) * r + 0.025) * z;
                const x0 = o.a === 'start' ? x : o.a === 'end' ? x - wt : x - wt / 2;
                const H = k * z, t = yc - H / 2;
                return T(A, x0, yc, z, f, c, 'start', o.e || '') +
                    T(D, x0 + wa + 0.025 * z, t + H * r / 2, z * r, f, c, 'start', o.e || '');
            };
            const GACH = (v, x, yc, max, w, f, c, a) => v ? UN(x, (k) => GACH0(v, x, yc, max, w / k, f, c, a)) : '';
            const GACH0 = (v, x, yc, max, w, f, c, a = 'middle') => {
                const t = SO(v) + 'Đ', z = fit(t, f, max, w), l = W(t, f) * z;
                const x0 = a === 'start' ? x : a === 'end' ? x - l : x - l / 2;
                return T(t, x, yc, z, f, c, a) + `<path d="M${(x0 - z * 0.1).toFixed(2)} ${(yc + CAP(f) * z * 0.5).toFixed(2)}L${(x0 + l + z * 0.1).toFixed(2)} ${(yc - CAP(f) * z * 0.5).toFixed(2)}" stroke="${c}" stroke-width="${(z * 0.062).toFixed(2)}" stroke-linecap="round"/>`;
            };
            const PIN = (...a) => UN(a[1], () => PIN0(...a));
            const PIN0 = (t, x, yc, z, w, f, bg, c, o = {}) => {
                if (!t) return '';
                z = fit(t, f, z, w - z * 1);
                const l = W(t, f) * z, h = o.h || z * 1.22, p = o.p == null ? z * 0.45 : o.p;
                const x0 = o.a === 'start' ? x : o.a === 'end' ? x - l - 2 * p : x - l / 2 - p;
                return `<rect x="${x0.toFixed(2)}" y="${(yc - h / 2).toFixed(2)}" width="${(l + 2 * p).toFixed(2)}" height="${h.toFixed(2)}" rx="${o.r == null ? h * 0.28 : o.r}" fill="${bg}" ${o.s ? `stroke="${o.s}" stroke-width="${o.sw || 0.5}"` : ''}/>` + T(t, x0 + p + l / 2, yc, z, f, c);
            };
            const R = (x, y, w, h, r, f, e = '') => SH(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`);
            const P = (d, f, e = '') => SH(`<path d="${d}" fill="${f}" ${e}/>`);
            const C = (x, y, r, f, e = '') => UN(x, () => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`);
            const SAO = (...a) => UN(a[0], () => SAO0(...a));
            const SAO0 = (x, y, r, n, k, f, e = '') => {
                let d = '';
                for (let i = 0; i < 2 * n; i++) {
                    const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r * k : r;
                    d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(2) + ' ' + (y + q * Math.sin(a)).toFixed(2);
                }
                return P(d + 'Z', f, e);
            };
            const HX = (k, q = 5) => {
                const V0 = [[17.5, 0], [51.5, 0], [69, 30], [51.5, 60], [17.5, 60], [0, 30]].map(([x, y]) => [34.5 + (x - 34.5) * k, 30 + (y - 30) * k]);
                let d = '';
                V0.forEach((a, i) => {
                    const b = V0[(i + 5) % 6], c = V0[(i + 1) % 6];
                    const u = (m, n) => { const l = Math.hypot(n[0] - m[0], n[1] - m[1]); return [m[0] + (n[0] - m[0]) * q / l, m[1] + (n[1] - m[1]) * q / l]; };
                    const e = u(a, b), g = u(a, c);
                    d += `${i ? 'L' : 'M'}${e.map((v) => v.toFixed(2))}Q${a.map((v) => v.toFixed(2))} ${g.map((v) => v.toFixed(2))}`;
                });
                return d + 'Z';
            };
            const rg = (y, m = 6) => 2 * (34.5 - Math.abs(y - 30) / 30 * 17 - m);
            let uid = 0;
            const NN = (p) => CH ? '' : (p.ad || '..........').replace(' đến ', ' - ').replace(/\/20\d\d/g, '');
            const AD = (p) => CH ? '' : (p.ad ? 'Áp dụng ' + p.ad : '');
            const K = '#000', N = '#fff';
            const L = (d, w = 0.6, e = '') => SH(`<path d="${d}" fill="none" stroke="${K}" stroke-width="${w}" ${e}/>`);
            const QN = (p) => p.qua ? U(String(p.qua).replace(/^tặng\s*/i, '')) : '';
            const TG = (p) => /TẶNG/.test(QN(p));
            const TQ = (p) => (TG(p) ? '' : 'TẶNG ') + QN(p);
            const HOP = (x, y, s, a = N, b = K) => UN(x, () => {
                const g = s / 20;
                return `<g transform="translate(${(x - s / 2).toFixed(2)} ${(y - s / 2).toFixed(2)}) scale(${g.toFixed(4)})"><rect x="2.2" y="9.6" width="15.6" height="9.2" rx="1.2" fill="${a}"/><rect x="1" y="5.8" width="18" height="4.6" rx="1.1" fill="${a}" stroke="${b}" stroke-width=".9"/><rect x="8.4" y="5.8" width="3.2" height="13" fill="${b}"/><path d="M10 5.6C7 5.6 4.2 4.6 4.4 2.6C4.6.6 8 .6 10 5.6C12 .6 15.4.6 15.6 2.6C15.8 4.6 13 5.6 10 5.6Z" fill="${b}" stroke="${a}" stroke-width="1.5"/></g>`;
            });
            const KQ = (p, x, y, w, h, f, o = {}) => {
                const q = QN(p), r = o.r == null ? 2 : o.r;
                const s = o.nen === 0 ? '' : R(x, y, w, h, r, K);
                if (o.doc) {
                    const i = Math.min(h * 0.31, w * 0.38);
                    return s + HOP(x + w / 2, y + i * 0.6 + h * 0.03, i) + (TG(p) ? TEN(q, x + w / 2, y + h * 0.66, w - 3.6, h * 0.56, o.m || 5.4, f, N) : T1('TẶNG', x + w / 2, y + h * 0.48, h * 0.14, w - 4, f, N) + TEN(q, x + w / 2, y + h * 0.76, w - 3.6, h * 0.38, o.m || 5.4, f, N));
                }
                const li = o.li || 0, i = Math.min(h * 0.86, w * 0.24), t = Math.min(h * 0.27, 5), x1 = x + li + i + h * 0.16;
                return s + HOP(x + li + i / 2 + h * 0.1, y + h / 2, i) + (h < 9
                    ? T1(TQ(p), x1, y + h / 2, o.m || 5, x + w - x1 - 2, f, N, 'start')
                    : (TG(p) ? TEN(q, x1, y + h * 0.5, x + w - x1 - 2, h * 0.74, o.m || 6, f, N, 'start') : T('TẶNG', x1, y + h * (o.ty || 0.205), t, f, N, 'start') + TEN(q, x1, y + h * (o.ty ? 0.7 : 0.665), x + w - x1 - 2, h * 0.48, o.m || 6, f, N, 'start')));
            };
            const KH = (x, y, w, h, r = 3, s = 0.9) => R(x, y, w, h, r, 'none', `stroke="${K}" stroke-width="${s}"`);
            const GH = (p) => PTR(p) ? 'Giảm ' + PTR(p) + '%' : '';
            const PH = (p) => PTR(p) ? '-' + PTR(p) + '%' : 'GIÁ TỐT';
            const VD = 1.6, VC = 1.9;
            const FR = (f) => { const v = V, d = DY; V = 1; DY = 0; const s = f(); V = v; DY = d; return s; };
            const VIEN = (w, h, r = 3.2) => FR(() => `<path d="M${(VC + r).toFixed(1)} ${VC}H${(w - VC - r).toFixed(1)}A${r} ${r} 0 0 1 ${(w - VC).toFixed(1)} ${(VC + r).toFixed(1)}V${(h - VC - r).toFixed(1)}A${r} ${r} 0 0 1 ${(w - VC - r).toFixed(1)} ${(h - VC).toFixed(1)}H${(VC + r).toFixed(1)}A${r} ${r} 0 0 1 ${VC} ${(h - VC - r).toFixed(1)}V${(VC + r).toFixed(1)}A${r} ${r} 0 0 1 ${(VC + r).toFixed(1)} ${VC}Z" fill="none" stroke="${K}" stroke-width="${VD}"/>`);
            const VP = (d) => FR(() => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${VD}" stroke-linejoin="round"/>`);
            const NOI = (x, y, n) => L(`M${x - n} ${y}H${x + n}M${x} ${y - n}V${y + n}`, n * 0.54).replace(K, N);
            const HR = (p, y, f, z, w, c = K, x = 34.5) => {
                const g = GH(p);
                return !p.cu ? '' : g ? GACH(p.cu, x - 1.3, y, z, w / 2 - 1.3, f, c, 'end') + T1(g, x + 1.3, y, z, w / 2 - 1.3, f, c, 'start') : GACH(p.cu, x, y, z * 1.1, w * 0.7, f, c);
            };

            const NG7 = [
                ['Vé giá', (p) => { const q = QN(p); return VP('M5.1 1.9H70.4A3.6 3.6 0 0 0 77.6 1.9H94.9A3.2 3.2 0 0 1 98.1 5.1V40.9A3.2 3.2 0 0 1 94.9 44.1H77.6A3.6 3.6 0 0 0 70.4 44.1H5.1A3.2 3.2 0 0 1 1.9 40.9V5.1A3.2 3.2 0 0 1 5.1 1.9Z') + L('M74 7.6V38.4', 0.7, 'stroke-dasharray="1.6 1.4"') + TEN(U(p.n), 37.4, 8.8, 62, 8.6, 5.2, 'le', K) + GIA(p.gia, 37.4, q ? 22.2 : 25.8, 62, q ? 13.8 : 16.4, 'le', K) + (q ? KQ(p, 5.4, 31.2, 64, 10, 'le', { m: 5 }) : T1(AD(p), 37.4, 39, 3.2, 58, 'le', K)) + C(85.8, 15.8, 8.8, K) + T1(PH(p), 85.8, 15.8, 7, 14, 'le', N) + GACH(p.cu, 85.8, 29.8, 4, 18, 'le', K) + (q ? (p.ad && !CH ? (/ đến /.test(p.ad) ? T1(p.ad.split(' đến ')[0], 85.8, 36, 2.5, 17, 'le', K) + T1('đến ' + p.ad.split(' đến ')[1], 85.8, 39.6, 2.5, 17, 'le', K) : T1(p.ad, 85.8, 37.8, 2.6, 18, 'le', K)) : '') : (p.cu ? T1('GIÁ CŨ', 85.8, 35.6, 2.5, 14, 'le', K) : '')); }],
                ['Hai ô', (p) => { const q = QN(p); return VIEN(100, 46) + (q ? P('M66 1.9H94.9A3.2 3.2 0 0 1 98.1 5.1V40.9A3.2 3.2 0 0 1 94.9 44.1H66Z', K) + KQ(p, 66, 2.4, 31.4, 41.2, 'sa', { doc: 1, nen: 0, m: 6.4 }) : '') + TEN(U(p.n), q ? 34.4 : 50, 8.6, q ? 58 : 90, 9, 5.8, 'sa', K) + GIA(p.gia, q ? 34.4 : 50, q ? 23.8 : 23.6, q ? 58 : 84, q ? 17 : 18.8, 'sa', K) + GACH(p.cu, 5.6, q ? 37.8 : 38.6, q ? 4.6 : 5, 20, 'sa', K, 'start') + T1(GH(p), q ? 28 : 33, q ? 37.8 : 38.6, q ? 4.6 : 5, 17, 'sa', K, 'start') + T1(q ? NN(p) : AD(p), q ? 63 : 94.4, q ? 37.8 : 38.6, 3.4, q ? 16 : 40, 'sa', K, 'end'); }],
                ['Dải quà', (p) => { const q = QN(p); return VIEN(100, 46) + (q ? R(2.4, 31.8, 95.2, 12, 0, K) : '') + TEN(U(p.n), 50, 8, 90, 7.8, 5.4, 'bc', K) + GIA(p.gia, 36, q ? 21.2 : 23.6, 60, q ? 14.8 : 18, 'an', K) + GACH(p.cu, 82.6, q ? 16.2 : 18.6, 5.2, 23, 'bc', K) + PIN(GH(p), 82.6, q ? 23.6 : 27.4, 5, 24, 'bc', N, K, { s: K, sw: 0.7 }) + (q ? HOP(11, 37.7, 10) + (TG(p) ? '' : T('TẶNG', 18.6, 37.7, 6, 'an', N, 'start')) + TEN(q, TG(p) ? 18.6 : 34.4, 37.7, TG(p) ? 75 : 59.6, 10, 7.6, 'bc', N, 'start') + T1(AD(p), 82.6, 29, 2.4, 25, 'bc', K) : (p.ad && !CH ? L('M6.4 36H93.6', 0.6) + T1(AD(p), 50, 39.8, 3.6, 86, 'bc', K) : '')); }],
                ['Cộng quà', (p) => { const q = QN(p); return VIEN(100, 46) + (q ? TEN(U(p.n), 50, 7.8, 89, 7.4, 5.2, 'le', K) + KH(5.4, 13.4, 42.6, 22, 2.6, 1.1) + GIA(p.gia, 24.6, 21.8, 33.6, 11, 'le', K) + GACH(p.cu, 16, 31.2, 3.2, 17, 'le', K) + T1(GH(p), 35.6, 31.2, 3.2, 15, 'le', K) + KQ(p, 51.6, 12.9, 43.4, 23, 'le', { r: 2.6, m: 6, li: 4.4 }) + C(49.8, 24.4, 6.1, N) + C(49.8, 24.4, 4.9, K) + NOI(49.8, 24.4, 2.7) + T1(AD(p), 50, 39.9, 2.9, 86, 'le', K) : TEN(U(p.n), 50, 8.2, 89, 8, 5.4, 'le', K) + KH(5.4, 14.4, 89.2, 19.8, 2.6, 1.1) + GIA(p.gia, 50, 24.3, 80, 14, 'le', K) + GACH(p.cu, 6, 39, 3.6, 26, 'le', K, 'start') + T1(GH(p), 46, 39, 3.6, 22, 'le', K) + T1(AD(p), 94, 39, 2.8, 36, 'le', K, 'end')); }],
                ['Tem nổ', (p) => { const q = QN(p); return VIEN(100, 46) + TEN(U(p.n), 36, 8.6, 58, 8.8, 5.6, 'an', K) + GIA(p.gia, 36, q ? 22.4 : 24.2, 58, q ? 15 : 16.8, 'an', K) + SAO(82, 17, 13.2, 20, 0.86, K) + T1(PH(p), 82, 15.6, 9, 19, 'an', N) + GACH(p.cu, 82, 22, 3.2, 14, 'an', N) + (q ? P('M2.4 32.8H94.6L90.4 38.4L94.6 44H2.4Z', K) + HOP(10.4, 38, 9) + T1(TQ(p), 17, 36.8, 5.4, 70, 'an', N, 'start') + T1(AD(p), 17, 41.7, 2.3, 58, 'an', N, 'start') : (p.ad && !CH ? L('M6.4 35.6H93.6', 0.5) + T1(AD(p), 50, 39.6, 3.8, 86, 'an', K) : '')); }],
                ['Khung giá đậm', (p) => { const q = QN(p); const cid = 'kgd' + ++uid; return FR(() => KH(2.7, 2.7, 94.6, 40.6, 0, 3.2)) + `<clipPath id="${cid}"><rect x="4.6" y="4.6" width="90.8" height="36.8"/></clipPath><g clip-path="url(#${cid})">` + TEN(U(p.n), 50, 9.0, 82, 7.4, 4.8, 'le', K) + GIA(p.gia, q ? 34.2 : 50, 22.0, q ? 50 : 78, q ? 14.0 : 15.2, 'le', K) + (q ? KQ(p, 63.2, 14.2, 29.8, 22.8, 'le', { doc: 1, r: 0, m: 4.5 }) : '') + GACH(p.cu, q ? 7.8 : 8.2, 35.4, 3.6, 19, 'le', K, 'start') + T1(GH(p), q ? 29.2 : 42, 35.4, 3.6, 17, 'le', K, q ? 'start' : 'middle') + T1(q ? NN(p) : AD(p), q ? 61.2 : 91.8, 35.4, 2.8, q ? 15 : 38, 'le', K, 'end') + '</g>'; }],
                ['Thẻ treo', (p) => { const q = QN(p); return VP('M12.6 1.9H94.9A3.2 3.2 0 0 1 98.1 5.1V40.9A3.2 3.2 0 0 1 94.9 44.1H12.6L1.9 32V14Z') + C(9, 23, 2.4, 'none', `stroke="${K}" stroke-width="1.1"`) + TEN(U(p.n), 55, 8.8, 78, 8.8, 5.3, 'ba', K) + GIA(p.gia, q ? 42 : 55, q ? 22.2 : 24.8, q ? 55 : 76, q ? 13 : 16.6, 'ba', K) + (q ? GACH(p.cu, 84, 19.2, 4.4, 22, 'ba', K) + T1(GH(p), 84, 25.6, 4.4, 22, 'ba', K) + KQ(p, 14.4, 29.8, 79.8, 8.8, 'ba', { m: 5, r: 4.4 }) : GACH(p.cu, 16.6, 38.4, 4.4, 26, 'ba', K, 'start') + T1(GH(p), 52, 38.4, 4.4, 22, 'ba', K) + T1(AD(p), 93.4, 38.4, 2.9, 30, 'ba', K, 'end')) + (q ? T1(AD(p), 54, 40.9, 2.3, 70, 'ba', K) : ''); }],
                ['Ruy băng gập', (p) => { const q = QN(p); return VIEN(100, 46) + (q ? '' : KH(4, 4, 92, 38, 1.6, 0.35)) + TEN(U(p.n), 50, q ? 8.4 : 9.2, 86, q ? 7.8 : 8, 5.1, 'al', K) + GIA(p.gia, 50, q ? 19.4 : 24, 80, q ? 11.8 : 15, 'al', K) + GACH(p.cu, q ? 29 : 20, q ? 28.6 : 37.4, 3.3, 26, 'al', K) + T1(GH(p), q ? 71 : 50, q ? 28.6 : 37.4, 3.3, 26, 'al', K) + (q ? P('M4.4 34.2H13V42.6H4.4L7.6 38.4Z', K) + P('M95.6 34.2H87V42.6H95.6L92.4 38.4Z', K) + R(9.6, 32, 80.8, 9, 0, K, `stroke="${N}" stroke-width=".7"`) + HOP(16, 36.3, 7.4) + T1(TQ(p), 21.4, 36.5, 4.6, 66, 'al', N, 'start') : T1(AD(p), 77, 37.4, 2.4, 32, 'al', K)); }],
                ['Chéo quà', (p) => { const q = QN(p); return VIEN(100, 46) + (q ? P('M70 1.9H94.9A3.2 3.2 0 0 1 98.1 5.1V40.9A3.2 3.2 0 0 1 94.9 44.1H58Z', K) + HOP(83, 11.8, 13.6) + (TG(p) ? '' : T1('TẶNG', 81.4, 23.2, 6.4, 28, 'sa', N)) + TEN(q, 79.4, TG(p) ? 29.5 : 34.4, 31, TG(p) ? 22 : 14.6, 6, 'sa', N) : '') + TEN(U(p.n), q ? 34 : 50, 8.8, q ? 57 : 90, 9.4, 5.6, 'sa', K) + GIA(p.gia, q ? 33 : 50, 24, q ? 54 : 84, q ? 16.4 : 18.8, 'sa', K) + GACH(p.cu, 5.6, 38.2, 4.6, 20, 'sa', K, 'start') + T1(GH(p), q ? 28 : 40, 38.2, 4.6, 17, 'sa', K, 'start') + (q ? T1(NN(p), 56.6, 38.2, 3, 11, 'sa', K, 'end') : T1(AD(p), 94.4, 38.2, 3.6, 36, 'sa', K, 'end')); }],
                ['Nhãn giá tròn', (p) => { const q = QN(p); return VIEN(100, 46) + C(22.5, 23, 17.5, K) + T1(PTR(p) ? 'GIẢM' : 'GIÁ', 22.5, 16, 4.5, 22, 'le', N) + T1(PTR(p) ? PTR(p) + '%' : 'HOT', 22.5, 27.5, 10, 26, 'le', N) + TEN(U(p.n), 68, 9.2, 52, 9, 5, 'le', K) + GIA(p.gia, 68, q ? 22.4 : 25.4, 52, q ? 13.5 : 16, 'le', K) + (q ? KQ(p, 43, 31.4, 51.5, 9.6, 'le', { m: 4.5 }) : GACH(p.cu, 54, 38.2, 3.8, 22, 'le', K) + T1(AD(p), 82, 38.2, 2.7, 26, 'le', K)); }]
            ];

            const MU = (p) => U(String(p.mua || p.n || '').replace(/^mua\s*/i, ''));
            const CM = (f) => { const i = 'm' + ++uid; return `<clipPath id="${i}"><rect x="1.9" y="1.9" width="96.2" height="42.2" rx="3.2"/></clipPath><g clip-path="url(#${i})">${f}</g>`; };
            const VM = VIEN(100, 46);
            const G = (t, s) => `<g transform="${t}">${s}</g>`;
            const NO = (x, y, s, c = K, v = N) => G(`translate(${x} ${y}) scale(${s})`, P('M0 0C-4-6.5-12-7.5-12.5-3C-13 1.5-5 1.5 0 0C4-6.5 12-7.5 12.5-3C13 1.5 5 1.5 0 0Z', c, `stroke="${v}" stroke-width=".7"`) + P('M0 0L-6.5 7.5L-3.5 7L-2.5 9.5L0 0L6.5 7.5L3.5 7L2.5 9.5Z', c, `stroke="${v}" stroke-width=".5" stroke-linejoin="round"`) + R(-1.9, -2, 3.8, 4, 1, c, `stroke="${v}" stroke-width=".7"`));

            const MT = [
                ['Hai nửa', (p) => VM + P('M50 1.9H94.9A3.2 3.2 0 0 1 98.1 5.1V40.9A3.2 3.2 0 0 1 94.9 44.1H50Z', K) + T1('MUA', 23.6, 9, 7.6, 36, 'sa', K) + TEN(MU(p), 23.4, 23.8, 36, 20.6, 9.4, 'sa', K) + T1(AD(p), 25, 39.2, 3.2, 40, 'sa', K) + C(50, 23, 6.4, N) + C(50, 23, 6.4, 'none', `stroke="${K}" stroke-width="1"`) + P('M46.8 21.6H50.6V18.8L55 23L50.6 27.2V24.4H46.8Z', K) + HOP(76, 11, 13) + (TG(p) ? '' : T1('TẶNG', 76, 22.4, 7.6, 38, 'sa', N)) + TEN(QN(p), 76.4, TG(p) ? 29 : 34.4, 38, TG(p) ? 20 : 13.8, 7.4, 'sa', N)],
                ['Vé quà', (p) => VP('M5.1 1.9H60.4A3.6 3.6 0 0 0 67.6 1.9H94.9A3.2 3.2 0 0 1 98.1 5.1V40.9A3.2 3.2 0 0 1 94.9 44.1H67.6A3.6 3.6 0 0 0 60.4 44.1H5.1A3.2 3.2 0 0 1 1.9 40.9V5.1A3.2 3.2 0 0 1 5.1 1.9Z') + L('M64 7.6V38.4', 0.7, 'stroke-dasharray="1.6 1.4"') + TEN('MUA ' + MU(p), 32.6, 9.4, 52, 9, 5.8, 'le', K) + R(5.6, 16.4, 54, 18, 2.6, K) + (TG(p) ? TEN(QN(p), 32.6, 25.4, 50, 15, 6.2, 'le', N) : T1('TẶNG', 32.6, 20.6, 4, 40, 'le', N) + TEN(QN(p), 32.6, 28.2, 50, 10.6, 6.2, 'le', N)) + T1(AD(p), 32.6, 39, 2.9, 52, 'le', K) + HOP(81, 23, 26, K, N)],
                ['Cộng quà', (p) => VM + KH(5.4, 5.5, 41, 29.4, 2.6, 1.1) + T1('MUA', 25.6, 11.4, 5.6, 32, 'le', K) + TEN(MU(p), 25.6, 23.8, 34, 17, 6.8, 'le', K) + KQ(p, 52, 4.95, 42.6, 30.5, 'le', { doc: 1, r: 2.6, m: 5.6 }) + C(49.2, 20.2, 6.3, N) + C(49.2, 20.2, 5.1, K) + NOI(49.2, 20.2, 2.8) + T1(AD(p), 50, 39.4, 3.4, 86, 'le', K)],
                ['Mũi tên lớn', (p) => CM(P('M0 0H40L52 23L40 46H0Z', K)) + VM + T1('MUA', 21.4, 9.4, 7, 30, 'an', N) + TEN(MU(p), 22.6, 24, 34, 19, 7.6, 'an', N) + T1(NN(p), 20, 39.6, 2.9, 28, 'an', N) + HOP(61.6, 10.4, 11, K, N) + (TG(p) ? '' : T('TẶNG', 69.4, 10.8, 7.4, 'an', K, 'start')) + TEN(QN(p), 75.4, TG(p) ? 27 : 29, 38, TG(p) ? 26 : 22, 8.6, 'an', K)],
                ['Nơ gói quà', (p) => CM(R(45.8, 0, 8.4, 46, 0, K) + L('M47.4 0V46M52.6 0V46', 0.4).replace(K, N)) + VM + NO(50, 20, 0.96) + T1('MUA', 22.6, 9, 6, 34, 'ba', K) + TEN(MU(p), 21.4, 22.4, 29.6, 16.6, 6.8, 'ba', K) + (TG(p) ? '' : T1('TẶNG', 77.4, 9, 6, 34, 'ba', K)) + TEN(QN(p), 79, TG(p) ? 19.5 : 22.4, 29.6, TG(p) ? 22 : 16.6, 6.8, 'ba', K) + (p.ad && !CH ? T1('Áp dụng', 22.4, 39.2, 3.2, 34, 'ba', K) + T1(NN(p), 77.6, 39.2, 3.2, 34, 'ba', K) : '')],
                ['Quà chính giữa', (p) => VM + T1('MUA ' + MU(p), 50, 8.8, 6.2, 88, 'bc', K) + L('M6 17.4H36M64 17.4H94', 0.7) + R(37.6, 13.4, 24.8, 8, 4, K) + T1('TẶNG', 50, 17.5, 5.8, 20, 'bc', N) + TEN(QN(p), 50, 28.6, 88, 13, 11.4, 'bc', K) + T1(AD(p), 50, 39.7, 3.4, 86, 'bc', K)],
                ['Thẻ treo', (p) => VP('M5.1 1.9H87.4L98.1 14V32L87.4 44.1H5.1A3.2 3.2 0 0 1 1.9 40.9V5.1A3.2 3.2 0 0 1 5.1 1.9Z') + C(91, 23, 2.4, 'none', `stroke="${K}" stroke-width="1.1"`) + T1('MUA', 22, 9.4, 6.6, 32, 'sa', K) + TEN(MU(p), 22.4, 23, 33, 18, 7.6, 'sa', K) + T1(AD(p), 22.4, 38.8, 3.2, 34, 'sa', K) + R(42.4, 5.4, 43.4, 35.2, 3, K) + HOP(54, 13.4, 12) + (TG(p) ? '' : T('TẶNG', 62, 14, 7.4, 'sa', N, 'start')) + TEN(QN(p), 64.1, TG(p) ? 26.5 : 29.6, 39, TG(p) ? 22 : 17, 7.8, 'sa', N)],
                ['TẶNG khổng lồ', (p) => VM + T1('MUA ' + MU(p), 50, 9.4, 6.4, 88, 'sa', K) + (TG(p) ? R(5.4, 15.6, 89.2, 20, 2.4, K) + HOP(16, 25.6, 14) + TEN(QN(p), 59, 25.8, 68, 16, 11, 'sa', N) : T1('TẶNG', 5.6, 25, 22.4, 40, 'sa', K, 'start') + R(48.6, 15.6, 46, 20, 2.4, K) + TEN(QN(p), 71.6, 25.8, 42, 16, 8, 'sa', N)) + T1(AD(p), 50, 39.8, 3.6, 86, 'sa', K)],
                ['Ruy băng ngang', (p) => VM + T1('MUA', 50, 7.6, 4.6, 40, 'al', K) + TEN(MU(p), 50, 15.6, 86, 9, 5.2, 'al', K) + P('M4.4 23.4H13V34.6H4.4L7.6 29Z', K) + P('M95.6 23.4H87V34.6H95.6L92.4 29Z', K) + R(9.6, 21.4, 80.8, 11.4, 0, K, `stroke="${N}" stroke-width=".7"`) + HOP(16, 27.1, 8.2) + TEN(TQ(p), 56, 27.2, 66, 9, 5, 'al', N) + T1(AD(p), 50, 39.2, 2.8, 86, 'al', K)],
                ['Khung đôi đậm', (p) => FR(() => KH(2.7, 2.7, 94.6, 40.6, 0, 3.2)) + KH(6, 6, 41, 28.5, 0, 1.2) + T1('MUA', 26.5, 11.4, 5.2, 32, 'bc', K) + TEN(MU(p), 26.5, 24.4, 36, 16, 6.2, 'bc', K) + R(51, 6, 43, 28.5, 0, K) + HOP(72.5, 12.6, 10) + TEN(TQ(p), 72.5, 26.2, 38, 14, 5.6, 'bc', N) + T1(AD(p), 50, 38.8, 3.1, 86, 'bc', K)]
            ];

            // === A8 CAO 50 x 70.5 ===
            const A7 = [
                ['Vé quà', (p) => { const q = QN(p), y = 44 * V + DY; return q ? VP(`M5.1 1.9H44.9A3.2 3.2 0 0 1 48.1 5.1V${y - 3.4}A3.4 3.4 0 0 0 48.1 ${y + 3.4}V65.4A3.2 3.2 0 0 1 44.9 68.6H5.1A3.2 3.2 0 0 1 1.9 65.4V${y + 3.4}A3.4 3.4 0 0 0 1.9 ${y - 3.4}V5.1A3.2 3.2 0 0 1 5.1 1.9Z`) + TEN(U(p.n), 25, 10.2, 40.6, 11.6, 4.7, 'le', K) + GIA(p.gia, 25, 24.4, 41, 12, 'le', K) + GACH(p.cu, 17.2, 35.6, 4.8, 23.4, 'le', K) + T1(GH(p), 37.6, 35.6, 3.4, 14, 'le', K) + KQ(p, 5.6, 46.6, 38.8, 14.2, 'le', { m: 4.2 }) + T1(AD(p), 25, 64.3, 2.3, 39, 'le', K) : VIEN(50, 70.5) + TEN(U(p.n), 25, 13, 40.6, 15.4, 5.2, 'le', K) + GIA(p.gia, 25, 32.6, 41, 13.2, 'le', K) + GACH(p.cu, 25, 45.4, 6.8, 40, 'le', K) + T1(GH(p), 25, 54, 5.4, 35, 'le', K) + T1(AD(p), 25, 62.8, 2.6, 39, 'le', K); }],
                ['Cộng quà', (p) => { const q = QN(p); return VIEN(50, 70.5) + (q ? TEN(U(p.n), 25, 9, 40.6, 9, 4.3, 'le', K) + KH(5, 15, 40, 20, 2.4, 1.1) + GIA(p.gia, 25, 22.4, 35.6, 9.6, 'le', K) + GACH(p.cu, 17.4, 29.7, 3.7, 21, 'le', K) + T1(GH(p), 36, 29.7, 2.8, 13.6, 'le', K) + KQ(p, 4.5, 39, 41, 22.4, 'le', { r: 2.4, m: 4.4, ty: 0.3 }) + C(25, 36.4, 4.7, N) + C(25, 36.4, 3.7, K) + NOI(25, 36.4, 2.1) + T1(AD(p), 25, 64.6, 2.2, 39, 'le', K) : TEN(U(p.n), 25, 12, 40.6, 14, 4.9, 'le', K) + KH(5, 21.6, 40, 23, 2.4, 1.1) + GIA(p.gia, 25, 33, 35.4, 11.6, 'le', K) + GACH(p.cu, 25, 50, 5.8, 39, 'le', K) + T1(GH(p), 25, 57, 4.2, 32, 'le', K) + T1(AD(p), 25, 63, 2.5, 39, 'le', K)); }],
                ['Tem nổ', (p) => { const q = QN(p); return VIEN(50, 70.5) + SAO(36.4, 13.2, 9.8, 18, 0.86, K) + T1(PH(p), 36.4, 13.2, 7.2, 14.8, 'an', N) + TEN(U(p.n), 5, 13.2, 21, 17, 4.4, 'an', K, 'start') + GIA(p.gia, 25, q ? 33 : 36.4, 41, q ? 14.4 : 16.4, 'an', K) + GACH(p.cu, 25, q ? 44.4 : 50.4, q ? 5.4 : 6.2, 40, 'an', K) + (q ? P('M2.4 48.8H45.4L42 55.9L45.4 63H2.4Z', K) + HOP(10, 55.6, 9) + TEN(TQ(p), 15.8, 55.7, 25.6, 12.4, 4.8, 'an', N, 'start') + T1(AD(p), 25, 65.5, 2.2, 39, 'an', K) : T1(AD(p), 25, 61, 2.9, 39, 'an', K)); }],
                ['Thẻ treo', (p) => { const q = QN(p); return VP('M14 1.9H36L48.1 11.2V65.4A3.2 3.2 0 0 1 44.9 68.6H5.1A3.2 3.2 0 0 1 1.9 65.4V11.2Z') + C(25, 6.8, 2.1, 'none', `stroke="${K}" stroke-width="1.1"`) + TEN(U(p.n), 25, q ? 16.4 : 19, 40.6, q ? 10.6 : 14.6, 4.6, 'ba', K) + GIA(p.gia, 25, q ? 29.2 : 35.6, 40.6, q ? 11 : 13, 'ba', K) + GACH(p.cu, 17.2, q ? 39 : 48.2, 5.2, 23.4, 'ba', K) + T1(GH(p), 37.6, q ? 39 : 48.2, 3.7, 14.4, 'ba', K) + (q ? KQ(p, 5.4, 44, 39.2, 16.4, 'ba', { r: 3, m: 4.8 }) : '') + T1(AD(p), 25, q ? 64.1 : 59.6, q ? 2.3 : 2.7, 39, 'ba', K); }],
                ['Ruy băng gập', (p) => { const q = QN(p); return VIEN(50, 70.5) + (q ? '' : KH(4, 4, 42, 62.5, 1.6, 0.35)) + TEN(U(p.n), 25, q ? 10.4 : 14.6, q ? 40.6 : 37, q ? 11.6 : 16, 4.4, 'al', K) + GIA(p.gia, 25, q ? 25.2 : 34.6, q ? 40.4 : 37, q ? 10.4 : 11.6, 'al', K) + GACH(p.cu, 25, q ? 35.2 : 46.6, 4.6, q ? 39 : 36, 'al', K) + T1(GH(p), 25, q ? 41.2 : 53.4, q ? 3.2 : 3.8, 31, 'al', K) + (q ? P('M4.2 48.6H11V62.4H4.2L6.8 55.5Z', K) + P('M45.8 48.6H39V62.4H45.8L43.2 55.5Z', K) + R(8, 46, 34, 14.4, 0, K, `stroke="${N}" stroke-width=".7"`) + HOP(14.2, 53, 8.4) + (TG(p) ? TEN(q, 19.6, 53.2, 21, 11.5, 4, 'al', N, 'start') : T('TẶNG', 19.6, 49.2, 3, 'al', N, 'start') + TEN(q, 19.6, 55.2, 21, 8.4, 3.4, 'al', N, 'start')) + T1(AD(p), 25, 64.9, 2.1, 39, 'al', K) : T1(AD(p), 25, 60.6, 2.2, 37, 'al', K)); }],
                ['Quà bên hông', (p) => { const q = QN(p); return VIEN(50, 70.5) + TEN(U(p.n), 25, q ? 9.4 : 12.4, 40.6, q ? 10.4 : 14.6, 4.8, 'bc', K) + GIA(p.gia, 25, q ? 22.6 : 32, 41, q ? 12.8 : 15.6, 'an', K) + (q ? P('M1.9 42.2L48.1 33V65.4A3.2 3.2 0 0 1 44.9 68.6H5.1A3.2 3.2 0 0 1 1.9 65.4Z', K) + GACH(p.cu, 4.6, 33.4, 5, 22, 'bc', K, 'start') + T1(GH(p), 29.2, 31.4, 3.3, 14, 'bc', K, 'start') + HOP(37.6, 44.2, 12.4) + (TG(p) ? '' : T1('TẶNG', 5.4, 47.6, 8, 23, 'an', N, 'start')) + TEN(q, 25, 59, 40.6, 13, 6.6, 'bc', N) + T1(AD(p), 25, 64.6, 2.9, 39, 'bc', N) : GACH(p.cu, 17.2, 48, 6.4, 23.4, 'bc', K) + T1(GH(p), 37.6, 48, 4.6, 14.4, 'bc', K) + (p.dk || !p.ad || CH ? '' : L('M6 55H44', 0.5)) + T1(AD(p), 25, 61, 3.3, 39, 'bc', K)); }]
            ];

            // === A8 THẤP 52,5 x 50 (KHUNG MICA CÓ MIẾNG HOT! PHÍA TRÊN) ===
            const VM8 = 0.7, VT = FR(() => `<rect x="0.75" y="0.75" width="51" height="48.5" rx="0" fill="none" stroke="${K}" stroke-width="${VM8}"/>`);
            const KM = (t) => VT + `<g transform="translate(26.25 25) scale(1.025) translate(-26 -25)">${t}</g>`;
            const A7T = [
                ['Vé quà', (p) => KM(QN(p) ? TEN(U(p.n), 26, 7, 45.4, 9.2, 4.6, 'le', K) + GIA(p.gia, 26, 17.3, 46, 10.2, 'le', K) + HR(p, 25.6, 'le', 3.3, 42, K, 26) + L('M4 28.5H48', 0.45, 'stroke-dasharray="1.5 1.2"') + KQ(p, 3.6, 30.2, 44.8, 12.4, 'le', { r: 0, m: 4.4, ty: 0.2 }) + T1(AD(p), 26, 45.6, 2.5, 44, 'le', K) : TEN(U(p.n), 26, 9.2, 45.4, 13.2, 5.5, 'le', K) + GIA(p.gia, 26, 23.9, 46.4, 13, 'le', K) + HR(p, 35.4, 'le', 4.3, 44, K, 26) + T1(AD(p), 26, 43.4, 3, 45, 'le', K))],
                ['Cộng quà', (p) => KM(QN(p) ? TEN(U(p.n), 26, 6.2, 45.4, 7.6, 4.3, 'le', K) + KH(3.4, 10.6, 45.2, 16.4, 0, 0.55) + GIA(p.gia, 26, 16.9, 40, 8.3, 'le', K) + HR(p, 23.9, 'le', 2.7, 40, K, 26) + KQ(p, 3.2, 29.7, 45.6, 12.7, 'le', { r: 0, m: 4.3, ty: 0.27 }) + C(26, 28.2, 3.1, N) + C(26, 28.2, 2.5, K) + NOI(26, 28.2, 1.4) + T1(AD(p), 26, 45.7, 2.4, 44, 'le', K) : TEN(U(p.n), 26, 8.2, 45.4, 11, 5.2, 'le', K) + KH(3.4, 15.2, 45.2, 18, 0, 0.55) + GIA(p.gia, 26, 24.2, 40.6, 10.9, 'le', K) + HR(p, 37.8, 'le', 3.9, 44, K, 26) + T1(AD(p), 26, 44.1, 2.8, 45, 'le', K))],
                ['Tem nổ', (p) => KM(SAO(41.2, 10.2, 8.2, 18, 0.86, K) + T1(PH(p), 41.2, 10.2, 6, 12.4, 'an', N) + (QN(p) ? TEN(U(p.n), 3.4, 9.9, 28.2, 14, 4.6, 'an', K, 'start') + GIA(p.gia, 26, 23.4, 45.4, 8.5, 'an', K) + GACH(p.cu, 26, 30.2, 3.9, 40, 'an', K) + P('M1.2 32.7H49.2L45.9 37.5L49.2 42.3H1.2Z', K) + HOP(8.6, 37.2, 7.8) + TEN(TQ(p), 14.2, 37.4, 30.4, 8, 5, 'an', N, 'start') + T1(AD(p), 26, 45.6, 2.5, 44, 'an', K) : TEN(U(p.n), 3.4, 10.3, 28.2, 14.4, 4.9, 'an', K, 'start') + GIA(p.gia, 26, 26.9, 46, 13.6, 'an', K) + GACH(p.cu, 26, 37.8, 5.8, 43, 'an', K) + T1(AD(p), 26, 44.2, 3, 45, 'an', K)))],
                ['Thẻ treo', (p) => KM(P('M1.2 1.2H12.5L1.2 8.6Z', K) + P('M50.8 1.2H39.5L50.8 8.6Z', K) + C(26, 4.9, 1.7, 'none', `stroke="${K}" stroke-width=".8"`) + (QN(p) ? TEN(U(p.n), 26, 11.7, 45.4, 8.4, 4.7, 'ba', K) + GIA(p.gia, 26, 20.9, 46, 8.7, 'ba', K) + HR(p, 28.2, 'ba', 3.4, 43, K, 26) + KQ(p, 3.4, 31.3, 45.2, 11.7, 'ba', { r: 0, m: 4.5, ty: 0.21 }) + T1(AD(p), 26, 45.7, 2.6, 44, 'ba', K) : TEN(U(p.n), 26, 13.4, 45.4, 11.2, 5.2, 'ba', K) + GIA(p.gia, 26, 26.7, 46, 12, 'ba', K) + HR(p, 37.1, 'ba', 4.5, 44, K, 26) + T1(AD(p), 26, 43.9, 3, 45, 'ba', K)))],
                ['Ruy băng gập', (p) => KM(QN(p) ? TEN(U(p.n), 26, 7, 45.4, 9, 4.3, 'al', K) + GIA(p.gia, 26, 17.3, 45.4, 9.1, 'al', K) + HR(p, 25.6, 'al', 2.9, 43, K, 26) + P('M2.6 32H10V43.2H2.6L5.4 37.6Z', K) + P('M49.4 32H42V43.2H49.4L46.6 37.6Z', K) + R(6.8, 29.7, 38.4, 11.9, 0, K, `stroke="${N}" stroke-width=".7"`) + HOP(13.2, 35.5, 7.8) + (TG(p) ? TEN(QN(p), 18.8, 35.6, 25.2, 9, 4, 'al', N, 'start') : T('TẶNG', 18.8, 32.5, 2.6, 'al', N, 'start') + TEN(QN(p), 18.8, 37.9, 25.2, 5.8, 3.4, 'al', N, 'start')) + T1(AD(p), 26, 45.8, 2.3, 44, 'al', K) : KH(2.6, 2.6, 46.8, 44.8, 0, 0.3) + TEN(U(p.n), 26, 10.2, 42.6, 11.8, 4.8, 'al', K) + GIA(p.gia, 26, 24.2, 43, 11, 'al', K) + HR(p, 35.1, 'al', 3.3, 42, K, 26) + T1(AD(p), 26, 42.3, 2.6, 42, 'al', K))],
                ['Quà bên hông', (p) => KM(QN(p) ? TEN(U(p.n), 26, 6.6, 45.4, 8.6, 5, 'bc', K) + GIA(p.gia, 26, 16.8, 45.4, 9.9, 'an', K) + P('M1.2 32.2L50.8 27.4V48.8H1.2Z', K) + GACH(p.cu, 3.5, 26.4, 5.2, 25, 'bc', K, 'start') + T1(GH(p), 48.5, 24.8, 3.7, 17, 'bc', K, 'end') + KQ(p, 2.2, 33, 47.6, 14.4, 'bc', { nen: 0, m: 6.4 }) + T1(AD(p), 26, 45.4, 3, 44, 'bc', N) : TEN(U(p.n), 26, 8.6, 45.4, 11.6, 5.5, 'bc', K) + GIA(p.gia, 26, 23.7, 45.6, 13.8, 'an', K) + HR(p, 35.4, 'bc', 4.9, 44, K, 26) + (p.dk || !p.ad || CH ? '' : L('M4.6 39.9H47.4', 0.4)) + T1(AD(p), 26, 44.3, 3.4, 45, 'bc', K))]
            ];

            const VH7 = (k, w) => P(HX(k), 'none', `stroke="${K}" stroke-width="${w}"`);
            const CL = (f) => { const i = 'pcat-k' + ++uid; return `<clipPath id="${i}"><path d="${HX(0.952)}"/></clipPath><g clip-path="url(#${i})">${f}</g>`; };
            const HS = (p) => p.hsd ? (/^hsd\b/i.test(String(p.hsd).trim()) ? String(p.hsd).trim() : 'HSD : ' + String(p.hsd).trim()) : p.ad ? AD(p) : '';
            const KH0 = (p) => !HS(p);
            const PIN2 = (p) => R(8.4, 20, 52.2, 20.6, 6, K) + GIA(p.gia, 34.5, 30.3, 47, 13.8, 'ba', N);
            const W2 = (y, h, m = 5.4) => Math.min(rg(y - h / 2, m), rg(y + h / 2, m));
            const TN2 = (p, y, h, m, f, c = K, g = 5.4) => TEN(U(p.n), 34.5, y, W2(y, h * 0.8, g), h, m, f, c);
            const HD = (p, y, z, f, c = K, g = 5.4) => T1(HS(p), 34.5, y, z, W2(y, z * 0.7, g), f, c);
            const VB = VH7(0.952, 1.8);

            const LG7 = [
                ['Đường may', (p) => VH7(0.952, 1.8) + VH7(0.885, 0.5).replace('/>', ' stroke-dasharray="2 1.3"/>') + TEN(U(p.n), 34.5, 13.4, rg(10, 9), 11, 4.8, 'ba', K) + PIN2(p) + HR(p, KH0(p) ? 47.2 : 46.2, 'ba', 4.2, KH0(p) ? 36 : 37) + T1(HS(p), 34.5, 53, 3.6, rg(54, 9), 'ba', K)],
                ['Cột phần trăm', (p) => CL(P('M0 0H23.6V60H0Z', K)) + VB + T1(PTR(p) ? 'GIẢM' : 'GIÁ', 13.4, 22.6, 5, 13, 'sa', N) + T1(PTR(p) ? PTR(p) + '%' : 'TỐT', 13, 32, 13, 17, 'sa', N) + TEN(U(p.n), 40, 12.4, 24, 14.6, 5.4, 'sa', K) + GIA(p.gia, 45, 31, 37, 16.6, 'sa', K) + GACH(p.cu, 42, 43.6, 5, 22, 'sa', K) + T1(HS(p), 39.4, 51.6, 4.2, 25, 'sa', K)],
                ['Cổ điển viền đôi', (p) => VB + VH7(0.885, 0.45) + VH7(0.86, 0.45) + TN2(p, 13.6, 9, 4.4, 'al', K, 8) + L('M16 20.4H31M38 20.4H53', 0.5) + SAO(34.5, 20.4, 1.7, 5, 0.42, K) + GIA(p.gia, 34.5, 30.4, 49, 12.4, 'al', K) + L('M16 40H31M38 40H53', 0.5) + SAO(34.5, 40, 1.7, 5, 0.42, K) + HR(p, 44.9, 'al', 2.9, 40) + HD(p, 50.2, 2.9, 'al', K, 8)],
                ['Ruy băng gập', (p) => VB + P('M7.8 24.6H13V40.6H8.6L11 32.6Z', K) + P('M61.2 24.6H56V40.6H60.4L58 32.6Z', K) + R(10.4, 22, 48.2, 16.8, 0, K, `stroke="${N}" stroke-width=".8"`) + GIA(p.gia, 34.5, 30.5, 43, 12, 'al', N) + TN2(p, 13, 11, 4.2, 'al') + HR(p, 44.8, 'al', 3.1, 38) + HD(p, 51, 3, 'al')],
                ['Giá khổng lồ', (p) => VB + TN2(p, 10.4, 8, 4.6, 'sa') + GIA(p.gia, 34.5, 28.4, 51, 20.6, 'sa', K, { r: 0.46 }) + HR(p, 43.8, 'sa', 4.4, 42) + (HS(p) ? R(19.6, 47.6, 29.8, 6, 3, K) + T1(HS(p), 34.5, 50.7, 3.9, 26, 'sa', N) : '')]
            ];

            const B7 = { lucgiac: [69, 60, LG7], ngang: [100, 46, NG7], muatang: [100, 46, MT], a8: [50, 70.5, A7], a8t: [52.5, 50, A7T] };
            const DAI = {
                ngang: [['le', 5.5, 68, 2.7, 97.3], ['sa'], ['bc'], ['le'], ['an'], ['sa', 7, 93, 4.3, 95.7], ['ba', 14, 95, 7, 97.3], ['al'], ['sa'], ['le']],
                muatang: [['sa'], ['le', 5.5, 58.6, 2.7, 97.3], ['le'], ['an', 5, 95, 2.7, 97.3, 1], ['ba', 5, 95, 2.7, 97.3, 1], ['bc'], ['sa', 5, 85, 2.7, 92.8], ['sa'], ['al'], ['bc']],
                a8: ['le', 'le', 'an', 'ba', 'al', 'bc'].map((f) => [f]),
                a8t: ['le', 'le', 'an', 'ba', 'al', 'bc'].map((f) => [f])
            };
            const DAY = {
                ngang: [[36.9, 41.6], [41, 44.1], [36.4, 43.8], [41.4, 36.2], [36, 44], [39, 38.8], [41, 39], [42.2, 42.8], [41, 44.1], [41, 41]],
                muatang: [44.1, 36.4, 36, 44.1, 44.1, 36.4, 41, 36.2, 40.6, 40.6].map((v) => [v, v]),
                a8: [[57.4, 61.2], [59.4, 61.8], [53.6, 63.4], [51, 60.8], [66.8, 62.8], [55.6, 68.6]],
                a8t: [[38.2, 42.9], [40.4, 42.7], [41, 42.5], [39.7, 43.3], [47.6, 43.4], [40.2, 48.8]]
            };

            const CHAN = (k, i, p) => {
                const cao = k === 'a8', th = k === 'a8t', km = k === 'ngang', sau = i === 5 && km;
                const [w, , M] = B7[k], q = !!QN(p), D = DAI[k][i] || DAI[k][0];
                const [f, a = cao ? 4.6 : th ? 2.6 : 5, b = w - a, c = cao ? 2.7 : th ? 1.1 : 2.7, d = w - c, tr] = D;
                const y1 = cao ? 66.8 : th ? 47.8 : sau ? 39.8 : 42.6;
                const zd = !p.ad ? 0 : cao ? 4.2 : th ? 3.8 : 3.7;
                const zk = p.dk ? (cao ? 7.2 : th ? 4.8 : 4.7) + (p.ad ? 0 : 0.6) : 0;
                const y0 = y1 - zd - zk;
                const B0 = (DAY[k][i] || DAY[k][0])[q ? 1 : 0];
                const phang = q && (km && [1, 2, 4, 8].includes(i) || (cao || th) && i === 5) || k === 'muatang' && [0, 3, 4].includes(i);
                const yb = y0 - (phang ? 0.6 : 1.2);
                const khong = !p.ad && !p.dk;
                const yk = th ? (yb - 25) / 1.025 + 25 : yb;
                const v = khong ? 1 : Math.min(1, yk / B0);
                const B = B0 * v;
                const dy = p.ad || phang || i === 3 && (cao || th) ? 0 : Math.max(0, yk - B) / 2;
                let s = '';
                V = v; DY = dy; CH = 1;
                try { s = (M[i] || M[0])[1](p); } finally { V = 1; DY = 0; CH = 0; }
                if (khong) return s;
                if (km && q && (i === 1 || i === 8) || k === 'muatang' && i === 0) s += R(94, B - 5, 3.3, 5, 0, K);
                if (q && cao && i === 5) s += R(2.7, B - 2.4, 44.6, 2.4, 0, K);
                return s + (tr ? P(`M${c} ${y0}H${d}V${y1 - 2.4}Q${d} ${y1} ${d - 2.4} ${y1}H${c + 2.4}Q${c} ${y1} ${c} ${y1 - 2.4}Z`, N) : '') +
                    (p.dk ? L(`M${c} ${y0}H${d}`, 0.6) + TEN(p.dk, (a + b) / 2, y0 + zk / 2 + 0.25, b - a, zk - 0.9, cao ? 4.2 : th ? 3.8 : 4, f, K, 'middle', 1.12) : '') +
                    (!p.ad ? '' : T1(AD(p), (a + b) / 2, y1 - zd / 2 - (p.dk ? 0.1 : 0.2), cao ? 2.8 : th ? 2.8 : 3, b - a, f, K));
            };

            return {
                names: (k) => (B7[k] ? B7[k][2].map((x) => x[0]) : []),
                clearMetrics: () => { mW = {}; mC = {}; },
                render: (k, idx, p, isPreview = true) => {
                    const cfg = B7[k];
                    if (!cfg) return '';
                    const [w, h, list] = cfg;
                    let svg = DAI[k] ? CHAN(k, idx, p) : (list[idx] || list[0])[1](p);
                    if (isPreview) svg = svg.replace(/<(?!text\b)([^>]*?)(fill|stroke)="#fff"/g, '<$1$2="#FFE600"');
                    const cut = k === 'lucgiac' ? '' : `<rect x=".08" y=".08" width="${w - 0.16}" height="${h - 0.16}" fill="none" stroke="#8a8a8a" stroke-width=".14" stroke-dasharray="1.1 1.1"/>`;
                    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="w-full h-auto block">${svg}${cut}</svg>`;
                }
            };
        })();

