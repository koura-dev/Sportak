<?php
// Sportak PHP Backend Configuration
// Edit these values for your MySQL / MariaDB server (or set environment variables)

return [
    'db' => [
        'host'    => getenv('DB_HOST') ?: '127.0.0.1',
        'port'    => getenv('DB_PORT') ?: '3306',
        'name'    => getenv('DB_NAME') ?: 'sportak_db',
        'user'    => getenv('DB_USER') ?: 'root',
        'pass'    => getenv('DB_PASS') ?: '',
        'charset' => 'utf8mb4',
    ],
    'jwt' => [
        'secret' => getenv('JWT_SECRET') ?: 'sportak_change_this_secret_in_production_2026',
        'ttl'    => 60 * 60 * 24 * 30, // 30 days
    ],
    'uploads' => [
        'dir'       => __DIR__ . '/../uploads',
        'max_bytes' => 5 * 1024 * 1024, // 5 MB
    ],
    'payment' => [
        'vodafone_cash'    => getenv('VODAFONE_CASH_NUMBER') ?: '01099887766',
        'instapay_account' => getenv('INSTAPAY_ACCOUNT') ?: 'sportak.captain@instapay',
    ],
];
