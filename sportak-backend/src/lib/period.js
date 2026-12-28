'use strict';

const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

/** Turn a plan period label ("شهر واحد", "3 شهور", "شهرين", "سنة") into days. */
function periodToDays(period) {
  const text = String(period || '')
    .replace(/[٠-٩]/g, (d) => AR_DIGITS[d])
    .toLowerCase();
  const explicit = text.match(/(\d+)\s*(يوم|يومًا|days?)/);
  if (explicit) return Math.max(1, Number(explicit[1]));

  if (/سن(ة|ه)|سنة|year/.test(text)) return 365;
  if (/نص\s*سن/.test(text)) return 180;

  const months = text.match(/(\d+)\s*شهر/);
  if (months) return Number(months[1]) * 30;

  if (/شهرين/.test(text)) return 60;
  if (/شهر/.test(text)) return 30;
  if (/اسبوع|أسبوع|week/.test(text)) {
    const weeks = text.match(/(\d+)\s*(اسبوع|أسبوع|week)/);
    return weeks ? Number(weeks[1]) * 7 : 7;
  }
  return 30;
}

/** Inclusive end date for a subscription that starts now. */
function subscriptionWindow(period, startDate = new Date()) {
  const days = periodToDays(period);
  const end = new Date(startDate.getTime() + days * 86_400_000);
  return { startDate, endDate: end, days };
}

module.exports = { periodToDays, subscriptionWindow };
