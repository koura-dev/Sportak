'use strict';

/**
 * Demo data so both apps have something to show on first run.
 *
 *   npm run seed            # seeds an empty database
 *   npm run seed -- --force # wipes the demo rows and reseeds
 *
 * Every demo account uses the same password: SEED_PASSWORD, which must be set before seeding.
 */

const { pool, transaction } = require('./pool');
const { hashPassword } = require('../auth/passwords');
const config = require('../config');

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000);
const daysAhead = (n) => new Date(Date.now() + n * 86_400_000);
const atHour = (dayOffset, hour, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const CAPTAINS = [
  {
    name: 'أحمد سامي', phone: '01000000001', email: 'ahmed@sportak.app', city: 'المنصورة',
    sport: 'كمال أجسام', verified: true,
    profile: {
      title: 'مدرب كمال أجسام وتغذية', category: 'كمال أجسام', experience_years: 6,
      tags: ['تضخيم', 'تنشيف', 'مبتدئين'],
      bio: 'مدرب معتمد ISSA، متخصص في إعادة تشكيل الجسم وبرامج التضخيم للمبتدئين. بشتغل مع المتدرب خطوة بخطوة من أول أسبوع.',
      achievements: 'أكثر من 120 متدرب، و3 مراكز أولى في بطولات محلية.',
    },
  },
  {
    name: 'سارة منصور', phone: '01000000007', email: 'sara@sportak.app', city: 'القاهرة',
    sport: 'لياقة وتخسيس', verified: true,
    profile: {
      title: 'مدربة لياقة وتخسيس', category: 'لياقة وتخسيس', experience_years: 4,
      tags: ['تخسيس', 'سيدات', 'كارديو'],
      bio: 'برامج تخسيس عملية تناسب الشغل والبيت، ومتابعة أسبوعية على الشات مع خطة أكل سهلة.',
      achievements: 'أكثر من 80 متدربة حققوا هدف الوزن.',
    },
  },
  {
    name: 'كريم مصطفى', phone: '01000000008', email: 'karim@sportak.app', city: 'طنطا',
    sport: 'كروسفيت', verified: true,
    profile: {
      title: 'مدرب كروسفيت وقوة', category: 'كروسفيت', experience_years: 3,
      tags: ['كروسفيت', 'قوة', 'أداء'],
      bio: 'تمارين وظيفية وقوة للاعبين والمبتدئين، مع اختبارات أداء كل شهر.',
      achievements: 'مدرب CrossFit L2.',
    },
  },
  {
    name: 'يوسف الشريف', phone: '01000000009', email: 'youssef@sportak.app', city: 'المنصورة',
    sport: 'ملاكمة', verified: false,
    profile: {
      title: 'مدرب ملاكمة ولياقة قتالية', category: 'ملاكمة', experience_years: 5,
      tags: ['ملاكمة', 'لياقة', 'ناشئين'],
      bio: 'تدريب ملاكمة للمبتدئين والناشئين، تركيز على التكنيك واللياقة القلبية.',
      achievements: 'AIBA Level 1.',
    },
  },
];

const TRAINEES = [
  { name: 'محمود عبد الله', phone: '01000000002', email: 'mahmoud@sportak.app', goal: 'أخس 6 كيلو وأشد الجسم', sport: 'كمال أجسام', city: 'المنصورة', level: 'متوسط', age: 23 },
  { name: 'زياد فتحي', phone: '01000000003', email: 'ziad@sportak.app', goal: 'أبدأ من الصفر', sport: 'كمال أجسام', city: 'المنصورة', level: 'مبتدئ', age: 19 },
  { name: 'حسام الدين', phone: '01000000004', email: 'hossam@sportak.app', goal: 'أزود وزن 8 كيلو', sport: 'كمال أجسام', city: 'طلخا', level: 'مبتدئ', age: 21 },
  { name: 'عمر حسن', phone: '01000000005', email: 'omar@sportak.app', goal: 'لياقة عامة', sport: 'لياقة وتخسيس', city: 'القاهرة', level: 'متوسط', age: 34 },
  { name: 'سيف إبراهيم', phone: '01000000006', email: 'saif@sportak.app', goal: 'تنشيف قبل الصيف', sport: 'كمال أجسام', city: 'المنصورة', level: 'متقدم', age: 27 },
];

async function isSeeded(client) {
  const { rows } = await client.query("SELECT COUNT(*)::int AS n FROM users WHERE email LIKE '%@sportak.app'");
  return rows[0].n > 0;
}

async function wipeDemo(client) {
  await client.query("DELETE FROM users WHERE email LIKE '%@sportak.app'");
}

async function seed() {
  const force = process.argv.includes('--force');
  if (!config.seedPassword) {
    throw new Error(
      'SEED_PASSWORD is required to seed demo accounts. Set it in the environment and run the seed again.'
    );
  }
  const passwordHash = await hashPassword(config.seedPassword);

  const summary = await transaction(async (client) => {
    if (await isSeeded(client)) {
      if (!force) {
        return { skipped: true };
      }
      await wipeDemo(client);
    }

    const insertUser = async (row) => {
      const { rows } = await client.query(
        `INSERT INTO users (role, name, phone, email, password_hash, sport, city, goal, level, age, verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
        [
          row.role, row.name, row.phone, row.email, passwordHash,
          row.sport || null, row.city || null, row.goal || null, row.level || null, row.age || null,
          Boolean(row.verified),
        ]
      );
      return rows[0].id;
    };

    /* ------------------------------------------------------------ captains */
    const captainIds = [];
    for (const captain of CAPTAINS) {
      const id = await insertUser({ ...captain, role: 'captain' });
      captainIds.push(id);
      await client.query(
        `INSERT INTO captain_profiles
           (user_id, title, bio, category, tags, experience_years, achievements)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          id, captain.profile.title, captain.profile.bio, captain.profile.category,
          captain.profile.tags, captain.profile.experience_years, captain.profile.achievements,
        ]
      );
    }

    const [ahmed, sara, karim] = captainIds;

    /* ------------------------------------------------------------ packages */
    const planRows = [
      [ahmed, 'باقة التضخيم', 'برنامج تمرين شهري + خطة أكل + متابعة أسبوعية', 1200, '3 شهور', true, ['برنامج تمرين شهري', 'خطة أكل مفصلة', 'متابعة أسبوعية', 'شات مباشر']],
      [ahmed, 'باقة التنشيف', 'كارديو وأوزان مع خطة أكل منخفضة السعرات', 900, 'شهرين', false, ['برنامج كارديو + أوزان', 'خطة أكل منخفضة السعرات', 'قياسات كل أسبوعين']],
      [ahmed, 'باقة المبتدئين', 'من الصفر لآخر الشهر بشرح فيديو لكل تمرين', 600, 'شهر واحد', false, ['برنامج من الصفر', 'شرح فيديو للتمارين', 'متابعة أسبوعية']],
      [sara, 'باقة التخسيس', 'برنامج تخسيس مع متابعة يومية على الشات', 750, 'شهر واحد', true, ['برنامج تخسيس', 'خطة أكل', 'متابعة يومية']],
      [sara, 'باقة 3 شهور', 'الأوفر — 3 شهور متابعة كاملة', 1800, '3 شهور', false, ['كل حاجة في باقة الشهر', 'قياسات شهرية', 'مكالمة أسبوعية']],
      [karim, 'باقة الكروسفيت', 'تمارين وظيفية 4 أيام في الأسبوع', 500, 'شهر واحد', true, ['برنامج كروسفيت', 'اختبار أداء شهري']],
      [karim, 'باقة القوة', 'برنامج قوة 5×5 مع متابعة', 1100, 'شهرين', false, ['برنامج قوة', 'متابعة أسبوعية']],
    ];

    const planIds = {};
    for (const [captainId, name, description, price, period, popular, features] of planRows) {
      const { rows } = await client.query(
        `INSERT INTO plans (captain_id, name, description, price, period, popular, features)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [captainId, name, description, price, period, popular, features]
      );
      planIds[name] = rows[0].id;
    }

    /* ------------------------------------------------------------ trainees */
    const traineeIds = [];
    for (const trainee of TRAINEES) {
      traineeIds.push(await insertUser({ ...trainee, role: 'trainee', verified: true }));
    }
    const [mahmoud, ziad, hossam, omar, saif] = traineeIds;

    /* ------------------------------------------------------- subscriptions */
    const subscribe = async (traineeId, captainId, planName, status, monthsAgo, price) => {
      const start = monthsAgo === 0 ? daysAgo(3) : daysAgo(monthsAgo * 30);
      const end = new Date(start.getTime() + (monthsAgo === 0 ? 30 : monthsAgo * 30) * 86_400_000);
      const { rows } = await client.query(
        `INSERT INTO subscriptions
           (trainee_id, captain_id, plan_id, status, price, period, start_date, end_date, payment_method)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [traineeId, captainId, planIds[planName], status, price, 'شهر واحد', start, end, 'vodafone_cash']
      );
      return rows[0].id;
    };

    const subMahmoud = await subscribe(mahmoud, ahmed, 'باقة التضخيم', 'active', 0, 1200);
    const subHossam = await subscribe(hossam, ahmed, 'باقة المبتدئين', 'active', 1, 600);
    const subSaif = await subscribe(saif, ahmed, 'باقة التنشيف', 'active', 2, 900);
    await subscribe(ziad, ahmed, 'باقة المبتدئين', 'pending', 0, 600);
    await subscribe(omar, sara, 'باقة التخسيس', 'active', 0, 750);

    for (const [subId, traineeId, captainId, amount] of [
      [subMahmoud, mahmoud, ahmed, 1200],
      [subHossam, hossam, ahmed, 600],
      [subSaif, saif, ahmed, 900],
    ]) {
      await client.query(
        `INSERT INTO payments (subscription_id, trainee_id, captain_id, amount, method, status, verified_at)
         VALUES ($1, $2, $3, $4, 'vodafone_cash', 'verified', now())`,
        [subId, traineeId, captainId, amount]
      );
    }

    /* -------------------------------------------------------------- sessions */
    for (const [traineeId, dayOffset, hour, title, status] of [
      [mahmoud, 0, 18, 'تمرين صدر وكتف', 'scheduled'],
      [hossam, 0, 20, 'تمرين ظهر وباي', 'scheduled'],
      [saif, 1, 17, 'كارديو وتنشيف', 'scheduled'],
      [mahmoud, -2, 18, 'تمرين رجل', 'completed'],
    ]) {
      await client.query(
        `INSERT INTO sessions (captain_id, trainee_id, title, scheduled_at, duration_minutes, status)
         VALUES ($1, $2, $3, $4, 60, $5)`,
        [ahmed, traineeId, title, atHour(dayOffset, hour), status]
      );
    }

    /* -------------------------------------------------------------- programs */
    const { rows: programRows } = await client.query(
      `INSERT INTO programs (captain_id, trainee_id, name, description)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [ahmed, mahmoud, 'برنامج محمود — تضخيم 12 أسبوع', '3 أيام تمرين في الأسبوع مع تقدم أسبوعي في الأوزان']
    );
    const programId = programRows[0].id;

    const exerciseLibrary = [
      ['بنش برس بالبار', 'صدر', 'بار'],
      ['ضغط عالي بالدمبل', 'كتف', 'دمبل'],
      ['سكوات بالبار', 'رجل', 'بار'],
      ['سحب أمامي', 'ظهر', 'جهاز'],
      ['بايسبس بالبار', 'باي', 'بار'],
      ['ترايسبس كابل', 'تراي', 'كابل'],
      ['رفعة أرضية', 'ظهر', 'بار'],
      ['كارديو مشي سريع', 'كارديو', 'مشاية'],
    ];
    const exerciseIds = {};
    for (const [name, muscle, equipment] of exerciseLibrary) {
      const { rows } = await client.query(
        `INSERT INTO exercises (name, muscle_group, equipment) VALUES ($1, $2, $3) RETURNING id`,
        [name, muscle, equipment]
      );
      exerciseIds[name] = rows[0].id;
    }

    const dayPlans = [
      ['sat', 'السبت', 'صدر وكتف', [['بنش برس بالبار', '4', 10], ['ضغط عالي بالدمبل', '4', 12], ['ترايسبس كابل', '3', 15]]],
      ['mon', 'الاتنين', 'ظهر وباي', [['سحب أمامي', '4', 10], ['رفعة أرضية', '3', 8], ['بايسبس بالبار', '3', 12]]],
      ['wed', 'الأربع', 'رجل وكارديو', [['سكوات بالبار', '4', 10], ['كارديو مشي سريع', '1', 30]]],
    ];

    for (const [index, [dayKey, name, title, exercises]] of dayPlans.entries()) {
      const { rows: dayRows } = await client.query(
        `INSERT INTO workout_days (program_id, day_key, name, workout_title, day_order)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [programId, dayKey, name, title, index]
      );
      for (const [order, [exerciseName, sets, reps]] of exercises.entries()) {
        await client.query(
          `INSERT INTO program_exercises (workout_day_id, exercise_id, sets, reps, rest_seconds, order_index, completed)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [dayRows[0].id, exerciseIds[exerciseName], sets, reps, 90, order, order === 0]
        );
      }
    }

    /* ------------------------------------------------------------ meal plan */
    const { rows: mealPlanRows } = await client.query(
      `INSERT INTO meal_plans (captain_id, trainee_id, title, description)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [ahmed, mahmoud, 'خطة أكل محمود — 2600 كالوري', 'بروتين عالي، 5 وجبات في اليوم']
    );
    for (const [day, type, title, calories, protein] of [
      ['السبت', 'فطار', 'شوفان باللبن والموز', 520, 24],
      ['السبت', 'غدا', 'فراخ مشوية + رز + سلطة', 780, 55],
      ['السبت', 'عشا', 'جبنة قريش + خبز بلدي', 430, 35],
      ['الحد', 'فطار', 'بيض مسلوق + توست', 480, 28],
      ['الحد', 'غدا', 'لحمة مشوية + بطاطس', 820, 58],
    ]) {
      await client.query(
        `INSERT INTO meals (meal_plan_id, day_name, meal_type, title, calories, protein, carbs, fats)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [mealPlanRows[0].id, day, type, title, calories, protein, 40, 15]
      );
    }

    /* ---------------------------------------------------------- measurements */
    const weights = [84.6, 84.1, 83.4, 82.8, 82.0, 81.4, 80.9];
    for (const [index, weight] of weights.entries()) {
      await client.query(
        `INSERT INTO measurements (trainee_id, weight, body_fat, chest, waist, arms, logged_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [mahmoud, weight, 22 - index * 0.4, 104, 88 - index * 0.6, 34 + index * 0.2, daysAgo((weights.length - index) * 7)]
      );
    }

    /* --------------------------------------------------------------- reviews */
    for (const [traineeId, rating, comment, ago] of [
      [mahmoud, 5, 'أحسن مدرب اتعاملت معاه، المتابعة يوم بيوم والبرنامج متظبط على وزني.', 3],
      [hossam, 5, 'مهتم بالتفاصيل وبيرد على الشات بسرعة. التمرين صعب بس النتيجة واضحة.', 9],
      [saif, 4, 'برنامج التنشيف ممتاز، بس كنت عايز خيارات أكل أكتر للشغل برة البيت.', 16],
    ]) {
      await client.query(
        `INSERT INTO reviews (captain_id, trainee_id, rating, comment, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [ahmed, traineeId, rating, comment, daysAgo(ago)]
      );
    }

    /* ------------------------------------------------------------------ chat */
    const [userA, userB] = [ahmed, mahmoud].sort();
    const { rows: convoRows } = await client.query(
      `INSERT INTO conversations (user_a, user_b, last_message, last_message_at)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [userA, userB, 'تمام يا كابتن، هبعتلك صور القياس بكرة الصبح', daysAgo(0)]
    );
    const conversationId = convoRows[0].id;

    const thread = [
      [mahmoud, 'صباح الخير يا كابتن، عملت تمرين النهاردة كامل', 0, 9, 58],
      [ahmed, 'تمام يا محمود، إحساسك إيه في الكتف بعد التمرين؟', 0, 10, 2],
      [mahmoud, 'شد بسيط بس مش وجع', 0, 10, 4],
      [ahmed, 'طبيعي أول أسبوع. قلل الوزن 10% في الضغط العالي وابعتلي فيديو للتكنيك.', 0, 10, 6],
      [mahmoud, 'تمام، هصور الفيديو في تمرين بكرة', 0, 10, 9],
      [ahmed, 'وكمان زود البروتين 20 جرام، ضفتلك خيار في خطة الأكل.', 0, 10, 12],
      [mahmoud, 'تمام يا كابتن، هبعتلك صور القياس بكرة الصبح', 0, 10, 42],
    ];
    for (const [senderId, text, dayOffset, hour, minute] of thread) {
      await client.query(
        `INSERT INTO messages (conversation_id, sender_id, text, created_at, read_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [conversationId, senderId, text, atHour(dayOffset, hour, minute), senderId === mahmoud ? daysAgo(0) : null]
      );
    }

    /* ------------------------------------------------------- favorites etc. */
    await client.query('INSERT INTO favorites (trainee_id, captain_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
      mahmoud, sara,
    ]);
    await client.query(
      `INSERT INTO notifications (user_id, title, body, type) VALUES
         ($1, 'طلب اشتراك جديد', 'زياد فتحي طلب باقة المبتدئين', 'subscription'),
         ($1, 'تقييم جديد', 'وصلك تقييم 5 نجوم من محمود عبد الله', 'review')`,
      [ahmed]
    );

    return {
      skipped: false,
      captains: captainIds.length,
      trainees: traineeIds.length,
      plans: planRows.length,
    };
  });

  if (summary.skipped) {
    console.log('[seed] demo data already present — nothing to do (use --force to reseed)');
  } else {
    console.log(
      `[seed] done — ${summary.captains} captains, ${summary.trainees} trainees, ${summary.plans} packages`
    );
    console.log('[seed] demo logins use the SEED_PASSWORD you set.');
    console.log('  captain : 01000000001  / ahmed@sportak.app');
    console.log('  trainee : 01000000002  / mahmoud@sportak.app');
  }
  return summary;
}

if (require.main === module) {
  seed()
    .then(() => pool.end())
    .catch(async (err) => {
      console.error('[seed] failed:', err.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { seed };
