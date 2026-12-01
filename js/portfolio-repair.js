/* Quadra Tech v3.0.3 interaction repair layer.
 * Runs after the original page scripts and CMS modules. Delegated/re-observed
 * bindings ensure dynamically rendered cards retain the same interactions.
 */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* FACEBOOK: reveal, float, cursor glare and independent 3D tilt for every card. */
  const fbSection = $('#facebook-follow');
  const fbGrid = fbSection ? $('.insta-imgs', fbSection) : null;
  let fbObserver = null;

  function bindFacebookCards(root = document) {
    if (!fbGrid) return;
    const cards = root === document
      ? $$('.qt-fb-card', fbGrid)
      : (root.matches?.('.qt-fb-card') ? [root] : $$('.qt-fb-card', root));

    if (!fbObserver && 'IntersectionObserver' in window && !reduceMotion) {
      fbObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('qt-repair-fb-revealed');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -30px 0px' });
    }

    cards.forEach((card, index) => {
      if (card.dataset.qtRepairFbBound === '1') return;
      card.dataset.qtRepairFbBound = '1';
      card.style.setProperty('--qt-repair-fb-delay', `${index * 110}ms`);

      if (fbObserver) fbObserver.observe(card);
      else card.classList.add('qt-repair-fb-revealed');

      if (canHover && !reduceMotion) {
        card.addEventListener('pointermove', event => {
          if (event.pointerType === 'touch') return;
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = (event.clientX - rect.left) / rect.width;
          const y = (event.clientY - rect.top) / rect.height;
          card.style.setProperty('--qt-repair-fb-rx', `${(0.5 - y) * 10}deg`);
          card.style.setProperty('--qt-repair-fb-ry', `${(x - 0.5) * 10}deg`);
          card.style.setProperty('--qt-repair-fb-gx', `${x * 100}%`);
          card.style.setProperty('--qt-repair-fb-gy', `${y * 100}%`);
        });
        card.addEventListener('pointerleave', () => {
          card.style.setProperty('--qt-repair-fb-rx', '0deg');
          card.style.setProperty('--qt-repair-fb-ry', '0deg');
        });
      }
    });
  }

  if (fbGrid) {
    bindFacebookCards();
    if ('MutationObserver' in window) {
      new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(node => {
          if (node.nodeType === 1) bindFacebookCards(node);
        }));
      }).observe(fbGrid, { childList: true, subtree: true });
    }
    if (canHover && !reduceMotion) {
      fbSection.addEventListener('pointermove', event => {
        const rect = fbSection.getBoundingClientRect();
        fbSection.style.setProperty('--qt-repair-fb-x', `${event.clientX - rect.left}px`);
        fbSection.style.setProperty('--qt-repair-fb-y', `${event.clientY - rect.top}px`);
      }, { passive: true });
    }
  }

  /* TEAM: apply the original card-inner tilt to every current and future card. */
  const teamGrid = $('#about .team-grid');
  function bindTeamCards(root = document) {
    if (!teamGrid) return;
    const cards = root === document
      ? $$('.team-card', teamGrid)
      : (root.matches?.('.team-card') ? [root] : $$('.team-card', root));

    cards.forEach(card => {
      if (card.dataset.qtRepairTeamBound === '1') return;
      card.dataset.qtRepairTeamBound = '1';
      const inner = $('.card-inner', card);
      if (!inner) return;

      card.addEventListener('pointermove', event => {
        if (!canHover || reduceMotion || event.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 12;
        const rotateX = (0.5 - y) * 10;
        inner.style.transform = `translateY(-8px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
        card.classList.add('qt-repair-team-active');
      });
      card.addEventListener('pointerleave', () => {
        inner.style.transform = '';
        card.classList.remove('qt-repair-team-active');
      });
      card.addEventListener('pointerenter', () => card.classList.add('qt-repair-team-active'));
    });
  }

  if (teamGrid) {
    bindTeamCards();
    if ('MutationObserver' in window) {
      new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(node => {
          if (node.nodeType === 1) bindTeamCards(node);
        }));
      }).observe(teamGrid, { childList: true, subtree: true });
    }
  }

  /* TECHNOLOGY CONSTELLATION: delegated controls survive CMS replacement of the orbit nodes. */
  const techSection = $('#tech-stack');
  const techDescriptions = {
    java: 'Object-oriented and dependable, a strong fit for desktop systems that handle records, inventory, and transactions.',
    python: 'Readable and quick to build with, which suits data-driven management systems like fee and record tracking.',
    web: 'The foundation of the web: structure, style, and behavior that runs in any browser with no installation.',
    react: 'A component-based UI library for building interactive, scalable interfaces across web and mobile platforms.'
  };

  function normalizeTech(node) {
    const raw = String(node?.dataset?.qtTech || '').toLowerCase();
    const label = String(node?.textContent || '').toLowerCase();
    if (raw.includes('java') || label.includes('java')) return 'java';
    if (raw.includes('python') || label.includes('python')) return 'python';
    if (raw.includes('react') || label.includes('react')) return 'react';
    if (raw === 'web' || raw.includes('html') || raw.includes('css') || raw.includes('javascript') || label.includes('html')) return 'web';
    return 'all';
  }

  function updateTechPanel(node) {
    if (!node) return;
    const key = normalizeTech(node);
    const name = node.querySelector('span')?.textContent.trim() || 'Our Tech Stack';
    const icon = node.querySelector('i')?.className || 'fas fa-diagram-project';
    const projects = $$('#qtProjectsGrid .project-card[data-qt-category]');
    const featured = $('.qt-featured-project');
    const cards = featured ? [featured, ...projects] : projects;
    const matching = key === 'all'
      ? cards
      : cards.filter(card => String(card.dataset.qtCategory || '').toLowerCase() === key);

    $$('#tech-stack .qt-tech-node').forEach(item => {
      const selected = item === node;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-pressed', String(selected));
      const isDynamic = item.classList.contains('qt-node-dynamic');
      if (isDynamic) {
        const anchor = item.classList.contains('qt-node-java') || item.classList.contains('qt-node-web')
          ? 'translateX(-50%) translateY(-5px)'
          : (item.classList.contains('qt-node-python') || item.classList.contains('qt-node-react')
            ? 'translateY(-50%) translateX(-5px)'
            : 'translate(-50%, calc(-50% - 5px))');
        item.style.setProperty('--qt-node-hover-transform', anchor);
      }
    });

    const detail = $('#qtTechDetail');
    if (!detail) return;
    const iconNode = $('#qtTechDetailIcon');
    const kicker = $('#qtTechDetailKicker');
    const nameNode = $('#qtTechDetailName');
    const countNode = $('#qtTechDetailCount');
    const textNode = $('#qtTechDetailText');
    const list = $('#qtTechDetailList');
    const button = $('#qtTechDetailBtn');

    if (iconNode) iconNode.className = icon;
    if (kicker) kicker.textContent = key === 'all' ? 'OVERVIEW' : 'TECHNOLOGY';
    if (nameNode) nameNode.textContent = name;
    if (countNode) countNode.textContent = `${matching.length} project${matching.length === 1 ? '' : 's'}`;
    if (textNode) textNode.textContent = techDescriptions[key] || 'Choose a technology to explore the related projects in the Quadra Tech showcase.';
    if (list) {
      list.replaceChildren();
      matching.forEach(card => {
        const title = card.querySelector('.project-title')?.textContent.trim()
          || card.querySelector('h3')?.textContent.trim()
          || 'Featured project';
        const li = document.createElement('li');
        li.textContent = title;
        list.append(li);
      });
    }
    if (button) {
      button.onclick = () => {
        const filter = $(`.qt-filter[data-qt-filter="${key === 'all' ? 'all' : key}"]`);
        if (filter) filter.click();
        $('#projects')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      };
    }
    if (!reduceMotion) {
      detail.classList.remove('is-updating');
      void detail.offsetWidth;
      detail.classList.add('is-updating');
    }
  }

  function bindTechNodes(root = document) {
    const nodes = root === document
      ? $$('.qt-tech-node[data-qt-tech]', techSection || document)
      : (root.matches?.('.qt-tech-node[data-qt-tech]') ? [root] : $$('.qt-tech-node[data-qt-tech]', root));
    nodes.forEach(node => {
      const anchor = node.classList.contains('qt-node-java') || node.classList.contains('qt-node-web')
        ? 'translateX(-50%) translateY(-5px)'
        : (node.classList.contains('qt-node-python') || node.classList.contains('qt-node-react')
          ? 'translateY(-50%) translateX(-5px)'
          : 'translate(-50%, calc(-50% - 5px))');
      node.style.setProperty('--qt-node-hover-transform', anchor);
      node.setAttribute('aria-pressed', String(node.classList.contains('is-selected')));
    });
  }

  if (techSection) {
    bindTechNodes();
    techSection.addEventListener('click', event => {
      const node = event.target.closest('.qt-tech-node[data-qt-tech]');
      if (!node) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const key = normalizeTech(node);
      updateTechPanel(node);
      const filter = $(`.qt-filter[data-qt-filter="${key}"]`) || $('.qt-filter[data-qt-filter="all"]');
      if (filter) filter.click();
      $('#projects')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }, true);

    techSection.addEventListener('pointerover', event => {
      const node = event.target.closest('.qt-tech-node[data-qt-tech]');
      if (node && !node.contains(event.relatedTarget)) updateTechPanel(node);
    });
    techSection.addEventListener('focusin', event => {
      const node = event.target.closest('.qt-tech-node[data-qt-tech]');
      if (node) updateTechPanel(node);
    });
    if ('MutationObserver' in window) {
      new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(node => {
          if (node.nodeType === 1) bindTechNodes(node);
        }));
      }).observe(techSection, { childList: true, subtree: true });
    }
  }

  // Keep all dynamic sections animated after the CMS replaces their cards.
  window.addEventListener('qt:cms-ready', () => {
    bindTeamCards();
    bindFacebookCards();
    bindTechNodes();
  });

  // Run once more after layout settles in case the CMS hydrated before this footer script.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      bindTeamCards();
      bindFacebookCards();
      bindTechNodes();
    }, { once: true });
  }
})();
