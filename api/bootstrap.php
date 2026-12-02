<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    ini_set('session.use_strict_mode', '1');
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_samesite', 'Strict');
    $isSecure = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    session_name('QTSESSID');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $isSecure,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();

    // Expire authenticated sessions after 30 minutes of inactivity.
    if (isset($_SESSION['qt_admin'])) {
        $lastActivity = (int)($_SESSION['qt_last_activity'] ?? time());
        if (time() - $lastActivity > 1800) {
            $_SESSION = [];
            session_regenerate_id(true);
        }
    }
    $_SESSION['qt_last_activity'] = time();
}

function qt_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = 'mysql:host=' . QT_DB_HOST . ';dbname=' . QT_DB_NAME . ';charset=' . QT_DB_CHARSET;
    $pdo = new PDO($dsn, QT_DB_USER, QT_DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function qt_json(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function qt_decode_json(?string $value, array $fallback = []): array
{
    if (!$value) return $fallback;
    $decoded = json_decode($value, true);
    return is_array($decoded) ? $decoded : $fallback;
}

function qt_current_admin(): ?array
{
    return isset($_SESSION['qt_admin']) && is_array($_SESSION['qt_admin'])
        ? $_SESSION['qt_admin']
        : null;
}

function qt_require_admin(): array
{
    $admin = qt_current_admin();
    if (!$admin) {
        qt_json(['ok' => false, 'message' => 'Your session has expired. Please sign in again.'], 401);
    }
    return $admin;
}

function qt_require_admin_page(): array
{
    $admin = qt_current_admin();
    if (!$admin) {
        header('Location: login.php');
        exit;
    }
    return $admin;
}

function qt_require_csrf(): void
{
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $saved = $_SESSION['qt_csrf'] ?? '';
    if (!$sent || !$saved || !hash_equals((string)$saved, (string)$sent)) {
        qt_json(['ok' => false, 'message' => 'Security check failed. Refresh the page and try again.'], 419);
    }
}

function qt_slugify(string $value): string
{
    $value = strtolower(trim($value));
    $value = preg_replace('/[^a-z0-9]+/', '-', $value) ?? '';
    return trim($value, '-') ?: 'member';
}

function qt_upload_image(string $field, string $folder): ?string
{
    if (!isset($_FILES[$field]) || !is_array($_FILES[$field])) return null;
    $file = $_FILES[$field];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return null;
    if (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
        throw new RuntimeException('The image upload failed. Please try again.');
    }
    if (($file['size'] ?? 0) > 8 * 1024 * 1024) {
        throw new RuntimeException('Images must be 8 MB or smaller.');
    }

    $tmp = $file['tmp_name'] ?? '';
    if (!$tmp || !is_uploaded_file($tmp)) {
        throw new RuntimeException('The uploaded file could not be verified.');
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmp);
    $allowed = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];
    if (!isset($allowed[$mime])) {
        throw new RuntimeException('Use a JPG, PNG, WEBP, or GIF image.');
    }

    $folder = preg_replace('/[^a-z0-9_-]/i', '', $folder) ?: 'general';
    $base = dirname(__DIR__) . '/uploads/' . $folder;
    if (!is_dir($base) && !mkdir($base, 0755, true) && !is_dir($base)) {
        throw new RuntimeException('The upload folder could not be created.');
    }

    $filename = bin2hex(random_bytes(12)) . '.' . $allowed[$mime];
    $destination = $base . '/' . $filename;
    if (!move_uploaded_file($tmp, $destination)) {
        throw new RuntimeException('The server could not save the uploaded image.');
    }
    return '../uploads/' . $folder . '/' . $filename;
}


function qt_ensure_client_testimonials_table(PDO $pdo): void
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS client_testimonials (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        client_name VARCHAR(120) NOT NULL,
        client_role VARCHAR(160) NOT NULL DEFAULT '',
        rating TINYINT UNSIGNED NOT NULL,
        message TEXT NOT NULL,
        status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
        submitter_fingerprint CHAR(64) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_client_testimonials_status_created (status, created_at),
        KEY idx_client_testimonials_fingerprint_created (submitter_fingerprint, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}

/**
 * Adds only the newly introduced Website Content categories to existing
 * installations. Existing user-managed records are never overwritten.
 */
function qt_ensure_new_content_defaults(PDO $pdo): void
{
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $marker = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = 'qt_content_defaults_v1' LIMIT 1");
    $marker->execute();
    if ($marker->fetchColumn() !== false) return;

    $seedPath = dirname(__DIR__) . '/database/seed-data.json';
    if (!is_file($seedPath)) return;
    $seed = json_decode((string)file_get_contents($seedPath), true);
    if (!is_array($seed) || !is_array($seed['content'] ?? null)) return;

    $countStmt = $pdo->prepare('SELECT COUNT(*) FROM content_items WHERE module = ?');
    $insert = $pdo->prepare(
        'INSERT INTO content_items (module,title,subtitle,description,image_path,data_json,sort_order,is_active)
         VALUES (?,?,?,?,?,?,?,1)'
    );

    foreach (['school', 'facebook'] as $module) {
        $countStmt->execute([$module]);
        if ((int)$countStmt->fetchColumn() > 0) continue;

        foreach ($seed['content'] as $item) {
            if (($item['module'] ?? '') !== $module) continue;
            $insert->execute([
                $module,
                (string)($item['title'] ?? ''),
                (string)($item['subtitle'] ?? ''),
                (string)($item['description'] ?? ''),
                (string)($item['image_path'] ?? ''),
                json_encode($item['data'] ?? [], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                (int)($item['sort_order'] ?? 0)
            ]);
        }
    }

    $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES ('qt_content_defaults_v1', '1')
                   ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)")->execute();
}

function qt_public_member(array $row): array
{
    return [
        'id' => (int)$row['id'],
        'slug' => $row['slug'],
        'name' => $row['name'],
        'role' => $row['role'],
        'description' => $row['description'],
        'image_path' => $row['image_path'],
        'social_links' => qt_decode_json($row['social_links'] ?? '{}'),
        'profile_data' => qt_decode_json($row['profile_data'] ?? '{}'),
        'sort_order' => (int)$row['sort_order'],
    ];
}

function qt_public_content_item(array $row): array
{
    return [
        'id' => (int)$row['id'],
        'module' => $row['module'],
        'title' => $row['title'],
        'subtitle' => $row['subtitle'],
        'description' => $row['description'],
        'image_path' => $row['image_path'],
        'data' => qt_decode_json($row['data_json'] ?? '{}'),
        'sort_order' => (int)$row['sort_order'],
    ];
}
