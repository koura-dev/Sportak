/** Demo data for the client (trainee) app. No backend connected yet. */

export const me = {
  name: 'محمد قوره',
  goal: 'أخس 6 كيلو وأشد الجسم',
  sport: 'كمال أجسام',
  city: 'المنصورة',
  weight: 78.2,
  target: 72,
  streak: 12,
  sessionsThisWeek: 3,
  sessionsGoal: 4,
};

export const sports = ['الكل', 'كمال أجسام', 'لياقة وتخسيس', 'كروسفيت', 'ملاكمة', 'سباحة', 'تغذية'];

export interface Coach {
  id: string;
  name: string;
  title: string;
  rating: number;
  reviews: number;
  price: number;
  verified: boolean;
  tags: string[];
  distance: string;
  trainees: number;
  years: number;
  bio: string;
  certs: string[];
}

export const coaches: Coach[] = [
  {
    id: 'c1', name: 'أحمد سامي', title: 'مدرب كمال أجسام وتغذية', rating: 4.8, reviews: 126, price: 600, verified: true,
    tags: ['تضخيم', 'تنشيف', 'مبتدئين'], distance: '2.1 كم', trainees: 14, years: 6,
    bio: 'مدرب معتمد ISSA، متخصص في إعادة تشكيل الجسم وبرامج التضخيم للمبتدئين. بشتغل مع المتدرب خطوة بخطوة من أول أسبوع.',
    certs: ['ISSA Personal Trainer', 'دورة تغذية رياضية'],
  },
  {
    id: 'c2', name: 'سارة منصور', title: 'مدربة لياقة وتخسيس', rating: 4.9, reviews: 89, price: 750, verified: true,
    tags: ['تخسيس', 'سيدات', 'كارديو'], distance: '3.4 كم', trainees: 22, years: 4,
    bio: 'برامج تخسيس عملية تناسب الشغل والبيت، ومتابعة أسبوعية على الشات مع خطة أكل سهلة.',
    certs: ['NASM Certified', 'Nutrition Coach'],
  },
  {
    id: 'c3', name: 'كريم مصطفى', title: 'مدرب كروسفيت وقوة', rating: 4.6, reviews: 54, price: 500, verified: true,
    tags: ['كروسفيت', 'قوة', 'أداء'], distance: '1.2 كم', trainees: 9, years: 3,
    bio: 'تمارين وظيفية وقوة للاعبين والمبتدئين، مع اختبارات أداء كل شهر.',
    certs: ['CrossFit L2'],
  },
  {
    id: 'c4', name: 'يوسف الشريف', title: 'مدرب ملاكمة ولياقة قتالية', rating: 4.7, reviews: 41, price: 650, verified: false,
    tags: ['ملاكمة', 'لياقة', 'ناشئين'], distance: '5.0 كم', trainees: 7, years: 5,
    bio: 'تدريب ملاكمة للمبتدئين والناشئين، تركيز على التكنيك واللياقة القلبية.',
    certs: ['AIBA Level 1'],
  },
];

export const plans = [
  { id: 'p1', title: 'باقة التضخيم', duration: '3 شهور', price: 1200, popular: true, features: ['برنامج تمرين شهري', 'خطة أكل مفصلة', 'متابعة أسبوعية', 'شات مباشر'] },
  { id: 'p2', title: 'باقة التنشيف', duration: 'شهرين', price: 900, popular: false, features: ['برنامج كارديو + أوزان', 'خطة أكل منخفضة السعرات', 'قياسات كل أسبوعين'] },
  { id: 'p3', title: 'باقة المبتدئين', duration: 'شهر', price: 600, popular: false, features: ['برنامج من الصفر', 'شرح فيديو للتمارين', 'متابعة أسبوعية'] },
];

export const reviews = [
  { id: 'r1', name: 'محمود عبد الله', rating: 5, date: 'قبل 3 أيام', text: 'أحسن مدرب اتعاملت معاه، المتابعة يوم بيوم والبرنامج متظبط على وزني. زدت 4 كيلو في شهرين.' },
  { id: 'r2', name: 'يوسف الشريف', rating: 5, date: 'قبل أسبوع', text: 'مهتم بالتفاصيل وبيرد على الشات بسرعة. التمرين صعب بس النتيجة واضحة.' },
  { id: 'r3', name: 'كريم مصطفى', rating: 4, date: 'قبل أسبوعين', text: 'برنامج التنشيف ممتاز، بس كنت عايز خيارات أكل أكتر للشغل برة البيت.' },
];

export const todayWorkout = {
  day: 'يوم الصدر والكتف',
  week: 'الأسبوع 3 من 12',
  minutes: 45,
  done: 2,
  total: 5,
  exercises: [
    { id: 'e1', name: 'بنش برس بالبار', sets: '4 × 8-10', muscle: 'صدر', done: true },
    { id: 'e2', name: 'ضغط عالي بالدمبل', sets: '4 × 10-12', muscle: 'كتف', done: true },
    { id: 'e3', name: 'تفتيح بالكابل', sets: '3 × 12', muscle: 'صدر', done: false },
    { id: 'e4', name: 'رفرفة جانبية', sets: '3 × 15', muscle: 'كتف', done: false },
    { id: 'e5', name: 'تمرين بطن', sets: '3 × 20', muscle: 'بطن', done: false },
  ],
};

export const weightSeries = [82.4, 81.6, 80.9, 80.1, 79.4, 78.9, 78.2];
export const weekDone = [1, 0, 1, 1, 0, 1, 0];

export const subscriptions = [
  { id: 's1', coach: 'أحمد سامي', plan: 'باقة التضخيم', end: 'بعد 46 يوم', progress: 0.62, status: 'نشط' },
  { id: 's2', coach: 'سارة منصور', plan: 'باقة التنشيف', end: 'انتهى', progress: 1, status: 'منتهي' },
];

export const chats = [
  { id: 'c1', name: 'أحمد سامي', last: 'تمام يا محمود، قلل الوزن 10% في الضغط العالي', time: '10:06 ص', unread: 2 },
  { id: 'c2', name: 'سارة منصور', last: 'خطة الأكل الجديدة جاهزة، شوفها في البرنامج', time: 'امبارح', unread: 0 },
];

export const thread = [
  { id: 'm1', me: true, text: 'صباح الخير يا كابتن، عملت تمرين النهاردة كامل', time: '9:58 ص' },
  { id: 'm2', me: false, text: 'تمام يا محمد، إحساسك إيه في الكتف بعد التمرين؟', time: '10:02 ص' },
  { id: 'm3', me: true, text: 'شد بسيط بس مش وجع', time: '10:04 ص' },
  { id: 'm4', me: false, text: 'طبيعي أول أسبوع. قلل الوزن 10% في الضغط العالي وابعتلي فيديو للتكنيك.', time: '10:06 ص' },
  { id: 'm5', me: true, text: 'تمام يا كابتن، هصور الفيديو في تمرين بكرة', time: '10:09 ص' },
];

export const meals = [
  { id: 'm1', name: 'الفطار', kcal: 620, items: 'شوفان 80 جم · 3 بيضات · موز' },
  { id: 'm2', name: 'الغدا', kcal: 880, items: 'صدور فراخ 200 جم · رز 150 جم · سلطة' },
  { id: 'm3', name: 'سناك التمرين', kcal: 320, items: 'واي بروتين · تمر · مكسرات' },
  { id: 'm4', name: 'العشا', kcal: 540, items: 'تونة · بطاطس مسلوقة · خضار' },
];
