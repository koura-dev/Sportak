<?php

function map_captain_row(PDO $pdo, array $row, bool $includeDetails = false): array
{
    $pStmt = $pdo->prepare('SELECT price, period, price_label FROM plans WHERE captain_id = ?');
    $pStmt->execute([$row['id']]);
    $plans = $pStmt->fetchAll();

    $captain = [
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

    if ($includeDetails) {
        $certStmt = $pdo->prepare('SELECT title FROM captain_certificates WHERE captain_id = ?');
        $certStmt->execute([$row['id']]);
        $captain['certs'] = array_column($certStmt->fetchAll(), 'title');

        $resStmt = $pdo->prepare('SELECT id, title, duration FROM captain_results WHERE captain_id = ?');
        $resStmt->execute([$row['id']]);
        $captain['results'] = $resStmt->fetchAll();

        $revStmt = $pdo->prepare(
            'SELECT r.id, u.name, r.rating, r.created_at AS date, r.comment
             FROM reviews r
             JOIN users u ON u.id = r.trainee_id
             WHERE r.captain_id = ?
             ORDER BY r.created_at DESC LIMIT 20'
        );
        $revStmt->execute([$row['id']]);
        $captain['reviews'] = array_map(fn($r) => [
            'id'      => $r['id'],
            'name'    => $r['name'],
            'rating'  => (int)$r['rating'],
            'date'    => substr((string)$r['date'], 0, 10),
            'comment' => $r['comment'] ?? '',
        ], $revStmt->fetchAll());
    }

    return $captain;
}

function handle_captains_routes(string $method, string $path): bool
{
    $pdo = Database::getConnection();

    // GET /captains
    if ($method === 'GET' && $path === '/captains') {
        $query = trim((string)($_GET['query'] ?? ''));
        $category = trim((string)($_GET['category'] ?? ''));
        $minRating = isset($_GET['minRating']) ? (float)$_GET['minRating'] : 0.0;
        $verifiedOnly = ($_GET['verifiedOnly'] ?? '') === '1' || ($_GET['verifiedOnly'] ?? '') === 'true';

        $sql = 'SELECT c.id, u.name, u.verified, u.avatar_url, c.title, c.bio, c.category, c.tags,
                       c.experience_years, c.rating, c.reviews_count, c.trainees_count
                FROM captains c
                JOIN users u ON u.id = c.id
                WHERE 1=1';
        $params = [];

        if ($category !== '' && $category !== 'الكل') {
            $sql .= ' AND c.category = ?';
            $params[] = $category;
        }
        if ($verifiedOnly) {
            $sql .= ' AND u.verified = 1';
        }
        if ($minRating > 0) {
            $sql .= ' AND c.rating >= ?';
            $params[] = $minRating;
        }
        if ($query !== '') {
            $sql .= ' AND (u.name LIKE ? OR c.title LIKE ? OR c.category LIKE ?)';
            $like = '%' . $query . '%';
            $params[] = $like;
            $params[] = $like;
            $params[] = $like;
        }

        $sql .= ' ORDER BY c.rating DESC, c.reviews_count DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        $list = [];
        while ($row = $stmt->fetch()) {
            $list[] = map_captain_row($pdo, $row, false);
        }
        json_response($list);
    }

    // GET /captains/{id}/plans
    if ($method === 'GET' && preg_match('#^/captains/([^/]+)/plans$#', $path, $m)) {
        $captainId = $m[1];
        $stmt = $pdo->prepare('SELECT * FROM plans WHERE captain_id = ? ORDER BY price ASC');
        $stmt->execute([$captainId]);
        $plans = [];
        while ($p = $stmt->fetch()) {
            $plans[] = [
                'id'          => $p['id'],
                'captainId'   => $p['captain_id'],
                'name'        => $p['name'],
                'description' => $p['description'] ?? '',
                'price'       => (float)$p['price'],
                'priceLabel'  => $p['price_label'] ?: (rtrim(rtrim(number_format((float)$p['price'], 2, '.', ''), '0'), '.') . ' ج.م'),
                'period'      => $p['period'],
                'popular'     => (bool)$p['popular'],
                'discount'    => $p['discount'],
                'features'    => decode_json_array($p['features']),
            ];
        }
        json_response($plans);
    }

    // GET /captains/{id}
    if ($method === 'GET' && preg_match('#^/captains/([^/]+)$#', $path, $m)) {
        $captainId = $m[1];
        $stmt = $pdo->prepare(
            'SELECT c.id, u.name, u.verified, u.avatar_url, c.title, c.bio, c.category, c.tags,
                    c.experience_years, c.rating, c.reviews_count, c.trainees_count
             FROM captains c
             JOIN users u ON u.id = c.id
             WHERE c.id = ? LIMIT 1'
        );
        $stmt->execute([$captainId]);
        $row = $stmt->fetch();
        if (!$row) {
            json_error('الكابتن غير موجود', 404);
        }
        json_response(map_captain_row($pdo, $row, true));
    }

    // GET /plans/{id}
    if ($method === 'GET' && preg_match('#^/plans/([^/]+)$#', $path, $m)) {
        $planId = $m[1];
        $stmt = $pdo->prepare(
            'SELECT p.*, u.name AS captain_name
             FROM plans p
             JOIN users u ON u.id = p.captain_id
             WHERE p.id = ? LIMIT 1'
        );
        $stmt->execute([$planId]);
        $p = $stmt->fetch();
        if (!$p) {
            json_error('الباقة غير موجودة', 404);
        }
        json_response([
            'id'          => $p['id'],
            'captainId'   => $p['captain_id'],
            'captainName' => $p['captain_name'],
            'name'        => $p['name'],
            'description' => $p['description'] ?? '',
            'price'       => (float)$p['price'],
            'priceLabel'  => $p['price_label'] ?: (rtrim(rtrim(number_format((float)$p['price'], 2, '.', ''), '0'), '.') . ' ج.م'),
            'period'      => $p['period'],
            'popular'     => (bool)$p['popular'],
            'discount'    => $p['discount'],
            'features'    => decode_json_array($p['features']),
        ]);
    }

    // GET /favorites
    if ($method === 'GET' && $path === '/favorites') {
        $user = require_auth();
        $stmt = $pdo->prepare(
            'SELECT c.id, u.name, u.verified, u.avatar_url, c.title, c.bio, c.category, c.tags,
                    c.experience_years, c.rating, c.reviews_count, c.trainees_count
             FROM favorites f
             JOIN captains c ON c.id = f.captain_id
             JOIN users u ON u.id = c.id
             WHERE f.trainee_id = ?'
        );
        $stmt->execute([$user['id']]);
        $list = [];
        while ($row = $stmt->fetch()) {
            $list[] = map_captain_row($pdo, $row, false);
        }
        json_response($list);
    }

    // POST /favorites/{captainId}/toggle
    if ($method === 'POST' && preg_match('#^/favorites/([^/]+)/toggle$#', $path, $m)) {
        $user = require_auth();
        $captainId = $m[1];
        $check = $pdo->prepare('SELECT id FROM favorites WHERE trainee_id = ? AND captain_id = ? LIMIT 1');
        $check->execute([$user['id'], $captainId]);
        $existing = $check->fetch();

        if ($existing) {
            $pdo->prepare('DELETE FROM favorites WHERE id = ?')->execute([$existing['id']]);
            json_response(['isFavorite' => false]);
        } else {
            $pdo->prepare('INSERT INTO favorites (id, trainee_id, captain_id) VALUES (?, ?, ?)')
                ->execute([uuid_v4(), $user['id'], $captainId]);
            json_response(['isFavorite' => true]);
        }
    }

    // GET /captain/profile
    if ($method === 'GET' && $path === '/captain/profile') {
        $user = require_auth();
        $stmt = $pdo->prepare('SELECT * FROM captains WHERE id = ? LIMIT 1');
        $stmt->execute([$user['id']]);
        $cap = $stmt->fetch() ?: [];

        json_response([
            'id'              => $user['id'],
            'name'            => $user['name'],
            'email'           => $user['email'] ?? '',
            'phone'           => $user['phone'] ?? '',
            'verified'        => (bool)$user['verified'],
            'title'           => $cap['title'] ?? 'مدرب رياضي',
            'bio'             => $cap['bio'] ?? '',
            'experienceYears' => $cap['experience_years'] ?? '0',
            'category'        => $cap['category'] ?? 'فتنس',
            'tags'            => decode_json_array($cap['tags'] ?? null),
        ]);
    }

    // GET /captain/dashboard
    if ($method === 'GET' && $path === '/captain/dashboard') {
        $user = require_auth();
        $capStmt = $pdo->prepare('SELECT rating FROM captains WHERE id = ? LIMIT 1');
        $capStmt->execute([$user['id']]);
        $cap = $capStmt->fetch();

        $activeStmt = $pdo->prepare('SELECT COUNT(*) FROM subscriptions WHERE captain_id = ? AND status = "active"');
        $activeStmt->execute([$user['id']]);
        $activeTrainees = (int)$activeStmt->fetchColumn();

        $pendingStmt = $pdo->prepare('SELECT COUNT(*) FROM subscriptions WHERE captain_id = ? AND status = "pending"');
        $pendingStmt->execute([$user['id']]);
        $newRequests = (int)$pendingStmt->fetchColumn();

        $earnStmt = $pdo->prepare('SELECT COALESCE(SUM(amount), 0) FROM payments WHERE captain_id = ? AND status = "verified"');
        $earnStmt->execute([$user['id']]);
        $totalEarnings = (float)$earnStmt->fetchColumn();

        json_response([
            'name'            => $user['name'],
            'verified'        => (bool)$user['verified'],
            'activeTrainees'  => $activeTrainees,
            'newRequests'     => $newRequests,
            'monthlyEarnings' => number_format($totalEarnings, 0) . ' ج.م',
            'rating'          => number_format((float)($cap['rating'] ?? 0), 1),
        ]);
    }

    // GET /captain/trainees
    if ($method === 'GET' && $path === '/captain/trainees') {
        $user = require_auth();
        $stmt = $pdo->prepare(
            'SELECT s.trainee_id, u.name, u.sport, u.goal, s.status, p.name AS plan_name
             FROM subscriptions s
             JOIN users u ON u.id = s.trainee_id
             JOIN plans p ON p.id = s.plan_id
             WHERE s.captain_id = ?
             ORDER BY s.created_at DESC'
        );
        $stmt->execute([$user['id']]);
        $list = [];
        while ($row = $stmt->fetch()) {
            $list[] = [
                'id'       => $row['trainee_id'],
                'name'     => $row['name'],
                'planName' => $row['plan_name'],
                'status'   => $row['status'],
                'sport'    => $row['sport'],
                'goal'     => $row['goal'],
            ];
        }
        json_response($list);
    }

    return false;
}
