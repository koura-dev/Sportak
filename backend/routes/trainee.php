<?php

function handle_trainee_routes(string $method, string $path): bool
{
    $pdo = Database::getConnection();

    // GET /trainee/profile
    if ($method === 'GET' && $path === '/trainee/profile') {
        $user = require_auth();
        json_response([
            'id'        => $user['id'],
            'name'      => $user['name'],
            'phone'     => $user['phone'] ?? '',
            'email'     => $user['email'] ?? '',
            'verified'  => (bool)$user['verified'],
            'avatarUrl' => $user['avatar_url'],
            'sport'     => $user['sport'],
            'level'     => $user['level'],
            'goal'      => $user['goal'],
            'age'       => $user['age'] !== null ? (int)$user['age'] : null,
            'createdAt' => $user['created_at'],
        ]);
    }

    // PUT /trainee/profile
    if ($method === 'PUT' && $path === '/trainee/profile') {
        $user = require_auth();
        $body = get_json_body();
        $name = isset($body['name']) ? trim((string)$body['name']) : $user['name'];
        $phone = isset($body['phone']) ? trim((string)$body['phone']) : $user['phone'];
        $email = isset($body['email']) ? strtolower(trim((string)$body['email'])) : $user['email'];

        if (isset($body['password']) && strlen((string)$body['password']) >= 8) {
            $hash = password_hash((string)$body['password'], PASSWORD_BCRYPT);
            $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([$hash, $user['id']]);
        }

        $pdo->prepare('UPDATE users SET name = ?, phone = ?, email = ? WHERE id = ?')
            ->execute([$name, $phone, $email, $user['id']]);

        $stmt = $pdo->prepare('SELECT id, name, phone, email, verified, avatar_url, sport, level, goal, age, created_at FROM users WHERE id = ?');
        $stmt->execute([$user['id']]);
        $row = $stmt->fetch();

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

    // GET /trainee/home
    if ($method === 'GET' && $path === '/trainee/home') {
        $user = require_auth();

        // Active subscription remaining days
        $subStmt = $pdo->prepare(
            'SELECT end_date FROM subscriptions WHERE trainee_id = ? AND status = "active" ORDER BY end_date DESC LIMIT 1'
        );
        $subStmt->execute([$user['id']]);
        $sub = $subStmt->fetch();
        $remainingDays = 0;
        if ($sub && $sub['end_date']) {
            $diff = strtotime($sub['end_date']) - time();
            $remainingDays = max(0, (int)ceil($diff / 86400));
        }

        // Featured captains (top 5)
        $capStmt = $pdo->query(
            'SELECT c.id, u.name, u.verified, u.avatar_url, c.title, c.bio, c.category, c.tags,
                    c.experience_years, c.rating, c.reviews_count, c.trainees_count
             FROM captains c
             JOIN users u ON u.id = c.id
             ORDER BY c.rating DESC, c.reviews_count DESC
             LIMIT 5'
        );
        $captains = [];
        while ($row = $capStmt->fetch()) {
            $pStmt = $pdo->prepare('SELECT price, period, price_label FROM plans WHERE captain_id = ?');
            $pStmt->execute([$row['id']]);
            $plans = $pStmt->fetchAll();

            $captains[] = [
                'id'              => $row['id'],
                'name'            => $row['name'],
                'title'           => $row['title'] ?: 'مدرب رياضي',
                'rating'          => (float)$row['rating'],
                'reviewsCount'    => (int)$row['reviews_count'],
                'price'           => format_lowest_price($plans),
                'verified'        => (bool)$row['verified'],
                'category'        => $row['category'] ?: 'فتنس',
                'tags'            => decode_json_array($row['tags']),
                'avatarUrl'       => $row['avatar_url'],
                'bio'             => $row['bio'] ?? '',
                'traineesCount'   => (string)$row['trainees_count'],
                'experienceYears' => $row['experience_years'] ?: '0',
            ];
        }

        json_response([
            'trainee' => [
                'id'        => $user['id'],
                'name'      => $user['name'],
                'phone'     => $user['phone'] ?? '',
                'email'     => $user['email'] ?? '',
                'verified'  => (bool)$user['verified'],
                'avatarUrl' => $user['avatar_url'],
                'sport'     => $user['sport'],
                'level'     => $user['level'],
                'goal'      => $user['goal'],
                'age'       => $user['age'] !== null ? (int)$user['age'] : null,
                'createdAt' => $user['created_at'],
            ],
            'todayWorkout'     => null,
            'remainingDays'    => $remainingDays,
            'adherencePercent' => 0,
            'featuredCaptains' => $captains,
        ]);
    }

    return false;
}
