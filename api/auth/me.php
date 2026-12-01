<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
$admin = qt_require_admin();
qt_json([
    'ok' => true,
    'admin' => $admin,
    'csrf' => $_SESSION['qt_csrf'] ?? '',
]);
