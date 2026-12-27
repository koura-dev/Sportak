<?php

declare(strict_types=1);

// CORS Headers for Expo Web & Mobile clients
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/helpers/response.php';
require_once __DIR__ . '/helpers/auth.php';
require_once __DIR__ . '/routes/auth.php';
require_once __DIR__ . '/routes/trainee.php';
require_once __DIR__ . '/routes/captains.php';
require_once __DIR__ . '/routes/subscriptions.php';
require_once __DIR__ . '/routes/programs.php';
require_once __DIR__ . '/routes/chats.php';
require_once __DIR__ . '/routes/misc.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Support running inside a subdirectory like /sportak-backend or /api
$scriptDir = rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? ''), '/\\');
if ($scriptDir !== '' && $scriptDir !== '/' && str_starts_with($uriPath, $scriptDir)) {
    $uriPath = substr($uriPath, strlen($scriptDir));
}
if (str_starts_with($uriPath, '/api')) {
    $uriPath = substr($uriPath, 4);
}
$path = '/' . trim($uriPath, '/');

// Serve uploaded images when running via PHP built-in server
if ($method === 'GET' && str_starts_with($path, '/uploads/')) {
    $safeFile = realpath(__DIR__ . $path);
    $uploadsRoot = realpath(__DIR__ . '/uploads');
    if ($safeFile && $uploadsRoot && str_starts_with($safeFile, $uploadsRoot) && is_file($safeFile)) {
        $mime = mime_content_type($safeFile) ?: 'application/octet-stream';
        header('Content-Type: ' . $mime);
        readfile($safeFile);
        exit;
    }
    json_error('الملف غير موجود', 404);
}

// Health check
if ($method === 'GET' && ($path === '/' || $path === '/health')) {
    json_response(['status' => 'ok', 'service' => 'sportak-php-api']);
}

try {
    if (handle_auth_routes($method, $path)) exit;
    if (handle_trainee_routes($method, $path)) exit;
    if (handle_captains_routes($method, $path)) exit;
    if (handle_subscriptions_routes($method, $path)) exit;
    if (handle_programs_routes($method, $path)) exit;
    if (handle_chats_routes($method, $path)) exit;
    if (handle_misc_routes($method, $path)) exit;

    json_error('المسار غير موجود: ' . $path, 404);
} catch (PDOException $e) {
    json_error('خطأ في قاعدة البيانات: ' . $e->getMessage(), 500);
} catch (Throwable $e) {
    json_error('خطأ في الخادم: ' . $e->getMessage(), 500);
}
