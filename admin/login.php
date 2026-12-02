<?php
declare(strict_types=1);
require_once __DIR__ . '/../api/bootstrap.php';
if (qt_current_admin()) {
    header('Location: dashboard.php');
    exit;
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Admin Sign In · Quadra Tech</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<link rel="stylesheet" href="assets/admin.css">
</head>
<body class="login-page">
<div class="login-backdrop"><span></span><span></span><span></span></div>
<main class="login-shell">
    <a class="login-back" href="../html/index.html"><i class="fa-solid fa-arrow-left"></i> Back to website</a>
    <section class="login-card">
        <div class="login-brand">
            <img src="../assets/images/logo.png" alt="Quadra Tech">
            <div><span>QUADRA TECH</span><small>CONTROL CENTER</small></div>
        </div>
        <div class="login-heading">
            <span class="eyebrow">SECURE ADMIN ACCESS</span>
            <h1>Welcome <em>back.</em></h1>
            <p>Sign in to manage your website, team profiles, gallery, and content.</p>
        </div>
        <form id="loginForm" autocomplete="on">
            <label for="username">Username</label>
            <div class="login-input"><i class="fa-regular fa-user"></i><input id="username" name="username" type="text" autocomplete="username" placeholder="Enter your username" required></div>
            <label for="password">Password</label>
            <div class="login-input"><i class="fa-solid fa-lock"></i><input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required><button type="button" id="togglePassword" aria-label="Show password"><i class="fa-regular fa-eye"></i></button></div>
            <p class="login-error" id="loginError" role="alert"></p>
            <button class="login-submit" id="loginSubmit" type="submit"><span>Sign in to dashboard</span><i class="fa-solid fa-arrow-right"></i></button>
        </form>
        <div class="login-security"><i class="fa-solid fa-shield-halved"></i><span>Protected administrator session</span></div>
    </section>
    <p class="login-copyright">© 2026 Quadra Tech · Website Management</p>
</main>
<script>
(() => {
  const form = document.getElementById('loginForm');
  const error = document.getElementById('loginError');
  const submit = document.getElementById('loginSubmit');
  const password = document.getElementById('password');
  document.getElementById('togglePassword').addEventListener('click', () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    document.querySelector('#togglePassword i').className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.textContent = '';
    submit.disabled = true;
    submit.querySelector('span').textContent = 'Authenticating…';
    try {
      const response = await fetch('../api/auth/login.php', {
        method: 'POST',
        headers: {'Content-Type':'application/json','Accept':'application/json'},
        body: JSON.stringify({username:form.username.value.trim(), password:password.value})
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || 'Unable to sign in.');
      window.location.href = 'dashboard.php';
    } catch (e) {
      error.textContent = e.message || 'The login service could not be reached.';
      password.value = '';
      password.focus();
    } finally {
      submit.disabled = false;
      submit.querySelector('span').textContent = 'Sign in to dashboard';
    }
  });
})();
</script>
</body>
</html>
