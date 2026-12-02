(() => {
  'use strict';

  const config = window.QT_ADMIN_CONFIG || {};
  const workspace = document.getElementById('workspace');
  const modalLayer = document.getElementById('modalLayer');
  const modalBody = document.getElementById('modalBody');
  const modalTitle = document.getElementById('modalTitle');
  const modalSave = document.getElementById('modalSave');
  const toastRegion = document.getElementById('toastRegion');
  let csrf = config.csrf || '';
  let currentView = 'overview';
  let currentContentModule = 'school';
  let modalSaveHandler = null;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[ch]));
  }

  function toast(message, error = false) {
    const node = document.createElement('div');
    node.className = 'toast' + (error ? ' error' : '');
    node.textContent = message;
    toastRegion.appendChild(node);
    setTimeout(() => node.remove(), 3800);
  }

  async function apiGet(module, extra = {}) {
    const params = new URLSearchParams({module, ...extra});
    const response = await fetch(`${config.api}?${params.toString()}`, {
      credentials: 'same-origin',
      headers: {'Accept':'application/json'}
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      window.location.href = 'login.php';
      throw new Error('Your session has expired.');
    }
    if (!response.ok || !data.ok) throw new Error(data.message || 'Could not load this section.');
    return data;
  }

  async function apiPost(module, action, payload = {}, id = 0, file = null) {
    const form = new FormData();
    form.append('module', module);
    form.append('action', action);
    form.append('id', String(id || 0));
    form.append('payload', JSON.stringify(payload));
    if (file) form.append('image', file);
    const response = await fetch(config.api, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {'X-CSRF-Token': csrf, 'Accept':'application/json'},
      body: form
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      window.location.href = 'login.php';
      throw new Error('Your session has expired.');
    }
    if (!response.ok || !data.ok) throw new Error(data.message || 'The change could not be saved.');
    return data;
  }

  function setView(view) {
    currentView = view;
    $$('.side-link').forEach(button => button.classList.toggle('active', button.dataset.view === view));
    const labels = {
      overview:'Overview',members:'About Us',profiles:'Profiles',gallery:'Our Gallery',
      content:'Website Content',testimonials:'Client Testimonials',home:'Home / Cover Page',
      'contact-footer':'Contact & Footer',settings:'Section Settings'
    };
    $('#viewTitle').textContent = labels[view] || 'Dashboard';
    $('#sidebar').classList.remove('open');
    renderView(view);
  }

async function renderView(view) {
    workspace.innerHTML = `
      <div class="loading-state">
        <span class="spinner"></span>
        Loading ${esc(view.replace('-', ' '))}...
      </div>
    `;

    try {
        switch (view) {
            case 'overview':
                await renderOverview();
                break;

            case 'members':
                await renderMembers();
                break;

            case 'profiles':
                await renderProfiles();
                break;

            case 'gallery':
                await renderGallery();
                break;

            case 'content':
                await renderContent();
                break;

            case 'testimonials':
                await renderClientTestimonials();
                break;

            case 'home':
                await renderHomeSettings();
                break;

            case 'contact-footer':
                await renderContactFooterSettings();
                break;

            case 'settings':
                await renderSettings();
                break;

            default:
                workspace.innerHTML = emptyCard(
                    'fa-triangle-exclamation',
                    'Section not found',
                    'The selected dashboard section has no registered editor.'
                );
                return;
        }

    } catch (error) {
        console.error('Dashboard rendering error:', error);

        workspace.innerHTML = `
          <div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <strong>Unable to load this section</strong>
            <p>${esc(error.message || 'Please check your database connection.')}</p>
            <button class="btn btn-primary" id="retrySection">
              <i class="fa-solid fa-rotate"></i> Try Again
            </button>
          </div>
        `;

        document.getElementById('retrySection')
            ?.addEventListener('click', () => renderView(view));
    }
}

  async function renderOverview() {
    const data = await apiGet('overview');
    const s = data.stats || {};
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Your website at a glance</h2><p>Manage the people, photos, and content that make Quadra Tech yours.</p></div><span class="badge">LIVE CMS</span></div>
      <div class="stats-grid">
        ${statCard('fa-people-group','Team members',s.members ?? 0,'About Us profiles')}
        ${statCard('fa-images','Gallery photos',s.gallery ?? 0,'Published photographs')}
        ${statCard('fa-code','Projects',s.projects ?? 0,'Featured work')}
        ${statCard('fa-layer-group','Content items',s.content ?? 0,'Across website sections')}
      </div>
      <div class="panel">
        <div class="panel-header"><div><h3>Quick actions</h3><p>Jump straight into the most-used content tools.</p></div><span class="badge">ADMINISTRATOR</span></div>
        <div class="panel-body"><div class="quick-grid">
          <button class="quick-card" data-go="members"><i class="fa-solid fa-user-plus"></i><strong>Manage About Us</strong><span>Add members, update roles, descriptions, photos, and social links.</span></button>
          <button class="quick-card" data-go="profiles"><i class="fa-regular fa-id-card"></i><strong>Edit team profiles</strong><span>Update biographies, education, certificates, skills, and memories.</span></button>
          <button class="quick-card" data-go="gallery"><i class="fa-regular fa-images"></i><strong>Update gallery</strong><span>Upload, replace, organize, or remove website photographs.</span></button>
          <button class="quick-card" data-go="content"><i class="fa-solid fa-layer-group"></i><strong>Manage website content</strong><span>Edit projects, services, achievements, testimonials, and blog posts.</span></button>
          <button class="quick-card" data-go="home"><i class="fa-solid fa-panorama"></i><strong>Edit cover page</strong><span>Update the homepage headline and introduction.</span></button>
          <button class="quick-card" data-go="contact-footer"><i class="fa-solid fa-address-card"></i><strong>Contact & footer</strong><span>Update contact details and footer copy.</span></button>
          <button class="quick-card" data-go="testimonials"><i class="fa-solid fa-comments"></i><strong>Review client testimonials</strong><span>Approve, edit, or remove client-submitted feedback.</span></button>
          <button class="quick-card" data-go="settings"><i class="fa-solid fa-shield-halved"></i><strong>Account security</strong><span>Change your administrator password and protect access.</span></button>
        </div></div>
      </div>
      <div class="notice" style="margin-top:18px"><strong>Good to know:</strong> Changes are saved to MySQL and published to the public website. The original visual theme, effects, and transitions remain separate from your content.</div>
    `;
    $$('.quick-card').forEach(button => button.addEventListener('click', () => setView(button.dataset.go)));
  }

  function statCard(icon, label, value, foot) {
    return `<article class="stat-card"><div class="stat-top"><span>${esc(label)}</span><span class="stat-icon"><i class="fa-solid ${icon}"></i></span></div><div class="stat-value">${Number(value).toLocaleString()}</div><div class="stat-foot">${esc(foot)}</div></article>`;
  }

  async function renderMembers() {
    const {items = []} = await apiGet('members');
    $('#memberCount').textContent = String(items.length).padStart(2,'0');
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Meet the team</h2><p>Add or update the people shown in the About Us section. Name, role, description, photo, and social links are editable here.</p></div><button class="btn btn-primary" id="addMember"><i class="fa-solid fa-plus"></i> Add team member</button></div>
      <div class="member-grid">${items.length ? items.map(memberCard).join('') : emptyCard('fa-people-group','No team members yet','Add your first team member to get started.')}</div>
    `;
    $('#addMember')?.addEventListener('click', () => openMemberEditor(null));
    $$('.member-edit').forEach(button => button.addEventListener('click', () => openMemberEditor(items.find(x => x.id === Number(button.dataset.id)))));
    $$('.member-delete').forEach(button => button.addEventListener('click', () => deleteItem('members', Number(button.dataset.id), 'Delete this team member?')));
  }

  function memberCard(item) {
    return `<article class="member-card">
      <div class="member-cover"><img src="${esc(item.image_path || '../assets/images/logo.png')}" alt="${esc(item.name)}"></div>
      <div class="member-body"><h3>${esc(item.name)}</h3><div class="member-role">${esc(item.role)}</div>
      <p class="member-desc">${esc(item.description)}</p>
      <div class="card-actions"><button class="small-action member-edit" data-id="${item.id}"><i class="fa-regular fa-pen-to-square"></i> Edit details</button><button class="small-action danger member-delete" data-id="${item.id}"><i class="fa-regular fa-trash-can"></i></button></div></div>
    </article>`;
  }

  function openMemberEditor(item) {
    const isEdit = Boolean(item);
    const social = item?.social_links || {};
    modalTitle.textContent = isEdit ? 'Edit team member' : 'Add a team member';
    modalBody.innerHTML = `
      <form id="editorForm" class="form-grid">
        <div class="field"><label>Full name *</label><input name="name" required value="${esc(item?.name || '')}" placeholder="Enter full name"></div>
        <div class="field"><label>Role *</label><input name="role" required value="${esc(item?.role || '')}" placeholder="e.g. PROJECT MANAGER"></div>
        <div class="field full"><label>About Us description</label><textarea name="description" placeholder="Write a short introduction…">${esc(item?.description || '')}</textarea></div>
        <div class="field full"><label>Profile image ${isEdit ? '(optional replacement)' : ''}</label><input type="file" name="image" accept="image/png,image/jpeg,image/webp,image/gif"><small>JPG, PNG, WEBP, or GIF · Maximum 8 MB. ${isEdit ? 'Leave empty to keep the current photo.' : 'A photo can be added now or replaced later.'}</small></div>
        <div class="field"><label>Facebook URL</label><input name="facebook" value="${esc(social.facebook || '')}" placeholder="https://facebook.com/…"></div>
        <div class="field"><label>Instagram URL</label><input name="instagram" value="${esc(social.instagram || '')}" placeholder="https://instagram.com/…"></div>
        <div class="field"><label>Telegram URL</label><input name="telegram" value="${esc(social.telegram || '')}" placeholder="https://t.me/…"></div>
        <div class="field"><label>GitHub URL</label><input name="github" value="${esc(social.github || '')}" placeholder="https://github.com/…"></div>
        <div class="field"><label>LinkedIn URL</label><input name="linkedin" value="${esc(social.linkedin || '')}" placeholder="https://linkedin.com/in/…"></div>
        <div class="field"><label>Other account URL</label><input name="website" value="${esc(social.website || '')}" placeholder="https://…"></div>
      </form>`;
    openModalSave(async () => {
      const form = $('#editorForm', modalBody);
      if (!form.reportValidity()) return false;
      const values = Object.fromEntries(new FormData(form).entries());
      const file = form.querySelector('input[type=file]').files[0] || null;
      const payload = {
        name: values.name, role: values.role, description: values.description,
        social_links: {
          facebook: values.facebook, instagram: values.instagram, telegram: values.telegram,
          github: values.github, linkedin: values.linkedin, website: values.website
        }
      };
      await apiPost('members', isEdit ? 'update' : 'create', payload, item?.id || 0, file);
      toast(isEdit ? 'Team member updated.' : 'Team member added.');
      closeModal();
      renderMembers();
    });
  }

  async function renderProfiles() {
    const {items = []} = await apiGet('profiles');
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Individual profile editor</h2><p>Names and roles are locked in this section. Edit the profile story, education, certificates, awards, skills, interests, contact information, and photo collections.</p></div><span class="badge">NAME & ROLE LOCKED</span></div>
      <div class="member-grid">${items.length ? items.map(item => `
        <article class="member-card"><div class="member-cover"><img src="${esc(item.image_path || '../assets/images/logo.png')}" alt="${esc(item.name)}"></div>
        <div class="member-body"><h3>${esc(item.name)}</h3><div class="member-role">${esc(item.role)}</div><p class="member-desc">${esc(item.description)}</p>
        <div class="card-actions"><button class="small-action profile-edit" data-id="${item.id}"><i class="fa-regular fa-pen-to-square"></i> Manage profile</button></div></div></article>`).join('') : emptyCard('fa-id-card','No profiles available','Add a team member first.')}</div>
    `;
    $$('.profile-edit').forEach(button => button.addEventListener('click', () => openProfileEditor(items.find(x => x.id === Number(button.dataset.id)))));
  }

  const profileArrays = {
       education: {label:'Education', fields:[['school','School / Institution'],['level','Level / Qualification'],['period','Year / Period'],['logo','School logo']]},
    certificates: {label:'Certificates', fields:[['title','Certificate title'],['issuer','Issuing organization'],['date','Date'],['description','Description'],['image','Certificate image']]},
    awards: {label:'Achievements & Awards', fields:[['title','Award / achievement'],['items','Details (separate with commas)'],['img','Award image']]},
    skills: {label:'Skills', fields:[['name','Skill'],['percent','Proficiency (0–100)']]},
    hobbies: {label:'Activities & Interests', fields:[['name','Activity / interest'],['icon','Font Awesome icon class (optional)']]},
    contact: {label:'Contact Information', fields:[['title','Contact type'],['val','Contact detail'],['icon','Icon class (optional)']]},
     gallery: {label:'Photo Showcase', fields:[['src','Photo'],['title','Photo title'],['caption','Caption']]},
    memoryBook: {label:'Memory Book', fields:[['src','Photo'],['title','Photo title'],['caption','Memory / caption']]}
  };
  const imageFieldKeys = ['logo','image','img','src'];
  function arrayEditor(key, items = []) {
    const def = profileArrays[key];
    const rows = (Array.isArray(items) ? items : []).map(item => arrayRow(def.fields, item)).join('');
    return `<section class="profile-array-section"><div class="form-section-title">${esc(def.label)}</div><div class="array-editor" data-array-editor="${key}">${rows}</div><button class="array-add" type="button" data-array-add="${key}"><i class="fa-solid fa-plus"></i> Add ${esc(def.label.replace(/s$/,''))}</button></section>`;
  }

  function dropzoneField(key, label, value) {
    const has = Boolean(value);
    return `<div class="array-field img-field"><label>${esc(label)}</label>
      <div class="dropzone ${has ? 'has-image' : ''}" data-dropzone tabindex="0" role="button" aria-label="Upload ${esc(label)}">
        <input type="hidden" data-field="${key}" value="${esc(value || '')}">
        <input type="file" class="dz-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
        <div class="dz-preview">${has ? `<img src="${esc(value)}" alt="">` : '<i class="fa-regular fa-image"></i>'}</div>
        <div class="dz-text"><strong>Drag &amp; drop</strong><span>or click to upload</span></div>
        <button type="button" class="dz-clear" title="Remove image"><i class="fa-solid fa-xmark"></i></button>
        <div class="dz-progress"><i class="fa-solid fa-spinner fa-spin"></i> Uploading…</div>
      </div></div>`;
  }

  function arrayRow(fields, item = {}) {
    return `<div class="array-row">${fields.map(([key,label]) => {
      if (imageFieldKeys.includes(key)) return dropzoneField(key, label, item[key]);
      const isLong = ['description','items'].includes(key);
      return `<div class="array-field"><label>${esc(label)}</label>${isLong ? `<textarea data-field="${key}" placeholder="${esc(label)}">${esc(Array.isArray(item[key]) ? item[key].join(', ') : (item[key] || ''))}</textarea>` : `<input data-field="${key}" value="${esc(item[key] ?? '')}" placeholder="${esc(label)}">`}</div>`;
    }).join('')}<button class="array-remove" type="button" title="Remove item"><i class="fa-solid fa-xmark"></i></button></div>`;
  }

  function openProfileEditor(item) {
    if (!item) return;
    const profile = item.profile_data || {};
    modalTitle.textContent = `Manage ${item.name}'s profile`;
    modalLayer.querySelector('.editor-modal').classList.add('wide');
    modalBody.innerHTML = `
      <form id="editorForm">
        <div class="form-grid">
          <div class="field"><label>Name (cannot be changed here)</label><input readonly value="${esc(item.name)}"></div>
          <div class="field"><label>Role (cannot be changed here)</label><input readonly value="${esc(item.role)}"></div>
          <div class="field full"><label>Profile description</label><textarea name="description">${esc(item.description || '')}</textarea></div>
          <div class="field full"><label>About Me</label><textarea name="about" placeholder="Write a first-person introduction…">${esc(profile.about || '')}</textarea></div>
          <div class="field full"><label>Technology / skill tags (comma-separated)</label><input name="tags" value="${esc((profile.tags || []).join(', '))}" placeholder="HTML, CSS, JavaScript…"></div>
        </div>
        ${Object.keys(profileArrays).map(key => arrayEditor(key, profile[key] || [])).join('')}
        <div class="notice" style="margin-top:18px">For photo fields, drag an image onto the box or click it to upload (JPG, PNG, WEBP or GIF, max 8 MB). Click Save changes when you're done.</div>
      </form>`;
    modalLayer.querySelector('.editor-modal').classList.add('wide');
    $$('[data-array-add]', modalBody).forEach(button => button.addEventListener('click', () => {
      const key = button.dataset.arrayAdd;
      const container = $(`[data-array-editor="${key}"]`, modalBody);
      container.insertAdjacentHTML('beforeend', arrayRow(profileArrays[key].fields, {}));
      bindArrayRemove(container);
    }));
    $$('[data-array-editor]', modalBody).forEach(bindArrayRemove);
    openModalSave(async () => {
      const form = $('#editorForm', modalBody);
      const values = Object.fromEntries(new FormData(form).entries());
      const nextProfile = {...profile, about: values.about || '', tags: values.tags.split(',').map(x => x.trim()).filter(Boolean)};
      Object.keys(profileArrays).forEach(key => {
        const container = $(`[data-array-editor="${key}"]`, modalBody);
        nextProfile[key] = $$('.array-row', container).map(row => {
          const obj = {};
          $$('[data-field]', row).forEach(field => obj[field.dataset.field] = field.value.trim());
          if (key === 'awards') obj.items = (obj.items || '').split(',').map(x => x.trim()).filter(Boolean);
          if (key === 'skills') obj.percent = Math.max(0, Math.min(100, Number(obj.percent || 0)));
          return obj;
        }).filter(obj => Object.values(obj).some(value => Array.isArray(value) ? value.length : String(value).trim()));
      });
      await apiPost('profiles', 'update', {description: values.description || '', profile_data: nextProfile}, item.id);
      toast('Profile details saved.');
      closeModal();
      renderProfiles();
    });
  }

  async function uploadProfileImage(zone, file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { toast('Use a JPG, PNG, WEBP, or GIF image.', true); return; }
    if (file.size > 8 * 1024 * 1024) { toast('Images must be 8 MB or smaller.', true); return; }
    zone.classList.add('is-uploading');
    try {
      const data = await apiPost('profiles', 'upload-image', {}, 0, file);
      zone.querySelector('[data-field]').value = data.path;
      zone.querySelector('.dz-preview').innerHTML = `<img src="${esc(data.path)}" alt="">`;
      zone.classList.add('has-image');
      toast('Image uploaded. Remember to save changes.');
    } catch (error) {
      toast(error.message, true);
    } finally {
      zone.classList.remove('is-uploading');
    }
  }

  modalBody.addEventListener('click', event => {
    const zone = event.target.closest('[data-dropzone]');
    if (!zone) return;
    if (event.target.closest('.dz-clear')) {
      event.stopPropagation();
      zone.querySelector('[data-field]').value = '';
      zone.querySelector('.dz-preview').innerHTML = '<i class="fa-regular fa-image"></i>';
      zone.classList.remove('has-image');
      return;
    }
    if (!zone.classList.contains('is-uploading') && !event.target.matches('.dz-file')) zone.querySelector('.dz-file').click();
  });
  modalBody.addEventListener('change', event => {
    if (!event.target.matches('.dz-file')) return;
    const zone = event.target.closest('[data-dropzone]');
    uploadProfileImage(zone, event.target.files[0]);
    event.target.value = '';
  });
  modalBody.addEventListener('keydown', event => {
    const zone = event.target.closest?.('[data-dropzone]');
    if (zone && event.target === zone && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      zone.querySelector('.dz-file').click();
    }
  });
  ['dragenter','dragover'].forEach(name => modalBody.addEventListener(name, event => {
    const zone = event.target.closest?.('[data-dropzone]');
    if (!zone) return;
    event.preventDefault();
    zone.classList.add('is-drag');
  }));
  ['dragleave','drop'].forEach(name => modalBody.addEventListener(name, event => {
    const zone = event.target.closest?.('[data-dropzone]');
    if (!zone) return;
    event.preventDefault();
    zone.classList.remove('is-drag');
    if (name === 'drop') uploadProfileImage(zone, event.dataTransfer.files[0]);
  }));

  function bindArrayRemove(container) {    $$('.array-remove', container).forEach(button => {
      if (button.dataset.bound) return;
      button.dataset.bound = '1';
      button.addEventListener('click', () => button.closest('.array-row').remove());
    });
  }

  async function renderGallery() {
    const {items = []} = await apiGet('gallery');
    $('#galleryCount').textContent = String(items.length).padStart(2,'0');
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Our Gallery</h2><p>Upload new photographs, replace existing images, update captions, or remove items from the public 3D gallery.</p></div><button class="btn btn-primary" id="addGallery"><i class="fa-solid fa-cloud-arrow-up"></i> Upload image</button></div>
      <div class="gallery-grid">${items.length ? items.map(galleryCard).join('') : emptyCard('fa-images','Your gallery is empty','Upload your first image to publish it on the website.')}</div>
    `;
    $('#addGallery')?.addEventListener('click', () => openGalleryEditor(null));
    $$('.gallery-edit').forEach(button => button.addEventListener('click', () => openGalleryEditor(items.find(x => x.id === Number(button.dataset.id)))));
    $$('.gallery-delete').forEach(button => button.addEventListener('click', () => deleteItem('gallery', Number(button.dataset.id), 'Remove this image from the gallery?')));
  }

  function galleryCard(item) {
    return `<article class="gallery-card"><img src="${esc(item.image_path)}" alt="${esc(item.title)}"><div class="gallery-card-body"><strong>${esc(item.title)}</strong><p>${esc(item.caption || '')}</p><div class="card-actions"><button class="small-action gallery-edit" data-id="${item.id}"><i class="fa-regular fa-pen-to-square"></i> Edit</button><button class="small-action danger gallery-delete" data-id="${item.id}"><i class="fa-regular fa-trash-can"></i></button></div></div></article>`;
  }

  function openGalleryEditor(item) {
    const isEdit = Boolean(item);
    modalTitle.textContent = isEdit ? 'Edit gallery image' : 'Upload gallery image';
    modalBody.innerHTML = `
      <form id="editorForm" class="form-grid">
        <div class="field full"><label>Image title *</label><input name="title" required value="${esc(item?.title || '')}" placeholder="e.g. Team collaboration"></div>
        <div class="field full"><label>Caption</label><textarea name="caption" placeholder="Add a short caption…">${esc(item?.caption || '')}</textarea></div>
        <div class="field full"><label>Upload image ${isEdit ? '(optional replacement)' : '*'}</label><input name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif" ${isEdit ? '' : 'required'}><small>JPG, PNG, WEBP, or GIF · Maximum 8 MB. ${isEdit ? 'Leave empty to keep the current image.' : ''}</small></div>
        ${item ? `<div class="field full"><label>Current image</label><img src="${esc(item.image_path)}" alt="" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px;background:#080d14"></div>` : ''}
      </form>`;
    openModalSave(async () => {
      const form = $('#editorForm', modalBody);
      if (!form.reportValidity()) return false;
      const values = Object.fromEntries(new FormData(form).entries());
      const file = form.querySelector('input[type=file]').files[0] || null;
      await apiPost('gallery', isEdit ? 'update' : 'create', {title:values.title,caption:values.caption}, item?.id || 0, file);
      toast(isEdit ? 'Gallery image updated.' : 'Image uploaded to gallery.');
      closeModal();
      renderGallery();
    });
  }

  const contentSections = [
    ['school', 'Our School'],
    ['technology', 'Technology Constellation'],
    ['projects', 'Featured Projects'],
    ['process', 'How Ideas Become Solutions'],
    ['services', 'Our Services'],
    ['achievements', 'Achievements & Statistics'],
    ['blog', 'Latest Articles'],
    ['facebook', 'FOLLOW ON FACEBOOK']
  ];

  async function renderContent() {
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Website Content</h2><p>Manage each public homepage section in the exact order it appears in your content workflow. Add, update, or delete individual entries.</p></div><span class="badge">8 MANAGED SECTIONS</span></div>
      <div class="module-toolbar">
        <select id="contentCategory" aria-label="Choose website content section">
          ${contentSections.map(([value,label]) => `<option value="${value}">${esc(label)}</option>`).join('')}
        </select>
        <button class="btn btn-primary" id="addContent"><i class="fa-solid fa-plus"></i> Add item</button>
      </div>
      <div class="content-list" id="contentList"><div class="loading-state"><span class="spinner"></span> Loading items…</div></div>
    `;
    $('#contentCategory').value = contentSections.some(([key]) => key === currentContentModule) ? currentContentModule : 'school';
    currentContentModule = $('#contentCategory').value;
    $('#contentCategory').addEventListener('change', event => {
      currentContentModule = event.target.value;
      loadContentItems();
    });
    $('#addContent').addEventListener('click', () => openContentEditor(null));
    await loadContentItems();
  }

  async function loadContentItems() {
    const list = $('#contentList');
    if (!list) return;
    list.innerHTML = '<div class="loading-state"><span class="spinner"></span> Loading items…</div>';
    try {
      const {items = []} = await apiGet('content', {category: currentContentModule});
      list.innerHTML = items.length
        ? items.map(contentRow).join('')
        : emptyCard('fa-layer-group','No items in this section','Add the first item for this website section.');
      $$('.content-edit').forEach(button => button.addEventListener('click', () => openContentEditor(items.find(x => x.id === Number(button.dataset.id)))));
      $$('.content-delete').forEach(button => button.addEventListener('click', () => deleteItem('content', Number(button.dataset.id), 'Delete this website content item?')));
    } catch (error) {
      list.innerHTML = emptyCard('fa-triangle-exclamation','Could not load content',error.message);
    }
  }

  function contentRow(item) {
    const detail = item.subtitle || item.description || item.module;
    const data = item.data || {};
    const flag = item.module === 'facebook' && data.is_main_page ? '<span class="status-pill approved">MAIN PAGE LINK</span>' : '';
    return `<article class="content-row">${item.image_path ? `<img class="content-thumb" src="${esc(item.image_path)}" alt="">` : `<div class="content-thumb content-thumb-empty"><i class="fa-solid fa-layer-group"></i></div>`}
      <div class="content-row-main"><strong>${esc(item.title)} ${flag}</strong><small>${esc(detail)} · ${esc(contentSections.find(x => x[0] === item.module)?.[1] || item.module)}</small></div>
      <div class="content-row-actions"><button class="small-action content-edit" data-id="${item.id}"><i class="fa-regular fa-pen-to-square"></i> Edit</button><button class="small-action danger content-delete" data-id="${item.id}" title="Delete"><i class="fa-regular fa-trash-can"></i></button></div></article>`;
  }

  const contentExamples = {
    school: {
      section_subtitle:'Where the journey of innovation began.',
      school_short:'OCC',
      school_url:'https://www.facebook.com/profile.php?id=100057099204299',
      period:'2023 — 2027',
      location:'Opol Misamis Oriental, Philippines',
      description_2:'',
      department_name:'IT Department',
      department_image:'../assets/images/it.avif',
      department_url:'https://www.facebook.com/occbsitdepartment',
      highlights:['Programming','Networking','Database','Cybersecurity','Web & Mobile'],
      stats:[{label:'Years',count:4},{label:'Courses',count:40},{label:'Projects',count:15},{label:'Awards',count:3}]
    },
    technology:{category:'web',icon:'fas fa-code'},
    projects:{category:'web',technology:'Core technology',purpose:'Project purpose',technologies:['HTML','CSS','JavaScript'],featured:false,icon:'fas fa-code'},
    process:{icon:'fas fa-lightbulb'},
    services:{icon:'fas fa-code',tags:['HTML/CSS','JavaScript']},
    achievements:{count:10,suffix:'+',icon:'fas fa-award'},
    blog:{date:'December 2026',category:'News',link:'blog.html'},
    facebook:{url:'https://www.facebook.com/',alt:'Facebook profile image',is_main_page:false}
  };

  const contentExtraFields = {
    school:[
      ['section_subtitle','Our School section introduction','text'],
      ['school_short','School short label','text'],['school_url','School Facebook / website URL','url'],
      ['period','Academic period','text'],['location','School location','text'],
      ['description_2','Second school description','textarea'],['department_name','Department name','text'],
      ['department_image','Department logo path or URL','text'],['department_url','Department Facebook / website URL','url'],
      ['highlights','School highlights (one per line)','lines'],['stats','Statistics (one per line: Label | Number)','stats']
    ],
    technology:[['category','Related project category key','text'],['icon','Font Awesome icon class','text']],
    projects:[['category','Project category key','text'],['technology','Core technology','text'],['purpose','Main purpose','text'],['technologies','Technology tags (comma-separated)','csv'],['featured','Show as featured project','checkbox'],['icon','Font Awesome icon class','text']],
    process:[['icon','Font Awesome icon class','text']],
    services:[['icon','Font Awesome icon class','text'],['tags','Service tags (comma-separated)','csv']],
    achievements:[['count','Statistic number','number'],['suffix','Number suffix (e.g. +)','text'],['icon','Font Awesome icon class','text']],
    blog:[['date','Article date','text'],['category','Article category','text'],['link','Article page / URL','url']],
    facebook:[['url','Facebook profile / page URL','url'],['alt','Image description (alt text)','text'],['is_main_page','Use this record for the main Facebook CTA','checkbox']]
  };

  function contentExtraField([key,label,type], value) {
    if (type === 'checkbox') {
      return `<div class="field full checkbox-field"><label><input type="checkbox" name="extra_${key}" ${value ? 'checked' : ''}> ${esc(label)}</label></div>`;
    }
    const isTextarea = ['textarea','lines','stats'].includes(type);
    let display = value ?? '';
    if (type === 'csv') display = Array.isArray(value) ? value.join(', ') : value;
    if (type === 'lines') display = Array.isArray(value) ? value.join('\n') : value;
    if (type === 'stats') display = Array.isArray(value) ? value.map(x => `${x.label || ''} | ${x.count ?? ''}`).join('\n') : value;
    if (isTextarea) {
      return `<div class="field full"><label>${esc(label)}</label><textarea name="extra_${key}">${esc(display)}</textarea></div>`;
    }
    const inputType = type === 'number' ? 'number' : type === 'url' ? 'url' : 'text';
    const min = type === 'number' ? ' min="0" step="1"' : '';
    return `<div class="field"><label>${esc(label)}</label><input type="${inputType}" name="extra_${key}" value="${esc(display)}"${min}></div>`;
  }
  function parseExtraField(type, value) {
    if (type === 'checkbox') return Boolean(value);
    if (type === 'csv') return String(value || '').split(',').map(x => x.trim()).filter(Boolean);
    if (type === 'lines') return String(value || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    if (type === 'stats') return String(value || '').split(/\r?\n/).map(line => {
      const [label, count] = line.split('|').map(x => (x || '').trim());
      return label ? {label, count: Number(count) || 0} : null;
    }).filter(Boolean);
    if (type === 'number') return Math.max(0, Number(value) || 0);
    return String(value || '').trim();
  }

  function openContentEditor(item) {
    const isEdit = Boolean(item);
    const category = item?.module || currentContentModule;
    const data = {...(contentExamples[category] || {}), ...(item?.data || {})};
    const categoryLabel = contentSections.find(x => x[0] === category)?.[1] || category;
    modalTitle.textContent = isEdit ? `Update ${categoryLabel}` : `Add to ${categoryLabel}`;
    modalLayer.querySelector('.editor-modal').classList.add('wide');
    modalBody.innerHTML = `
      <form id="editorForm" class="form-grid">
        <div class="field"><label>Section</label><input value="${esc(categoryLabel)}" readonly></div>
        <div class="field"><label>Title / name *</label><input name="title" required value="${esc(item?.title || '')}" placeholder="Enter title"></div>
        <div class="field full"><label>Subtitle / category / role / step number</label><input name="subtitle" value="${esc(item?.subtitle || '')}" placeholder="Optional supporting text"></div>
        <div class="field full"><label>Description / main text</label><textarea name="description">${esc(item?.description || '')}</textarea></div>
        <div class="field full"><label>Image path or URL</label><input name="image_path" value="${esc(item?.image_path || '')}" placeholder="../assets/images/example.jpg or https://…"></div>
        <div class="field full"><label>Upload image (optional)</label><input type="file" name="image" accept="image/png,image/jpeg,image/webp,image/gif"><small>JPG, PNG, WEBP, or GIF · Maximum 8 MB. Leave empty to keep the current image.</small></div>
        <div class="form-section-title full">Section-specific details</div>
        ${contentExtraFields[category].map(field => contentExtraField(field, data[field[0]])).join('')}
      </form>`;
    openModalSave(async () => {
      const form = $('#editorForm', modalBody);
      if (!form.reportValidity()) return false;
      const values = Object.fromEntries(new FormData(form).entries());
      const nextData = {};
      contentExtraFields[category].forEach(([key,,type]) => {
        const control = form.elements[`extra_${key}`];
        nextData[key] = type === 'checkbox' ? Boolean(control?.checked) : parseExtraField(type, control?.value || '');
      });
      const file = form.querySelector('input[type=file]').files[0] || null;
      const payload = {
        category,
        title:values.title,
        subtitle:values.subtitle || '',
        description:values.description || '',
        image_path:values.image_path || '',
        data:nextData
      };
      await apiPost('content', isEdit ? 'update' : 'create', payload, item?.id || 0, file);
      toast(isEdit ? 'Website content updated.' : 'Website content added.');
      closeModal();
      renderContent();
    });
  }

  async function renderClientTestimonials() {
    const {items = []} = await apiGet('testimonials');
    const pending = items.filter(item => item.status === 'pending').length;
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Client Testimonials</h2><p>Review testimonials submitted by clients. Only approved testimonials appear on the public website.</p></div><span class="badge">${pending} PENDING REVIEW</span></div>
      <div class="content-list" id="clientTestimonialList">${items.length ? items.map(clientTestimonialRow).join('') : emptyCard('fa-comments','No client submissions yet','Testimonials submitted through the public website will appear here.')}</div>
    `;
    $$('.client-testimonial-edit').forEach(button => button.addEventListener('click', () => openClientTestimonialEditor(items.find(x => x.id === Number(button.dataset.id)))));
    $$('.client-testimonial-approve').forEach(button => button.addEventListener('click', async () => {
      try { await apiPost('testimonials','approve',{},Number(button.dataset.id)); toast('Testimonial published.'); renderClientTestimonials(); }
      catch (error) { toast(error.message,true); }
    }));
    $$('.client-testimonial-reject').forEach(button => button.addEventListener('click', async () => {
      try { await apiPost('testimonials','reject',{},Number(button.dataset.id)); toast('Testimonial rejected.'); renderClientTestimonials(); }
      catch (error) { toast(error.message,true); }
    }));
    $$('.client-testimonial-delete').forEach(button => button.addEventListener('click', () => deleteItem('testimonials',Number(button.dataset.id),'Permanently delete this client testimonial?')));
  }

  function clientTestimonialRow(item) {
    const status = item.status || 'pending';
    return `<article class="content-row client-testimonial-row">
      <div class="client-rating">${'★'.repeat(Number(item.rating)||0)}<small>${Number(item.rating)||0}/5</small></div>
      <div class="content-row-main"><strong>${esc(item.client_name)} <span class="status-pill ${esc(status)}">${esc(status.toUpperCase())}</span></strong>
        <small>${esc(item.client_role || 'Client')} · ${esc(item.created_at || '')}</small><p>${esc(item.message)}</p></div>
      <div class="content-row-actions">
        <button class="small-action client-testimonial-edit" data-id="${item.id}"><i class="fa-regular fa-pen-to-square"></i> Edit</button>
        ${status !== 'approved' ? `<button class="small-action client-testimonial-approve" data-id="${item.id}"><i class="fa-solid fa-check"></i> Approve</button>` : `<button class="small-action client-testimonial-reject" data-id="${item.id}"><i class="fa-solid fa-eye-slash"></i> Unpublish</button>`}
        <button class="small-action danger client-testimonial-delete" data-id="${item.id}"><i class="fa-regular fa-trash-can"></i></button>
      </div></article>`;
  }

  function openClientTestimonialEditor(item) {
    if (!item) return;
    modalTitle.textContent = 'Edit client testimonial';
    modalBody.innerHTML = `
      <form id="editorForm" class="form-grid">
        <div class="field"><label>Client name *</label><input name="client_name" required maxlength="120" value="${esc(item.client_name)}"></div>
        <div class="field"><label>Role / company</label><input name="client_role" maxlength="160" value="${esc(item.client_role || '')}"></div>
        <div class="field"><label>Rating *</label><select name="rating" required>${[5,4,3,2,1].map(n=>`<option value="${n}" ${Number(item.rating)===n?'selected':''}>${n} / 5 stars</option>`).join('')}</select></div>
        <div class="field full"><label>Client message *</label><textarea name="message" minlength="10" maxlength="2000" required>${esc(item.message)}</textarea></div>
      </form>`;
    openModalSave(async () => {
      const form = $('#editorForm', modalBody);
      if (!form.reportValidity()) return false;
      const values = Object.fromEntries(new FormData(form).entries());
      await apiPost('testimonials','update',values,item.id);
      toast('Client testimonial updated.');
      closeModal();
      renderClientTestimonials();
    });
  }

  async function renderHomeSettings() {
    const {settings = {}} = await apiGet('settings');
    const fields = [
      ['hero_small','Homepage eyebrow'],
      ['hero_large','Main cover title'],
      ['hero_subtitle','Cover subtitle'],
      ['hero_description','Cover description'],
      ['hero_button_label','Cover page button label']
    ];
    const defaults = {hero_button_label:'DISCOVER OUR STORY'};
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Home / Cover Page</h2><p>Edit the first message visitors see when they open the website. This editor is separate from the rest of the website content.</p></div><span class="badge">HOMEPAGE EDITOR</span></div>
      <section class="settings-card">
        <h3>Cover page content</h3><p>Update the hero text without changing the background, video, animations, or layout.</p>
        <form id="homeSettingsForm" class="form-grid">${fields.map(([key,label]) => settingField(key,label,settings[key] || defaults[key] || '')).join('')}</form>
        <div class="settings-actions"><button class="btn btn-primary" id="saveHomeSettings"><i class="fa-regular fa-floppy-disk"></i> Save cover page</button></div>
      </section>
    `;
    $('#saveHomeSettings').addEventListener('click', async () => {
      const payload = Object.fromEntries(new FormData($('#homeSettingsForm')).entries());
      try { await apiPost('settings','save',payload); toast('Home / cover page updated.'); }
      catch (error) { toast(error.message,true); }
    });
  }

  async function renderContactFooterSettings() {
    const {settings = {}} = await apiGet('settings');
    const fields = [
      ['contact_heading','Contact section heading'],
      ['contact_form_heading','Contact form heading'],
      ['contact_address','Contact address'],
      ['contact_phone','Contact phone'],
      ['contact_email','Contact email'],
      ['contact_messenger','Messenger contact'],
      ['footer_title','Footer title'],
      ['footer_copyright','Footer copyright text']
    ];
    const defaults = {contact_heading:'Contact Me',contact_form_heading:'Send Message',footer_title:'QUADRA TECH'};
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Contact & Footer</h2><p>Manage the public contact details and footer copy together in their own editor.</p></div><span class="badge">CONTACT EDITOR</span></div>
      <section class="settings-card">
        <h3>Contact information</h3><p>These values appear in the contact section at the bottom of your website.</p>
        <form id="contactFooterForm" class="form-grid">${fields.map(([key,label]) => settingField(key,label,settings[key] || defaults[key] || '')).join('')}</form>
        <div class="settings-actions"><button class="btn btn-primary" id="saveContactFooter"><i class="fa-regular fa-floppy-disk"></i> Save contact & footer</button></div>
      </section>
    `;
    $('#saveContactFooter').addEventListener('click', async () => {
      const payload = Object.fromEntries(new FormData($('#contactFooterForm')).entries());
      try { await apiPost('settings','save',payload); toast('Contact information and footer updated.'); }
      catch (error) { toast(error.message,true); }
    });
  }

  async function renderSettings() {
    const {settings = {}} = await apiGet('settings');
    const fields = [
      ['about_subtitle','About Us subtitle'],['about_quote','About Us quote'],
      ['gallery_subtitle','Gallery subtitle'],['projects_subtitle','Featured Projects subtitle'],
      ['services_subtitle','Our Services subtitle'],['achievements_subtitle','Achievements subtitle'],
      ['testimonials_subtitle','Client Testimonials subtitle'],['blog_subtitle','Latest Articles subtitle'],
      ['process_subtitle','Development Process subtitle'],['technology_subtitle','Technology Constellation subtitle']
    ];
    workspace.innerHTML = `
      <div class="page-intro"><div><h2>Section Settings</h2><p>Update the short introductory copy used by the website sections. Main content, cover page, and contact/footer each have their own editors.</p></div></div>
      <section class="settings-card">
        <h3>Section introductions</h3>
        <form id="sectionSettingsForm" class="form-grid">${fields.map(([key,label]) => settingField(key,label,settings[key] || '')).join('')}</form>
        <div class="settings-actions"><button class="btn btn-primary" id="saveSectionSettings"><i class="fa-regular fa-floppy-disk"></i> Save section settings</button></div>
      </section>
      <section class="settings-card" style="margin-top:24px"><h3>Account security</h3><p>Change the administrator password. Use at least 10 characters.</p>
        <form id="passwordForm" class="form-grid">
          <div class="field"><label>Current password</label><input name="current_password" type="password" autocomplete="current-password" required></div>
          <div class="field"><label>New password</label><input name="new_password" type="password" minlength="10" autocomplete="new-password" required></div>
        </form>
        <div class="settings-actions"><button class="btn btn-primary" id="changePassword"><i class="fa-solid fa-key"></i> Update password</button></div>
      </section>
    `;
    $('#saveSectionSettings').addEventListener('click', async () => {
      const payload = Object.fromEntries(new FormData($('#sectionSettingsForm')).entries());
      try { await apiPost('settings','save',payload); toast('Section introductions saved.'); }
      catch (error) { toast(error.message,true); }
    });
    $('#changePassword').addEventListener('click', async () => {
      const form = $('#passwordForm');
      if (!form.reportValidity()) return;
      const values = Object.fromEntries(new FormData(form).entries());
      try {
        await apiPost('account','change-password',values);
        form.reset();
        toast('Password updated successfully.');
      } catch (error) { toast(error.message,true); }
    });
  }

  function settingField(key,label,value) {
    const isLong = ['hero_description','footer_copyright'].includes(key);
    return `<div class="field ${isLong?'full':''}"><label>${esc(label)}</label>${isLong ? `<textarea name="${key}">${esc(value)}</textarea>` : `<input name="${key}" value="${esc(value)}">`}</div>`;
  }

  function emptyCard(icon,title,description) {
    return `<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid ${icon}"></i><strong>${esc(title)}</strong><p>${esc(description)}</p></div>`;
  }

  async function deleteItem(module,id,question) {
    if (!window.confirm(question)) return;
    try {
      await apiPost(module,'delete',{},id);
      toast('Item deleted.');
      renderView(currentView);
    } catch (error) { toast(error.message,true); }
  }

  function openModalSave(handler) {
    modalSaveHandler = handler;
    modalLayer.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('input:not([readonly]),textarea,select',modalBody)?.focus(), 50);
  }

  function closeModal() {
    modalLayer.hidden = true;
    modalLayer.querySelector('.editor-modal').classList.remove('wide');
    document.body.style.overflow = '';
    modalSaveHandler = null;
  }

  modalSave.addEventListener('click', async () => {
    if (!modalSaveHandler) return;
    modalSave.disabled = true;
    modalSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
    try {
      const result = await modalSaveHandler();
      if (result === false) return;
    } catch (error) {
      toast(error.message || 'Unable to save changes.', true);
    } finally {
      modalSave.disabled = false;
      modalSave.innerHTML = '<i class="fa-regular fa-floppy-disk"></i> Save changes';
    }
  });

  $$('[data-modal-close]').forEach(button => button.addEventListener('click', closeModal));
  modalLayer.addEventListener('click', event => { if (event.target.matches('[data-modal-close]')) closeModal(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modalLayer.hidden) closeModal(); });

  $$('.side-link').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
  $('#mobileMenu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

  $('#logoutButton').addEventListener('click', async () => {
    if (!window.confirm('Sign out of the Quadra Tech dashboard?')) return;
    try {
      await fetch(`${config.auth}/logout.php`, {method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':csrf,'Accept':'application/json'}});
    } finally {
      window.location.href = 'login.php';
    }
  });

  setView('overview');
})();
