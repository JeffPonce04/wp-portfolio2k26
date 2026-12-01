<?php
declare(strict_types=1);
require_once __DIR__ . '/../api/bootstrap.php';
wp_safe_redirect(portfolio2k26_asset_url(qt_current_admin() ? 'admin/dashboard.php' : 'admin/login.php'));
exit;
