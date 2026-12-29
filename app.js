(() => {
  const isEn = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const t = isEn
    ? {
        openNav: 'Open navigation menu',
        closeNav: 'Close navigation menu',
        defaultPhoto: 'Château photo',
        zoomLabel: (cap) => `Enlarge photo: ${cap}`,
        zoomBadge: 'Enlarge ⤢',
        prevPhoto: 'Previous photo',
        nextPhoto: 'Next photo',
        closeLightbox: 'Close enlarged photo',
        photoCounter: (i, n) => (n > 1 ? `Photo ${i} / ${n}` : 'Photo'),
        greeting: 'Hello,',
        intro: 'New enquiry from the Château Belle au Bois Dormant website:',
        subjectLabel: 'Enquiry type',
        nameLabel: 'Name',
        emailLabel: 'Email',
        phoneLabel: 'Phone',
        datesLabel: 'Preferred dates',
        guestsLabel: 'Guests',
        messageLabel: 'Message',
        defaultType: 'Enquiry',
        mailSubject: (type, nom) => `[Château Website] ${type} — ${nom}`,
        resultReady: 'Your enquiry is ready! Choose how to send it directly:',
        sendEmail: 'Send by email',
        sendWa: 'Send via WhatsApp',
        copyMsg: 'Copy message',
        copied: 'Message copied ✓',
        copyFailed: 'Copy unavailable'
      }
    : {
        openNav: 'Ouvrir le menu de navigation',
        closeNav: 'Fermer le menu de navigation',
        defaultPhoto: 'Photo du château',
        zoomLabel: (cap) => `Agrandir la photo : ${cap}`,
        zoomBadge: 'Agrandir ⤢',
        prevPhoto: 'Photo précédente',
        nextPhoto: 'Photo suivante',
        closeLightbox: "Fermer l'agrandissement",
        photoCounter: (i, n) => (n > 1 ? `Photo ${i} / ${n}` : 'Photo'),
        greeting: 'Bonjour,',
        intro: 'Nouvelle demande via le site du Château Belle au Bois Dormant :',
        subjectLabel: 'Objet',
        nameLabel: 'Nom',
        emailLabel: 'E-mail',
        phoneLabel: 'Téléphone',
        datesLabel: 'Dates souhaitées',
        guestsLabel: 'Nombre de personnes',
        messageLabel: 'Message',
        defaultType: 'Demande',
        mailSubject: (type, nom) => `[Site Château] ${type} — ${nom}`,
        resultReady: "Votre demande est prête ! Choisissez comment nous l'envoyer directement :",
        sendEmail: 'Envoyer par e-mail',
        sendWa: 'Envoyer par WhatsApp',
        copyMsg: 'Copier le message',
        copied: 'Message copié ✓',
        copyFailed: 'Copie indisponible'
      };

  // 1. Année automatique dans le pied de page
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 1b. View Transitions directionnelles (forward / back) via pagereveal + Navigation API
  if ('onpagereveal' in window) {
    window.addEventListener('pagereveal', (e) => {
      if (!e.viewTransition || !window.navigation?.activation) return;
      const fromUrl = window.navigation.activation.from?.url || '';
      const isHome = document.body.dataset.page === 'home';
      const cameFromHome = /\/(index\.html)?([?#].*)?$/.test(fromUrl);
      if (isHome && !cameFromHome && fromUrl) {
        e.viewTransition.types.add('back');
      } else if (!isHome && cameFromHome) {
        e.viewTransition.types.add('forward');
      }
    });
  }

  // 1c. Fallback léger pour la barre de progression uniquement si animation-timeline: scroll() n'est pas supporté
  const progressBar = document.getElementById('scroll-progress');
  if (
    progressBar &&
    !CSS.supports('animation-timeline', 'scroll()') &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  ) {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // 2. Menu mobile accessible
  const navToggle = document.getElementById('nav-toggle');
  const siteNav = document.getElementById('site-nav');

  if (navToggle && siteNav) {
    const closeNav = () => {
      siteNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', t.openNav);
    };

    navToggle.addEventListener('click', () => {
      const open = siteNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? t.closeNav : t.openNav);
    });

    siteNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && siteNav.classList.contains('is-open')) {
        closeNav();
        navToggle.focus();
      }
    });
  }

  // 3. Emplacements photos gracieux (remplacés automatiquement dès que l'image existe dans images/)
  document.querySelectorAll('.photo-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img) return;

    const showPlaceholder = () => {
      if (frame.classList.contains('is-placeholder')) return;
      frame.classList.add('is-placeholder');
      const title = frame.dataset.placeholderTitle || img.alt || 'Photo du château';
      const file = frame.dataset.placeholderFile || img.getAttribute('src') || '';

      const box = document.createElement('div');
      box.className = 'photo-placeholder';
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', title);

      const inner = document.createElement('div');
      inner.className = 'photo-placeholder-inner';

      const icon = document.createElement('span');
      icon.className = 'photo-placeholder-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '❖';

      const heading = document.createElement('strong');
      heading.textContent = title;

      const note = document.createElement('code');
      note.textContent = file;

      inner.append(icon, heading, note);
      box.append(inner);
      frame.prepend(box);
    };

    img.addEventListener('error', showPlaceholder);
    if (img.complete && img.naturalWidth === 0) {
      showPlaceholder();
    }
  });

  // 3b. Lightbox native (<dialog closedby="any">) pour agrandir toutes les photos
  const photoItems = [];
  document.querySelectorAll('.photo-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img || frame.classList.contains('is-placeholder')) return;

    const captionEl = frame.querySelector('figcaption');
    const captionText = (captionEl?.textContent || img.alt || t.defaultPhoto).trim();

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'photo-zoom-trigger';
    trigger.setAttribute('aria-label', t.zoomLabel(captionText));

    const badge = document.createElement('span');
    badge.className = 'photo-zoom-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = t.zoomBadge;

    const mediaNode = frame.querySelector('picture') || img;
    mediaNode.parentNode.insertBefore(trigger, mediaNode);
    trigger.append(mediaNode, badge);

    const item = { frame, img, captionText, trigger };
    photoItems.push(item);

    img.addEventListener('error', () => {
      badge.remove();
      trigger.disabled = true;
    });
  });

  if (photoItems.length > 0) {
    const dialog = document.createElement('dialog');
    dialog.id = 'photo-lightbox';
    dialog.className = 'lightbox';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'lightbox-caption');

    const inner = document.createElement('div');
    inner.className = 'lightbox-inner';

    const bar = document.createElement('div');
    bar.className = 'lightbox-bar';

    const counter = document.createElement('span');
    counter.className = 'lightbox-counter';

    const controls = document.createElement('div');
    controls.className = 'lightbox-controls';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'lightbox-btn';
    prevBtn.setAttribute('aria-label', t.prevPhoto);
    prevBtn.textContent = '←';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'lightbox-btn';
    nextBtn.setAttribute('aria-label', t.nextPhoto);
    nextBtn.textContent = '→';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'lightbox-btn';
    closeBtn.setAttribute('aria-label', t.closeLightbox);
    closeBtn.textContent = '✕';

    controls.append(prevBtn, nextBtn, closeBtn);
    bar.append(counter, controls);

    const stage = document.createElement('div');
    stage.className = 'lightbox-stage';

    const stageImg = document.createElement('img');
    stageImg.alt = '';
    stage.append(stageImg);

    const caption = document.createElement('p');
    caption.id = 'lightbox-caption';
    caption.className = 'lightbox-caption';

    inner.append(bar, stage, caption);
    dialog.append(inner);
    document.body.append(dialog);

    let activeIndex = 0;

    const getAvailableItems = () => photoItems.filter((it) => !it.frame.classList.contains('is-placeholder'));

    const renderSlide = (index) => {
      const items = getAvailableItems();
      if (items.length === 0) return;
      activeIndex = ((index % items.length) + items.length) % items.length;
      const current = items[activeIndex];
      stageImg.src = current.img.currentSrc || current.img.src;
      stageImg.alt = current.img.alt || current.captionText;
      caption.textContent = current.captionText;
      counter.textContent = t.photoCounter(activeIndex + 1, items.length);
      prevBtn.hidden = items.length <= 1;
      nextBtn.hidden = items.length <= 1;
    };

    // Détection fiable de transition-behavior: allow-discrete + overlay (fallback sortie Firefox/Safari)
    let supportsDisplayTransition;
    const canTransitionDisplay = () => {
      if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
      if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
        return false;
      }
      const probe = document.createElement('div');
      probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
      document.body.appendChild(probe);
      getComputedStyle(probe).display;
      probe.style.display = 'none';
      supportsDisplayTransition = getComputedStyle(probe).display === 'block';
      probe.remove();
      return supportsDisplayTransition;
    };

    const supportsTopLayerExit = () => window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();

    const closeLightbox = async () => {
      if (!dialog.open) return;
      if (!supportsTopLayerExit()) {
        dialog.setAttribute('data-closing', '');
        const anims = dialog.getAnimations({ subtree: true });
        if (anims.length > 0) {
          await Promise.race([
            Promise.allSettled(anims.map((a) => a.finished)),
            new Promise((r) => setTimeout(r, 600))
          ]);
        }
        if (!dialog.hasAttribute('data-closing')) return;
        dialog.removeAttribute('data-closing');
      }
      dialog.close();
    };

    photoItems.forEach((item) => {
      item.trigger.addEventListener('click', () => {
        const items = getAvailableItems();
        const idx = items.indexOf(item);
        if (idx === -1) return;
        dialog.removeAttribute('data-closing');
        renderSlide(idx);
        dialog.showModal();
      });
    });

    prevBtn.addEventListener('click', () => renderSlide(activeIndex - 1));
    nextBtn.addEventListener('click', () => renderSlide(activeIndex + 1));
    closeBtn.addEventListener('click', () => closeLightbox());

    dialog.addEventListener('cancel', (event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        closeLightbox();
      }
    });

    // Fallback light-dismiss pour les navigateurs sans support natif de closedby="any" (ex. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) {
          closeLightbox();
        }
      });
    }

    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderSlide(activeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderSlide(activeIndex + 1);
      }
    });
  }

  // 4. Synchronisation ARIA avec :user-invalid + fallback pour navigateurs anciens
  const form = document.getElementById('contact-form');
  if (!form) return;

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')} : `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])} : ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 450);
  };

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const flagged = new WeakSet();
  const announced = new WeakSet();
  const dirtyState = new WeakMap();

  const syncField = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;

    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  form.querySelectorAll('input, select, textarea').forEach((el) => syncField(el));

  if (!supportsUserInvalid) {
    const updateFallback = (el) => {
      const isValid = el.validity.valid;
      el.classList.toggle('user-invalid-fallback', !isValid);
      el.classList.toggle('user-valid-fallback', isValid);
      syncField(el, !isValid);
    };

    form.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.checkValidity) return;
      const state = dirtyState.get(el) || { interacted: false, blurred: false };
      state.interacted = true;
      dirtyState.set(el, state);
      if (state.blurred) updateFallback(el);
    });

    form.addEventListener('blur', (e) => {
      const el = e.target;
      if (!el.checkValidity) return;
      const state = dirtyState.get(el) || { interacted: false, blurred: false };
      state.blurred = true;
      dirtyState.set(el, state);
      if (state.interacted) updateFallback(el);
    }, true);
  } else {
    form.addEventListener('blur', (e) => syncField(e.target, true), true);
    form.addEventListener('input', (e) => {
      if (e.target.hasAttribute('aria-invalid')) syncField(e.target);
    });
    form.addEventListener('change', (e) => syncField(e.target, true), true);
  }

  // 5. Soumission du formulaire : génération d'un message prêt à envoyer par e-mail ou WhatsApp
  const resultBox = document.getElementById('form-result');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const controls = [...form.querySelectorAll('input, textarea')];
    let firstInvalid = null;

    for (const control of controls) {
      if (!control.checkValidity()) {
        if (!supportsUserInvalid) {
          control.classList.add('user-invalid-fallback');
        }
        announced.add(control);
        syncField(control, false);
        if (!firstInvalid) firstInvalid = control;
      } else {
        if (!supportsUserInvalid) {
          control.classList.remove('user-invalid-fallback');
          control.classList.add('user-valid-fallback');
        }
        syncField(control, false);
      }
    }

    if (firstInvalid) {
      firstInvalid.focus();
      firstInvalid.reportValidity();
      return;
    }

    const data = new FormData(form);
    const type = data.get('type_demande') || t.defaultType;
    const nom = (data.get('nom') || '').toString().trim();
    const email = (data.get('email') || '').toString().trim();
    const telephone = (data.get('telephone') || '').toString().trim();
    const dates = (data.get('dates') || '').toString().trim();
    const personnes = (data.get('personnes') || '').toString().trim();
    const message = (data.get('message') || '').toString().trim();

    const lines = [
      t.greeting,
      '',
      t.intro,
      `- ${t.subjectLabel} : ${type}`,
      `- ${t.nameLabel} : ${nom}`,
      `- ${t.emailLabel} : ${email}`,
      telephone ? `- ${t.phoneLabel} : ${telephone}` : null,
      dates ? `- ${t.datesLabel} : ${dates}` : null,
      personnes ? `- ${t.guestsLabel} : ${personnes}` : null,
      '',
      `${t.messageLabel} :`,
      message
    ].filter((line) => line !== null);

    const fullText = lines.join('\n');
    const mailtoHref = `mailto:chateaubelleauboisdormant@gmail.com?subject=${encodeURIComponent(t.mailSubject(type, nom))}&body=${encodeURIComponent(fullText)}`;
    const whatsappHref = `https://wa.me/33609977499?text=${encodeURIComponent(fullText)}`;

    resultBox.innerHTML = '';

    const p = document.createElement('p');
    p.textContent = t.resultReady;

    const actions = document.createElement('div');
    actions.className = 'form-result-actions';

    const mailLink = document.createElement('a');
    mailLink.className = 'btn btn-primary';
    mailLink.href = mailtoHref;
    mailLink.textContent = t.sendEmail;

    const waLink = document.createElement('a');
    waLink.className = 'btn btn-secondary';
    waLink.href = whatsappHref;
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    waLink.textContent = t.sendWa;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-secondary';
    copyBtn.textContent = t.copyMsg;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(fullText);
        copyBtn.textContent = t.copied;
      } catch {
        copyBtn.textContent = t.copyFailed;
      }
    });

    actions.append(mailLink, waLink, copyBtn);
    resultBox.append(p, actions);
    resultBox.hidden = false;
  });
})();
