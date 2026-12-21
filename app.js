(() => {
  'use strict';

  const DOCS = Array.isArray(window.DOCS) ? window.DOCS : [];

  // ---------- Elements ----------
  const searchInput = document.getElementById('searchInput');
  const clearSearch = document.getElementById('clearSearch');
  const resultsCount = document.getElementById('resultsCount');
  const activeFilterLabel = document.getElementById('activeFilterLabel');
  const categoriesGrid = document.getElementById('categoriesGrid');
  const resultsList = document.getElementById('resultsList');
  const emptyState = document.getElementById('emptyState');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  const typeFilter = document.getElementById('typeFilter');
  const yearFilter = document.getElementById('yearFilter');
  const sortFilter = document.getElementById('sortFilter');
  const listingTitle = document.getElementById('listingTitle');
  const resetBtn = document.getElementById('resetBtn');
  const openFundBtn = document.getElementById('openFundBtn');
  const openFundLawBtn = document.getElementById('openFundLawBtn');

  // modal
  const modal = document.getElementById('detailModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalClose = document.getElementById('modalClose');
  const modalType = document.getElementById('modalType');
  const modalTitle = document.getElementById('modalTitle');
  const modalMeta = document.getElementById('modalMeta');
  const modalTags = document.getElementById('modalTags');
  const modalOpen = document.getElementById('modalOpen');
  const modalDownload = document.getElementById('modalDownload');
  const modalCopy = document.getElementById('modalCopy');
  const docFrame = document.getElementById('docFrame');
  const docFallback = document.getElementById('docFallback');
  const viewerHint = document.getElementById('viewerHint');

  // ---------- State ----------
  const state = {
    query: '',
    category: 'all',
    type: 'all',
    year: 'all',
    sort: 'year-desc',
    page: 1,
    perPage: 24,
  };

  // ---------- Categories config ----------
  const CATEGORY_DEFS = [
    { id: 'all',          name: 'كل المستندات',        icon: '📚', desc: 'عرض كل القرارات والكتب والقوانين', match: () => true },
    { id: 'decisions',    name: 'القرارات الوزارية',    icon: '📜', desc: 'القرارات ministerial الصادرة', match: (d) => d.type === 'قرار وزاري' || hasCat(d,'قرارات وزارية') },
    { id: 'circulars',    name: 'الكتب الدورية',        icon: '📩', desc: 'التعاميم والكتب الدورية', match: (d) => d.type === 'كتاب دوري' || hasCat(d,'كتب دورية') },
    { id: 'laws',         name: 'القوانين',             icon: '⚖️', desc: 'القوانين والتشريعات التعليمية', match: (d) => d.type === 'قانون' || hasCat(d,'قوانين') },
    { id: 'fund',         name: 'صندوق الدعم',          icon: '🏛️', desc: 'قانون ولوائح وقرارات الصندوق', match: (d) => hasCat(d,'صندوق الدعم') || /صندوق/.test(d.title) },
    { id: 'experimental', name: 'المدارس التجريبية',    icon: '🧪', desc: 'كل ما يخص المدارس التجريبية', match: (d) => hasCat(d,'مدارس تجريبية') || /تجريب/.test(d.title) },
    { id: 'private',      name: 'المدارس الخاصة',       icon: '🏫', desc: 'تنظيم ورسوم المدارس الخاصة', match: (d) => hasCat(d,'مدارس خاصة') || /خاص/.test(d.title) },
    { id: 'international',name: 'المدارس الدولية',      icon: '🌍', desc: 'قرارات ولوائح المدارس الدولية', match: (d) => hasCat(d,'مدارس دولية') || /دولي|دولى/.test(d.title) },
    { id: 'official',     name: 'المدارس الرسمية',       icon: '🏢', desc: 'المستندات الخاصة بالمدارس الرسمية', match: (d) => hasCat(d,'مدارس رسمية') || /رسمي|رسمى|رسميّة/.test(d.title) },
    { id: 'japanese',     name: 'المدارس اليابانية',     icon: '🎌', desc: 'المستندات الخاصة بالمدارس اليابانية', match: (d) => hasCat(d,'مدارس يابانية') || /يابان/.test(d.title) },
    { id: 'services',     name: 'فصول الخدمات المسائية',icon: '🌙', desc: 'قرارات فصول الخدمات والفترة المسائية', match: (d) => hasCat(d,'فصول خدمات مسائية') || /مسائ|خدمات/.test(d.title) },
    { id: 'special',      name: 'التربية الخاصة والدمج', icon: '🤝', desc: 'مستندات الدمج والتربية الخاصة', match: (d) => hasCat(d,'تربية خاصة ودمج') || /دمج|تربية خاصة|احتياجات/.test(d.title) },
  ];

  function hasCat(doc, cat) {
    return Array.isArray(doc.categories) && doc.categories.indexOf(cat) !== -1;
  }

  // ---------- Helpers ----------
  function normalizeArabic(str) {
    if (!str) return '';
    return String(str)
      .toLowerCase()
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ء/g, '')
      .replace(/[ًٌٍَُِّْ]/g, '')
      .replace(/ـ/g, '')
      .replace(/[^\u0621-\u064Aa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fileUrl(relPath) {
    // Encode each path segment to keep slashes
    return relPath.split('/').map(encodeURIComponent).join('/');
  }

  function safeDownloadName(doc) {
    const ext = (doc.ext || (doc.file || '').split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
    const base = String(doc.title || 'document')
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 90);
    return (base || 'document') + '.' + ext;
  }

  function badgeClass(type) {
    if (type === 'قانون') return 'badge-law';
    if (type === 'كتاب دوري') return 'badge-circular';
    if (type === 'قرار وزاري') return 'badge-decision';
    return 'badge-other';
  }

  function iconClass(type) {
    if (type === 'قانون') return 'type-law';
    if (type === 'كتاب دوري') return 'type-circular';
    if (type === 'قرار وزاري') return 'type-decision';
    return '';
  }

  function typeIcon(type) {
    if (type === 'قانون') return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v18M5 7l7-4 7 4M5 7v2c0 1.7 1.3 3 3 3s3-1.3 3-3V7M13 7v2c0 1.7 1.3 3 3 3s3-1.3 3-3V7M8 21h8"/></svg>';
    if (type === 'كتاب دوري') return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>';
  }

  function countForCategory(def) {
    let n = 0;
    for (const d of DOCS) if (def.match(d)) n++;
    return n;
  }

  function getActiveCategoryDef() {
    return CATEGORY_DEFS.find(c => c.id === state.category) || CATEGORY_DEFS[0];
  }

  // ---------- Stats ----------
  function renderStats() {
    const total = DOCS.length;
    const decisions = DOCS.filter(d => d.type === 'قرار وزاري').length;
    const circulars = DOCS.filter(d => d.type === 'كتاب دوري').length;
    const laws = DOCS.filter(d => d.type === 'قانون').length;
    document.getElementById('statTotal').textContent = total;
    document.getElementById('statDecisions').textContent = decisions;
    document.getElementById('statCirculars').textContent = circulars;
    document.getElementById('statLaws').textContent = laws;
    document.getElementById('footerCount').textContent = 'عدد المستندات المفهرسة: ' + total;
  }

  // ---------- Year filter ----------
  function populateYears() {
    const years = Array.from(new Set(DOCS.map(d => d.year).filter(Boolean))).sort((a,b) => b.localeCompare(a));
    for (const y of years) {
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      yearFilter.appendChild(opt);
    }
  }

  // ---------- Categories ----------
  function renderCategories() {
    categoriesGrid.innerHTML = '';
    CATEGORY_DEFS.forEach(def => {
      const count = countForCategory(def);
      const btn = document.createElement('button');
      btn.className = 'cat-card' + (def.id === state.category ? ' active' : '') + (def.id === 'fund' ? ' featured' : '');
      btn.dataset.cat = def.id;
      btn.innerHTML =
        '<div class="cat-icon" aria-hidden="true">' + def.icon + '</div>' +
        '<div class="cat-name">' + escapeHtml(def.name) + '</div>' +
        '<div class="cat-count">' + count + ' مستند</div>';
      btn.addEventListener('click', () => {
        state.category = def.id;
        state.page = 1;
        // sync type filter for convenience
        if (def.id === 'decisions') state.type = 'قرار وزاري';
        else if (def.id === 'circulars') state.type = 'كتاب دوري';
        else if (def.id === 'laws') state.type = 'قانون';
        else state.type = 'all';
        typeFilter.value = state.type;
        renderCategories();
        render();
        document.querySelector('.section-head-row').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      categoriesGrid.appendChild(btn);
    });
  }

  // ---------- Filtering ----------
  function getFiltered() {
    const q = normalizeArabic(state.query);
    const catDef = getActiveCategoryDef();
    let list = DOCS.filter(d => {
      if (!catDef.match(d)) return false;
      if (state.type !== 'all' && d.type !== state.type) return false;
      if (state.year !== 'all' && d.year !== state.year) return false;
      if (q) {
        const hay = normalizeArabic([d.title, d.number, d.year, d.type, (d.categories||[]).join(' '), d.ext].join(' '));
        // also search original (for numbers/latin)
        const hayRaw = (d.title + ' ' + (d.number||'') + ' ' + (d.year||'')).toLowerCase();
        if (hay.indexOf(q) === -1 && hayRaw.indexOf(state.query.toLowerCase().trim()) === -1) return false;
      }
      return true;
    });

    // sort
    list.sort((a,b) => {
      if (state.sort === 'title') return a.title.localeCompare(b.title, 'ar');
      if (state.sort === 'year-asc') return (a.year || '0000').localeCompare(b.year || '0000') || a.title.localeCompare(b.title, 'ar');
      // year-desc default
      return (b.year || '0000').localeCompare(a.year || '0000') || a.title.localeCompare(b.title, 'ar');
    });
    return list;
  }

  // ---------- Render list ----------
  function render() {
    const list = getFiltered();
    const catDef = getActiveCategoryDef();
    const total = list.length;
    const shown = list.slice(0, state.page * state.perPage);

    resultsCount.textContent = total;
    activeFilterLabel.textContent = catDef.name + (state.year !== 'all' ? ' — ' + state.year : '') + (state.type !== 'all' && state.category === 'all' ? ' — ' + state.type : '');
    listingTitle.textContent = catDef.name;

    resultsList.innerHTML = '';
    if (shown.length === 0) {
      emptyState.hidden = false;
      loadMoreBtn.hidden = true;
      return;
    }
    emptyState.hidden = true;

    const frag = document.createDocumentFragment();
    shown.forEach(doc => {
      const card = document.createElement('article');
      card.className = 'doc-card';
      const metaParts = [];
      if (doc.number) metaParts.push('<span><span class="meta-label">رقم:</span> <strong>' + escapeHtml(doc.number) + '</strong></span>');
      if (doc.year) metaParts.push('<span><span class="meta-label">السنة:</span> <strong>' + escapeHtml(doc.year) + '</strong></span>');
      metaParts.push('<span><span class="meta-label">الصيغة:</span> ' + escapeHtml((doc.ext || '').toUpperCase()) + '</span>');

      const tags = (doc.categories || []).slice(0, 4).map(c => {
        const cls = c === 'صندوق الدعم' ? 'tag tag-fund' : 'tag';
        return '<span class="' + cls + '">' + escapeHtml(c) + '</span>';
      }).join('');

      card.innerHTML =
        '<div class="doc-icon ' + iconClass(doc.type) + '" aria-hidden="true">' + typeIcon(doc.type) + '</div>' +
        '<div class="doc-body">' +
          '<div class="doc-title-row">' +
            '<h3 class="doc-title">' + escapeHtml(doc.title) + '</h3>' +
            '<span class="badge ' + badgeClass(doc.type) + '">' + escapeHtml(doc.type) + '</span>' +
          '</div>' +
          '<div class="doc-meta">' + metaParts.join('') + '</div>' +
          '<div class="doc-tags">' + tags + '</div>' +
        '</div>' +
        '<div class="doc-actions">' +
          '<button class="icon-btn primary js-view" data-id="' + escapeHtml(doc.id) + '" aria-label="عرض التفاصيل">عرض</button>' +
          '<a class="icon-btn action-pill js-open" href="' + fileUrl(doc.file) + '" target="_blank" rel="noopener noreferrer" aria-label="فتح في نافذة جديدة" title="فتح في نافذة جديدة">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3h7v7"/><path d="M10 14L21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>' +
            '<span>فتح</span>' +
          '</a>' +
          '<a class="icon-btn action-pill download js-download" href="' + fileUrl(doc.file) + '" download="' + escapeHtml(safeDownloadName(doc)) + '" aria-label="تحميل الملف" title="تحميل الملف">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>' +
            '<span>تحميل</span>' +
          '</a>' +
        '</div>';
      frag.appendChild(card);
    });
    resultsList.appendChild(frag);

    // wire view buttons
    resultsList.querySelectorAll('.js-view').forEach(btn => {
      btn.addEventListener('click', () => openDoc(btn.dataset.id));
    });

    loadMoreBtn.hidden = shown.length >= total;
  }

  // ---------- Modal ----------
  function findDoc(id) {
    return DOCS.find(d => d.id === id) || null;
  }

  function openDoc(id) {
    const doc = findDoc(id);
    if (!doc) return;
    modalType.textContent = doc.type;
    modalTitle.textContent = doc.title;

    const meta = [];
    if (doc.number) meta.push('<span class="meta-item"><span>الرقم:</span> <strong>' + escapeHtml(doc.number) + '</strong></span>');
    if (doc.year) meta.push('<span class="meta-item"><span>السنة:</span> <strong>' + escapeHtml(doc.year) + '</strong></span>');
    meta.push('<span class="meta-item"><span>الصيغة:</span> <strong>' + escapeHtml((doc.ext||'').toUpperCase()) + '</strong></span>');
    meta.push('<span class="meta-item"><span>التصنيف:</span> <strong>' + escapeHtml((doc.categories||[]).join('، ')) + '</strong></span>');
    modalMeta.innerHTML = meta.join('');

    modalTags.innerHTML = (doc.categories || []).map(c => {
      const cls = c === 'صندوق الدعم' ? 'tag tag-fund' : 'tag';
      return '<span class="' + cls + '">' + escapeHtml(c) + '</span>';
    }).join('');

    const url = fileUrl(doc.file);
    const dlName = safeDownloadName(doc);
    modalOpen.href = url;
    modalOpen.setAttribute('target', '_blank');
    modalOpen.setAttribute('rel', 'noopener noreferrer');
    modalDownload.href = url;
    modalDownload.setAttribute('download', dlName);
    const viewerBar = document.querySelector('.viewer-bar');
    if (viewerBar) {
      let quickWrap = viewerBar.querySelector('.viewer-quick-actions');
      if (!quickWrap) {
        quickWrap = document.createElement('div');
        quickWrap.className = 'viewer-quick-actions';
        viewerBar.appendChild(quickWrap);
      }
      quickWrap.innerHTML =
        '<a class="viewer-link" href="' + url + '" target="_blank" rel="noopener noreferrer">فتح في نافذة جديدة</a>' +
        '<a class="viewer-link download" href="' + url + '" download="' + escapeHtml(dlName) + '">تحميل الملف</a>';
    }

    const canPreview = (doc.ext || '').toLowerCase() === 'pdf' || ['jpg','jpeg','png'].indexOf((doc.ext||'').toLowerCase()) !== -1;
    if (canPreview) {
      docFrame.hidden = false;
      docFallback.hidden = true;
      docFrame.src = url;
      viewerHint.textContent = (doc.ext || '').toLowerCase() === 'pdf' ? 'إذا لم تظهر المعاينة، استخدم زر الفتح.' : '';
    } else {
      docFrame.hidden = true;
      docFrame.src = 'about:blank';
      docFallback.hidden = false;
      viewerHint.textContent = 'المعاينة غير متاحة لهذا النوع.';
    }

    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // update hash
    try { history.replaceState(null, '', '#doc=' + encodeURIComponent(doc.id)); } catch (e) { location.hash = '#doc=' + encodeURIComponent(doc.id); }
  }

  function closeModal() {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    docFrame.src = 'about:blank';
    try {
      const clean = location.pathname + location.search;
      history.replaceState(null, '', clean);
    } catch (e) { /* ignore */ }
  }

  // ---------- Events ----------
  let searchTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = searchInput.value.trim();
      state.page = 1;
      render();
    }, 180);
  });

  clearSearch.addEventListener('click', () => {
    searchInput.value = '';
    state.query = '';
    state.page = 1;
    render();
    searchInput.focus();
  });

  typeFilter.addEventListener('change', () => {
    state.type = typeFilter.value;
    state.page = 1;
    render();
  });

  yearFilter.addEventListener('change', () => {
    state.year = yearFilter.value;
    state.page = 1;
    render();
  });

  sortFilter.addEventListener('change', () => {
    state.sort = sortFilter.value;
    state.page = 1;
    render();
  });

  loadMoreBtn.addEventListener('click', () => {
    state.page += 1;
    render();
  });

  resetBtn.addEventListener('click', () => {
    state.query = '';
    state.category = 'all';
    state.type = 'all';
    state.year = 'all';
    state.sort = 'year-desc';
    state.page = 1;
    searchInput.value = '';
    typeFilter.value = 'all';
    yearFilter.value = 'all';
    sortFilter.value = 'year-desc';
    renderCategories();
    render();
  });

  modalBackdrop.addEventListener('click', closeModal);
  modalClose.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('show')) closeModal();
  });

  modalCopy.addEventListener('click', async () => {
    const text = modalTitle.textContent || '';
    try {
      await navigator.clipboard.writeText(text);
      modalCopy.textContent = 'تم النسخ';
      setTimeout(() => { modalCopy.textContent = 'نسخ اسم المستند'; }, 1400);
    } catch (e) {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); modalCopy.textContent = 'تم النسخ'; setTimeout(() => { modalCopy.textContent = 'نسخ اسم المستند'; }, 1400); } catch (err) {}
      document.body.removeChild(ta);
    }
  });

  // Fund buttons
  openFundBtn.addEventListener('click', () => {
    state.category = 'fund';
    state.type = 'all';
    state.page = 1;
    typeFilter.value = 'all';
    renderCategories();
    render();
    document.querySelector('.section-head-row').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  openFundLawBtn.addEventListener('click', () => {
    // prefer top-level "قانون الصندوق.pdf" or any doc with title containing قانون الصندوق
    let doc = DOCS.find(d => d.file === 'قانون الصندوق.pdf');
    if (!doc) doc = DOCS.find(d => /قانون الصندوق/.test(d.title));
    if (!doc) doc = DOCS.find(d => hasCat(d,'صندوق الدعم') && d.type === 'قانون');
    if (doc) openDoc(doc.id);
    else {
      state.category = 'fund';
      state.type = 'قانون';
      typeFilter.value = 'قانون';
      renderCategories();
      render();
    }
  });

  // ---------- Deep link ----------
  function openFromHash() {
    const m = (location.hash || '').match(/doc=([^&]+)/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      if (findDoc(id)) openDoc(id);
    }
  }

  // ---------- Init ----------
  function init() {
    renderStats();
    populateYears();
    renderCategories();
    render();
    openFromHash();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();

