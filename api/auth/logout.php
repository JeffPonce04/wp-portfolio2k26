<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') qt_json(array('ok' => false, 'message' => 'Method not allowed.'), 405);
qt_require_admin();
qt_require_csrf();
if (function_exists('wp_logout')) wp_logout();
$_SESSION = array();
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', array(
        'expires' => time() - 42000,
        'path' => $params['path'] ?: '/',
        'domain' => $params['domain'] ?? '',
        'secure' => (bool) ($params['secure'] ?? false),
        'httponly' => true,
        'samesite' => 'Strict'
    ));
}
session_destroy();
qt_json(array('ok' => true, 'message' => 'You have signed out.'));
