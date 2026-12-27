<?php

function build_program_payload(PDO $pdo, array $prog): array
{
    $dayStmt = $pdo->prepare('SELECT * FROM workout_days WHERE program_id = ? ORDER BY day_order ASC');
    $dayStmt->execute([$prog['id']]);
    $days = [];

    while ($d = $dayStmt->fetch()) {
        $exStmt = $pdo->prepare(
            'SELECT pe.id AS pe_id, pe.sets, pe.reps, pe.rest_seconds, pe.completed,
                    e.id AS ex_id, e.name, e.muscle_group, e.secondary_muscles, e.equipment,
                    e.difficulty, e.description, e.tips, e.variations, e.video_url, e.rating, e.rating_count
             FROM program_exercises pe
             JOIN exercises e ON e.id = pe.exercise_id
             WHERE pe.workout_day_id = ?
             ORDER BY pe.order_index ASC'
        );
        $exStmt->execute([$d['id']]);
        $exercises = [];
        while ($e = $exStmt->fetch()) {
            $exercises[] = [
                'id'               => $e['pe_id'],
                'exerciseId'       => $e['ex_id'],
                'name'             => $e['name'],
                'sets'             => $e['sets'],
                'reps'             => (int)$e['reps'],
                'restSeconds'      => (int)$e['rest_seconds'],
                'completed'        => (bool)$e['completed'],
                'muscleGroup'      => $e['muscle_group'],
                'secondaryMuscles' => decode_json_array($e['secondary_muscles']),
                'equipment'        => $e['equipment'],
                'difficulty'       => $e['difficulty'],
                'description'      => $e['description'],
                'tips'             => decode_json_array($e['tips']),
                'variations'       => decode_json_array($e['variations']),
                'videoUrl'         => $e['video_url'],
                'rating'           => (float)$e['rating'],
                'ratingCount'      => (int)$e['rating_count'],
            ];
        }

        $days[] = [
            'key'          => $d['day_key'],
            'name'         => $d['name'],
            'label'        => $d['label'],
            'workoutTitle' => $d['workout_title'],
            'exercises'    => $exercises,
        ];
    }

    return [
        'id'          => $prog['id'],
        'captainId'   => $prog['captain_id'],
        'traineeId'   => $prog['trainee_id'],
        'name'        => $prog['name'],
        'description' => $prog['description'] ?? '',
        'days'        => $days,
        'createdAt'   => $prog['created_at'],
        'updatedAt'   => $prog['updated_at'],
    ];
}

function handle_programs_routes(string $method, string $path): bool
{
    $pdo = Database::getConnection();

    // GET /programs/my
    if ($method === 'GET' && $path === '/programs/my') {
        $user = require_auth();
        $stmt = $pdo->prepare('SELECT * FROM programs WHERE trainee_id = ? ORDER BY updated_at DESC LIMIT 1');
        $stmt->execute([$user['id']]);
        $prog = $stmt->fetch();
        if (!$prog) {
            json_response(null);
        }
        json_response(build_program_payload($pdo, $prog));
    }

    // GET /programs/today
    if ($method === 'GET' && $path === '/programs/today') {
        $user = require_auth();
        $stmt = $pdo->prepare('SELECT * FROM programs WHERE trainee_id = ? ORDER BY updated_at DESC LIMIT 1');
        $stmt->execute([$user['id']]);
        $prog = $stmt->fetch();
        if (!$prog) {
            json_response(null);
        }
        $payload = build_program_payload($pdo, $prog);
        json_response($payload['days'][0] ?? null);
    }

    // GET /programs/{id}
    if ($method === 'GET' && preg_match('#^/programs/([^/]+)$#', $path, $m)) {
        $progId = $m[1];
        $stmt = $pdo->prepare('SELECT * FROM programs WHERE id = ? LIMIT 1');
        $stmt->execute([$progId]);
        $prog = $stmt->fetch();
        if (!$prog) {
            json_response(null);
        }
        json_response(build_program_payload($pdo, $prog));
    }

    // GET /exercises/{id}
    if ($method === 'GET' && preg_match('#^/exercises/([^/]+)$#', $path, $m)) {
        $id = $m[1];
        $stmt = $pdo->prepare('SELECT * FROM exercises WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $e = $stmt->fetch();
        if (!$e) {
            json_response(null);
        }
        json_response([
            'id'               => $e['id'],
            'name'             => $e['name'],
            'sets'             => '3',
            'reps'             => 12,
            'restSeconds'      => 60,
            'completed'        => false,
            'muscleGroup'      => $e['muscle_group'],
            'secondaryMuscles' => decode_json_array($e['secondary_muscles']),
            'equipment'        => $e['equipment'],
            'difficulty'       => $e['difficulty'],
            'description'      => $e['description'],
            'tips'             => decode_json_array($e['tips']),
            'variations'       => decode_json_array($e['variations']),
            'videoUrl'         => $e['video_url'],
            'rating'           => (float)$e['rating'],
            'ratingCount'      => (int)$e['rating_count'],
        ]);
    }

    // POST /program-exercises/{id}/toggle
    if ($method === 'POST' && preg_match('#^/program-exercises/([^/]+)/toggle$#', $path, $m)) {
        require_auth();
        $peId = $m[1];
        $pdo->prepare('UPDATE program_exercises SET completed = NOT completed WHERE id = ?')->execute([$peId]);
        json_response(['ok' => true]);
    }

    return false;
}
