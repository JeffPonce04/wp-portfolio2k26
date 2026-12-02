/* Quadra Tech public CMS hydration. Keeps the existing layout and effects,
   replacing only content that is managed from the PHP/MySQL dashboard. */
(() => {
  'use strict';

  const API = '../api/public-content.php';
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

  function renderTeam(members) {
    const grid = document.querySelector('#about .team-grid');
    if (!grid) return;

    // Keep the original bundled About Us cards as a fallback.
    // An empty or unavailable members table must never erase the team section.
    if (!Array.isArray(members) || members.length === 0) {
      console.info('Quadra Tech CMS: no team records returned; keeping bundled About Us cards.');
      refreshAOSAfterCMS();
      return;
    }

    grid.replaceChildren();

    const socialIcons = {
      facebook: 'fab fa-facebook-f',
      instagram: 'fab fa-instagram',
      telegram: 'fab fa-telegram-plane',
      github: 'fab fa-github',
      linkedin: 'fab fa-linkedin-in',
      website: 'fas fa-globe'
    };

    members.forEach((member, index) => {
      const card = document.createElement('article');
      card.className = 'team-card';
      card.setAttribute('data-aos', 'fade-up');
      card.setAttribute('data-aos-duration', '800');
      card.setAttribute('data-aos-easing', 'ease-out-cubic');
      card.setAttribute('data-aos-delay', String(index * 100));
      card.innerHTML = `
        <div class="card-inner">
          <div class="card-image" data-member="${esc(member.slug)}">
            <img alt="${esc(member.name)}" src="${esc(safeUrl(member.image_path))}">
            <div class="image-overlay"></div>
          </div>
          <div class="card-content">
            <h3 class="member-name">${esc(member.name)}</h3>
            <p class="member-role">${esc(member.role)}</p>
            <p class="member-desc">${esc(member.description)}</p>
            <div class="view-skills-label" role="button" tabindex="0" data-profile="${esc(member.slug)}"><i class="fas fa-chart-line"></i> VIEW PROFILE</div>
            <div class="social-mini"></div>
          </div>
        </div>`;
      const image = card.querySelector('.card-image');
      image.addEventListener('click', () => window.openSkillsModal?.(member.slug));
      const profileLink = card.querySelector('.view-skills-label');
      profileLink.addEventListener('click', () => window.showProfile?.(member.slug));
      profileLink.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); window.showProfile?.(member.slug); } });
      const socials = card.querySelector('.social-mini');
      Object.entries(member.social_links || {}).forEach(([network, url]) => {
        if (!url) return;
        const link = document.createElement('a');
        link.href = safeUrl(url);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        if (url === '#') link.addEventListener('click', event => event.preventDefault());
        link.setAttribute('aria-label', network);
        const icon = document.createElement('i');
        icon.className = socialIcons[network] || 'fas fa-link';
        link.appendChild(icon);
        socials.appendChild(link);
      });
      grid.appendChild(card);
    });


    
    refreshAOSAfterCMS();
  }

  function renderFeaturedProject(item) {
    const old = document.querySelector('.qt-featured-project');
    if (!item) {
      if (old) old.hidden = true;
      return;
    }
    const data = item.data || {};
    const image = safeUrl(item.image_path);
    const title = item.title || 'Featured Project';
    const category = (data.category || 'web').toLowerCase();
    const technology = data.technology || item.subtitle || 'Digital Solution';
    const purpose = data.purpose || 'Technology Solution';
    const tags = Array.isArray(data.technologies) ? data.technologies : [];
    const article = document.createElement('article');
    article.className = 'qt-featured-project';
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
        <div class="qt-featured-buttons"><a class="qt-featured-secondary" href="#qtProjectsGrid">View All Projects <i class="fas fa-chevron-down"></i></a></div>
        <div class="qt-featured-footer"><span>DESIGNED TO SOLVE REAL PROBLEMS</span><i class="fas fa-arrow-down"></i></div>
      </div>`;
    if (old) old.replaceWith(article);
    else document.querySelector('#projects .qt-project-grid-heading')?.before(article);
  }

  function renderProjects(items) {
    const grid = document.getElementById('qtProjectsGrid');
    if (!grid) return;
    const featured = items.find(item => item.data?.featured) || items[0] || null;
    renderFeaturedProject(featured);
    const rest = items.filter(item => item !== featured);
    grid.replaceChildren();
    rest.forEach((item, index) => {
      const data = item.data || {};
      const category = (data.category || 'web').toLowerCase();
      const article = document.createElement('article');
      article.className = 'project-card';
      article.dataset.qtCategory = category;
      article.setAttribute('data-aos','fade-up');
      article.innerHTML = `
        <div class="project-image">
          ${item.image_path ? `<img src="${esc(safeUrl(item.image_path))}" alt="${esc(item.title)}" loading="lazy">` : ''}
          <div class="project-overlay"><span class="qt-project-open-label">PROJECT DETAILS</span></div>
          <span class="qt-card-index">${String(index+1).padStart(2,'0')}</span>
        </div>
        <div class="project-info">
          <span class="project-lang"><i class="${esc(safeIcon(data.icon || (category==='java'?'fab fa-java':category==='python'?'fab fa-python':category==='react'?'fab fa-react':'fas fa-code')))}"></i> ${esc(item.subtitle || category.toUpperCase())}</span>
          <h3 class="project-title">${esc(item.title)}</h3>
          <p class="project-desc">${esc(item.description || '')}</p>
          <div class="qt-card-footer"><span>${esc(data.technology || 'SELECTED PROJECT')}</span><i class="fas fa-arrow-up-right-from-square"></i></div>
        </div>`;
      grid.appendChild(article);
    });
    const noProjects = document.getElementById('qtNoProjects');
    if (noProjects) noProjects.hidden = items.length > 0;
    const count = document.getElementById('qtProjectCount');
    if (count) count.textContent = `Showing all ${items.length} projects`;

    let activeFilter = 'all';
    const filterButtons = Array.from(document.querySelectorAll('.qt-filter[data-qt-filter]'));
    const search = document.getElementById('qtProjectSearch');
    function applyFilter() {
      const query = (search?.value || '').trim().toLowerCase();
      let visible = 0;
      grid.querySelectorAll('.project-card').forEach(card => {
        const category = (card.dataset.qtCategory || '').toLowerCase();
        const matchCategory = activeFilter === 'all' || category === activeFilter || (activeFilter === 'web' && category === 'react');
        const matchText = !query || card.textContent.toLowerCase().includes(query);
        card.hidden = !(matchCategory && matchText);
        if (!card.hidden) visible++;
      });
      const feature = document.querySelector('.qt-featured-project');
      if (feature) {
        const category = (feature.dataset.qtCategory || 'web').toLowerCase();
        const matchCategory = activeFilter === 'all' || category === activeFilter || (activeFilter === 'web' && category === 'react');
        feature.hidden = !(matchCategory && (!query || feature.textContent.toLowerCase().includes(query)));
      }
      if (count) count.textContent = `Showing ${visible + (feature && !feature.hidden ? 1 : 0)} of ${items.length} projects`;
      if (noProjects) noProjects.hidden = visible > 0 || (feature && !feature.hidden);
    }
    filterButtons.forEach(button => {
      button.addEventListener('click', () => {
        activeFilter = button.dataset.qtFilter || 'all';
        filterButtons.forEach(other => {
          const active = other === button;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        if (search) search.value = '';
        applyFilter();
      });
    });
    search?.addEventListener('input', applyFilter);
    document.querySelectorAll('[data-qt-tech]').forEach(node => node.addEventListener('click', () => {
      activeFilter = node.dataset.qtTech || 'all';
      filterButtons.forEach(button => {
        const active = button.dataset.qtFilter === activeFilter;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      if (search) search.value = '';
      applyFilter();
    }));
    applyFilter();
  }

  function renderServices(items) {
    const grid = document.querySelector('#services .services-grid');
    if (!grid) return;
    grid.replaceChildren();
    items.forEach((item,index) => {
      const tags = Array.isArray(item.data?.tags) ? item.data.tags : [];
      const card = document.createElement('article');
      card.className = 'service-card';
      card.setAttribute('data-aos','fade-up');
      card.setAttribute('data-aos-delay',String(index*100));
      card.innerHTML = `<div class="service-icon"><i class="${esc(safeIcon(item.data?.icon))}"></i></div><h3 class="service-title">${esc(item.title)}</h3><p class="service-desc">${esc(item.description || '')}</p><div class="service-langs">${tags.map(tag=>`<span>${esc(tag)}</span>`).join('')}</div>`;
      grid.appendChild(card);
    });
  }

  function renderAchievements(items) {
    const grid = document.querySelector('#achievements .stats-grid');
    if (!grid) return;
    grid.replaceChildren();
    items.forEach((item,index) => {
      const data = item.data || {};
      const card = document.createElement('div');
      card.className = 'stat-item';
      card.setAttribute('data-aos','zoom-in');
      card.setAttribute('data-aos-delay',String(index*100));
      card.innerHTML = `<div class="stat-icon"><i class="${esc(safeIcon(data.icon || 'fas fa-award'))}"></i></div><h3 class="stat-number" data-count="${Number(data.count)||0}" data-suffix="${esc(data.suffix||'')}">${(Number(data.count)||0).toLocaleString()}${esc(data.suffix||'')}</h3><p class="stat-label">${esc(item.title)}</p>`;
      grid.appendChild(card);
    });
  }

  function renderTestimonials(items) {
    const grid = document.querySelector('#testimonials .testimonials-grid');
    if (!grid) return;
    grid.replaceChildren();
    items.forEach((item,index) => {
      const card = document.createElement('div');
      card.className = 'testimonial-card';
      card.setAttribute('data-aos','fade-up');
      card.setAttribute('data-aos-delay',String(index*100));
      card.innerHTML = `<div class="quote-icon"><i class="fas fa-quote-left"></i></div><p class="testimonial-text">“${esc(item.description || '')}”</p><div class="testimonial-author"><div class="author-avatar"><i class="fas fa-user"></i></div><div><h4 class="author-name">${esc(item.title)}</h4><p class="author-role">${esc(item.subtitle || '')}</p></div></div>`;
      grid.appendChild(card);
    });
  }

  function renderBlog(items) {
    const grid = document.querySelector('#blog .blog-grid');
    if (!grid) return;
    grid.replaceChildren();
    items.forEach((item,index) => {
      const data = item.data || {};
      const card = document.createElement('article');
      card.className = 'blog-card';
      card.setAttribute('data-aos','fade-up');
      card.setAttribute('data-aos-delay',String(index*100));
      const link = safeUrl(data.link || '#');
      card.innerHTML = `<div class="blog-image">${item.image_path ? `<img src="${esc(safeUrl(item.image_path))}" alt="${esc(item.title)}" loading="lazy">` : ''}</div><div class="blog-content"><div class="blog-meta"><span><i class="fas fa-calendar"></i> ${esc(data.date || '')}</span><span><i class="fas fa-tag"></i> ${esc(data.category || item.subtitle || '')}</span></div><h3 class="blog-title">${esc(item.title)}</h3><p class="blog-desc">${esc(item.description || '')}</p><a class="blog-read-more" href="${esc(link)}">Read More <i class="fas fa-arrow-right"></i></a></div>`;
      grid.appendChild(card);
    });
  }

  function renderProcess(items) {
    const track = document.querySelector('#process .qt-process-track');
    if (!track) return;
    track.replaceChildren();
    items.forEach((item,index) => {
      const step = document.createElement('article');
      step.className = 'qt-process-step';
      step.setAttribute('data-aos','fade-up');
      step.setAttribute('data-aos-delay',String(index*80));
      step.innerHTML = `<span class="qt-step-number">${esc(item.subtitle || String(index+1).padStart(2,'0'))}</span><div class="qt-step-icon"><i class="${esc(safeIcon(item.data?.icon || 'fas fa-code'))}"></i></div><h3>${esc(item.title)}</h3><p>${esc(item.description || '')}</p>`;
      track.appendChild(step);
    });
  }

  function renderTechnology(items, projects) {
    const orbit = document.querySelector('#tech-stack .qt-tech-orbit');
    if (!orbit) return;
    orbit.querySelectorAll('.qt-tech-node').forEach(node => node.remove());
    const positions = [
      {top:'9%',left:'50%',transform:'translateX(-50%)'},
      {right:'0',top:'50%',transform:'translateY(-50%)'},
      {bottom:'9%',left:'50%',transform:'translateX(-50%)'},
      {left:'0',top:'50%',transform:'translateY(-50%)'}
    ];
    const known = ['java','python','web','react'];
    let selected = null;

    function showDetail(item, node) {
      selected = item;
      orbit.querySelectorAll('.qt-tech-node').forEach(n => n.classList.toggle('is-selected', n === node));
      const data = item.data || {};
      const category = data.category || item.subtitle?.toLowerCase() || 'web';
      const matching = (projects || []).filter(project => (project.data?.category || '').toLowerCase() === category);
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
      if (count) count.textContent = `${matching.length} project${matching.length===1?'':'s'}`;
      if (description) description.textContent = item.description || 'Technology used across selected Quadra Tech projects.';
      if (list) {
        list.replaceChildren();
        matching.forEach(project => {
          const li = document.createElement('li');
          li.textContent = project.title;
          list.appendChild(li);
        });
      }
      if (button) {
        button.onclick = () => {
          const filter = document.querySelector(`.qt-filter[data-qt-filter="${CSS.escape(category)}"]`);
          if (filter) filter.click();
          document.getElementById('projects')?.scrollIntoView({behavior:'smooth',block:'start'});
        };
        button.firstChild && (button.firstChild.textContent = 'View projects ');
      }
    }

    items.forEach((item,index) => {
      const data = item.data || {};
      const category = String(data.category || item.subtitle || item.title).toLowerCase().replace(/[^a-z0-9-]/g,'-');
      const node = document.createElement('button');
      node.type = 'button';
      node.className = `qt-tech-node ${known.includes(category) ? 'qt-node-'+category : ''}`;
      node.dataset.qtTech = category;
      node.setAttribute('aria-label',`Show ${item.title} projects`);
      const icon = document.createElement('i');
      icon.className = safeIcon(data.icon);
      const label = document.createElement('span');
      label.textContent = item.title;
      node.append(icon,label);
      if (index < 4 && known.includes(category)) {
        Object.assign(node.style, positions[known.indexOf(category)]);
      } else {
        const angle = (Math.PI * 2 * index / Math.max(items.length,1)) - Math.PI/2;
        node.style.top = `${50 + Math.sin(angle)*39}%`;
        node.style.left = `${50 + Math.cos(angle)*43}%`;
        node.style.transform = 'translate(-50%,-50%)';
      }
      node.addEventListener('mouseenter', () => showDetail(item,node));
      node.addEventListener('focus', () => showDetail(item,node));
      node.addEventListener('click', () => {
        showDetail(item,node);
        const filter = document.querySelector(`.qt-filter[data-qt-filter="${CSS.escape(category)}"]`);
        if (filter) filter.click();
        document.getElementById('projects')?.scrollIntoView({behavior:'smooth',block:'start'});
      });
      orbit.appendChild(node);
    });
    if (items[0]) {
      const firstNode = orbit.querySelector('.qt-tech-node');
      if (firstNode) showDetail(items[0],firstNode);
    }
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
    const footer = document.querySelector('body > footer.footer');
    if (footer && settings.footer_copyright) {
      const copyright = footer.querySelector('p, .copyright, .footer-bottom');
      if (copyright) copyright.textContent = settings.footer_copyright;
    }
  }

  async function load() {
    try {
      const response = await fetch(API, {cache:'no-store',credentials:'same-origin',headers:{'Accept':'application/json'}});
      if (!response.ok) return;
      const data = await response.json();
      if (!data.ok) return;

      const profiles = window.QT_PROFILE_DATA || {};
      Object.keys(profiles).forEach(key => delete profiles[key]);
      (data.members || []).forEach(member => {
        const profile = member.profile_data || {};
        profiles[member.slug] = {
          name: member.name,
          role: member.role,
          photo: member.image_path || '../assets/images/logo.png',
          bio: member.description || '',
          about: profile.about || '',
          skills: Array.isArray(profile.skills) ? profile.skills : [],
          tags: Array.isArray(profile.tags) ? profile.tags : [],
          education: Array.isArray(profile.education) ? profile.education : [],
          awards: Array.isArray(profile.awards) ? profile.awards : [],
          certificates: Array.isArray(profile.certificates) ? profile.certificates : [],
          hobbies: Array.isArray(profile.hobbies) ? profile.hobbies : [],
          gallery: Array.isArray(profile.gallery) ? profile.gallery : [],
          contact: Array.isArray(profile.contact) ? profile.contact : [],
          memoryBook: Array.isArray(profile.memoryBook) ? profile.memoryBook : []
        };
      });
      renderTeam(data.members || []);
      if (typeof window.QT_REBUILD_GALLERY === 'function') window.QT_REBUILD_GALLERY((data.gallery || []).map(item => ({...item, src: safeUrl(item.src)})));
      const content = data.content || {};
      if (Array.isArray(content.projects)) renderProjects(content.projects);
      if (Array.isArray(content.services)) renderServices(content.services);
      if (Array.isArray(content.achievements)) renderAchievements(content.achievements);
      if (Array.isArray(content.testimonials)) renderTestimonials(content.testimonials);
      if (Array.isArray(content.blog)) renderBlog(content.blog);
      if (Array.isArray(content.process)) renderProcess(content.process);
      if (Array.isArray(content.technology)) renderTechnology(content.technology, content.projects || []);
      applySettings(data.settings || {});
      refreshAOSAfterCMS();
      window.QT_CMS_READY = true;
    } catch (error) {
      // The static site remains fully usable if the PHP/MySQL CMS has not been installed yet.
      console.info('Quadra Tech CMS is not connected yet; using the bundled website content.');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
