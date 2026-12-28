'use strict';

/**
 * Privacy policy and terms for each app, served from the API so they have a
 * stable public URL that app stores can link to. The content is per app: the
 * captain app and the client app collect different things.
 */

const express = require('express');

const router = express.Router();

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'mohmedkoura400@gmail.com';
const UPDATED = '2026-12-28';

const APPS = {
  captain: { name: 'سبورتاك كابتن', en: 'Sportak Captain' },
  client: { name: 'سبورتاك', en: 'Sportak' },
};

function shell(title, body) {
  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>
 body{margin:0;background:#0B0F17;color:#E9EDF5;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.9}
 main{max-width:760px;margin:0 auto;padding:28px 20px 60px}
 h1{font-size:24px;margin:8px 0 4px} h2{font-size:18px;margin:28px 0 8px;color:#FFB27A}
 p,li{font-size:15px;color:#C9D3E4} ul{padding-inline-start:20px}
 .meta{color:#8B97AE;font-size:13px} a{color:#FF9A4D}
 table{width:100%;border-collapse:collapse;margin-top:8px} td,th{border:1px solid #22304A;padding:8px;font-size:14px;text-align:right}
</style></head><body><main>${body}</main></body></html>`;
}

function privacy(app) {
  const isCaptain = app === 'captain';
  const collects = isCaptain
    ? [
        ['الاسم ورقم الموبايل', 'عشان الحساب والتواصل مع المتدربين', 'إجباري'],
        ['الإيميل (اختياري)', 'تأكيد الحساب وإشعارات', 'اختياري'],
        ['حساب جوجل (لو سجلت بيه)', 'الاسم والإيميل والصورة العامة', 'اختياري'],
        ['بيانات البروفايل: الرياضة، المدينة، الخبرة، الباقات', 'عشان المتدربين يلاقوك ويشوفوا أسعارك', 'إجباري'],
        ['أرقام استلام الأرباح (فودافون/أورنج/اتصالات كاش، إنستاباي)', 'عشان المتدرب يحوّل لك مباشرة', 'اختياري'],
        ['الرسايل مع المتدربين', 'الشات داخل التطبيق', 'إجباري للخدمة'],
        ['إثباتات التحويل اللي المتدرب يبعتها', 'مراجعة الدفع وتأكيد الاشتراك', 'حسب الاستخدام'],
      ]
    : [
        ['الاسم ورقم الموبايل', 'عشان الحساب والتواصل مع الكابتن', 'إجباري'],
        ['الإيميل (اختياري)', 'تأكيد الحساب وإشعارات', 'اختياري'],
        ['حساب جوجل (لو سجلت بيه)', 'الاسم والإيميل والصورة العامة', 'اختياري'],
        ['الهدف، المستوى، العمر، الوزن والقياسات', 'عشان الكابتن يبني برنامجك', 'اختياري'],
        ['الرسايل مع الكابتن', 'الشات داخل التطبيق', 'إجباري للخدمة'],
        ['طريقة الدفع ورقم عملية التحويل وصورة الإيصال', 'تأكيد اشتراكك مع الكابتن', 'حسب الاستخدام'],
        ['التقييمات', 'تقييم الكباتن', 'اختياري'],
      ];

  const rows = collects
    .map(([what, why, req]) => `<tr><td>${what}</td><td>${why}</td><td>${req}</td></tr>`)
    .join('');

  return shell(
    `سياسة الخصوصية — ${APPS[app].name}`,
    `<h1>سياسة الخصوصية — ${APPS[app].name}</h1>
     <p class="meta">آخر تحديث: ${UPDATED}</p>
     <p>دي سياسة الخصوصية الخاصة بتطبيق ${APPS[app].name}. بنوضح هنا إيه البيانات اللي بنجمعها، وليه، وفين بنخزنها، وإزاي تمسحها.</p>

     <h2>البيانات اللي بنجمعها</h2>
     <table><tr><th>البيانات</th><th>ليه</th><th>إجباري؟</th></tr>${rows}</table>

     <h2>فين بنخزن البيانات</h2>
     <ul>
       <li>قاعدة البيانات: Neon Postgres (استضافة في الاتحاد الأوروبي — فرانكفورت).</li>
       <li>السيرفر: Vercel (الاتحاد الأوروبي/الولايات المتحدة حسب التوجيه).</li>
       <li>الرسايل اللحظية: Ably، وبتمر عبر الخدمة لحظة الإرسال فقط.</li>
       <li>إيميلات التأكيد: Resend.</li>
     </ul>
     <p>مش بنبيع بياناتك ولا بنشاركها مع أي طرف لأغراض تسويق. المشاركة بتكون بس مع الخدمات اللي بتشغل التطبيق (المذكورة فوق) أو لو القانون طلب ده.</p>

     <h2>مدة الاحتفاظ</h2>
     <p>بنحتفظ بالبيانات طول ما حسابك شغال. لو طلبت حذف الحساب، بنمسح بياناتك الشخصية ورسايلك وإثباتات الدفع خلال 30 يوم، ما عدا أي سجلات لازم نحتفظ بيها قانونيًا.</p>

     <h2>حذف حسابك وبياناتك</h2>
     <p>ابعت من إيميل الحساب إلى <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> واكتب "حذف الحساب". بنرد خلال 7 أيام وبننفذ الحذف خلال 30 يوم.</p>

     <h2>الأمان</h2>
     <ul>
       <li>كلمات السر بتتخزن مشفرة (bcrypt) ومش بنقدر نقراها.</li>
       <li>الاتصال كله HTTPS، والجلسات بتستخدم توكن قصير العمر وبيتجدد.</li>
       <li>إحنا <strong>مش بنطلب</strong> أي PIN أو كلمة سر محفظة أو بيانات كارت. الدفع بيتم بتحويل منك للكابتن على رقمه، وإنت بتبعت رقم العملية أو صورة الإيصال بس.</li>
     </ul>

     <h2>حقوقك</h2>
     <p>تقدر تطلب نسخة من بياناتك أو تصحيحها أو حذفها في أي وقت عن طريق <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p>

     <h2>الأطفال</h2>
     <p>التطبيق مش موجه للأطفال أقل من 13 سنة، ومابنسمحش بإنشاء حساب ليهم.</p>

     <h2>التغييرات</h2>
     <p>لو غيرنا السياسة بنحدّث التاريخ فوق وننشر النسخة الجديدة على نفس الرابط.</p>

     <h2>تواصل معانا</h2>
     <p>أي سؤال عن الخصوصية: <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
     <p class="meta">English summary: ${APPS[app].en} collects the account details, profile data, messages and payment proofs described above, stores them in Neon Postgres and Vercel, never asks for card or wallet credentials, and deletes personal data within 30 days of a request sent to ${SUPPORT_EMAIL}.</p>`
  );
}

function terms(app) {
  const isCaptain = app === 'captain';
  return shell(
    `شروط الاستخدام — ${APPS[app].name}`,
    `<h1>شروط الاستخدام — ${APPS[app].name}</h1>
     <p class="meta">آخر تحديث: ${UPDATED}</p>
     <p>باستخدامك تطبيق ${APPS[app].name} إنت موافق على الشروط دي.</p>

     <h2>الخدمة</h2>
     <p>${isCaptain
        ? 'سبورتاك كابتن بيساعدك تنشر باقاتك وتستقبل متدربين وتتابع برامجهم وقياساتهم وتتواصل معاهم.'
        : 'سبورتاك بيساعدك تلاقي كابتن وتشترك معاه وتتابع برنامجك وقياساتك وتتواصل معاه.'}
        إحنا مش مركز رياضي ومش بنقدم استشارات طبية؛ أي برنامج تمرين بتنفذه على مسؤوليتك، واستشر دكتور قبل أي نظام جديد.</p>

     <h2>الحساب</h2>
     <ul>
       <li>لازم بياناتك تكون صح، وإنت مسؤول عن سرية الباسورد.</li>
       <li>ممنوع استخدام التطبيق في أي حاجة مخالفة للقانون أو للإساءة للآخرين.</li>
       <li>تقدر تمسح حسابك في أي وقت (شوف سياسة الخصوصية).</li>
     </ul>

     <h2>الدفع</h2>
     <p>الدفع بيتم بتحويل مباشر من المتدرب للكابتن على الرقم اللي الكابتن بيكتبه في حسابه. سبورتاك مش طرف في التحويل ومش بيحتفظ بفلوسك. الاشتراك بيتفعل بعد ما الكابتن يأكد إنه استلم التحويل. أي خلاف على مبلغ أو تحويل بين المتدرب والكابتن بيتحل بينهم، وإحنا بنساعد بالمعلومات اللي عندنا.</p>
     <p>سبورتاك مجاني للاستخدام حاليًا ومفيش أي رسوم للمنصة. لو أضفنا رسوم مستقبلًا هنعلنها قبل ما تتفعل.</p>

     <h2>المحتوى</h2>
     <p>البرامج والصور والرسايل اللي بتبعتها لازم تكون من حقك. إحنا بنقدر نوقف أي حساب بيخالف ده.</p>

     <h2>الإيقاف</h2>
     <p>بنقدر نوقف أو نقفل أي حساب بيخالف الشروط أو بيضر مستخدمين تانيين.</p>

     <h2>حدود المسؤولية</h2>
     <p>بنقدم الخدمة "زي ما هي". إحنا مش مسؤولين عن أي إصابة أو ضرر ناتج عن تنفيذ برنامج تدريبي، ولا عن أي تعامل مالي بين المتدرب والكابتن.</p>

     <h2>تواصل معانا</h2>
     <p><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>`
  );
}

router.get('/legal/:app/privacy', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(privacy(app));
});

router.get('/legal/:app/terms', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(terms(app));
});

// Short aliases so a store listing can use a clean URL.
router.get('/privacy/:app', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(privacy(app));
});

router.get('/terms/:app', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(terms(app));
});

module.exports = { router };
