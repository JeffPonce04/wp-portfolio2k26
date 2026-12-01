<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

try {
    $pdo = qt_db();
    qt_ensure_schema($pdo);
    qt_ensure_seed_data($pdo);
    qt_ensure_client_testimonials_table($pdo);
    qt_ensure_new_content_defaults($pdo);

    $members = $pdo->query('SELECT * FROM team_members WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
    $gallery = $pdo->query('SELECT id, title, caption, image_path, sort_order FROM gallery_items WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
    $contentRows = $pdo->query('SELECT * FROM content_items WHERE is_active = 1 ORDER BY module ASC, sort_order ASC, id ASC')->fetchAll();
    $settingsRows = $pdo->query('SELECT setting_key, setting_value FROM site_settings')->fetchAll();

    $content = [
        'school' => [], 'technology' => [], 'projects' => [], 'process' => [],
        'services' => [], 'achievements' => [], 'blog' => [], 'facebook' => [],
        'testimonials' => []
    ];
    foreach ($contentRows as $row) {
        // Old administrator-entered testimonial cards are intentionally ignored.
        // Public testimonials now come only from client submissions in MySQL.
        if ($row['module'] === 'testimonials') continue;
        $item = qt_public_content_item($row);
        if (array_key_exists($item['module'], $content)) {
            $content[$item['module']][] = $item;
        }
    }

    $testimonialRows = $pdo->query(
        "SELECT id, client_name, client_role, rating, message, created_at
         FROM client_testimonials WHERE status = 'approved'
         ORDER BY created_at DESC, id DESC"
    )->fetchAll();
    foreach ($testimonialRows as $row) {
        $content['testimonials'][] = [
            'id' => (int)$row['id'],
            'module' => 'testimonials',
            'title' => $row['client_name'],
            'subtitle' => $row['client_role'],
            'description' => $row['message'],
            'image_path' => '',
            'data' => ['rating' => (int)$row['rating'], 'created_at' => $row['created_at']],
            'sort_order' => 0
        ];
    }

    $publicGallery = array_map(static function ($row) {
        return [
            'id' => (int)$row['id'],
            'title' => $row['title'],
            'caption' => $row['caption'],
            'src' => qt_resolve_asset_path((string) ($row['image_path'] ?? '')),
            'role' => $row['caption'],
        ];
    }, $gallery);

    qt_json([
        'ok' => true,
        'members' => array_map('qt_public_member', $members),
        'gallery' => $publicGallery,
        'content' => $content,
        'settings' => array_column($settingsRows, 'setting_value', 'setting_key'),
    ]);
} catch (Throwable $e) {
    error_log('Quadra Tech public content error: ' . $e->getMessage());
    qt_json(['ok' => false, 'message' => 'Content database is not configured yet.'], 503);
}
