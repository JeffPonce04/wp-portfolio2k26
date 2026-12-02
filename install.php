<?php
declare(strict_types=1);
require_once __DIR__ . '/config/database.php';

function install_page(string $title, string $body, bool $success = false): never
{
    $accent = $success ? '#8df0c0' : '#ffcf75';
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . htmlspecialchars($title) . ' · Quadra Tech</title><style>
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#070a10;color:#eef2f8;font:15px/1.6 Inter,system-ui,sans-serif}
    .panel{width:min(680px,100%);padding:36px;border:1px solid #263244;border-radius:24px;background:linear-gradient(145deg,#121a27,#0b1019);box-shadow:0 28px 90px #0008}
    .mark{width:54px;height:54px;border-radius:17px;display:grid;place-items:center;background:linear-gradient(135deg,#e2b76b,#7b592d);color:#10131a;font-weight:900;letter-spacing:.08em}
    h1{margin:22px 0 8px;font-size:30px;line-height:1.15}p{color:#aab6c8}.status{color:' . $accent . ';font-weight:700}
    .credentials{margin:22px 0;padding:18px;border-radius:14px;background:#080d15;border:1px solid #263244}
    code{color:#f4d9a3;font-size:15px}a{color:#f4d9a3} .small{font-size:13px;color:#8290a4}
    </style></head><body><main class="panel"><div class="mark">QT</div><h1>' . htmlspecialchars($title) . '</h1>' . $body . '</main></body></html>';
    exit;
}

try {
    $pdo = null;
    try {
        // Shared hosting commonly creates the database for you and does not grant CREATE DATABASE.
        $pdo = new PDO(
            'mysql:host=' . QT_DB_HOST . ';dbname=' . QT_DB_NAME . ';charset=' . QT_DB_CHARSET,
            QT_DB_USER,
            QT_DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
        );
    } catch (PDOException $databaseMissing) {
        $server = new PDO(
            'mysql:host=' . QT_DB_HOST . ';charset=' . QT_DB_CHARSET,
            QT_DB_USER,
            QT_DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );
        $dbName = str_replace('`', '``', QT_DB_NAME);
        $server->exec('CREATE DATABASE IF NOT EXISTS `' . $dbName . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        $pdo = new PDO(
            'mysql:host=' . QT_DB_HOST . ';dbname=' . QT_DB_NAME . ';charset=' . QT_DB_CHARSET,
            QT_DB_USER,
            QT_DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
        );
    }

    $schema = file_get_contents(__DIR__ . '/database/schema.sql');
    if ($schema === false) throw new RuntimeException('The database schema file is missing.');
    $statements = preg_split('/;\s*(?:\r?\n|$)/', trim($schema));
    foreach ($statements as $statement) {
        $statement = trim($statement);
        if ($statement !== '') $pdo->exec($statement);
    }

    $count = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    if ($count > 0) {
        install_page('Quadra Tech is already installed', '<p class="status">The CMS setup is locked because an administrator account already exists.</p><p>Go to the administrator sign-in page to manage your website.</p><p><a href="admin/login.php">Open Admin Sign In →</a></p><p class="small">For security, remove install.php from your hosting after setup.</p>', true);
    }

    $seedPath = __DIR__ . '/database/seed-data.json';
    $seed = json_decode((string)file_get_contents($seedPath), true);
    if (!is_array($seed)) throw new RuntimeException('The starter content file could not be read.');

    $pdo->beginTransaction();
    try {
        if ((int)$pdo->query('SELECT COUNT(*) FROM team_members')->fetchColumn() === 0) {
            $memberInsert = $pdo->prepare('INSERT INTO team_members (slug,name,role,description,image_path,social_links,profile_data,sort_order,is_active) VALUES (?,?,?,?,?,?,?,?,?)');
            foreach (($seed['members'] ?? []) as $m) {
                $memberInsert->execute([
                    $m['slug'], $m['name'], $m['role'], $m['description'], $m['image_path'],
                    json_encode($m['social_links'] ?? []), json_encode($m['profile_data'] ?? []),
                    (int)($m['sort_order'] ?? 0), 1
                ]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM gallery_items')->fetchColumn() === 0) {
            $galleryInsert = $pdo->prepare('INSERT INTO gallery_items (title,caption,image_path,sort_order,is_active) VALUES (?,?,?,?,1)');
            foreach (($seed['gallery'] ?? []) as $g) {
                $galleryInsert->execute([$g['title'], $g['caption'], $g['image_path'], (int)$g['sort_order']]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM content_items')->fetchColumn() === 0) {
            $contentInsert = $pdo->prepare('INSERT INTO content_items (module,title,subtitle,description,image_path,data_json,sort_order,is_active) VALUES (?,?,?,?,?,?,?,1)');
            foreach (($seed['content'] ?? []) as $item) {
                $contentInsert->execute([
                    $item['module'], $item['title'], $item['subtitle'], $item['description'],
                    $item['image_path'], json_encode($item['data'] ?? []), (int)$item['sort_order']
                ]);
            }
        }

        if ((int)$pdo->query('SELECT COUNT(*) FROM site_settings')->fetchColumn() === 0) {
            $settingInsert = $pdo->prepare('INSERT INTO site_settings (setting_key,setting_value) VALUES (?,?)');
            foreach (($seed['settings'] ?? []) as $key => $value) {
                $settingInsert->execute([$key, (string)$value]);
            }
        }

        $hash = password_hash('QuadraTech2k26', PASSWORD_DEFAULT);
        $pdo->prepare('INSERT INTO admin_users (username, password_hash, display_name) VALUES (?, ?, ?)')
            ->execute(['QuadraTech', $hash, 'Quadra Tech Administrator']);
        $pdo->commit();
    } catch (Throwable $seedError) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $seedError;
    }

    install_page(
        'Your Quadra Tech CMS is ready',
        '<p class="status">Database tables and starter website content were created successfully.</p>
        <div class="credentials"><strong>Initial administrator sign-in</strong><br>Username: <code>QuadraTech</code><br>Password: <code>QuadraTech2k26</code></div>
        <p>Sign in, open the dashboard, and change your password under <strong>Account Security</strong>.</p>
        <p><a href="admin/login.php">Go to Admin Sign In →</a></p>
        <p class="small">After confirming that the dashboard works, delete install.php from your hosting. Keep config/database.php private.</p>',
        true
    );
} catch (Throwable $e) {
    error_log('Quadra Tech install error: ' . $e->getMessage());
    install_page(
        'Database setup needs attention',
        '<p>The installer could not complete the setup.</p><div class="credentials"><code>' . htmlspecialchars($e->getMessage()) . '</code></div><p>Check config/database.php, confirm that MySQL is running, and make sure the database user can create or access the database.</p><p class="small">If your hosting provider already created the database, set its exact name, username, and password in config/database.php and run install.php again.</p>'
    );
}
