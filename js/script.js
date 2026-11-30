/* ============================================================
   QUADRA TECH PORTFOLIO
   COMPLETE INTERACTIVE ENHANCEMENT SCRIPT

   FEATURES:
   1. Project filtering and search
   2. Interactive technology constellation
   3. Scroll reveal animations
   4. Mouse-following lighting effects
   5. Reading progress indicator
   6. Back-to-top button
   7. Developer command palette (CTRL + K)
   8. Keyboard navigation
   9. Smooth scrolling
   ============================================================ */

(() => {
  'use strict';

  /* ============================================================
     HELPERS
     ============================================================ */

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  document.documentElement.classList.add('qt-motion-ready');

  /* ============================================================
     1. PROJECT EXPLORER: FILTER AND SEARCH
     ============================================================ */

  const projectGrid = $('#qtProjectsGrid');

  const projectCards = projectGrid
    ? $$('.project-card[data-qt-category]', projectGrid)
    : [];

  const filterButtons = $$(
    '.qt-filter[data-qt-filter]'
  );

  const projectSearch = $('#qtProjectSearch');
  const projectCount = $('#qtProjectCount');
  const noProjects = $('#qtNoProjects');
  const featuredProject = $('.qt-featured-project');

  let activeFilter = 'all';

  function applyProjectFilters() {
    if (!projectCards.length) return;

    const query = (
      projectSearch?.value || ''
    ).trim().toLowerCase();

    let visible = 0;

    projectCards.forEach(card => {
      const category = (
        card.dataset.qtCategory || ''
      ).toLowerCase();

      const searchable = card.textContent.toLowerCase();

      const matchesCategory =
        activeFilter === 'all' ||
        category === activeFilter ||
        (
          activeFilter === 'web' &&
          category === 'react'
        );

      const matchesSearch =
        !query || searchable.includes(query);

      const show = matchesCategory && matchesSearch;

      const wasHidden = card.hidden;

      card.hidden = !show;

      if (show) {
        visible++;

        if (wasHidden && !reducedMotion) {
          card.classList.remove('qt-card-enter');

          // Restart entrance animation.
          void card.offsetWidth;

          card.classList.add('qt-card-enter');
        }
      }
    });

    if (projectCount) {
      projectCount.textContent =
        query || activeFilter !== 'all'
          ? `Showing ${visible} of ${projectCards.length} projects`
          : `Showing all ${projectCards.length} projects`;
    }

    if (noProjects) {
      noProjects.hidden = visible !== 0;
    }

    if (featuredProject) {
      const featuredText =
        featuredProject.textContent.toLowerCase();

      const featuredMatchesCategory =
        activeFilter === 'all' ||
        activeFilter === 'web' ||
        activeFilter === 'react';

      const featuredMatchesSearch =
        !query || featuredText.includes(query);

      featuredProject.hidden =
        !(featuredMatchesCategory && featuredMatchesSearch);
    }
  }

  function setActiveFilter(filter, options = {}) {
    activeFilter = filter || 'all';

    filterButtons.forEach(button => {
      const active =
        button.dataset.qtFilter === activeFilter;

      button.classList.toggle('is-active', active);

      button.setAttribute(
        'aria-pressed',
        String(active)
      );
    });

    if (options.clearSearch && projectSearch) {
      projectSearch.value = '';
    }

    applyProjectFilters();
  }

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      setActiveFilter(
        button.dataset.qtFilter,
        { clearSearch: true }
      );
    });
  });

  projectSearch?.addEventListener(
    'input',
    applyProjectFilters
  );

  /* ============================================================
     2. INTERACTIVE TECHNOLOGY CONSTELLATION
     ============================================================ */

  $$('[data-qt-tech]').forEach(node => {
    node.addEventListener('click', () => {
      const filter = node.dataset.qtTech;

      setActiveFilter(filter, {
        clearSearch: true
      });

      $('#projects')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
    });
  });

  /* ============================================================
     3. SCROLL REVEAL ANIMATIONS
     ============================================================ */

  function initializeScrollReveal() {
    const revealElements = $$([
      '.qt-section-heading',
      '.qt-tech-orbit',
      '.qt-tech-copy',
      '.qt-project-tools',
      '.qt-featured-project',
      '#qtProjectsGrid .project-card',
      '.qt-process-step',
      '.qt-process-note'
    ].join(','));

    if (!revealElements.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealElements.forEach(element => {
        element.classList.add(
          'qt-reveal',
          'is-revealed'
        );
      });

      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;

          entry.target.classList.add('is-revealed');

          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -45px 0px'
      }
    );

    revealElements.forEach((element, index) => {
      element.classList.add('qt-reveal');

      // Stagger consecutive cards and timeline steps.
      if (
        element.matches(
          '#qtProjectsGrid .project-card, .qt-process-step'
        )
      ) {
        element.style.setProperty(
          '--qt-delay',
          `${(index % 5) * 100}ms`
        );
      }

      revealObserver.observe(element);
    });
  }

  initializeScrollReveal();

  /* ============================================================
     4. MOUSE-FOLLOWING LIGHT EFFECT
     ============================================================ */

  function initializeMouseEffects() {
    if (reducedMotion) return;

    const glowingElements = $$([
      '.qt-section',
      '.qt-featured-project',
      '.qt-process-step'
    ].join(','));

    glowingElements.forEach(element => {
      let animationFrame = null;

      element.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;

        if (animationFrame) {
          cancelAnimationFrame(animationFrame);
        }

        animationFrame = requestAnimationFrame(() => {
          const rect = element.getBoundingClientRect();

          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;

          element.style.setProperty(
            '--qt-pointer-x',
            `${x}px`
          );

          element.style.setProperty(
            '--qt-pointer-y',
            `${y}px`
          );
        });
      });

      element.addEventListener('pointerleave', () => {
        element.style.setProperty(
          '--qt-pointer-x',
          '50%'
        );

        element.style.setProperty(
          '--qt-pointer-y',
          '50%'
        );
      });
    });
  }

  initializeMouseEffects();

  /* ============================================================
     5. READING PROGRESS AND BACK-TO-TOP
     ============================================================ */

  const progressBar = $('#qtReadingProgressBar');
  const backToTop = $('#qtBackToTop');

  let scrollTicking = false;

  function updateScrollUI() {
    const scrollable =
      document.documentElement.scrollHeight -
      window.innerHeight;

    const progress =
      scrollable > 0
        ? (window.scrollY / scrollable) * 100
        : 0;

    if (progressBar) {
      progressBar.style.width =
        `${Math.min(100, Math.max(0, progress))}%`;
    }

    backToTop?.classList.toggle(
      'is-visible',
      window.scrollY > 650
    );

    scrollTicking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        requestAnimationFrame(updateScrollUI);
        scrollTicking = true;
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'resize',
    updateScrollUI,
    { passive: true }
  );

  window.addEventListener(
    'pageshow',
    updateScrollUI
  );

  updateScrollUI();

  backToTop?.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
  });

  /* ============================================================
     6. DEVELOPER COMMAND PALETTE (CTRL + K)
     ============================================================ */

  const commandOverlay = $('#qtCommandOverlay');
  const commandInput = $('#qtCommandInput');
  const commandList = $('#qtCommandList');

  // Automatically add project titles to the command palette.

  if (commandList) {
    projectCards.forEach((card, index) => {
      const title =
        $('.project-title', card)?.textContent.trim() ||
        `Project ${index + 1}`;

      const category =
        card.dataset.qtCategory || 'project';

      const item = document.createElement('button');

      item.type = 'button';
      item.dataset.qtCommand = 'project';
      item.dataset.qtProjectIndex = String(index);

      const icon = document.createElement('i');

      icon.className =
        category === 'java'
          ? 'fab fa-java'
          : category === 'python'
          ? 'fab fa-python'
          : category === 'react'
          ? 'fab fa-react'
          : 'fas fa-code';

      const label = document.createElement('span');
      label.textContent = title;

      const hint = document.createElement('small');

      hint.textContent =
        `${category.toUpperCase()} · PROJECT`;

      item.append(icon, label, hint);

      commandList.appendChild(item);
    });
  }

  const commandItems = commandList
    ? $$('button[data-qt-command]', commandList)
    : [];

  let previouslyFocused = null;
  let activeCommandIndex = 0;

  function visibleCommandItems() {
    return commandItems.filter(item => !item.hidden);
  }

  /* OPEN COMMAND PALETTE */

  function openCommandPalette() {
    if (!commandOverlay) return;

    previouslyFocused = document.activeElement;

    commandOverlay.classList.add('is-open');

    commandOverlay.setAttribute(
      'aria-hidden',
      'false'
    );

    document.body.classList.add('qt-command-open');

    if (commandInput) {
      commandInput.value = '';

      commandItems.forEach(item => {
        item.hidden = false;
        item.classList.remove('is-current');
      });

      activeCommandIndex = 0;

      setCurrentCommand(0);

      requestAnimationFrame(() => {
        commandInput.focus();
      });
    }
  }

  /* CLOSE COMMAND PALETTE */

  function closeCommandPalette() {
    if (!commandOverlay) return;

    commandOverlay.classList.remove('is-open');

    commandOverlay.setAttribute(
      'aria-hidden',
      'true'
    );

    document.body.classList.remove('qt-command-open');

    if (
      previouslyFocused &&
      typeof previouslyFocused.focus === 'function'
    ) {
      previouslyFocused.focus();
    }
  }

  /* COMMAND NAVIGATION */

  function setCurrentCommand(index) {
    const visible = visibleCommandItems();

    if (!visible.length) return;

    activeCommandIndex =
      (index + visible.length) % visible.length;

    commandItems.forEach(item => {
      item.classList.remove('is-current');
    });

    const current = visible[activeCommandIndex];

    current.classList.add('is-current');

    current.scrollIntoView({
      block: 'nearest'
    });
  }

  /* EXECUTE SELECTED COMMAND */

  function runCommand(item) {
    if (!item) return;

    const target = item.dataset.qtCommand;

    const projectIndex =
      item.dataset.qtProjectIndex;

    closeCommandPalette();

    // Open selected project.

    if (projectIndex !== undefined) {
      const card = projectCards[Number(projectIndex)];

      card?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center'
      });

      if (!reducedMotion) {
        window.setTimeout(() => {
          $('.project-link[data-project]', card)?.click();
        }, 350);
      } else {
        $('.project-link[data-project]', card)?.click();
      }

      return;
    }

    // Navigate to homepage.

    if (target === 'home') {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });

      return;
    }

    // Navigate to selected section.

    const section = document.getElementById(target);

    section?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  /* SEARCH COMMANDS */

  commandInput?.addEventListener('input', () => {
    const query =
      commandInput.value.trim().toLowerCase();

    commandItems.forEach(item => {
      item.hidden =
        !item.textContent.toLowerCase().includes(query);

      item.classList.remove('is-current');
    });

    activeCommandIndex = 0;

    setCurrentCommand(0);
  });

  /* CLICK COMMAND */

  commandItems.forEach(item => {
    item.addEventListener('click', () => {
      runCommand(item);
    });
  });

  /* HOVER COMMAND */

  commandList?.addEventListener('mousemove', event => {
    const item = event.target.closest(
      'button[data-qt-command]'
    );

    if (!item || item.hidden) return;

    const visible = visibleCommandItems();

    setCurrentCommand(
      visible.indexOf(item)
    );
  });

  /* KEYBOARD SHORTCUTS */

  document.addEventListener('keydown', event => {
    const isShortcut =
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === 'k';

    if (isShortcut) {
      event.preventDefault();

      if (commandOverlay?.classList.contains('is-open')) {
        closeCommandPalette();
      } else {
        openCommandPalette();
      }

      return;
    }

    if (!commandOverlay?.classList.contains('is-open')) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeCommandPalette();

    } else if (event.key === 'ArrowDown') {
      event.preventDefault();

      setCurrentCommand(
        activeCommandIndex + 1
      );

    } else if (event.key === 'ArrowUp') {
      event.preventDefault();

      setCurrentCommand(
        activeCommandIndex - 1
      );

    } else if (event.key === 'Enter') {
      event.preventDefault();

      runCommand(
        visibleCommandItems()[activeCommandIndex]
      );
    }
  });

  /* CLOSE WHEN CLICKING OUTSIDE THE PALETTE */

  commandOverlay?.addEventListener('click', event => {
    if (event.target === commandOverlay) {
      closeCommandPalette();
    }
  });

  /* ============================================================
     7. COMMAND PALETTE SUPPORT STYLES
     ============================================================ */

  const style = document.createElement('style');

  style.textContent = `
    body.qt-command-open {
      overflow: hidden;
    }

    .qt-command-list button.is-current {
      background: rgba(255,255,255,.10);
    }
  `;

  document.head.appendChild(style);

  /* ============================================================
     8. INITIALIZE SCROLL UI
     ============================================================ */

  updateScrollUI();

})();