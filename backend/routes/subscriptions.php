<?php

function handle_subscriptions_routes(string $method, string $path): bool
{
    $pdo = Database::getConnection();
    $config = require __DIR__ . '/../config/config.php';

    // GET /subscriptions
    if ($method === 'GET' && $path === '/subscriptions') {
        $user = require_auth();
        $stmt = $pdo->prepare(
            'SELECT s.*, p.name AS plan_name
             FROM subscriptions s
             JOIN plans p ON p.id = s.plan_id
             WHERE s.trainee_id = ?
             ORDER BY s.created_at DESC'
        );
        $stmt->execute([$user['id']]);
        $list = [];
        while ($row = $stmt->fetch()) {
            $list[] = [
                'id'            => $row['id'],
                'traineeId'     => $row['trainee_id'],
                'captainId'     => $row['captain_id'],
                'planId'        => $row['plan_id'],
                'planName'      => $row['plan_name'],
                'price'         => (float)$row['price'],
                'period'        => $row['period'],
                'startDate'     => $row['start_date'],
                'endDate'       => $row['end_date'],
                'status'        => $row['status'],
                'paymentMethod' => $row['payment_method'],
                'receiptUrl'    => $row['receipt_url'],
            ];
        }
        json_response($list);
    }

    // POST /subscriptions
    if ($method === 'POST' && $path === '/subscriptions') {
        $user = require_auth();
        $body = get_json_body();
        $planId = trim((string)($body['planId'] ?? ''));
        $paymentMethod = ($body['paymentMethod'] ?? 'vodafone') === 'instapay' ? 'instapay' : 'vodafone';

        if ($planId === '') {
            json_error('معرف الباقة مطلوب', 422);
        }

        $pStmt = $pdo->prepare('SELECT * FROM plans WHERE id = ? LIMIT 1');
        $pStmt->execute([$planId]);
        $plan = $pStmt->fetch();
        if (!$plan) {
            json_error('الباقة غير موجودة', 404);
        }

        $captainId = trim((string)($body['captainId'] ?? $plan['captain_id']));
        $subId = uuid_v4();
        $start = date('Y-m-d H:i:s');
        $end = date('Y-m-d H:i:s', strtotime('+30 days'));

        $stmt = $pdo->prepare(
            'INSERT INTO subscriptions (id, trainee_id, captain_id, plan_id, status, price, period, start_date, end_date, payment_method)
             VALUES (?, ?, ?, ?, "pending", ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$subId, $user['id'], $captainId, $planId, $plan['price'], $plan['period'], $start, $end, $paymentMethod]);

        json_response([
            'id'            => $subId,
            'traineeId'     => $user['id'],
            'captainId'     => $captainId,
            'planId'        => $planId,
            'planName'      => $plan['name'],
            'price'         => (float)$plan['price'],
            'period'        => $plan['period'],
            'startDate'     => $start,
            'endDate'       => $end,
            'status'        => 'pending',
            'paymentMethod' => $paymentMethod,
        ], 201);
    }

    // GET /payments/latest-pending
    if ($method === 'GET' && $path === '/payments/latest-pending') {
        $user = require_auth();
        $stmt = $pdo->prepare(
            'SELECT p.id, p.amount, p.method, p.status, p.created_at, u.name AS captain_name, pl.name AS plan_name
             FROM payments p
             JOIN subscriptions s ON s.id = p.subscription_id
             JOIN plans pl ON pl.id = s.plan_id
             JOIN users u ON u.id = p.captain_id
             WHERE p.trainee_id = ?
             ORDER BY p.created_at DESC LIMIT 1'
        );
        $stmt->execute([$user['id']]);
        $row = $stmt->fetch();
        if (!$row) {
            json_response([
                'paymentId'   => '',
                'amount'      => '0 ج.م',
                'captainName' => '',
                'planName'    => '',
                'method'      => 'vodafone',
                'status'      => 'pending',
                'submittedAt' => '',
            ]);
        }
        json_response([
            'paymentId'   => $row['id'],
            'amount'      => number_format((float)$row['amount'], 0) . ' ج.م',
            'captainName' => $row['captain_name'],
            'planName'    => $row['plan_name'],
            'method'      => $row['method'],
            'status'      => $row['status'],
            'submittedAt' => substr((string)$row['created_at'], 0, 10),
        ]);
    }

    // POST /payments/receipt
    if ($method === 'POST' && $path === '/payments/receipt') {
        $user = require_auth();
        $body = get_json_body();
        $subId = trim((string)($body['subscriptionId'] ?? ''));
        $receiptUrl = trim((string)($body['receiptUrl'] ?? ''));
        $methodType = ($body['method'] ?? 'vodafone') === 'instapay' ? 'instapay' : 'vodafone';

        $sStmt = $pdo->prepare('SELECT * FROM subscriptions WHERE id = ? AND trainee_id = ? LIMIT 1');
        $sStmt->execute([$subId, $user['id']]);
        $sub = $sStmt->fetch();
        if (!$sub) {
            json_error('الاشتراك غير موجود', 404);
        }

        $payId = uuid_v4();
        $pdo->prepare('UPDATE subscriptions SET receipt_url = ?, payment_method = ? WHERE id = ?')
            ->execute([$receiptUrl, $methodType, $subId]);

        $pdo->prepare(
            'INSERT INTO payments (id, subscription_id, trainee_id, captain_id, amount, method, account_number, instapay_account, receipt_url, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "pending")'
        )->execute([
            $payId,
            $subId,
            $user['id'],
            $sub['captain_id'],
            $sub['price'],
            $methodType,
            $methodType === 'vodafone' ? $config['payment']['vodafone_cash'] : '',
            $methodType === 'instapay' ? $config['payment']['instapay_account'] : '',
            $receiptUrl,
        ]);

        json_response([
            'id'              => $payId,
            'subscriptionId'  => $subId,
            'amount'          => (float)$sub['price'],
            'method'          => $methodType,
            'accountNumber'   => $config['payment']['vodafone_cash'],
            'instapayAccount' => $config['payment']['instapay_account'],
            'receiptUrl'      => $receiptUrl,
            'status'          => 'pending',
            'createdAt'       => date('c'),
        ], 201);
    }

    // POST /payments/{id}/verify
    if ($method === 'POST' && preg_match('#^/payments/([^/]+)/verify$#', $path, $m)) {
        $user = require_auth();
        $payId = $m[1];
        $stmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? AND captain_id = ? LIMIT 1');
        $stmt->execute([$payId, $user['id']]);
        $pay = $stmt->fetch();
        if (!$pay) {
            json_error('الدفعة غير موجودة', 404);
        }

        $pdo->prepare('UPDATE payments SET status = "verified", verified_at = NOW() WHERE id = ?')->execute([$payId]);
        $pdo->prepare('UPDATE subscriptions SET status = "active" WHERE id = ?')->execute([$pay['subscription_id']]);
        json_response(['ok' => true]);
    }

    // POST /payments/{id}/reject
    if ($method === 'POST' && preg_match('#^/payments/([^/]+)/reject$#', $path, $m)) {
        $user = require_auth();
        $payId = $m[1];
        $stmt = $pdo->prepare('SELECT * FROM payments WHERE id = ? AND captain_id = ? LIMIT 1');
        $stmt->execute([$payId, $user['id']]);
        $pay = $stmt->fetch();
        if (!$pay) {
            json_error('الدفعة غير موجودة', 404);
        }

        $pdo->prepare('UPDATE payments SET status = "rejected" WHERE id = ?')->execute([$payId]);
        $pdo->prepare('UPDATE subscriptions SET status = "cancelled" WHERE id = ?')->execute([$pay['subscription_id']]);
        json_response(['ok' => true]);
    }

    return false;
}
