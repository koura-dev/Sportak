<?php

function handle_chats_routes(string $method, string $path): bool
{
    $pdo = Database::getConnection();

    // GET /chats
    if ($method === 'GET' && $path === '/chats') {
        $user = require_auth();
        $stmt = $pdo->prepare(
            'SELECT c.*,
                    u1.name AS p1_name, u1.verified AS p1_verified, u1.avatar_url AS p1_avatar,
                    u2.name AS p2_name, u2.verified AS p2_verified, u2.avatar_url AS p2_avatar
             FROM conversations c
             JOIN users u1 ON u1.id = c.participant_one
             JOIN users u2 ON u2.id = c.participant_two
             WHERE c.participant_one = ? OR c.participant_two = ?
             ORDER BY c.last_message_at DESC'
        );
        $stmt->execute([$user['id'], $user['id']]);
        $chats = [];

        while ($row = $stmt->fetch()) {
            $isP1 = $row['participant_one'] === $user['id'];
            $unreadStmt = $pdo->prepare(
                'SELECT COUNT(*) FROM messages WHERE conversation_id = ? AND sender_id <> ? AND `read` = 0'
            );
            $unreadStmt->execute([$row['id'], $user['id']]);
            $unread = (int)$unreadStmt->fetchColumn();

            $chats[] = [
                'id'                  => $row['id'],
                'participantId'       => $isP1 ? $row['participant_two'] : $row['participant_one'],
                'participantName'     => $isP1 ? $row['p2_name'] : $row['p1_name'],
                'participantAvatar'   => $isP1 ? $row['p2_avatar'] : $row['p1_avatar'],
                'participantVerified' => (bool)($isP1 ? $row['p2_verified'] : $row['p1_verified']),
                'lastMessage'         => $row['last_message'] ?? '',
                'lastMessageTime'     => substr((string)$row['last_message_at'], 11, 5),
                'unreadCount'         => $unread,
            ];
        }
        json_response($chats);
    }

    // GET /chats/{id}/messages
    if ($method === 'GET' && preg_match('#^/chats/([^/]+)/messages$#', $path, $m)) {
        $user = require_auth();
        $chatId = $m[1];
        $stmt = $pdo->prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC');
        $stmt->execute([$chatId]);
        $msgs = [];
        while ($row = $stmt->fetch()) {
            $msgs[] = [
                'id'     => $row['id'],
                'chatId' => $row['conversation_id'],
                'sender' => $row['sender_id'] === $user['id'] ? 'me' : 'other',
                'text'   => $row['text'],
                'time'   => substr((string)$row['created_at'], 11, 5),
                'read'   => (bool)$row['read'],
            ];
        }
        json_response($msgs);
    }

    // POST /chats/{id}/messages
    if ($method === 'POST' && preg_match('#^/chats/([^/]+)/messages$#', $path, $m)) {
        $user = require_auth();
        $chatId = $m[1];
        $body = get_json_body();
        $text = trim((string)($body['text'] ?? ''));
        if ($text === '') {
            json_error('نص الرسالة مطلوب', 422);
        }

        $msgId = uuid_v4();
        $pdo->prepare('INSERT INTO messages (id, conversation_id, sender_id, text) VALUES (?, ?, ?, ?)')
            ->execute([$msgId, $chatId, $user['id'], $text]);
        $pdo->prepare('UPDATE conversations SET last_message = ?, last_message_at = NOW() WHERE id = ?')
            ->execute([$text, $chatId]);

        json_response([
            'id'     => $msgId,
            'chatId' => $chatId,
            'sender' => 'me',
            'text'   => $text,
            'time'   => date('H:i'),
            'read'   => false,
        ], 201);
    }

    return false;
}
