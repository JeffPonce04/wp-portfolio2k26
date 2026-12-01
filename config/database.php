<?php
declare(strict_types=1);

/**
 * Quadra Tech CMS uses the active WordPress installation's database.
 * Credentials are read from wp-config.php and are never exposed to the browser.
 */
if (!defined('ABSPATH')) {
    $wpLoadCandidates = array(
        dirname(__DIR__, 4) . '/wp-load.php',
        dirname(__DIR__, 5) . '/wp-load.php',
        dirname(__DIR__, 3) . '/wp-load.php'
    );
    foreach ($wpLoadCandidates as $wpLoad) {
        if (is_file($wpLoad)) {
            require_once $wpLoad;
            break;
        }
    }
}

if (!defined('QT_DB_HOST')) {
    if (defined('DB_HOST') && defined('DB_NAME') && defined('DB_USER') && defined('DB_PASSWORD')) {
        define('QT_DB_HOST', (string) DB_HOST);
        define('QT_DB_NAME', (string) DB_NAME);
        define('QT_DB_USER', (string) DB_USER);
        define('QT_DB_PASS', (string) DB_PASSWORD);
        define('QT_DB_CHARSET', defined('DB_CHARSET') && DB_CHARSET ? (string) DB_CHARSET : 'utf8mb4');
        define('QT_DB_FROM_WORDPRESS', true);
    } else {
        define('QT_DB_HOST', getenv('QT_DB_HOST') ?: (getenv('DB_HOST') ?: 'localhost'));
        define('QT_DB_NAME', getenv('QT_DB_NAME') ?: (getenv('DB_NAME') ?: ''));
        define('QT_DB_USER', getenv('QT_DB_USER') ?: (getenv('DB_USER') ?: ''));
        define('QT_DB_PASS', getenv('QT_DB_PASS') !== false ? (string) getenv('QT_DB_PASS') : (getenv('DB_PASS') !== false ? (string) getenv('DB_PASS') : ''));
        define('QT_DB_CHARSET', getenv('QT_DB_CHARSET') ?: 'utf8mb4');
        define('QT_DB_FROM_WORDPRESS', false);
    }
}
