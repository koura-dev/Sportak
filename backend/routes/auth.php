<?php

function handle_auth_routes(string $method, string $path): bool
{
    $pdo = Database::getConnection();

    // POST /auth/signup
    if ($method === 'POST' && $path === '/auth/signup') {
        $body = get_json_body();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        $role = ($body['role'] ?? 'trainee') === 'captain' ? 'captain' : 'trainee';
        $name = trim((string)($body['name'] ?? ($role === 'captain' ? 'كابتن جديد' : 'متدرب جديد')));
        $phone = isset($body['phone']) ? trim((string)$body['phone']) : null;
        $sport = isset($body['sport']) ? trim((string)$body['sport']) : null;
        $level = isset($body['level']) ? trim((string)$body['level']) : null;
        $goal = isset($body['goal']) ? trim((string)$body['goal']) : null;
        $age = isset($body['age']) && is_numeric($body['age']) ? (int)$body['age'] : null;

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            json_error('البريد الإلكتروني غير صالح', 422, ['fields' => ['email' => 'البريد الإلكتروني غير صالح']]);
        }
        if (strlen($password) < 8) {
            json_error('كلمة المرور يجب ألا تقل عن 8 أحرف', 422, ['fields' => ['password' => 'كلمة المرور يجب ألا تقل عن 8 أحرف']]);
        }

        $check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $check->execute([$email]);
        if ($check->fetch()) {
            json_error('هذا البريد الإلكتروني مسجل بالفعل', 422, ['fields' => ['email' => 'هذا البريد الإلكتروني مسجل بالفعل']]);
        }

        $id = uuid_v4();
        $hash = password_hash($password, PASSWORD_BCRYPT);

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO users (id, email, password_hash, role, name, phone, verified, sport, level, goal, age)
                 VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)'
            );
            $stmt->execute([$id, $email, $hash, $role, $name, $phone, $sport, $level, $goal, $age]);

            if ($role === 'captain') {
                $exp = trim((string)($body['experienceYears'] ?? '0'));
                $sports = is_array($body['sports'] ?? null) ? $body['sports'] : [];
                $category = $sports[0] ?? 'فتنس';
                $capStmt = $pdo->prepare(
                    'INSERT INTO captains (id, title, bio, category, tags, experience_years)
                     VALUES (?, ?, ?, ?, ?, ?)'
                );
                $capStmt->execute([
                    $id,
                    trim((string)($body['title'] ?? 'مدرب رياضي')),
                    trim((string)($body['bio'] ?? '')),
                    $category,
                    json_encode($sports, JSON_UNESCAPED_UNICODE),
                    $exp,
                ]);
            }

            $pdo->prepare('INSERT IGNORE INTO user_settings (user_id) VALUES (?)')->execute([$id]);
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            json_error('فشل إنشاء الحساب: ' . $e->getMessage(), 500);
        }

        $token = jwt_encode(['sub' => $id, 'role' => $role, 'email' => $email]);
        json_response([
            'token'    => $token,
            'role'     => $role,
            'verified' => false,
            'user'     => [
                'id'       => $id,
                'email'    => $email,
                'role'     => $role,
                'name'     => $name,
                'verified' => false,
            ],
        ], 201);
    }

    // POST /auth/login
    if ($method === 'POST' && $path === '/auth/login') {
        $body = get_json_body();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
            json_error('البريد الإلكتروني أو كلمة المرور غير صحيحة', 422);
        }

        $stmt = $pdo->prepare('SELECT id, email, password_hash, role, name, phone, verified FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            json_error('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401);
        }

        $token = jwt_encode(['sub' => $user['id'], 'role' => $user['role'], 'email' => $user['email']]);
        json_response([
            'token'    => $token,
            'role'     => $user['role'],
            'verified' => (bool)$user['verified'],
            'user'     => [
                'id'       => $user['id'],
                'email'    => $user['email'],
                'role'     => $user['role'],
                'name'     => $user['name'],
                'phone'    => $user['phone'],
                'verified' => (bool)$user['verified'],
            ],
        ]);
    }

    // POST /auth/logout
    if ($method === 'POST' && $path === '/auth/logout') {
        json_response(['ok' => true]);
    }

    // GET /auth/session
    if ($method === 'GET' && $path === '/auth/session') {
        $user = optional_auth();
        if (!$user) {
            json_response([
                'isAuthenticated' => false,
                'role'            => 'trainee',
                'verified'        => false,
            ]);
        }
        json_response([
            'isAuthenticated' => true,
            'role'            => $user['role'],
            'verified'        => (bool)$user['verified'],
            'email'           => $user['email'],
        ]);
    }

    // POST /auth/reset-password
    if ($method === 'POST' && $path === '/auth/reset-password') {
        $body = get_json_body();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            json_error('البريد الإلكتروني غير صالح', 422);
        }
        // In production, send email with token; return success to prevent enumeration
        json_response(['ok' => true, 'message' => 'تم إرسال تعليمات إعادة تعيين كلمة المرور']);
    }

    // POST /auth/trainee-signup
    if ($method === 'POST' && $path === '/auth/trainee-signup') {
        $user = require_auth();
        $body = get_json_body();
        $name = trim((string)($body['name'] ?? $user['name']));
        $sport = isset($body['sport']) ? trim((string)$body['sport']) : $user['sport'];
        $level = isset($body['level']) ? trim((string)$body['level']) : $user['level'];
        $goal = isset($body['goal']) ? trim((string)$body['goal']) : $user['goal'];
        $age = isset($body['age']) && is_numeric($body['age']) ? (int)$body['age'] : $user['age'];

        $stmt = $pdo->prepare('UPDATE users SET name = ?, sport = ?, level = ?, goal = ?, age = ? WHERE id = ?');
        $stmt->execute([$name, $sport, $level, $goal, $age, $user['id']]);

        $updated = $pdo->prepare('SELECT id, name, phone, email, verified, avatar_url, sport, level, goal, age, created_at FROM users WHERE id = ?');
        $updated->execute([$user['id']]);
        $row = $updated->fetch();

        json_response([
            'id'        => $row['id'],
            'name'      => $row['name'],
            'phone'     => $row['phone'] ?? '',
            'email'     => $row['email'] ?? '',
            'verified'  => (bool)$row['verified'],
            'avatarUrl' => $row['avatar_url'],
            'sport'     => $row['sport'],
            'level'     => $row['level'],
            'goal'      => $row['goal'],
            'age'       => $row['age'] !== null ? (int)$row['age'] : null,
            'createdAt' => $row['created_at'],
        ]);
    }

    // POST /auth/captain-basic
    if ($method === 'POST' && $path === '/auth/captain-basic') {
        $user = require_auth();
        $body = get_json_body();
        $name = trim((string)($body['name'] ?? $user['name']));
        $exp = trim((string)($body['experienceYears'] ?? '0'));
        $sports = is_array($body['sports'] ?? null) ? $body['sports'] : [];
        $category = $sports[0] ?? 'فتنس';

        $pdo->prepare('UPDATE users SET role = "captain", name = ? WHERE id = ?')->execute([$name, $user['id']]);
        $pdo->prepare(
            'INSERT INTO captains (id, category, tags, experience_years)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE category = VALUES(category), tags = VALUES(tags), experience_years = VALUES(experience_years)'
        )->execute([$user['id'], $category, json_encode($sports, JSON_UNESCAPED_UNICODE), $exp]);

        json_response(['ok' => true]);
    }

    // POST /auth/captain-profile
    if ($method === 'POST' && $path === '/auth/captain-profile') {
        $user = require_auth();
        $body = get_json_body();
        $bio = trim((string)($body['bio'] ?? ''));
        $achievements = trim((string)($body['achievements'] ?? ''));
        $title = trim((string)($body['title'] ?? ''));

        $pdo->prepare(
            'UPDATE captains SET bio = ?, achievements = ?, title = IF(? <> "", ?, title) WHERE id = ?'
        )->execute([$bio, $achievements, $title, $title, $user['id']]);

        json_response(['ok' => true]);
    }

    // POST /auth/captain-verification
    if ($method === 'POST' && $path === '/auth/captain-verification') {
        $user = require_auth();
        $body = get_json_body();
        $title = trim((string)($body['title'] ?? 'شهادة اعتماد مهنية'));
        $fileUrl = trim((string)($body['fileUrl'] ?? ''));
        if ($fileUrl === '') {
            json_error('رابط ملف الشهادة مطلوب', 422);
        }

        $certId = uuid_v4();
        $pdo->prepare('INSERT INTO captain_certificates (id, captain_id, title, file_url) VALUES (?, ?, ?, ?)')
            ->execute([$certId, $user['id'], $title, $fileUrl]);

        json_response(['id' => $certId, 'title' => $title, 'fileUrl' => $fileUrl], 201);
    }

    // DELETE /auth/account
    if ($method === 'DELETE' && $path === '/auth/account') {
        $user = require_auth();
        $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([$user['id']]);
        json_response(['ok' => true]);
    }

    return false;
}
