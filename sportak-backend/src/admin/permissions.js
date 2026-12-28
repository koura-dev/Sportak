'use strict';

/**
 * The permission catalogue. Every admin endpoint names one of these keys, and a
 * role is nothing more than a named set of them. `*` is the owner wildcard.
 */
const GROUPS = [
  { key: 'dashboard', ar: 'الرئيسية', en: 'Dashboard',
    items: [{ key: 'dashboard.view', ar: 'عرض لوحة المعلومات', en: 'View dashboard' }] },
  { key: 'trainees', ar: 'المتدربين', en: 'Trainees',
    items: [
      { key: 'trainees.view', ar: 'عرض المتدربين', en: 'View trainees' },
      { key: 'trainees.manage', ar: 'تعديل وحظر المتدربين', en: 'Edit and suspend trainees' },
    ] },
  { key: 'captains', ar: 'الكباتن', en: 'Captains',
    items: [
      { key: 'captains.view', ar: 'عرض الكباتن', en: 'View captains' },
      { key: 'captains.manage', ar: 'تعديل بيانات الكباتن', en: 'Edit captains' },
      { key: 'captains.verify', ar: 'اعتماد أو رفض الكباتن والشهادات', en: 'Approve or reject captains and certificates' },
    ] },
  { key: 'catalog', ar: 'الرياضات والتخصصات', en: 'Sports and specialisations',
    items: [{ key: 'catalog.manage', ar: 'إدارة الرياضات والتخصصات', en: 'Manage sports and specialisations' }] },
  { key: 'plans', ar: 'الباقات', en: 'Packages',
    items: [
      { key: 'plans.view', ar: 'عرض الباقات', en: 'View packages' },
      { key: 'plans.manage', ar: 'تعديل الباقات', en: 'Manage packages' },
    ] },
  { key: 'subscriptions', ar: 'الاشتراكات', en: 'Subscriptions',
    items: [
      { key: 'subscriptions.view', ar: 'عرض الاشتراكات', en: 'View subscriptions' },
      { key: 'subscriptions.manage', ar: 'تعديل الاشتراكات', en: 'Manage subscriptions' },
    ] },
  { key: 'payments', ar: 'المدفوعات', en: 'Payments',
    items: [
      { key: 'payments.view', ar: 'عرض المدفوعات والإيصالات', en: 'View payments and receipts' },
      { key: 'payments.review', ar: 'تأكيد أو رفض المدفوعات', en: 'Confirm or reject payments' },
    ] },
  { key: 'bookings', ar: 'الحجوزات', en: 'Bookings',
    items: [
      { key: 'bookings.view', ar: 'عرض الحجوزات والمواعيد', en: 'View bookings and availability' },
      { key: 'bookings.manage', ar: 'تعديل الحجوزات والمواعيد', en: 'Manage bookings and availability' },
    ] },
  { key: 'mealplans', ar: 'البرامج الغذائية', en: 'Meal plans',
    items: [
      { key: 'mealplans.view', ar: 'عرض البرامج الغذائية', en: 'View meal plans' },
      { key: 'mealplans.manage', ar: 'إنشاء وتعديل البرامج الغذائية', en: 'Create and edit meal plans' },
    ] },
  { key: 'complaints', ar: 'الشكاوى', en: 'Complaints',
    items: [
      { key: 'complaints.view', ar: 'عرض الشكاوى', en: 'View complaints' },
      { key: 'complaints.manage', ar: 'الرد على الشكاوى وإغلاقها', en: 'Reply to and close complaints' },
    ] },
  { key: 'reports', ar: 'البلاغات', en: 'Reports',
    items: [
      { key: 'reports.view', ar: 'عرض البلاغات', en: 'View reports' },
      { key: 'reports.manage', ar: 'معالجة البلاغات', en: 'Resolve reports' },
    ] },
  { key: 'reviews', ar: 'التقييمات', en: 'Reviews',
    items: [
      { key: 'reviews.view', ar: 'عرض التقييمات', en: 'View reviews' },
      { key: 'reviews.moderate', ar: 'إخفاء أو إظهار التقييمات', en: 'Hide or publish reviews' },
    ] },
  { key: 'notifications', ar: 'الإشعارات', en: 'Notifications',
    items: [{ key: 'notifications.send', ar: 'إرسال إشعارات', en: 'Send notifications' }] },
  { key: 'content', ar: 'المحتوى', en: 'Content',
    items: [{ key: 'content.manage', ar: 'إدارة صفحات المحتوى', en: 'Manage content pages' }] },
  { key: 'staff', ar: 'الموظفين', en: 'Staff',
    items: [{ key: 'staff.manage', ar: 'إدارة الموظفين والأدوار', en: 'Manage staff and roles' }] },
  { key: 'stats', ar: 'الإحصائيات', en: 'Statistics',
    items: [{ key: 'stats.view', ar: 'عرض الإحصائيات والتقارير', en: 'View statistics and reports' }] },
  { key: 'settings', ar: 'الإعدادات', en: 'Settings',
    items: [{ key: 'settings.manage', ar: 'إدارة إعدادات المنصة', en: 'Manage platform settings' }] },
  { key: 'audit', ar: 'سجل النشاط', en: 'Activity log',
    items: [{ key: 'audit.view', ar: 'عرض سجل النشاطات', en: 'View the activity log' }] },
];

const ALL_KEYS = GROUPS.flatMap((g) => g.items.map((i) => i.key));

/** True when the role's permission list covers `permission`. */
function allows(permissions, permission) {
  if (!Array.isArray(permissions)) return false;
  return permissions.includes('*') || permissions.includes(permission);
}

/** Keep only known keys, de-duplicated, in catalogue order. */
function normalisePermissions(input) {
  const wanted = new Set(Array.isArray(input) ? input : []);
  if (wanted.has('*')) return ['*'];
  return ALL_KEYS.filter((key) => wanted.has(key));
}

module.exports = { GROUPS, ALL_KEYS, allows, normalisePermissions };
