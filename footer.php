<?php
/**
 * Quadra Tech footer hook.
 * Keep the original portfolio footer in template-default.html, then print
 * WordPress footer scripts and close the document cleanly.
 */
if (function_exists('portfolio2k26_print_interactions')) {
    portfolio2k26_print_interactions();
}
wp_footer();
?>
</body>
</html>
