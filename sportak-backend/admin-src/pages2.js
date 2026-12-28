/* Sportak admin dashboard — pages, part 2: catalogue, money, operations, support, admin. */

/* --------------------------------------------------------- sports & specs */

PAGES.sports = async function () {
  var data = await apiGet('/catalog');
  var canManage = has('catalog.manage');
  var bySport = {};
  data.specialisations.forEach(function (spec) {
    bySport[spec.sportId] = bySport[spec.sportId] || [];
    bySport[spec.sportId].push(spec);
  });

  var rows = data.sports.map(function (sport) {
    var specs = (bySport[sport.id] || []).map(function (spec) {
      return '<span class="badge ' + (spec.active ? 'blue' : 'gray') + '">' + esc(t(spec.nameAr, spec.nameEn)) + '</span>';
    }).join(' ');
    return (
      '<tr><td><div class="row-main"><div class="avatar">' + esc(sport.icon || '•') + '</div><div class="t"><b>' + esc(t(sport.nameAr, sport.nameEn)) + '</b><span>' + esc(t(sport.nameEn, sport.nameAr)) + '</span></div></div></td>' +
      '<td>' + (specs || '<span class="mono">—</span>') + '</td>' +
      '<td>' + (sport.active ? '<span class="badge green">' + t('مفعلة', 'Active') + '</span>' : '<span class="badge gray">' + t('موقوفة', 'Hidden') + '</span>') + '</td>' +
      '<td class="num">' + sport.sortOrder + '</td>' +
      '<td style="white-space:nowrap">' + (canManage
        ? '<button class="btn btn-ghost btn-sm" data-act="sport-edit" data-id="' + sport.id + '">' + t('تعديل', 'Edit') + '</button> ' +
          '<button class="btn btn-ghost btn-sm" data-act="spec-add" data-sport="' + sport.id + '">+ ' + t('تخصص', 'Spec') + '</button> ' +
          '<button class="btn btn-danger btn-sm" data-act="sport-delete" data-id="' + sport.id + '" data-name="' + esc(sport.nameAr) + '">' + t('حذف', 'Delete') + '</button>'
        : '—') + '</td></tr>'
    );
  }).join('');

  return (
    '<div class="page-head"><div><h1>' + t('الرياضات والتخصصات', 'Sports & specialisations') + '</h1><p>' + t('الكتالوج اللي المتدرب بيفلتر بيه', 'The catalogue trainees filter by') + '</p></div>' +
    '<div class="actions">' + (canManage ? '<button class="btn btn-primary" data-act="sport-add">' + t('إضافة رياضة', 'Add sport') + '</button>' : '') + '</div></div>' +
    '<div class="card">' +
    (rows ? '<div class="table-wrap"><table><thead><tr><th>' + t('الرياضة', 'Sport') + '</th><th>' + t('التخصصات', 'Specialisations') + '</th><th>' + t('الحالة', 'Status') + '</th><th>' + t('الترتيب', 'Order') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : emptyState(t('مفيش رياضات', 'No sports'), '')) +
    '</div>'
  );
};

/* -------------------------------------------------------------- packages */

PAGES.plans = async function () {
  var f = filtersFor('plans');
  var data = await apiGet('/plans' + queryString({ q: f.q, active: f.active, page: f.page || 1, limit: 20 }));
  var canManage = has('plans.manage');
  var columns = [
    { h: t('الباقة', 'Package'), cell: function (r) { return '<div class="t"><b>' + esc(r.name) + '</b><span class="mono">' + esc(r.captainName) + '</span></div>'; } },
    { h: t('السعر', 'Price'), cls: 'num', cell: function (r) { return money(r.price); } },
    { h: t('المدة', 'Period'), cell: function (r) { return esc(r.period); } },
    { h: t('اشتراكات', 'Subs'), cls: 'num', cell: function (r) { return count(r.subscriptions); } },
    { h: t('الحالة', 'Status'), cell: function (r) { return r.active ? '<span class="badge green">' + t('متاحة', 'Active') + '</span>' : '<span class="badge gray">' + t('موقوفة', 'Paused') + '</span>'; } },
    { h: '', cell: function (r) { return canManage ? '<button class="btn btn-ghost btn-sm" data-act="plan-edit" data-id="' + r.id + '">' + t('تعديل', 'Edit') + '</button>' : '—'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('الباقات', 'Packages') + '</h1><p>' + t('باقات الكباتن وأسعارها', 'Coach packages and prices') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث باسم الباقة أو الكابتن…', 'Search package or captain…'), extra: chipsRow('plans', 'active', [
      { value: '', label: t('الكل', 'All') },
      { value: 'true', label: t('متاحة', 'Active') },
      { value: 'false', label: t('موقوفة', 'Paused') },
    ], f.active) }) +
    tableHtml(columns, data.plans, { emptyTitle: t('مفيش باقات', 'No packages yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* --------------------------------------------------------- subscriptions */

PAGES.subscriptions = async function () {
  var f = filtersFor('subscriptions');
  var data = await apiGet('/subscriptions' + queryString({ q: f.q, status: f.status, page: f.page || 1, limit: 20 }));
  var canManage = has('subscriptions.manage');
  var columns = [
    { h: t('المتدرب', 'Trainee'), cell: function (r) { return personCell(r.traineeName, r.captainName); } },
    { h: t('الباقة', 'Package'), cell: function (r) { return esc(r.planName || '—'); } },
    { h: t('الحالة', 'Status'), cell: function (r) { return statusBadge(r.status); } },
    { h: t('الدفع', 'Payment'), cell: function (r) { return r.paymentStatus ? statusBadge(r.paymentStatus) : '—'; } },
    { h: t('السعر', 'Price'), cls: 'num', cell: function (r) { return money(r.price); } },
    { h: t('البداية', 'Start'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.startDate)) + '</span>'; } },
    { h: '', cell: function (r) { return canManage ? '<button class="btn btn-ghost btn-sm" data-act="sub-status" data-id="' + r.id + '" data-status="' + esc(r.status) + '">' + t('تغيير الحالة', 'Change status') + '</button>' : '—'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('الاشتراكات', 'Subscriptions') + '</h1><p>' + t('طلبات الاشتراك وحالاتها', 'Subscription requests and their state') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث بالمتدرب أو الكابتن…', 'Search trainee or captain…'), extra: chipsRow('subscriptions', 'status', [
      { value: '', label: t('الكل', 'All') },
      { value: 'pending', label: t('بانتظار', 'Pending') },
      { value: 'active', label: t('نشط', 'Active') },
      { value: 'expired', label: t('منتهي', 'Expired') },
      { value: 'cancelled', label: t('ملغي', 'Cancelled') },
      { value: 'rejected', label: t('مرفوض', 'Rejected') },
    ], f.status) }) +
    tableHtml(columns, data.subscriptions, { emptyTitle: t('مفيش اشتراكات', 'No subscriptions yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* -------------------------------------------------------------- payments */

PAGES.payments = async function () {
  var f = filtersFor('payments');
  var data = await apiGet('/payments' + queryString({ q: f.q, status: f.status, method: f.method, page: f.page || 1, limit: 20 }));
  var canReview = has('payments.review');
  var columns = [
    { h: t('المتدرب', 'Trainee'), cell: function (r) { return personCell(r.traineeName, r.captainName); } },
    { h: t('الباقة', 'Package'), cell: function (r) { return esc(r.planName || '—'); } },
    { h: t('المبلغ', 'Amount'), cls: 'num', cell: function (r) { return '<b>' + money(r.amount) + '</b>'; } },
    { h: t('الطريقة', 'Method'), cell: function (r) { return esc(methodLabel(r.method)); } },
    { h: t('الحالة', 'Status'), cell: function (r) { return statusBadge(r.status); } },
    { h: t('التاريخ', 'Date'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.createdAt)) + '</span>'; } },
    { h: '', cell: function (r) {
      return '<button class="btn btn-ghost btn-sm" data-act="payment-open" data-id="' + r.id + '">' + (canReview ? t('مراجعة', 'Review') : t('تفاصيل', 'Details')) + '</button>';
    } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('مراجعة المدفوعات', 'Payment review') + '</h1><p>' + t('تحويلات المتدربين للكباتن — التأكيد بيد موظف مش صورة', 'Trainee transfers to coaches: a staff member confirms, not a screenshot') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث بالاسم أو رقم المحفظة…', 'Search name or wallet number…'), extra:
      chipsRow('payments', 'status', [
        { value: '', label: t('الكل', 'All') },
        { value: 'pending', label: t('بانتظار', 'Pending') },
        { value: 'under_review', label: t('تحت المراجعة', 'In review') },
        { value: 'verified', label: t('مؤكد', 'Confirmed') },
        { value: 'rejected', label: t('مرفوض', 'Rejected') },
      ], f.status) +
      chipsRow('payments', 'method', [
        { value: '', label: t('كل الطرق', 'All methods') },
        { value: 'vodafone_cash', label: t('فودافون', 'Vodafone') },
        { value: 'instapay', label: t('إنستاباي', 'InstaPay') },
        { value: 'orange_cash', label: t('أورنج', 'Orange') },
        { value: 'etisalat_cash', label: t('اتصالات', 'Etisalat') },
      ], f.method) }) +
    tableHtml(columns, data.payments, { emptyTitle: t('مفيش مدفوعات', 'No payments yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* -------------------------------------------------------------- bookings */

PAGES.bookings = async function () {
  var f = filtersFor('bookings');
  var data = await apiGet('/bookings' + queryString({ status: f.status, page: f.page || 1, limit: 20 }));
  var canManage = has('bookings.manage');
  var columns = [
    { h: t('الموعد', 'When'), cell: function (r) { return '<b>' + esc(when(r.scheduledAt)) + '</b>'; } },
    { h: t('الكابتن', 'Captain'), cell: function (r) { return esc(r.captainName); } },
    { h: t('المتدرب', 'Trainee'), cell: function (r) { return esc(r.traineeName); } },
    { h: t('المدة', 'Duration'), cls: 'num', cell: function (r) { return count(r.durationMinutes) + ' ' + t('دقيقة', 'min'); } },
    { h: t('الحالة', 'Status'), cell: function (r) { return statusBadge(r.status); } },
    { h: '', cell: function (r) { return canManage ? '<button class="btn btn-ghost btn-sm" data-act="booking-edit" data-id="' + r.id + '" data-status="' + esc(r.status) + '" data-when="' + esc(r.scheduledAt) + '" data-duration="' + r.durationMinutes + '">' + t('تعديل', 'Edit') + '</button>' : '—'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('الحجوزات', 'Bookings') + '</h1><p>' + t('جلسات الكباتن مع المتدربين', 'Coach sessions with trainees') + '</p></div>' +
    '<div class="actions">' + (canManage ? '<button class="btn btn-primary" data-act="booking-create">' + t('حجز جلسة', 'Book a session') + '</button>' : '') + '</div></div>' +
    '<div class="card">' +
    toolbarHtml({ search: false, extra: chipsRow('bookings', 'status', [
      { value: '', label: t('الكل', 'All') },
      { value: 'pending', label: t('بانتظار التأكيد', 'Pending') },
      { value: 'confirmed', label: t('مؤكد', 'Confirmed') },
      { value: 'scheduled', label: t('محجوز', 'Scheduled') },
      { value: 'completed', label: t('خلصت', 'Completed') },
      { value: 'cancelled', label: t('ملغي', 'Cancelled') },
      { value: 'no_show', label: t('غياب', 'No show') },
    ], f.status) }) +
    tableHtml(columns, data.bookings, { emptyTitle: t('مفيش حجوزات', 'No bookings yet') }) +
    pagerHtml(data) +
    '</div>' +
    '<div class="note blue" style="margin-top:14px">' + t('المنصة بترفض حجزين متداخلين لنفس الكابتن تلقائيًا.', 'The platform rejects two overlapping bookings for the same captain automatically.') + '</div>'
  );
};

/* ------------------------------------------------------------ meal plans */

PAGES.mealplans = async function () {
  var f = filtersFor('mealplans');
  var data = await apiGet('/meal-plans' + queryString({ q: f.q, page: f.page || 1, limit: 20 }));
  var canManage = has('mealplans.manage');
  var columns = [
    { h: t('البرنامج', 'Plan'), cell: function (r) { return '<div class="t"><b>' + esc(r.title) + '</b><span>' + esc(r.traineeName) + '</span></div>'; } },
    { h: t('الكابتن', 'Captain'), cell: function (r) { return esc(r.captainName); } },
    { h: t('الوجبات', 'Meals'), cls: 'num', cell: function (r) { return count(r.meals); } },
    { h: t('التاريخ', 'Created'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.createdAt)) + '</span>'; } },
    { h: '', cell: function (r) {
      return '<button class="btn btn-ghost btn-sm" data-act="mealplan-open" data-id="' + r.id + '">' + t('عرض', 'View') + '</button>' +
        (canManage ? ' <button class="btn btn-ghost btn-sm" data-act="mealplan-edit" data-id="' + r.id + '">' + t('تعديل', 'Edit') + '</button>' : '');
    } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('البرامج الغذائية', 'Meal plans') + '</h1><p>' + t('برامج إرشادية بس — مش نصيحة طبية', 'Advisory plans only, not medical advice') + '</p></div>' +
    '<div class="actions">' + (canManage ? '<button class="btn btn-primary" data-act="mealplan-create">' + t('برنامج جديد', 'New plan') + '</button>' : '') + '</div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث بالاسم…', 'Search by name…') }) +
    tableHtml(columns, data.mealPlans, { emptyTitle: t('مفيش برامج', 'No meal plans yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* ------------------------------------------------------------- complaints */

PAGES.complaints = async function () {
  var f = filtersFor('complaints');
  var data = await apiGet('/complaints' + queryString({ q: f.q, status: f.status, priority: f.priority, page: f.page || 1, limit: 20 }));
  var columns = [
    { h: t('الشكوى', 'Complaint'), cell: function (r) { return '<div class="t"><b>' + esc(r.subject) + '</b><span>' + esc(r.userName) + ' · ' + esc(r.category) + '</span></div>'; } },
    { h: t('الأولوية', 'Priority'), cell: function (r) { return statusBadge(r.priority); } },
    { h: t('الحالة', 'Status'), cell: function (r) { return statusBadge(r.status); } },
    { h: t('التاريخ', 'Date'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.createdAt)) + '</span>'; } },
    { h: '', cell: function (r) { return '<button class="btn btn-ghost btn-sm" data-act="complaint-open" data-id="' + r.id + '">' + t('فتح', 'Open') + '</button>'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('الشكاوى', 'Complaints') + '</h1><p>' + t('شكاوى المستخدمين من التطبيقين', 'User complaints from both apps') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث…', 'Search…'), extra:
      chipsRow('complaints', 'status', [
        { value: '', label: t('الكل', 'All') },
        { value: 'open', label: t('مفتوح', 'Open') },
        { value: 'in_progress', label: t('جاري', 'In progress') },
        { value: 'closed', label: t('مقفول', 'Closed') },
      ], f.status) }) +
    tableHtml(columns, data.complaints, { emptyTitle: t('مفيش شكاوى', 'No complaints') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* ---------------------------------------------------------------- reports */

PAGES.reports = async function () {
  var f = filtersFor('reports');
  var data = await apiGet('/reports' + queryString({ status: f.status, targetType: f.targetType, page: f.page || 1, limit: 20 }));
  var canManage = has('reports.manage');
  var columns = [
    { h: t('الهدف', 'Target'), cell: function (r) { return '<span class="badge purple">' + esc(r.targetType) + '</span>'; } },
    { h: t('السبب', 'Reason'), cell: function (r) { return '<div class="t"><b>' + esc(r.reason) + '</b><span>' + esc((r.details || '').slice(0, 80)) + '</span></div>'; } },
    { h: t('المبلغ', 'Reporter'), cell: function (r) { return esc(r.reporterName || '—'); } },
    { h: t('الحالة', 'Status'), cell: function (r) { return statusBadge(r.status); } },
    { h: t('التاريخ', 'Date'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.createdAt)) + '</span>'; } },
    { h: '', cell: function (r) { return canManage ? '<button class="btn btn-ghost btn-sm" data-act="report-handle" data-id="' + r.id + '" data-type="' + esc(r.targetType) + '">' + t('معالجة', 'Handle') + '</button>' : '—'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('البلاغات', 'Reports') + '</h1><p>' + t('بلاغات المستخدمين عن محتوى أو حساب', 'User reports about content or accounts') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ search: false, extra:
      chipsRow('reports', 'status', [
        { value: '', label: t('الكل', 'All') },
        { value: 'open', label: t('مفتوح', 'Open') },
        { value: 'in_review', label: t('تحت المراجعة', 'In review') },
        { value: 'resolved', label: t('اتحل', 'Resolved') },
        { value: 'dismissed', label: t('مرفوض', 'Dismissed') },
      ], f.status) }) +
    tableHtml(columns, data.reports, { emptyTitle: t('مفيش بلاغات', 'No reports') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* ---------------------------------------------------------------- reviews */

PAGES.reviews = async function () {
  var f = filtersFor('reviews');
  var data = await apiGet('/reviews' + queryString({ q: f.q, status: f.status, page: f.page || 1, limit: 20 }));
  var canModerate = has('reviews.moderate');
  var columns = [
    { h: t('التقييم', 'Review'), cell: function (r) { return '<div class="t"><b>' + count(r.rating) + '★ ' + esc(r.captainName) + '</b><span>' + esc(r.traineeName) + '</span></div>'; } },
    { h: t('التعليق', 'Comment'), cell: function (r) { return '<span style="color:#475569">' + esc((r.comment || '—').slice(0, 120)) + '</span>'; } },
    { h: t('الحالة', 'Status'), cell: function (r) { return statusBadge(r.status); } },
    { h: t('التاريخ', 'Date'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.createdAt)) + '</span>'; } },
    { h: '', cell: function (r) {
      if (!canModerate) return '—';
      return r.status === 'hidden'
        ? '<button class="btn btn-success btn-sm" data-act="review-moderate" data-id="' + r.id + '" data-action="publish">' + t('إظهار', 'Publish') + '</button>'
        : '<button class="btn btn-danger btn-sm" data-act="review-moderate" data-id="' + r.id + '" data-action="hide">' + t('إخفاء', 'Hide') + '</button>';
    } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('التقييمات', 'Reviews') + '</h1><p>' + t('مراجعة تقييمات المتدربين للكباتن', 'Moderate trainee reviews of coaches') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث…', 'Search…'), extra: chipsRow('reviews', 'status', [
      { value: '', label: t('الكل', 'All') },
      { value: 'published', label: t('ظاهر', 'Published') },
      { value: 'hidden', label: t('مخفي', 'Hidden') },
    ], f.status) }) +
    tableHtml(columns, data.reviews, { emptyTitle: t('مفيش تقييمات', 'No reviews yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* ---------------------------------------------------------- notifications */

PAGES.notifications = async function () {
  var f = filtersFor('notifications');
  var data = await apiGet('/notifications' + queryString({ q: f.q, page: f.page || 1, limit: 20 }));
  var columns = [
    { h: t('المستخدم', 'User'), cell: function (r) { return personCell(r.userName, r.userRole); } },
    { h: t('العنوان', 'Title'), cell: function (r) { return '<div class="t"><b>' + esc(r.title) + '</b><span>' + esc((r.body || '').slice(0, 80)) + '</span></div>'; } },
    { h: t('النوع', 'Type'), cell: function (r) { return '<span class="badge gray">' + esc(r.type) + '</span>'; } },
    { h: t('مقروء', 'Read'), cell: function (r) { return r.read ? t('أيوه', 'Yes') : t('لأ', 'No'); } },
    { h: t('التاريخ', 'Date'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.createdAt)) + '</span>'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('الإشعارات', 'Notifications') + '</h1><p>' + t('إشعارات داخل التطبيق وإشعارات الموبايل', 'In-app notifications and push') + '</p></div>' +
    '<div class="actions"><button class="btn btn-primary" data-act="notify-broadcast">' + t('إرسال إشعار', 'Send notification') + '</button></div></div>' +
    (data.push && data.push.configured
      ? '<div class="note green" style="margin-bottom:14px">' + t('إشعارات الموبايل متصلة بـ Firebase.', 'Push notifications are connected to Firebase.') + '</div>'
      : '<div class="note" style="margin-bottom:14px">' + t('إشعارات الموبايل محتاجة مفاتيح Firebase (FCM_SERVICE_ACCOUNT) على السيرفر. الإشعارات داخل التطبيق شغالة.', 'Push needs Firebase credentials (FCM_SERVICE_ACCOUNT) on the server. In-app notifications work now.') + '</div>') +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث…', 'Search…') }) +
    tableHtml(columns, data.notifications, { emptyTitle: t('مفيش إشعارات', 'No notifications yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

/* ---------------------------------------------------------------- content */

PAGES.content = async function () {
  var data = await apiGet('/content');
  var rows = data.pages.map(function (page) {
    return (
      '<tr><td><div class="t"><b>' + esc(t(page.titleAr, page.titleEn)) + '</b><span class="mono">' + esc(page.slug) + '</span></div></td>' +
      '<td>' + (page.published ? '<span class="badge green">' + t('منشورة', 'Published') + '</span>' : '<span class="badge gray">' + t('مسودة', 'Draft') + '</span>') + '</td>' +
      '<td><span class="mono">' + esc(dayOnly(page.updatedAt)) + '</span></td>' +
      '<td><button class="btn btn-ghost btn-sm" data-act="content-edit" data-slug="' + esc(page.slug) + '">' + t('تعديل', 'Edit') + '</button></td></tr>'
    );
  }).join('');
  return (
    '<div class="page-head"><div><h1>' + t('صفحات المحتوى', 'Content pages') + '</h1><p>' + t('السياسات والأسئلة الشائعة بالعربي والإنجليزي', 'Policies and FAQ in Arabic and English') + '</p></div>' +
    '<div class="actions"><button class="btn btn-primary" data-act="content-edit" data-slug="">' + t('صفحة جديدة', 'New page') + '</button></div></div>' +
    '<div class="card">' + (rows ? '<div class="table-wrap"><table><thead><tr><th>' + t('الصفحة', 'Page') + '</th><th>' + t('الحالة', 'Status') + '</th><th>' + t('آخر تعديل', 'Updated') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : emptyState(t('مفيش صفحات', 'No pages'), '')) + '</div>'
  );
};

/* ------------------------------------------------------------------ staff */

PAGES.staff = async function () {
  var [data, catalogue] = await Promise.all([apiGet('/staff'), apiGet('/permissions')]);
  var staffRows = data.staff.map(function (row) {
    return (
      '<tr><td>' + personCell(row.name, row.email) + '</td>' +
      '<td><span class="badge blue">' + esc(t(row.role.nameAr, row.role.nameEn)) + '</span></td>' +
      '<td>' + (row.active ? '<span class="badge green">' + t('نشط', 'Active') + '</span>' : '<span class="badge red">' + t('موقوف', 'Disabled') + '</span>') + '</td>' +
      '<td><span class="mono">' + esc(row.lastLoginAt ? dayOnly(row.lastLoginAt) : '—') + '</span></td>' +
      '<td><button class="btn btn-ghost btn-sm" data-act="staff-edit" data-id="' + row.id + '">' + t('تعديل', 'Edit') + '</button></td></tr>'
    );
  }).join('');

  var roleRows = data.roles.map(function (role) {
    var perms = role.permissions.indexOf('*') >= 0 ? t('كل الصلاحيات', 'All permissions') : count(role.permissions.length) + ' ' + t('صلاحية', 'permissions');
    return (
      '<tr><td><div class="t"><b>' + esc(t(role.nameAr, role.nameEn)) + '</b><span class="mono">' + esc(role.key) + '</span></div></td>' +
      '<td>' + esc(perms) + '</td>' +
      '<td>' + (role.isSystem ? '<span class="badge gray">' + t('أساسي', 'System') + '</span>' : '<span class="badge blue">' + t('مخصص', 'Custom') + '</span>') + '</td>' +
      '<td style="white-space:nowrap">' +
      (role.isSystem ? '' : '<button class="btn btn-ghost btn-sm" data-act="role-edit" data-id="' + role.id + '">' + t('تعديل', 'Edit') + '</button> ') +
      (role.isSystem ? '' : '<button class="btn btn-danger btn-sm" data-act="role-delete" data-id="' + role.id + '">' + t('حذف', 'Delete') + '</button>') +
      '</td></tr>'
    );
  }).join('');

  window.__permGroups = catalogue.groups;
  window.__roles = data.roles;

  return (
    '<div class="page-head"><div><h1>' + t('الموظفين والصلاحيات', 'Staff & roles') + '</h1><p>' + t('كل موظف بيشوف ويعمل اللي دوره بيسمح بيه بس', 'Each staff member sees and does only what their role allows') + '</p></div>' +
    '<div class="actions"><button class="btn btn-ghost" data-act="role-create">' + t('دور جديد', 'New role') + '</button>' +
    '<button class="btn btn-primary" data-act="staff-create">' + t('موظف جديد', 'New staff') + '</button></div></div>' +
    '<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>' + t('الموظفين', 'Staff') + '</h3><div class="right"><span class="badge gray">' + count(data.staff.length) + '</span></div></div>' +
    (staffRows ? '<div class="table-wrap"><table><thead><tr><th>' + t('الموظف', 'Staff') + '</th><th>' + t('الدور', 'Role') + '</th><th>' + t('الحالة', 'Status') + '</th><th>' + t('آخر دخول', 'Last login') + '</th><th></th></tr></thead><tbody>' + staffRows + '</tbody></table></div>' : emptyState(t('مفيش موظفين', 'No staff'), '')) +
    '</div>' +
    '<div class="card"><div class="card-head"><h3>' + t('الأدوار', 'Roles') + '</h3></div>' +
    (roleRows ? '<div class="table-wrap"><table><thead><tr><th>' + t('الدور', 'Role') + '</th><th>' + t('الصلاحيات', 'Permissions') + '</th><th>' + t('النوع', 'Type') + '</th><th></th></tr></thead><tbody>' + roleRows + '</tbody></table></div>' : emptyState(t('مفيش أدوار', 'No roles'), '')) +
    '</div>'
  );
};

/* ------------------------------------------------------------- statistics */

PAGES.stats = async function () {
  var f = filtersFor('stats');
  var from = f.from || new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  var to = f.to || new Date().toISOString().slice(0, 10);
  var data = await apiGet('/stats' + queryString({ from: from, to: to }));
  var maxSignup = Math.max.apply(null, data.signups.map(function (s) { return s.trainees + s.captains; }).concat([1]));

  var methodRows = data.paymentsByMethod.map(function (row) {
    return '<tr><td>' + esc(methodLabel(row.method)) + '</td><td class="num">' + count(row.count) + '</td><td class="num">' + money(row.amount) + '</td></tr>';
  }).join('');

  var topRows = data.topCaptains.map(function (row) {
    return '<tr><td>' + esc(row.name) + '</td><td class="num">' + count(row.payments) + '</td><td class="num">' + money(row.revenue) + '</td></tr>';
  }).join('');

  return (
    '<div class="page-head"><div><h1>' + t('الإحصائيات والتقارير', 'Statistics & reports') + '</h1><p>' + t('من', 'From') + ' ' + esc(from) + ' ' + t('إلى', 'to') + ' ' + esc(to) + '</p></div>' +
    '<div class="actions">' +
    '<input class="input" type="date" id="stats-from" value="' + esc(from) + '" style="width:auto" />' +
    '<input class="input" type="date" id="stats-to" value="' + esc(to) + '" style="width:auto" />' +
    '<button class="btn btn-primary" data-act="stats-apply">' + t('تطبيق', 'Apply') + '</button>' +
    '<a class="btn btn-ghost" href="/api/admin/stats/export?type=payments" data-act="export" data-type="payments">' + t('تصدير المدفوعات', 'Export payments') + '</a>' +
    '</div></div>' +
    '<div class="grid g-4" style="margin-bottom:14px">' +
    '<div class="stat green"><div class="ico">💰</div><div class="label">' + t('الإيراد المؤكد', 'Confirmed revenue') + '</div><div class="value">' + money(data.totals.revenue) + '</div></div>' +
    '<div class="stat blue"><div class="ico">✅</div><div class="label">' + t('مدفوعات مؤكدة', 'Confirmed payments') + '</div><div class="value">' + count(data.totals.verifiedPayments) + '</div></div>' +
    '<div class="stat"><div class="ico">🏃</div><div class="label">' + t('متدربين جدد', 'New trainees') + '</div><div class="value">' + count(data.totals.newTrainees) + '</div></div>' +
    '<div class="stat purple"><div class="ico">🏋️</div><div class="label">' + t('كباتن جدد', 'New captains') + '</div><div class="value">' + count(data.totals.newCaptains) + '</div></div>' +
    '</div>' +
    '<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>' + t('التسجيلات اليومية', 'Daily signups') + '</h3><div class="right"><span class="legend"><span><i style="background:var(--orange)"></i>' + t('متدربين', 'Trainees') + '</span></span></div></div>' +
    '<div class="card-body"><div class="bars">' +
    data.signups.map(function (s) {
      var value = s.trainees + s.captains;
      var height = Math.max(3, Math.round((value / maxSignup) * 100));
      return '<div class="bar" style="height:' + height + '%" title="' + esc(s.day + ' · ' + value) + '"><span>' + esc(dayOnly(s.day)) + '</span></div>';
    }).join('') +
    '</div><div style="height:14px"></div></div></div>' +
    '<div class="split">' +
    '<div class="card"><div class="card-head"><h3>' + t('المدفوعات حسب الوسيلة', 'Payments by method') + '</h3></div>' +
    (methodRows ? '<div class="table-wrap"><table><thead><tr><th>' + t('الوسيلة', 'Method') + '</th><th>' + t('عدد', 'Count') + '</th><th>' + t('المبلغ', 'Amount') + '</th></tr></thead><tbody>' + methodRows + '</tbody></table></div>' : emptyState(t('مفيش مدفوعات في الفترة دي', 'No payments in this range'), '')) +
    '</div>' +
    '<div class="card"><div class="card-head"><h3>' + t('أعلى الكباتن إيرادًا', 'Top captains by revenue') + '</h3></div>' +
    (topRows ? '<div class="table-wrap"><table><thead><tr><th>' + t('الكابتن', 'Captain') + '</th><th>' + t('مدفوعات', 'Payments') + '</th><th>' + t('الإيراد', 'Revenue') + '</th></tr></thead><tbody>' + topRows + '</tbody></table></div>' : emptyState(t('مفيش بيانات', 'No data'), '')) +
    '</div></div>' +
    '<div class="card" style="margin-top:14px"><div class="card-head"><h3>' + t('تصدير تقارير CSV', 'CSV exports') + '</h3></div><div class="card-body" style="display:flex;gap:8px;flex-wrap:wrap">' +
    ['payments', 'subscriptions', 'users', 'bookings'].map(function (type) {
      return '<button class="btn btn-ghost" data-act="export" data-type="' + type + '">' + t('تصدير ', 'Export ') + esc(type) + '</button>';
    }).join('') +
    '</div></div>'
  );
};

/* --------------------------------------------------------------- settings */

PAGES.settings = async function () {
  var data = await apiGet('/settings');
  var cards = data.settings.map(function (setting) {
    var pretty = JSON.stringify(setting.value, null, 2);
    return (
      '<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>' + esc(setting.key) + '</h3><div class="right"><span class="mono">' + esc(dayOnly(setting.updatedAt)) + '</span></div></div>' +
      '<div class="card-body"><textarea class="input" id="setting-' + esc(setting.key) + '" style="min-height:130px;font-family:ui-monospace,Menlo,monospace;direction:ltr">' + esc(pretty) + '</textarea>' +
      '<div style="margin-top:10px"><button class="btn btn-primary btn-sm" data-act="setting-save" data-key="' + esc(setting.key) + '">' + t('حفظ', 'Save') + '</button></div></div></div>'
    );
  }).join('');

  return (
    '<div class="page-head"><div><h1>' + t('إعدادات المنصة', 'Platform settings') + '</h1><p>' + t('أرقام الدفع، بيانات الدعم، والخصائص', 'Payment numbers, support details and feature flags') + '</p></div></div>' +
    '<div class="note ' + (data.pushConfigured ? 'green' : '') + '" style="margin-bottom:14px">' +
    (data.pushConfigured
      ? t('إشعارات الموبايل مفعّلة (Firebase متصل).', 'Push notifications are enabled (Firebase connected).')
      : t('إشعارات الموبايل مش مفعّلة: محتاجة مفتاح خدمة Firebase في متغير البيئة FCM_SERVICE_ACCOUNT.', 'Push is not enabled: it needs a Firebase service account in the FCM_SERVICE_ACCOUNT environment variable.')) +
    '</div>' + cards
  );
};

/* ------------------------------------------------------------- audit log */

PAGES.audit = async function () {
  var f = filtersFor('audit');
  var data = await apiGet('/audit' + queryString({ q: f.q, page: f.page || 1, limit: 30 }));
  var columns = [
    { h: t('الوقت', 'When'), cell: function (r) { return '<span class="mono">' + esc(when(r.createdAt)) + '</span>'; } },
    { h: t('الموظف', 'Staff'), cell: function (r) { return personCell(r.adminName, r.adminRole); } },
    { h: t('الإجراء', 'Action'), cell: function (r) { return '<span class="badge gray">' + esc(r.action) + '</span>'; } },
    { h: t('التفاصيل', 'Details'), cell: function (r) { return '<span style="color:#475569">' + esc(r.summary) + '</span>'; } },
    { h: t('العنصر', 'Entity'), cell: function (r) { return '<span class="mono">' + esc(r.entity || '—') + '</span>'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('سجل النشاطات', 'Activity log') + '</h1><p>' + t('كل تعديل على البيانات مسجل باسم الموظف ووقته', 'Every data change recorded with who and when') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث في السجل…', 'Search the log…') }) +
    tableHtml(columns, data.entries, { emptyTitle: t('السجل فاضي', 'The log is empty') }) +
    pagerHtml(data) +
    '</div>'
  );
};
