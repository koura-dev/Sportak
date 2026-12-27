<?php

function handle_misc_routes(string $method, string $path): bool
{
    $pdo = Database::getConnection();
    $config = require __DIR__ . '/../config/config.php';

    // GET /notifications
    if ($method === 'GET' && $path === '/notifications') {
        $user = require_auth();
        $stmt = $pdo->prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50');
        $stmt->execute([$user['id']]);
        $list = [];
        while ($n = $stmt->fetch()) {
            $list[] = [
                'id'        => $n['id'],
                'title'     => $n['title'],
                'body'      => $n['body'],
                'type'      => $n['type'],
                'read'      => (bool)$n['read'],
                'createdAt' => $n['created_at'],
            ];
        }
        json_response($list);
    }

    // POST /notifications/{id}/read
    if ($method === 'POST' && preg_match('#^/notifications/([^/]+)/read$#', $path, $m)) {
        $user = require_auth();
        $pdo->prepare('UPDATE notifications SET `read` = 1 WHERE id = ? AND user_id = ?')->execute([$m[1], $user['id']]);
        json_response(['ok' => true]);
    }

    // POST /notifications/read-all
    if ($method === 'POST' && $path === '/notifications/read-all') {
        $user = require_auth();
        $pdo->prepare('UPDATE notifications SET `read` = 1 WHERE user_id = ?')->execute([$user['id']]);
        json_response(['ok' => true]);
    }

    // GET /settings
    if ($method === 'GET' && $path === '/settings') {
        $user = require_auth();
        $stmt = $pdo->prepare('SELECT * FROM user_settings WHERE user_id = ? LIMIT 1');
        $stmt->execute([$user['id']]);
        $s = $stmt->fetch();
        json_response([
            'pushNotifications' => (bool)($s['push_notifications'] ?? true),
            'workoutReminders'  => (bool)($s['workout_reminders'] ?? true),
            'chatNotifications' => (bool)($s['chat_notifications'] ?? true),
            'language'          => $s['language'] ?? 'ar',
        ]);
    }

    // PUT /settings
    if ($method === 'PUT' && $path === '/settings') {
        $user = require_auth();
        $body = get_json_body();
        $push = isset($body['pushNotifications']) ? (int)(bool)$body['pushNotifications'] : 1;
        $workout = isset($body['workoutReminders']) ? (int)(bool)$body['workoutReminders'] : 1;
        $chat = isset($body['chatNotifications']) ? (int)(bool)$body['chatNotifications'] : 1;
        $lang = ($body['language'] ?? 'ar') === 'en' ? 'en' : 'ar';

        $pdo->prepare(
            'INSERT INTO user_settings (user_id, push_notifications, workout_reminders, chat_notifications, language)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               push_notifications = VALUES(push_notifications),
               workout_reminders = VALUES(workout_reminders),
               chat_notifications = VALUES(chat_notifications),
               language = VALUES(language)'
        )->execute([$user['id'], $push, $workout, $chat, $lang]);

        json_response([
            'pushNotifications' => (bool)$push,
            'workoutReminders'  => (bool)$workout,
            'chatNotifications' => (bool)$chat,
            'language'          => $lang,
        ]);
    }

    // POST /support/report
    if ($method === 'POST' && $path === '/support/report') {
        $user = require_auth();
        $body = get_json_body();
        $category = trim((string)($body['category'] ?? 'مشكلة تقنية'));
        $subject = trim((string)($body['subject'] ?? ''));
        $description = trim((string)($body['description'] ?? ''));
        $images = is_array($body['images'] ?? null) ? $body['images'] : [];

        if ($subject === '' || $description === '') {
            json_error('يرجى إدخال عنوان وتفاصيل البلاغ', 422);
        }

        $id = uuid_v4();
        $pdo->prepare(
            'INSERT INTO issue_reports (id, user_id, category, subject, description, images) VALUES (?, ?, ?, ?, ?, ?)'
        )->execute([$id, $user['id'], $category, $subject, $description, json_encode($images)]);

        json_response(['id' => $id, 'ok' => true], 201);
    }

    // POST /uploads (Upload receipt or certificate image to server disk)
    if ($method === 'POST' && $path === '/uploads') {
        $user = require_auth();
        if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            json_error('لم يتم استلام الملف بشكل صحيح', 422);
        }

        $file = $_FILES['file'];
        if ($file['size'] > $config['uploads']['max_bytes']) {
            json_error('الحد الأقصى لحجم الصورة هو 5 ميجابايت', 422);
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']);
        $allowed = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ];
        if (!isset($allowed[$mime])) {
            json_error('صيغة الصورة غير مدعومة (JPG / PNG / WEBP فقط)', 422);
        }

        $ext = $allowed[$mime];
        $folder = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($_POST['folder'] ?? 'general'));
        $targetDir = $config['uploads']['dir'] . '/' . $folder . '/' . $user['id'];
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $filename = time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $targetPath = $targetDir . '/' . $filename;
        if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
            json_error('فشل حفظ الملف على الخادم', 500);
        }

        $publicPath = '/uploads/' . $folder . '/' . $user['id'] . '/' . $filename;
        json_response(['path' => $publicPath], 201);
    }

    return false;
}
