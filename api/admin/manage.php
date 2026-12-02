<?php

declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';

$admin = qt_require_admin();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = qt_db();

    if ($method === 'GET') {
        $module = (string)($_GET['module'] ?? 'overview');

        // CLIENT TESTIMONIALS - ADMIN DATABASE FETCH
        if ($module === 'testimonials') {

            qt_ensure_client_testimonials_table($pdo);

            $rows = $pdo->query("
        SELECT
            id,
            client_name,
            client_role,
            rating,
            message,
            status,
            created_at,
            updated_at
        FROM client_testimonials
        ORDER BY created_at DESC, id DESC
    ")->fetchAll();

            qt_json([
                'ok' => true,
                'items' => $rows
            ]);
        }


        if ($module === 'testimonials') {
            qt_ensure_client_testimonials_table($pdo);
            $rows = $pdo->query("SELECT id, client_name, client_role, rating, message, status, created_at, updated_at
                                 FROM client_testimonials ORDER BY created_at DESC, id DESC")->fetchAll();
            qt_json(['ok' => true, 'items' => $rows]);
        }

        if ($module === 'overview') {
            $stats = [];
            $stats['members'] = (int)$pdo->query('SELECT COUNT(*) FROM team_members WHERE is_active = 1')->fetchColumn();
            $stats['gallery'] = (int)$pdo->query('SELECT COUNT(*) FROM gallery_items WHERE is_active = 1')->fetchColumn();
            $stats['projects'] = (int)$pdo->query("SELECT COUNT(*) FROM content_items WHERE module = 'projects' AND is_active = 1")->fetchColumn();
            $stats['content'] = (int)$pdo->query('SELECT COUNT(*) FROM content_items WHERE is_active = 1')->fetchColumn();
            $lastLogin = $pdo->prepare('SELECT last_login FROM admin_users WHERE id = ?');
            $lastLogin->execute([$admin['id']]);
            qt_json(['ok' => true, 'stats' => $stats, 'last_login' => $lastLogin->fetchColumn()]);
        }

        if ($module === 'members' || $module === 'profiles') {
            $rows = $pdo->query('SELECT * FROM team_members ORDER BY sort_order ASC, id ASC')->fetchAll();
            qt_json(['ok' => true, 'items' => array_map('qt_public_member', $rows)]);
        }

        if ($module === 'gallery') {
            $rows = $pdo->query('SELECT * FROM gallery_items ORDER BY sort_order ASC, id ASC')->fetchAll();
            qt_json(['ok' => true, 'items' => $rows]);
        }

        if ($module === 'content') {
            qt_ensure_new_content_defaults($pdo);
            $category = trim((string)($_GET['category'] ?? ''));
            if ($category !== '') {
                $stmt = $pdo->prepare('SELECT * FROM content_items WHERE module = ? ORDER BY sort_order ASC, id ASC');
                $stmt->execute([$category]);
                $rows = $stmt->fetchAll();
            } else {
                $rows = $pdo->query('SELECT * FROM content_items ORDER BY module ASC, sort_order ASC, id ASC')->fetchAll();
            }
            qt_json(['ok' => true, 'items' => array_map('qt_public_content_item', $rows)]);
        }

        if ($module === 'settings') {
            $rows = $pdo->query('SELECT setting_key, setting_value FROM site_settings')->fetchAll();

            qt_json([
                'ok' => true,
                'settings' => array_column($rows, 'setting_value', 'setting_key')
            ]);
        }

        qt_json(['ok' => false, 'message' => 'Unknown content module.'], 404);
    }

    if ($method !== 'POST') {
        qt_json(['ok' => false, 'message' => 'Method not allowed.'], 405);
    }

    qt_require_csrf();

    $raw = file_get_contents('php://input');
    $input = json_decode($raw, true);
    if (!is_array($input)) $input = $_POST;

    $action = (string)($input['action'] ?? '');
    $module = (string)($input['module'] ?? '');
    $id = (int)($input['id'] ?? 0);
    $payload = $input['payload'] ?? [];
    if (is_string($payload)) {
        $decoded = json_decode($payload, true);
        $payload = is_array($decoded) ? $decoded : [];
    }
    if (!is_array($payload)) $payload = [];

    if ($module === 'account' && $action === 'change-password') {
        $current = (string)($payload['current_password'] ?? '');
        $new = (string)($payload['new_password'] ?? '');
        if (strlen($new) < 10) {
            qt_json(['ok' => false, 'message' => 'Use a new password with at least 10 characters.'], 422);
        }
        $stmt = $pdo->prepare('SELECT password_hash FROM admin_users WHERE id = ?');
        $stmt->execute([$admin['id']]);
        $hash = (string)$stmt->fetchColumn();
        if (!$hash || !password_verify($current, $hash)) {
            qt_json(['ok' => false, 'message' => 'Your current password is incorrect.'], 422);
        }
        $pdo->prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($new, PASSWORD_DEFAULT), $admin['id']]);
        qt_json(['ok' => true, 'message' => 'Your password has been updated.']);
    }

    if ($module === 'settings' && $action === 'save') {
        foreach ($payload as $key => $value) {
            $key = preg_replace('/[^a-z0-9_]/i', '', (string)$key);
            if ($key === '') continue;
            $stmt = $pdo->prepare(
                'INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
            );
            $stmt->execute([$key, is_scalar($value) ? (string)$value : json_encode($value)]);
        }
        qt_json(['ok' => true, 'message' => 'Website settings saved.']);
    }

    if ($module === 'members' && $action === 'delete') {
        if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid team member.'], 422);
        $pdo->prepare('DELETE FROM team_members WHERE id = ?')->execute([$id]);
        qt_json(['ok' => true, 'message' => 'Team member deleted.']);
    }

    if ($module === 'members' && ($action === 'create' || $action === 'update')) {
        $name = trim((string)($payload['name'] ?? ''));
        $role = trim((string)($payload['role'] ?? ''));
        $description = trim((string)($payload['description'] ?? ''));
        if ($name === '' || $role === '') qt_json(['ok' => false, 'message' => 'Name and role are required.'], 422);

        $social = $payload['social_links'] ?? [];
        if (!is_array($social)) $social = [];
        $profile = $payload['profile_data'] ?? [];
        if (!is_array($profile)) $profile = [];
        $image = qt_upload_image('image', 'team');

        if ($action === 'create') {
            $baseSlug = qt_slugify($name);
            $slug = $baseSlug;
            $suffix = 2;
            while (true) {
                $check = $pdo->prepare('SELECT COUNT(*) FROM team_members WHERE slug = ?');
                $check->execute([$slug]);
                if ((int)$check->fetchColumn() === 0) break;
                $slug = $baseSlug . '-' . $suffix++;
            }
            $count = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM team_members')->fetchColumn();
            $stmt = $pdo->prepare(
                'INSERT INTO team_members (slug, name, role, description, image_path, social_links, profile_data, sort_order, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)'
            );
            $stmt->execute([
                $slug,
                $name,
                $role,
                $description,
                $image ?: '../assets/images/logo.png',
                json_encode($social, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                json_encode($profile, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                $count + 1
            ]);
            qt_json(['ok' => true, 'message' => 'Team member added.', 'id' => (int)$pdo->lastInsertId()]);
        }

        if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid team member.'], 422);
        if ($image) {
            $stmt = $pdo->prepare('UPDATE team_members SET name=?, role=?, description=?, image_path=?, social_links=? WHERE id=?');
            $stmt->execute([$name, $role, $description, $image, json_encode($social), $id]);
        } else {
            $stmt = $pdo->prepare('UPDATE team_members SET name=?, role=?, description=?, social_links=? WHERE id=?');
            $stmt->execute([$name, $role, $description, json_encode($social), $id]);
        }
        qt_json(['ok' => true, 'message' => 'Team member updated.']);
    }

    if ($module === 'profiles' && $action === 'upload-image') {
        $image = qt_upload_image('image', 'profiles');
        if (!$image) qt_json(['ok' => false, 'message' => 'Choose an image to upload.'], 422);
        qt_json(['ok' => true, 'path' => $image]);
    }

    if ($module === 'profiles' && $action === 'update') {
        if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid profile.'], 422);
        $profile = $payload['profile_data'] ?? [];
        if (!is_array($profile)) qt_json(['ok' => false, 'message' => 'Profile information is invalid.'], 422);
        $stmt = $pdo->prepare('UPDATE team_members SET description = ?, profile_data = ? WHERE id = ?');
        $stmt->execute([
            trim((string)($payload['description'] ?? '')),
            json_encode($profile, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            $id
        ]);
        qt_json(['ok' => true, 'message' => 'Profile details saved.']);
    }

    if ($module === 'gallery' && $action === 'delete') {
        if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid gallery item.'], 422);
        $pdo->prepare('DELETE FROM gallery_items WHERE id = ?')->execute([$id]);
        qt_json(['ok' => true, 'message' => 'Gallery image deleted.']);
    }

    if ($module === 'gallery' && ($action === 'create' || $action === 'update')) {
        $title = trim((string)($payload['title'] ?? ''));
        $caption = trim((string)($payload['caption'] ?? ''));
        $image = qt_upload_image('image', 'gallery');
        $existingPath = trim((string)($payload['image_path'] ?? ''));
        if ($title === '') qt_json(['ok' => false, 'message' => 'Add a title for this image.'], 422);

        if ($action === 'create') {
            $imagePath = $image ?: $existingPath;
            if ($imagePath === '') qt_json(['ok' => false, 'message' => 'Choose an image to upload.'], 422);
            $count = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM gallery_items')->fetchColumn();
            $stmt = $pdo->prepare('INSERT INTO gallery_items (title, caption, image_path, sort_order, is_active) VALUES (?, ?, ?, ?, 1)');
            $stmt->execute([$title, $caption, $imagePath, $count + 1]);
            qt_json(['ok' => true, 'message' => 'Gallery image added.']);
        }

        if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid gallery item.'], 422);
        if ($image) {
            $stmt = $pdo->prepare('UPDATE gallery_items SET title=?, caption=?, image_path=? WHERE id=?');
            $stmt->execute([$title, $caption, $image, $id]);
        } elseif ($existingPath !== '') {
            $stmt = $pdo->prepare('UPDATE gallery_items SET title=?, caption=?, image_path=? WHERE id=?');
            $stmt->execute([$title, $caption, $existingPath, $id]);
        } else {
            $stmt = $pdo->prepare('UPDATE gallery_items SET title=?, caption=? WHERE id=?');
            $stmt->execute([$title, $caption, $id]);
        }
        qt_json(['ok' => true, 'message' => 'Gallery image updated.']);
    }

    if ($module === 'testimonials') {
        qt_ensure_client_testimonials_table($pdo);

        if ($action === 'delete') {
            if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid testimonial.'], 422);
            $pdo->prepare('DELETE FROM client_testimonials WHERE id = ?')->execute([$id]);
            qt_json(['ok' => true, 'message' => 'Client testimonial deleted.']);
        }

        if ($action === 'approve' || $action === 'reject') {
            if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid testimonial.'], 422);
            $status = $action === 'approve' ? 'approved' : 'rejected';
            $pdo->prepare('UPDATE client_testimonials SET status = ? WHERE id = ?')->execute([$status, $id]);
            qt_json(['ok' => true, 'message' => $status === 'approved' ? 'Testimonial published.' : 'Testimonial moved to rejected.']);
        }

        if ($action === 'update') {
            if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid testimonial.'], 422);
            $name = trim((string)($payload['client_name'] ?? ''));
            $role = trim((string)($payload['client_role'] ?? ''));
            $message = trim((string)($payload['message'] ?? ''));
            $rating = (int)($payload['rating'] ?? 0);
            if ($name === '' || strlen($name) > 120) qt_json(['ok' => false, 'message' => 'Enter a client name (maximum 120 characters).'], 422);
            if (strlen($role) > 160) qt_json(['ok' => false, 'message' => 'Role or company must be 160 characters or fewer.'], 422);
            if ($rating < 1 || $rating > 5) qt_json(['ok' => false, 'message' => 'Rating must be between 1 and 5 stars.'], 422);
            if (strlen($message) < 10 || strlen($message) > 2000) qt_json(['ok' => false, 'message' => 'The testimonial must be between 10 and 2,000 characters.'], 422);
            $pdo->prepare('UPDATE client_testimonials SET client_name=?, client_role=?, rating=?, message=? WHERE id=?')
                ->execute([$name, $role, $rating, $message, $id]);
            qt_json(['ok' => true, 'message' => 'Client testimonial updated.']);
        }
    }

    $validModules = ['school', 'technology', 'projects', 'process', 'services', 'achievements', 'blog', 'facebook'];
    if ($module === 'content' && $action === 'delete') {
        if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid content item.'], 422);
        $pdo->prepare('DELETE FROM content_items WHERE id = ?')->execute([$id]);
        qt_json(['ok' => true, 'message' => 'Website content deleted.']);
    }

    if ($module === 'content' && ($action === 'create' || $action === 'update')) {
        $category = (string)($payload['category'] ?? '');
        if (!in_array($category, $validModules, true)) qt_json(['ok' => false, 'message' => 'Choose a valid content category.'], 422);
        $title = trim((string)($payload['title'] ?? ''));
        if ($title === '') qt_json(['ok' => false, 'message' => 'A title is required.'], 422);
        $subtitle = trim((string)($payload['subtitle'] ?? ''));
        $description = trim((string)($payload['description'] ?? ''));
        $image = qt_upload_image('image', 'content');
        $imagePath = $image ?: trim((string)($payload['image_path'] ?? ''));
        $data = $payload['data'] ?? [];
        if (is_string($data)) {
            $decoded = json_decode($data, true);
            if (!is_array($decoded)) qt_json(['ok' => false, 'message' => 'Extra fields must contain valid JSON.'], 422);
            $data = $decoded;
        }
        if (!is_array($data)) $data = [];

        if ($action === 'create') {
            $countStmt = $pdo->prepare('SELECT COALESCE(MAX(sort_order), 0) FROM content_items WHERE module = ?');
            $countStmt->execute([$category]);
            $stmt = $pdo->prepare('INSERT INTO content_items (module, title, subtitle, description, image_path, data_json, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)');
            $stmt->execute([$category, $title, $subtitle, $description, $imagePath, json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), (int)$countStmt->fetchColumn() + 1]);
            qt_json(['ok' => true, 'message' => 'Website content added.']);
        }

        if ($id < 1) qt_json(['ok' => false, 'message' => 'Invalid content item.'], 422);
        $stmt = $pdo->prepare('UPDATE content_items SET module=?, title=?, subtitle=?, description=?, image_path=?, data_json=? WHERE id=?');
        $stmt->execute([$category, $title, $subtitle, $description, $imagePath, json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), $id]);
        qt_json(['ok' => true, 'message' => 'Website content updated.']);
    }

    qt_json(['ok' => false, 'message' => 'Unsupported action.'], 400);
} catch (Throwable $e) {
    error_log('Quadra Tech admin manage error: ' . $e->getMessage());
    $message = $e instanceof RuntimeException ? $e->getMessage() : 'The request could not be completed. Check the server configuration and try again.';
    qt_json(['ok' => false, 'message' => $message], 500);
}
