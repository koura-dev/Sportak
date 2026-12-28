/* Sportak admin dashboard — core: state, api, router, shell, shared UI. */
'use strict';

var API = '/api/admin';

var state = {
  lang: localStorage.getItem('sk_lang') || 'ar',
  token: localStorage.getItem('sk_token') || '',
  admin: null,
  permissions: [],
  route: { name: '', id: '' },
  filters: {},
  bootstrapNeeded: false,
};

function t(ar, en) {
  return state.lang === 'ar' ? ar : en;
}

/* --------------------------------------------------------------------- api */

function apiFetch(path, options) {
  var opts = options || {};
  var headers = { 'content-type': 'application/json' };
  if (state.token) headers.authorization = 'Bearer ' + state.token;
  return fetch(API + path, {
    method: opts.method || 'GET',
    headers: headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  }).then(function (res) {
    return res.text().then(function (raw) {
      var data = null;
      try {
        data = raw ? JSON.parse(raw) : null;
      } catch (e) {
        data = null;
      }
      if (!res.ok) {
        var message = (data && data.error && data.error.message) || t('حصل خطأ غير متوقع', 'Something went wrong');
        var err = new Error(message);
        err.status = res.status;
        err.code = data && data.error && data.error.code;
        if (res.status === 401 && state.token) logout(true);
        throw err;
      }
      return data;
    });
  });
}

function apiGet(path) {
  return apiFetch(path);
}
function apiPost(path, body) {
  return apiFetch(path, { method: 'POST', body: body });
}
function apiPatch(path, body) {
  return apiFetch(path, { method: 'PATCH', body: body });
}
function apiPut(path, body) {
  return apiFetch(path, { method: 'PUT', body: body });
}
function apiDelete(path) {
  return apiFetch(path, { method: 'DELETE' });
}

/* ------------------------------------------------------------------ format */

function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(value) {
  if (value === null || value === undefined) return '—';
  var n = Number(value);
  if (!isFinite(n)) return '—';
  return n.toLocaleString(state.lang === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 }) + ' ' + t('ج.م', 'EGP');
}

function count(value) {
  var n = Number(value || 0);
  return n.toLocaleString(state.lang === 'ar' ? 'ar-EG' : 'en-US');
}

function when(value) {
  if (!value) return '—';
  var d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  var locale = state.lang === 'ar' ? 'ar-EG' : 'en-GB';
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short' }) + ' · ' + d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

function dayOnly(value) {
  if (!value) return '—';
  var d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(state.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: '2-digit', month: 'short' });
}

function initials(name) {
  var parts = String(name || '?').trim().split(/\s+/);
  return (parts[0] || '?').slice(0, 1) + (parts[1] ? parts[1].slice(0, 1) : '');
}

var STATUS = {
  pending: ['قيد الانتظار', 'Pending', 'amber'],
  under_review: ['تحت المراجعة', 'Under review', 'blue'],
  verified: ['مؤكد', 'Confirmed', 'green'],
  rejected: ['مرفوض', 'Rejected', 'red'],
  cancelled: ['ملغي', 'Cancelled', 'gray'],
  active: ['نشط', 'Active', 'green'],
  expired: ['منتهي', 'Expired', 'gray'],
  approved: ['معتمد', 'Approved', 'green'],
  unsubmitted: ['لسه مقدمش', 'Not submitted', 'gray'],
  published: ['ظاهر', 'Published', 'green'],
  hidden: ['مخفي', 'Hidden', 'red'],
  open: ['مفتوح', 'Open', 'amber'],
  in_progress: ['جاري', 'In progress', 'blue'],
  in_review: ['تحت المراجعة', 'In review', 'blue'],
  resolved: ['اتحل', 'Resolved', 'green'],
  dismissed: ['مرفوض', 'Dismissed', 'gray'],
  closed: ['مقفول', 'Closed', 'gray'],
  pending_booking: ['بانتظار التأكيد', 'Awaiting confirmation', 'amber'],
  confirmed: ['مؤكد', 'Confirmed', 'green'],
  scheduled: ['محجوز', 'Scheduled', 'blue'],
  completed: ['خلصت', 'Completed', 'green'],
  no_show: ['غياب', 'No show', 'red'],
  low: ['منخفضة', 'Low', 'gray'],
  normal: ['عادية', 'Normal', 'blue'],
  high: ['عالية', 'High', 'amber'],
  urgent: ['عاجلة', 'Urgent', 'red'],
};

function statusBadge(status) {
  var meta = STATUS[status] || [status, status, 'gray'];
  return '<span class="badge ' + meta[2] + '">' + esc(t(meta[0], meta[1])) + '</span>';
}

function methodLabel(method) {
  var map = {
    vodafone_cash: ['فودافون كاش', 'Vodafone Cash'],
    orange_cash: ['أورنج كاش', 'Orange Cash'],
    etisalat_cash: ['اتصالات كاش', 'Etisalat Cash'],
    instapay: ['إنستاباي', 'InstaPay'],
    cash: ['كاش', 'Cash'],
    other: ['أخرى', 'Other'],
  };
  var hit = map[method] || [method || '—', method || '—'];
  return t(hit[0], hit[1]);
}

/* -------------------------------------------------------------------- ui */

function toast(message, kind) {
  var wrap = document.getElementById('toasts');
  var el = document.createElement('div');
  el.className = 'toast ' + (kind || '');
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(function () {
    el.style.opacity = '0';
    el.style.transition = 'opacity .2s';
    setTimeout(function () {
      el.remove();
    }, 220);
  }, kind === 'err' ? 6000 : 3200);
}

function openModal(html, opts) {
  var root = document.getElementById('modal-root');
  root.innerHTML =
    '<div class="modal-back" data-modal-back>' +
    '<div class="modal ' + ((opts && opts.wide) ? 'wide' : '') + '" role="dialog">' + html + '</div>' +
    '</div>';
}

function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
}

function modalShell(title, body, footer) {
  return (
    '<div class="modal-head"><h3>' + esc(title) + '</h3><button class="x" data-act="close-modal">&times;</button></div>' +
    '<div class="modal-body">' + body + '</div>' +
    '<div class="modal-foot">' + footer + '</div>'
  );
}

function field(label, name, value, opts) {
  var o = opts || {};
  var type = o.type || 'text';
  if (type === 'textarea') {
    return (
      '<div class="field"><label>' + esc(label) + '</label><textarea class="input" name="' + name + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + '>' + esc(value || '') + '</textarea></div>'
    );
  }
  if (type === 'select') {
    var options = (o.options || [])
      .map(function (opt) {
        return '<option value="' + esc(opt.value) + '"' + (String(opt.value) === String(value) ? ' selected' : '') + '>' + esc(opt.label) + '</option>';
      })
      .join('');
    return '<div class="field"><label>' + esc(label) + '</label><select class="input" name="' + name + '">' + options + '</select></div>';
  }
  return (
    '<div class="field"><label>' + esc(label) + '</label><input class="input" type="' + type + '" name="' + name + '" value="' +
    esc(value === null || value === undefined ? '' : value) + '"' +
    (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
    (o.min !== undefined ? ' min="' + o.min + '"' : '') + ' /></div>'
  );
}

function formValues(form) {
  var data = {};
  Array.prototype.forEach.call(form.querySelectorAll('input,select,textarea'), function (el) {
    if (!el.name) return;
    if (el.type === 'checkbox') data[el.name] = el.checked;
    else if (el.type === 'number') data[el.name] = el.value === '' ? null : Number(el.value);
    else data[el.name] = el.value;
  });
  return data;
}

function pagerHtml(meta) {
  if (!meta || !meta.total) return '';
  return (
    '<div class="pager"><span>' + t('إجمالي', 'Total') + ' ' + count(meta.total) + '</span>' +
    '<button class="btn btn-ghost btn-sm" data-act="page" data-page="' + (meta.page - 1) + '"' + (meta.page <= 1 ? ' disabled' : '') + '>' + t('السابق', 'Previous') + '</button>' +
    '<span>' + count(meta.page) + ' / ' + count(meta.pages) + '</span>' +
    '<button class="btn btn-ghost btn-sm" data-act="page" data-page="' + (meta.page + 1) + '"' + (meta.page >= meta.pages ? ' disabled' : '') + '>' + t('التالي', 'Next') + '</button></div>'
  );
}

function emptyState(title, sub) {
  return '<div class="empty"><div class="big">🗂️</div><b>' + esc(title) + '</b><span>' + esc(sub || '') + '</span></div>';
}

function loadingBlock() {
  return '<div class="loading"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
}

function errorBlock(err) {
  return (
    '<div class="err-card"><b>' + t('مش قادر أجيب البيانات', 'Could not load the data') + '</b><div style="margin-top:6px">' +
    esc(err && err.message ? err.message : '') + '</div>' +
    '<div style="margin-top:10px"><button class="btn btn-ghost btn-sm" data-act="reload">' + t('جرب تاني', 'Try again') + '</button></div></div>'
  );
}

/* ------------------------------------------------------------------ auth */

function has(permission) {
  var list = state.permissions || [];
  return list.indexOf('*') >= 0 || list.indexOf(permission) >= 0;
}

function saveSession(token, admin) {
  state.token = token;
  state.admin = admin;
  state.permissions = (admin && admin.role && admin.role.permissions) || [];
  localStorage.setItem('sk_token', token);
}

function logout(silent) {
  state.token = '';
  state.admin = null;
  state.permissions = [];
  localStorage.removeItem('sk_token');
  if (!silent) toast(t('خرجت من اللوحة', 'Signed out'));
  renderLogin();
}

/* ------------------------------------------------------------------ shell */

var NAV = [
  {
    title: ['نظرة عامة', 'Overview'],
    items: [{ key: 'dashboard', ar: 'لوحة المعلومات', en: 'Dashboard', icon: '▦', perm: 'dashboard.view' }],
  },
  {
    title: ['المستخدمون', 'People'],
    items: [
      { key: 'trainees', ar: 'المتدربين', en: 'Trainees', icon: '🏃', perm: 'trainees.view' },
      { key: 'captains', ar: 'الكباتن', en: 'Captains', icon: '🏋️', perm: 'captains.view' },
      { key: 'verification', ar: 'مراجعة الاعتماد', en: 'Verification', icon: '✔', perm: 'captains.view' },
    ],
  },
  {
    title: ['الكتالوج', 'Catalogue'],
    items: [
      { key: 'sports', ar: 'الرياضات والتخصصات', en: 'Sports & specs', icon: '🥇', perm: 'captains.view' },
      { key: 'plans', ar: 'الباقات', en: 'Packages', icon: '🎟️', perm: 'plans.view' },
    ],
  },
  {
    title: ['المال', 'Money'],
    items: [
      { key: 'subscriptions', ar: 'الاشتراكات', en: 'Subscriptions', icon: '🔁', perm: 'subscriptions.view' },
      { key: 'payments', ar: 'مراجعة المدفوعات', en: 'Payments', icon: '💳', perm: 'payments.view' },
    ],
  },
  {
    title: ['التشغيل', 'Operations'],
    items: [
      { key: 'bookings', ar: 'الحجوزات', en: 'Bookings', icon: '📅', perm: 'bookings.view' },
      { key: 'mealplans', ar: 'البرامج الغذائية', en: 'Meal plans', icon: '🥗', perm: 'mealplans.view' },
    ],
  },
  {
    title: ['الدعم', 'Support'],
    items: [
      { key: 'complaints', ar: 'الشكاوى', en: 'Complaints', icon: '🎫', perm: 'complaints.view' },
      { key: 'reports', ar: 'البلاغات', en: 'Reports', icon: '🚩', perm: 'reports.view' },
      { key: 'reviews', ar: 'التقييمات', en: 'Reviews', icon: '⭐', perm: 'reviews.view' },
    ],
  },
  {
    title: ['المحتوى', 'Content'],
    items: [
      { key: 'notifications', ar: 'الإشعارات', en: 'Notifications', icon: '🔔', perm: 'notifications.send' },
      { key: 'content', ar: 'صفحات المحتوى', en: 'Pages', icon: '📄', perm: 'content.manage' },
    ],
  },
  {
    title: ['الإدارة', 'Administration'],
    items: [
      { key: 'staff', ar: 'الموظفين والصلاحيات', en: 'Staff & roles', icon: '👥', perm: 'staff.manage' },
      { key: 'stats', ar: 'الإحصائيات والتقارير', en: 'Statistics', icon: '📈', perm: 'stats.view' },
      { key: 'settings', ar: 'إعدادات المنصة', en: 'Settings', icon: '⚙️', perm: 'settings.manage' },
      { key: 'audit', ar: 'سجل النشاطات', en: 'Activity log', icon: '🧾', perm: 'audit.view' },
    ],
  },
];

function navHtml() {
  return NAV.map(function (group) {
    var items = group.items.filter(function (item) {
      return has(item.perm);
    });
    if (!items.length) return '';
    return (
      '<div class="nav-group"><div class="nav-title">' + esc(t(group.title[0], group.title[1])) + '</div>' +
      items
        .map(function (item) {
          return (
            '<div class="nav-item' + (state.route.name === item.key ? ' active' : '') + '" data-act="go" data-route="' + item.key + '">' +
            '<span class="ico">' + item.icon + '</span><span>' + esc(t(item.ar, item.en)) + '</span></div>'
          );
        })
        .join('') +
      '</div>'
    );
  }).join('');
}

function firstAllowedRoute() {
  for (var g = 0; g < NAV.length; g += 1) {
    for (var i = 0; i < NAV[g].items.length; i += 1) {
      if (has(NAV[g].items[i].perm)) return NAV[g].items[i].key;
    }
  }
  return '';
}

function shellHtml() {
  var admin = state.admin || { name: '—', role: { nameAr: '', nameEn: '' } };
  var roleName = admin.role ? t(admin.role.nameAr || admin.role.nameEn, admin.role.nameEn || admin.role.nameAr) : '';
  return (
    '<div class="shell">' +
    '<aside class="sidebar">' +
    '<div class="top"><div class="logo-mark">S</div><div><div class="name">' + t('سبورتاك', 'Sportak') + '</div><div class="tag">' + t('لوحة الإدارة', 'Admin dashboard') + '</div></div></div>' +
    '<nav class="nav">' + navHtml() + '</nav>' +
    '<div class="foot">' + t('الإصدار', 'Version') + ' ' + esc(window.__APP_VERSION || '1.0') + '</div>' +
    '</aside>' +
    '<div class="main">' +
    '<header class="topbar">' +
    '<button class="burger" data-act="nav-toggle">☰</button>' +
    '<div><h2 id="page-title">' + t('لوحة المعلومات', 'Dashboard') + '</h2><div class="crumb" id="page-crumb"></div></div>' +
    '<div class="spacer"></div>' +
    '<button class="icon-btn" data-act="lang" title="' + t('English', 'العربية') + '">' + (state.lang === 'ar' ? 'EN' : 'ع') + '</button>' +
    '<div class="who"><div class="avatar">' + esc(initials(admin.name)) + '</div><div class="meta"><b>' + esc(admin.name) + '</b><span>' + esc(roleName) + '</span></div></div>' +
    '<button class="icon-btn" data-act="logout" title="' + t('خروج', 'Sign out') + '">⏻</button>' +
    '</header>' +
    '<main class="content" id="view">' + loadingBlock() + '</main>' +
    '</div></div>'
  );
}

/* ----------------------------------------------------------------- router */

function parseHash() {
  var raw = (location.hash || '#/dashboard').replace(/^#\/?/, '');
  var parts = raw.split('/');
  return { name: parts[0] || 'dashboard', id: parts[1] || '' };
}

function go(route, id) {
  location.hash = '#/' + route + (id ? '/' + id : '');
}

var PAGES = {};

/* Detail screens that are not their own sidebar entry. */
var PAGE_META = {
  trainee: { ar: 'ملف متدرب', en: 'Trainee file', icon: '🏃', perm: 'trainees.view' },
  captain: { ar: 'ملف كابتن', en: 'Captain file', icon: '🏋️', perm: 'captains.view' },
};

function currentPageConfig(name) {
  for (var g = 0; g < NAV.length; g += 1) {
    for (var i = 0; i < NAV[g].items.length; i += 1) {
      if (NAV[g].items[i].key === name) return NAV[g].items[i];
    }
  }
  return PAGE_META[name] || null;
}

async function renderView() {
  var view = document.getElementById('view');
  if (!view) return;
  var page = PAGES[state.route.name];
  var config = currentPageConfig(state.route.name);
  var title = document.getElementById('page-title');
  if (title && config) title.textContent = t(config.ar, config.en);
  if (!page) {
    view.innerHTML = errorBlock(new Error(t('الصفحة مش موجودة', 'Page not found')));
    return;
  }
  if (config && !has(config.perm)) {
    view.innerHTML = errorBlock(new Error(t('مالكش صلاحية على الصفحة دي', 'Your role cannot open this page')));
    return;
  }
  view.innerHTML = loadingBlock();
  try {
    var html = await page(state.route.id);
    view.innerHTML = html;
    if (window.__afterRender) window.__afterRender(state.route.name);
  } catch (err) {
    view.innerHTML = errorBlock(err);
  }
}

function onRouteChange() {
  state.route = parseHash();
  document.body.classList.remove('nav-open');
  if (!state.token) {
    renderLogin();
    return;
  }
  if (!state.admin) {
    loadMe().then(function () {
      if (!state.admin) return;
      var allowed = firstAllowedRoute();
      if (allowed && !currentPageConfig(state.route.name)) go(allowed);
      else if (allowed && !has((currentPageConfig(state.route.name) || {}).perm)) go(allowed);
      else renderShell();
    });
    return;
  }
  renderShell();
}

function renderShell() {
  // Rebuilt whole on every render so a language switch also updates the topbar,
  // the user block and the footer, not just the sidebar.
  document.getElementById('root').innerHTML = shellHtml();
  renderView();
}

async function loadMe() {
  try {
    var data = await apiGet('/me');
    state.admin = data.admin;
    state.permissions = data.permissions || [];
    return data;
  } catch (err) {
    if (err.status === 401) logout(true);
    return null;
  }
}

/* ------------------------------------------------------------------ login */

function renderLogin() {
  var root = document.getElementById('root');
  document.body.classList.remove('nav-open');
  root.innerHTML =
    '<div class="login-wrap">' +
    '<div class="login-hero">' +
    '<div class="brand"><div class="logo-mark">S</div>' + t('سبورتاك', 'Sportak') + '</div>' +
    '<div><h1>' + t('لوحة إدارة المنصة', 'Platform admin') + '</h1>' +
    '<p>' + t('كل حاجة على المنصة من مكان واحد: الكباتن والمتدربين، الاعتماد، الاشتراكات، المدفوعات، والشكاوى — بصلاحيات محسوبة وسجل لكل حركة.', 'Everything in one place: captains and trainees, verification, subscriptions, payments and complaints — with real permissions and an audit trail.') + '</p>' +
    '<div class="points">' +
    '<div class="point"><span class="dot"></span>' + t('صلاحيات لكل دور: كل موظف بيشوف اللي يخصه بس', 'Per-role permissions: each staff member sees only their area') + '</div>' +
    '<div class="point"><span class="dot"></span>' + t('سجل نشاطات لكل تعديل على البيانات', 'An activity log for every data change') + '</div>' +
    '<div class="point"><span class="dot"></span>' + t('مراجعة المدفوعات والاعتمادات بخطوات واضحة', 'Payment and verification review with clear steps') + '</div>' +
    '</div></div>' +
    '<div style="color:#5C6B85;font-size:11.5px;z-index:1">© ' + new Date().getFullYear() + ' KOURA</div>' +
    '</div>' +
    '<div class="login-card-wrap"><div class="login-card">' +
    '<h2>' + t('تسجيل الدخول', 'Sign in') + '</h2>' +
    '<p class="sub">' + t('بحساب موظف الإدارة بتاعك', 'With your staff account') + '</p>' +
    '<form id="login-form">' +
    '<div class="field"><label>' + t('الإيميل', 'Email') + '</label><input class="input" type="email" name="email" autocomplete="username" required /></div>' +
    '<div class="field"><label>' + t('كلمة السر', 'Password') + '</label><input class="input" type="password" name="password" autocomplete="current-password" required /></div>' +
    '<button class="btn btn-primary btn-block" type="submit">' + t('دخول', 'Sign in') + '</button>' +
    '</form>' +
    '<div id="login-error" style="margin-top:12px"></div>' +
    '<div style="margin-top:18px;text-align:center"><button class="btn btn-ghost btn-sm" data-act="bootstrap">' + t('أول مرة؟ إنشاء حساب المالك', 'First time? Create the owner account') + '</button></div>' +
    '</div></div></div>';

  var form = document.getElementById('login-form');
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var values = formValues(form);
    var button = form.querySelector('button');
    button.disabled = true;
    apiPost('/auth/login', values)
      .then(function (data) {
        saveSession(data.token, data.admin);
        toast(t('أهلاً بيك', 'Welcome back'), 'ok');
        state.route = parseHash();
        var allowed = firstAllowedRoute();
        if (!currentPageConfig(state.route.name) || !has((currentPageConfig(state.route.name) || {}).perm)) {
          if (allowed) go(allowed);
        } else {
          renderShell();
        }
      })
      .catch(function (err) {
        document.getElementById('login-error').innerHTML =
          '<div class="note" style="background:var(--red-soft);border-color:#FBD5D5;color:#991B1B">' + esc(err.message) + '</div>';
      })
      .then(function () {
        button.disabled = false;
      });
  });
}

function openBootstrap() {
  openModal(
    modalShell(
      t('إنشاء حساب المالك', 'Create the owner account'),
      '<div class="note blue" style="margin-bottom:14px">' + t('الشاشة دي بتشتغل مرة واحدة بس، وأول ما يتعمل حساب موظف بتتقفل لوحدها.', 'This screen works once: as soon as a staff account exists it closes itself.') + '</div>' +
        '<form id="bootstrap-form">' +
        field(t('الاسم', 'Name'), 'name', '') +
        field(t('الإيميل', 'Email'), 'email', '', { type: 'email' }) +
        field(t('كلمة السر', 'Password'), 'password', '', { type: 'password' }) +
        '</form>' +
        '<div id="bootstrap-error" style="margin-top:10px"></div>',
      '<button class="btn btn-ghost" data-act="close-modal">' + t('إلغاء', 'Cancel') + '</button>' +
        '<button class="btn btn-primary" data-act="bootstrap-submit">' + t('إنشاء', 'Create') + '</button>'
    )
  );
  document.getElementById('bootstrap-form').addEventListener('submit', function (event) {
    event.preventDefault();
    submitBootstrap();
  });
}

function submitBootstrap() {
  var form = document.getElementById('bootstrap-form');
  if (!form) return;
  var values = formValues(form);
  apiPost('/auth/bootstrap', values)
    .then(function (data) {
      saveSession(data.token, data.admin);
      closeModal();
      toast(t('تم إنشاء الحساب', 'Account created'), 'ok');
      var allowed = firstAllowedRoute();
      if (allowed) go(allowed);
      else renderShell();
    })
    .catch(function (err) {
      document.getElementById('bootstrap-error').innerHTML = '<div class="note" style="background:var(--red-soft);border-color:#FBD5D5;color:#991B1B">' + esc(err.message) + '</div>';
    });
}

/* --------------------------------------------------------------- actions */

document.addEventListener('click', function (event) {
  var target = event.target.closest('[data-act]');
  if (!target) return;
  var act = target.getAttribute('data-act');
  var route = target.getAttribute('data-route');

  if (act === 'go') {
    go(route, target.getAttribute('data-route-id') || '');
    return;
  }
  if (act === 'close-modal') {
    closeModal();
    return;
  }
  if (act === 'nav-toggle') {
    document.body.classList.toggle('nav-open');
    return;
  }
  if (act === 'lang') {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    localStorage.setItem('sk_lang', state.lang);
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    if (state.admin) renderShell();
    else renderLogin();
    return;
  }
  if (act === 'logout') {
    logout();
    return;
  }
  if (act === 'bootstrap') {
    openBootstrap();
    return;
  }
  if (act === 'bootstrap-submit') {
    submitBootstrap();
    return;
  }
  if (act === 'reload') {
    renderView();
    return;
  }
  if (act === 'page') {
    var pageNumber = Number(target.getAttribute('data-page'));
    state.filters[state.route.name] = state.filters[state.route.name] || {};
    state.filters[state.route.name].page = pageNumber;
    renderView();
    return;
  }
  if (act === 'chip') {
    var key = target.getAttribute('data-key');
    var value = target.getAttribute('data-value');
    state.filters[state.route.name] = state.filters[state.route.name] || {};
    state.filters[state.route.name][key] = value;
    state.filters[state.route.name].page = 1;
    renderView();
    return;
  }
  if (act === 'set-lang-attr') return;
});

document.addEventListener('click', function (event) {
  if (event.target.hasAttribute && event.target.hasAttribute('data-modal-back')) closeModal();
});

document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') closeModal();
});

var searchTimer = null;
document.addEventListener('input', function (event) {
  var input = event.target;
  if (!input.hasAttribute || !input.hasAttribute('data-search')) return;
  var value = input.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    state.filters[state.route.name] = state.filters[state.route.name] || {};
    state.filters[state.route.name].q = value;
    state.filters[state.route.name].page = 1;
    renderView();
  }, 350);
});

window.addEventListener('hashchange', onRouteChange);

/* ---------------------------------------------------------------- helpers */

function filtersFor(name) {
  state.filters[name] = state.filters[name] || {};
  return state.filters[name];
}

function queryString(params) {
  var parts = [];
  Object.keys(params).forEach(function (key) {
    var value = params[key];
    if (value === undefined || value === null || value === '') return;
    parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
  });
  return parts.length ? '?' + parts.join('&') : '';
}

function chipsRow(name, key, options, current) {
  return (
    '<div class="chips">' +
    options
      .map(function (opt) {
        var active = String(current || '') === String(opt.value);
        return '<button class="chip' + (active ? ' active' : '') + '" data-act="chip" data-key="' + key + '" data-value="' + esc(opt.value) + '">' + esc(opt.label) + '</button>';
      })
      .join('') +
    '</div>'
  );
}

function toolbarHtml(opts) {
  var search = opts.search === false ? '' :
    '<div class="search grow"><span class="s-ico">🔍</span><input class="input" data-search placeholder="' + esc(opts.placeholder || t('بحث…', 'Search…')) + '" value="' + esc(opts.q || '') + '" /></div>';
  return '<div class="toolbar">' + search + (opts.extra || '') + '</div>';
}

function tableHtml(columns, rows, opts) {
  var o = opts || {};
  if (!rows.length) return emptyState(o.emptyTitle || t('مفيش بيانات', 'Nothing here yet'), o.emptySub || '');
  return (
    '<div class="table-wrap"><table><thead><tr>' +
    columns.map(function (col) {
      return '<th>' + esc(col.h) + '</th>';
    }).join('') +
    '</tr></thead><tbody>' +
    rows
      .map(function (row, index) {
        return '<tr' + (o.rowAttrs ? ' ' + o.rowAttrs(row, index) : '') + '>' +
          columns.map(function (col) {
            return '<td' + (col.cls ? ' class="' + col.cls + '"' : '') + '>' + col.cell(row, index) + '</td>';
          }).join('') + '</tr>';
      })
      .join('') +
    '</tbody></table></div>'
  );
}

/**
 * A bar chart with real breathing room for its labels: only every `tickEvery`
 * bar (plus the last one) carries a date, so the axis stays readable at 360px
 * and at 1600px instead of turning into an unreadable band.
 */
function barChart(series, opts) {
  var o = opts || {};
  if (!series || !series.length) return '';
  var values = series.map(function (item) { return Number(o.value(item)) || 0; });
  var max = Math.max.apply(null, values.concat([1]));
  var ticks = o.tickEvery || Math.max(1, Math.ceil(series.length / 7));
  var html = series.map(function (item, index) {
    var value = values[index];
    var height = Math.max(2, Math.round((value / max) * 100));
    var showLabel = index % ticks === 0 || index === series.length - 1;
    var title = o.title ? o.title(item) : String(value);
    return (
      '<div class="bar' + (value ? '' : ' muted') + '" style="height: ' + height + '%" title="' + esc(title) + '">' +
      (showLabel ? '<span>' + esc(o.label(item)) + '</span>' : '') +
      '</div>'
    );
  }).join('');
  return '<div class="bars">' + html + '</div>';
}

function personCell(name, sub) {
  return (
    '<div class="row-main"><div class="avatar">' + esc(initials(name)) + '</div><div class="t"><b>' + esc(name || '—') + '</b>' +
    (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div></div>'
  );
}

/* ------------------------------------------------------------------- boot */

window.__APP_VERSION = '1.0.0';

function boot() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  state.route = parseHash();
  if (!state.token) {
    renderLogin();
    return;
  }
  loadMe().then(function () {
    if (!state.admin) return;
    var allowed = firstAllowedRoute();
    if (!allowed) {
      document.getElementById('root').innerHTML = errorBlock(new Error(t('دورك مش فيه أي صلاحية، كلم المالك.', 'Your role has no permissions; ask the owner.')));
      return;
    }
    if (!currentPageConfig(state.route.name) || !has(currentPageConfig(state.route.name).perm)) {
      go(allowed);
      return;
    }
    renderShell();
  });
}

document.addEventListener('DOMContentLoaded', boot);
