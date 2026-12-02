<?php

declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    qt_json(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) $input = $_POST;

$username = trim((string)($input['username'] ?? ''));
$password = (string)($input['password'] ?? '');
if ($username === '' || $password === '') {
    qt_json(['ok' => false, 'message' => 'Enter your username and password.'], 422);
}

try {
    $pdo = qt_db();
    $ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 0, 64);

    $check = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts
     WHERE ip_address = ? AND was_successful = 0
     AND attempted_at >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)'
    );
    $check->execute([$ip]);

    if ((int)$check->fetchColumn() >= 10) {
        qt_json([
            'ok' => false,
            'message' => 'Too many login attempts. Please try again in 5 minutes.'
        ], 429);
    }

    $stmt = $pdo->prepare('SELECT id, username, password_hash, display_name FROM admin_users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($password, $admin['password_hash'])) {
        $log = $pdo->prepare('INSERT INTO login_attempts (ip_address, was_successful) VALUES (?, 0)');
        $log->execute([$ip]);
        qt_json(['ok' => false, 'message' => 'Incorrect username or password.'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['qt_admin'] = [
        'id' => (int)$admin['id'],
        'username' => $admin['username'],
        'name' => $admin['display_name'],
    ];
    $_SESSION['qt_csrf'] = bin2hex(random_bytes(32));

    $pdo->prepare('UPDATE admin_users SET last_login = NOW() WHERE id = ?')->execute([$admin['id']]);
    $pdo->prepare('INSERT INTO login_attempts (ip_address, was_successful) VALUES (?, 1)')->execute([$ip]);

    qt_json([
        'ok' => true,
        'message' => 'Signed in successfully.',
        'name' => $admin['display_name'],
        'csrf' => $_SESSION['qt_csrf'],
        'redirect' => '../admin/dashboard.php',
    ]);
} catch (Throwable $e) {
    error_log('Quadra Tech login error: ' . $e->getMessage());
    qt_json(['ok' => false, 'message' => 'The login service is unavailable. Check the MySQL configuration and try again.'], 500);
}
