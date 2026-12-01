<?php
declare(strict_types=1);
require_once __DIR__ . '/../api/bootstrap.php';
if (qt_current_admin()) {
    wp_safe_redirect(portfolio2k26_asset_url('admin/dashboard.php'));
    exit;
}
wp_safe_redirect(wp_login_url(portfolio2k26_asset_url('admin/dashboard.php')));
exit;
