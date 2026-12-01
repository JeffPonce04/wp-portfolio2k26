/* Quadra Tech client testimonials — database-backed public submission and feed. */
(() => {
  'use strict';

  const API = (window.QT_CMS_CONFIG && window.QT_CMS_CONFIG.testimonialsUrl) || '../api/testimonials.php';
  const $ = id => document.getElementById(id);
  const hub = $('qtTmHub');
  const section = $('testimonials');
  const previewGrid = section ? section.querySelector('.testimonials-grid') : null;
  const openButton = $('qtTmOpen');
  const closeButton = $('qtTmClose');
  const feed = $('qtTmFeed');
  const form = $('qtTmForm');
  const nameInput = $('qtTmName');
  const roleInput = $('qtTmRole');
  const messageInput = $('qtTmMsg');
  const ratingBox = $('qtTmRate');
  const errorBox = $('qtTmError');
  const statusBox = $('qtTmStatus');
  const countBox = $('qtTmCount');
  const sortSelect = $('qtTmSort');
  const avgStat = $('qtStatAvg');
  const postsStat = $('qtStatPosts');

  if (!hub || !section || !form || !feed) return;

  let items = [];
  let rating = 0;
  let loading = false;

  const safeText = value => String(value ?? '');
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  async function request(method = 'GET', payload = null) {
    const options = {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    };
    if (payload) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(payload);
    }
    const response = await fetch(API, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.message || 'Could not connect to the testimonials database.');
    return data;
  }

  function sortedItems() {
    const result = items.slice();
    if (sortSelect?.value === 'top') {
      result.sort((a,b) => Number(b.rating) - Number(a.rating) || new Date(b.created_at) - new Date(a.created_at));
    } else {
      result.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return result;
  }

  function renderFeed() {
    feed.replaceChildren();
    const visible = sortedItems();
    if (!visible.length) {
      feed.append(make('div','qt-tm-empty','No approved client testimonials yet. You can be the first to share your experience.'));
      updateStats();
      return;
    }

    visible.forEach(item => {
      const article = make('article','qt-post');
      article.id = `testimonial-${item.id}`;

      const header = make('header','qt-post-head');
      const avatar = make('div','qt-avatar',safeText(item.name).trim().charAt(0).toUpperCase() || 'C');
      const who = make('div','qt-who');
      who.append(make('strong','',item.name || 'Client'));
      const date = item.created_at ? new Date(String(item.created_at).replace(' ','T')).toLocaleDateString() : '';
      who.append(make('span','',[item.role, date].filter(Boolean).join(' · ')));
      const stars = make('div','qt-stars');
      stars.setAttribute('aria-label',`${Number(item.rating)||0} out of 5 stars`);
      for (let i=0;i<5;i++) stars.append(make('i',i < Number(item.rating) ? 'fas fa-star' : 'far fa-star'));
      header.append(avatar,who,stars);

      article.append(header,make('p','qt-post-text',item.message || ''));
      feed.append(article);
    });
    updateStats();
  }

  function renderPreview() {
    if (!previewGrid) return;
    previewGrid.replaceChildren();

    const visible = sortedItems().slice(0, 3);
    if (!visible.length) {
      const empty = make('p', 'qt-testimonials-empty',
        'No approved client testimonials yet. Select “Share your experience” to submit feedback.');
      previewGrid.append(empty);
      return;
    }

    visible.forEach((item, index) => {
      const card = make('article', 'testimonial-card');
      card.setAttribute('data-aos', 'fade-up');
      card.setAttribute('data-aos-delay', String(index * 100));

      const quote = make('div', 'quote-icon');
      quote.append(make('i', 'fas fa-quote-left'));

      const ratingLine = make('div', 'qt-client-rating');
      const stars = Math.max(0, Math.min(5, Number(item.rating) || 0));
      ratingLine.textContent = `${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`;
      ratingLine.setAttribute('aria-label', `${stars} out of 5 stars`);

      const message = make('p', 'testimonial-text', `“${safeText(item.message)}”`);
      const author = make('div', 'testimonial-author');
      const avatar = make('div', 'author-avatar');
      avatar.append(make('i', 'fas fa-user'));
      const identity = document.createElement('div');
      identity.append(make('h4', 'author-name', item.name || 'Client'));
      identity.append(make('p', 'author-role', item.role || 'Client'));
      author.append(avatar, identity);

      card.append(quote, ratingLine, message, author);
      previewGrid.append(card);
    });

    if (window.AOS && typeof window.AOS.refreshHard === 'function') {
      requestAnimationFrame(() => window.AOS.refreshHard());
    }
  }

  function updateStats() {
    if (postsStat) postsStat.textContent = String(items.length);
    const rated = items.filter(item => Number(item.rating) > 0);
    if (avgStat) {
      avgStat.textContent = rated.length
        ? (rated.reduce((sum,item) => sum + Number(item.rating),0) / rated.length).toFixed(1)
        : '—';
    }
  }

  async function loadItems() {
    if (loading) return;
    loading = true;
    feed.setAttribute('aria-busy','true');
    try {
      const data = await request('GET');
      items = Array.isArray(data.items) ? data.items : [];
      renderFeed();
      renderPreview();
    } catch (error) {
      feed.replaceChildren(make('div','qt-tm-empty',error.message));
      updateStats();
    } finally {
      loading = false;
      feed.removeAttribute('aria-busy');
    }
  }

  function openHub() {
    hub.classList.add('active');
    hub.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    hub.scrollTop = 0;
    loadItems();
    closeButton?.focus({preventScroll:true});
  }

  function closeHub() {
    hub.classList.remove('active');
    hub.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
    openButton?.focus({preventScroll:true});
  }

  function setRating(value) {
    rating = Math.max(0,Math.min(5,Number(value)||0));
    ratingBox?.querySelectorAll('button[data-v]').forEach(button => {
      const selected = Number(button.dataset.v) <= rating;
      button.classList.toggle('is-on',selected);
      button.setAttribute('aria-checked',String(Number(button.dataset.v) === rating));
    });
  }

  openButton?.addEventListener('click',openHub);
  closeButton?.addEventListener('click',closeHub);
  sortSelect?.addEventListener('change',renderFeed);

  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && hub.classList.contains('active')) closeHub();
  });

  ratingBox?.addEventListener('click',event => {
    const button = event.target.closest('button[data-v]');
    if (button) setRating(button.dataset.v);
  });

  messageInput?.addEventListener('input',() => {
    if (countBox) countBox.textContent = `${messageInput.value.length} / 2,000`;
  });

  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (errorBox) errorBox.textContent = '';
    if (statusBox) statusBox.textContent = '';

    const name = nameInput.value.trim();
    const role = roleInput.value.trim();
    const message = messageInput.value.trim();
    const website = $('qtTmWebsite')?.value || '';

    if (name.length < 2) {
      if (errorBox) errorBox.textContent = 'Please enter your name.';
      nameInput.focus();
      return;
    }
    if (!rating) {
      if (errorBox) errorBox.textContent = 'Please select a star rating.';
      return;
    }
    if (message.length < 10) {
      if (errorBox) errorBox.textContent = 'Please write at least 10 characters.';
      messageInput.focus();
      return;
    }

    const submit = form.querySelector('button[type="submit"]');
    const original = submit?.innerHTML || '';
    if (submit) {
      submit.disabled = true;
      submit.innerHTML = '<i class="fas fa-spinner fa-spin"></i>&nbsp; Sending…';
    }

    try {
      const result = await request('POST',{name,role,rating,message,website});
      form.reset();
      setRating(0);
      if (countBox) countBox.textContent = '0 / 2,000';
      if (statusBox) statusBox.textContent = result.message || 'Your testimonial has been submitted for review.';
      await loadItems();
    } catch (error) {
      if (errorBox) errorBox.textContent = error.message;
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.innerHTML = original;
      }
    }
  });

  // Load approved database entries for the full-screen feed.
  loadItems();
})();
