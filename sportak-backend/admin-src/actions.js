/* Sportak admin dashboard — actions: every write goes through here. */

function submitThen(url, method, body, opts) {
  var o = opts || {};
  var call = method === 'PATCH' ? apiPatch : method === 'PUT' ? apiPut : method === 'DELETE' ? apiDelete : apiPost;
  var promise = method === 'DELETE' ? apiDelete(url) : call(url, body);
  return promise
    .then(function (data) {
      closeModal();
      toast(o.message || t('تم الحفظ', 'Saved'), 'ok');
      if (o.after) o.after(data);
      else renderView();
      return data;
    })
    .catch(function (err) {
      var box = document.getElementById('modal-error');
      if (box) box.innerHTML = '<div class="note" style="background:var(--red-soft);border-color:#FBD5D5;color:#991B1B">' + esc(err.message) + '</div>';
      else toast(err.message, 'err');
    });
}

function modalForm(title, bodyHtml, submitLabel, onSubmit, opts) {
  openModal(
    modalShell(
      title,
      bodyHtml + '<div id="modal-error" style="margin-top:10px"></div>',
      '<button class="btn btn-ghost" data-act="close-modal">' + t('إلغاء', 'Cancel') + '</button>' +
        '<button class="btn btn-primary" id="modal-submit">' + esc(submitLabel || t('حفظ', 'Save')) + '</button>'
    ),
    opts
  );
  document.getElementById('modal-submit').addEventListener('click', onSubmit);
}

function confirmAction(title, message, onYes, danger) {
  openModal(
    modalShell(
      title,
      '<p style="margin:0;color:#475569">' + esc(message) + '</p><div id="modal-error" style="margin-top:10px"></div>',
      '<button class="btn btn-ghost" data-act="close-modal">' + t('إلغاء', 'Cancel') + '</button>' +
        '<button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" id="modal-submit">' + t('تأكيد', 'Confirm') + '</button>'
    )
  );
  document.getElementById('modal-submit').addEventListener('click', function () {
    onYes();
  });
}

async function pickerOptions(kind) {
  if (kind === 'captains') {
    var captains = await apiGet('/captains?limit=100');
    return captains.captains.map(function (c) { return { value: c.id, label: c.name + (c.phone ? ' — ' + c.phone : '') }; });
  }
  var trainees = await apiGet('/trainees?limit=100');
  return trainees.trainees.map(function (c) { return { value: c.id, label: c.name + (c.phone ? ' — ' + c.phone : '') }; });
}

function blobDownload(path, filename) {
  fetch(path, { headers: { authorization: 'Bearer ' + state.token } })
    .then(function (res) {
      if (!res.ok) throw new Error(t('التصدير فشل', 'Export failed'));
      return res.blob();
    })
    .then(function (blob) {
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    })
    .catch(function (err) { toast(err.message, 'err'); });
}

document.addEventListener('click', function (event) {
  var el = event.target.closest('[data-act]');
  if (!el) return;
  var act = el.getAttribute('data-act');
  var id = el.getAttribute('data-id');
  var decision = el.getAttribute('data-decision');

  /* ------------------------------------------------------------ trainees */
  if (act === 'trainee-edit') {
    apiGet('/trainees/' + id).then(function (data) {
      var p = data.trainee;
      modalForm(
        t('تعديل المتدرب', 'Edit trainee'),
        field(t('الاسم', 'Name'), 'name', p.name) +
          '<label class="check" style="margin-bottom:10px"><input type="checkbox" name="verified" ' + (p.verified ? 'checked' : '') + ' /> ' + t('موثق', 'Verified') + '</label>' +
          '<label class="check" style="margin-bottom:10px"><input type="checkbox" name="suspended" ' + (p.suspended ? 'checked' : '') + ' /> ' + t('إيقاف الحساب', 'Suspend account') + '</label>' +
          field(t('سبب الإيقاف', 'Suspension reason'), 'suspensionReason', p.suspensionReason || '', { type: 'textarea' }),
        t('حفظ', 'Save'),
        function () {
          var form = document.querySelector('.modal-body');
          var values = formValues(form);
          submitThen('/trainees/' + id, 'PATCH', values);
        }
      );
    }).catch(function (err) { toast(err.message, 'err'); });
    return;
  }

  if (act === 'trainee-notify') {
    modalForm(
      t('إرسال إشعار', 'Send notification'),
      field(t('العنوان', 'Title'), 'title', '') + field(t('النص', 'Body'), 'body', '', { type: 'textarea' }),
      t('إرسال', 'Send'),
      function () {
        submitThen('/trainees/' + id + '/notify', 'POST', formValues(document.querySelector('.modal-body')));
      }
    );
    return;
  }

  /* ------------------------------------------------------------ captains */
  if (act === 'captain-verify') {
    var rejecting = decision === 'rejected';
    modalForm(
      rejecting ? t('رفض اعتماد الكابتن', 'Reject captain') : t('اعتماد الكابتن', 'Approve captain'),
      field(t('ملاحظة للكابتن', 'Note to captain'), 'note', '', { type: 'textarea', placeholder: rejecting ? t('اكتب سبب الرفض (مطلوب)', 'Reason for rejection (required)') : t('اختياري', 'Optional') }),
      rejecting ? t('رفض', 'Reject') : t('اعتماد', 'Approve'),
      function () {
        submitThen('/captains/' + id + '/verification', 'POST', { decision: decision, note: formValues(document.querySelector('.modal-body')).note });
      }
    );
    return;
  }

  if (act === 'cert-review') {
    var rejectCert = decision === 'rejected';
    modalForm(
      rejectCert ? t('رفض الشهادة', 'Reject certificate') : t('قبول الشهادة', 'Approve certificate'),
      field(t('ملاحظة', 'Note'), 'note', '', { type: 'textarea', placeholder: rejectCert ? t('سبب الرفض (مطلوب)', 'Reason (required)') : t('اختياري', 'Optional') }),
      rejectCert ? t('رفض', 'Reject') : t('قبول', 'Approve'),
      function () {
        submitThen('/certificates/' + id + '/review', 'POST', { decision: decision, note: formValues(document.querySelector('.modal-body')).note });
      }
    );
    return;
  }

  if (act === 'cert-file') {
    var mime = el.getAttribute('data-mime') || '';
    var name = el.getAttribute('data-name') || 'certificate';
    openModal(
      modalShell(
        t('ملف الشهادة', 'Certificate file') + ' — ' + name,
        '<div class="file-preview" id="cert-preview">' + loadingBlock() + '</div>',
        '<button class="btn btn-ghost" data-act="close-modal">' + t('إغلاق', 'Close') + '</button>',
        { wide: true }
      )
    );
    fetch('/api/admin/certificates/' + id + '/file', { headers: { authorization: 'Bearer ' + state.token } })
      .then(function (res) {
        if (!res.ok) throw new Error(t('الملف مش موجود', 'File not available'));
        return res.blob();
      })
      .then(function (blob) {
        var url = URL.createObjectURL(blob);
        var box = document.getElementById('cert-preview');
        if (!box) return;
        box.innerHTML = blob.type.indexOf('pdf') >= 0
          ? '<iframe src="' + url + '"></iframe>'
          : '<img src="' + url + '" alt="certificate" />';
      })
      .catch(function (err) {
        var box = document.getElementById('cert-preview');
        if (box) box.innerHTML = '<div class="err-card">' + esc(err.message) + '</div>';
      });
    return;
  }

  /* ---------------------------------------------------------- availability */
  if (act === 'slot-add') {
    var captainId = el.getAttribute('data-id');
    var days = [
      [0, t('الأحد', 'Sunday')], [1, t('الاتنين', 'Monday')], [2, t('التلات', 'Tuesday')],
      [3, t('الأربع', 'Wednesday')], [4, t('الخميس', 'Thursday')], [5, t('الجمعة', 'Friday')], [6, t('السبت', 'Saturday')],
    ];
    modalForm(
      t('إضافة موعد', 'Add availability'),
      field(t('اليوم', 'Day'), 'weekday', '1', { type: 'select', options: days.map(function (d) { return { value: d[0], label: d[1] }; }) }) +
        field(t('من', 'From'), 'startTime', '18:00', { type: 'time' }) +
        field(t('إلى', 'To'), 'endTime', '20:00', { type: 'time' }),
      t('إضافة', 'Add'),
      function () {
        var values = formValues(document.querySelector('.modal-body'));
        apiGet('/captains/' + captainId + '/availability').then(function (data) {
          var slots = data.availability.map(function (s) { return { weekday: s.weekday, startTime: String(s.startTime).slice(0, 5), endTime: String(s.endTime).slice(0, 5) }; });
          slots.push({ weekday: Number(values.weekday), startTime: values.startTime, endTime: values.endTime });
          submitThen('/captains/' + captainId + '/availability', 'PUT', { slots: slots }, { after: function () { renderView(); } });
        }).catch(function (err) { toast(err.message, 'err'); });
      }
    );
    return;
  }

  if (act === 'slot-remove') {
    var weekday = Number(el.getAttribute('data-weekday'));
    var start = el.getAttribute('data-start');
    var capId = state.route.id;
    apiGet('/captains/' + capId + '/availability').then(function (data) {
      var slots = data.availability
        .filter(function (s) { return !(s.weekday === weekday && String(s.startTime).slice(0, 5) === String(start).slice(0, 5)); })
        .map(function (s) { return { weekday: s.weekday, startTime: String(s.startTime).slice(0, 5), endTime: String(s.endTime).slice(0, 5) }; });
      submitThen('/captains/' + capId + '/availability', 'PUT', { slots: slots }, { after: function () { renderView(); } });
    }).catch(function (err) { toast(err.message, 'err'); });
    return;
  }

  /* --------------------------------------------------------------- catalogue */
  if (act === 'sport-add' || act === 'sport-edit') {
    var editing = act === 'sport-edit';
    var load = editing ? apiGet('/catalog') : Promise.resolve({ sports: [] });
    load.then(function (data) {
      var sport = editing ? data.sports.filter(function (s) { return s.id === id; })[0] : null;
      modalForm(
        editing ? t('تعديل رياضة', 'Edit sport') : t('إضافة رياضة', 'Add sport'),
        field(t('الاسم بالعربي', 'Arabic name'), 'nameAr', sport ? sport.nameAr : '') +
          field(t('الاسم بالإنجليزي', 'English name'), 'nameEn', sport ? sport.nameEn : '') +
          field(t('أيقونة', 'Icon'), 'icon', sport ? sport.icon : '💪') +
          field(t('الترتيب', 'Order'), 'sortOrder', sport ? sport.sortOrder : 0, { type: 'number' }) +
          '<label class="check"><input type="checkbox" name="active" ' + (!sport || sport.active ? 'checked' : '') + ' /> ' + t('مفعلة', 'Active') + '</label>',
        t('حفظ', 'Save'),
        function () {
          var values = formValues(document.querySelector('.modal-body'));
          values.active = !!values.active;
          submitThen(editing ? '/sports/' + id : '/sports', editing ? 'PATCH' : 'POST', values);
        }
      );
    });
    return;
  }

  if (act === 'sport-delete') {
    confirmAction(t('حذف رياضة', 'Delete sport'), t('هتتحذف الرياضة وتخصصاتها. متأكد؟', 'The sport and its specialisations will be deleted. Sure?'), function () {
      submitThen('/sports/' + id, 'DELETE');
    }, true);
    return;
  }

  if (act === 'spec-add') {
    var sportId = el.getAttribute('data-sport');
    modalForm(
      t('إضافة تخصص', 'Add specialisation'),
      field(t('الاسم بالعربي', 'Arabic name'), 'nameAr', '') + field(t('الاسم بالإنجليزي', 'English name'), 'nameEn', ''),
      t('إضافة', 'Add'),
      function () {
        var values = formValues(document.querySelector('.modal-body'));
        values.sportId = sportId;
        submitThen('/specialisations', 'POST', values);
      }
    );
    return;
  }

  /* ------------------------------------------------------------------ plans */
  if (act === 'plan-edit') {
    apiGet('/plans?limit=100').then(function (data) {
      var plan = data.plans.filter(function (p) { return p.id === id; })[0];
      if (!plan) return;
      modalForm(
        t('تعديل باقة', 'Edit package'),
        field(t('الاسم', 'Name'), 'name', plan.name) +
          field(t('الوصف', 'Description'), 'description', plan.description, { type: 'textarea' }) +
          field(t('السعر', 'Price'), 'price', plan.price, { type: 'number' }) +
          field(t('المدة', 'Period'), 'period', plan.period) +
          '<label class="check" style="margin-bottom:8px"><input type="checkbox" name="active" ' + (plan.active ? 'checked' : '') + ' /> ' + t('متاحة', 'Active') + '</label>' +
          '<label class="check"><input type="checkbox" name="popular" ' + (plan.popular ? 'checked' : '') + ' /> ' + t('مميزة', 'Featured') + '</label>',
        t('حفظ', 'Save'),
        function () {
          var values = formValues(document.querySelector('.modal-body'));
          values.active = !!values.active;
          values.popular = !!values.popular;
          submitThen('/plans/' + id, 'PATCH', values);
        }
      );
    });
    return;
  }

  /* ---------------------------------------------------------- subscriptions */
  if (act === 'sub-status') {
    var current = el.getAttribute('data-status');
    modalForm(
      t('تغيير حالة الاشتراك', 'Change subscription status'),
      field(t('الحالة', 'Status'), 'status', current, { type: 'select', options: [
        { value: 'pending', label: t('بانتظار', 'Pending') },
        { value: 'active', label: t('نشط', 'Active') },
        { value: 'expired', label: t('منتهي', 'Expired') },
        { value: 'cancelled', label: t('ملغي', 'Cancelled') },
        { value: 'rejected', label: t('مرفوض', 'Rejected') },
      ] }) + field(t('ملاحظة', 'Note'), 'reason', '', { type: 'textarea' }),
      t('حفظ', 'Save'),
      function () {
        submitThen('/subscriptions/' + id + '/status', 'POST', formValues(document.querySelector('.modal-body')));
      }
    );
    return;
  }

  /* --------------------------------------------------------------- payments */
  if (act === 'payment-open') {
    apiGet('/payments/' + id).then(function (data) {
      var pay = data.payment;
      var receipt = pay.receiptUrl
        ? (/^https?:/.test(pay.receiptUrl)
            ? '<a class="btn btn-ghost btn-sm" href="' + esc(pay.receiptUrl) + '" target="_blank" rel="noopener">' + t('فتح الإيصال', 'Open receipt') + '</a>'
            : '<div class="mono" style="word-break:break-all">' + esc(pay.receiptUrl) + '</div>')
        : '<span class="mono">' + t('مفيش إيصال مرفوع', 'No receipt uploaded') + '</span>';
      modalForm(
        t('مراجعة دفعة', 'Review payment'),
        '<dl class="kv" style="margin-bottom:16px">' +
          '<dt>' + t('المتدرب', 'Trainee') + '</dt><dd>' + esc(pay.traineeName) + '</dd>' +
          '<dt>' + t('الكابتن', 'Captain') + '</dt><dd>' + esc(pay.captainName) + '</dd>' +
          '<dt>' + t('الباقة', 'Package') + '</dt><dd>' + esc(pay.planName || '—') + '</dd>' +
          '<dt>' + t('المبلغ', 'Amount') + '</dt><dd>' + money(pay.amount) + '</dd>' +
          '<dt>' + t('الطريقة', 'Method') + '</dt><dd>' + esc(methodLabel(pay.method)) + '</dd>' +
          '<dt>' + t('رقم المحفظة', 'Wallet number') + '</dt><dd class="mono">' + esc(pay.accountNumber || '—') + '</dd>' +
          '<dt>' + t('الإيصال', 'Receipt') + '</dt><dd>' + receipt + '</dd>' +
          '<dt>' + t('الحالة', 'Status') + '</dt><dd>' + statusBadge(pay.status) + '</dd>' +
          '</dl>' +
          '<div class="note blue" style="margin-bottom:12px">' + t('التأكيد بيفعّل الاشتراك وبيبعت إشعار للطرفين. الصورة لوحدها مش دليل.', 'Confirming activates the subscription and notifies both sides. A screenshot alone is not proof.') + '</div>' +
          field(t('ملاحظة المراجعة', 'Review note'), 'note', pay.reviewNote || '', { type: 'textarea' }),
        t('إغلاق', 'Close'),
        function () { closeModal(); },
        { wide: true }
      );
      var footer = document.querySelector('.modal-foot');
      if (has('payments.review') && pay.status !== 'verified') {
        footer.insertAdjacentHTML('afterbegin',
          '<button class="btn btn-success" data-pay="confirm">' + t('تأكيد الدفع', 'Confirm payment') + '</button>' +
          '<button class="btn btn-ghost" data-pay="under_review">' + t('تحت المراجعة', 'Mark in review') + '</button>' +
          '<button class="btn btn-danger" data-pay="reject">' + t('رفض', 'Reject') + '</button>');
        Array.prototype.forEach.call(footer.querySelectorAll('[data-pay]'), function (button) {
          button.addEventListener('click', function () {
            var choice = button.getAttribute('data-pay');
            var note = formValues(document.querySelector('.modal-body')).note || '';
            if (choice === 'reject' && !note) {
              document.getElementById('modal-error').innerHTML = '<div class="note" style="background:var(--red-soft)">' + t('اكتب سبب الرفض الأول', 'Write the rejection reason first') + '</div>';
              return;
            }
            submitThen('/payments/' + id + '/review', 'POST', { decision: choice, note: note });
          });
        });
      }
    }).catch(function (err) { toast(err.message, 'err'); });
    return;
  }

  /* --------------------------------------------------------------- bookings */
  if (act === 'booking-create') {
    Promise.all([pickerOptions('captains'), pickerOptions('trainees')]).then(function (lists) {
      modalForm(
        t('حجز جلسة', 'Book a session'),
        field(t('الكابتن', 'Captain'), 'captainId', '', { type: 'select', options: lists[0] }) +
          field(t('المتدرب', 'Trainee'), 'traineeId', '', { type: 'select', options: lists[1] }) +
          field(t('الموعد', 'When'), 'scheduledAt', '', { type: 'datetime-local' }) +
          field(t('المدة (دقيقة)', 'Duration (minutes)'), 'durationMinutes', 60, { type: 'number' }) +
          field(t('العنوان', 'Title'), 'title', t('جلسة تدريب', 'Training session')) +
          field(t('ملاحظات', 'Notes'), 'notes', '', { type: 'textarea' }),
        t('حجز', 'Book'),
        function () {
          var values = formValues(document.querySelector('.modal-body'));
          if (!values.scheduledAt) {
            document.getElementById('modal-error').innerHTML = '<div class="note">' + t('اختار الموعد', 'Pick a time') + '</div>';
            return;
          }
          values.scheduledAt = new Date(values.scheduledAt).toISOString();
          submitThen('/bookings', 'POST', values);
        }
      );
    });
    return;
  }

  if (act === 'booking-edit') {
    var bookingStatus = el.getAttribute('data-status');
    modalForm(
      t('تعديل حجز', 'Edit booking'),
      field(t('الحالة', 'Status'), 'status', bookingStatus, { type: 'select', options: [
        { value: 'pending', label: t('بانتظار التأكيد', 'Pending') },
        { value: 'confirmed', label: t('مؤكد', 'Confirmed') },
        { value: 'scheduled', label: t('محجوز', 'Scheduled') },
        { value: 'completed', label: t('خلصت', 'Completed') },
        { value: 'cancelled', label: t('ملغي', 'Cancelled') },
        { value: 'no_show', label: t('غياب', 'No show') },
      ] }) +
        field(t('المدة (دقيقة)', 'Duration (minutes)'), 'durationMinutes', el.getAttribute('data-duration'), { type: 'number' }) +
        field(t('ملاحظات', 'Notes'), 'notes', '', { type: 'textarea' }),
      t('حفظ', 'Save'),
      function () {
        submitThen('/bookings/' + id, 'PATCH', formValues(document.querySelector('.modal-body')));
      }
    );
    return;
  }

  /* ------------------------------------------------------------- meal plans */
  if (act === 'mealplan-open' || act === 'mealplan-edit') {
    var editingPlan = act === 'mealplan-edit';
    apiGet('/meal-plans/' + id).then(function (data) {
      var plan = data.mealPlan;
      var meals = data.meals.map(function (m) {
        return '<tr><td>' + esc(m.dayName) + '</td><td>' + esc(m.mealType) + '</td><td>' + esc(m.title) + '</td><td class="num">' + count(m.calories) + '</td><td class="num">' + count(m.protein) + '</td><td class="num">' + count(m.carbs) + '</td><td class="num">' + count(m.fats) + '</td><td style="font-size:11.5px;color:var(--muted)">' + esc((m.items || []).join(' · ')) + '</td></tr>';
      }).join('');
      var mealsJson = JSON.stringify(data.meals.map(function (m) {
        return { dayName: m.dayName, mealType: m.mealType, title: m.title, calories: m.calories, protein: m.protein, carbs: m.carbs, fats: m.fats, items: m.items };
      }), null, 1);

      var body = '<div style="margin-bottom:12px"><b>' + esc(plan.title) + '</b> · ' + esc(plan.traineeName) + ' · ' + esc(plan.captainName) + '</div>' +
        (meals ? '<div class="table-wrap"><table><thead><tr><th>' + t('اليوم', 'Day') + '</th><th>' + t('الوجبة', 'Meal') + '</th><th>' + t('الاسم', 'Title') + '</th><th>' + t('سعرات', 'kcal') + '</th><th>' + t('بروتين', 'Protein') + '</th><th>' + t('كارب', 'Carbs') + '</th><th>' + t('دهون', 'Fats') + '</th><th>' + t('المكونات', 'Items') + '</th></tr></thead><tbody>' + meals + '</tbody></table></div>' : '<div class="empty">' + t('مفيش وجبات', 'No meals') + '</div>') +
        '<div class="note" style="margin-top:12px">' + t('برنامج إرشادي — مش نصيحة طبية.', 'Advisory plan, not medical advice.') + '</div>';

      if (!editingPlan) {
        openModal(modalShell(plan.title, body, '<button class="btn btn-ghost" data-act="close-modal">' + t('إغلاق', 'Close') + '</button>', { wide: true }));
        return;
      }
      modalForm(
        t('تعديل البرنامج', 'Edit meal plan'),
        body + '<div style="height:14px"></div>' +
          field(t('العنوان', 'Title'), 'title', plan.title) +
          field(t('الوصف', 'Description'), 'description', plan.description, { type: 'textarea' }) +
          '<div class="field"><label>' + t('الوجبات (JSON)', 'Meals (JSON)') + '</label><textarea class="input" name="meals" style="min-height:180px;direction:ltr;font-family:ui-monospace,Menlo,monospace;font-size:12px">' + esc(mealsJson) + '</textarea></div>',
        t('حفظ', 'Save'),
        function () {
          var values = formValues(document.querySelector('.modal-body'));
          var parsed;
          try {
            parsed = JSON.parse(values.meals || '[]');
          } catch (e) {
            document.getElementById('modal-error').innerHTML = '<div class="note">' + t('صيغة الوجبات مش JSON صحيح', 'Meals are not valid JSON') + '</div>';
            return;
          }
          submitThen('/meal-plans/' + id, 'PATCH', { title: values.title, description: values.description, meals: parsed });
        },
        { wide: true }
      );
    }).catch(function (err) { toast(err.message, 'err'); });
    return;
  }

  if (act === 'mealplan-create') {
    Promise.all([pickerOptions('captains'), pickerOptions('trainees')]).then(function (lists) {
      modalForm(
        t('برنامج غذائي جديد', 'New meal plan'),
        field(t('الكابتن', 'Captain'), 'captainId', '', { type: 'select', options: lists[0] }) +
          field(t('المتدرب', 'Trainee'), 'traineeId', '', { type: 'select', options: lists[1] }) +
          field(t('العنوان', 'Title'), 'title', '') +
          field(t('الوصف', 'Description'), 'description', '', { type: 'textarea' }) +
          '<div class="field"><label>' + t('الوجبات (JSON)', 'Meals (JSON)') + '</label><textarea class="input" name="meals" style="min-height:160px;direction:ltr;font-family:ui-monospace,Menlo,monospace;font-size:12px">[{"dayName":"السبت","mealType":"فطار","title":"شوفان وبيض","calories":450,"protein":30,"carbs":45,"fats":12,"items":["شوفان 80 جم","2 بيضة"]}]</textarea></div>',
        t('إنشاء', 'Create'),
        function () {
          var values = formValues(document.querySelector('.modal-body'));
          var parsed;
          try {
            parsed = JSON.parse(values.meals || '[]');
          } catch (e) {
            document.getElementById('modal-error').innerHTML = '<div class="note">' + t('صيغة الوجبات مش JSON صحيح', 'Meals are not valid JSON') + '</div>';
            return;
          }
          submitThen('/meal-plans', 'POST', { captainId: values.captainId, traineeId: values.traineeId, title: values.title, description: values.description, meals: parsed });
        },
        { wide: true }
      );
    });
    return;
  }

  /* -------------------------------------------------------------- complaints */
  if (act === 'complaint-open') {
    apiGet('/complaints?limit=100').then(function (data) {
      var ticket = data.complaints.filter(function (c) { return c.id === id; })[0];
      if (!ticket) return;
      modalForm(
        ticket.subject,
        '<dl class="kv" style="margin-bottom:14px">' +
          '<dt>' + t('المستخدم', 'User') + '</dt><dd>' + esc(ticket.userName) + ' · ' + esc(ticket.userPhone || '') + '</dd>' +
          '<dt>' + t('النوع', 'Category') + '</dt><dd>' + esc(ticket.category) + '</dd>' +
          '<dt>' + t('الوصف', 'Description') + '</dt><dd style="font-weight:400">' + esc(ticket.description || '—') + '</dd>' +
          '<dt>' + t('التاريخ', 'Date') + '</dt><dd>' + when(ticket.createdAt) + '</dd>' +
          '</dl>' +
          field(t('الحالة', 'Status'), 'status', ticket.status, { type: 'select', options: [
            { value: 'open', label: t('مفتوح', 'Open') },
            { value: 'in_progress', label: t('جاري', 'In progress') },
            { value: 'closed', label: t('مقفول', 'Closed') },
            { value: 'rejected', label: t('مرفوض', 'Rejected') },
          ] }) +
          field(t('الأولوية', 'Priority'), 'priority', ticket.priority, { type: 'select', options: [
            { value: 'low', label: t('منخفضة', 'Low') },
            { value: 'normal', label: t('عادية', 'Normal') },
            { value: 'high', label: t('عالية', 'High') },
            { value: 'urgent', label: t('عاجلة', 'Urgent') },
          ] }) +
          field(t('الرد على المستخدم', 'Reply to user'), 'adminReply', ticket.adminReply || '', { type: 'textarea' }) +
          field(t('الحل', 'Resolution'), 'resolution', ticket.resolution || '', { type: 'textarea' }),
        t('حفظ', 'Save'),
        function () {
          submitThen('/complaints/' + id, 'PATCH', formValues(document.querySelector('.modal-body')));
        },
        { wide: true }
      );
    });
    return;
  }

  /* ----------------------------------------------------------------- reports */
  if (act === 'report-handle') {
    var targetType = el.getAttribute('data-type');
    modalForm(
      t('معالجة بلاغ', 'Handle report'),
      field(t('الحالة', 'Status'), 'status', 'resolved', { type: 'select', options: [
        { value: 'in_review', label: t('تحت المراجعة', 'In review') },
        { value: 'resolved', label: t('اتحل', 'Resolved') },
        { value: 'dismissed', label: t('مرفوض', 'Dismissed') },
      ] }) +
        field(t('القرار', 'Resolution'), 'resolution', '', { type: 'textarea' }) +
        (targetType === 'review' ? '<label class="check"><input type="checkbox" name="hideTarget" /> ' + t('إخفاء التقييم المبلغ عنه', 'Hide the reported review') + '</label>' : ''),
      t('حفظ', 'Save'),
      function () {
        var values = formValues(document.querySelector('.modal-body'));
        values.hideTarget = !!values.hideTarget;
        submitThen('/reports/' + id, 'PATCH', values);
      }
    );
    return;
  }

  /* ----------------------------------------------------------------- reviews */
  if (act === 'review-moderate') {
    var action = el.getAttribute('data-action');
    if (action === 'publish') {
      confirmAction(t('إظهار التقييم', 'Publish review'), t('التقييم هيرجع يبان على بروفايل المدرب.', 'The review will show on the coach profile again.'), function () {
        submitThen('/reviews/' + id + '/moderate', 'POST', { action: 'publish' });
      });
      return;
    }
    modalForm(
      t('إخفاء تقييم', 'Hide review'),
      field(t('السبب', 'Reason'), 'reason', '', { type: 'textarea', placeholder: t('السبب بيوصل لصاحب التقييم', 'The reason is sent to the author') }),
      t('إخفاء', 'Hide'),
      function () {
        submitThen('/reviews/' + id + '/moderate', 'POST', { action: 'hide', reason: formValues(document.querySelector('.modal-body')).reason });
      }
    );
    return;
  }

  /* ----------------------------------------------------------- notifications */
  if (act === 'notify-broadcast') {
    modalForm(
      t('إرسال إشعار', 'Send notification'),
      field(t('الجمهور', 'Audience'), 'audience', 'all', { type: 'select', options: [
        { value: 'all', label: t('كل المستخدمين', 'Everyone') },
        { value: 'trainees', label: t('المتدربين', 'Trainees') },
        { value: 'captains', label: t('الكباتن', 'Captains') },
      ] }) +
        field(t('العنوان', 'Title'), 'title', '') +
        field(t('النص', 'Body'), 'body', '', { type: 'textarea' }) +
        field(t('النوع', 'Type'), 'type', 'info', { type: 'select', options: [
          { value: 'info', label: t('عام', 'Info') },
          { value: 'subscription', label: t('اشتراك', 'Subscription') },
          { value: 'session', label: t('جلسة', 'Session') },
          { value: 'review', label: t('تقييم', 'Review') },
        ] }),
      t('إرسال', 'Send'),
      function () {
        submitThen('/notifications/broadcast', 'POST', formValues(document.querySelector('.modal-body')), {
          message: t('الإشعار اتبعت', 'Notification sent'),
        });
      }
    );
    return;
  }

  /* ----------------------------------------------------------------- content */
  if (act === 'content-edit') {
    var slug = el.getAttribute('data-slug') || '';
    apiGet('/content').then(function (data) {
      var page = data.pages.filter(function (p) { return p.slug === slug; })[0];
      modalForm(
        page ? t('تعديل صفحة', 'Edit page') : t('صفحة جديدة', 'New page'),
        field(t('المعرّف (إنجليزي)', 'Slug'), 'slug', page ? page.slug : '') +
          field(t('العنوان بالعربي', 'Arabic title'), 'titleAr', page ? page.titleAr : '') +
          field(t('العنوان بالإنجليزي', 'English title'), 'titleEn', page ? page.titleEn : '') +
          field(t('النص بالعربي', 'Arabic body'), 'bodyAr', page ? page.bodyAr : '', { type: 'textarea' }) +
          field(t('النص بالإنجليزي', 'English body'), 'bodyEn', page ? page.bodyEn : '', { type: 'textarea' }) +
          '<label class="check"><input type="checkbox" name="published" ' + (!page || page.published ? 'checked' : '') + ' /> ' + t('منشورة', 'Published') + '</label>',
        t('حفظ', 'Save'),
        function () {
          var values = formValues(document.querySelector('.modal-body'));
          values.published = !!values.published;
          if (!values.slug) {
            document.getElementById('modal-error').innerHTML = '<div class="note">' + t('اكتب معرّف الصفحة', 'Enter a slug') + '</div>';
            return;
          }
          submitThen('/content/' + values.slug, 'PUT', values);
        },
        { wide: true }
      );
    });
    return;
  }

  /* ------------------------------------------------------------------- staff */
  if (act === 'staff-create') {
    var roles = window.__roles || [];
    modalForm(
      t('موظف جديد', 'New staff'),
      field(t('الاسم', 'Name'), 'name', '') +
        field(t('الإيميل', 'Email'), 'email', '', { type: 'email' }) +
        field(t('كلمة السر', 'Password'), 'password', '', { type: 'password' }) +
        field(t('الدور', 'Role'), 'roleId', roles.length ? roles[roles.length - 1].id : '', { type: 'select', options: roles.map(function (r) { return { value: r.id, label: t(r.nameAr, r.nameEn) }; }) }),
      t('إضافة', 'Add'),
      function () {
        submitThen('/staff', 'POST', formValues(document.querySelector('.modal-body')));
      }
    );
    return;
  }

  if (act === 'staff-edit') {
    var allRoles = window.__roles || [];
    apiGet('/staff').then(function (data) {
      var member = data.staff.filter(function (s) { return s.id === id; })[0];
      if (!member) return;
      modalForm(
        t('تعديل موظف', 'Edit staff'),
        field(t('الاسم', 'Name'), 'name', member.name) +
          field(t('الدور', 'Role'), 'roleId', member.role.id, { type: 'select', options: allRoles.map(function (r) { return { value: r.id, label: t(r.nameAr, r.nameEn) }; }) }) +
          field(t('كلمة سر جديدة (اختياري)', 'New password (optional)'), 'password', '', { type: 'password' }) +
          '<label class="check"><input type="checkbox" name="active" ' + (member.active ? 'checked' : '') + ' /> ' + t('نشط', 'Active') + '</label>',
        t('حفظ', 'Save'),
        function () {
          var values = formValues(document.querySelector('.modal-body'));
          values.active = !!values.active;
          if (!values.password) delete values.password;
          submitThen('/staff/' + id, 'PATCH', values);
        }
      );
    });
    return;
  }

  if (act === 'role-create' || act === 'role-edit') {
    var isEdit = act === 'role-edit';
    var groups = window.__permGroups || [];
    var role = (window.__roles || []).filter(function (r) { return r.id === id; })[0];
    var perms = role ? role.permissions : [];
    var boxes = groups.map(function (group) {
      return '<div style="margin-bottom:10px"><div style="font-weight:800;font-size:12.5px;margin-bottom:4px">' + esc(t(group.ar, group.en)) + '</div>' +
        group.items.map(function (item) {
          return '<label class="check" style="margin-bottom:4px"><input type="checkbox" value="' + item.key + '" class="perm-box" ' + (perms.indexOf(item.key) >= 0 || perms.indexOf('*') >= 0 ? 'checked' : '') + ' /> ' + esc(t(item.ar, item.en)) + '</label>';
        }).join('') + '</div>';
    }).join('');

    modalForm(
      isEdit ? t('تعديل دور', 'Edit role') : t('دور جديد', 'New role'),
      field(t('الاسم بالعربي', 'Arabic name'), 'nameAr', role ? role.nameAr : '') +
        field(t('الاسم بالإنجليزي', 'English name'), 'nameEn', role ? role.nameEn : '') +
        field(t('الوصف', 'Description'), 'description', role ? role.description : '') +
        '<div style="margin-top:8px">' + boxes + '</div>',
      t('حفظ', 'Save'),
      function () {
        var values = formValues(document.querySelector('.modal-body'));
        var chosen = Array.prototype.map.call(document.querySelectorAll('.perm-box:checked'), function (box) { return box.value; });
        var body = { nameAr: values.nameAr, nameEn: values.nameEn, description: values.description, permissions: chosen };
        submitThen(isEdit ? '/roles/' + id : '/roles', isEdit ? 'PATCH' : 'POST', body);
      },
      { wide: true }
    );
    return;
  }

  if (act === 'role-delete') {
    confirmAction(t('حذف دور', 'Delete role'), t('متأكد؟ لازم ميكونش فيه موظفين عليه.', 'Sure? No staff may be assigned to it.'), function () {
      submitThen('/roles/' + id, 'DELETE');
    }, true);
    return;
  }

  /* ---------------------------------------------------------------- settings */
  if (act === 'setting-save') {
    var key = el.getAttribute('data-key');
    var area = document.getElementById('setting-' + key);
    var parsed;
    try {
      parsed = JSON.parse(area.value);
    } catch (e) {
      toast(t('JSON غير صحيح', 'Invalid JSON'), 'err');
      return;
    }
    apiPut('/settings/' + key, { value: parsed })
      .then(function () { toast(t('تم الحفظ', 'Saved'), 'ok'); renderView(); })
      .catch(function (err) { toast(err.message, 'err'); });
    return;
  }

  /* ------------------------------------------------------------------- stats */
  if (act === 'stats-apply') {
    var from = document.getElementById('stats-from').value;
    var to = document.getElementById('stats-to').value;
    state.filters.stats = { from: from, to: to };
    renderView();
    return;
  }

  if (act === 'export') {
    var type = el.getAttribute('data-type') || 'payments';
    blobDownload('/api/admin/stats/export?type=' + type, 'sportak-' + type + '-' + new Date().toISOString().slice(0, 10) + '.csv');
    return;
  }
});
