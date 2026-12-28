'use strict';

/**
 * Privacy policy and terms for the two Sportak apps, served from stable public
 * URLs. The privacy policy is shared across both apps and the admin dashboard.
 */

const express = require('express');

const router = express.Router();
const UPDATED_AR = '28 ديسمبر 2026';
const UPDATED_EN = '28 December 2026';
const PRIVACY_EMAIL = 'koura.software@gmail.com';

const APPS = {
  captain: { name: 'سبورتاك كابتن', en: 'Sportak Captain' },
  client: { name: 'سبورتاك', en: 'Sportak' },
};

const POLICY = {
  ar: {
    title: 'SPORTAK - سياسة الخصوصية وحماية البيانات',
    languageLabel: 'اللغة',
    currentLanguage: 'العربية',
    updated: UPDATED_AR,
    updatedLabel: 'تاريخ آخر تحديث:',
    sections: [
      {
        heading: '1. مقدمة',
        blocks: [
          { type: 'p', text: 'تحترم SPORTAK خصوصية المستخدمين وتلتزم بحماية بياناتهم الشخصية، وتوضح هذه السياسة كيفية جمع البيانات واستخدامها وتخزينها ومشاركتها وحمايتها عند استخدام تطبيق SPORTAK وتطبيق SPORTAK Coach ولوحة الإدارة.' },
          { type: 'p', text: 'باستخدام المنصة، يقر المستخدم بأنه اطّلع على سياسة الخصوصية.' },
        ],
      },
      {
        heading: '2. البيانات التي نجمعها',
        blocks: [
          { type: 'p', text: 'قد نجمع البيانات التالية بحسب نوع الحساب والخدمات المستخدمة:' },
          { type: 'subheading', text: 'بيانات الحساب:' },
          { type: 'list', items: ['الاسم.', 'رقم الهاتف.', 'البريد الإلكتروني، إن توفر.', 'صورة الملف الشخصي.', 'نوع الحساب: متدرب أو مدرب.'] },
          { type: 'subheading', text: 'بيانات المدربين:' },
          { type: 'list', items: ['التخصصات الرياضية.', 'الخبرات المهنية.', 'الشهادات والمستندات المهنية.', 'الباقات والأسعار.', 'المواعيد المتاحة.', 'حالة التحقق والاعتماد.'] },
          { type: 'subheading', text: 'بيانات المتدربين:' },
          { type: 'list', items: ['البرامج التدريبية.', 'سجلات التمارين والتقدم.', 'القياسات التي يختار المستخدم إدخالها.', 'الحجوزات والاشتراكات.'] },
          { type: 'subheading', text: 'بيانات المعاملات:' },
          { type: 'list', items: ['معلومات الاشتراك.', 'قيمة التحويل.', 'وسيلة الدفع.', 'إثبات التحويل عند تقديمه.', 'حالة مراجعة الدفع.'] },
          { type: 'p', text: 'لا تطلب SPORTAK بيانات البطاقات البنكية أو كلمات المرور الخاصة بالمحافظ الإلكترونية.' },
        ],
      },
      {
        heading: '3. كيفية استخدام البيانات',
        blocks: [
          { type: 'p', text: 'نستخدم البيانات من أجل:' },
          { type: 'list', items: ['إنشاء الحسابات وإدارتها.', 'ربط المتدربين بالمدربين.', 'إدارة الاشتراكات والحجوزات.', 'تشغيل المحادثات والإشعارات.', 'متابعة البرامج والتقدم الرياضي.', 'مراجعة شهادات المدربين.', 'معالجة الشكاوى والنزاعات.', 'تحسين أمان المنصة وجودة خدماتها.'] },
        ],
      },
      {
        heading: '4. مشاركة البيانات',
        blocks: [
          { type: 'p', text: 'قد تظهر بعض بيانات الملف المهني للمدرب للمتدربين بغرض الاختيار والتواصل.' },
          { type: 'p', text: 'وقد تتم مشاركة البيانات الضرورية مع مزودي الخدمات التقنية الذين يساعدون في تشغيل المنصة، وفق ضوابط حماية البيانات.' },
          { type: 'p', text: 'لا نبيع البيانات الشخصية للمستخدمين.' },
        ],
      },
      {
        heading: '5. المحادثات والملفات',
        blocks: [
          { type: 'p', text: 'تُستخدم المحادثات والملفات المرسلة من خلال المنصة لتقديم الخدمة والتواصل بين أطراف الاشتراك.' },
          { type: 'p', text: 'يجب عدم إرسال كلمات المرور أو المعلومات المالية السرية أو المستندات غير الضرورية عبر المحادثات.' },
        ],
      },
      {
        heading: '6. حماية البيانات',
        blocks: [
          { type: 'p', text: 'نعمل على تطبيق إجراءات تقنية وتنظيمية مناسبة لحماية البيانات من الوصول غير المصرح به أو الفقد أو الاستخدام غير المشروع.' },
          { type: 'p', text: 'ولا يمكن ضمان أمان مطلق لأي نظام متصل بالإنترنت.' },
        ],
      },
      {
        heading: '7. الاحتفاظ بالبيانات',
        blocks: [
          { type: 'p', text: 'نحتفظ بالبيانات للمدة اللازمة لتقديم الخدمات والوفاء بالالتزامات القانونية وحل النزاعات، ثم نحذفها أو نزيل إمكانية ربطها بالمستخدم عندما لا تعود هناك حاجة مشروعة للاحتفاظ بها.' },
        ],
      },
      {
        heading: '8. حقوق المستخدم',
        blocks: [
          { type: 'p', text: 'وفقًا للقوانين المعمول بها، يمكن للمستخدم طلب:' },
          { type: 'list', items: ['معرفة البيانات التي نعالجها.', 'تصحيح البيانات غير الدقيقة.', 'تحديث بيانات الحساب.', 'طلب حذف الحساب والبيانات، مع مراعاة الالتزامات القانونية والبيانات التي يلزم الاحتفاظ بها.', 'الاعتراض على بعض عمليات المعالجة أو طلب تقييدها حيث ينطبق ذلك.'] },
        ],
      },
      {
        heading: '9. خصوصية القُصّر',
        blocks: [
          { type: 'p', text: 'لا يجوز إنشاء حساب أو استخدام الخدمات إلا وفق شروط السن والموافقات القانونية المعمول بها. وقد تتطلب بعض الخدمات موافقة ولي الأمر بحسب عمر المستخدم والقانون.' },
        ],
      },
      {
        heading: '10. التعديلات',
        blocks: [
          { type: 'p', text: 'قد نقوم بتحديث هذه السياسة عند تطوير الخدمات أو تغير المتطلبات القانونية، مع توضيح تاريخ آخر تحديث.' },
        ],
      },
      {
        heading: '11. التواصل',
        blocks: [
          { type: 'p', text: 'للاستفسارات المتعلقة بالخصوصية:' },
          { type: 'list', items: [
            { text: `البريد الإلكتروني: ${PRIVACY_EMAIL}`, email: PRIVACY_EMAIL },
            'اسم الجهة المسؤولة عن المنصة: KOURA',
            'العنوان: الشرقية، مصر',
          ] },
        ],
      },
    ],
  },
  en: {
    title: 'SPORTAK - Privacy and Data Protection Policy',
    languageLabel: 'Language',
    currentLanguage: 'English',
    updated: UPDATED_EN,
    updatedLabel: 'Last updated:',
    sections: [
      {
        heading: '1. Introduction',
        blocks: [
          { type: 'p', text: 'SPORTAK respects users’ privacy and is committed to protecting their personal data. This policy explains how data is collected, used, stored, shared, and protected when using the SPORTAK app, the SPORTAK Coach app, and the admin dashboard.' },
          { type: 'p', text: 'By using the platform, the user acknowledges having read the privacy policy.' },
        ],
      },
      {
        heading: '2. Data We Collect',
        blocks: [
          { type: 'p', text: 'We may collect the following data depending on the account type and the services used:' },
          { type: 'subheading', text: 'Account data:' },
          { type: 'list', items: ['Name.', 'Phone number.', 'Email address, if available.', 'Profile picture.', 'Account type: trainee or coach.'] },
          { type: 'subheading', text: 'Coach data:' },
          { type: 'list', items: ['Sports specializations.', 'Professional experience.', 'Certificates and professional documents.', 'Plans and prices.', 'Available appointments.', 'Verification and approval status.'] },
          { type: 'subheading', text: 'Trainee data:' },
          { type: 'list', items: ['Training programs.', 'Workout and progress records.', 'Measurements the user chooses to enter.', 'Bookings and subscriptions.'] },
          { type: 'subheading', text: 'Transaction data:' },
          { type: 'list', items: ['Subscription information.', 'Transfer amount.', 'Payment method.', 'Transfer proof when submitted.', 'Payment review status.'] },
          { type: 'p', text: 'SPORTAK does not request bank card details or e-wallet passwords.' },
        ],
      },
      {
        heading: '3. How We Use Data',
        blocks: [
          { type: 'p', text: 'We use data to:' },
          { type: 'list', items: ['Create and manage accounts.', 'Connect trainees with coaches.', 'Manage subscriptions and bookings.', 'Operate chats and notifications.', 'Track training programs and athletic progress.', 'Review coach certificates.', 'Handle complaints and disputes.', 'Improve platform security and service quality.'] },
        ],
      },
      {
        heading: '4. Sharing Data',
        blocks: [
          { type: 'p', text: 'Some information in a coach’s professional profile may be visible to trainees so they can choose and contact a coach.' },
          { type: 'p', text: 'Necessary data may be shared with technical service providers that help operate the platform, subject to data protection safeguards.' },
          { type: 'p', text: 'We do not sell users’ personal data.' },
        ],
      },
      {
        heading: '5. Chats and Files',
        blocks: [
          { type: 'p', text: 'Chats and files sent through the platform are used to provide the service and to communicate between the parties to a subscription.' },
          { type: 'p', text: 'Passwords, confidential financial information, or unnecessary documents should not be sent through chats.' },
        ],
      },
      {
        heading: '6. Data Protection',
        blocks: [
          { type: 'p', text: 'We work to apply appropriate technical and organizational measures to protect data from unauthorized access, loss, or unlawful use.' },
          { type: 'p', text: 'Absolute security cannot be guaranteed for any system connected to the internet.' },
        ],
      },
      {
        heading: '7. Data Retention',
        blocks: [
          { type: 'p', text: 'We retain data for as long as necessary to provide the services, fulfill legal obligations, and resolve disputes. We then delete it or remove its link to the user when there is no longer a legitimate need to retain it.' },
        ],
      },
      {
        heading: '8. User Rights',
        blocks: [
          { type: 'p', text: 'Under applicable laws, the user may request:' },
          { type: 'list', items: ['To know what data we process.', 'To correct inaccurate data.', 'To update account data.', 'To request deletion of the account and data, subject to legal obligations and data that must be retained.', 'To object to some processing or request that it be restricted where applicable.'] },
        ],
      },
      {
        heading: '9. Children’s Privacy',
        blocks: [
          { type: 'p', text: 'An account may be created or the services used only in accordance with applicable age requirements and legal consents. Some services may require a parent or guardian’s consent depending on the user’s age and the law.' },
        ],
      },
      {
        heading: '10. Changes',
        blocks: [
          { type: 'p', text: 'We may update this policy as the services develop or legal requirements change, and will state the last updated date.' },
        ],
      },
      {
        heading: '11. Contact',
        blocks: [
          { type: 'p', text: 'For privacy inquiries:' },
          { type: 'list', items: [
            { text: `Email: ${PRIVACY_EMAIL}`, email: PRIVACY_EMAIL },
            'Name of the party responsible for the platform: KOURA',
            'Address: Sharqia, Egypt',
          ] },
        ],
      },
    ],
  },
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function shell(title, body, lang) {
  const direction = lang === 'ar' ? 'rtl' : 'ltr';
  const current = POLICY[lang];
  return `<!doctype html><html dir="${direction}" lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${escapeHtml(title)}</title>
<style>
 :root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0B0F17;color:#E9EDF5;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.9}main{max-width:820px;margin:0 auto;padding:24px 20px 64px}.top{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0 0 18px}.brand{font-size:13px;font-weight:700;letter-spacing:.08em;color:#FFB27A}.switch{display:flex;align-items:center;gap:9px;font-size:13px;color:#AEB9CC}.switch a{color:#FFB27A;text-decoration:none;padding:5px 8px;border:1px solid #34415A;border-radius:8px}.switch a[aria-current="page"]{color:#E9EDF5;border-color:#FF9A4D;background:#1A2230}h1{font-size:clamp(23px,5vw,30px);line-height:1.35;margin:8px 0 4px}h2{font-size:19px;line-height:1.5;margin:28px 0 8px;color:#FFB27A}.meta{color:#8B97AE;font-size:13px}p,li{font-size:15px;color:#C9D3E4}p{margin:10px 0}ul{padding-inline-start:24px;margin:6px 0 12px}li{padding-inline-start:3px;margin:2px 0}.subheading{font-weight:700;color:#E9EDF5;margin-top:12px}.contact a{color:#FFB27A;overflow-wrap:anywhere}a:focus-visible{outline:2px solid #FFB27A;outline-offset:3px}@media(max-width:520px){main{padding:16px 16px 48px}.top{align-items:flex-start}.switch{gap:5px;flex-wrap:wrap;justify-content:flex-end}.switch a{padding:4px 6px}}
</style></head><body><main><div class="top"><span class="brand">SPORTAK</span><nav class="switch" aria-label="${escapeHtml(current.languageLabel)}"><span>${escapeHtml(current.languageLabel)}:</span><a href="?lang=ar" ${lang === 'ar' ? 'aria-current="page"' : ''}>العربية</a><a href="?lang=en" ${lang === 'en' ? 'aria-current="page"' : ''}>English</a></nav></div>${body}</main></body></html>`;
}

function renderBlock(block) {
  if (block.type === 'p') return `<p>${escapeHtml(block.text)}</p>`;
  if (block.type === 'subheading') return `<p class="subheading">${escapeHtml(block.text)}</p>`;
  if (block.type === 'list') {
    const items = block.items.map((item) => {
      if (typeof item === 'string') return `<li>${escapeHtml(item)}</li>`;
      return `<li>${escapeHtml(item.text.replace(item.email, ''))}<span class="contact"><a href="mailto:${escapeHtml(item.email)}">${escapeHtml(item.email)}</a></span></li>`;
    }).join('');
    return `<ul>${items}</ul>`;
  }
  return '';
}

function privacy(app, lang) {
  const policy = POLICY[lang];
  const content = policy.sections.map((section) => `<section><h2>${escapeHtml(section.heading)}</h2>${section.blocks.map((block) => renderBlock(block)).join('')}</section>`).join('');
  return shell(
    policy.title,
    `<h1>${escapeHtml(policy.title)}</h1>
     <p class="meta">${escapeHtml(policy.updatedLabel)} ${escapeHtml(policy.updated)}</p>
     ${content}`,
    lang
  );
}

function termsShell(title, body) {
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

function terms(app) {
  const isCaptain = app === 'captain';
  return termsShell(
    `شروط الاستخدام — ${APPS[app].name}`,
    `<h1>شروط الاستخدام — ${APPS[app].name}</h1>
     <p class="meta">آخر تحديث: 2026-12-28</p>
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
     <p><a href="mailto:${process.env.SUPPORT_EMAIL || 'mohmedkoura400@gmail.com'}">${process.env.SUPPORT_EMAIL || 'mohmedkoura400@gmail.com'}</a></p>`
  );
}

function requestedLanguage(req) {
  return String(req.query.lang || '').toLowerCase() === 'en' ? 'en' : 'ar';
}

router.get('/legal/:app/privacy', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(privacy(app, requestedLanguage(req)));
});

router.get('/legal/:app/terms', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(terms(app));
});

// Short aliases used by the apps and store listings.
router.get('/privacy/:app', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(privacy(app, requestedLanguage(req)));
});

router.get('/terms/:app', (req, res) => {
  const app = req.params.app === 'captain' ? 'captain' : 'client';
  res.type('html').send(terms(app));
});

module.exports = { router };
