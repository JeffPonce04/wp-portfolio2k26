/* Quadra Tech blog: list + article views, routed by the URL hash (blog.html#post-id) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Edit or add articles here. Body blocks: ['h', heading] ['p', paragraph] ['q', pull quote] ['l', [list items]] */
  const POSTS = [
    { id: 'capstone-defense', cat: 'Capstone', date: 'November 26, 2026', read: '3 min read', img: Portfolio2k26.image('blog-capstone.jpg'),
      title: 'Capstone Final Defense',
      excerpt: 'Our group presented the Dear Bab\u2019s Catering Management System to the panel of examiners and passed the Final Capstone Defense.',
      body: [
        ['p', 'The Final Capstone Defense officially commenced at exactly 8:20 AM on November 26, 2026. The activity began with an opening prayer led by Mariel Saldivar.'],
        ['h', 'The capstone project'],
        ['p', 'The group presented its capstone project entitled \u201cDear Bab\u2019s Catering Management System.\u201d The project focuses on the development of an integrated computerized management system designed to streamline the business operations and service delivery of Dear Bab\u2019s Catering. The system aims to facilitate customer information management, catering reservations, event scheduling, menu and package selection, transaction monitoring, and report generation.'],
        ['p', 'Furthermore, the system seeks to improve the coordination of catering services, resource allocation, and customer inquiries through an organized and accessible digital platform. It aims to reduce manual processes, minimize booking conflicts, improve transaction accuracy, enhance customer satisfaction, and promote operational efficiency in catering service management.'],
        ['h', 'The panel of examiners'],
        ['p', 'The panel of examiners was chaired by Ruben Madriaga, MIT, together with Neil Daculan, IT Expert and IT Instructor, and Gaudencio Iyo Jr., MIT. They evaluated the capstone project. Following the presentation, the panelists deliberated on the overall acceptability of the project and the performance of the proponents during the Final Capstone Defense.'],
        ['h', 'The decision'],
        ['p', 'After the evaluation and deliberation, the panel of examiners rendered its decision.'],
        ['q', 'The group successfully passed the Final Capstone Defense based on the collective decision of the panel of examiners.'],
        ['p', 'These minutes are hereby prepared to officially document the proceedings and the decision rendered by the panel of examiners during the Final Capstone Defense held on November 26, 2026.'],
        ['h', 'The group'],
        ['l', ['Jefferson Ponce \u2013 Programmer', 'Maria Theresa Blanquera \u2013 Project Manager', 'Geoffrey Bermudez \u2013 System Analyst', 'Adriane Manggay \u2013 Technical Writer']]
      ] },

    { id: 'technopreneurship-showcase', cat: 'Technopreneurship', date: 'October 14, 2026', read: '2 min read', img: Portfolio2k26.image('blog2.0.jpeg'),
      title: 'OCC IT Students Showcase Innovative Tech Solutions in Technopreneurship Capstone Event',
      excerpt: 'Fourth-year IT students of Opol Community College presented four innovative systems addressing community needs during the Technopreneurship Capstone Showcase.',
      body: [
        ['p', 'OPOL, MISAMIS ORIENTAL \u2013 Fourth-year Information Technology students of Opol Community College (OCC) showcased their creativity and technical expertise during the Technopreneurship Capstone Showcase held on October 14, 2026, at Computer Laboratories 3 and 4.'],
        ['h', 'The projects'],
        ['p', 'Organized by the College of Information Technology (CIT), the event featured four innovative systems addressing community needs in tourism, education, fisheries, and environmental management.'],
        ['l', ['Integrated Tourist Monitoring and Information Management System for LGUs', 'Web-Based and Mobile Library Management System', 'Fish Port Management System', 'GIS-Based Plant Survival Monitoring System for MENRO']],
        ['p', 'These innovations demonstrated the students\u2019 ability to develop practical technology-driven solutions to real-world challenges.'],
        ['h', 'The program'],
        ['p', 'Jomar Otoc, CIT Research Coordinator, delivered the opening remarks, while Levin Boles Edrozo served as master of ceremonies. Ryan Jay Villastique, PSITS-OCC Adviser, delivered the closing remarks.'],
        ['p', 'The event concluded with the awarding of certificates led by Ruben Madriaga, CIT Dean, and John Rey Puertos, Chairman of the Committee for Entrepreneurship, recognizing the students\u2019 efforts and achievements.'],
        ['q', 'Empowering future IT professionals to develop solutions that contribute to community development and digital transformation.'],
        ['p', 'The showcase highlighted OCC\u2019s commitment to fostering innovation, technopreneurship, and technological excellence.']
      ] },

    { id: 'cyber-security-workshop', cat: 'Cyber Security', date: 'May 20, 2026', read: '4 min read', img: Portfolio2k26.image('blog-cyber-workshop.jpg'),
      title: 'OCC Conducts 3rd Advanced Cyber Security Workshop to Strengthen Data Protection and Digital Innovation in Support of SDG 9',
      excerpt: 'Opol Community College held its Advanced Cyber Security Essentials Workshop and Seminar, featuring a ransomware demonstration and ethical hacking exercises.',
      body: [
        ['p', 'In line with its commitment to innovation and resilient digital infrastructure, Opol Community College successfully conducted its Advanced Cyber Security Essentials Workshop and Seminar on May 20, 2026, at Computer Laboratory 1. The activity formed part of the institution\u2019s continuing awareness and training initiatives in support of United Nations Sustainable Development Goal 9 (SDG 9): Industry, Innovation, and Infrastructure.'],
        ['p', 'The seminar gathered students and faculty members of OCC, aiming to strengthen their understanding of advanced cyber security concepts and enhance practical skills in identifying cyber threats and protecting digital systems from malicious attacks.'],
        ['h', 'Opening remarks'],
        ['p', 'The program formally opened with welcome remarks from Mr. Ruben B. Madriaga, Dean of the College of Information Technology, who emphasized the growing importance of cyber security awareness in today\u2019s digital age. He highlighted the role of the academic community in promoting responsible and innovative use of technology while stressing the significance of building secure and sustainable digital infrastructure aligned with SDG 9.'],
        ['h', 'The resource speaker'],
        ['p', 'One of the highlights of the seminar was the presentation delivered by Mr. Marvin A. Enero, a recognized resource speaker in the field of cyber security. His discussion focused on Cyber Security Essentials (Advanced), covering core security principles, threat and risk impacts, the principle of least privilege, attack surface analysis, and threat modeling. He also emphasized the importance of physical security as part of a comprehensive security strategy.'],
        ['p', 'The session further explored operating system security, particularly on client and server protection. Participants were introduced to various methods of securing systems, preventing unauthorized access, and mitigating potential vulnerabilities.'],
        ['h', 'Hands-on activities'],
        ['p', 'To provide practical exposure, participants engaged in a ransomware demonstration conducted in a controlled environment using VirtualBox. This activity allowed them to observe how ransomware attacks operate and understand effective prevention and response strategies.'],
        ['p', 'In addition, participants were introduced to ethical hacking practices through the platform TryHackMe.com, where they explored guided exercises simulating real-world cyber attack scenarios. This interactive approach enhanced their ability to analyze threats and apply defensive techniques.'],
        ['h', 'Closing'],
        ['p', 'The seminar concluded with closing remarks from Mr. Otoc, who expressed gratitude to the resource speaker, facilitators, and participants for their active involvement and support. He also encouraged continuous learning and future cyber security initiatives that would further strengthen digital awareness and contribute to the goals of SDG 9.'],
        ['q', 'Empowering the academic community with the knowledge and skills needed for a safer and more innovative digital future.'],
        ['p', 'Through activities like the Advanced Cyber Security Essentials Workshop, Opol Community College continues to empower its academic community with essential technological knowledge and practical skills necessary for building a safer and more innovative digital future.']
      ] },

    { id: 'cyber-security-seminar', cat: 'Cyber Security', date: 'February 24, 2026', read: '4 min read', img: Portfolio2k26.image('blog-cyber-seminar.jpg'),
      title: 'OCC Hosts Successful Cyber Security Seminar, Supporting SDG 9: Industry, Innovation, and Infrastructure',
      excerpt: 'Students and faculty of the College of Information Technology gained practical skills to address growing digital threats.',
      body: [
        ['p', 'In line with its commitment to innovation and resilient digital infrastructure, Opol Community College successfully concluded the Cyber Security Seminar on February 24, 2026 at Computer Laboratory 1. This initiative was part of the institution\u2019s awareness and training efforts supporting Sustainable Development Goal 9: Industry, Innovation, and Infrastructure.'],
        ['p', 'The seminar was attended by students and faculty members from the College of Information Technology. The goal was to enhance participants\u2019 understanding of cyber security principles and equip them with practical skills to address the growing digital threats in today\u2019s world.'],
        ['h', 'Welcome remarks'],
        ['p', 'The program began with welcome remarks from Mr. Ruben B. Madriaga, MIT, Dean of the College of Information Technology. He highlighted the importance of cyber security awareness in the digital age and emphasized the crucial role of students in fostering a safe and innovative technological environment. He also stressed how the seminar contributes to the objectives of SDG 9 by promoting secure and sustainable digital infrastructure.'],
        ['h', 'The discussion'],
        ['p', 'The highlight of the event was the discussion by Mr. Marvin A. Enero, a recognized expert in the field of cyber security. His presentation focused on the current cyber threat landscape, covering best practices such as creating strong passwords, applying data encryption, and safeguarding personal and organizational information from cyber-attacks.'],
        ['p', 'Following the discussion, participants engaged in interactive training sessions, including real-time cyber-attack simulations, safe browsing techniques, and strategies for protecting data privacy. These sessions provided practical experience and tools that attendees could apply both in academic and professional settings.'],
        ['h', 'Panel discussion'],
        ['p', 'A panel discussion, moderated by Mr. Jomar D. Otoc, Research Coordinator of OCC, explored emerging cyber threats, the role of educational institutions in cyber defense, and how innovation in information technology can help create a more secure digital infrastructure. Participants actively contributed by raising questions and sharing insights during the open forum.'],
        ['q', 'Continuous learning in cyber security is the first line of defense.'],
        ['p', 'The seminar concluded with closing remarks from Mr. Otoc, who expressed gratitude to the speaker, facilitators, and participants for their active involvement. He reiterated the importance of continuous learning in cyber security and encouraged future initiatives to further support the objectives of SDG 9.'],
        ['p', 'Words by Aldwin Jhun Gutobat']
      ] }
  ];

  const list = $('#blList'), postEl = $('#blPost'), grid = $('#blGrid'), feat = $('#blFeat');
  const chips = $('#blChips'), search = $('#blSearch'), empty = $('#blEmpty');
  const prog = $('#blProg'), top = $('#blTop'), toast = $('#blToast'), navTitle = $('#blNavTitle');
  const cats = ['All', ...new Set(POSTS.map(p => p.cat))];
  let cat = 'All', query = '', tocObs = null, parallaxEl = null;

  const show = (msg) => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(show.t); show.t = setTimeout(() => toast.classList.remove('show'), 2200); };
  const reveal = (els) => {
    if (reduced || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver((en, o) => en.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); o.unobserve(x.target); } }), { threshold: .12 });
    els.forEach(e => io.observe(e));
  };

  /* ---------- List view ---------- */
  function cardHTML(p, i) {
    return `<a class="bl-card" href="#${p.id}" style="--i:${i}"><img src="${p.img}" alt="" loading="lazy"><span class="bl-tag">${p.cat}</span>
      <div class="bl-card-body"><span class="bl-meta">${p.date} &middot; ${p.read}</span><h3>${p.title}</h3><p>${p.excerpt}</p>
      <span class="bl-more">Read story <i class="fas fa-arrow-right" aria-hidden="true"></i></span></div></a>`;
  }
  function renderList() {
    const p0 = POSTS[0];
    feat.href = '#' + p0.id;
    feat.innerHTML = `<img src="${p0.img}" alt=""><span class="bl-flag">TOP STORY</span><div class="bl-feature-body"><span class="bl-tag">${p0.cat}</span>
      <h2>${p0.title}</h2><p>${p0.excerpt}</p><span class="bl-meta">${p0.date} &middot; ${p0.read}</span>
      <span class="bl-more">Read the story <i class="fas fa-arrow-right" aria-hidden="true"></i></span></div>`;
    feat.hidden = !(cat === 'All' && !query);
    const q = query.toLowerCase();
    const items = POSTS.filter(p => (cat === 'All' || p.cat === cat) && (!q || (p.title + p.excerpt + p.cat).toLowerCase().includes(q)))
      .filter(p => feat.hidden || p !== p0);
    grid.innerHTML = items.map(cardHTML).join('');
    empty.hidden = items.length > 0 || !feat.hidden;
    reveal($$('.bl-card', grid));
    if (!reduced && matchMedia('(hover: hover)').matches) $$('.bl-card', grid).forEach(c => {
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg'); c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 10 + 'deg'); });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }
  chips.innerHTML = cats.map(c => `<button type="button" class="bl-chip${c === 'All' ? ' on' : ''}" data-c="${c}" aria-pressed="${c === 'All'}">${c === 'All' ? 'All stories' : c}</button>`).join('');
  chips.addEventListener('click', e => {
    const b = e.target.closest('.bl-chip'); if (!b) return;
    cat = b.dataset.c;
    $$('.bl-chip', chips).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    renderList();
  });
  search.addEventListener('input', () => { query = search.value.trim(); renderList(); });

  /* ---------- Article view ---------- */
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const liked = (id) => { try { return localStorage.getItem('qt-like-' + id) === '1'; } catch (e) { return false; } };

  function renderPost(p) {
    const i = POSTS.indexOf(p), prev = POSTS[i - 1], next = POSTS[i + 1];
    const heads = p.body.filter(b => b[0] === 'h');
    const body = p.body.map(([t, v]) => t === 'h' ? `<h2 id="${slug(v)}" class="rv">${v}</h2>` : t === 'q' ? `<blockquote class="rv">${v}</blockquote>` : t === 'l' ? `<ul class="bl-team rv">${v.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p class="rv">${v}</p>`).join('');
    const words = p.title.split(' ').map((w, n) => `<span class="w" style="--w:${n}">${w}</span>`).join(' ');
    const others = POSTS.filter(x => x !== p);
    postEl.innerHTML = `
      <div class="bl-hero"><img src="${p.img}" alt=""><div class="bl-hero-body"><span class="bl-tag">${p.cat}</span><h1>${words}</h1>
        <div class="bl-byline"><span><i class="fas fa-calendar"></i>${p.date}</span><span><i class="fas fa-clock"></i>${p.read}</span><span><i class="fas fa-user"></i>Quadra Tech Team</span></div></div></div>
      <div class="bl-layout">
        <nav class="bl-toc" aria-label="In this article"><strong>In this story</strong>${heads.map(h => `<a href="#${slug(h[1])}" data-t="${slug(h[1])}">${h[1]}</a>`).join('')}</nav>
        <div><div class="bl-body">${body}</div>
          <div class="bl-actions"><button type="button" class="bl-btn bl-like${liked(p.id) ? ' on' : ''}" id="blLike"><i class="fas fa-heart"></i> <span>${liked(p.id) ? 'Liked' : 'Like this story'}</span></button>
            <button type="button" class="bl-btn" id="blCopy"><i class="fas fa-link"></i> Copy link</button>
            <a class="bl-btn" target="_blank" rel="noopener noreferrer" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}"><i class="fab fa-facebook-f"></i> Share</a></div>
          <div class="bl-pn">${prev ? `<a href="#${prev.id}"><small>Previous story</small><strong>${prev.title}</strong></a>` : '<span></span>'}${next ? `<a class="nx" href="#${next.id}"><small>Next story</small><strong>${next.title}</strong></a>` : ''}</div>
        </div></div>
      <h2 class="bl-more-title rv">Keep reading</h2><div class="bl-grid" id="blRelated">${others.map(cardHTML).join('')}</div>`;
    navTitle.textContent = p.title;
    document.title = p.title + ' | Quadra Tech';
    reveal($$('.rv, .bl-card', postEl));

    $('#blCopy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(() => show('Link copied'), () => show('Copy the link from the address bar')); };
    $('#blLike').onclick = (e) => { const b = e.currentTarget, on = !b.classList.contains('on'); b.classList.toggle('on', on); $('span', b).textContent = on ? 'Liked' : 'Like this story'; try { localStorage.setItem('qt-like-' + p.id, on ? '1' : '0'); } catch (x) {} };

    tocObs && tocObs.disconnect();
    if ('IntersectionObserver' in window) {
      tocObs = new IntersectionObserver(en => en.forEach(x => { if (x.isIntersecting) $$('.bl-toc a').forEach(a => a.classList.toggle('on', a.dataset.t === x.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
      $$('.bl-body h2').forEach(h => tocObs.observe(h));
    }
    parallaxEl = $('.bl-hero img', postEl);
  }

  /* ---------- Routing ---------- */
  function route() {
    const p = POSTS.find(x => x.id === location.hash.slice(1));
    const apply = () => {
      list.hidden = !!p; postEl.hidden = !p; parallaxEl = null;
      if (p) renderPost(p); else { renderList(); navTitle.textContent = 'The Quadra Times'; document.title = 'Articles | Quadra Tech'; parallaxEl = $('#blFeat img'); }
      scrollTo(0, 0);
    };
    (document.startViewTransition && !reduced) ? document.startViewTransition(apply) : apply();
  }
  addEventListener('hashchange', route);

  /* In-page TOC links: smooth scroll without changing the route hash */
  document.addEventListener('click', e => {
    const a = e.target.closest('.bl-toc a'); if (!a) return;
    e.preventDefault();
    document.getElementById(a.dataset.t)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- Scroll: progress, parallax, back to top ---------- */
  let tick = false;
  addEventListener('scroll', () => {
    if (tick) return; tick = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      prog.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
      top.classList.toggle('show', scrollY > 600);
      if (parallaxEl && !reduced && scrollY < 900) parallaxEl.style.transform = `translateY(${scrollY * .12}px)`;
      tick = false;
    });
  }, { passive: true });
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));

  route();
})();