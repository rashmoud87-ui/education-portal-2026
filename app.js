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
  const listingSubtitle = document.getElementById('listingSubtitle');
  const subtabsEl = document.getElementById('subtabs');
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
    subtab: 'all',
    type: 'all',
    year: 'all',
    sort: 'year-desc',
    page: 1,
    perPage: 24,
  };

  // ---------- Helpers ----------
  function hasCat(doc, cat) {
    return Array.isArray(doc.categories) && doc.categories.indexOf(cat) !== -1;
  }
  function hasAnyCat(doc, cats) {
    return Array.isArray(doc.categories) && cats.some(c => doc.categories.indexOf(c) !== -1);
  }
  function isType(doc, t) { return doc.type === t; }
  function textOf(doc) { return (doc.title || '') + ' ' + (doc.categories || []).join(' '); }

  // ---------- Categories config ----------
  const CATEGORY_DEFS = [
    { id: 'all',          name: 'كل المستندات',        icon: '📚', desc: 'عرض كل القرارات والكتب والقوانين', match: () => true },
    { id: 'decisions',    name: 'القرارات الوزارية',    icon: '📜', desc: 'القرارات ministerial المنشورة', match: (d) => isType(d,'قرار وزاري') || hasCat(d,'قرارات وزارية') },
    { id: 'circulars',    name: 'الكتب الدورية',        icon: '📩', desc: 'التعاميم والكتب الدورية', match: (d) => isType(d,'كتاب دوري') || hasCat(d,'كتب دورية') },
    { id: 'laws',         name: 'القوانين',             icon: '⚖️', desc: 'القوانين والتشريعات التعليمية', match: (d) => isType(d,'قانون') || hasCat(d,'قوانين') },
    { id: 'fund',         name: 'صندوق الدعم',          icon: '🏛️', desc: 'كل ما يخص صندوق دعم وتمويل المشروعات التعليمية', match: (d) => hasCat(d,'صندوق الدعم') || /صندوق|دعم وتمويل|المشروعات التعليمية/.test(d.title) },
    { id: 'official',     name: 'المدارس الرسمية/الحكومية', icon: '🏫', desc: 'مستندات المدارس الرسمية والحكومية', match: (d) => hasCat(d,'المدارس الرسمية/الحكومية') || /حكومي|حكومية|رسمي|رسمية|رسميه/.test(d.title) },
    { id: 'experimental', name: 'المدارس التجريبية',    icon: '🧪', desc: 'كل ما يخص المدارس التجريبية', match: (d) => hasCat(d,'المدارس التجريبية') || /تجريب/.test(d.title) },
    { id: 'private',      name: 'المدارس الخاصة',       icon: '🏢', desc: 'تنظيم وأحكام المدارس الخاصة', match: (d) => hasCat(d,'المدارس الخاصة') || /خاص|خاصة|أهلي|اهلي/.test(d.title) },
    { id: 'international',name: 'المدارس الدولية',      icon: '🌍', desc: 'قرارات ولوائح المدارس الدولية', match: (d) => hasCat(d,'المدارس الدولية') || /دولي|دولية|دولى/.test(d.title) },
    { id: 'fees',         name: 'المصروفات والرسوم',    icon: '💳', desc: 'المصروفات الدراسية والرسوم ومقابل الخدمات', match: (d) => hasCat(d,'المصروفات والرسوم') || /مصروف|رسوم|مقابل خدمة|قيمة كتاب|كتب مدرسية/.test(d.title) },
    { id: 'japanese',     name: 'المدارس اليابانية',     icon: '🎌', desc: 'مستندات خاصة بالمدارس اليابانية', match: (d) => hasCat(d,'المدارس اليابانية') || /يابان/.test(d.title) },
    { id: 'services',     name: 'فصول الخدمات/المسائية',icon: '🌙', desc: 'قرارات فصول الخدمات والفترة المسائية', match: (d) => hasCat(d,'فصول الخدمات/المسائية') || /خدمات|مسائي|مسائية|فترة ثانية/.test(d.title) },
    { id: 'exams',        name: 'الامتحانات وشؤون الطلاب', icon: '📝', desc: 'الامتحانات والقبول والشهادات وشؤون الطلاب', match: (d) => hasCat(d,'الامتحانات وشؤون الطلاب') || /امتحان|شهادة|قبول|تقدير|دبلوم|ثانوي|اعدادي|إعدادي|ابتدائي/.test(d.title) },
    { id: 'special',      name: 'التربية الخاصة والدمج', icon: '🤝', desc: 'مستندات الدمج والتربية الخاصة', match: (d) => hasCat(d,'التربية الخاصة والدمج') || /دمج|تربية خاصة|احتياجات/.test(d.title) },
  ];

  // ---------- Subtabs ----------
  const TYPE_SUBTABS = [
    { id: 'all', name: 'الكل', match: () => true },
    { id: 'decision', name: 'قرارات وزارية', match: (d) => isType(d,'قرار وزاري') || hasCat(d,'قرارات وزارية') },
    { id: 'circular', name: 'كتب دورية', match: (d) => isType(d,'كتاب دوري') || hasCat(d,'كتب دورية') },
    { id: 'law', name: 'قوانين', match: (d) => isType(d,'قانون') || hasCat(d,'قوانين') },
    { id: 'reg', name: 'لوائح وضوابط', match: (d) => isType(d,'لائحة/ضوابط') || hasCat(d,'لوائح وضوابط') },
    { id: 'other', name: 'أخرى', match: (d) => !isType(d,'قرار وزاري') && !isType(d,'كتاب دوري') && !isType(d,'قانون') && !isType(d,'لائحة/ضوابط') && !hasCat(d,'قرارات وزارية') && !hasCat(d,'كتب دورية') && !hasCat(d,'قوانين') && !hasCat(d,'لوائح وضوابط') },
  ];

  const SUBJECT_SUBTABS = [
    { id: 'all', name: 'الكل', match: () => true },
    { id: 'official', name: 'المدارس الرسمية/الحكومية', match: (d) => hasCat(d,'المدارس الرسمية/الحكومية') || /حكومي|حكومية|رسمي|رسمية/.test(d.title) },
    { id: 'experimental', name: 'المدارس التجريبية', match: (d) => hasCat(d,'المدارس التجريبية') || /تجريب/.test(d.title) },
    { id: 'private', name: 'المدارس الخاصة', match: (d) => hasCat(d,'المدارس الخاصة') || /خاص|خاصة|أهلي|اهلي/.test(d.title) },
    { id: 'international', name: 'المدارس الدولية', match: (d) => hasCat(d,'المدارس الدولية') || /دولي|دولية|دولى/.test(d.title) },
    { id: 'fees', name: 'المصروفات والرسوم', match: (d) => hasCat(d,'المصروفات والرسوم') || /مصروف|رسوم|مقابل خدمة|قيمة كتاب/.test(d.title) },
    { id: 'fund', name: 'صندوق الدعم', match: (d) => hasCat(d,'صندوق الدعم') || /صندوق|دعم وتمويل/.test(d.title) },
    { id: 'exams', name: 'الامتحانات وشؤون الطلاب', match: (d) => hasCat(d,'الامتحانات وشؤون الطلاب') || /امتحان|شهادة|قبول|دبلوم/.test(d.title) },
    { id: 'other', name: 'أخرى', match: (d) => !hasCat(d,'المدارس الرسمية/الحكومية') && !hasCat(d,'المدارس التجريبية') && !hasCat(d,'المدارس الخاصة') && !hasCat(d,'المدارس الدولية') && !hasCat(d,'المصروفات والرسوم') && !hasCat(d,'صندوق الدعم') && !hasCat(d,'الامتحانات وشؤون الطلاب') && !/حكومي|رسمي|تجريب|خاص|خاصة|دولي|مصروف|رسوم|صندوق|امتحان|شهادة|قبول/.test(d.title) },
  ];

  const FUND_SUBTABS = [
    { id: 'all', name: 'الكل', match: () => true },
    { id: 'law', name: 'قوانين', match: (d) => isType(d,'قانون') || hasCat(d,'قوانين') || /قانون/.test(d.title) },
    { id: 'decision', name: 'قرارات وزارية', match: (d) => isType(d,'قرار وزاري') || hasCat(d,'قرارات وزارية') || /قرار/.test(d.title) },
    { id: 'circular', name: 'كتب دورية', match: (d) => isType(d,'كتاب دوري') || hasCat(d,'كتب دورية') || /دوري|دورى|كتاب/.test(d.title) },
    { id: 'reg', name: 'لوائح وضوابط', match: (d) => isType(d,'لائحة/ضوابط') || hasCat(d,'لوائح وضوابط') || /لائحة|ضوابط|نظام/.test(d.title) },
    { id: 'other', name: 'نماذج/أخرى', match: (d) => {
      const isLaw = isType(d,'قانون') || hasCat(d,'قوانين') || /قانون/.test(d.title);
      const isDec = isType(d,'قرار وزاري') || hasCat(d,'قرارات وزارية') || /قرار/.test(d.title);
      const isCirc = isType(d,'كتاب دوري') || hasCat(d,'كتب دورية') || /دوري|دورى/.test(d.title);
      const isReg = isType(d,'لائحة/ضوابط') || hasCat(d,'لوائح وضوابط') || /لائحة|ضوابط|نظام/.test(d.title);
      return !(isLaw || isDec || isCirc || isReg);
    }},
  ];

  function getSubtabsForCategory(catId) {
    if (catId === 'all') return null;
    if (catId === 'fund') return FUND_SUBTABS;
    if (catId === 'decisions' || catId === 'circulars' || catId === 'laws') return SUBJECT_SUBTABS;
    // school/subject categories: show type subtabs
    return TYPE_SUBTABS;
  }

  function getActiveCategoryDef() {
    return CATEGORY_DEFS.find(c => c.id === state.category) || CATEGORY_DEFS[0];
  }
  function getActiveSubtabs() {
    return getSubtabsForCategory(state.category);
  }
  function getActiveSubtabDef() {
    const tabs = getActiveSubtabs();
    if (!tabs) return null;
    return tabs.find(t => t.id === state.subtab) || tabs[0];
  }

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
      .replace(/[ًٌٍَُِّْـ]/g, '')
      .replace(/‎/g, '')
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
    return String(relPath).split('/').map(encodeURIComponent).join('/');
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

  function countForSubtab(catDef, subtabDef) {
    let n = 0;
    for (const d of DOCS) {
      if (!catDef.match(d)) continue;
      if (subtabDef.match(d)) n++;
    }
    return n;
  }

  // ---------- Stats ----------
  function renderStats() {
    const total = DOCS.length;
    const decisions = DOCS.filter(d => d.type === 'قرار وزاري' || hasCat(d,'قرارات وزارية')).length;
    const circulars = DOCS.filter(d => d.type === 'كتاب دوري' || hasCat(d,'كتب دورية')).length;
    const laws = DOCS.filter(d => d.type === 'قانون' || hasCat(d,'قوانين')).length;
    document.getElementById('statTotal').textContent = total;
    document.getElementById('statDecisions').textContent = decisions;
    document.getElementById('statCirculars').textContent = circulars;
    document.getElementById('statLaws').textContent = laws;
    document.getElementById('footerCount').textContent = 'عدد المستندات المفهرسة: ' + total;
  }

  // ---------- Year filter ----------
  function populateYears() {
    yearFilter.innerHTML = '<option value="all">كل السنوات</option>';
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
        state.subtab = 'all';
        state.page = 1;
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

  // ---------- Subtabs ----------
  function renderSubtabs() {
    const tabs = getActiveSubtabs();
    const catDef = getActiveCategoryDef();
    if (!tabs) {
      subtabsEl.innerHTML = '';
      subtabsEl.classList.remove('show');
      listingSubtitle.textContent = '';
      return;
    }
    // Keep only subtabs that have items (except "all")
    const visible = tabs.filter(t => t.id === 'all' || countForSubtab(catDef, t) > 0);
    if (visible.length <= 1) {
      subtabsEl.innerHTML = '';
      subtabsEl.classList.remove('show');
      listingSubtitle.textContent = '';
      return;
    }
    if (!visible.find(t => t.id === state.subtab)) state.subtab = 'all';

    subtabsEl.classList.add('show');
    subtabsEl.innerHTML = '';
    visible.forEach(t => {
      const count = countForSubtab(catDef, t);
      const btn = document.createElement('button');
      btn.className = 'subtab-btn' + (state.subtab === t.id ? ' active' : '');
      btn.type = 'button';
      btn.innerHTML = '<span>' + escapeHtml(t.name) + '</span><span class="subtab-count">' + count + '</span>';
      btn.addEventListener('click', () => {
        state.subtab = t.id;
        state.page = 1;
        // when subtab represents a type, sync type filter for clarity
        if (state.category === 'fund' || TYPE_SUBTABS.some(x => x.id === t.id && ['decision','circular','law','reg'].includes(x.id))) {
          if (t.id === 'decision') { state.type = 'all'; typeFilter.value = 'all'; }
          else if (t.id === 'circular') { state.type = 'all'; typeFilter.value = 'all'; }
          else if (t.id === 'law') { state.type = 'all'; typeFilter.value = 'all'; }
        }
        renderSubtabs();
        render();
      });
      subtabsEl.appendChild(btn);
    });

    if (state.category === 'fund') {
      listingSubtitle.textContent = 'اختر تبويبًا داخليًا لعرض قسم محدد داخل صندوق الدعم.';
    } else if (state.category === 'decisions' || state.category === 'circulars' || state.category === 'laws') {
      listingSubtitle.textContent = 'يمكنك التصفية حسب نوع المدرسة/الموضوع داخل هذا القسم.';
    } else {
      listingSubtitle.textContent = 'تبويبات داخلية لتقسيم المستندات حسب النوع.';
    }
  }

  // ---------- Filtering ----------
  function getFiltered() {
    const q = normalizeArabic(state.query);
    const catDef = getActiveCategoryDef();
    const subtabDef = getActiveSubtabDef();
    let list = DOCS.filter(d => {
      if (!catDef.match(d)) return false;
      if (subtabDef && !subtabDef.match(d)) return false;
      if (state.type !== 'all' && d.type !== state.type) return false;
      if (state.year !== 'all' && d.year !== state.year) return false;
      if (q) {
        const hay = normalizeArabic([d.title, d.number, d.year, d.type, (d.categories||[]).join(' '), d.ext].join(' '));
        const hayRaw = (d.title + ' ' + (d.number||'') + ' ' + (d.year||'')).toLowerCase();
        if (hay.indexOf(q) === -1 && hayRaw.indexOf(state.query.toLowerCase().trim()) === -1) return false;
      }
      return true;
    });

    list.sort((a,b) => {
      if (state.sort === 'title') return (a.title || '').localeCompare((b.title || ''), 'ar');
      if (state.sort === 'year-asc') return (a.year || '0000').localeCompare(b.year || '0000') || (a.title || '').localeCompare((b.title || ''), 'ar');
      return (b.year || '0000').localeCompare(a.year || '0000') || (a.title || '').localeCompare((b.title || ''), 'ar');
    });
    return list;
  }

  // ---------- Render list ----------
  function render() {
    const list = getFiltered();
    const catDef = getActiveCategoryDef();
    const subtabDef = getActiveSubtabDef();
    const total = list.length;
    const shown = list.slice(0, state.page * state.perPage);

    resultsCount.textContent = total;
    const subtabLabel = (subtabDef && state.subtab !== 'all') ? ' / ' + subtabDef.name : '';
    activeFilterLabel.textContent = catDef.name + subtabLabel + (state.year !== 'all' ? ' ? ' + state.year : '') + (state.type !== 'all' && state.category === 'all' ? ' ? ' + state.type : '');
    listingTitle.textContent = catDef.name + (subtabLabel ? ' — ' + subtabDef.name : '');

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
      if (doc.year) metaParts.push('<span><span class="meta-label">سنة:</span> <strong>' + escapeHtml(doc.year) + '</strong></span>');
      metaParts.push('<span><span class="meta-label">النوع:</span> ' + escapeHtml((doc.ext || '').toUpperCase()) + '</span>');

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
          '<button class="icon-btn primary js-view" data-id="' + escapeHtml(String(doc.id)) + '" aria-label="عرض التفاصيل">عرض</button>' +
          '<a class="icon-btn action-pill js-open" href="' + fileUrl(doc.file) + '" target="_blank" rel="noopener noreferrer" aria-label="فتح في نافذة جديدة" title="فتح في نافذة جديدة">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3h7v7"/><path d="M10 14L21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>' +
            '<span>فتح</span>' +
          '</a>' +
          '<a class="icon-btn action-pill download js-download" href="' + fileUrl(doc.file) + '" download="' + escapeHtml(safeDownloadName(doc)) + '" aria-label="تحميل المستند" title="تحميل المستند">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>' +
            '<span>تحميل</span>' +
          '</a>' +
        '</div>';
      frag.appendChild(card);
    });
    resultsList.appendChild(frag);

    resultsList.querySelectorAll('.js-view').forEach(btn => {
      btn.addEventListener('click', () => openDoc(btn.dataset.id));
    });

    loadMoreBtn.hidden = shown.length >= total;
  }

  // ---------- Modal ----------
  function findDoc(id) {
    return DOCS.find(d => String(d.id) === String(id)) || null;
  }

  function openDoc(id) {
    const doc = findDoc(id);
    if (!doc) return;
    modalType.textContent = doc.type;
    modalTitle.textContent = doc.title;

    const meta = [];
    if (doc.number) meta.push('<span class="meta-item"><span>الرقم:</span> <strong>' + escapeHtml(doc.number) + '</strong></span>');
    if (doc.year) meta.push('<span class="meta-item"><span>السنة:</span> <strong>' + escapeHtml(doc.year) + '</strong></span>');
    meta.push('<span class="meta-item"><span>النوع:</span> <strong>' + escapeHtml((doc.ext||'').toUpperCase()) + '</strong></span>');
    meta.push('<span class="meta-item"><span>التصنيفات:</span> <strong>' + escapeHtml((doc.categories||[]).join(' • ')) + '</strong></span>');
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

    const ext = (doc.ext || '').toLowerCase();
    const canPreview = ext === 'pdf' || ['jpg','jpeg','png'].indexOf(ext) !== -1;
    if (canPreview) {
      docFrame.hidden = false;
      docFallback.hidden = true;
      docFrame.src = url;
      viewerHint.textContent = ext === 'pdf' ? 'إذا لم يظهر الملف، استخدم زر الفتح.' : '';
    } else {
      docFrame.hidden = true;
      docFrame.src = 'about:blank';
      docFallback.hidden = false;
      viewerHint.textContent = 'المعاينة غير متاحة لهذا النوع.';
    }

    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    try { history.replaceState(null, '', '#doc=' + encodeURIComponent(String(doc.id))); } catch (e) { location.hash = '#doc=' + encodeURIComponent(String(doc.id)); }
  }

  function closeModal() {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    docFrame.src = 'about:blank';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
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
    state.subtab = 'all';
    state.type = 'all';
    state.year = 'all';
    state.sort = 'year-desc';
    state.page = 1;
    searchInput.value = '';
    typeFilter.value = 'all';
    yearFilter.value = 'all';
    sortFilter.value = 'year-desc';
    renderCategories();
    renderSubtabs();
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
    state.subtab = 'all';
    state.type = 'all';
    state.page = 1;
    typeFilter.value = 'all';
    renderCategories();
    renderSubtabs();
    render();
    document.querySelector('.section-head-row').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  openFundLawBtn.addEventListener('click', () => {
    let doc = DOCS.find(d => /قانون\s*213|213.*2020.*صندوق|قانون الصندوق/.test(d.title) && /صندوق|دعم/.test(d.title + ' ' + (d.categories||[]).join(' ')));
    if (!doc) doc = DOCS.find(d => /قانون/.test(d.title) && /صندوق|227|213/.test(d.title));
    if (!doc) doc = DOCS.find(d => (hasCat(d,'صندوق الدعم') || /صندوق/.test(d.title)) && (d.type === 'قانون' || hasCat(d,'قوانين')));
    if (doc) openDoc(doc.id);
    else {
      state.category = 'fund';
      state.subtab = 'law';
      state.type = 'all';
      typeFilter.value = 'all';
      renderCategories();
      renderSubtabs();
      render();
    }
  });

  function openFromHash() {
    const m = (location.hash || '').match(/doc=([^&]+)/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      if (findDoc(id)) openDoc(id);
    }
  }

  function init() {
    renderStats();
    populateYears();
    renderCategories();
    renderSubtabs();
    render();
    openFromHash();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
