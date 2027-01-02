        if (typeof feather !== 'undefined') feather.replace();

        /**
         * MỌI LẦN CHỈNH SỬA / CẬP NHẬT CODE PHẢI ĐỔI THỜI GIAN `updatedAt` TẠI ĐÂY TRƯỚC KHI PUSH
         */
        const APP_BUILD_INFO = {
            updatedAt: '02/01/2027 13:02',
            version: '2027.01.02-1302',
            note: 'Tách 2 dải màu riêng biệt ngang hàng: 1. Tìm Mã Sản Phẩm & 2. File Xin Dự Trù'
        };
        (function syncAppBuildBadges() {
            if (typeof document === 'undefined') return;
            const apply = () => {
                document.querySelectorAll('.js-app-update-time').forEach((el) => {
                    el.textContent = APP_BUILD_INFO.updatedAt;
                });
                document.querySelectorAll('.js-app-update-badge').forEach((badge) => {
                    badge.title = `Phiên bản: ${APP_BUILD_INFO.version} — ${APP_BUILD_INFO.note}`;
                });
            };
            apply();
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', apply);
            }
        })();

        const Utils = {
            escapeHTML(str) {
                if (str === null || str === undefined) return '';
                return String(str)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#039;');
            },
            parseNumericPrice(raw) {
                if (raw === null || raw === undefined) return null;
                const cleaned = String(raw)
                    .trim()
                    .replace(/\s*(?:vnđ|vnd|đ)\s*$/i, '')
                    .replace(/\s+/g, '');
                if (!cleaned || !/^\d[\d.,]*$/.test(cleaned)) return null;
                let normalized = cleaned;
                const hasDot = normalized.includes('.');
                const hasComma = normalized.includes(',');
                if (hasDot && hasComma) {
                    const lastDot = normalized.lastIndexOf('.');
                    const lastComma = normalized.lastIndexOf(',');
                    if (lastComma > lastDot) normalized = normalized.substring(0, lastComma).replace(/\./g, '');
                    else normalized = normalized.substring(0, lastDot).replace(/,/g, '');
                } else if (hasDot) {
                    const parts = normalized.split('.');
                    if (parts.every((p, idx) => idx === 0 || p.length === 3)) {
                        normalized = normalized.replace(/\./g, '');
                    } else {
                        normalized = normalized.replace(/\./g, '');
                    }
                } else if (hasComma) {
                    const parts = normalized.split(',');
                    if (parts.every((p, idx) => idx === 0 || p.length === 3)) {
                        normalized = normalized.replace(/,/g, '');
                    } else {
                        normalized = normalized.replace(/,/g, '.');
                    }
                }
                const num = Number(normalized);
                return Number.isFinite(num) && num > 0 ? num : null;
            },
            _debounceTimers: {},
            debounce(fn, delayMs = 200) {
                let timer = null;
                return function (...args) {
                    if (timer) clearTimeout(timer);
                    timer = setTimeout(() => {
                        timer = null;
                        fn.apply(this, args);
                    }, delayMs);
                };
            },
            debouncedCall(key, fn, delayMs = 200) {
                if (this._debounceTimers[key]) clearTimeout(this._debounceTimers[key]);
                this._debounceTimers[key] = setTimeout(() => {
                    delete this._debounceTimers[key];
                    fn();
                }, delayMs);
            },
            _toastTimer: null,
            showToast(msg, actionLabel = '', onAction = null) {
                const toast = document.getElementById('ava-toast');
                const toastMsg = document.getElementById('ava-toast-msg');
                const toastAct = document.getElementById('ava-toast-action');
                if (toast && toastMsg) {
                    toastMsg.innerText = msg;
                    if (toastAct) {
                        if (actionLabel && typeof onAction === 'function') {
                            toastAct.textContent = actionLabel;
                            toastAct.classList.remove('hidden');
                            toastAct.onclick = () => {
                                toast.classList.remove('show');
                                toastAct.classList.add('hidden');
                                onAction();
                            };
                        } else {
                            toastAct.classList.add('hidden');
                            toastAct.onclick = null;
                        }
                    }
                    toast.classList.add('show');
                    if (this._toastTimer) clearTimeout(this._toastTimer);
                    this._toastTimer = setTimeout(() => {
                        toast.classList.remove('show');
                        if (toastAct) toastAct.classList.add('hidden');
                    }, actionLabel ? 5000 : 2400);
                }
            }
        };

        const UITabs = {
            switchTab(tabId, btnElement) {
                document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
                document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
                document.getElementById(tabId).classList.add('active');
                btnElement.classList.add('active');
            }
        };

        const SUPABASE_URL = "https://anknaltyafulhkoaupyc.supabase.co";
        const SUPABASE_ANON_KEY = "sb_publishable_2LbdQ1yiwnrK-FUi5ipI9Q_pzNe7hIz";
        
        let supabaseClient = null;
        try {
            if (SUPABASE_URL.indexOf("your-project") === -1) {
                supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            }
        } catch(e) { console.warn("Supabase Init Error:", e); }

        const MM_TO_PX = 3.779528;

        const DBManager = {
            dbName: "AvakidsPopupDB",
            version: 2,
            db: null,
            async init() {
                return new Promise((resolve, reject) => {
                    const req = indexedDB.open(this.dbName, this.version);
                    req.onupgradeneeded = (e) => {
                        const db = e.target.result;
                        if (!db.objectStoreNames.contains("products")) {
                            db.createObjectStore("products", { keyPath: "id", autoIncrement: true });
                        }
                    };
                    req.onsuccess = (e) => {
                        this.db = e.target.result;
                        resolve(this.db);
                    };
                    req.onerror = (e) => reject(e);
                });
            },
            async getAllProducts() {
                return new Promise((resolve) => {
                    const tx = this.db.transaction("products", "readonly");
                    const store = tx.objectStore("products");
                    const req = store.getAll();
                    req.onsuccess = () => resolve(req.result || []);
                });
            },
            async addProduct(product) {
                return new Promise((resolve) => {
                    const tx = this.db.transaction("products", "readwrite");
                    const store = tx.objectStore("products");
                    const req = store.add(product);
                    req.onsuccess = () => resolve(req.result);
                });
            },
            async addProductsBatch(list) {
                return new Promise((resolve) => {
                    const tx = this.db.transaction("products", "readwrite");
                    const store = tx.objectStore("products");
                    list.forEach(p => store.add(p));
                    tx.oncomplete = () => resolve();
                });
            },
            async updateProduct(product) {
                return new Promise((resolve) => {
                    const tx = this.db.transaction("products", "readwrite");
                    const store = tx.objectStore("products");
                    const req = store.put(product);
                    req.onsuccess = () => resolve();
                });
            },
            async deleteProduct(id) {
                return new Promise((resolve) => {
                    const tx = this.db.transaction("products", "readwrite");
                    const store = tx.objectStore("products");
                    const req = store.delete(id);
                    req.onsuccess = () => resolve();
                });
            },
            async clearAll() {
                return new Promise((resolve) => {
                    const tx = this.db.transaction("products", "readwrite");
                    const store = tx.objectStore("products");
                    const req = store.clear();
                    req.onsuccess = () => resolve();
                });
            }
        };

        if (typeof module !== 'undefined' && module.exports) {
            module.exports = { Utils };
        }

