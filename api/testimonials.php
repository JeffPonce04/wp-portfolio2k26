<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

try {
    $pdo = qt_db();
    qt_ensure_schema($pdo);
    qt_ensure_client_testimonials_table($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $rows = $pdo->query(
            "SELECT id, client_name, client_role, rating, message, created_at
             FROM client_testimonials WHERE status = 'approved'
             ORDER BY created_at DESC, id DESC"
        )->fetchAll();

        qt_json([
            'ok' => true,
            'items' => array_map(static function (array $row): array {
                return [
                    'id' => (int)$row['id'],
                    'name' => $row['client_name'],
                    'role' => $row['client_role'],
                    'rating' => (int)$row['rating'],
                    'message' => $row['message'],
                    'created_at' => $row['created_at'],
                ];
            }, $rows)
        ]);
    }

    if ($method !== 'POST') {
        qt_json(['ok' => false, 'message' => 'Method not allowed.'], 405);
    }

    $raw = file_get_contents('php://input');
    $input = json_decode($raw ?: '', true);
    if (!is_array($input)) $input = $_POST;

    // Honeypot field: bots often fill every field; silently accept but do not store.
    if (trim((string)($input['website'] ?? '')) !== '') {
        qt_json(['ok' => true, 'message' => 'Thank you. Your testimonial has been submitted for review.'], 201);
    }

    $name = trim(preg_replace('/\s+/u', ' ', (string)($input['name'] ?? '')) ?? '');
    $role = trim(preg_replace('/\s+/u', ' ', (string)($input['role'] ?? '')) ?? '');
    $message = trim((string)($input['message'] ?? ''));
    $rating = (int)($input['rating'] ?? 0);

    $nameLength = function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name);
    $roleLength = function_exists('mb_strlen') ? mb_strlen($role, 'UTF-8') : strlen($role);
    $messageLength = function_exists('mb_strlen') ? mb_strlen($message, 'UTF-8') : strlen($message);

    if ($nameLength < 2 || $nameLength > 120) {
        qt_json(['ok' => false, 'message' => 'Please enter your name (2–120 characters).'], 422);
    }
    if ($roleLength > 160) {
        qt_json(['ok' => false, 'message' => 'Role or company must be 160 characters or fewer.'], 422);
    }
    if ($rating < 1 || $rating > 5) {
        qt_json(['ok' => false, 'message' => 'Please select a rating from 1 to 5 stars.'], 422);
    }
    if ($messageLength < 10 || $messageLength > 2000) {
        qt_json(['ok' => false, 'message' => 'Please write a testimonial between 10 and 2,000 characters.'], 422);
    }

    // Rate-limit repeat submissions without storing the visitor's raw IP address.
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $agent = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
    $fingerprint = hash('sha256', $ip . '|' . $agent . '|' . QT_DB_NAME);
    $recent = $pdo->prepare(
        'SELECT created_at FROM client_testimonials
         WHERE submitter_fingerprint = ? AND created_at > (NOW() - INTERVAL 60 SECOND)
         ORDER BY created_at DESC LIMIT 1'
    );
    $recent->execute([$fingerprint]);
    if ($recent->fetchColumn()) {
        qt_json(['ok' => false, 'message' => 'Please wait a minute before submitting another testimonial.'], 429);
    }

    $stmt = $pdo->prepare(
        "INSERT INTO client_testimonials (client_name, client_role, rating, message, status, submitter_fingerprint)
         VALUES (?, ?, ?, ?, 'pending', ?)"
    );
    $stmt->execute([$name, $role, $rating, $message, $fingerprint]);

    qt_json([
        'ok' => true,
        'message' => 'Thank you! Your testimonial has been sent to Quadra Tech for review. It will appear on the website after approval.'
    ], 201);
} catch (Throwable $e) {
    error_log('Quadra Tech testimonial API error: ' . $e->getMessage());
    qt_json(['ok' => false, 'message' => 'We could not submit your testimonial right now. Please try again later.'], 503);
}
