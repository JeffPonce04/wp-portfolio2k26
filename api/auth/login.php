<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
qt_json(array(
    'ok' => false,
    'message' => 'Please sign in with your WordPress administrator account.',
    'login_url' => function_exists('wp_login_url') ? wp_login_url(portfolio2k26_asset_url('admin/dashboard.php')) : ''
), 403);
