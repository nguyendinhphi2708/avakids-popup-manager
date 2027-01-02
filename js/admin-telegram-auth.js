        const AdminTelegramManager = {
            SUPABASE_ID: 'TELEGRAM_AUTO_CONFIG_V1',
            LOCAL_CREDS_KEY: 'avakids_tg_local_creds_v1',
            LOCAL_PREF_KEY: 'avakids_tg_pref_config_v1',
            loadedOnce: false,
            isSending: false,
            selectedCategories: null, // null = tất cả ngành hàng
            perCategoryPages: {},
            scheduleTimes: ['07:40', '07:45'],
            cloudSynced: false,
            lastConfig: null,

            init() {
                this.loadLocalCredentials();
                this.renderTemplateSelectors();
                this.renderScheduleTimesUI();
                this.renderCategoryCheckboxes();
                if (!this.loadedOnce) {
                    this.loadedOnce = true;
                    this.loadConfig(true);
                }
            },

            TEMPLATE_STYLE_OPTIONS: [
                { value: 'shock2026', label: '🏷️ Mẫu 1: Giá Sốc 2026' },
                { value: 'flash_lightning', label: '⚡ Mẫu 2: Flash Sale Tia Sét' },
                { value: 'festival_bunting', label: '🎪 Mẫu 3: Lễ Hội Cờ Đuôi Nheo' },
                { value: 'supermarket_ticket', label: '🎟️ Mẫu 4: Vé Coupon Siêu Thị' },
                { value: 'vip_gold', label: '👑 Mẫu 5: VIP Hoàng Gia Ánh Kim' },
                { value: 'classic', label: '🐾 Mẫu 6: Chuẩn AVAKids' },
                { value: 'tet_xuan', label: '🧧 Mẫu 7: Xuân Tết (Mai Đào · Lân · Bánh Chưng)' }
            ],

            TEMPLATE_THEME_OPTIONS: [
                { value: 'pink', label: '🌸 Hồng AVAKids' },
                { value: 'red', label: '🔥 Đỏ Flash Sale' },
                { value: 'tet', label: '🧧 Đỏ Vàng Tết Xuân' },
                { value: 'blue', label: '💧 Xanh Dương' },
                { value: 'purple', label: '💜 Tím Lễ Hội' },
                { value: 'orange', label: '🧡 Cam Năng Động' }
            ],

            renderTemplateSelectors(templatesMap = null) {
                const container = document.getElementById('tg-templates-list');
                if (!container) return;
                const defaults = this.getDefaultPrefs().templates;
                const map = templatesMap || defaults;
                const rows = [
                    { scope: 'today', label: '🔥 Giá Hôm Nay', badgeCls: 'text-emerald-700' },
                    { scope: 'yesterday', label: '📉 Giá Hôm Qua', badgeCls: 'text-pink-700' },
                    { scope: 'flash', label: '⚡ Flash Sales', badgeCls: 'text-rose-700' }
                ];
                container.innerHTML = rows.map((r) => {
                    const cur = map[r.scope] || defaults[r.scope];
                    const styleVal = (typeof FlyerThemeUtils !== 'undefined') ? FlyerThemeUtils.normalizeHeaderStyle(cur.headerStyle) : cur.headerStyle;
                    const themeVal = cur.themeKey || defaults[r.scope].themeKey;
                    const styleOpts = this.TEMPLATE_STYLE_OPTIONS.map((o) =>
                        `<option value="${o.value}" ${o.value === styleVal ? 'selected' : ''}>${o.label}</option>`
                    ).join('');
                    const themeOpts = this.TEMPLATE_THEME_OPTIONS.map((o) =>
                        `<option value="${o.value}" ${o.value === themeVal ? 'selected' : ''}>${o.label}</option>`
                    ).join('');
                    return `
                        <div class="bg-white border border-slate-200/80 rounded-lg p-2 space-y-1.5">
                            <span class="text-[10.5px] font-extrabold ${r.badgeCls} block">${r.label}</span>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <select id="tg-tpl-style-${r.scope}" class="ava-input !py-1 !px-2 text-[11px] font-semibold bg-white">${styleOpts}</select>
                                <select id="tg-tpl-theme-${r.scope}" class="ava-input !py-1 !px-2 text-[11px] font-semibold bg-white">${themeOpts}</select>
                            </div>
                        </div>
                    `;
                }).join('');
            },

            openSetupGuide() {
                const modal = document.getElementById('tg-setup-guide-modal');
                if (modal) {
                    modal.classList.remove('hidden');
                    if (typeof feather !== 'undefined') feather.replace();
                }
            },

            closeSetupGuide() {
                const modal = document.getElementById('tg-setup-guide-modal');
                if (modal) modal.classList.add('hidden');
            },

            getDefaultPrefs() {
                return {
                    enabled: false,
                    scopes: ['today', 'yesterday', 'flash'],
                    categories: [],
                    perCategoryPages: {},
                    packMode: 'fill',
                    applyTime: '',
                    maxPagesPerCategory: 3,
                    topN: 20,
                    minDropPct: 5,
                    minDropVnd: 10000,
                    templates: {
                        today: { headerStyle: 'shock2026', themeKey: 'pink' },
                        yesterday: { headerStyle: 'shock2026', themeKey: 'pink' },
                        flash: { headerStyle: 'flash_lightning', themeKey: 'red' }
                    },
                    scheduleTimes: ['07:40', '07:45']
                };
            },

            normalizeTimeList(times) {
                const arr = Array.isArray(times) ? times : [];
                const cleaned = new Set();
                arr.forEach((raw) => {
                    const m = String(raw || '').trim().match(/^(\d{1,2}):(\d{1,2})$/);
                    if (!m) return;
                    const hh = Math.min(23, Math.max(0, parseInt(m[1], 10)));
                    const mm = Math.min(59, Math.max(0, parseInt(m[2], 10)));
                    cleaned.add(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
                });
                return Array.from(cleaned).sort();
            },

            toggleScheduleTime(hhmm) {
                const norm = this.normalizeTimeList([hhmm])[0];
                if (!norm) return;
                const set = new Set(this.scheduleTimes || []);
                if (set.has(norm)) {
                    set.delete(norm);
                } else {
                    set.add(norm);
                }
                this.scheduleTimes = Array.from(set).sort();
                this.renderScheduleTimesUI();
            },

            addScheduleTime() {
                const inp = document.getElementById('tg-custom-time-input');
                const val = String(inp?.value || '').trim();
                const norm = this.normalizeTimeList([val])[0];
                if (!norm) {
                    alert('Vui lòng chọn giờ hợp lệ theo định dạng HH:MM (ví dụ 08:30).');
                    return;
                }
                const set = new Set(this.scheduleTimes || []);
                set.add(norm);
                this.scheduleTimes = Array.from(set).sort();
                this.renderScheduleTimesUI();
                Utils.showToast(`Đã thêm giờ gửi: ${norm}`);
            },

            removeScheduleTime(hhmm) {
                this.scheduleTimes = (this.scheduleTimes || []).filter((t) => t !== hhmm);
                this.renderScheduleTimesUI();
            },

            renderScheduleTimesUI() {
                const activeSet = new Set(this.scheduleTimes || []);
                document.querySelectorAll('#tg-preset-times [data-tg-time]').forEach((btn) => {
                    const t = btn.getAttribute('data-tg-time');
                    const on = activeSet.has(t);
                    btn.className = on
                        ? 'px-2 py-0.5 rounded-md border border-emerald-600 bg-emerald-600 text-[10.5px] font-bold text-white cursor-pointer transition shadow-sm'
                        : 'px-2 py-0.5 rounded-md border border-slate-200 bg-white text-[10.5px] font-bold text-slate-700 hover:border-emerald-400 cursor-pointer transition';
                });

                const pillsEl = document.getElementById('tg-schedule-pills');
                if (!pillsEl) return;
                if (activeSet.size === 0) {
                    pillsEl.innerHTML = '<span class="text-[10.5px] text-amber-700 font-semibold">Chưa chọn khung giờ gửi nào (bấm giờ ở trên hoặc + Thêm giờ).</span>';
                    return;
                }
                pillsEl.innerHTML = Array.from(activeSet).sort().map((t) => {
                    const hh = parseInt(t.split(':')[0], 10);
                    const periodHint = hh < 12 ? 'sáng' : (hh < 14 ? 'trưa' : (hh < 18 ? 'chiều' : 'tối'));
                    return `
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-[10.5px] font-bold tabular-nums">
                            <span>⏰ ${Utils.escapeHTML(t)} <span class="font-normal text-emerald-700">(${periodHint})</span></span>
                            <button type="button" onclick="AdminTelegramManager.removeScheduleTime('${Utils.escapeHTML(t)}')" class="text-emerald-700 hover:text-rose-700 font-black px-0.5 cursor-pointer" title="Xóa giờ ${Utils.escapeHTML(t)}">×</button>
                        </span>
                    `;
                }).join('');
            },

            toggleCategoryDropdown(evt) {
                if (evt) evt.stopPropagation();
                const menu = document.getElementById('tg-cat-dropdown-menu');
                if (menu) menu.classList.toggle('hidden');
            },

            selectAllCategories(selectAll) {
                const allCats = (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.zaloAllCategories))
                    ? AdminDealTracker.zaloAllCategories
                    : [];
                this.selectedCategories = selectAll ? null : new Set();
                if (selectAll && allCats.length > 0) {
                    // null = tất cả ngành hàng (tự nhận cả ngành mới)
                    this.selectedCategories = null;
                }
                this.renderCategoryCheckboxes();
            },

            onCategoryCheckboxChange() {
                const listEl = document.getElementById('tg-cat-checkbox-list');
                const allCats = (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.zaloAllCategories))
                    ? AdminDealTracker.zaloAllCategories
                    : [];
                if (!listEl) return;
                const picked = new Set();
                listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
                    if (cb.checked) picked.add(cb.value);
                });
                if (allCats.length > 0 && picked.size === allCats.length) {
                    this.selectedCategories = null;
                } else {
                    this.selectedCategories = picked;
                }
                this.renderCategoryCheckboxes();
            },

            onCategoryPagesChange(idx, val) {
                const allCats = (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.zaloAllCategories))
                    ? AdminDealTracker.zaloAllCategories
                    : [];
                const cat = allCats[idx];
                if (!cat) return;
                if (!this.perCategoryPages || typeof this.perCategoryPages !== 'object') {
                    this.perCategoryPages = {};
                }
                const num = parseInt(val, 10);
                if (!val || isNaN(num) || num <= 0) {
                    delete this.perCategoryPages[cat];
                } else {
                    this.perCategoryPages[cat] = Math.min(99, num);
                }
                this.renderCategoryCheckboxes();
            },

            renderCategoryCheckboxes() {
                const listEl = document.getElementById('tg-cat-checkbox-list');
                const labelEl = document.getElementById('tg-cat-dropdown-label');
                const allCats = (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.zaloAllCategories))
                    ? AdminDealTracker.zaloAllCategories
                    : [];
                const isAll = this.selectedCategories === null;
                const selectedSet = isAll ? new Set(allCats) : (this.selectedCategories || new Set());
                const perPages = (this.perCategoryPages && typeof this.perCategoryPages === 'object') ? this.perCategoryPages : {};
                const pageChoices = [
                    { v: '', l: 'Mặc định' },
                    { v: '1', l: '1 tr' },
                    { v: '2', l: '2 tr' },
                    { v: '3', l: '3 tr' },
                    { v: '4', l: '4 tr' },
                    { v: '5', l: '5 tr' },
                    { v: '10', l: '10 tr' },
                    { v: '99', l: 'Tất cả' }
                ];

                if (listEl) {
                    if (allCats.length === 0) {
                        listEl.innerHTML = '<div class="text-slate-400 text-[10.5px] py-2 text-center">Đang tải danh sách ngành hàng...</div>';
                    } else {
                        listEl.innerHTML = allCats.map((cat, idx) => {
                            const checked = selectedSet.has(cat) ? 'checked' : '';
                            const curPg = perPages[cat] ? String(perPages[cat]) : '';
                            const opts = pageChoices.map((c) =>
                                `<option value="${c.v}" ${c.v === curPg ? 'selected' : ''}>${c.l}</option>`
                            ).join('');
                            return `
                                <div class="flex items-center justify-between gap-2 px-2 py-1 rounded-lg hover:bg-emerald-50/70">
                                    <label class="flex items-center gap-2 cursor-pointer select-none flex-1 min-w-0">
                                        <input type="checkbox" id="tg-cat-cb-${idx}" value="${Utils.escapeHTML(cat)}" ${checked} onchange="AdminTelegramManager.onCategoryCheckboxChange()" class="w-3.5 h-3.5 rounded accent-emerald-600 cursor-pointer shrink-0">
                                        <span class="truncate font-medium text-slate-700">${Utils.escapeHTML(cat)}</span>
                                    </label>
                                    <select onchange="AdminTelegramManager.onCategoryPagesChange(${idx}, this.value)" onclick="event.stopPropagation()" class="text-[10px] font-bold border border-slate-200 rounded-md px-1 py-0.5 bg-white text-slate-700 shrink-0 cursor-pointer" title="Số trang riêng cho ngành ${Utils.escapeHTML(cat)}">${opts}</select>
                                </div>
                            `;
                        }).join('');
                    }
                }
                const customPgCount = Object.keys(perPages).filter((k) => selectedSet.has(k) && perPages[k] > 0).length;
                const customSuffix = customPgCount > 0 ? ` (${customPgCount} ngành chỉnh trang)` : '';
                if (labelEl) {
                    if (isAll || (allCats.length > 0 && selectedSet.size === allCats.length)) {
                        labelEl.textContent = (allCats.length > 0
                            ? `Tất cả ngành hàng (${allCats.length})`
                            : 'Tất cả ngành hàng') + customSuffix;
                    } else if (selectedSet.size === 0) {
                        labelEl.textContent = 'Chưa chọn ngành hàng nào (0)';
                    } else if (selectedSet.size === 1) {
                        labelEl.textContent = Array.from(selectedSet)[0] + customSuffix;
                    } else {
                        labelEl.textContent = `Đã chọn ${selectedSet.size}/${allCats.length || selectedSet.size} ngành hàng` + customSuffix;
                    }
                }
            },

            getLocalCredentials() {
                try {
                    const raw = localStorage.getItem(this.LOCAL_CREDS_KEY);
                    const parsed = raw ? JSON.parse(raw) : {};
                    const tokenInput = document.getElementById('tg-bot-token');
                    const chatInput = document.getElementById('tg-chat-id');
                    return {
                        botToken: String(tokenInput?.value || parsed.botToken || '').trim(),
                        chatId: String(chatInput?.value || parsed.chatId || '').trim()
                    };
                } catch (_) {
                    return { botToken: '', chatId: '' };
                }
            },

            loadLocalCredentials() {
                try {
                    const raw = localStorage.getItem(this.LOCAL_CREDS_KEY);
                    if (!raw) return;
                    const parsed = JSON.parse(raw);
                    const tokenInput = document.getElementById('tg-bot-token');
                    const chatInput = document.getElementById('tg-chat-id');
                    if (tokenInput && parsed.botToken && !tokenInput.value) tokenInput.value = parsed.botToken;
                    if (chatInput && parsed.chatId && !chatInput.value) chatInput.value = parsed.chatId;
                    this.refreshStatusBadge();
                } catch (_) {}
            },

            saveLocalCredentials() {
                try {
                    const tokenInput = document.getElementById('tg-bot-token');
                    const chatInput = document.getElementById('tg-chat-id');
                    const botToken = String(tokenInput?.value || '').trim();
                    const chatId = String(chatInput?.value || '').trim();
                    localStorage.setItem(this.LOCAL_CREDS_KEY, JSON.stringify({ botToken, chatId }));
                    this.refreshStatusBadge();
                } catch (_) {}
            },

            refreshStatusBadge(serverTg = null) {
                const statusEl = document.getElementById('tg-config-status');
                if (!statusEl) return;
                const enabled = Boolean(document.getElementById('tg-auto-enabled')?.checked);
                if (this.cloudSynced) {
                    statusEl.textContent = enabled ? 'Cloud OK • Đang bật lịch' : 'Cloud OK • Đang tắt lịch';
                    statusEl.className = enabled
                        ? 'text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0'
                        : 'text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0';
                    return;
                }
                const local = this.getLocalCredentials();
                const hasServer = Boolean(serverTg && serverTg.hasBotToken && serverTg.hasChatId);
                if (local.botToken && local.chatId) {
                    const preview = local.chatId.length > 4 ? '***' + local.chatId.slice(-4) : local.chatId;
                    statusEl.textContent = `Test cục bộ (${preview})`;
                    statusEl.className = 'text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 shrink-0';
                } else if (hasServer) {
                    statusEl.textContent = 'Apps Script OK';
                    statusEl.className = 'text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0';
                } else {
                    statusEl.textContent = 'Dùng GitHub Secrets';
                    statusEl.className = 'text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 shrink-0';
                }
            },

            async detectChatId() {
                const { botToken } = this.getLocalCredentials();
                if (!botToken) {
                    alert('Vui lòng dán Bot Token của @AVAKID_POPUP_BOT vào ô Token ở trên trước nhé.');
                    return;
                }
                const btn = document.getElementById('btn-detect-tg-chatid');
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Đang tìm...';
                }
                try {
                    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/getUpdates?limit=20&t=${Date.now()}`);
                    const data = await res.json();
                    if (!data || !data.ok) throw new Error(data?.description || 'Token Bot không hợp lệ');
                    const updates = Array.isArray(data.result) ? data.result : [];
                    let foundChat = null;
                    for (let i = updates.length - 1; i >= 0; i--) {
                        const u = updates[i];
                        const c = u?.message?.chat || u?.channel_post?.chat || u?.my_chat_member?.chat || u?.callback_query?.message?.chat;
                        if (c && c.id !== undefined) {
                            foundChat = c;
                            break;
                        }
                    }
                    if (!foundChat) {
                        alert('Chưa thấy tin nhắn mới nào tới bot.\n\nHãy mở Telegram, tìm @AVAKID_POPUP_BOT (hoặc thêm bot vào nhóm), nhắn "/start" rồi bấm lại "🔍 Lấy Chat ID".');
                        return;
                    }
                    const chatInput = document.getElementById('tg-chat-id');
                    if (chatInput) chatInput.value = String(foundChat.id);
                    this.saveLocalCredentials();
                    const chatName = foundChat.title || foundChat.username || foundChat.first_name || foundChat.id;
                    Utils.showToast(`Đã lấy Chat ID: ${foundChat.id} (${chatName})`);
                } catch (err) {
                    alert('Không lấy được Chat ID: ' + (err.message || err));
                } finally {
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = '🔍 Lấy Chat ID';
                    }
                }
            },

            collectConfigFromUI() {
                const scopes = [];
                if (document.getElementById('tg-scope-today')?.checked) scopes.push('today');
                if (document.getElementById('tg-scope-yesterday')?.checked) scopes.push('yesterday');
                if (document.getElementById('tg-scope-flash')?.checked) scopes.push('flash');

                const allCats = (typeof AdminDealTracker !== 'undefined' && Array.isArray(AdminDealTracker.zaloAllCategories))
                    ? AdminDealTracker.zaloAllCategories
                    : [];
                const categories = (this.selectedCategories === null || (allCats.length > 0 && this.selectedCategories.size === allCats.length))
                    ? []
                    : Array.from(this.selectedCategories || []);

                const packMode = document.getElementById('tg-pack-mode')?.value === 'split' ? 'split' : 'fill';
                const applyTime = String(document.getElementById('tg-apply-time')?.value || '').trim();
                const maxPagesRaw = parseInt(document.getElementById('tg-max-pages-select')?.value || '3', 10);
                const maxPagesPerCategory = Math.min(99, Math.max(1, isNaN(maxPagesRaw) ? 3 : maxPagesRaw));
                const topN = Math.min(100, Math.max(1, parseInt(document.getElementById('tg-top-n')?.value || '20', 10) || 20));
                const minDropPct = Math.max(0, Number(document.getElementById('tg-min-pct')?.value || 0) || 0);
                const minDropVnd = Math.max(0, Number(document.getElementById('tg-min-vnd')?.value || 0) || 0);
                const scheduleTimes = this.normalizeTimeList(this.scheduleTimes);

                const defTpls = this.getDefaultPrefs().templates;
                const templates = {};
                ['today', 'yesterday', 'flash'].forEach((sc) => {
                    const styleVal = document.getElementById(`tg-tpl-style-${sc}`)?.value || defTpls[sc].headerStyle;
                    const themeVal = document.getElementById(`tg-tpl-theme-${sc}`)?.value || defTpls[sc].themeKey;
                    templates[sc] = {
                        headerStyle: (typeof FlyerThemeUtils !== 'undefined') ? FlyerThemeUtils.normalizeHeaderStyle(styleVal) : styleVal,
                        themeKey: (typeof FlyerThemeUtils !== 'undefined' && FlyerThemeUtils.THEMES[themeVal]) ? themeVal : defTpls[sc].themeKey
                    };
                });

                const cleanPerCat = {};
                const activeSet = categories.length > 0 ? new Set(categories) : null;
                Object.entries(this.perCategoryPages || {}).forEach(([k, v]) => {
                    const n = parseInt(v, 10);
                    if (!isNaN(n) && n > 0 && (!activeSet || activeSet.has(k))) {
                        cleanPerCat[k] = Math.min(99, n);
                    }
                });

                return {
                    enabled: Boolean(document.getElementById('tg-auto-enabled')?.checked),
                    scopes,
                    categories,
                    perCategoryPages: cleanPerCat,
                    packMode,
                    applyTime,
                    maxPagesPerCategory,
                    topN,
                    minDropPct,
                    minDropVnd,
                    templates,
                    scheduleTimes,
                    updatedAt: new Date().toISOString()
                };
            },

            applyConfigUI(tg) {
                if (!tg) return;
                this._lastServerTg = tg;
                this.lastConfig = tg;
                const enabledEl = document.getElementById('tg-auto-enabled');
                const packEl = document.getElementById('tg-pack-mode');
                const applyTimeEl = document.getElementById('tg-apply-time');
                const pctEl = document.getElementById('tg-min-pct');
                const vndEl = document.getElementById('tg-min-vnd');
                const topEl = document.getElementById('tg-top-n');
                const maxPgEl = document.getElementById('tg-max-pages-select');
                const lastEl = document.getElementById('tg-last-sent-info');

                if (enabledEl) enabledEl.checked = Boolean(tg.enabled);
                if (packEl) packEl.value = tg.packMode === 'split' ? 'split' : 'fill';
                if (applyTimeEl) applyTimeEl.value = String(tg.applyTime || '').trim();
                if (pctEl) pctEl.value = tg.minDropPct ?? 5;
                if (vndEl) vndEl.value = tg.minDropVnd ?? 10000;
                if (topEl) topEl.value = tg.topN ?? 20;
                if (maxPgEl) {
                    const v = String(Math.min(99, Math.max(1, parseInt(tg.maxPagesPerCategory ?? 3, 10) || 3)));
                    if (!Array.from(maxPgEl.options).some((o) => o.value === v)) {
                        const opt = document.createElement('option');
                        opt.value = v;
                        opt.textContent = v === '99' ? 'Tất cả trang' : `${v} trang`;
                        maxPgEl.appendChild(opt);
                    }
                    maxPgEl.value = v;
                }

                const defTpls = this.getDefaultPrefs().templates;
                const mergedTpls = {
                    today: { ...defTpls.today, ...(tg.templates?.today || {}) },
                    yesterday: { ...defTpls.yesterday, ...(tg.templates?.yesterday || {}) },
                    flash: { ...defTpls.flash, ...(tg.templates?.flash || {}) }
                };
                this.renderTemplateSelectors(mergedTpls);

                const scopes = Array.isArray(tg.scopes) && tg.scopes.length > 0
                    ? new Set(tg.scopes)
                    : new Set(['today', 'yesterday', 'flash']);
                const cbToday = document.getElementById('tg-scope-today');
                const cbYest = document.getElementById('tg-scope-yesterday');
                const cbFlash = document.getElementById('tg-scope-flash');
                if (cbToday) cbToday.checked = scopes.has('today');
                if (cbYest) cbYest.checked = scopes.has('yesterday');
                if (cbFlash) cbFlash.checked = scopes.has('flash');

                const catsArr = Array.isArray(tg.categories) ? tg.categories.filter(Boolean) : [];
                this.selectedCategories = catsArr.length === 0 ? null : new Set(catsArr);
                this.perCategoryPages = (tg.perCategoryPages && typeof tg.perCategoryPages === 'object')
                    ? { ...tg.perCategoryPages }
                    : {};
                this.renderCategoryCheckboxes();

                const times = Array.isArray(tg.scheduleTimes) && tg.scheduleTimes.length > 0
                    ? this.normalizeTimeList(tg.scheduleTimes)
                    : ['07:40', '07:45'];
                this.scheduleTimes = times;
                this.renderScheduleTimesUI();

                this.refreshStatusBadge(tg);

                if (lastEl && !this.isSending) {
                    const scopeNames = { today: 'Giá Hôm Nay', yesterday: 'Giá Hôm Qua', flash: 'Flash Sales' };
                    const chosenScopes = Array.from(scopes).map((s) => scopeNames[s] || s).join(' + ') || 'Chưa chọn';
                    const catDesc = catsArr.length === 0 ? 'Tất cả ngành' : `${catsArr.length} ngành`;
                    const packDesc = (tg.packMode === 'split') ? 'Tách ngành' : 'Lấp đầy 12/trang';
                    const timeDesc = times.length > 0 ? times.join(', ') : 'Chưa đặt giờ';
                    const pageDesc = (tg.maxPagesPerCategory ?? 3) >= 99 ? 'Tất cả trang/ngành' : `${tg.maxPagesPerCategory ?? 3} trang/ngành`;
                    const statusTag = tg.enabled ? '<span class="text-emerald-700 font-bold">ĐANG BẬT</span>' : '<span class="text-slate-500 font-bold">ĐANG TẮT</span>';
                    lastEl.innerHTML = `${statusTag} • <strong>${Utils.escapeHTML(chosenScopes)}</strong> • ${Utils.escapeHTML(packDesc)} • ${Utils.escapeHTML(catDesc)} • ${Utils.escapeHTML(pageDesc)} • Giờ: <strong>${Utils.escapeHTML(timeDesc)}</strong><div id="tg-gh-run-status" class="mt-1 text-[10.5px] text-slate-500"></div>`;
                    this.fetchLatestGithubRunStatus();
                }
            },

            async fetchLatestGithubRunStatus() {
                const el = document.getElementById('tg-gh-run-status');
                if (!el) return;
                const actionsUrl = 'https://github.com/nguyendinhphi2708/avakids-popup-manager/actions/workflows/telegram-daily-deals.yml';
                try {
                    const res = await fetch('https://api.github.com/repos/nguyendinhphi2708/avakids-popup-manager/actions/workflows/telegram-daily-deals.yml/runs?per_page=1', { cache: 'no-store' });
                    if (!res.ok) return;
                    const data = await res.json();
                    const run = Array.isArray(data?.workflow_runs) ? data.workflow_runs[0] : null;
                    if (!run) {
                        el.innerHTML = `Bot GitHub chưa có lần chạy nào. <a href="${actionsUrl}" target="_blank" rel="noopener" class="text-sky-700 underline font-semibold">Mở GitHub Actions ↗</a>`;
                        return;
                    }
                    const dt = new Date(run.updated_at || run.created_at).toLocaleString('vi-VN');
                    const evLabel = run.event === 'schedule' ? 'Tự động' : 'Chạy tay';
                    const stLabel = run.status !== 'completed'
                        ? '⏳ Đang chạy'
                        : (run.conclusion === 'success' ? '✅ Thành công' : `❌ Lỗi (${run.conclusion})`);
                    el.innerHTML = `Bot GitHub gần nhất: <strong>${Utils.escapeHTML(dt)}</strong> (${evLabel}) • ${stLabel} • <a href="${Utils.escapeHTML(run.html_url || actionsUrl)}" target="_blank" rel="noopener" class="text-sky-700 underline font-semibold">Xem log ↗</a>`;
                } catch (_) {}
            },

            async loadConfig(silent = true) {
                // 1. Nạp bản lưu cục bộ ngay lập tức nếu có
                try {
                    const rawLocal = localStorage.getItem(this.LOCAL_PREF_KEY);
                    if (rawLocal) {
                        this.applyConfigUI(JSON.parse(rawLocal));
                    } else {
                        this.applyConfigUI(this.getDefaultPrefs());
                    }
                } catch (_) {
                    this.applyConfigUI(this.getDefaultPrefs());
                }

                // 2. Đồng bộ từ Supabase bảng popup_templates (không chứa Token bảo mật)
                if (supabaseClient) {
                    try {
                        const { data, error } = await supabaseClient.from('popup_templates').select('id, config');
                        if (!error && Array.isArray(data)) {
                            let cloudCfg = null;
                            const dedicated = data.find((r) => r.id === this.SUPABASE_ID && r.config);
                            if (dedicated) {
                                cloudCfg = dedicated.config;
                            } else {
                                const fb = data.find((r) => r.config && r.config._telegramAutoConfigV1);
                                if (fb) cloudCfg = fb.config._telegramAutoConfigV1;
                            }
                            if (cloudCfg) {
                                this.cloudSynced = true;
                                try { localStorage.setItem(this.LOCAL_PREF_KEY, JSON.stringify(cloudCfg)); } catch (_) {}
                                this.applyConfigUI(cloudCfg);
                            }
                        }
                    } catch (err) {
                        if (!silent) alert('Không tải được cấu hình Telegram từ Supabase: ' + (err.message || err));
                    }
                }

                // 3. Nếu Apps Script có cấu hình, đọc thông tin tham khảo im lặng
                const webAppUrl = typeof AdminSyncManager !== 'undefined' ? AdminSyncManager.getWebAppUrl() : '';
                if (webAppUrl && !this.cloudSynced) {
                    try {
                        const sep = webAppUrl.includes('?') ? '&' : '?';
                        const res = await fetch(`${webAppUrl}${sep}action=telegram_config&t=${Date.now()}`, { cache: 'no-store' });
                        const data = await res.json();
                        if (data && data.ok && data.telegram) {
                            this.refreshStatusBadge(data.telegram);
                        }
                    } catch (_) {}
                }
            },

            async saveConfig() {
                this.saveLocalCredentials();
                const cfg = this.collectConfigFromUI();
                if (cfg.scopes.length === 0) {
                    alert('Vui lòng chọn ít nhất 1 loại nội dung cần gửi (Giá Hôm Nay / Giá Hôm Qua / Flash Sales).');
                    return;
                }
                if (this.selectedCategories !== null && this.selectedCategories.size === 0) {
                    alert('Bạn đang bỏ chọn hết Ngành hàng. Hãy chọn ít nhất 1 ngành hoặc bấm "Chọn hết".');
                    return;
                }
                if (cfg.enabled && cfg.scheduleTimes.length === 0) {
                    alert('Vui lòng chọn hoặc thêm ít nhất 1 khung giờ gửi tự động.');
                    return;
                }

                try {
                    localStorage.setItem(this.LOCAL_PREF_KEY, JSON.stringify(cfg));
                } catch (_) {}

                if (!supabaseClient) {
                    alert('Chưa kết nối Supabase!');
                    return;
                }

                let activeUser = AuthManager.user;
                if (!activeUser) {
                    const { data: sess } = await supabaseClient.auth.getSession();
                    activeUser = sess?.session?.user || null;
                }
                if (!activeUser) {
                    alert('Vui lòng đăng nhập tài khoản Quản trị trước khi lưu cấu hình lên Cloud!');
                    return;
                }

                const btn = document.getElementById('btn-save-tg');
                if (btn) btn.disabled = true;
                try {
                    const nowIso = new Date().toISOString();
                    const payload = {
                        id: this.SUPABASE_ID,
                        name: 'Cấu hình Telegram Bot tự động',
                        config: cfg,
                        updated_at: nowIso,
                        updated_by: activeUser.id
                    };

                    const { error } = await supabaseClient.from('popup_templates').upsert(payload, { onConflict: 'id' });
                    if (error) {
                        // Fallback tương tự Form Đơn Hàng nếu bảng popup_templates giới hạn id cố định
                        const tplStore = (typeof TemplateEngine !== 'undefined' && TemplateEngine.templates) ? TemplateEngine.templates : {};
                        const fallbackId = ['A8', 'A6', 'NGANG', 'GIAMNGAY', 'TRON'].find((k) => tplStore[k]) || 'A8';
                        const baseTpl = JSON.parse(JSON.stringify(tplStore[fallbackId] || {}));
                        baseTpl._telegramAutoConfigV1 = cfg;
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

                    this.cloudSynced = true;
                    this.applyConfigUI(cfg);
                    Utils.showToast('Đã lưu cấu hình Telegram lên Cloud Supabase!');
                } catch (err) {
                    alert('Lỗi lưu cấu hình Telegram lên Supabase: ' + (err.message || err));
                } finally {
                    if (btn) btn.disabled = false;
                }
            },

            async postTelegramTextDirect(botToken, chatId, text) {
                const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        chat_id: chatId,
                        text,
                        disable_web_page_preview: true
                    })
                });
                const data = await res.json();
                if (!data || !data.ok) throw new Error(data?.description || `HTTP ${res.status}`);
            },

            async postTelegramCategoryPagesDirect(botToken, chatId, catBundle, scope) {
                const pages = catBundle.pages || [];
                if (pages.length === 0) return 0;
                const labelPrefix = scope === 'yesterday'
                    ? '📉 DEAL HOT HÔM QUA'
                    : (scope === 'flash' ? '⚡ FLASH SALES HÔM NAY' : '🔥 DEAL HOT HÔM NAY');

                if (pages.length === 1) {
                    const pg = pages[0];
                    await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pg);
                    const fd = new FormData();
                    fd.append('chat_id', chatId);
                    fd.append('caption', `${labelPrefix} — ${catBundle.categoryName} (${pg.items.length} SP | Trang 1/${pg.totalCatPages})`);
                    fd.append('photo', pg.pngBlob, pg.fileName);
                    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendPhoto`, { method: 'POST', body: fd });
                    const data = await res.json();
                    if (!data || !data.ok) throw new Error(data?.description || `sendPhoto HTTP ${res.status}`);
                    return 1;
                }

                const fd = new FormData();
                const media = [];
                for (let i = 0; i < pages.length; i++) {
                    const pg = pages[i];
                    await AdminDealTracker.ensureAlbumPageCanvasAndBlob(pg);
                    const fieldName = `page_${i}`;
                    fd.append(fieldName, pg.pngBlob, pg.fileName);
                    media.push({
                        type: 'photo',
                        media: `attach://${fieldName}`,
                        caption: i === 0
                            ? `${labelPrefix} — ${catBundle.categoryName} (${pages.length} trang ảnh 4×3, tổng ${catBundle.totalEligible} deal)`
                            : ''
                    });
                }
                fd.append('chat_id', chatId);
                fd.append('media', JSON.stringify(media));
                const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMediaGroup`, { method: 'POST', body: fd });
                const data = await res.json();
                if (!data || !data.ok) throw new Error(data?.description || `sendMediaGroup HTTP ${res.status}`);
                return pages.length;
            },

            async send4x3ReportNow(mode = 'config') {
                if (this.isSending) return;
                this.saveLocalCredentials();
                const local = this.getLocalCredentials();
                const lastEl = document.getElementById('tg-last-sent-info');
                const cfg = this.collectConfigFromUI();

                if (!local.botToken || !local.chatId) {
                    const detailsEl = document.getElementById('tg-local-creds-details');
                    if (detailsEl) detailsEl.open = true;
                    alert('Để gửi test trực tiếp từ trình duyệt, vui lòng nhập Bot Token & Chat ID trong mục "🔐 Gửi test trực tiếp từ trình duyệt".\n\nNếu bạn đã lưu vào GitHub Secrets và chỉ muốn chạy tự động theo lịch, chỉ cần bấm "Lưu cấu hình lên Cloud" và chạy trên tab Actions của GitHub.');
                    return;
                }

                if (!AdminDealTracker.rows || AdminDealTracker.rows.length === 0) {
                    Utils.showToast('Đang tải dữ liệu giá từ Supabase trước khi tạo ảnh...');
                    await AdminDealTracker.loadAnalytics(false);
                }

                this.isSending = true;
                const btns = ['btn-send-tg-yest', 'btn-send-tg-today', 'btn-send-tg-flash', 'btn-send-tg-now'].map((id) => document.getElementById(id)).filter(Boolean);
                btns.forEach((b) => { b.disabled = true; });

                try {
                    const scopes = mode === 'config'
                        ? (cfg.scopes.length > 0 ? cfg.scopes : ['today'])
                        : (mode === 'both' ? ['yesterday', 'today'] : [mode]);
                    let totalMsgs = 0;
                    let totalPhotos = 0;

                    for (const sc of scopes) {
                        const titleLabel = sc === 'yesterday'
                            ? 'Deal Hot Hôm Qua'
                            : (sc === 'flash' ? 'Flash Sales Hôm Nay' : 'Deal Hot Hôm Nay');
                        if (lastEl) lastEl.textContent = `⏳ Đang dựng Tin 1 & ảnh 4×3 cho ${titleLabel}...`;
                        const tplCfg = cfg.templates?.[sc] || {};
                        const payload = AdminDealTracker.buildTelegramReportPayload(sc, cfg.maxPagesPerCategory, cfg.topN, {
                            categories: cfg.categories,
                            perCategoryPages: cfg.perCategoryPages,
                            packMode: cfg.packMode,
                            applyTime: cfg.applyTime,
                            headerStyle: tplCfg.headerStyle,
                            themeKey: tplCfg.themeKey,
                            minDropPct: cfg.minDropPct,
                            minDropVnd: cfg.minDropVnd
                        });

                        for (const msg of payload.textMessages) {
                            await this.postTelegramTextDirect(local.botToken, local.chatId, msg);
                            totalMsgs++;
                            await new Promise((r) => setTimeout(r, 350));
                        }

                        for (let ci = 0; ci < payload.pagesByCategory.length; ci++) {
                            const catBundle = payload.pagesByCategory[ci];
                            if (lastEl) {
                                lastEl.textContent = `⏳ [${titleLabel}] Đang vẽ & gửi ảnh nhóm ${ci + 1}/${payload.pagesByCategory.length}: ${catBundle.categoryName} (${catBundle.pages.length} trang)...`;
                            }
                            const sentImgs = await this.postTelegramCategoryPagesDirect(local.botToken, local.chatId, catBundle, sc);
                            totalPhotos += sentImgs;
                            await new Promise((r) => setTimeout(r, 650));
                        }
                    }

                    const nowStr = new Date().toLocaleString('vi-VN');
                    if (lastEl) {
                        lastEl.innerHTML = `✅ Đã gửi test thành công lúc <strong>${nowStr}</strong>: ${totalMsgs} tin text + <strong>${totalPhotos} trang ảnh 4×3</strong>.`;
                    }
                    Utils.showToast(`Đã gửi Telegram thành công (${totalPhotos} ảnh 4×3)!`);
                } catch (err) {
                    if (lastEl) {
                        lastEl.innerHTML = `<span class="text-rose-600 font-semibold">Lỗi gửi Telegram:</span> ${Utils.escapeHTML(err.message || String(err))}`;
                    }
                    alert('Lỗi gửi Telegram: ' + (err.message || String(err)));
                } finally {
                    this.isSending = false;
                    btns.forEach((b) => { b.disabled = false; });
                    this.refreshStatusBadge(this._lastServerTg);
                }
            },

            async sendNow() {
                return this.send4x3ReportNow('config');
            }
        };

        const AuthManager = {
            user: null,
            async checkSession() {
                if (!supabaseClient) return;
                const { data } = await supabaseClient.auth.getSession();
                if (data && data.session) {
                    this.user = data.session.user;
                    this.updateUI();
                }
            },
            async login() {
                if (!supabaseClient) {
                    alert("Chưa cấu hình Supabase Client!");
                    return;
                }
                const email = document.getElementById("admin-email").value.trim();
                const password = document.getElementById("admin-password").value.trim();
                const btn = document.getElementById("btn-admin-login");
                if (btn) {
                    btn.disabled = true;
                    btn.innerText = "Đang đăng nhập...";
                }
                try {
                    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
                    if (error) alert("Đăng nhập thất bại: " + error.message);
                    else {
                        this.user = data.user;
                        this.updateUI();
                        VisualDesigner.init();
                        AdminSyncManager.init();
                        AdminDealTracker.init();
                        AdminTelegramManager.init();
                    }
                } finally {
                    if (btn) {
                        btn.disabled = false;
                        btn.innerText = "Đăng nhập";
                    }
                }
            },
            async logout() {
                if (supabaseClient) await supabaseClient.auth.signOut();
                // Dọn sạch token phiên Supabase còn sót trong localStorage/sessionStorage (nếu có)
                try {
                    [localStorage, sessionStorage].forEach((store) => {
                        if (!store) return;
                        Object.keys(store).forEach((k) => {
                            if (/^sb-.*-auth-token/i.test(k)) store.removeItem(k);
                        });
                    });
                } catch (_) {}
                AdminSyncManager.stopPolling();
                AdminSyncManager.stopElapsedTimer();
                const pwInp = document.getElementById('admin-password');
                if (pwInp) pwInp.value = '';
                this.toggleChangePasswordBox(false);
                this.user = null;
                this.updateUI();
                App.switchView('user');
            },
            toggleChangePasswordBox(forceOpen) {
                const box = document.getElementById('admin-change-password-box');
                const msgEl = document.getElementById('admin-change-pw-msg');
                const newInp = document.getElementById('admin-new-password');
                const cfmInp = document.getElementById('admin-confirm-password');
                if (!box) return;
                const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : box.classList.contains('hidden');
                box.classList.toggle('hidden', !shouldOpen);
                if (!shouldOpen) {
                    if (newInp) newInp.value = '';
                    if (cfmInp) cfmInp.value = '';
                    if (msgEl) {
                        msgEl.classList.add('hidden');
                        msgEl.textContent = '';
                    }
                } else {
                    if (newInp) setTimeout(() => newInp.focus(), 30);
                }
            },
            setChangePasswordMsg(text, isError) {
                const msgEl = document.getElementById('admin-change-pw-msg');
                if (!msgEl) return;
                if (!text) {
                    msgEl.classList.add('hidden');
                    msgEl.textContent = '';
                    return;
                }
                msgEl.className = isError
                    ? 'text-xs font-semibold px-3 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200'
                    : 'text-xs font-semibold px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200';
                msgEl.textContent = text;
            },
            async changePassword() {
                if (!supabaseClient || !this.user) {
                    this.setChangePasswordMsg('Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.', true);
                    return;
                }
                const newPw = document.getElementById('admin-new-password')?.value || '';
                const confirmPw = document.getElementById('admin-confirm-password')?.value || '';

                if (!newPw || newPw.length < 6) {
                    this.setChangePasswordMsg('Mật khẩu mới phải có ít nhất 6 ký tự.', true);
                    return;
                }
                if (newPw !== confirmPw) {
                    this.setChangePasswordMsg('Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.', true);
                    return;
                }

                const btn = document.getElementById('btn-admin-save-password');
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Đang cập nhật...';
                }
                this.setChangePasswordMsg('', false);

                try {
                    const { error } = await supabaseClient.auth.updateUser({ password: newPw });
                    if (error) {
                        this.setChangePasswordMsg('Không đổi được mật khẩu: ' + (error.message || 'Lỗi không xác định'), true);
                        return;
                    }
                    Utils.showToast('Đã đổi mật khẩu Quản trị thành công!');
                    await this.logout();
                    alert('Đã đổi mật khẩu Quản trị thành công! Vui lòng đăng nhập lại bằng mật khẩu mới.');
                } catch (err) {
                    this.setChangePasswordMsg('Lỗi kết nối khi đổi mật khẩu: ' + (err.message || err), true);
                } finally {
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = '<i data-feather="check" class="w-3.5 h-3.5"></i> Xác nhận đổi mật khẩu';
                        if (typeof feather !== 'undefined') feather.replace();
                    }
                }
            },
            updateUI() {
                const loginBox = document.getElementById("admin-login-box");
                const panelBox = document.getElementById("admin-panel-box");
                const userInfo = document.getElementById("admin-user-info");
                const btnAdmin = document.getElementById("btn-view-admin");

                if (this.user) {
                    loginBox.classList.add("hidden");
                    panelBox.classList.remove("hidden");
                    userInfo.classList.remove("hidden");
                    userInfo.classList.add("flex");
                    document.getElementById("admin-email-display").innerText = this.user.email;
                    if (btnAdmin) btnAdmin.innerText = "Quản trị";
                } else {
                    loginBox.classList.remove("hidden");
                    panelBox.classList.add("hidden");
                    userInfo.classList.add("hidden");
                    userInfo.classList.remove("flex");
                    if (btnAdmin) btnAdmin.innerText = "Quản trị";
                }
            }
        };

