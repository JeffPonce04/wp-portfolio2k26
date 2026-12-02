<?php
declare(strict_types=1);
require_once __DIR__ . '/../api/bootstrap.php';
header('Location: ' . (qt_current_admin() ? 'dashboard.php' : 'login.php'));
exit;
