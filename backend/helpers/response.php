<?php

function json_response(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_error(string $message, int $status = 400, array $extra = []): never
{
    $payload = array_merge(['message' => $message], $extra);
    json_response($payload, $status);
}

function get_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function uuid_v4(): string
{
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function decode_json_array(?string $json): array
{
    if ($json === null || $json === '') {
        return [];
    }
    $decoded = json_decode($json, true);
    return is_array($decoded) ? $decoded : [];
}

function format_lowest_price(array $plans): string
{
    if (empty($plans)) {
        return 'تواصل للسعر';
    }
    $min = null;
    foreach ($plans as $plan) {
        if ($min === null || (float)$plan['price'] < (float)$min['price']) {
            $min = $plan;
        }
    }
    if (!$min) {
        return 'تواصل للسعر';
    }
    if (!empty($min['price_label'])) {
        return (string)$min['price_label'];
    }
    $period = !empty($min['period']) ? $min['period'] : 'شهر';
    return rtrim(rtrim(number_format((float)$min['price'], 2, '.', ''), '0'), '.') . " ج.م / {$period}";
}
