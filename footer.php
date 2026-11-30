<?php
/** Quadra Tech footer: original HTML footer plus the original ordered scripts. */
if (is_front_page()) {
?>
<footer class="footer">
        <div class="footer-content">
            <span class="footer-title">QUADRA TECH</span>
            <p>Copyright @2026 <a href="#">WORD PRESS</a>. <br> All Rights Reserved.</p>
        </div>
    </footer>
<?php
    if (function_exists('portfolio2k26_print_interactions')) portfolio2k26_print_interactions();
}
wp_footer();
?>
</body>
</html>
