<?php
/** Quadra Tech Articles page, using the supplied original article-reader markup. */
get_header();
$articles_file = get_template_directory() . '/articles-default.html';
if (file_exists($articles_file)) {
    echo '<div id="portfolio2k26-articles-root">';
    echo do_shortcode(file_get_contents($articles_file));
    echo '</div>';
}
get_footer();
