/* Sportak admin dashboard — pages, part 1: overview, people, verification. */

PAGES.dashboard = async function () {
  var data = await apiGet('/overview');
  var c = data.counts;
  var maxRevenue = Math.max.apply(null, data.series.map(function (s) { return Number(s.revenue) || 0; }).concat([1]));

  function stat(label, value, foot, icon, tone) {
    return (
      '<div class="stat ' + (tone || '') + '"><div class="ico">' + icon + '</div><div class="label">' + esc(label) + '</div>' +
      '<div class="value">' + value + '</div><div class="foot">' + esc(foot || '') + '</div></div>'
    );
  }

  var attentionRows = data.attention.map(function (item) {
    var label = item.kind === 'payment' ? t('دفعة', 'Payment') : item.kind === 'certificate' ? t('شهادة', 'Certificate') : t('كابتن', 'Captain');
    var link = item.kind === 'payment' ? 'payments' : item.kind === 'certificate' ? 'verification' : 'captains';
    return (
      '<div class="list-item"><span class="badge orange">' + esc(label) + '</span>' +
      '<div class="grow"><div class="t">' + esc(item.subject) + '</div><div class="s">' + esc(item.extra || '') + ' · ' + when(item.createdAt) + '</div></div>' +
      (item.amount !== null ? '<b>' + money(item.amount) + '</b>' : '') +
      '<button class="btn btn-ghost btn-sm" data-act="go" data-route="' + link + '">' + t('افتح', 'Open') + '</button></div>'
    );
  }).join('');

  var activityRows = data.activity.map(function (row) {
    return (
      '<div class="list-item"><div class="avatar" style="width:28px;height:28px;font-size:11px">' + esc(initials(row.admin)) + '</div>' +
      '<div class="grow"><div class="t">' + esc(row.summary) + '</div><div class="s">' + esc(row.admin) + ' · ' + when(row.createdAt) + '</div></div></div>'
    );
  }).join('');

  return (
    '<div class="page-head"><div><h1>' + t('لوحة المعلومات', 'Dashboard') + '</h1><p>' + t('كل أرقام المنصة لحظة بلحظة', 'The platform at a glance') + '</p></div>' +
    '<div class="actions"><button class="btn btn-ghost" data-act="reload">' + t('تحديث', 'Refresh') + '</button></div></div>' +
    '<div class="grid g-4" style="margin-bottom:14px">' +
    stat(t('المتدربين', 'Trainees'), count(c.trainees), t('حساب مسجل', 'registered'), '🏃', 'blue') +
    stat(t('الكباتن', 'Captains'), count(c.captains), t('منهم', 'of which') + ' ' + count(c.captains_pending) + ' ' + t('بانتظار الاعتماد', 'awaiting approval'), '🏋️') +
    stat(t('اشتراكات نشطة', 'Active subscriptions'), count(c.subscriptions_active), count(c.subscriptions_pending) + ' ' + t('طلب جديد', 'new requests'), '🔁', 'green') +
    stat(t('إيراد مؤكد', 'Confirmed revenue'), money(data.money.revenueTotal), t('آخر 30 يوم', 'last 30 days') + ': ' + money(data.money.revenue30d), '💰', 'purple') +
    '</div>' +
    '<div class="grid g-4" style="margin-bottom:14px">' +
    stat(t('مدفوعات بانتظار المراجعة', 'Payments to review'), count(c.payments_pending), t('محتاجة قرار', 'needs a decision'), '💳', '') +
    stat(t('شهادات بانتظار المراجعة', 'Certificates to review'), count(c.certificates_pending), t('من الكباتن', 'from captains'), '📄', 'blue') +
    stat(t('شكاوى مفتوحة', 'Open complaints'), count(c.complaints_open), count(c.reports_open) + ' ' + t('بلاغ', 'reports'), '🎫') +
    stat(t('حجوزات جاية', 'Upcoming bookings'), count(c.bookings_upcoming), count(c.suspended) + ' ' + t('حساب موقوف', 'suspended accounts'), '📅', 'green') +
    '</div>' +
    '<div class="split">' +
    '<div class="card"><div class="card-head"><h3>' + t('الإيراد اليومي (14 يوم)', 'Daily revenue (14 days)') + '</h3><div class="right"><span class="legend"><span><i style="background:var(--orange)"></i>' + t('مؤكد', 'Confirmed') + '</span></span></div></div>' +
    '<div class="card-body"><div class="bars">' +
    data.series.map(function (s) {
      var height = Math.max(3, Math.round((Number(s.revenue) / maxRevenue) * 100));
      return '<div class="bar" style="height:' + height + '%" title="' + esc(dayOnly(s.day) + ' · ' + money(s.revenue)) + '"><span>' + esc(dayOnly(s.day)) + '</span></div>';
    }).join('') +
    '</div><div style="height:14px"></div></div></div>' +
    '<div class="card"><div class="card-head"><h3>' + t('محتاج قرار', 'Needs attention') + '</h3></div><div class="card-body" style="padding-top:4px">' +
    (attentionRows || emptyState(t('كله متظبط', 'All clear'), t('مفيش حاجة مستنية', 'Nothing waiting'))) +
    '</div></div>' +
    '</div>' +
    '<div class="split" style="margin-top:14px">' +
    '<div class="card"><div class="card-head"><h3>' + t('آخر النشاطات', 'Recent activity') + '</h3><div class="right"><button class="btn btn-ghost btn-sm" data-act="go" data-route="audit">' + t('السجل الكامل', 'Full log') + '</button></div></div>' +
    '<div class="card-body" style="padding-top:4px">' + (activityRows || emptyState(t('مفيش نشاط بعد', 'No activity yet'), '')) + '</div></div>' +
    '<div class="card"><div class="card-head"><h3>' + t('توزيع الكباتن على الرياضات', 'Captains by sport') + '</h3></div><div class="card-body" style="padding-top:4px">' +
    (data.sports.length ? data.sports.map(function (s) {
      return '<div class="list-item"><div class="grow"><div class="t">' + esc(s.sport) + '</div></div><b>' + count(s.captains) + '</b></div>';
    }).join('') : emptyState(t('مفيش بيانات', 'No data'), '')) +
    '</div></div></div>'
  );
};

/* --------------------------------------------------------------- trainees */

PAGES.trainees = async function () {
  var f = filtersFor('trainees');
  var data = await apiGet('/trainees' + queryString({ q: f.q, status: f.status, page: f.page || 1, limit: 20 }));
  var columns = [
      { h: t('المتدرب', 'Trainee'), cell: function (r) { return personCell(r.name, r.phone || r.email || ''); } },
      { h: t('المدينة', 'City'), cell: function (r) { return esc(r.city || '—'); } },
      { h: t('الحالة', 'Status'), cell: function (r) { return r.suspended ? '<span class="badge red">' + t('موقوف', 'Suspended') + '</span>' : '<span class="badge green">' + t('نشط', 'Active') + '</span>'; } },
      { h: t('اشتراكات نشطة', 'Active subs'), cls: 'num', cell: function (r) { return count(r.activeSubscriptions); } },
      { h: t('إجمالي المدفوع', 'Paid'), cls: 'num', cell: function (r) { return money(r.paidTotal); } },
      { h: t('التسجيل', 'Joined'), cell: function (r) { return '<span class="mono">' + esc(dayOnly(r.createdAt)) + '</span>'; } },
      { h: '', cell: function (r) { return '<button class="btn btn-ghost btn-sm" data-act="go" data-route="trainee" data-route-id="' + r.id + '">' + t('ملف', 'Open') + '</button>'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('المتدربين', 'Trainees') + '</h1><p>' + t('كل حساب متدرب واشتراكاته', 'Every trainee account and its subscriptions') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث بالاسم أو الموبايل أو الإيميل…', 'Search name, phone or email…'), extra: chipsRow('trainees', 'status', [
      { value: '', label: t('الكل', 'All') },
      { value: 'active', label: t('نشط', 'Active') },
      { value: 'suspended', label: t('موقوف', 'Suspended') },
      { value: 'verified', label: t('موثق', 'Verified') },
    ], f.status) }) +
    tableHtml(columns, data.trainees, { emptyTitle: t('مفيش متدربين', 'No trainees yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

PAGES['trainee'] = async function (id) {
  var data = await apiGet('/trainees/' + id);
  var p = data.trainee;
  var canManage = has('trainees.manage');

  var subs = data.subscriptions.map(function (s) {
    return '<tr><td>' + esc(s.captainName) + '</td><td>' + esc(s.planName || '—') + '</td><td>' + statusBadge(s.status) + '</td><td class="num">' + money(s.price) + '</td><td><span class="mono">' + esc(dayOnly(s.createdAt)) + '</span></td></tr>';
  }).join('');

  var measures = data.measurements.map(function (m) {
    return '<tr><td class="mono">' + esc(dayOnly(m.loggedAt)) + '</td><td class="num">' + (m.weight || '—') + '</td><td class="num">' + (m.height || '—') + '</td><td class="num">' + (m.bodyFat || '—') + '</td><td class="num">' + (m.waist || '—') + '</td></tr>';
  }).join('');

  return (
    '<div class="page-head"><div><h1>' + esc(p.name) + '</h1><p>' + esc(p.phone || '') + (p.email ? ' · ' + esc(p.email) : '') + '</p></div>' +
    '<div class="actions">' +
    '<button class="btn btn-ghost" data-act="go" data-route="trainees">' + t('رجوع', 'Back') + '</button>' +
    (canManage ? '<button class="btn btn-ghost" data-act="trainee-edit" data-id="' + p.id + '">' + t('تعديل', 'Edit') + '</button>' : '') +
    '<button class="btn btn-primary" data-act="trainee-notify" data-id="' + p.id + '">' + t('إرسال إشعار', 'Send notification') + '</button>' +
    '</div></div>' +
    (p.suspended ? '<div class="note" style="margin-bottom:14px">' + t('الحساب موقوف', 'Account suspended') + ': ' + esc(p.suspensionReason || '—') + '</div>' : '') +
    '<div class="split">' +
    '<div class="card"><div class="card-head"><h3>' + t('الاشتراكات', 'Subscriptions') + '</h3></div>' +
    (subs ? '<div class="table-wrap"><table><thead><tr><th>' + t('الكابتن', 'Captain') + '</th><th>' + t('الباقة', 'Package') + '</th><th>' + t('الحالة', 'Status') + '</th><th>' + t('السعر', 'Price') + '</th><th>' + t('التاريخ', 'Date') + '</th></tr></thead><tbody>' + subs + '</tbody></table></div>' : emptyState(t('مفيش اشتراكات', 'No subscriptions'), '')) +
    '</div>' +
    '<div class="card"><div class="card-head"><h3>' + t('البيانات', 'Profile') + '</h3></div><div class="card-body"><dl class="kv">' +
    '<dt>' + t('الرياضة', 'Sport') + '</dt><dd>' + esc(p.sport || '—') + '</dd>' +
    '<dt>' + t('المستوى', 'Level') + '</dt><dd>' + esc(p.level || '—') + '</dd>' +
    '<dt>' + t('الهدف', 'Goal') + '</dt><dd>' + esc(p.goal || '—') + '</dd>' +
    '<dt>' + t('السن', 'Age') + '</dt><dd>' + esc(p.age || '—') + '</dd>' +
    '<dt>' + t('المدينة', 'City') + '</dt><dd>' + esc(p.city || '—') + '</dd>' +
    '<dt>' + t('الإيميل مؤكد', 'Email verified') + '</dt><dd>' + (p.emailVerified ? t('أيوه', 'Yes') : t('لأ', 'No')) + '</dd>' +
    '<dt>' + t('التسجيل', 'Joined') + '</dt><dd>' + when(p.createdAt) + '</dd>' +
    '</dl></div></div></div>' +
    '<div class="split" style="margin-top:14px">' +
    '<div class="card"><div class="card-head"><h3>' + t('القياسات', 'Measurements') + '</h3></div>' +
    (measures ? '<div class="table-wrap"><table><thead><tr><th>' + t('التاريخ', 'Date') + '</th><th>' + t('الوزن', 'Weight') + '</th><th>' + t('الطول', 'Height') + '</th><th>' + t('دهون', 'Body fat') + '</th><th>' + t('الوسط', 'Waist') + '</th></tr></thead><tbody>' + measures + '</tbody></table></div>' : emptyState(t('مفيش قياسات', 'No measurements'), '')) +
    '</div>' +
    '<div class="card"><div class="card-head"><h3>' + t('التقييمات والشكاوى', 'Reviews & complaints') + '</h3></div><div class="card-body" style="padding-top:4px">' +
    (data.reviews.map(function (r) {
      return '<div class="list-item"><div class="grow"><div class="t">' + esc(r.captainName) + ' · ' + r.rating + '★</div><div class="s">' + esc(r.comment || '') + '</div></div>' + statusBadge(r.status) + '</div>';
    }).join('') || '') +
    (data.complaints.map(function (r) {
      return '<div class="list-item"><div class="grow"><div class="t">' + esc(r.subject) + '</div><div class="s">' + esc(r.category) + ' · ' + when(r.createdAt) + '</div></div>' + statusBadge(r.status) + '</div>';
    }).join('') || '') +
    ((data.reviews.length || data.complaints.length) ? '' : emptyState(t('مفيش حاجة', 'Nothing yet'), '')) +
    '</div></div></div>'
  );
};

/* --------------------------------------------------------------- captains */

PAGES.captains = async function () {
  var f = filtersFor('captains');
  var data = await apiGet('/captains' + queryString({ q: f.q, verification: f.verification, page: f.page || 1, limit: 20 }));
  var columns = [
      { h: t('الكابتن', 'Captain'), cell: function (x) { return personCell(x.name, (x.title || '') + (x.category ? ' · ' + x.category : '')); } },
      { h: t('الاعتماد', 'Verification'), cell: function (x) { return statusBadge(x.verification); } },
      { h: t('التقييم', 'Rating'), cls: 'num', cell: function (x) { return (x.rating || 0) + '★ (' + count(x.reviewsCount) + ')'; } },
      { h: t('متدربين', 'Trainees'), cls: 'num', cell: function (x) { return count(x.activeSubscriptions); } },
      { h: t('الأرباح', 'Earnings'), cls: 'num', cell: function (x) { return money(x.earnedTotal); } },
      { h: t('شهادات', 'Certs'), cls: 'num', cell: function (x) { return x.certificatesPending ? '<span class="badge amber">' + count(x.certificatesPending) + '</span>' : '—'; } },
      { h: '', cell: function (x) { return '<button class="btn btn-ghost btn-sm" data-act="go" data-route="captain" data-route-id="' + x.id + '">' + t('ملف', 'Open') + '</button>'; } },
  ];
  return (
    '<div class="page-head"><div><h1>' + t('الكباتن', 'Captains') + '</h1><p>' + t('كل المدربين على المنصة', 'Every coach on the platform') + '</p></div></div>' +
    '<div class="card">' +
    toolbarHtml({ q: f.q, placeholder: t('بحث بالاسم أو الموبايل…', 'Search name or phone…'), extra: chipsRow('captains', 'verification', [
      { value: '', label: t('الكل', 'All') },
      { value: 'pending', label: t('بانتظار الاعتماد', 'Pending') },
      { value: 'approved', label: t('معتمد', 'Approved') },
      { value: 'rejected', label: t('مرفوض', 'Rejected') },
      { value: 'unsubmitted', label: t('لسه مقدمش', 'Not submitted') },
    ], f.verification) }) +
    tableHtml(columns, data.captains, { emptyTitle: t('مفيش كباتن', 'No captains yet') }) +
    pagerHtml(data) +
    '</div>'
  );
};

PAGES.captain = async function (id) {
  var data = await apiGet('/captains/' + id);
  var c = data.captain;
  var canVerify = has('captains.verify');

  var certs = data.certificates.map(function (cert) {
    return (
      '<div class="list-item"><span class="badge ' + (cert.status === 'approved' ? 'green' : cert.status === 'rejected' ? 'red' : 'amber') + '">' +
      esc(cert.status === 'approved' ? t('معتمدة', 'Approved') : cert.status === 'rejected' ? t('مرفوضة', 'Rejected') : t('بانتظار', 'Pending')) + '</span>' +
      '<div class="grow"><div class="t">' + esc(cert.title) + '</div><div class="s">' + esc(cert.note || '') + ' · ' + when(cert.createdAt) + '</div></div>' +
      (cert.hasFile ? '<button class="btn btn-ghost btn-sm" data-act="cert-file" data-id="' + cert.id + '" data-name="' + esc(cert.title) + '" data-mime="' + esc(cert.mimeType || '') + '">' + t('الملف', 'File') + '</button>' : '') +
      (canVerify && cert.status === 'pending' ? '<button class="btn btn-success btn-sm" data-act="cert-review" data-id="' + cert.id + '" data-decision="approved">' + t('قبول', 'Approve') + '</button><button class="btn btn-danger btn-sm" data-act="cert-review" data-id="' + cert.id + '" data-decision="rejected">' + t('رفض', 'Reject') + '</button>' : '') +
      '</div>'
    );
  }).join('');

  var plans = data.plans.map(function (plan) {
    return '<tr><td>' + esc(plan.name) + '</td><td class="num">' + money(plan.price) + '</td><td>' + esc(plan.period) + '</td><td>' + (plan.active ? '<span class="badge green">' + t('متاحة', 'Active') + '</span>' : '<span class="badge gray">' + t('موقوفة', 'Paused') + '</span>') + '</td></tr>';
  }).join('');

  var subs = data.subscriptions.map(function (s) {
    return '<tr><td>' + esc(s.traineeName) + '</td><td>' + esc(s.planName || '—') + '</td><td>' + statusBadge(s.status) + '</td><td class="num">' + money(s.price) + '</td></tr>';
  }).join('');

  var weekdays = [t('الأحد', 'Sun'), t('الاتنين', 'Mon'), t('التلات', 'Tue'), t('الأربع', 'Wed'), t('الخميس', 'Thu'), t('الجمعة', 'Fri'), t('السبت', 'Sat')];
  var availability = data.availability.map(function (slot) {
    return '<div class="list-item"><div class="grow"><div class="t">' + esc(weekdays[slot.weekday] || slot.weekday) + '</div><div class="s">' + esc(String(slot.startTime).slice(0, 5)) + ' → ' + esc(String(slot.endTime).slice(0, 5)) + '</div></div>' +
      (has('bookings.manage') ? '<button class="btn btn-ghost btn-sm" data-act="slot-remove" data-weekday="' + slot.weekday + '" data-start="' + esc(slot.startTime) + '">' + t('حذف', 'Remove') + '</button>' : '') + '</div>';
  }).join('');

  return (
    '<div class="page-head"><div><h1>' + esc(c.name) + '</h1><p>' + esc(c.phone || '') + (c.category ? ' · ' + esc(c.category) : '') + '</p></div>' +
    '<div class="actions"><button class="btn btn-ghost" data-act="go" data-route="captains">' + t('رجوع', 'Back') + '</button>' +
    (canVerify && c.verification !== 'approved' ? '<button class="btn btn-success" data-act="captain-verify" data-id="' + c.id + '" data-decision="approved">' + t('اعتماد الحساب', 'Approve account') + '</button>' : '') +
    (canVerify && c.verification !== 'rejected' ? '<button class="btn btn-danger" data-act="captain-verify" data-id="' + c.id + '" data-decision="rejected">' + t('رفض', 'Reject') + '</button>' : '') +
    '</div></div>' +
    '<div class="grid g-3" style="margin-bottom:14px">' +
    '<div class="card pad"><div class="label" style="color:var(--muted);font-size:12px">' + t('حالة الاعتماد', 'Verification') + '</div><div style="margin-top:6px">' + statusBadge(c.verification) + '</div>' + (c.verificationNote ? '<div class="hint">' + esc(c.verificationNote) + '</div>' : '') + '</div>' +
    '<div class="card pad"><div class="label" style="color:var(--muted);font-size:12px">' + t('الأرباح المؤكدة', 'Confirmed earnings') + '</div><div style="font-size:22px;font-weight:900">' + money(c.earnedTotal) + '</div></div>' +
    '<div class="card pad"><div class="label" style="color:var(--muted);font-size:12px">' + t('التقييم', 'Rating') + '</div><div style="font-size:22px;font-weight:900">' + (c.rating || 0) + '★</div><div class="hint">' + count(c.reviewsCount) + ' ' + t('تقييم', 'reviews') + '</div></div>' +
    '</div>' +
    '<div class="split">' +
    '<div class="card"><div class="card-head"><h3>' + t('الشهادات', 'Certificates') + '</h3></div><div class="card-body" style="padding-top:4px">' + (certs || emptyState(t('مفيش شهادات', 'No certificates'), '')) + '</div></div>' +
    '<div class="card"><div class="card-head"><h3>' + t('البروفايل', 'Profile') + '</h3></div><div class="card-body"><dl class="kv">' +
    '<dt>' + t('المسمى', 'Title') + '</dt><dd>' + esc(c.title || '—') + '</dd>' +
    '<dt>' + t('سنين الخبرة', 'Experience') + '</dt><dd>' + esc(c.experienceYears || 0) + ' ' + t('سنة', 'years') + '</dd>' +
    '<dt>' + t('الوسوم', 'Tags') + '</dt><dd>' + esc((c.tags || []).join(' · ') || '—') + '</dd>' +
    '<dt>' + t('المدينة', 'City') + '</dt><dd>' + esc(c.city || '—') + '</dd>' +
    '<dt>' + t('النبذة', 'Bio') + '</dt><dd style="font-weight:400">' + esc(c.bio || '—') + '</dd>' +
    '</dl></div></div></div>' +
    '<div class="split" style="margin-top:14px">' +
    '<div class="card"><div class="card-head"><h3>' + t('الباقات', 'Packages') + '</h3></div>' +
    (plans ? '<div class="table-wrap"><table><thead><tr><th>' + t('الاسم', 'Name') + '</th><th>' + t('السعر', 'Price') + '</th><th>' + t('المدة', 'Period') + '</th><th>' + t('الحالة', 'Status') + '</th></tr></thead><tbody>' + plans + '</tbody></table></div>' : emptyState(t('مفيش باقات', 'No packages'), '')) +
    '</div>' +
    '<div class="card"><div class="card-head"><h3>' + t('مواعيد العمل', 'Availability') + '</h3><div class="right">' + (has('bookings.manage') ? '<button class="btn btn-ghost btn-sm" data-act="slot-add" data-id="' + c.id + '">' + t('إضافة موعد', 'Add slot') + '</button>' : '') + '</div></div>' +
    '<div class="card-body" style="padding-top:4px">' + (availability || emptyState(t('مفيش مواعيد', 'No availability set'), '')) + '</div></div>' +
    '</div>' +
    '<div class="card" style="margin-top:14px"><div class="card-head"><h3>' + t('الاشتراكات', 'Subscriptions') + '</h3></div>' +
    (subs ? '<div class="table-wrap"><table><thead><tr><th>' + t('المتدرب', 'Trainee') + '</th><th>' + t('الباقة', 'Package') + '</th><th>' + t('الحالة', 'Status') + '</th><th>' + t('السعر', 'Price') + '</th></tr></thead><tbody>' + subs + '</tbody></table></div>' : emptyState(t('مفيش اشتراكات', 'No subscriptions'), '')) +
    '</div>'
  );
};

/* ----------------------------------------------------------- verification */

PAGES.verification = async function () {
  var [captains, certificates] = await Promise.all([
    apiGet('/captains' + queryString({ verification: 'pending', limit: 50 })),
    apiGet('/certificates' + queryString({ status: 'pending', limit: 50 })),
  ]);

  var captainRows = captains.captains.map(function (r) {
    return (
      '<div class="list-item">' + personCell(r.name, r.phone || '') +
      '<div class="grow"><div class="s">' + esc(r.category || '') + ' · ' + t('انضم', 'joined') + ' ' + dayOnly(r.createdAt) + ' · ' + count(r.certificatesPending) + ' ' + t('شهادة', 'certs') + '</div></div>' +
      '<button class="btn btn-ghost btn-sm" data-act="go" data-route="captain" data-route-id="' + r.id + '">' + t('افتح الملف', 'Open file') + '</button>' +
      (has('captains.verify') ? '<button class="btn btn-success btn-sm" data-act="captain-verify" data-id="' + r.id + '" data-decision="approved">' + t('اعتماد', 'Approve') + '</button>' : '') +
      '</div>'
    );
  }).join('');

  var certRows = certificates.certificates.map(function (r) {
    return (
      '<div class="list-item"><span class="badge amber">' + t('شهادة', 'Certificate') + '</span>' +
      '<div class="grow"><div class="t">' + esc(r.title) + '</div><div class="s">' + esc(r.captainName) + ' · ' + when(r.createdAt) + '</div></div>' +
      (r.hasFile ? '<button class="btn btn-ghost btn-sm" data-act="cert-file" data-id="' + r.id + '" data-name="' + esc(r.title) + '" data-mime="' + esc(r.mimeType || '') + '">' + t('شوف الملف', 'View file') + '</button>' : '') +
      (has('captains.verify') ? '<button class="btn btn-success btn-sm" data-act="cert-review" data-id="' + r.id + '" data-decision="approved">' + t('قبول', 'Approve') + '</button><button class="btn btn-danger btn-sm" data-act="cert-review" data-id="' + r.id + '" data-decision="rejected">' + t('رفض', 'Reject') + '</button>' : '') +
      '</div>'
    );
  }).join('');

  return (
    '<div class="page-head"><div><h1>' + t('مراجعة الاعتماد', 'Verification') + '</h1><p>' + t('اعتماد حسابات الكباتن ومراجعة شهاداتهم', 'Approve captain accounts and review their certificates') + '</p></div>' +
    '<div class="actions"><button class="btn btn-ghost" data-act="reload">' + t('تحديث', 'Refresh') + '</button></div></div>' +
    '<div class="split">' +
    '<div class="card"><div class="card-head"><h3>' + t('حسابات بانتظار الاعتماد', 'Accounts awaiting approval') + '</h3><div class="right"><span class="badge amber">' + count(captains.total) + '</span></div></div>' +
    '<div class="card-body" style="padding-top:4px">' + (captainRows || emptyState(t('مفيش حسابات مستنية', 'No accounts waiting'), '')) + '</div></div>' +
    '<div class="card"><div class="card-head"><h3>' + t('شهادات بانتظار المراجعة', 'Certificates to review') + '</h3><div class="right"><span class="badge amber">' + count(certificates.total) + '</span></div></div>' +
    '<div class="card-body" style="padding-top:4px">' + (certRows || emptyState(t('مفيش شهادات مستنية', 'No certificates waiting'), '')) + '</div></div>' +
    '</div>' +
    '<div class="note blue" style="margin-top:14px">' + t('الكابتن مش بيظهر كـ«موثق» غير بعد ما تعتمده من هنا، والشهادة بتبان في بروفايله بعد قبولها بس.', 'A captain only shows as verified after approval here, and a certificate appears on the profile only once approved.') + '</div>'
  );
};
