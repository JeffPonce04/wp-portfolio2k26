/* ============================================================
   QUADRA TECH PORTFOLIO — ENHANCEMENT SCRIPT
   Project explorer, spotlight effects, progress, command palette.
   Keeps existing project modal triggers (.project-link[data-project]).
   ============================================================ */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* PROJECT FILTERING + SEARCH */
  const projectGrid = $('#qtProjectsGrid');
  let projectCards = projectGrid ? $$('.project-card[data-qt-category]', projectGrid) : [];
  let featuredProject = $('.qt-projects-premium .qt-featured-project');
  const filterButtons = $$('.qt-filter[data-qt-filter]');
  const searchInput = $('#qtProjectSearch');
  const countOutput = $('#qtProjectCount');
  const emptyMessage = $('#qtNoProjects');
  let activeFilter = 'all';

  function categoryMatches(category, filter) {
    if (filter === 'all') return true;
    return String(category || '').toLowerCase() === filter;
  }

  function applyProjectFilters() {
    if (!projectGrid) return;
    const query = (searchInput?.value || '').trim().toLowerCase();
    let visibleCards = 0;

    projectCards.forEach(card => {
      const category = (card.dataset.qtCategory || '').toLowerCase();
      const text = card.textContent.toLowerCase();
      const matches = categoryMatches(category, activeFilter) && (!query || text.includes(query));
      const wasHidden = card.hidden;
      card.hidden = !matches;
      if (matches) {
        visibleCards += 1;
        if (wasHidden && !reducedMotion) {
          card.classList.remove('qt-card-enter');
          void card.offsetWidth;
          card.classList.add('qt-card-enter');
        }
      }
    });

    let featuredVisible = false;
    if (featuredProject) {
      const featuredCategory = featuredProject.dataset.qtCategory || 'web';
      const featuredText = featuredProject.textContent.toLowerCase();
      featuredVisible = categoryMatches(featuredCategory, activeFilter) && (!query || featuredText.includes(query));
      featuredProject.hidden = !featuredVisible;
    }

    if (countOutput) {
      countOutput.textContent = query || activeFilter !== 'all'
        ? `Showing ${visibleCards} of ${projectCards.length} projects`
        : `Showing all ${projectCards.length} projects`;
    }
    if (emptyMessage) emptyMessage.hidden = visibleCards > 0 || featuredVisible;
  }

  function setActiveFilter(filter, options = {}) {
    activeFilter = filter || 'all';
    filterButtons.forEach(button => {
      const active = button.dataset.qtFilter === activeFilter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (options.clearSearch && searchInput) searchInput.value = '';
    applyProjectFilters();
  }

  filterButtons.forEach(button => {
    button.addEventListener('click', () => setActiveFilter(button.dataset.qtFilter, { clearSearch: true }));
  });
  searchInput?.addEventListener('input', applyProjectFilters);

  /* TECHNOLOGY CONSTELLATION -> PROJECT FILTER */
  $$('[data-qt-tech]').forEach(node => {
    node.addEventListener('click', () => {
      setActiveFilter(node.dataset.qtTech, { clearSearch: true });
      $('#projects')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* TECHNOLOGY DETAIL PANEL */
  const techInfo = {
    java:   { name: 'Java', icon: 'fab fa-java', text: 'Object-oriented and dependable, a strong fit for desktop systems that handle records, inventory, and transactions.' },
    python: { name: 'Python', icon: 'fab fa-python', text: 'Readable and quick to build with, which suits data-driven management systems like fee and record tracking.' },
    web:    { name: 'HTML / CSS / JS', icon: 'fas fa-code', text: 'The foundation of the web: structure, style, and behavior that runs in any browser with no installation.' },
    react:  { name: 'React', icon: 'fab fa-react', text: 'A component-based UI library for building interactive, scalable interfaces across web and mobile platforms.' }
  };
  const techDetail = $('#qtTechDetail');
  let techNodes = $$('[data-qt-tech]');
  let selectedTech = null;

  function renderTechDetail(key) {
    if (!techDetail) return;
    const info = techInfo[key];
    const matches = info ? projectCards.filter(card => (card.dataset.qtCategory || '').toLowerCase() === key) : projectCards;

    $('#qtTechDetailIcon').className = info ? info.icon : 'fas fa-diagram-project';
    $('#qtTechDetailKicker').textContent = info ? 'TECHNOLOGY' : 'OVERVIEW';
    $('#qtTechDetailName').textContent = info ? info.name : 'Our Tech Stack';
    $('#qtTechDetailCount').textContent = `${matches.length} project${matches.length === 1 ? '' : 's'}`;
    $('#qtTechDetailText').textContent = info ? info.text : 'Four technologies, four real projects. Pick a node to see how each one was used.';
    $('#qtTechDetailBtn').firstChild.textContent = info ? 'View projects ' : 'View all projects ';

    const list = $('#qtTechDetailList');
    list.textContent = '';
    matches.forEach(card => {
      const li = document.createElement('li');
      const icon = document.createElement('i');
      icon.className = 'fas fa-check-circle';
      li.append(icon, $('.project-title', card)?.textContent.trim() || 'Project');
      list.appendChild(li);
    });

    techDetail.classList.toggle('is-selected', Boolean(selectedTech && selectedTech === key));
    if (!reducedMotion) {
      techDetail.classList.remove('is-updating');
      void techDetail.offsetWidth;
      techDetail.classList.add('is-updating');
    }
  }

  function bindTechNodes() {
    techNodes.forEach(node => {
      if (node.dataset.qtEnhancementBound === '1') return;
      node.dataset.qtEnhancementBound = '1';
      const key = node.dataset.qtTech;
      node.addEventListener('mouseenter', () => renderTechDetail(key));
      node.addEventListener('focus', () => renderTechDetail(key));
      node.addEventListener('mouseleave', () => renderTechDetail(selectedTech));
      node.addEventListener('blur', () => renderTechDetail(selectedTech));
      node.addEventListener('click', () => {
        selectedTech = key;
        techNodes.forEach(n => n.classList.toggle('is-selected', n === node));
        renderTechDetail(key);
      });
    });
  }

  if (techDetail) {
    bindTechNodes();
    $('#qtTechDetailBtn')?.addEventListener('click', () => {
      setActiveFilter(selectedTech || 'all', { clearSearch: true });
      $('#projects')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    renderTechDetail(null);
  }

  /* PROJECT REVEAL ANIMATION (rebind after CMS replaces cards) */
  let projectRevealObserver = null;
  function bindProjectReveal() {
    const revealCards = $$('.qt-projects-premium .qt-premium-grid .project-card');
    if (!reducedMotion && 'IntersectionObserver' in window) {
      if (!projectRevealObserver) {
        projectRevealObserver = new IntersectionObserver((entries, observer) => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('qt-project-visible');
            observer.unobserve(entry.target);
          });
        }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
      }
      revealCards.forEach(card => {
        card.classList.add('qt-js-reveal');
        if (card.dataset.qtRevealBound !== '1') {
          card.dataset.qtRevealBound = '1';
          projectRevealObserver.observe(card);
        }
      });
    } else {
      revealCards.forEach(card => card.classList.add('qt-project-visible'));
    }
  }
  bindProjectReveal();

  /* FEATURED IMAGE SPOTLIGHT (rebind after CMS replacement) */
  function bindFeaturedSpotlight() {
    const featuredImage = $('.qt-featured-image');
    if (!featuredImage || reducedMotion || featuredImage.dataset.qtSpotlightBound === '1') return;
    featuredImage.dataset.qtSpotlightBound = '1';
    featuredImage.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const rect = featuredImage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      featuredImage.style.setProperty('--qt-mouse-x', `${x}%`);
      featuredImage.style.setProperty('--qt-mouse-y', `${y}%`);
    });
    featuredImage.addEventListener('pointerleave', () => {
      featuredImage.style.setProperty('--qt-mouse-x', '50%');
      featuredImage.style.setProperty('--qt-mouse-y', '50%');
    });
  }
  bindFeaturedSpotlight();

  /* VIEW ALL PROJECTS LINK */
  $$('.qt-featured-secondary').forEach(link => {
    link.addEventListener('click', event => {
      const target = $(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* READING PROGRESS + BACK TO TOP */
  const progressBar = $('#qtReadingProgressBar');
  const backToTop = $('#qtBackToTop');
  let scrollPending = false;
  function updateScrollUI() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    if (progressBar) progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    backToTop?.classList.toggle('is-visible', window.scrollY > 650);
    scrollPending = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollPending) {
      requestAnimationFrame(updateScrollUI);
      scrollPending = true;
    }
  }, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  window.addEventListener('pageshow', updateScrollUI);
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));
  updateScrollUI();

  /* COMMAND PALETTE */
  const commandOverlay = $('#qtCommandOverlay');
  const commandInput = $('#qtCommandInput');
  const commandList = $('#qtCommandList');
  if (commandOverlay && commandList) {
    // Rebuild project shortcuts whenever the CMS updates the project grid.
    function rebuildProjectCommands() {
      commandList.querySelectorAll('button[data-qt-command="project"]').forEach(item => item.remove());
      const currentCards = projectGrid ? $$('.project-card[data-qt-category]', projectGrid) : [];
      currentCards.forEach((card, index) => {
        const title = $('.project-title', card)?.textContent.trim() || `Project ${index + 1}`;
        const category = (card.dataset.qtCategory || 'project').toUpperCase();
        const item = document.createElement('button');
        item.type = 'button';
        item.dataset.qtCommand = 'project';
        item.dataset.qtProjectIndex = String(index);
        const icon = document.createElement('i');
        icon.className = category === 'JAVA' ? 'fab fa-java' : category === 'PYTHON' ? 'fab fa-python' : category === 'REACT' ? 'fab fa-react' : 'fas fa-code';
        const label = document.createElement('span');
        label.textContent = title;
        const hint = document.createElement('small');
        hint.textContent = `${category} · PROJECT`;
        item.append(icon, label, hint);
        commandList.appendChild(item);
      });
    }
    rebuildProjectCommands();
    window.addEventListener('qt:cms-ready', rebuildProjectCommands);

    let previousFocus = null;
    let activeIndex = 0;
    const commandItems = () => $$('button[data-qt-command]', commandList);
    const visibleItems = () => commandItems().filter(item => !item.hidden);

    function setCurrent(index) {
      const items = visibleItems();
      if (!items.length) { activeIndex = 0; return; }
      activeIndex = (index + items.length) % items.length;
      commandItems().forEach(item => item.classList.remove('is-current'));
      items[activeIndex].classList.add('is-current');
      items[activeIndex].scrollIntoView({ block: 'nearest' });
    }

    function openPalette() {
      previousFocus = document.activeElement;
      commandOverlay.classList.add('is-open');
      commandOverlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('qt-command-open');
      if (commandInput) {
        commandInput.value = '';
        commandItems().forEach(item => { item.hidden = false; item.classList.remove('is-current'); });
      }
      setCurrent(0);
      requestAnimationFrame(() => commandInput?.focus());
    }

    function closePalette() {
      commandOverlay.classList.remove('is-open');
      commandOverlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('qt-command-open');
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
    }

    function executeCommand(item) {
      if (!item) return;
      const target = item.dataset.qtCommand;
      const projectIndex = item.dataset.qtProjectIndex;
      closePalette();
      if (projectIndex !== undefined) {
        const liveCards = projectGrid ? $$('.project-card[data-qt-category]', projectGrid) : [];
        const card = liveCards[Number(projectIndex)];
        if (!card) return;
        const category = card.dataset.qtCategory || 'all';
        setActiveFilter(category, { clearSearch: true });
        card.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
        const trigger = $('.project-link[data-project]', card);
        if (trigger) window.setTimeout(() => trigger.click(), reducedMotion ? 0 : 350);
        return;
      }
      if (target === 'home') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
        return;
      }
      document.getElementById(target)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }

    commandInput?.addEventListener('input', () => {
      const query = commandInput.value.trim().toLowerCase();
      commandItems().forEach(item => {
        item.hidden = !item.textContent.toLowerCase().includes(query);
        item.classList.remove('is-current');
      });
      setCurrent(0);
    });

    commandList.addEventListener('click', event => {
      const item = event.target.closest('button[data-qt-command]');
      if (item && !item.hidden) executeCommand(item);
    });
    commandList.addEventListener('mousemove', event => {
      const item = event.target.closest('button[data-qt-command]');
      if (!item || item.hidden) return;
      setCurrent(visibleItems().indexOf(item));
    });
    commandOverlay.addEventListener('click', event => {
      if (event.target === commandOverlay) closePalette();
    });

    document.addEventListener('keydown', event => {
      const shortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      if (shortcut) {
        event.preventDefault();
        commandOverlay.classList.contains('is-open') ? closePalette() : openPalette();
        return;
      }
      if (!commandOverlay.classList.contains('is-open')) return;
      if (event.key === 'Escape') { event.preventDefault(); closePalette(); }
      else if (event.key === 'ArrowDown') { event.preventDefault(); setCurrent(activeIndex + 1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); setCurrent(activeIndex - 1); }
      else if (event.key === 'Enter') { event.preventDefault(); executeCommand(visibleItems()[activeIndex]); }
    });
  }

  /* FACEBOOK FOLLOW: staggered reveal, 3D tilt + glare, cursor-lit grid */
  const fbSection = $('#facebook-follow');
  const fbGrid = fbSection ? $('.insta-imgs', fbSection) : null;
  const fbCards = fbGrid ? $$('.qt-fb-card', fbGrid) : [];
  if (fbSection && fbCards.length) {
    if (!reducedMotion && 'IntersectionObserver' in window) {
      fbGrid.classList.add('qt-fb-ready');
      const fbObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('qt-fb-in');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.2 });
      fbCards.forEach(card => fbObserver.observe(card));
    }

    if (!reducedMotion && window.matchMedia('(hover: hover)').matches) {
      fbCards.forEach(card => {
        card.addEventListener('pointermove', event => {
          if (event.pointerType === 'touch') return;
          const rect = card.getBoundingClientRect();
          const px = (event.clientX - rect.left) / rect.width;
          const py = (event.clientY - rect.top) / rect.height;
          card.style.setProperty('--ry', `${(px - 0.5) * 14}deg`);
          card.style.setProperty('--rx', `${(0.5 - py) * 14}deg`);
          card.style.setProperty('--gx', `${px * 100}%`);
          card.style.setProperty('--gy', `${py * 100}%`);
        });
        card.addEventListener('pointerleave', () => {
          card.style.removeProperty('--rx');
          card.style.removeProperty('--ry');
        });
      });

      fbSection.addEventListener('pointermove', event => {
        const rect = fbSection.getBoundingClientRect();
        fbSection.style.setProperty('--qt-sx', `${event.clientX - rect.left}px`);
        fbSection.style.setProperty('--qt-sy', `${event.clientY - rect.top}px`);
      });
    }
  }

  /* DEVELOPMENT PROCESS: sequential light-up + cursor spotlight; rebind CMS-rendered steps. */
  function bindProcessEffects() {
    const processTrack = $('.qt-process-track');
    if (!processTrack) return;
    const processSteps = $$('.qt-process-step', processTrack);
    if (!processSteps.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      processSteps.forEach(step => step.classList.add('is-lit'));
    } else if (processTrack.dataset.qtProcessObserverBound !== '1') {
      processTrack.dataset.qtProcessObserverBound = '1';
      const processObserver = new IntersectionObserver((entries, observer) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        processTrack.dataset.qtProcessLit = '1';
        $$('.qt-process-step', processTrack).forEach((step, index) => {
          window.setTimeout(() => step.classList.add('is-lit'), 250 + index * 450);
        });
        observer.disconnect();
      }, { threshold: 0.2 });
      processObserver.observe(processTrack);
    } else if (processTrack.dataset.qtProcessLit === '1') {
      processSteps.forEach(step => step.classList.add('is-lit'));
    }

    if (!reducedMotion && window.matchMedia('(hover: hover)').matches) {
      processSteps.forEach(step => {
        if (step.dataset.qtProcessPointerBound === '1') return;
        step.dataset.qtProcessPointerBound = '1';
        step.addEventListener('pointermove', event => {
          if (event.pointerType === 'touch') return;
          const rect = step.getBoundingClientRect();
          step.style.setProperty('--px', `${event.clientX - rect.left}px`);
          step.style.setProperty('--py', `${event.clientY - rect.top}px`);
        });
        step.addEventListener('pointerleave', () => {
          step.style.removeProperty('--px');
          step.style.removeProperty('--py');
        });
      });
    }
  }
  bindProcessEffects();

  // CMS rendering replaces cards after the original HTML interactions are initialized.
  // Re-query dynamic collections and restore the original filter, constellation, reveal,
  // spotlight, command-palette, and process interactions without duplicating handlers.
  window.addEventListener('qt:cms-ready', () => {
    projectCards = projectGrid ? $$('.project-card[data-qt-category]', projectGrid) : [];
    featuredProject = $('.qt-projects-premium .qt-featured-project');
    techNodes = $$('[data-qt-tech]');
    bindTechNodes();
    bindProjectReveal();
    bindFeaturedSpotlight();
    bindProcessEffects();
    applyProjectFilters();
    renderTechDetail(selectedTech);
  });

  /* INITIAL FILTER STATE */  
  
  applyProjectFilters();
})();
