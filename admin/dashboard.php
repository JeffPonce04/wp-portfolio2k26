<?php

declare(strict_types=1);
require_once __DIR__ . '/../api/bootstrap.php';
$admin = qt_require_admin_page();
?>
<!doctype html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Dashboard · Quadra Tech</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <link rel="stylesheet" href="assets/admin.css">
</head>

<body class="dashboard-page">
    <div class="dashboard-layout">
        <aside class="sidebar" id="sidebar">
            <a class="sidebar-brand" href="<?= esc_url(home_url('/')) ?>">
                <img src="../assets/images/logo.png" alt="Quadra Tech">
                <span><strong>QUADRA TECH</strong><small>ADMIN CONSOLE</small></span>
            </a>
            <div class="sidebar-label">WORKSPACE</div>
            <nav class="sidebar-nav">
                <button class="side-link active" data-view="overview"><i class="fa-solid fa-grid-2"></i><span>Overview</span></button>
                <button class="side-link" data-view="members"><i class="fa-solid fa-people-group"></i><span>About Us</span><b id="memberCount">04</b></button>
                <button class="side-link" data-view="profiles"><i class="fa-regular fa-id-card"></i><span>Profiles</span></button>
                <button class="side-link" data-view="gallery"><i class="fa-regular fa-images"></i><span>Our Gallery</span><b id="galleryCount">09</b></button>
                <button class="side-link" data-view="content"><i class="fa-solid fa-layer-group"></i><span>Website Content</span></button>
                <button class="side-link" data-view="testimonials"><i class="fa-solid fa-comments"></i><span>Client Testimonials</span></button>
                <button class="side-link" data-view="home"><i class="fa-solid fa-panorama"></i><span>Home / Cover Page</span></button>
                <button class="side-link" data-view="contact-footer"><i class="fa-solid fa-address-card"></i><span>Contact & Footer</span></button>
                <button class="side-link" data-view="settings"><i class="fa-solid fa-sliders"></i><span>Section Settings</span></button>
            </nav>
            <div class="sidebar-spacer"></div>
            <div class="sidebar-help">
                <div class="help-icon"><i class="fa-regular fa-circle-question"></i></div>
                <strong>Need a hand?</strong>
                <p>Use the content editor to keep your website up to date.</p>
                <a href="<?= esc_url(portfolio2k26_asset_url('README-MYSQL-SETUP.md')) ?>" target="_blank">Setup guide <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
            </div>
            <div class="sidebar-user">
                <div class="user-avatar"><i class="fa-solid fa-user-shield"></i></div>
                <div class="user-meta"><strong><?= htmlspecialchars($admin['name'] ?? 'Administrator') ?></strong><small>Administrator</small></div>
                <button id="logoutButton" class="icon-button" title="Sign out" aria-label="Sign out"><i class="fa-solid fa-arrow-right-from-bracket"></i></button>
            </div>
        </aside>

        <main class="dashboard-main">
            <header class="topbar">
                <button class="mobile-menu" id="mobileMenu" aria-label="Open menu"><i class="fa-solid fa-bars"></i></button>
                <div class="topbar-title"><span class="eyebrow">QUADRA TECH / CONTROL CENTER</span>
                    <h1 id="viewTitle">Overview</h1>
                </div>
                <div class="topbar-actions">
                    <span class="live-status"><i></i> System online</span>
                    <a class="view-site" href="<?= esc_url(home_url('/')) ?>" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> View website</a>
                </div>
            </header>
            <section class="workspace" id="workspace" aria-live="polite">
                <div class="loading-state"><span class="spinner"></span> Loading your dashboard…</div>
            </section>
        </main>
    </div>
    <div class="modal-layer" id="modalLayer" hidden>
        <div class="modal-backdrop" data-modal-close></div>
        <section class="editor-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
            <header class="modal-header">
                <div><span class="eyebrow">CONTENT EDITOR</span>
                    <h2 id="modalTitle">Edit content</h2>
                </div><button class="icon-button" data-modal-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
            </header>
            <div class="modal-body" id="modalBody"></div>
            <footer class="modal-footer"><button class="btn btn-quiet" data-modal-close>Cancel</button><button class="btn btn-primary" id="modalSave"><i class="fa-regular fa-floppy-disk"></i> Save changes</button></footer>
        </section>
    </div>
    <div class="toast-region" id="toastRegion" aria-live="polite"></div>
    <script>
        window.QT_ADMIN_CONFIG = {
            api: <?= json_encode(portfolio2k26_asset_url('api/admin/manage.php')) ?>,
            auth: <?= json_encode(portfolio2k26_asset_url('api/auth')) ?>,
            csrf: <?= json_encode($_SESSION['qt_csrf'] ?? '') ?>,
            admin: <?= json_encode($admin, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>
        };
    </script>
    <script src="assets/admin.js?v=20261201-1530"></script>
</body>

</html>