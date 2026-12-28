/** Demo data for the Captain app (no backend connected yet). */

export type TraineeStatus = 'active' | 'expiring' | 'paused';

export interface Trainee {
  id: string;
  name: string;
  goal: string;
  plan: string;
  progress: number;
  status: TraineeStatus;
  lastSeen: string;
  nextSession?: string;
  price: number;
  joined: string;
  weight: number;
  target: number;
  age: number;
  height: number;
  sessionsDone: number;
  sessionsTotal: number;
  adherence: number;
}

export const captain = {
  name: 'أحمد سامي',
  title: 'مدرب كمال أجسام وتغذية',
  sport: 'كمال أجسام',
  city: 'المنصورة',
  rating: 4.8,
  reviews: 126,
  trainees: 14,
  activeTrainees: 12,
  newRequests: 3,
  monthEarnings: 12450,
  lastMonthEarnings: 10600,
  balance: 4820,
  pendingPayout: 1600,
  verified: true,
  experience: 6,
  bio: 'مدرب معتمد ISSA، متخصص في إعادة تشكيل الجسم وبرامج التضخيم للمبتدئين.',
  phone: '010 2345 6789',
  email: 'ahmed.samy@sportak.app',
  todaySessions: 4,
};

export const trainees: Trainee[] = [
  { id: 't1', name: 'محمود عبد الله', goal: 'تضخيم عضلي', plan: 'باقة التضخيم — 3 شهور', progress: 0.72, status: 'active', lastSeen: 'قبل ساعة', nextSession: 'النهاردة 6:00 م', price: 1200, joined: '12 أكتوبر', weight: 74, target: 82, age: 23, height: 178, sessionsDone: 26, sessionsTotal: 36, adherence: 0.86 },
  { id: 't2', name: 'كريم مصطفى', goal: 'تنشيف وخسارة دهون', plan: 'باقة التنشيف — شهرين', progress: 0.45, status: 'expiring', lastSeen: 'قبل 3 ساعات', nextSession: 'بكرة 7:30 ص', price: 900, joined: '3 نوفمبر', weight: 91, target: 82, age: 29, height: 181, sessionsDone: 11, sessionsTotal: 24, adherence: 0.62 },
  { id: 't3', name: 'يوسف الشريف', goal: 'قوة وأداء', plan: 'باقة الأداء — 3 شهور', progress: 0.9, status: 'active', lastSeen: 'امبارح', nextSession: 'الخميس 5:00 م', price: 1500, joined: '20 سبتمبر', weight: 80, target: 85, age: 26, height: 176, sessionsDone: 32, sessionsTotal: 36, adherence: 0.94 },
  { id: 't4', name: 'زياد فتحي', goal: 'لياقة عامة', plan: 'باقة المبتدئين — شهر', progress: 0.2, status: 'active', lastSeen: 'قبل 20 دقيقة', nextSession: 'النهاردة 8:30 م', price: 600, joined: '24 نوفمبر', weight: 68, target: 72, age: 19, height: 172, sessionsDone: 3, sessionsTotal: 12, adherence: 0.35 },
  { id: 't5', name: 'حسام الدين', goal: 'تضخيم', plan: 'باقة التضخيم — 3 شهور', progress: 0.58, status: 'active', lastSeen: 'قبل يومين', nextSession: 'السبت 6:00 م', price: 1200, joined: '2 أكتوبر', weight: 63, target: 71, age: 21, height: 170, sessionsDone: 19, sessionsTotal: 36, adherence: 0.71 },
  { id: 't6', name: 'عمر حسن', goal: 'إعادة تأهيل', plan: 'باقة التأهيل — شهرين', progress: 0.34, status: 'paused', lastSeen: 'قبل أسبوع', nextSession: '—', price: 1000, joined: '9 نوفمبر', weight: 88, target: 84, age: 34, height: 179, sessionsDone: 6, sessionsTotal: 20, adherence: 0.4 },
];

export const requests = [
  { id: 'r1', name: 'أحمد جمال', plan: 'باقة التضخيم — 3 شهور', price: 1200, when: 'قبل 25 دقيقة', note: 'عايز أبدأ من بكرة لو ممكن، وزني 65 وعندي خبرة سنة في الجيم.', method: 'فودافون كاش' },
  { id: 'r2', name: 'سيف إبراهيم', plan: 'باقة التنشيف — شهرين', price: 900, when: 'قبل ساعتين', note: 'هدفي أخس 8 كيلو قبل الصيف، بحب التمرين الصبح.', method: 'إنستاباي' },
  { id: 'r3', name: 'مصطفى راضي', plan: 'باقة المبتدئين — شهر', price: 600, when: 'قبل 5 ساعات', note: 'أول مرة أدخل جيم، محتاج برنامج من الصفر.', method: 'فودافون كاش' },
];

export const transactions = [
  { id: 'x1', title: 'اشتراك محمود عبد الله', date: 'النهاردة 11:40 ص', amount: 1200, type: 'in' },
  { id: 'x2', title: 'اشتراك يوسف الشريف', date: 'امبارح 9:15 م', amount: 1500, type: 'in' },
  { id: 'x3', title: 'سحب على فودافون كاش', date: 'الجمعة 4:00 م', amount: 3000, type: 'out' },
  { id: 'x4', title: 'اشتراك زياد فتحي', date: 'الخميس 6:30 م', amount: 600, type: 'in' },
  { id: 'x5', title: 'تجديد كريم مصطفى', date: 'الأربعاء 1:20 م', amount: 900, type: 'in' },
];

export const reviews = [
  { id: 'v1', name: 'محمود عبد الله', rating: 5, date: 'قبل 3 أيام', text: 'أحسن مدرب اتعاملت معاه، المتابعة يوم بيوم والبرنامج متظبط على وزني. زدت 4 كيلو في شهرين.' },
  { id: 'v2', name: 'يوسف الشريف', rating: 5, date: 'قبل أسبوع', text: 'مهتم بالتفاصيل وبيرد على الواتساب بسرعة. التمرين صعب بس النتيجة واضحة.' },
  { id: 'v3', name: 'كريم مصطفى', rating: 4, date: 'قبل أسبوعين', text: 'برنامج التنشيف ممتاز، بس كنت عايز خيارات أكل أكتر للشغل برة البيت.' },
  { id: 'v4', name: 'زياد فتحي', rating: 5, date: 'قبل 3 أسابيع', text: 'بدأت من الصفر وخلال شهر بقيت فاهم كل تمرين وبنفذه صح.' },
];

export const plans = [
  { id: 'p1', title: 'باقة التضخيم', duration: '3 شهور', price: 1200, subs: 6, features: ['برنامج تمرين شهري', 'خطة أكل مفصلة', 'متابعة أسبوعية', 'شات مباشر'], active: true },
  { id: 'p2', title: 'باقة التنشيف', duration: 'شهرين', price: 900, subs: 4, features: ['برنامج كارديو + أوزان', 'خطة أكل منخفضة السعرات', 'قياسات كل أسبوعين'], active: true },
  { id: 'p3', title: 'باقة المبتدئين', duration: 'شهر', price: 600, subs: 2, features: ['برنامج من الصفر', 'شرح فيديو للتمارين', 'متابعة أسبوعية'], active: true },
  { id: 'p4', title: 'باقة الأداء', duration: '3 شهور', price: 1500, subs: 0, features: ['برنامج قوة متقدم', 'اختبارات أداء شهرية'], active: false },
];

export const chats = [
  { id: 'c1', name: 'محمود عبد الله', last: 'تمام يا كابتن، هبعتلك صور القياس بكرة الصبح', time: '10:42 ص', unread: 2, online: true },
  { id: 'c2', name: 'كريم مصطفى', last: 'ينفع أغير يوم التمرين من السبت للحد؟', time: '9:05 ص', unread: 1, online: true },
  { id: 'c3', name: 'يوسف الشريف', last: 'الوزن بقى 80.4 كيلو', time: 'امبارح', unread: 0, online: false },
  { id: 'c4', name: 'زياد فتحي', last: 'شكراً يا كابتن على البرنامج', time: 'امبارح', unread: 0, online: false },
  { id: 'c5', name: 'حسام الدين', last: 'ممكن أعرف موعد التمرين الجاي؟', time: 'الخميس', unread: 0, online: false },
];

export const thread = [
  { id: 'm1', me: false, text: 'صباح الخير يا كابتن، عملت تمرين النهاردة كامل', time: '9:58 ص' },
  { id: 'm2', me: true, text: 'تمام يا محمود، إحساسك إيه في الكتف بعد التمرين؟', time: '10:02 ص' },
  { id: 'm3', me: false, text: 'شد بسيط بس مش وجع', time: '10:04 ص' },
  { id: 'm4', me: true, text: 'طبيعي أول أسبوع. قلل الوزن 10% في الضغط العالي وابعتلي فيديو للتكنيك.', time: '10:06 ص' },
  { id: 'm5', me: false, text: 'تمام، هصور الفيديو في تمرين بكرة', time: '10:09 ص' },
  { id: 'm6', me: true, text: 'وكمان زود البروتين 20 جرام، ضفتلك خيار في خطة الأكل.', time: '10:12 ص' },
  { id: 'm7', me: false, text: 'تمام يا كابتن، هبعتلك صور القياس بكرة الصبح', time: '10:42 ص' },
];

export const weightSeries = [74.2, 74.9, 75.6, 76.1, 76.8, 77.4, 78.2];
export const weekVolume = [3, 4, 2, 5, 4, 6, 5];

export const measurements = [
  { label: 'الوزن', value: '78.2 كجم', delta: '+4.0' },
  { label: 'محيط الصدر', value: '104 سم', delta: '+3.5' },
  { label: 'محيط الوسط', value: '82 سم', delta: '+1.0' },
  { label: 'نسبة الدهون', value: '16.4%', delta: '-1.2' },
];

export const templates = [
  { id: 'tp1', title: 'تضخيم 4 أيام / Push Pull', days: 4, exercises: 24, uses: 12 },
  { id: 'tp2', title: 'تنشيف 5 أيام + كارديو', days: 5, exercises: 30, uses: 8 },
  { id: 'tp3', title: 'مبتدئين — 3 أيام Full Body', days: 3, exercises: 18, uses: 21 },
  { id: 'tp4', title: 'قوة — 5×5', days: 3, exercises: 15, uses: 5 },
];

export const exercises = [
  { id: 'e1', name: 'بنش برس بالبار', sets: '4', reps: '8-10', rest: '90 ث', muscle: 'صدر' },
  { id: 'e2', name: 'ضغط عالي بالدمبل', sets: '4', reps: '10-12', rest: '75 ث', muscle: 'كتف' },
  { id: 'e3', name: 'سكوات', sets: '4', reps: '6-8', rest: '120 ث', muscle: 'رجل' },
  { id: 'e4', name: 'سحب أرضي', sets: '3', reps: '10-12', rest: '90 ث', muscle: 'ظهر' },
  { id: 'e5', name: 'بايسبس بالبار', sets: '3', reps: '12', rest: '60 ث', muscle: 'ذراع' },
];

export const notifications = [
  { id: 'n1', title: 'طلب اشتراك جديد', body: 'أحمد جمال طلب باقة التضخيم — 3 شهور', time: 'قبل 25 دقيقة', tone: 'accent' as const, unread: true },
  { id: 'n2', title: 'دفعة جديدة', body: 'تم تأكيد تحويل 1,200 ج.م من محمود عبد الله', time: 'قبل ساعة', tone: 'success' as const, unread: true },
  { id: 'n3', title: 'اشتراك قرب يخلص', body: 'اشتراك كريم مصطفى بينتهي بعد 3 أيام', time: 'قبل 3 ساعات', tone: 'warn' as const, unread: false },
  { id: 'n4', title: 'تقييم جديد', body: 'يوسف الشريف قيّمك 5 نجوم', time: 'امبارح', tone: 'info' as const, unread: false },
];

export const todaySessions = [
  { id: 's1', name: 'محمود عبد الله', time: '6:00 م', kind: 'تمرين صدر وكتف', place: 'جيم بادي زون' },
  { id: 's2', name: 'زياد فتحي', time: '8:30 م', kind: 'تمرين كامل مبتدئين', place: 'أونلاين' },
  { id: 's3', name: 'حسام الدين', time: '9:15 م', kind: 'متابعة قياسات', place: 'أونلاين' },
];
