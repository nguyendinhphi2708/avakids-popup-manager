(function () {
  const SUPABASE_URL = 'https://anknaltyafulhkoaupyc.supabase.co';
  const SUPABASE_PUBLIC_KEY = 'sb_publishable_2LbdQ1yiwnrK-FUi5ipI9Q_pzNe7hIz';
  const CATALOG_TABLE = 'product_catalog';
  const CACHE_KEY = 'avakids_in_sieu_toc_cache_v5';
  const CACHE_MEDIA_KEY = 'avakids_in_sieu_toc_media_v1';
  const PAGE_SIZE = 1000;

  const state = {
    items: [],
    selectedGroups: new Set(),
    selectedSubs: new Set(),
    selectedBrands: new Set(),
    openDropdown: '',
    dropdownSearch: {},
    keyword: '',
    onlyFlash: false,
    rowNearMap: {},
    compactPromo: true,
    compactName: true,
    applyTime: '',
    selectedCodes: new Set(),
    rowQtyMap: {},
    activeTab: 'super',
    loadedFrom: '',
    latestUpdate: '',
    isRefreshing: false,
    urlMap: {},
    imageMap: {},
    nameImageMap: {}
  };

  function isHttpImgUrl(u) {
    return Boolean(u && /^https?:\/\//i.test(String(u).trim()));
  }

  function loadCachedMediaMap() {
    try {
      const raw = localStorage.getItem(CACHE_MEDIA_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.urlMap && typeof parsed.urlMap === 'object') state.urlMap = parsed.urlMap;
        if (parsed.imageMap && typeof parsed.imageMap === 'object') state.imageMap = parsed.imageMap;
        if (parsed.nameImageMap && typeof parsed.nameImageMap === 'object') state.nameImageMap = parsed.nameImageMap;
      }
    } catch (_) {}
  }

  function getProductImageUrl(code, name, fallbackUrl) {
    if (isHttpImgUrl(fallbackUrl)) return String(fallbackUrl).trim();
    const sku = String(code || '').trim();
    if (sku && state.imageMap && isHttpImgUrl(state.imageMap[sku])) {
      return state.imageMap[sku];
    }
    const nameKey = stripDiacritics(name || '');
    if (nameKey && state.nameImageMap && isHttpImgUrl(state.nameImageMap[nameKey])) {
      return state.nameImageMap[nameKey];
    }
    return '';
  }

  function getProductOfficialUrl(code, fallbackUrl) {
    if (fallbackUrl && /^https?:\/\//i.test(fallbackUrl)) return fallbackUrl;
    const sku = String(code || '').trim();
    if (sku && state.urlMap && state.urlMap[sku]) return state.urlMap[sku];
    return sku
      ? `https://www.avakids.com/tim-kiem?key=${encodeURIComponent(sku)}`
      : 'https://www.avakids.com/';
  }

  const AvakidsImageZoom = {
    el: null,
    scrollBound: false,
    ensureEl() {
      if (typeof document === 'undefined' || !document.body) return null;
      if (!this.el) {
        const box = document.createElement('div');
        box.id = 'ava-img-zoom-popover';
        box.className = 'ava-img-zoom-popover';
        box.innerHTML = '<div class="ava-img-zoom-frame"><img alt="" referrerpolicy="no-referrer" /></div><div class="ava-img-zoom-caption"></div>';
        document.body.appendChild(box);
        this.el = box;
      }
      if (!this.scrollBound) {
        this.scrollBound = true;
        window.addEventListener('scroll', () => this.hide(), true);
        window.addEventListener('blur', () => this.hide());
      }
      return this.el;
    },
    show(anchorEl, customSrc, customTitle) {
      if (!anchorEl) return;
      const src = customSrc || anchorEl.getAttribute('data-zoom-src') || '';
      if (!isHttpImgUrl(src)) return;
      const title = customTitle !== undefined ? customTitle : (anchorEl.getAttribute('data-zoom-title') || '');
      const box = this.ensureEl();
      if (!box) return;

      const imgEl = box.querySelector('img');
      const capEl = box.querySelector('.ava-img-zoom-caption');
      if (imgEl) imgEl.src = src;
      if (capEl) {
        capEl.textContent = title || '';
        capEl.style.display = title ? 'block' : 'none';
      }

      box.style.display = 'block';
      box.classList.add('visible');

      const rect = anchorEl.getBoundingClientRect();
      const popW = box.offsetWidth || 248;
      const popH = box.offsetHeight || 280;
      const pad = 12;

      let left = rect.right + 12;
      if (left + popW > window.innerWidth - pad) {
        left = rect.left - popW - 12;
      }
      if (left < pad) {
        left = Math.max(pad, Math.min(window.innerWidth - popW - pad, rect.left));
      }

      let top = rect.top + rect.height / 2 - popH / 2;
      if (top + popH > window.innerHeight - pad) {
        top = window.innerHeight - popH - pad;
      }
      if (top < pad) top = pad;

      box.style.left = `${Math.round(left)}px`;
      box.style.top = `${Math.round(top)}px`;
    },
    hide() {
      if (!this.el) return;
      this.el.classList.remove('visible');
      this.el.style.display = 'none';
    }
  };

  if (typeof window !== 'undefined') {
    window.AvakidsImageZoom = AvakidsImageZoom;
  }

  async function loadProductUrlMap() {
    try {
      const nextUrlMap = {};
      const nextImgMap = {};
      const nextNameImgMap = {};
      let offset = 0;
      while (true) {
        const from = offset;
        const to = offset + PAGE_SIZE - 1;
        const url = `${SUPABASE_URL}/rest/v1/v_price_analytics_today?select=sku,product_name,product_url,image_url&order=sku.asc`;
        const res = await fetch(url, {
          headers: {
            apikey: SUPABASE_PUBLIC_KEY,
            Authorization: `Bearer ${SUPABASE_PUBLIC_KEY}`,
            Range: `${from}-${to}`,
            'Range-Unit': 'items'
          }
        });
        if (!res.ok) break;
        const chunk = await res.json();
        if (!Array.isArray(chunk) || chunk.length === 0) break;
        chunk.forEach((r) => {
          const sku = String(r.sku || '').trim();
          if (sku && r.product_url) nextUrlMap[sku] = String(r.product_url);
          if (isHttpImgUrl(r.image_url)) {
            const cleanImg = String(r.image_url).trim();
            if (sku) nextImgMap[sku] = cleanImg;
            const nKey = stripDiacritics(r.product_name || '');
            if (nKey && !nextNameImgMap[nKey]) nextNameImgMap[nKey] = cleanImg;
          }
        });
        if (chunk.length < PAGE_SIZE) break;
        offset += PAGE_SIZE;
      }
      if (Object.keys(nextUrlMap).length > 0 || Object.keys(nextImgMap).length > 0) {
        if (Object.keys(nextUrlMap).length > 0) state.urlMap = nextUrlMap;
        if (Object.keys(nextImgMap).length > 0) state.imageMap = nextImgMap;
        if (Object.keys(nextNameImgMap).length > 0) state.nameImageMap = nextNameImgMap;
        try {
          localStorage.setItem(CACHE_MEDIA_KEY, JSON.stringify({
            urlMap: state.urlMap,
            imageMap: state.imageMap,
            nameImageMap: state.nameImageMap
          }));
        } catch (_) {}
        renderResults();
        if (typeof ProductController !== 'undefined' && typeof ProductController.refreshThumbnails === 'function') {
          ProductController.refreshThumbnails();
        }
        try { window.dispatchEvent(new CustomEvent('avakids-catalog-updated')); } catch (_) {}
      }
    } catch (_) {}
  }

  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function updateHeaderCatalogMeta() {
    const headerMeta = document.getElementById('header-catalog-meta');
    if (!headerMeta) return;
    if (state.items.length > 0) {
      const countTxt = `${state.items.length.toLocaleString('vi-VN')} SP`;
      headerMeta.textContent = state.latestUpdate
        ? `${countTxt} • Cập nhật: ${state.latestUpdate}`
        : `${countTxt} (từ bộ nhớ tạm)`;
      headerMeta.classList.remove('hidden');
    } else {
      headerMeta.textContent = 'Đang tải danh mục...';
    }
  }

  function makeItemKey(item) {
    return `${item.product_code || ''}__${item.product_name || ''}`;
  }

  function stripDiacritics(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  }

  function formatVND(num) {
    const n = Number(num) || 0;
    if (!n) return '';
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatAvaPrice(num) {
    const n = Number(num) || 0;
    if (!n) return '';
    return Math.round(n).toLocaleString('vi-VN') + ' Đ';
  }

  function shortenCondition(cond) {
    let c = String(cond || '').trim();
    c = c.replace(/\b(\d{4,})\b/g, (m) => {
      const val = parseInt(m, 10);
      return val >= 1000 ? `${Math.round(val / 1000)}k` : m;
    });
    c = c.replace(/được\s+chọn/gi, 'chọn');
    c = c.replace(/\bmua\s*1\s*(?:tặng|chọn)\s*1(?:\s*quà)?\b/gi, 'Mua 1 tặng');
    c = c.replace(/\bmua\s*(\d+)\s*chọn\s*1\s*quà\b/gi, 'Mua $1 chọn 1');
    return c.trim();
  }

  function compactProductName(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    // Bỏ ghi chú giao ngẫu nhiên / họa tiết ngẫu nhiên / cộng miếng
    s = s.replace(/\s*[-–(]\s*(?:giao\s+)?(?:bao\s*bì|màu|mẫu|hình|họa\s*tiết)[^)]*ngẫu\s+nhiên\)?.*$/gi, '');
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
    return s || String(raw || '').trim();
  }

  function formatProductNameDisplay(item) {
    const raw = String(item?.product_name || '').trim();
    if (!raw) return '';
    return state.compactName ? compactProductName(raw) : raw;
  }

  function extractBrandTag(raw) {
    const m = String(raw || '').match(/(?:[-_]\s*(?:KM|Khuyến mãi)\s+)([A-Za-zÀ-ỹ0-9\s]+?)(?:\s*-|\s*\(|$)/i);
    if (!m) return '';
    const brand = m[1].replace(/\b(TPCN|VNM)\b/gi, '').trim();
    if (!brand || brand.split(/\s+/).length > 3) return '';
    return brand;
  }

  function parseGiftItem(rawGift) {
    const brand = extractBrandTag(rawGift);
    let s = String(rawGift || '').trim();
    if (!s) return { label: '', size: '', brand: '' };

    // 1. Dọn sạch phần nhiễu
    s = s.replace(/\(SL:\s*\d+\)/gi, '');
    s = s.replace(/-\s*Giao\s+(bao bì|màu|mẫu)?\s*ngẫu nhiên/gi, '');
    s = s.replace(/\(?\s*(MÀU|GIAO MÀU|GIAO MẪU)\s*NGẪU NHIÊN\s*\)?/gi, '');
    s = s.replace(/[-_]\s*(KM|Khuyến mãi)\b.*$/gi, '');
    s = s.replace(/\b(KM|Khuyến mãi)\b.*$/gi, '');
    s = s.replace(/\s*\([^)]*(kg|tháng|tuổi|miếng|viên|gói|màu)[^)]*\)/gi, '');
    s = s.replace(/\b\d+\s*(miếng|viên|gói|ml|l|cm|g|kg)\b/gi, '');
    s = s.replace(/\s{2,}/g, ' ').replace(/^[\s,\-–—/]+|[\s,\-–—/]+$/g, '').trim();

    if (!s) return { label: '', size: '', brand };

    // 2. Tách size nếu có (size L, size XL, size 2, L26, XL24...)
    let sizeVal = '';
    const sizeMatch = s.match(/\bsize\s+([A-Za-z0-9]+)\b/i);
    if (sizeMatch) {
      sizeVal = sizeMatch[1].toUpperCase();
      s = s.replace(/\bsize\s+[A-Za-z0-9]+\b/i, '').replace(/\s{2,}/g, ' ').trim();
    } else {
      const codeSizeMatch = s.match(/\b(NB|S|M|L|XL|XXL|XXXL)\d{1,2}\b$/i);
      if (codeSizeMatch) {
        sizeVal = codeSizeMatch[1].toUpperCase();
        s = s.replace(/\b(NB|S|M|L|XL|XXL|XXXL)\d{1,2}\b$/i, '').trim();
      }
    }

    // 3. Làm gọn cụm từ nối phụ nhưng không bẻ đôi cụm danh từ
    s = s.replace(/\b(cho bé|trẻ em)\b/gi, '').replace(/\s{2,}/g, ' ').trim();
    s = s.replace(/\s+(hình con|thả bồn tắm|led hoạt hình|tráng bạc kháng khuẩn)\b.*$/i, '').trim();

    // Giữ trọn cụm danh từ có nghĩa (ví dụ "Thảm chần bông", "Bộ hộp đồ ăn", "Set hủ gốm", "Chảo inox", "Xe chòi chân")
    const intactPhrases = [
      /^thảm chần bông/i,
      /^bộ hộp đồ ăn/i,
      /^set hủ gốm/i,
      /^chảo inox/i,
      /^xe chòi chân/i,
      /^xe thăng bằng/i,
      /^combo \d+ khăn ướt(?:\s+[a-zA-ZÀ-ỹ0-9]+)?/i,
      /^khăn ướt(?:\s+[a-zA-ZÀ-ỹ0-9]+)?/i,
      /^tã (?:quần|dán)\s+[a-zA-ZÀ-ỹ0-9]+/i,
      /^bình ủ cháo/i,
      /^bình giữ nhiệt/i,
      /^bình nước/i,
      /^bảng vẽ/i,
      /^bảng học chữ cái/i,
      /^đèn ngủ/i,
      /^đồ chơi/i,
      /^thú bông/i,
      /^balo/i
    ];

    let label = '';
    for (const rx of intactPhrases) {
      const m = s.match(rx);
      if (m) {
        label = m[0].trim();
        break;
      }
    }

    if (!label) {
      const words = s.split(/\s+/).filter(Boolean);
      if (words.length > 0 && words[0].toLowerCase() === 'balo') {
        label = words[0];
      } else {
        label = words.length > 3 ? words.slice(0, 3).join(' ') : s;
      }
    }

    return { label, size: sizeVal, brand };
  }

  function compressPromoBranch(branch) {
    const b = String(branch || '').trim();
    if (!b || /^không có$/i.test(b)) return '';

    if (b.indexOf(':') === -1) {
      const single = parseGiftItem(b);
      return single.label || b;
    }

    const colonIdx = b.indexOf(':');
    const rawCondPart = b.slice(0, colonIdx);
    const isChooseOne = /chọn\s*1\b/i.test(rawCondPart);
    const condShort = shortenCondition(rawCondPart);
    const giftPart = b.slice(colonIdx + 1);
    const rawGifts = giftPart.split(',').map((g) => g.trim()).filter(Boolean);
    const parsed = rawGifts.map(parseGiftItem).filter((p) => p.label);

    if (parsed.length === 0) return `${condShort}: Quà tặng`;

    // Gom nhóm theo tên đã chuẩn hóa để khử trùng lặp
    const groups = [];
    const groupMap = new Map();

    for (const item of parsed) {
      const key = item.label.toLowerCase();
      if (!groupMap.has(key)) {
        const entry = {
          label: item.label,
          sizes: [],
          brands: []
        };
        groupMap.set(key, entry);
        groups.push(entry);
      }
      const g = groupMap.get(key);
      if (item.size && !g.sizes.includes(item.size)) {
        g.sizes.push(item.size);
      }
      if (item.brand && !g.brands.some((x) => x.toLowerCase() === item.brand.toLowerCase())) {
        g.brands.push(item.brand);
      }
    }

    // Xử lý đặc biệt cho nhóm thú bông (Chó bông, Vịt bông, Thú bông voi, Thú bông khỉ...)
    const plushEntries = [];
    const nonPlushEntries = [];
    for (const g of groups) {
      const low = g.label.toLowerCase();
      if (/^(chó|vịt|thỏ|gấu|khỉ|voi|ngựa)\s+bông/i.test(low) || /^thú\s+bông/i.test(low)) {
        let animal = g.label
          .replace(/^thú\s+bông\s*/i, '')
          .replace(/\s+bông.*$/i, '')
          .trim();
        if (!animal) animal = g.label;
        plushEntries.push(animal);
      } else {
        nonPlushEntries.push(g);
      }
    }

    const formattedParts = [];

    if (plushEntries.length >= 2) {
      const uniqueAnimals = Array.from(new Set(plushEntries.map((a) => a.charAt(0).toUpperCase() + a.slice(1).toLowerCase())));
      formattedParts.push(`Thú bông (${uniqueAnimals.slice(0, 5).join(isChooseOne ? ' / ' : ', ')})`);
    } else if (plushEntries.length === 1) {
      const singlePlush = groups.find((g) => /^(chó|vịt|thỏ|gấu|khỉ|voi|ngựa)\s+bông|^thú\s+bông/i.test(g.label));
      if (singlePlush) formattedParts.push(singlePlush.label);
    }

    // Nếu nhiều món cùng loại khăn ướt khác hãng (vd: Khăn ướt Bobby, Khăn ướt Fressi -> Khăn ướt Bobby, Fressi)
    let firstBrandPrefix = '';
    for (const g of nonPlushEntries) {
      let text = g.label;
      if (g.sizes.length > 0) {
        text += ` (size ${g.sizes.slice(0, 6).join('/')}${g.sizes.length > 6 ? '...' : ''})`;
      } else if (g.brands.length > 0) {
        const labelLow = text.toLowerCase();
        const extraBrands = g.brands.filter((br) => !labelLow.includes(br.toLowerCase()));
        if (extraBrands.length > 0 && groups.length <= 2) {
          text += ` ${extraBrands[0]}`;
        }
      }

      if (firstBrandPrefix && text.toLowerCase().startsWith(firstBrandPrefix.toLowerCase() + ' ')) {
        text = text.slice(firstBrandPrefix.length).trim();
      } else if (/^khăn ướt\s+/i.test(text)) {
        firstBrandPrefix = 'Khăn ướt';
      }

      formattedParts.push(text);
    }

    const joined = formattedParts.slice(0, 4).join(isChooseOne ? ' / ' : ', ');
    return `${condShort}: ${joined}`;
  }

  function compactPromoText(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw || /^không có$/i.test(raw)) return '';
    const branches = raw.split('|').map((b) => b.trim()).filter(Boolean);
    const lines = branches.map(compressPromoBranch).filter(Boolean);
    return lines.join('\n');
  }

  function sanitizeFlashPromo(rawText, isFlash) {
    const raw = String(rawText || '').trim();
    if (!raw || /^không có$/i.test(raw)) return '';
    if (!isFlash) return raw;
    // Khi sản phẩm đang Flash Sale: chỉ giữ nhánh KM có ghi rõ "Flash Sale"
    // để tránh dính quà tặng của giá thường khi web đã tắt quà thường.
    const branches = raw.split('|').map((b) => b.trim()).filter(Boolean);
    const flashBranches = branches.filter((b) => /flash\s*sale/i.test(b));
    return flashBranches.join(' | ');
  }

  function formatPromoDisplay(item) {
    const parts = [];
    const safePromo = sanitizeFlashPromo(item.promo_text, Boolean(item.is_flash_sale));
    if (safePromo) {
      parts.push(state.compactPromo ? compactPromoText(safePromo) : safePromo);
    }
    if (item.is_flash_sale && !parts.some((p) => /flash\s*sale/i.test(p))) {
      parts.unshift('FLASH SALE');
    }
    return parts.join('\n');
  }

  // Xuất helper rút gọn KM dùng chung cho cả phần In và tab Truyền Thông (Bản tin Zalo)
  if (typeof window !== 'undefined') {
    window.AvakidsPromoHelper = {
      compactPromoText,
      formatPromoDisplay,
      sanitizeFlashPromo,
      compressPromoBranch,
      parseGiftItem
    };
  }

  function findTabContainer() {
    const candidates = Array.from(document.querySelectorAll('button, [role="tab"], a'));
    const manualTab = candidates.find((el) => /gõ\s*tay|nhập\s*tay|thủ\s*công/i.test(el.textContent || ''));
    const batchTab = candidates.find((el) => /đồng\s*loạt|tự\s*động|excel/i.test(el.textContent || ''));
    const imageTab =
      document.getElementById('tab-btn-mobile-scan') ||
      candidates.find((el) => /in\s*theo\s*ảnh/i.test(el.textContent || ''));
    if (manualTab && batchTab && manualTab.parentElement === batchTab.parentElement) {
      return { parent: manualTab.parentElement, manualTab, batchTab, imageTab };
    }
    if (manualTab && manualTab.parentElement) {
      return { parent: manualTab.parentElement, manualTab, batchTab: null, imageTab };
    }
    return null;
  }

  function findFormContainer(manualTab) {
    if (!manualTab) return null;
    let curr = manualTab.parentElement;
    for (let i = 0; i < 6 && curr; i++) {
      const hasInputs = curr.querySelector('input, select, textarea');
      const hasTable = Array.from(curr.querySelectorAll('table')).some((t) =>
        /chờ\s*in|sản\s*phẩm/i.test(t.parentElement?.textContent || t.textContent || '')
      );
      if (hasInputs && !hasTable) return curr;
      curr = curr.parentElement;
    }
    return manualTab.parentElement?.nextElementSibling || null;
  }

  function injectStyles() {
    if (document.getElementById('ist-style')) return;
    const style = document.createElement('style');
    style.id = 'ist-style';
    style.textContent = `
      .ist-tab-bar {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        padding: 6px 14px;
        background: var(--ava-bg, #F8FAFC);
        border-bottom: 1px solid var(--ava-border, #E2E8F0);
      }
      .ist-tab-btn {
        min-height: 40px;
        padding: 8px 16px;
        border-radius: var(--ava-radius-control, 8px);
        border: 1px solid var(--ava-border, #E2E8F0);
        background: #ffffff;
        color: var(--ava-gray-700, #475569);
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        box-shadow: none;
      }
      .ist-tab-btn:hover:not(.active) {
        color: var(--ava-ink, #0F172A);
        border-color: #CBD5E1;
        background: var(--ava-bg, #F8FAFC);
      }
      #ist-tab-mobile-btn { background: linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%); border-color: #fb7185; color: #be123c; font-weight: 800; box-shadow: 0 2px 8px rgba(230, 0, 103, 0.14); }
      #ist-tab-mobile-btn:hover { background: linear-gradient(135deg, #ffe4e6 0%, #fecdd3 100%); border-color: #e60067; }
      .ist-row-near-wrap { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; color: #be123c; background: #fff1f2; border: 1px solid #fecdd3; border-radius: 7px; padding: 4px 7px; cursor: pointer; user-select: none; white-space: nowrap; }
      .ist-row-near-wrap input { width: 14px; height: 14px; accent-color: #e60067; cursor: pointer; margin: 0; }
      .ist-tab-btn.active {
        background: var(--ava-pink, #D81B76);
        color: #ffffff;
        border-color: var(--ava-pink, #D81B76);
        box-shadow: none;
      }
      #ist-panel {
        background: #ffffff;
        border: none;
        border-radius: 0;
        padding: 8px 14px;
        margin: 0;
        font-family: inherit;
      }
      .ist-grid-4 {
        display: grid;
        grid-template-columns: minmax(220px, 1.8fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
        gap: 8px;
        margin-bottom: 6px;
        align-items: end;
      }
      .ist-field {
        min-width: 0;
      }
      .ist-grid-2 {
        display: flex;
        flex-wrap: nowrap;
        gap: 8px;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 6px;
      }
      @media (max-width: 900px) {
        .ist-grid-4 { grid-template-columns: 1fr; }
        .ist-grid-2 { flex-direction: column; align-items: stretch; flex-wrap: wrap; }
      }
      .ist-field label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--ava-gray-700, #475569);
        margin-bottom: 4px;
      }
      .ist-field input, .ist-field select {
        width: 100%;
        min-height: 40px;
        padding: 8px 12px;
        border: 1px solid var(--ava-border, #E2E8F0);
        border-radius: var(--ava-radius-control, 8px);
        background: #ffffff;
        color: var(--ava-ink, #0F172A);
        font-size: 14px;
        box-sizing: border-box;
        transition: border-color 0.16s ease, background-color 0.16s ease;
      }
      .ist-field input::placeholder {
        color: var(--ava-gray-500, #64748B);
        opacity: 1;
      }
      .ist-field input:focus, .ist-field select:focus {
        outline: 2px solid var(--ava-blue, #0369A1);
        outline-offset: 0;
        background: #ffffff;
        border-color: var(--ava-blue, #0369A1);
      }
      .ist-cb-dropdown {
        position: relative;
      }
      .ist-cb-trigger {
        width: 100%;
        min-height: 40px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        border: 1px solid var(--ava-border, #E2E8F0);
        border-radius: var(--ava-radius-control, 8px);
        background: #ffffff;
        color: var(--ava-ink, #0F172A);
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        text-align: left;
        transition: border-color 0.16s ease, background-color 0.16s ease;
      }
      .ist-cb-trigger:hover {
        background: var(--ava-bg, #F8FAFC);
        border-color: #CBD5E1;
      }
      .ist-cb-trigger.has-active {
        background: var(--ava-pink-soft, #FDF2F8);
        border-color: var(--ava-pink, #D81B76);
        color: #C2185B;
      }
      .ist-cb-trigger-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        flex: 1;
      }
      .ist-cb-menu {
        position: absolute;
        left: 0;
        right: 0;
        top: calc(100% + 4px);
        z-index: 60;
        background: #ffffff;
        border: 1px solid var(--ava-border, #E2E8F0);
        border-radius: var(--ava-radius-card, 12px);
        box-shadow: 0 12px 24px rgba(15, 23, 42, 0.12);
        padding: 8px;
        min-width: 220px;
      }
      .ist-cb-menu.hidden {
        display: none;
      }
      .ist-cb-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-bottom: 8px;
        margin-bottom: 8px;
        border-bottom: 1px solid #f1f5f9;
        font-size: 12px;
      }
      .ist-cb-act-btn {
        background: none;
        border: none;
        padding: 4px 8px;
        min-height: 32px !important;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .ist-cb-act-all { color: var(--ava-blue, #0369A1); }
      .ist-cb-act-all:hover { background: #e0f2fe; }
      .ist-cb-act-clear { color: var(--ava-gray-500, #64748B); }
      .ist-cb-act-clear:hover { background: #ffe4e6; color: var(--ava-red, #B91C1C); }
      .ist-cb-search {
        width: 100%;
        padding: 8px 10px !important;
        margin-bottom: 8px;
        font-size: 12px !important;
        border-radius: var(--ava-radius-control, 8px) !important;
      }
      .ist-cb-list {
        max-height: 220px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .ist-cb-item {
        display: flex !important;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        margin-bottom: 0 !important;
        border-radius: var(--ava-radius-control, 8px);
        cursor: pointer;
        font-size: 12px !important;
        font-weight: 500 !important;
        color: var(--ava-ink, #0F172A) !important;
        user-select: none;
      }
      .ist-cb-item:hover {
        background: var(--ava-pink-soft, #FDF2F8);
      }
      .ist-cb-item input[type="checkbox"] {
        width: 16px !important;
        height: 16px !important;
        min-height: 16px !important;
        margin: 0;
        accent-color: var(--ava-pink, #D81B76);
        cursor: pointer;
        flex-shrink: 0;
      }
      .ist-header-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 6px;
        margin-bottom: 6px;
        border-bottom: 1px solid var(--ava-border, #E2E8F0);
      }
      .ist-status-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        font-weight: 600;
        color: var(--ava-blue, #0369A1);
        background: #f0f9ff;
        border: 1px solid #bae6fd;
        padding: 4px 10px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .ist-toggle-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 40px;
        font-size: 12px;
        font-weight: 600;
        color: var(--ava-gray-700, #475569);
        background: #ffffff;
        border: 1px solid var(--ava-border, #E2E8F0);
        padding: 6px 10px;
        border-radius: var(--ava-radius-control, 8px);
        cursor: pointer;
        user-select: none;
        white-space: nowrap;
        transition: background-color 0.16s ease, border-color 0.16s ease;
      }
      .ist-toggle-chip:hover {
        border-color: #cbd5e1;
        background: var(--ava-bg, #F8FAFC);
      }
      .ist-toggle-chip input {
        accent-color: var(--ava-pink, #D81B76);
        cursor: pointer;
      }
      .ist-bulk-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        justify-content: space-between;
        padding: 4px 10px;
        background: var(--ava-bg, #F8FAFC);
        border: 1px solid var(--ava-border, #E2E8F0);
        border-radius: var(--ava-radius-control, 8px);
        margin-bottom: 8px;
        font-size: 12px;
        color: var(--ava-gray-700, #475569);
      }
      .ist-bulk-bar.ist-bulk-bar--empty {
        color: var(--ava-gray-500, #64748B);
      }
      .ist-bulk-bar.ist-bulk-bar--active {
        background: var(--ava-pink-soft, #FDF2F8);
        border-color: #FBCFE8;
        color: var(--ava-ink, #0F172A);
      }
      .ist-btn {
        min-height: 40px;
        padding: 8px 12px;
        border-radius: var(--ava-radius-control, 8px);
        border: 1px solid var(--ava-border, #E2E8F0);
        background: #ffffff;
        color: var(--ava-ink, #0F172A);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.16s ease, border-color 0.16s ease;
        box-shadow: none;
      }
      .ist-btn:hover:not(:disabled) {
        background: var(--ava-bg, #F8FAFC);
        border-color: #cbd5e1;
      }
      .ist-btn:disabled {
        background: #F1F5F9;
        color: var(--ava-gray-500, #64748B);
        border-color: var(--ava-border, #E2E8F0);
        opacity: 1;
        cursor: not-allowed;
      }
      .ist-btn-primary {
        background: #ffffff;
        color: var(--ava-blue, #0369A1);
        border-color: #bae6fd;
      }
      .ist-btn-primary:hover:not(:disabled) {
        background: #f0f9ff;
        border-color: var(--ava-blue, #0369A1);
      }
      .ist-btn-pink {
        background: var(--ava-pink, #D81B76);
        color: #ffffff;
        border-color: var(--ava-pink, #D81B76);
        padding: 8px 14px;
        font-size: 14px;
      }
      .ist-btn-pink:hover:not(:disabled) {
        background: var(--ava-pink-hover, #BE1566);
        border-color: var(--ava-pink-hover, #BE1566);
      }
      .ist-btn-success {
        background: var(--ava-green, #047857);
        color: #ffffff;
        border-color: var(--ava-green, #047857);
      }
      .ist-btn-success:hover:not(:disabled) {
        background: var(--ava-green-hover, #065F46);
        border-color: var(--ava-green-hover, #065F46);
      }
      .ist-btn-success:disabled {
        background: #E2E8F0;
        color: var(--ava-gray-500, #64748B);
        border-color: #CBD5E1;
      }
      .ist-results {
        max-height: calc(100vh - 260px);
        overflow-y: auto;
        scrollbar-gutter: stable;
        border: 1px solid var(--ava-border, #E2E8F0);
        border-radius: var(--ava-radius-card, 12px);
        background: #ffffff;
      }
      .ist-results::-webkit-scrollbar {
        width: 10px;
      }
      .ist-results::-webkit-scrollbar-track {
        background: #F1F5F9;
        border-radius: 8px;
      }
      .ist-results::-webkit-scrollbar-thumb {
        background: #94A3B8;
        border-radius: 8px;
        border: 2px solid #F1F5F9;
      }
      .ist-results::-webkit-scrollbar-thumb:hover {
        background: #64748B;
      }
      .ist-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 4px 12px;
        border-bottom: 1px solid var(--ava-border, #E2E8F0);
        font-size: 14px;
        transition: background-color 0.12s ease;
      }
      .ist-item:last-child {
        border-bottom: none;
      }
      .ist-item:hover {
        background: var(--ava-pink-soft, #FDF2F8);
      }
      .ist-item.checked {
        background: #FCE7F3;
      }
      .ist-item-left {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1;
        min-width: 0;
      }
      .ist-thumb-box {
        width: 38px;
        height: 38px;
        border-radius: var(--ava-radius-control, 8px);
        border: 1px solid var(--ava-border, #E2E8F0);
        background: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        padding: 2px;
        cursor: zoom-in;
        transition: transform 0.14s ease, border-color 0.14s ease;
        overflow: hidden;
      }
      .ist-thumb-box:hover {
        transform: scale(1.06);
        border-color: var(--ava-pink, #D81B76);
      }
      .ist-thumb-box img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
      }
      .ist-thumb-fallback {
        font-size: 12px;
        font-weight: 700;
        color: var(--ava-gray-500, #64748B);
        cursor: default;
      }
      .ava-img-zoom-popover {
        position: fixed;
        z-index: 99999;
        display: none;
        width: 300px;
        padding: 12px;
        border-radius: var(--ava-radius-card, 12px);
        background: #ffffff;
        border: 2px solid #fbcfe8;
        box-shadow: 0 20px 44px rgba(15, 23, 42, 0.22);
        pointer-events: none;
        opacity: 0;
        transform: scale(0.95);
        transition: opacity 0.12s ease, transform 0.12s ease;
      }
      .ava-img-zoom-popover.visible {
        opacity: 1;
        transform: scale(1);
      }
      .ava-img-zoom-frame {
        width: 272px;
        height: 272px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
        border-radius: var(--ava-radius-control, 8px);
        overflow: hidden;
      }
      .ava-img-zoom-frame img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        display: block;
      }
      .ava-img-zoom-caption {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid #f1f5f9;
        font-size: 12px;
        font-weight: 700;
        color: var(--ava-ink, #0F172A);
        line-height: 1.35;
        text-align: center;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .ist-item-title {
        font-weight: 700;
        color: var(--ava-ink, #0F172A);
        font-size: 15px;
        line-height: 1.3;
        word-break: break-word;
      }
      .ist-item-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-top: 2px;
        font-size: 12px;
        color: var(--ava-gray-500, #64748B);
      }
      .ist-meta-chip {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 6px;
        background: #f1f5f9;
        color: var(--ava-gray-700, #475569);
        font-weight: 600;
        font-size: 12px;
      }
      .ist-meta-brand {
        background: var(--ava-pink-soft, #FDF2F8);
        color: #C2185B;
      }
      .ist-meta-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12px;
      }
      .ist-meta-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 6px;
        background: #eff6ff;
        color: var(--ava-blue, #0369A1);
        border: 1px solid #bae6fd;
        font-weight: 700;
        font-size: 12px;
        text-decoration: none;
        transition: background-color 0.16s ease, color 0.16s ease;
      }
      .ist-meta-link:hover {
        background: var(--ava-blue, #0369A1);
        color: #ffffff;
        border-color: var(--ava-blue, #0369A1);
      }
      .ist-item-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .ist-price-box {
        text-align: right;
        white-space: nowrap;
        min-width: 96px;
        font-variant-numeric: tabular-nums;
      }
      .ist-sale {
        font-weight: 800;
        font-size: 16px;
        color: var(--ava-red, #B91C1C);
        line-height: 1.2;
      }
      .ist-orig {
        font-size: 12px;
        color: var(--ava-gray-500, #64748B);
        text-decoration: line-through;
        margin-top: 2px;
      }
      .ist-badge {
        display: inline-flex;
        align-items: center;
        font-size: 12px;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--ava-red, #B91C1C);
        color: #ffffff;
        font-weight: 700;
        margin-left: 8px;
        vertical-align: middle;
      }
      .ist-discount-pill {
        display: inline-flex;
        align-items: center;
        font-size: 12px;
        padding: 2px 8px;
        border-radius: 999px;
        background: #fff1f2;
        color: var(--ava-red, #B91C1C);
        border: 1px solid #fecdd3;
        font-weight: 700;
        margin-left: 4px;
        vertical-align: middle;
      }
      .ist-promo-note {
        display: inline-block;
        font-size: 12px;
        color: #92400e;
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: var(--ava-radius-control, 8px);
        padding: 4px 8px;
        margin-top: 4px;
        white-space: pre-line;
        max-width: 580px;
        line-height: 1.35;
      }
      .ist-row-qty {
        width: 56px;
        min-height: 40px;
        padding: 6px 8px;
        border: 1px solid var(--ava-border, #E2E8F0);
        border-radius: var(--ava-radius-control, 8px);
        font-size: 14px;
        font-weight: 700;
        text-align: center;
        color: var(--ava-ink, #0F172A);
        background: #ffffff;
      }
      .ist-row-qty:focus {
        outline: 2px solid var(--ava-blue, #0369A1);
        outline-offset: 0;
        border-color: var(--ava-blue, #0369A1);
        background: #fff;
      }
      @media (max-width: 640px) {
        .ist-item {
          flex-direction: column;
          align-items: stretch;
        }
        .ist-item-right {
          justify-content: space-between;
          padding-top: 6px;
          border-top: 1px dashed #f1f5f9;
        }
        .ist-price-box {
          text-align: left;
        }
      }
    `;
    document.head.appendChild(style);
  }

  async function fetchAllCatalogFromSupabase(forceRefresh = false) {
    const refreshBtn = document.getElementById('ist-refresh-btn');
    if (forceRefresh && refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = 'Đang làm mới...';
    }
    state.isRefreshing = true;

    try {
      if (!forceRefresh) {
        try {
          const cached = localStorage.getItem(CACHE_KEY);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed.items) && parsed.items.length > 0) {
              state.items = parsed.items;
              state.latestUpdate = parsed.items.find((r) => r.updated_at)?.updated_at || '';
              state.loadedFrom = `Bộ nhớ tạm (${parsed.items.length.toLocaleString('vi-VN')} SP)`;
              updateHeaderCatalogMeta();
              renderSelectors();
              renderResults();
            }
          }
        } catch (_) {}
      }

      const allRows = [];
      let offset = 0;

      while (true) {
        const from = offset;
        const to = offset + PAGE_SIZE - 1;
        const url = `${SUPABASE_URL}/rest/v1/${CATALOG_TABLE}?select=product_code,category_group,sub_category,brand,product_name,original_price,sale_price,discount_pct,price_type,promo_text,is_flash_sale,updated_at&order=id.asc`;
        const res = await fetch(url, {
          headers: {
            apikey: SUPABASE_PUBLIC_KEY,
            Authorization: `Bearer ${SUPABASE_PUBLIC_KEY}`,
            Range: `${from}-${to}`,
            'Range-Unit': 'items'
          }
        });

        if (!res.ok) {
          throw new Error(`Không tải được danh mục Supabase (${res.status})`);
        }

        const chunk = await res.json();
        if (!Array.isArray(chunk) || chunk.length === 0) break;

        allRows.push(...chunk);
        if (chunk.length < PAGE_SIZE) break;
        offset += PAGE_SIZE;
      }

      state.items = allRows;
      const latestUpdate = allRows.find((r) => r.updated_at)?.updated_at || '';
      state.latestUpdate = latestUpdate;
      state.loadedFrom = `${allRows.length.toLocaleString('vi-VN')} SP${latestUpdate ? ` • Cập nhật: ${latestUpdate}` : ''}`;

      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), items: state.items }));
      } catch (_) {}

      updateHeaderCatalogMeta();
      renderSelectors();
      renderResults();
      loadProductUrlMap();
      try { window.dispatchEvent(new CustomEvent('avakids-catalog-updated')); } catch (_) {}
      return { count: allRows.length, latestUpdate };
    } finally {
      state.isRefreshing = false;
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = 'Làm mới giá';
      }
    }
  }

  function getFilteredItems() {
    const tokens = stripDiacritics(state.keyword).split(/\s+/).filter(Boolean);
    return state.items.filter((item) => {
      if (state.onlyFlash && !item.is_flash_sale) return false;
      if (state.selectedGroups.size > 0 && !state.selectedGroups.has(item.category_group)) return false;
      if (state.selectedSubs.size > 0 && !state.selectedSubs.has(item.sub_category)) return false;
      if (state.selectedBrands.size > 0 && !state.selectedBrands.has(item.brand)) return false;

      if (tokens.length > 0) {
        const haystack = stripDiacritics(
          `${item.product_code || ''} ${item.product_name || ''} ${item.brand || ''} ${item.sub_category || ''} ${item.category_group || ''}`
        );
        if (!tokens.every((t) => haystack.includes(t))) return false;
      }
      return true;
    });
  }

  function buildAvakidsQueueRecord(item, qty) {
    const useQty = Math.max(1, parseInt(qty, 10) || 1);
    const saleNum = Number(item.sale_price) || 0;
    const origNum = Number(item.original_price) || 0;

    let finalSale = saleNum > 0 ? formatAvaPrice(saleNum) : formatAvaPrice(origNum);
    let finalOrig = '';
    let promoText = formatPromoDisplay(item);

    const isRowNear = Boolean(state.rowNearMap[makeItemKey(item)]);
    if (isRowNear) {
      const baseNum = origNum > 0 ? origNum : saleNum;
      const halfNum = Math.round(baseNum * 0.5);
      finalOrig = baseNum > 0 ? formatAvaPrice(baseNum) : '';
      finalSale = halfNum > 0 ? formatAvaPrice(halfNum) : '';
      promoText = '';
    } else if (origNum > 0 && saleNum > 0 && Math.abs(origNum - saleNum) > 1e-6) {
      finalOrig = formatAvaPrice(origNum);
      finalSale = formatAvaPrice(saleNum);
    }
    const applyDate = (state.applyTime || '').trim() || 'AVAKIDS';
    const imgUrl = getProductImageUrl(item.product_code, item.product_name, item.image_url);

    return {
      name: formatProductNameDisplay(item),
      price: finalSale,
      originalPrice: finalOrig,
      promo: promoText,
      date: applyDate,
      quantity: useQty,
      product_code: String(item.product_code || '').trim(),
      isNearExpiry: isRowNear,
      image_url: imgUrl
    };
  }

  async function applySingleItemToQueue(item, qty) {
    const record = buildAvakidsQueueRecord(item, qty);
    if (!record.name || !record.price) return;

    if (typeof DBManager !== 'undefined' && typeof DBManager.addProduct === 'function' && typeof ProductController !== 'undefined') {
      await DBManager.addProduct(record);
      await ProductController.loadProducts();
      if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
        Utils.showToast(`Đã thêm: ${record.name}`);
      }
      return;
    }

    const nameInput = document.getElementById('manual-name');
    const origInput = document.getElementById('manual-original-price');
    const saleInput = document.getElementById('manual-price');
    const promoInput = document.getElementById('manual-promo');
    const dateInput = document.getElementById('manual-date');
    const qtyInput = document.getElementById('manual-quantity');

    if (nameInput) nameInput.value = record.name;
    if (origInput) origInput.value = record.originalPrice;
    if (saleInput) saleInput.value = record.price;
    if (promoInput) promoInput.value = record.promo;
    if (dateInput) dateInput.value = record.date;
    if (qtyInput) qtyInput.value = String(record.quantity);
    if (typeof ProductController !== 'undefined' && typeof ProductController.addManualProduct === 'function') {
      await ProductController.addManualProduct();
    }
  }

  async function addSelectedItemsToQueue() {
    if (state.selectedCodes.size === 0) return;
    const selectedList = state.items.filter((it) => state.selectedCodes.has(makeItemKey(it)));
    const batch = selectedList
      .map((it) => {
        const k = makeItemKey(it);
        const q = state.rowQtyMap[k] || 1;
        return buildAvakidsQueueRecord(it, q);
      })
      .filter((r) => r.name && r.price);

    if (batch.length > 0 && typeof DBManager !== 'undefined' && typeof DBManager.addProductsBatch === 'function' && typeof ProductController !== 'undefined') {
      await DBManager.addProductsBatch(batch);
      await ProductController.loadProducts();
      if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
        Utils.showToast(`Đã thêm ${batch.length} sản phẩm vào DS chờ in!`);
      }
    } else {
      for (const it of selectedList) {
        const k = makeItemKey(it);
        await applySingleItemToQueue(it, state.rowQtyMap[k] || 1);
      }
    }

    state.selectedCodes.clear();
    renderBulkBar();
    renderResults();
  }

  function renderCheckboxFilterBox(cfg) {
    const { key, wrapId, allLabel, options, selectedSet, onChanged } = cfg;
    const wrapEl = document.getElementById(wrapId);
    if (!wrapEl) return;

    const triggerBtn = wrapEl.querySelector('.ist-cb-trigger');
    const triggerText = wrapEl.querySelector('.ist-cb-trigger-text');
    const menuEl = wrapEl.querySelector('.ist-cb-menu');
    const listEl = wrapEl.querySelector('.ist-cb-list');
    const searchEl = wrapEl.querySelector('.ist-cb-search');

    if (triggerText) {
      if (selectedSet.size === 0) {
        triggerText.textContent = `Tất cả (${options.length})`;
      } else if (selectedSet.size === 1) {
        triggerText.textContent = Array.from(selectedSet)[0];
      } else {
        triggerText.textContent = `Đã chọn ${selectedSet.size} ${allLabel}`;
      }
    }
    if (triggerBtn) {
      triggerBtn.classList.toggle('has-active', selectedSet.size > 0);
      if (triggerText) triggerBtn.title = triggerText.textContent || '';
    }
    if (menuEl) {
      menuEl.classList.toggle('hidden', state.openDropdown !== key);
    }

    const q = stripDiacritics(state.dropdownSearch[key] || '');
    const filteredOpts = q ? options.filter((o) => stripDiacritics(o).includes(q)) : options;

    if (searchEl) {
      searchEl.style.display = options.length > 6 ? '' : 'none';
      if (searchEl.value !== (state.dropdownSearch[key] || '')) {
        searchEl.value = state.dropdownSearch[key] || '';
      }
    }

    if (listEl) {
      if (filteredOpts.length === 0) {
        listEl.innerHTML = '<div style="font-size:12px;color:#64748b;text-align:center;padding:8px 0;">Không có mục phù hợp</div>';
      } else {
        listEl.innerHTML = filteredOpts.map((val) => {
          const checked = selectedSet.has(val) ? 'checked' : '';
          return `<label class="ist-cb-item"><input type="checkbox" value="${escapeHTML(val)}" ${checked} /><span>${escapeHTML(val)}</span></label>`;
        }).join('');

        listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.addEventListener('change', (e) => {
            const v = e.target.value;
            if (e.target.checked) selectedSet.add(v);
            else selectedSet.delete(v);
            onChanged();
          });
        });
      }
    }
  }

  function renderSelectors() {
    const statusEl = document.getElementById('ist-status');

    const groups = Array.from(new Set(state.items.map((x) => x.category_group).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'vi')
    );
    const validGroups = new Set(groups);
    state.selectedGroups = new Set(Array.from(state.selectedGroups).filter((g) => validGroups.has(g)));

    const subPool = state.items.filter((x) => state.selectedGroups.size === 0 || state.selectedGroups.has(x.category_group));
    const subs = Array.from(new Set(subPool.map((x) => x.sub_category).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'vi')
    );
    const validSubs = new Set(subs);
    state.selectedSubs = new Set(Array.from(state.selectedSubs).filter((s) => validSubs.has(s)));

    const brandPool = subPool.filter((x) => state.selectedSubs.size === 0 || state.selectedSubs.has(x.sub_category));
    const brands = Array.from(new Set(brandPool.map((x) => x.brand).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'vi')
    );
    const validBrands = new Set(brands);
    state.selectedBrands = new Set(Array.from(state.selectedBrands).filter((b) => validBrands.has(b)));

    renderCheckboxFilterBox({
      key: 'group',
      wrapId: 'ist-group-wrap',
      allLabel: 'nhóm ngành',
      options: groups,
      selectedSet: state.selectedGroups,
      onChanged: () => { renderSelectors(); renderResults(); }
    });
    renderCheckboxFilterBox({
      key: 'sub',
      wrapId: 'ist-sub-wrap',
      allLabel: 'nhóm hàng',
      options: subs,
      selectedSet: state.selectedSubs,
      onChanged: () => { renderSelectors(); renderResults(); }
    });
    renderCheckboxFilterBox({
      key: 'brand',
      wrapId: 'ist-brand-wrap',
      allLabel: 'hãng',
      options: brands,
      selectedSet: state.selectedBrands,
      onChanged: () => { renderSelectors(); renderResults(); }
    });

    if (statusEl && state.loadedFrom) {
      statusEl.textContent = state.items.length > 0 ? `Kho: ${state.items.length.toLocaleString('vi-VN')} SP` : state.loadedFrom;
      statusEl.title = state.loadedFrom;
    }
  }

  function renderBulkBar() {
    const bulkEl = document.getElementById('ist-bulk-bar');
    if (!bulkEl) return;
    const count = state.selectedCodes.size;
    bulkEl.className = count === 0 ? 'ist-bulk-bar ist-bulk-bar--empty' : 'ist-bulk-bar ist-bulk-bar--active';
    bulkEl.innerHTML = `
      <div style="white-space:nowrap;">
        Đã chọn: <strong>${count}</strong>
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:nowrap;">
        <button type="button" id="ist-select-visible-btn" class="ist-btn" style="padding:6px 10px;">Chọn đang hiện</button>
        <button type="button" id="ist-clear-sel-btn" class="ist-btn" style="padding:6px 10px;" ${count === 0 ? 'disabled' : ''}>Bỏ chọn</button>
        <button type="button" id="ist-add-selected-btn" class="ist-btn ist-btn-success" style="padding:6px 10px;" ${count === 0 ? 'disabled' : ''}>
          + Thêm ${count} SP
        </button>
      </div>
    `;

    document.getElementById('ist-select-visible-btn')?.addEventListener('click', () => {
      const visible = getFilteredItems().slice(0, 120);
      visible.forEach((it) => state.selectedCodes.add(makeItemKey(it)));
      renderBulkBar();
      renderResults();
    });

    document.getElementById('ist-clear-sel-btn')?.addEventListener('click', () => {
      state.selectedCodes.clear();
      renderBulkBar();
      renderResults();
    });

    document.getElementById('ist-add-selected-btn')?.addEventListener('click', addSelectedItemsToQueue);
  }

  function renderResults() {
    const listEl = document.getElementById('ist-results');
    const countEl = document.getElementById('ist-filter-count');
    if (!listEl) return;

    const matched = getFilteredItems();
    const rows = matched.slice(0, 120);

    if (countEl) {
      countEl.textContent =
        matched.length > 120
          ? `120 / ${matched.length.toLocaleString('vi-VN')} SP`
          : `${matched.length.toLocaleString('vi-VN')} SP khớp`;
      countEl.title =
        matched.length > 120
          ? `Hiển thị tối đa 120 / ${matched.length.toLocaleString('vi-VN')} SP khớp (gõ thêm từ khóa để thu hẹp)`
          : '';
    }

    if (rows.length === 0) {
      listEl.innerHTML = `<div style="padding:16px;text-align:center;color:#64748b;">Không tìm thấy sản phẩm phù hợp. Thử gõ từ khóa ngắn hơn (vd: <code>friso 3</code>) hoặc bấm <strong>Xóa lọc</strong>.</div>`;
      return;
    }

    listEl.innerHTML = rows
      .map((item, idx) => {
        const key = makeItemKey(item);
        const isChecked = state.selectedCodes.has(key);
        const rowQty = state.rowQtyMap[key] || 1;
        const rawSale = Number(item.sale_price) || 0;
        const rawOrig = Number(item.original_price) || 0;
        const isNear = Boolean(state.rowNearMap[key]);
        const baseNear = rawOrig > 0 ? rawOrig : rawSale;
        const saleNum = isNear ? Math.round(baseNear * 0.5) : rawSale;
        const origNum = isNear ? baseNear : rawOrig;
        const saleStr = saleNum > 0 ? `${formatVND(saleNum)}đ` : '';
        const origStr = origNum > 0 && saleNum > 0 && origNum > saleNum ? `${formatVND(origNum)}đ` : '';
        const discountPct = isNear ? (baseNear > 0 ? 50 : 0) : Math.round(Number(item.discount_pct) || 0);
        const promoStr = isNear ? '' : formatPromoDisplay(item);
        const safeName = escapeHTML(formatProductNameDisplay(item));
        const safeBrand = escapeHTML(item.brand || '');
        const safeCat = escapeHTML(item.sub_category || item.category_group || '');
        const safeCode = escapeHTML(item.product_code || '-');
        const safePromo = escapeHTML(promoStr);
        const safeUrl = escapeHTML(getProductOfficialUrl(item.product_code, item.product_url));
        const imgUrl = getProductImageUrl(item.product_code, item.product_name, item.image_url);
        const safeImg = escapeHTML(imgUrl);
        const thumbHtml = imgUrl
          ? `<div class="ist-thumb-box" data-zoom-src="${safeImg}" data-zoom-title="${safeName}"><img src="${safeImg}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.classList.add('ist-thumb-fallback');this.parentElement.removeAttribute('data-zoom-src');this.outerHTML='IMG';" /></div>`
          : `<div class="ist-thumb-box ist-thumb-fallback" title="Chưa có ảnh SP">IMG</div>`;

        return `
          <div class="ist-item ${isChecked ? 'checked' : ''}" data-idx="${idx}">
            <div class="ist-item-left">
              <input type="checkbox" class="ist-row-check" data-idx="${idx}" ${isChecked ? 'checked' : ''} style="cursor:pointer;accent-color:#f05a9d;flex-shrink:0;" />
              ${thumbHtml}
              <div style="min-width:0;flex:1;">
                <div class="ist-item-title">
                  ${safeName}
                  ${item.is_flash_sale ? '<span class="ist-badge">Flash Sale</span>' : ''}
                  ${discountPct > 0 ? `<span class="ist-discount-pill">-${discountPct}%</span>` : ''}
                </div>
                <div class="ist-item-meta">
                  <span class="ist-meta-chip ist-meta-code">#${safeCode}</span>
                  <a class="ist-meta-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer" title="Mở trang sản phẩm chính thức trên AVAKids để đối chiếu giá">Link ↗</a>
                  ${safeBrand ? `<span class="ist-meta-chip ist-meta-brand">${safeBrand}</span>` : ''}
                  ${safeCat ? `<span>${safeCat}</span>` : ''}
                </div>
                ${safePromo ? `<div class="ist-promo-note" title="${safePromo}">🎁 ${safePromo}</div>` : ''}
              </div>
            </div>
            <div class="ist-item-right">
              <div class="ist-price-box">
                <div class="ist-sale">${saleStr}</div>
                ${origStr ? `<div class="ist-orig">${origStr}</div>` : ''}
              </div>
              <input type="number" min="1" class="ist-row-qty" data-idx="${idx}" value="${rowQty}" title="Số lượng tem" />
              <label class="ist-row-near-wrap" title="Cận Date: Giảm 50% & bỏ khuyến mãi"><input type="checkbox" class="ist-row-near" data-idx="${idx}" ${isNear ? 'checked' : ''} /><span>Cận date</span></label>
              <button type="button" class="ist-btn ist-btn-pink ist-row-add" data-idx="${idx}">+ Thêm</button>
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('.ist-row-check').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const idx = Number(e.target.getAttribute('data-idx'));
        const key = makeItemKey(rows[idx]);
        if (e.target.checked) state.selectedCodes.add(key);
        else state.selectedCodes.delete(key);
        renderBulkBar();
        renderResults();
      });
    });

    listEl.querySelectorAll('.ist-row-qty').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const idx = Number(e.target.getAttribute('data-idx'));
        const key = makeItemKey(rows[idx]);
        const val = Math.max(1, parseInt(e.target.value, 10) || 1);
        state.rowQtyMap[key] = val;
        e.target.value = String(val);
      });
    });

    listEl.querySelectorAll('.ist-row-near').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const idx = Number(e.target.getAttribute('data-idx'));
        const key = makeItemKey(rows[idx]);
        if (e.target.checked) state.rowNearMap[key] = true;
        else delete state.rowNearMap[key];
        renderResults();
      });
    });

    listEl.querySelectorAll('.ist-row-add').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-idx'));
        const item = rows[idx];
        const key = makeItemKey(item);
        const qty = state.rowQtyMap[key] || 1;
        await applySingleItemToQueue(item, qty);
      });
    });

    listEl.querySelectorAll('.ist-thumb-box[data-zoom-src]').forEach((box) => {
      box.addEventListener('mouseenter', () => AvakidsImageZoom.show(box));
      box.addEventListener('mouseleave', () => AvakidsImageZoom.hide());
    });
  }

  function mountUI() {
    const tabInfo = findTabContainer();
    if (!tabInfo) return;

    injectStyles();
    const { parent, manualTab, batchTab, imageTab } = tabInfo;
    if (document.getElementById('ist-tab-bar')) return;

    const targetForm = findFormContainer(manualTab);

    const tabBar = document.createElement('div');
    tabBar.id = 'ist-tab-bar';
    tabBar.className = 'ist-tab-bar';

    const iconAttrs = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" aria-hidden="true" style="flex-shrink:0;"';

    const btnSuper = document.createElement('button');
    btnSuper.type = 'button';
    btnSuper.id = 'ist-tab-btn';
    btnSuper.className = 'ist-tab-btn active';
    btnSuper.innerHTML = `<svg ${iconAttrs}><rect x="3" y="5" width="4" height="4" rx="1"/><line x1="10" y1="7" x2="21" y2="7"/><rect x="3" y="11" width="4" height="4" rx="1"/><line x1="10" y1="13" x2="21" y2="13"/><rect x="3" y="17" width="4" height="4" rx="1"/><line x1="10" y1="19" x2="21" y2="19"/></svg><span>Chọn từ danh sách</span>`;

    const btnManual = document.createElement('button');
    btnManual.type = 'button';
    btnManual.className = 'ist-tab-btn';
    btnManual.innerHTML = `<svg ${iconAttrs}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg><span>Gõ tay</span>`;

    const btnBatch = document.createElement('button');
    btnBatch.type = 'button';
    btnBatch.className = 'ist-tab-btn';
    btnBatch.innerHTML = `<svg ${iconAttrs}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg><span>Nhập Excel</span>`;

    const btnImage = document.createElement('button');
    btnImage.type = 'button';
    btnImage.id = 'ist-tab-mobile-btn';
    btnImage.className = 'ist-tab-btn';
    btnImage.innerHTML = `<svg ${iconAttrs}><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg><span>Scan Mã Sản Phẩm</span>`;

    tabBar.appendChild(btnSuper);
    tabBar.appendChild(btnImage);
    tabBar.appendChild(btnBatch);
    tabBar.appendChild(btnManual);

    const panel = document.createElement('div');
    panel.id = 'ist-panel';
    panel.innerHTML = `
      <div class="ist-header-bar">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:nowrap;min-width:0;">
          <span id="ist-status" class="ist-status-pill">Đang tải danh mục...</span>
          <span id="ist-filter-count" style="font-size:12px;color:#475569;font-weight:600;white-space:nowrap;">Đang chờ...</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:nowrap;">
          <label class="ist-toggle-chip">
            <input type="checkbox" id="ist-compact-name" checked /> Rút gọn tên SP
          </label>
          <label class="ist-toggle-chip">
            <input type="checkbox" id="ist-compact-promo" checked /> Rút gọn khuyến mãi
          </label>
          <label class="ist-toggle-chip">
            <input type="checkbox" id="ist-flash-only" /> Chỉ Flash Sale
          </label>
          <button type="button" id="ist-reset-filter-btn" class="ist-btn" style="padding:6px 10px;">Xóa lọc</button>
          <button type="button" id="ist-refresh-btn" class="ist-btn ist-btn-primary" style="padding:6px 10px;">Làm mới giá</button>
        </div>
      </div>

      <div class="ist-grid-4">
        <div class="ist-field">
          <label for="ist-search-input">Tìm nhanh sản phẩm</label>
          <input id="ist-search-input" type="text" placeholder="Tên, mã SP (vd. friso 3)..." autocomplete="off" />
        </div>
        <div class="ist-field ist-cb-dropdown" id="ist-group-wrap">
          <label>Nhóm ngành</label>
          <button type="button" class="ist-cb-trigger" data-ist-dd="group" title="Tất cả nhóm ngành">
            <span class="ist-cb-trigger-text">-- Tất cả nhóm ngành --</span>
            <span style="font-size:12px;opacity:0.65;">▼</span>
          </button>
          <div class="ist-cb-menu hidden">
            <div class="ist-cb-actions">
              <button type="button" class="ist-cb-act-btn ist-cb-act-all" data-ist-act="all" data-ist-key="group">Chọn tất cả</button>
              <button type="button" class="ist-cb-act-btn ist-cb-act-clear" data-ist-act="clear" data-ist-key="group">Tất cả (Bỏ lọc)</button>
            </div>
            <input type="text" class="ist-cb-search" placeholder="Tìm nhóm ngành..." />
            <div class="ist-cb-list"></div>
          </div>
        </div>
        <div class="ist-field ist-cb-dropdown" id="ist-sub-wrap">
          <label>Nhóm hàng</label>
          <button type="button" class="ist-cb-trigger" data-ist-dd="sub" title="Tất cả nhóm hàng">
            <span class="ist-cb-trigger-text">-- Tất cả nhóm hàng --</span>
            <span style="font-size:12px;opacity:0.65;">▼</span>
          </button>
          <div class="ist-cb-menu hidden">
            <div class="ist-cb-actions">
              <button type="button" class="ist-cb-act-btn ist-cb-act-all" data-ist-act="all" data-ist-key="sub">Chọn tất cả</button>
              <button type="button" class="ist-cb-act-btn ist-cb-act-clear" data-ist-act="clear" data-ist-key="sub">Tất cả (Bỏ lọc)</button>
            </div>
            <input type="text" class="ist-cb-search" placeholder="Tìm nhóm hàng..." />
            <div class="ist-cb-list"></div>
          </div>
        </div>
        <div class="ist-field ist-cb-dropdown" id="ist-brand-wrap">
          <label>Hãng</label>
          <button type="button" class="ist-cb-trigger" data-ist-dd="brand" title="Tất cả hãng">
            <span class="ist-cb-trigger-text">-- Tất cả hãng --</span>
            <span style="font-size:12px;opacity:0.65;">▼</span>
          </button>
          <div class="ist-cb-menu hidden">
            <div class="ist-cb-actions">
              <button type="button" class="ist-cb-act-btn ist-cb-act-all" data-ist-act="all" data-ist-key="brand">Chọn tất cả</button>
              <button type="button" class="ist-cb-act-btn ist-cb-act-clear" data-ist-act="clear" data-ist-key="brand">Tất cả (Bỏ lọc)</button>
            </div>
            <input type="text" class="ist-cb-search" placeholder="Tìm hãng..." />
            <div class="ist-cb-list"></div>
          </div>
        </div>
      </div>

      <div class="ist-grid-2">
        <div class="ist-field" style="margin-bottom:0;display:flex;align-items:center;gap:8px;flex:0 1 300px;">
          <label for="ist-apply-time" style="margin-bottom:0;white-space:nowrap;">Thời gian áp dụng</label>
          <input id="ist-apply-time" type="text" placeholder="Vd: 20/11 - 30/11" style="flex:1;min-width:120px;" />
        </div>
        <div id="ist-bulk-bar" class="ist-bulk-bar ist-bulk-bar--empty" style="margin-bottom:0;flex:1 1 auto;"></div>
      </div>

      <div id="ist-results" class="ist-results"></div>
    `;

    const anchorParent = targetForm?.parentElement || parent.parentElement;
    const anchorBefore = targetForm || parent.nextSibling;
    anchorParent.insertBefore(tabBar, anchorBefore);
    anchorParent.insertBefore(panel, anchorBefore);

    if (parent && parent.id !== 'ist-tab-bar') {
      parent.style.display = 'none';
    }

    const switchMode = (mode) => {
      state.activeTab = mode;
      btnManual.classList.toggle('active', mode === 'manual');
      btnSuper.classList.toggle('active', mode === 'super');
      btnBatch.classList.toggle('active', mode === 'batch');
      btnImage.classList.toggle('active', mode === 'image');

      panel.style.display = mode === 'super' ? 'block' : 'none';
      if (targetForm) {
        targetForm.style.display = mode === 'super' ? 'none' : '';
      }
      if (mode === 'manual' && manualTab) manualTab.click();
      if (mode === 'batch' && batchTab) batchTab.click();
      if (mode === 'image' && imageTab) {
        imageTab.click();
        if (window.ImageBatchMatcher && typeof window.ImageBatchMatcher.onTabActivated === 'function') {
          window.ImageBatchMatcher.onTabActivated();
        }
      }
      if (mode === 'super') {
        document.getElementById('ist-search-input')?.focus();
      }
    };

    btnManual.addEventListener('click', () => switchMode('manual'));
    btnSuper.addEventListener('click', () => switchMode('super'));
    btnBatch.addEventListener('click', () => switchMode('batch'));
    btnImage.addEventListener('click', () => {
      if (window.HomeCommsManager && HomeCommsManager.isOpen) HomeCommsManager.close();
      const appObj = window.App || (typeof App !== 'undefined' ? App : null);
      if (appObj && typeof appObj.switchView === 'function') appObj.switchView('mobile-scan');
    });

    const setMap = {
      group: () => state.selectedGroups,
      sub: () => state.selectedSubs,
      brand: () => state.selectedBrands
    };
    const optsMap = {
      group: () => Array.from(new Set(state.items.map((x) => x.category_group).filter(Boolean))),
      sub: () => Array.from(new Set(state.items.filter((x) => state.selectedGroups.size === 0 || state.selectedGroups.has(x.category_group)).map((x) => x.sub_category).filter(Boolean))),
      brand: () => Array.from(new Set(state.items.filter((x) => (state.selectedGroups.size === 0 || state.selectedGroups.has(x.category_group)) && (state.selectedSubs.size === 0 || state.selectedSubs.has(x.sub_category))).map((x) => x.brand).filter(Boolean)))
    };

    panel.querySelectorAll('.ist-cb-trigger').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.getAttribute('data-ist-dd');
        state.openDropdown = state.openDropdown === key ? '' : key;
        renderSelectors();
      });
    });

    panel.querySelectorAll('.ist-cb-menu').forEach((menu) => {
      menu.addEventListener('click', (e) => e.stopPropagation());
    });

    panel.querySelectorAll('.ist-cb-act-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.getAttribute('data-ist-key');
        const act = btn.getAttribute('data-ist-act');
        const targetSet = setMap[key]?.();
        if (!targetSet) return;
        targetSet.clear();
        if (act === 'all') {
          optsMap[key]().forEach((v) => targetSet.add(v));
        }
        renderSelectors();
        renderResults();
      });
    });

    panel.querySelectorAll('.ist-cb-search').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const wrap = inp.closest('.ist-cb-dropdown');
        const key = wrap?.querySelector('.ist-cb-trigger')?.getAttribute('data-ist-dd') || '';
        if (key) {
          state.dropdownSearch[key] = e.target.value;
          renderSelectors();
        }
      });
    });

    if (!window._istOutsideListenerBound) {
      window._istOutsideListenerBound = true;
      document.addEventListener('click', () => {
        if (state.openDropdown) {
          state.openDropdown = '';
          renderSelectors();
        }
      });
    }

    document.getElementById('ist-search-input')?.addEventListener('input', (e) => {
      state.keyword = e.target.value;
      renderResults();
    });

    document.getElementById('ist-compact-name')?.addEventListener('change', (e) => {
      state.compactName = e.target.checked;
      renderResults();
    });

    document.getElementById('ist-compact-promo')?.addEventListener('change', (e) => {
      state.compactPromo = e.target.checked;
      renderResults();
    });

    document.getElementById('ist-flash-only')?.addEventListener('change', (e) => {
      state.onlyFlash = e.target.checked;
      renderResults();
    });

    document.getElementById('ist-apply-time')?.addEventListener('input', (e) => {
      state.applyTime = e.target.value;
    });

    document.getElementById('ist-reset-filter-btn')?.addEventListener('click', () => {
      state.selectedGroups.clear();
      state.selectedSubs.clear();
      state.selectedBrands.clear();
      state.dropdownSearch = {};
      state.openDropdown = '';
      state.keyword = '';
      state.onlyFlash = false;
      const kw = document.getElementById('ist-search-input');
      const fl = document.getElementById('ist-flash-only');
      if (kw) kw.value = '';
      if (fl) fl.checked = false;
      renderSelectors();
      renderResults();
    });

    document.getElementById('ist-refresh-btn')?.addEventListener('click', async () => {
      const st = document.getElementById('ist-status');
      if (st) st.textContent = 'Đang đồng bộ toàn bộ danh mục từ Supabase...';
      try {
        await fetchAllCatalogFromSupabase(true);
      } catch (err) {
        if (st) st.textContent = `Lỗi: ${err.message}`;
      }
    });

    window.AvakidsCatalog = {
      refresh: (force = true) => fetchAllCatalogFromSupabase(force),
      getImageUrl: getProductImageUrl,
      getItems: () => state.items.slice(),
      getMediaInfo: () => ({
        imageMapCount: Object.keys(state.imageMap || {}).length,
        nameImageMapCount: Object.keys(state.nameImageMap || {}).length
      }),
      formatPromo: (item) => formatPromoDisplay(item),
      buildQueueRecord: (item, qty = 1) => buildAvakidsQueueRecord(item, qty),
      addItemToQueue: (item, qty = 1) => applySingleItemToQueue(item, qty),
      addItemsBatchToQueue: async (entries) => {
        const list = Array.isArray(entries) ? entries : [];
        const batch = list
          .map((e) => buildAvakidsQueueRecord(e.item || e, e.qty || 1))
          .filter((r) => r.name && r.price);
        if (batch.length === 0) return 0;
        if (typeof DBManager !== 'undefined' && typeof DBManager.addProductsBatch === 'function' && typeof ProductController !== 'undefined') {
          await DBManager.addProductsBatch(batch);
          await ProductController.loadProducts();
          if (typeof Utils !== 'undefined' && typeof Utils.showToast === 'function') {
            Utils.showToast(`Đã thêm ${batch.length} sản phẩm vào DS chờ in!`);
          }
          return batch.length;
        }
        for (const e of list) {
          await applySingleItemToQueue(e.item || e, e.qty || 1);
        }
        return batch.length;
      },
      getStatus: () => ({
        count: state.items.length,
        latestUpdate: state.latestUpdate,
        loadedFrom: state.loadedFrom
      })
    };

    loadCachedMediaMap();
    renderBulkBar();
    switchMode('super');

    fetchAllCatalogFromSupabase(false).catch((err) => {
      const st = document.getElementById('ist-status');
      if (st) st.textContent = `Lỗi: ${err.message}`;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountUI);
  } else {
    mountUI();
  }
})();
