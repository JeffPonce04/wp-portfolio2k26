<?php
/**
 * Quadra Tech Articles page, rendered from the supplied blog.html source.
 */
get_header();
?>
<div id="portfolio2k26-articles-root">
    <?php echo do_shortcode(portfolio2k26_articles_content_default()); ?>
</div>
<?php get_footer(); ?>
