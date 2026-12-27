# Sportak PHP + MySQL Backend

باك إند متكامل لتطبيق **سبورتاك** مبني بـ **PHP 8.1+ (بدون مكتبات خارجية)** وقاعدة بيانات **MySQL / MariaDB** تُخزَّن على السيرفر.

## 1. إعداد قاعدة البيانات (MySQL / MariaDB)
1. افتح phpMyAdmin أو MySQL CLI.
2. نفّذ ملف الجداول:
   ```sql
   SOURCE database/schema.sql;
   ```
3. (اختياري) لإضافة كباتن وباقات وتمارين تجريبية:
   ```sql
   SOURCE database/seed.sql;
   ```
   - حساب متدرب تجريبي: `trainee@sportak.com` / `Password123!`
   - حساب كابتن تجريبي: `ahmed.captain@sportak.com` / `Password123!`

## 2. إعداد الاتصال بقاعدة البيانات
عدّل بيانات الاتصال في `config/config.php` أو مرر متغيرات البيئة:
- `DB_HOST` (افتراضي `127.0.0.1`)
- `DB_PORT` (افتراضي `3306`)
- `DB_NAME` (افتراضي `sportak_db`)
- `DB_USER` (افتراضي `root`)
- `DB_PASS` (افتراضي فارغ)
- `JWT_SECRET` (مفتاح التوقيع للجلسات)

## 3. تشغيل السيرفر محلياً أو على استضافة
- **تشغيل سريع عبر PHP Built-in Server:**
  ```bash
  cd sportak-backend
  php -S 0.0.0.0:8000 index.php
  ```
- **على XAMPP / Laragon / cPanel (Apache):**
  ضع مجلد `sportak-backend` داخل `htdocs` أو `public_html` — ملف `.htaccess` مرفق وجاهز لتحويل جميع الطلبات إلى `index.php`.

## 4. ربط تطبيق Expo بالباك إند
في ملف `sportak-design/.env` أضف رابط السيرفر:
```env
EXPO_PUBLIC_API_URL=http://localhost:8000
```
(أو رابط الدومين الفعلي مثل `https://api.yourdomain.com`).
