(() => {
  const STORAGE_KEY = 'wedding_rsvp_falah_suhaila_v1';
  const SUBMIT_RELOAD_FLAG = 'wedding_rsvp_just_submitted_v1';
  const WEDDING_TARGET_MS = Date.parse('2027-01-18T11:30:00+05:30');
  const WEDDING_DAY_END_MS = Date.parse('2027-01-18T23:59:59+05:30');

  const GOOGLE_FORM_URL = 'https://forms.gle/Rctg5Eo74YHm34Cy8';
  const GOOGLE_FORM_ACTION =
    'https://docs.google.com/forms/d/e/1FAIpQLScAgQRql_E0Z9wI46L1JzczwrHe8NEL6A2t1JXtzEGylpvQsQ/formResponse';
  const GOOGLE_FORM_FIELDS = {
    fullName: 'entry.1341680592',
    phone: 'entry.2035817811',
    guestCount: 'entry.623445928',
    eventsAttending: 'entry.1729369321',
    wishes: 'entry.1596211232',
  };
  const GOOGLE_FORM_FBZX = '1919802308432736223';

  const VENUES = {
    jamaath: {
      desktopDetails: 'Sunni Muslim Jama-ath, Kondangeri\n— Nikah begins at 11:30 AM.',
      mobileDetails: 'Sunni Muslim Jama-ath, Kondangeri — Nikah at 11:30 AM.',
      caption: 'Google Maps · Kondangeri, Karnataka',
      coords: '12.2389° N, 75.8470° E',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Sunni+Muslim+Jama-ath+Kondangeri+Kodagu+Karnataka',
    },
    shadimahal: {
      desktopDetails: 'Shadimahal, Kondangeri\n— Reception & lunch begins at 1:00 PM.',
      mobileDetails: 'Shadimahal, Kondangeri — Reception at 1:00 PM.',
      caption: 'Google Maps · Shadimahal, Kondangeri',
      coords: '12.2389° N, 75.8470° E',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Shadimahal+Kondangeri+Kodagu+Karnataka',
    },
  };

  const state = {
    activeVenue: 'jamaath',
    lastRsvp: null,
    refreshTimer: null,
    countdownTimer: null,
    enterFrame1: null,
    enterFrame2: null,
    hasPlayedInitialEnter: false,
  };

  const venueButtons = document.querySelectorAll('[data-venue]');
  const locateButtons = document.querySelectorAll('[data-select-venue]');
  const desktopDetailsEl = document.getElementById('selected-pin-text-desktop');
  const mobileDetailsEl = document.getElementById('selected-pin-text-mobile');
  const mapCaptionEl = document.getElementById('map-footer-caption');
  const mapCoordsEl = document.getElementById('map-footer-coords');
  const desktopMapsLink = document.getElementById('google-maps-link-desktop');
  const mobileMapsLink = document.getElementById('google-maps-link-mobile');
  const desktopMapStage = document.querySelector('.map-stage-desktop');
  const mobileMapStage = document.querySelector('.map-stage-mobile');

  function setVenue(venueKey) {
    const venue = VENUES[venueKey];
    if (!venue) return;
    state.activeVenue = venueKey;

    venueButtons.forEach((btn) => {
      const isTarget = btn.getAttribute('data-venue') === venueKey;
      btn.classList.toggle('is-active', isTarget);
      if (btn.getAttribute('role') === 'tab') {
        btn.setAttribute('aria-selected', String(isTarget));
      }
    });

    if (desktopMapStage) {
      desktopMapStage.setAttribute('data-active-venue', venueKey);
    }
    if (mobileMapStage) {
      mobileMapStage.setAttribute('data-active-venue', venueKey);
    }

    if (desktopDetailsEl) {
      desktopDetailsEl.innerHTML = '';
      const lines = venue.desktopDetails.split('\n');
      lines.forEach((line, idx) => {
        desktopDetailsEl.appendChild(document.createTextNode(line));
        if (idx < lines.length - 1) {
          desktopDetailsEl.appendChild(document.createElement('br'));
        }
      });
    }

    if (mobileDetailsEl) {
      mobileDetailsEl.textContent = venue.mobileDetails;
    }
    if (mapCaptionEl) {
      mapCaptionEl.textContent = venue.caption;
    }
    if (mapCoordsEl) {
      mapCoordsEl.textContent = venue.coords;
    }
    if (desktopMapsLink) {
      desktopMapsLink.href = venue.mapsUrl;
    }
    if (mobileMapsLink) {
      mobileMapsLink.href = venue.mapsUrl;
    }
  }

  venueButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetVenue = btn.getAttribute('data-venue');
      if (targetVenue) {
        setVenue(targetVenue);
      }
    });
  });

  locateButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetVenue = btn.getAttribute('data-select-venue');
      if (targetVenue) {
        setVenue(targetVenue);
      }
      const locationSection = document.getElementById('location');
      if (locationSection) {
        locationSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  function syncMapScale() {
    const desktopFrame = document.querySelector('.map-canvas-frame--desktop');
    if (desktopFrame && desktopMapStage) {
      const availW = desktopFrame.clientWidth;
      if (availW > 0 && availW < 580) {
        const scale = availW / 580;
        desktopMapStage.style.transform = `scale(${scale})`;
      } else {
        desktopMapStage.style.transform = '';
      }
    }

    const mobileFrame = document.querySelector('.map-canvas-frame--mobile');
    if (mobileFrame && mobileMapStage) {
      const availW = mobileFrame.clientWidth;
      if (availW > 0 && availW < 322) {
        const scale = availW / 322;
        mobileMapStage.style.transform = `scale(${scale})`;
      } else {
        mobileMapStage.style.transform = '';
      }
    }
  }

  function syncResponsivePlaceholders() {
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    document
      .querySelectorAll('[data-desktop-placeholder][data-mobile-placeholder]')
      .forEach((el) => {
        const next = isMobile
          ? el.getAttribute('data-mobile-placeholder')
          : el.getAttribute('data-desktop-placeholder');
        if (next) {
          el.setAttribute('placeholder', next);
        }
      });
  }

  window.addEventListener('resize', () => {
    syncMapScale();
    syncResponsivePlaceholders();
  });

  // RSVP Form Logic
  const rsvpForm = document.getElementById('rsvp-form');
  const confirmationBox = document.getElementById('rsvp-confirmation');
  const confirmationTitle = document.getElementById('confirmation-title');
  const confirmationSummary = document.getElementById('confirmation-summary');
  const confirmationWishes = document.getElementById('confirmation-wishes');
  const submitBtn = document.getElementById('rsvp-submit-btn');
  const submitErrorBox = document.getElementById('rsvp-submit-error');

  const attendanceInputs = document.querySelectorAll('input[name="attendance"]');
  const guestNameInput = document.getElementById('guest-name');
  const guestNameError = document.getElementById('guest-name-error');
  const guestPhoneInput = document.getElementById('guest-phone');
  const guestPhoneError = document.getElementById('guest-phone-error');
  const guestCountInput = document.getElementById('guest-count');
  const guestCountError = document.getElementById('guest-count-error');
  const eventsSelect = document.getElementById('events-attending');
  const wishesTextarea = document.getElementById('wedding-wishes');

  function clearInputError(inputEl, errorEl) {
    if (inputEl) inputEl.classList.remove('has-error');
    if (errorEl) errorEl.textContent = '';
  }

  function updateAttendanceUI() {
    const selected = document.querySelector('input[name="attendance"]:checked')?.value || 'accept';
    attendanceInputs.forEach((input) => {
      const card = input.closest('.radio-card');
      if (card) {
        card.classList.toggle('is-checked', input.checked);
      }
    });

    const isDecline = selected === 'decline';
    [guestCountInput, eventsSelect].forEach((field) => {
      if (!field) return;
      field.disabled = isDecline;
      const group = field.closest('.field-group');
      if (group) {
        group.classList.toggle('is-dimmed', isDecline);
      }
    });

    if (guestPhoneInput) {
      guestPhoneInput.required = !isDecline;
      if (isDecline) {
        clearInputError(guestPhoneInput, guestPhoneError);
      }
    }

    if (guestCountInput) {
      guestCountInput.required = !isDecline;
      if (isDecline) {
        clearInputError(guestCountInput, guestCountError);
      }
    }
  }

  attendanceInputs.forEach((input) => {
    input.addEventListener('change', updateAttendanceUI);
  });

  if (guestNameInput) {
    guestNameInput.addEventListener('input', () => {
      if (guestNameInput.value.trim()) {
        clearInputError(guestNameInput, guestNameError);
      }
    });
  }

  if (guestPhoneInput) {
    guestPhoneInput.addEventListener('input', () => {
      if (guestPhoneInput.value.trim()) {
        clearInputError(guestPhoneInput, guestPhoneError);
      }
    });
  }

  if (guestCountInput) {
    guestCountInput.addEventListener('input', () => {
      const digitsOnly = guestCountInput.value.replace(/\D+/g, '');
      if (guestCountInput.value !== digitsOnly) {
        guestCountInput.value = digitsOnly;
      }
      const parsed = Number.parseInt(digitsOnly, 10);
      if (Number.isInteger(parsed) && parsed >= 1) {
        clearInputError(guestCountInput, guestCountError);
      }
    });
  }

  function buildGoogleFormPayload(data) {
    const isDecline = data.attendance === 'decline';
    const countNum = Number.parseInt(data.guestCountValue, 10);
    const isStandardCount = countNum >= 1 && countNum <= 5;
    const googleGuestOption = isDecline ? '1' : isStandardCount ? String(countNum) : 'More';
    const params = new URLSearchParams();

    params.set(
      GOOGLE_FORM_FIELDS.fullName,
      isDecline ? `${data.fullName} (Declined — Sending duas)` : data.fullName
    );
    params.set(
      GOOGLE_FORM_FIELDS.phone,
      data.phone || 'Not provided'
    );
    params.set(GOOGLE_FORM_FIELDS.guestCount, googleGuestOption);
    params.set(
      GOOGLE_FORM_FIELDS.eventsAttending,
      isDecline ? 'Both Nikah & Reception' : data.eventsAttending
    );

    let wishesText;
    if (isDecline) {
      wishesText = data.wishes
        ? `[Regretfully declines — Sending duas] ${data.wishes}`
        : 'Regretfully declines — Sending duas';
    } else if (!isStandardCount && Number.isInteger(countNum) && countNum > 5) {
      wishesText = data.wishes
        ? `[Total Guests: ${countNum}] ${data.wishes}`
        : `[Total Guests: ${countNum}] Warm prayers and best wishes for Falah & Suhaila.`;
    } else {
      wishesText = data.wishes || 'Warm prayers and best wishes for Falah & Suhaila.';
    }

    params.set(GOOGLE_FORM_FIELDS.wishes, wishesText);

    params.set('fvv', '1');
    params.set('pageHistory', '0');
    params.set('fbzx', GOOGLE_FORM_FBZX);
    return params;
  }

  async function submitToGoogleForm(data) {
    const body = buildGoogleFormPayload(data);
    await fetch(GOOGLE_FORM_ACTION, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: body.toString(),
    });
  }

  function showSubmitError() {
    if (!submitErrorBox) return;
    submitErrorBox.innerHTML = '';
    submitErrorBox.appendChild(
      document.createTextNode(
        'Could not reach Google Forms right now. Please check your connection or '
      )
    );
    const link = document.createElement('a');
    link.href = GOOGLE_FORM_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'submit directly via Google Form';
    submitErrorBox.appendChild(link);
    submitErrorBox.appendChild(document.createTextNode('.'));
    submitErrorBox.hidden = false;
  }

  function clearSubmitError() {
    if (!submitErrorBox) return;
    submitErrorBox.hidden = true;
    submitErrorBox.innerHTML = '';
  }

  function clearSavedRsvpStorage() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }

  function clearFieldValidation() {
    clearInputError(guestNameInput, guestNameError);
    clearInputError(guestPhoneInput, guestPhoneError);
    clearInputError(guestCountInput, guestCountError);
    clearSubmitError();
  }

  function resetFormFields() {
    if (rsvpForm) {
      rsvpForm.reset();
    }

    const acceptRadio = document.getElementById('attendance-accept');
    const declineRadio = document.getElementById('attendance-decline');
    if (acceptRadio) acceptRadio.checked = true;
    if (declineRadio) declineRadio.checked = false;

    if (guestNameInput) guestNameInput.value = '';
    if (guestPhoneInput) guestPhoneInput.value = '';
    if (guestCountInput) guestCountInput.value = '';
    if (eventsSelect) eventsSelect.value = 'Both Nikah & Reception';
    if (wishesTextarea) wishesTextarea.value = '';

    clearFieldValidation();
    updateAttendanceUI();
  }

  function resetPageToFreshState() {
    if (state.refreshTimer) {
      window.clearTimeout(state.refreshTimer);
      state.refreshTimer = null;
    }

    state.lastRsvp = null;
    clearSavedRsvpStorage();
    resetFormFields();

    if (rsvpForm) rsvpForm.hidden = false;
    if (confirmationBox) confirmationBox.hidden = true;
    if (confirmationTitle) confirmationTitle.textContent = 'Thank you for your RSVP';
    if (confirmationSummary) confirmationSummary.textContent = '';
    if (confirmationWishes) {
      confirmationWishes.textContent = '';
      confirmationWishes.hidden = true;
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Confirm & Send Wishes';
    }

    setVenue('jamaath');
  }

  function stripUrlHash() {
    if (!window.location.hash) return;
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {
      // Ignore history replaceState errors on restricted origins
    }
  }

  function isReloadNavigation() {
    try {
      const [navEntry] = performance.getEntriesByType('navigation');
      if (navEntry && navEntry.type === 'reload') return true;
    } catch {
      // Fallback if Navigation Timing Level 2 is unavailable
    }
    return Boolean(window.performance && window.performance.navigation?.type === 1);
  }

  function ensureFreshTopScroll() {
    let justSubmitted = false;
    try {
      justSubmitted = sessionStorage.getItem(SUBMIT_RELOAD_FLAG) === '1';
      if (justSubmitted) {
        sessionStorage.removeItem(SUBMIT_RELOAD_FLAG);
      }
    } catch {
      // Ignore sessionStorage errors
    }

    if (!justSubmitted && !isReloadNavigation()) {
      return;
    }

    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    stripUrlHash();
    window.scrollTo(0, 0);
    window.requestAnimationFrame(() => window.scrollTo(0, 0));
  }

  function showConfirmation(data) {
    if (!rsvpForm || !confirmationBox) return;
    state.lastRsvp = data;
    rsvpForm.hidden = true;
    confirmationBox.hidden = false;

    if (confirmationTitle) {
      confirmationTitle.textContent =
        data.attendance === 'accept'
          ? `We look forward to celebrating with you, ${data.fullName}`
          : `Thank you for your warm duas, ${data.fullName}`;
    }

    if (confirmationSummary) {
      if (data.attendance === 'accept') {
        confirmationSummary.textContent = `Confirmed for ${data.guestCountLabel} (${data.eventsAttending}) on Monday, 18 January 2027 in Kondangeri, Kodagu.`;
      } else {
        confirmationSummary.textContent =
          'Your thoughtful message has been sent. You will be dearly missed at the celebration.';
      }
    }

    if (confirmationWishes) {
      if (data.wishes) {
        confirmationWishes.textContent = `“${data.wishes}”`;
        confirmationWishes.hidden = false;
      } else {
        confirmationWishes.hidden = true;
      }
    }
  }

  if (rsvpForm) {
    rsvpForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearSubmitError();

      const attendance =
        document.querySelector('input[name="attendance"]:checked')?.value || 'accept';
      const isDecline = attendance === 'decline';
      const fullName = guestNameInput ? guestNameInput.value.trim() : '';
      const phone = guestPhoneInput ? guestPhoneInput.value.trim() : '';

      let hasError = false;

      if (!fullName) {
        hasError = true;
        if (guestNameInput) guestNameInput.classList.add('has-error');
        if (guestNameError) {
          guestNameError.textContent = 'Please enter your name or family name.';
        }
      }

      if (!isDecline && !phone) {
        hasError = true;
        if (guestPhoneInput) guestPhoneInput.classList.add('has-error');
        if (guestPhoneError) {
          guestPhoneError.textContent = 'Please enter your phone or WhatsApp number.';
        }
      }

      const rawGuestCount = guestCountInput ? guestCountInput.value.trim() : '';
      const parsedGuestCount = Number.parseInt(rawGuestCount, 10);
      const isValidGuestCount =
        /^\d+$/.test(rawGuestCount) && Number.isInteger(parsedGuestCount) && parsedGuestCount >= 1;
      let hasCountError = false;

      if (!isDecline && !isValidGuestCount) {
        hasError = true;
        hasCountError = true;
        if (guestCountInput) guestCountInput.classList.add('has-error');
        if (guestCountError) {
          guestCountError.textContent = rawGuestCount
            ? 'Please enter at least 1 guest.'
            : 'Please enter the number of guests.';
        }
      }

      if (hasError) {
        if (!fullName && guestNameInput) {
          guestNameInput.focus();
        } else if (!isDecline && !phone && guestPhoneInput) {
          guestPhoneInput.focus();
        } else if (hasCountError && guestCountInput) {
          guestCountInput.focus();
        }
        return;
      }

      const guestCountNumber = !isDecline && isValidGuestCount ? parsedGuestCount : 1;
      const guestCountValue = String(guestCountNumber);
      const guestCountLabel =
        guestCountNumber === 1 ? '1 Guest' : `${guestCountNumber} Guests`;

      const payload = {
        attendance,
        fullName,
        phone,
        guestCountValue,
        guestCountLabel,
        eventsAttending: eventsSelect ? eventsSelect.value : 'Both Nikah & Reception',
        wishes: wishesTextarea ? wishesTextarea.value.trim() : '',
        submittedAt: new Date().toISOString(),
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending Wishes...';
      }

      try {
        await submitToGoogleForm(payload);
        clearSavedRsvpStorage();
        showConfirmation(payload);
        resetFormFields();

        try {
          sessionStorage.setItem(SUBMIT_RELOAD_FLAG, '1');
        } catch {
          // Ignore sessionStorage errors
        }

        state.refreshTimer = window.setTimeout(() => {
          state.refreshTimer = null;
          if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
          }
          stripUrlHash();
          window.scrollTo(0, 0);
          window.location.reload();
        }, 1200);
      } catch {
        showSubmitError();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Confirm & Send Wishes';
        }
      }
    });
  }

  const REVEAL_SELECTORS = [
    '.countdown-card',
    '.schedule-header',
    '.events-grid',
    '.editorial-banner',
    '.map-section-header',
    '.map-workspace',
    '.rsvp-card',
    '.footer-inner',
  ];

  // Minimal Live Wedding Countdown (Kondangeri IST: UTC+05:30)
  const countdownDaysEl = document.getElementById('cd-days');
  const countdownHoursEl = document.getElementById('cd-hours');
  const countdownMinutesEl = document.getElementById('cd-minutes');
  const countdownSecondsEl = document.getElementById('cd-seconds');
  const countdownEyebrowEl = document.getElementById('countdown-eyebrow');
  const countdownHeadingEl = document.getElementById('countdown-heading');
  const countdownSubtextEl = document.getElementById('countdown-subtext');

  function setCountdownDigit(el, nextValue) {
    if (!el) return;
    const formatted = String(nextValue).padStart(2, '0');
    if (el.textContent === formatted) return;
    const hadPrevious = el.textContent !== '--';
    el.textContent = formatted;
    if (hadPrevious) {
      el.classList.remove('is-ticking');
      void el.offsetWidth;
      el.classList.add('is-ticking');
    }
  }

  function getCountdownParts(nowMs = Date.now()) {
    const diffMs = WEDDING_TARGET_MS - nowMs;
    if (diffMs <= 0) {
      return {
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        isWeddingDay: nowMs <= WEDDING_DAY_END_MS,
        hasPassed: nowMs > WEDDING_DAY_END_MS,
      };
    }

    const totalSeconds = Math.floor(diffMs / 1000);
    return {
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
      isWeddingDay: false,
      hasPassed: false,
    };
  }

  function stopCountdown() {
    if (state.countdownTimer) {
      window.clearInterval(state.countdownTimer);
      state.countdownTimer = null;
    }
  }

  function updateCountdown() {
    const parts = getCountdownParts();
    setCountdownDigit(countdownDaysEl, parts.days);
    setCountdownDigit(countdownHoursEl, parts.hours);
    setCountdownDigit(countdownMinutesEl, parts.minutes);
    setCountdownDigit(countdownSecondsEl, parts.seconds);

    if (parts.isWeddingDay) {
      const eyebrowText = countdownEyebrowEl?.querySelector('span');
      if (eyebrowText) eyebrowText.textContent = 'TODAY IS THE DAY';
      if (countdownHeadingEl) countdownHeadingEl.textContent = 'Nikah Mubarak';
      if (countdownSubtextEl) {
        countdownSubtextEl.textContent = 'Celebrating today in Kondangeri, Kodagu';
      }
    } else if (parts.hasPassed) {
      const eyebrowText = countdownEyebrowEl?.querySelector('span');
      if (eyebrowText) eyebrowText.textContent = 'BARAKALLAHU LAKUMA';
      if (countdownHeadingEl) countdownHeadingEl.textContent = 'Alhamdulillah, United in Nikah';
      if (countdownSubtextEl) {
        countdownSubtextEl.textContent = 'Married on Monday, 18 January 2027 · Kondangeri';
      }
      stopCountdown();
    }
  }

  function startCountdown() {
    stopCountdown();
    updateCountdown();
    if (Date.now() <= WEDDING_DAY_END_MS) {
      state.countdownTimer = window.setInterval(updateCountdown, 1000);
    }
  }
  let scrollObserver = null;

  function getRevealElements() {
    return Array.from(document.querySelectorAll(REVEAL_SELECTORS.join(',')));
  }

  function revealVisibleBlocks() {
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    getRevealElements().forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh * 0.94 && rect.bottom >= 0) {
        el.classList.add('is-revealed');
        if (scrollObserver) {
          scrollObserver.unobserve(el);
        }
      }
    });
  }

  function setupScrollReveals(resetFirst) {
    const targets = getRevealElements();
    if (!targets.length) return;

    if (scrollObserver) {
      scrollObserver.disconnect();
      scrollObserver = null;
    }

    targets.forEach((el) => {
      el.classList.add('scroll-reveal');
      if (resetFirst) {
        el.classList.remove('is-revealed');
      }
    });

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            scrollObserver?.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.02,
        rootMargin: '0px 0px -10px 0px',
      }
    );

    targets.forEach((el) => scrollObserver.observe(el));
    revealVisibleBlocks();
  }

  function triggerSiteFadeIn() {
    const root = document.documentElement;
    if (state.enterFrame1) {
      window.cancelAnimationFrame(state.enterFrame1);
      state.enterFrame1 = null;
    }
    if (state.enterFrame2) {
      window.cancelAnimationFrame(state.enterFrame2);
      state.enterFrame2 = null;
    }

    root.classList.add('site-anim-enabled', 'is-pre-enter');
    root.classList.remove('is-entering');
    setupScrollReveals(true);

    // Force style calculation before transitioning from opacity 0 -> 1
    void root.offsetHeight;

    state.enterFrame1 = window.requestAnimationFrame(() => {
      state.enterFrame1 = null;
      state.enterFrame2 = window.requestAnimationFrame(() => {
        state.enterFrame2 = null;
        root.classList.remove('is-pre-enter');
        root.classList.add('is-entering');
        revealVisibleBlocks();
      });
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', () => {
      const targetId = anchor.getAttribute('href')?.slice(1);
      if (!targetId) return;
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      targetEl.querySelectorAll('.scroll-reveal').forEach((el) => {
        el.classList.add('is-revealed');
      });
    });
  });

  function initFreshPage({ replayFade = true } = {}) {
    resetPageToFreshState();
    startCountdown();
    syncMapScale();
    syncResponsivePlaceholders();
    ensureFreshTopScroll();

    if (replayFade) {
      triggerSiteFadeIn();
      state.hasPlayedInitialEnter = true;
    } else {
      revealVisibleBlocks();
    }
  }

  window.addEventListener('pageshow', (event) => {
    const shouldReplay = event.persisted || !state.hasPlayedInitialEnter;
    initFreshPage({ replayFade: shouldReplay });
    if (event.persisted) {
      stripUrlHash();
      window.scrollTo(0, 0);
    }
  });

  window.addEventListener('pagehide', () => {
    stopCountdown();
    resetFormFields();
    const root = document.documentElement;
    root.classList.add('site-anim-enabled', 'is-pre-enter');
    root.classList.remove('is-entering');
  });

  // Initialize fresh page state and entrance animation
  initFreshPage({ replayFade: true });
})();
