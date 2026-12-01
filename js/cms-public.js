/* Quadra Tech public CMS hydration. Keeps the existing layout and effects,
   replacing only content that is managed from the PHP/MySQL dashboard. */
(() => {
  'use strict';

  const API = (window.QT_CMS_CONFIG && window.QT_CMS_CONFIG.publicUrl) || '../api/public-content.php';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const safeUrl = value => {
    const url = String(value || '').trim();
    if (!url) return '';
    if (/^(https?:|mailto:|tel:|\/|\.\/|\.\.\/|#)/i.test(url)) return url;
    if (/^[a-z0-9][a-z0-9._/-]*(?:#[a-z0-9_.-]*)?$/i.test(url)) return url;
    return '#';
  };
  const safeIcon = value => String(value || 'fas fa-code').replace(/[^a-z0-9 -]/gi, '').trim() || 'fas fa-code';
  const setText = (selector, value) => {
    const node = document.querySelector(selector);
    if (node && value !== undefined && value !== null && value !== '') node.textContent = value;
  };

  // AOS caches elements during init. Re-scan after CMS content is injected.
  function refreshAOSAfterCMS() {
    const refresh = () => {
      if (!window.AOS) return;

      if (typeof window.AOS.refreshHard === 'function') {
        window.AOS.refreshHard();
      } else if (typeof window.AOS.refresh === 'function') {
        window.AOS.refresh();
      }
    };

    requestAnimationFrame(() => requestAnimationFrame(refresh));
  }

  // Rebind the original hover/tilt/spotlight feel to cards injected after the page scripts run.
  function bindDynamicCardEffects(root) {
    const scope = root || document;
    const cards = scope.matches && scope.matches('.cms-dynamic-card')
      ? [scope]
      : Array.from(scope.querySelectorAll ? scope.querySelectorAll('.cms-dynamic-card') : []);
    cards.forEach(card => {
      if (card.dataset.qtEffectsBound === '1') return;
      card.dataset.qtEffectsBound = '1';
      card.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 8;
        const rotateX = (0.5 - y) * 8;
        card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015,1.015,1.015)`;
        const inner = card.querySelector('.card-inner');
        if (inner) {
          inner.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
          inner.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        }
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
        const inner = card.querySelector('.card-inner');
        if (inner) {
          inner.style.setProperty('--mx', '50%');
          inner.style.setProperty('--my', '50%');
        }
      });
    });
  }

  function animateDynamicCounters(root) {
    const numbers = Array.from((root || document).querySelectorAll('.stat-number[data-count]'));
    numbers.forEach(node => {
      if (node.dataset.qtCounterBound === '1') return;
      node.dataset.qtCounterBound = '1';
      const target = Math.max(0, Number(node.dataset.count) || 0);
      const suffix = node.dataset.suffix || '';
      const start = () => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced || !('requestAnimationFrame' in window)) {
          node.textContent = `${target.toLocaleString()}${suffix}`;
          return;
        }
        const duration = 1200;
        const started = performance.now();
        const tick = now => {
          const progress = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          node.textContent = `${Math.round(target * eased).toLocaleString()}${suffix}`;
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) {
            observer.disconnect();
            start();
          }
        }, { threshold: 0.35 });
        observer.observe(node);
      } else start();
    });
  }

  function renderTeam(members) {
    const grid = document.querySelector('#about .team-grid');
    if (!grid) return;
    if (!Array.isArray(members) || members.length === 0) {
      console.info('Quadra Tech CMS: no team records returned; keeping bundled About Us cards.');
      refreshAOSAfterCMS();
      return;
    }

    grid.replaceChildren();
    const socialIcons = {
      facebook: 'fab fa-facebook-f', instagram: 'fab fa-instagram',
      telegram: 'fab fa-telegram-plane', github: 'fab fa-github',
      linkedin: 'fab fa-linkedin-in', website: 'fas fa-globe'
    };

    members.forEach((member, index) => {
      const card = document.createElement('article');
      card.className = 'team-card cms-dynamic-card';
      card.setAttribute('data-aos', 'fade-up');
      card.setAttribute('data-aos-duration', '800');
      card.setAttribute('data-aos-easing', 'ease-out-cubic');
      card.setAttribute('data-aos-delay', String(index * 100));
      card.innerHTML = `
        <div class="card-inner">
          <div class="card-image" data-member="${esc(member.slug)}" role="button" tabindex="0" aria-label="Open ${esc(member.name)} skills">
            <img alt="${esc(member.name)}" src="${esc(safeUrl(member.image_path))}" loading="lazy">
            <div class="image-overlay"></div>
          </div>
          <div class="card-content">
            <h3 class="member-name">${esc(member.name)}</h3>
            <p class="member-role">${esc(member.role)}</p>
            <p class="member-desc">${esc(member.description)}</p>
            <button type="button" class="view-skills-label" data-profile="${esc(member.slug)}" aria-label="View ${esc(member.name)} profile"><i class="fas fa-chart-line"></i> VIEW PROFILE</button>
            <div class="social-mini"></div>
          </div>
        </div>`;

      const image = card.querySelector('.card-image');
      const openSkills = () => window.openSkillsModal?.(member.slug);
      image.addEventListener('click', openSkills);
      image.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openSkills(); }
      });
      card.querySelector('.view-skills-label')?.addEventListener('click', () => window.showProfile?.(member.slug));

      const socials = card.querySelector('.social-mini');
      Object.entries(member.social_links || {}).forEach(([network, url]) => {
        if (!url) return;
        const link = document.createElement('a');
        link.href = safeUrl(url);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', network);
        if (link.href.endsWith('#')) link.addEventListener('click', event => event.preventDefault());
        const icon = document.createElement('i');
        icon.className = socialIcons[network] || 'fas fa-link';
        link.appendChild(icon);
        socials.appendChild(link);
      });
      grid.appendChild(card);
      bindDynamicCardEffects(card);
    });
    refreshAOSAfterCMS();
  }

  function renderFeaturedProject(item) {
    const old = document.querySelector('.qt-featured-project');
    if (!item) return;
    const data = item.data || {};
    const image = safeUrl(item.image_path);
    const title = item.title || 'Featured Project';
    const category = (data.category || 'web').toLowerCase();
    const projectKey = ['java','python','web','react'].includes(category) ? category : 'web';
    const technology = data.technology || item.subtitle || 'Digital Solution';
    const purpose = data.purpose || 'Technology Solution';
    const tags = Array.isArray(data.technologies) ? data.technologies : [];
    const article = document.createElement('article');
    article.className = 'qt-featured-project cms-dynamic-card';
    article.setAttribute('data-aos', 'fade-up');
    article.dataset.qtCategory = category;
    article.innerHTML = `
      <div class="qt-featured-visual">
        <div class="qt-featured-visual-top"><span><i class="fas fa-circle"></i> PROJECT SPOTLIGHT</span><span>01 / 01</span></div>
        <div class="qt-featured-image">
          <img src="${esc(image)}" alt="${esc(title)}" loading="lazy">
          <div class="qt-image-scan"></div>
          <div class="qt-image-corner qt-corner-tl"></div><div class="qt-image-corner qt-corner-tr"></div>
          <div class="qt-image-corner qt-corner-bl"></div><div class="qt-image-corner qt-corner-br"></div>
          <div class="qt-image-overlay"><span class="qt-image-category">${esc(item.subtitle || category.toUpperCase())}</span><h3>${esc(title)}</h3><p>${esc(technology)}</p></div>
          <div class="qt-image-floating-icon"><i class="fas fa-fingerprint"></i></div>
        </div>
        <div class="qt-featured-visual-bottom"><span><i class="fas fa-code"></i> DIGITAL SOLUTION</span><span>QUADRA TECH</span></div>
      </div>
      <div class="qt-featured-content">
        <div class="qt-featured-label"><span class="qt-live-dot"></span> FEATURED PROJECT</div>
        <span class="qt-featured-number">01 — SELECTED WORK</span>
        <h3>${esc(title)}</h3>
        <p class="qt-featured-description">${esc(item.description || '')}</p>
        <div class="qt-featured-details">
          <div class="qt-detail-item"><span class="qt-detail-icon"><i class="fas fa-layer-group"></i></span><div><small>PROJECT CATEGORY</small><strong>${esc(item.subtitle || category.toUpperCase())}</strong></div></div>
          <div class="qt-detail-item"><span class="qt-detail-icon"><i class="fas fa-microchip"></i></span><div><small>CORE TECHNOLOGY</small><strong>${esc(technology)}</strong></div></div>
          <div class="qt-detail-item"><span class="qt-detail-icon"><i class="fas fa-clipboard-check"></i></span><div><small>MAIN PURPOSE</small><strong>${esc(purpose)}</strong></div></div>
        </div>
        <div class="qt-featured-tags">${tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
        <div class="qt-featured-buttons">
          <button type="button" class="qt-featured-action project-link" data-project="${projectKey}">Explore Featured Project <i class="fas fa-arrow-up-right-from-square"></i></button>
          <a class="qt-featured-secondary" href="#qtProjectsGrid">View All Projects <i class="fas fa-chevron-down"></i></a>
        </div>
        <div class="qt-featured-footer"><span>DESIGNED TO SOLVE REAL PROBLEMS</span><i class="fas fa-arrow-down"></i></div>
      </div>`;
    if (old) old.replaceWith(article);
    else document.querySelector('#projects .qt-project-grid-heading')?.before(article);
    bindDynamicCardEffects(article);
    article.querySelector('.project-link')?.addEventListener('click', () => window.openProjectModal?.(projectKey));
  }

  function renderProjects(items) {
    const grid = document.getElementById('qtProjectsGrid');
    if (!grid || !Array.isArray(items) || items.length === 0) return;
    const featured = items.find(item => item.data?.featured) || items[0];
    renderFeaturedProject(featured);
    const rest = items.filter(item => item !== featured);
    grid.replaceChildren();

    rest.forEach((item, index) => {
      const data = item.data || {};
      const category = String(data.category || 'web').toLowerCase();
      const projectKey = ['java','python','web','react'].includes(category) ? category : 'web';
      const article = document.createElement('article');
      article.className = 'project-card cms-dynamic-card';
      article.dataset.qtCategory = category;
      article.setAttribute('data-aos', 'fade-up');
      article.setAttribute('data-aos-delay', String(index * 90));
      article.innerHTML = `
        <div class="project-image">
          ${item.image_path ? `<img src="${esc(safeUrl(item.image_path))}" alt="${esc(item.title)}" loading="lazy">` : ''}
          <div class="project-overlay"><button type="button" class="project-link" data-project="${projectKey}" aria-label="Explore ${esc(item.title)}"><i class="fas fa-external-link-alt"></i></button><span class="qt-project-open-label">PROJECT DETAILS</span></div>
          <span class="qt-card-index">${String(index + 1).padStart(2, '0')}</span>
        </div>
        <div class="project-info">
          <span class="project-lang"><i class="${esc(safeIcon(data.icon || (category === 'java' ? 'fab fa-java' : category === 'python' ? 'fab fa-python' : category === 'react' ? 'fab fa-react' : 'fas fa-code')))}"></i> ${esc(item.subtitle || category.toUpperCase())}</span>
          <h3 class="project-title">${esc(item.title)}</h3>
          <p class="project-desc">${esc(item.description || '')}</p>
          <div class="qt-card-footer"><span>${esc(data.technology || 'SELECTED PROJECT')}</span><i class="fas fa-arrow-up-right-from-square"></i></div>
        </div>`;
      article.querySelector('.project-link')?.addEventListener('click', () => window.openProjectModal?.(projectKey));
      grid.appendChild(article);
      bindDynamicCardEffects(article);
    });

    const noProjects = document.getElementById('qtNoProjects');
    if (noProjects) noProjects.hidden = items.length > 0;
    const count = document.getElementById('qtProjectCount');
    if (count) count.textContent = `Showing all ${items.length} projects`;
    refreshAOSAfterCMS();
  }

  function renderServices(items) {
    const grid = document.querySelector('#services .services-grid');
    if (!grid || !Array.isArray(items) || items.length === 0) return;
    grid.replaceChildren();
    items.forEach((item, index) => {
      const tags = Array.isArray(item.data?.tags) ? item.data.tags : [];
      const card = document.createElement('article');
      card.className = 'service-card cms-dynamic-card';
      card.setAttribute('data-aos', 'fade-up');
      card.setAttribute('data-aos-delay', String(index * 100));
      card.innerHTML = `<div class="service-icon"><i class="${esc(safeIcon(item.data?.icon))}"></i></div><h3 class="service-title">${esc(item.title)}</h3><p class="service-desc">${esc(item.description || '')}</p><div class="service-langs">${tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</div>`;
      grid.appendChild(card);
      bindDynamicCardEffects(card);
    });
  }

  function renderAchievements(items) {
    const grid = document.querySelector('#achievements .stats-grid');
    if (!grid || !Array.isArray(items) || items.length === 0) return;
    grid.replaceChildren();
    items.forEach((item, index) => {
      const data = item.data || {};
      const card = document.createElement('div');
      card.className = 'stat-item cms-dynamic-card';
      card.setAttribute('data-aos', 'zoom-in');
      card.setAttribute('data-aos-delay', String(index * 100));
      card.innerHTML = `<div class="stat-icon"><i class="${esc(safeIcon(data.icon || 'fas fa-award'))}"></i></div><h3 class="stat-number" data-count="${Number(data.count) || 0}" data-suffix="${esc(data.suffix || '')}">${(Number(data.count) || 0).toLocaleString()}${esc(data.suffix || '')}</h3><p class="stat-label">${esc(item.title)}</p>`;
      grid.appendChild(card);
      bindDynamicCardEffects(card);
    });
    animateDynamicCounters(grid);
  }

  function renderTestimonials(items) {
    const grid = document.querySelector('#testimonials .testimonials-grid');
    if (!grid) return;
    grid.replaceChildren();
    if (!Array.isArray(items) || items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'qt-testimonials-empty';
      empty.textContent = 'No approved client testimonials have been published yet. Select “Share your experience” to submit feedback.';
      grid.appendChild(empty);
      return;
    }
    items.forEach((item, index) => {
      const card = document.createElement('article');
      card.className = 'testimonial-card cms-dynamic-card';
      card.setAttribute('data-aos', 'fade-up');
      card.setAttribute('data-aos-delay', String(index * 100));
      const rating = Math.max(0, Math.min(5, Number(item.data?.rating) || 0));
      const stars = rating ? `<div class="qt-client-rating" aria-label="${rating} out of 5 stars">${'★'.repeat(rating)}${'☆'.repeat(5-rating)}</div>` : '';
      card.innerHTML = `<div class="quote-icon"><i class="fas fa-quote-left"></i></div>${stars}<p class="testimonial-text">“${esc(item.description || '')}”</p><div class="testimonial-author"><div class="author-avatar"><i class="fas fa-user"></i></div><div><h4 class="author-name">${esc(item.title || 'Client')}</h4><p class="author-role">${esc(item.subtitle || '')}</p></div></div>`;
      grid.appendChild(card);
      bindDynamicCardEffects(card);
    });
  }

  function renderBlog(items) {
    const grid = document.querySelector('#blog .blog-grid');
    if (!grid || !Array.isArray(items) || items.length === 0) return;
    grid.replaceChildren();
    items.forEach((item, index) => {
      const data = item.data || {};
      const card = document.createElement('article');
      card.className = 'blog-card cms-dynamic-card';
      card.setAttribute('data-aos', 'fade-up');
      card.setAttribute('data-aos-delay', String(index * 100));
      const link = safeUrl(data.link || (window.QT_CMS_CONFIG && window.QT_CMS_CONFIG.articlesUrl) || '#');
      card.innerHTML = `<div class="blog-image">${item.image_path ? `<img src="${esc(safeUrl(item.image_path))}" alt="${esc(item.title)}" loading="lazy">` : ''}</div><div class="blog-content"><div class="blog-meta"><span><i class="fas fa-calendar"></i> ${esc(data.date || '')}</span><span><i class="fas fa-tag"></i> ${esc(data.category || item.subtitle || '')}</span></div><h3 class="blog-title">${esc(item.title)}</h3><p class="blog-desc">${esc(item.description || '')}</p><a class="blog-read-more" href="${esc(link)}">Read More <i class="fas fa-arrow-right"></i></a></div>`;
      grid.appendChild(card);
      bindDynamicCardEffects(card);
    });
  }

  function renderProcess(items) {
    const track = document.querySelector('#process .qt-process-track');
    if (!track || !Array.isArray(items) || items.length === 0) return;
    track.replaceChildren();
    items.forEach((item, index) => {
      const step = document.createElement('article');
      step.className = 'qt-process-step cms-dynamic-card';
      step.setAttribute('data-aos', 'fade-up');
      step.setAttribute('data-aos-delay', String(index * 80));
      step.innerHTML = `<span class="qt-step-number">${esc(item.subtitle || String(index + 1).padStart(2, '0'))}</span><div class="qt-step-icon"><i class="${esc(safeIcon(item.data?.icon || 'fas fa-code'))}"></i></div><h3>${esc(item.title)}</h3><p>${esc(item.description || '')}</p>`;
      track.appendChild(step);
      bindDynamicCardEffects(step);
    });
  }

  function renderTechnology(items, projects) {
    const orbit = document.querySelector('#tech-stack .qt-tech-orbit');
    if (!orbit || !Array.isArray(items) || items.length === 0) return;
    orbit.querySelectorAll('.qt-tech-node').forEach(node => node.remove());
    const positions = [
      {top:'9%',left:'50%',transform:'translateX(-50%)'},
      {right:'0',top:'50%',transform:'translateY(-50%)'},
      {bottom:'9%',left:'50%',transform:'translateX(-50%)'},
      {left:'0',top:'50%',transform:'translateY(-50%)'}
    ];
    const known = ['java','python','web','react'];

    function showDetail(item, node) {
      orbit.querySelectorAll('.qt-tech-node').forEach(n => n.classList.toggle('is-selected', n === node));
      const data = item.data || {};
      const category = String(data.category || item.subtitle || item.title).toLowerCase();
      const matching = (projects || []).filter(project => String(project.data?.category || '').toLowerCase() === category);
      const icon = document.getElementById('qtTechDetailIcon');
      const kicker = document.getElementById('qtTechDetailKicker');
      const name = document.getElementById('qtTechDetailName');
      const count = document.getElementById('qtTechDetailCount');
      const description = document.getElementById('qtTechDetailText');
      const list = document.getElementById('qtTechDetailList');
      const button = document.getElementById('qtTechDetailBtn');
      if (icon) icon.className = safeIcon(data.icon);
      if (kicker) kicker.textContent = 'TECHNOLOGY';
      if (name) name.textContent = item.title;
      if (count) count.textContent = `${matching.length} project${matching.length === 1 ? '' : 's'}`;
      if (description) description.textContent = item.description || 'Technology used across selected Quadra Tech projects.';
      if (list) {
        list.replaceChildren();
        matching.forEach(project => list.appendChild(Object.assign(document.createElement('li'), {textContent: project.title})));
      }
      if (button) {
        button.onclick = () => {
          const key = ['java','python','web','react'].includes(category) ? category : 'all';
          const filter = document.querySelector(`.qt-filter[data-qt-filter="${CSS.escape(key)}"]`);
          if (filter) filter.click();
          document.getElementById('projects')?.scrollIntoView({behavior:'smooth',block:'start'});
        };
      }
    }

    items.forEach((item, index) => {
      const data = item.data || {};
      const category = String(data.category || item.subtitle || item.title).toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const node = document.createElement('button');
      node.type = 'button';
      node.className = `qt-tech-node qt-node-dynamic ${known.includes(category) ? 'qt-node-' + category : ''}`;
      node.dataset.qtTech = category;
      node.setAttribute('aria-label', `Show ${item.title} projects`);
      const icon = document.createElement('i');
      icon.className = safeIcon(data.icon);
      const label = document.createElement('span');
      label.textContent = item.title;
      node.append(icon, label);
      if (index < 4 && known.includes(category)) Object.assign(node.style, positions[known.indexOf(category)]);
      else {
        const angle = (Math.PI * 2 * index / Math.max(items.length, 1)) - Math.PI / 2;
        node.style.top = `${50 + Math.sin(angle) * 39}%`;
        node.style.left = `${50 + Math.cos(angle) * 43}%`;
        node.style.transform = 'translate(-50%,-50%)';
      }
      node.addEventListener('mouseenter', () => showDetail(item, node));
      node.addEventListener('focus', () => showDetail(item, node));
      node.addEventListener('click', () => {
        showDetail(item, node);
        const key = ['java','python','web','react'].includes(category) ? category : 'all';
        const filter = document.querySelector(`.qt-filter[data-qt-filter="${CSS.escape(key)}"]`);
        if (filter) filter.click();
        document.getElementById('projects')?.scrollIntoView({behavior:'smooth',block:'start'});
      });
      orbit.appendChild(node);
    });
    if (items[0]) showDetail(items[0], orbit.querySelector('.qt-tech-node'));
  }

  function applySettings(settings) {
    if (!settings) return;
    setText('#home .hero-title .title-small', settings.hero_small);
    setText('#home .hero-title .title-large', settings.hero_large);
    setText('#home .hero-subtitle', settings.hero_subtitle);
    setText('#home .hero-desc', settings.hero_description);
    setText('#about .section-subtitle', settings.about_subtitle);
    setText('#about .footer-quote', settings.about_quote);
    setText('#gallery .gallery-3d-header p', settings.gallery_subtitle);
    setText('#projects .section-subtitle', settings.projects_subtitle);
    setText('#services .section-subtitle', settings.services_subtitle);
    setText('#achievements .section-subtitle', settings.achievements_subtitle);
    setText('#testimonials .section-subtitle', settings.testimonials_subtitle);
    setText('#blog .section-subtitle', settings.blog_subtitle);
    setText('#process .qt-section-heading p', settings.process_subtitle);
    setText('#tech-stack .qt-section-heading p', settings.technology_subtitle);
    setText('#education .edu-school-name span', settings.education_name);
    setText('#education .edu-degree', settings.education_degree);
    const period = document.querySelector('#education .edu-period');
    if (period && (settings.education_period || settings.education_location)) {
      period.innerHTML = `<i class="fas fa-calendar-alt"></i> ${esc(settings.education_period || '')} &nbsp;|&nbsp; <i class="fas fa-map-marker-alt"></i> ${esc(settings.education_location || '')}`;
    }
    const descriptions = document.querySelectorAll('#education .edu-description');
    if (descriptions[0] && settings.education_description) descriptions[0].textContent = settings.education_description;
    if (descriptions[1] && settings.education_description_2) descriptions[1].textContent = settings.education_description_2;
    const contact = document.querySelectorAll('#contact .content .row:first-child .card .info span');
    [settings.contact_address,settings.contact_phone,settings.contact_email,settings.contact_messenger].forEach((value,index) => {
      if (contact[index] && value) contact[index].textContent = value;
    });
    const footer = document.querySelector('#portfolio2k26-editable-root footer.footer, footer.footer');
    if (footer && settings.footer_copyright) {
      const copyright = footer.querySelector('p, .copyright, .footer-bottom');
      if (copyright) copyright.textContent = settings.footer_copyright;
    }
  }

  async function load() {
    try {
      const response = await fetch(API, {cache:'no-store', credentials:'same-origin', headers:{'Accept':'application/json'}});
      if (!response.ok) throw new Error(`CMS API returned HTTP ${response.status}`);
      const data = await response.json();
      if (!data.ok) throw new Error(data.message || 'CMS content could not be loaded.');

      const profiles = window.QT_PROFILE_DATA || {};
      (data.members || []).forEach(member => {
        const profile = member.profile_data || {};
        const existing = profiles[member.slug] || {};
        profiles[member.slug] = {
          ...existing,
          name: member.name || existing.name || '',
          role: member.role || existing.role || '',
          photo: member.image_path || existing.photo || '',
          bio: member.description || existing.bio || '',
          about: profile.about || existing.about || '',
          skills: Array.isArray(profile.skills) && profile.skills.length ? profile.skills : (existing.skills || []),
          tags: Array.isArray(profile.tags) && profile.tags.length ? profile.tags : (existing.tags || []),
          education: Array.isArray(profile.education) && profile.education.length ? profile.education : (existing.education || []),
          awards: Array.isArray(profile.awards) && profile.awards.length ? profile.awards : (existing.awards || []),
          certificates: Array.isArray(profile.certificates) && profile.certificates.length ? profile.certificates : (existing.certificates || []),
          hobbies: Array.isArray(profile.hobbies) && profile.hobbies.length ? profile.hobbies : (existing.hobbies || []),
          gallery: Array.isArray(profile.gallery) && profile.gallery.length ? profile.gallery : (existing.gallery || []),
          contact: Array.isArray(profile.contact) && profile.contact.length ? profile.contact : (existing.contact || []),
          memoryBook: Array.isArray(profile.memoryBook) && profile.memoryBook.length ? profile.memoryBook : (existing.memoryBook || [])
        };
      });
      window.QT_PROFILE_DATA = profiles;

      renderTeam(data.members || []);
      if (Array.isArray(data.gallery) && data.gallery.length && typeof window.QT_REBUILD_GALLERY === 'function') {
        window.QT_REBUILD_GALLERY(data.gallery.map(item => ({...item, src: safeUrl(item.src)})));
      }

      const content = data.content || {};
      if (Array.isArray(content.projects) && content.projects.length) renderProjects(content.projects);
      if (Array.isArray(content.services) && content.services.length) renderServices(content.services);
      if (Array.isArray(content.achievements) && content.achievements.length) renderAchievements(content.achievements);
      // This section is always database-backed; the renderer shows a neutral empty state until clients are approved.
      renderTestimonials(Array.isArray(content.testimonials) ? content.testimonials : []);
      if (Array.isArray(content.blog) && content.blog.length) renderBlog(content.blog);
      if (Array.isArray(content.process) && content.process.length) renderProcess(content.process);
      if (Array.isArray(content.technology) && content.technology.length) renderTechnology(content.technology, content.projects || []);
      applySettings(data.settings || {});
      refreshAOSAfterCMS();
      window.QT_CMS_READY = true;
      window.dispatchEvent(new CustomEvent('qt:cms-ready', {detail:{members:data.members || [], content}}));
    } catch (error) {
      console.warn('Quadra Tech CMS: using bundled content because the database response was unavailable.', error);
      const preview = document.querySelector('#testimonials .testimonials-grid');
      if (preview && !preview.children.length) {
        const empty = document.createElement('p');
        empty.className = 'qt-testimonials-empty';
        empty.textContent = 'Client testimonials will appear here when the database connection is available.';
        preview.appendChild(empty);
      }
      refreshAOSAfterCMS();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
