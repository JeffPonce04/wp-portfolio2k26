<?php

/**
 * Quadra Tech CMS database configuration.
 *
 * Update these values to match your hosting provider's MySQL database.
 * You may also define DB_HOST, DB_NAME, DB_USER and DB_PASS as environment variables.
 */

declare(strict_types=1);

if (!defined('QT_DB_HOST')) {
    define('QT_DB_HOST', getenv('DB_HOST') ?: 'localhost');
    define('QT_DB_NAME', getenv('DB_NAME') ?: 'portfolio-db');
    define('QT_DB_USER', getenv('DB_USER') ?: 'root');
    define('QT_DB_PASS', getenv('DB_PASS') !== false ? (string)getenv('DB_PASS') : '');
    define('QT_DB_CHARSET', 'utf8mb4');
}
