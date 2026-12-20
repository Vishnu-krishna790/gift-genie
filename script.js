/* ==========================================================================
   Gift Genie — Frontend Interactions
   Vanilla JavaScript (no external frameworks)
   ========================================================================== */

(function () {
  'use strict';

  const header = document.getElementById('siteHeader');
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const modal = document.getElementById('giftModal');
  const modalClose = document.getElementById('modalClose');
  const openFinderTriggers = document.querySelectorAll('[data-open-finder]');

  const briefFormView = document.getElementById('briefFormView');
  const briefSummaryView = document.getElementById('briefSummaryView');
  const sampleResultsView = document.getElementById('sampleResultsView');
  const modalDialog = modal ? modal.querySelector('.modal-dialog') : null;
  const briefForm = document.getElementById('briefForm');
  const recipientSelect = document.getElementById('recipient');
  const occasionSelect = document.getElementById('occasion');
  const interestsInput = document.getElementById('interests');
  const formError = document.getElementById('formError');

  const summaryTitle = document.getElementById('summaryTitle');
  const summaryRecipient = document.getElementById('summaryRecipient');
  const summaryOccasion = document.getElementById('summaryOccasion');
  const summaryBudget = document.getElementById('summaryBudget');
  const summaryInterests = document.getElementById('summaryInterests');
  const copyFeedback = document.getElementById('copyFeedback');
  const viewResultsBtn = document.getElementById('viewResultsBtn');
  const copyBriefBtn = document.getElementById('copyBriefBtn');
  const editBriefBtn = document.getElementById('editBriefBtn');

  const resultsTitle = document.getElementById('resultsTitle');
  const resultsBriefMeta = document.getElementById('resultsBriefMeta');
  const resultsGrid = document.getElementById('resultsGrid');
  const backToBriefBtn = document.getElementById('backToBriefBtn');
  const editFromResultsBtn = document.getElementById('editFromResultsBtn');

  // Static sample/demo recommendation data only (no AI/AWS integration yet)
  const SAMPLE_RECOMMENDATIONS = [
    {
      name: 'Handcrafted Ceramic Pour-Over Set',
      reason: 'A calm, tactile ritual piece that elevates quiet mornings and suits someone who appreciates thoughtful everyday craftsmanship.',
      priceInr: '₹2,850'
    },
    {
      name: 'Monogrammed Leather Travel Journal',
      reason: 'Timeless and personal—ideal for capturing reflections, trip memories, or creative notes in a keepsake built to age gracefully.',
      priceInr: '₹1,950'
    },
    {
      name: 'Botanical Candle & Linen Mist Duo',
      reason: 'Warm, understated fragrance turns an ordinary evening into a soothing pause, making it an inviting gesture for any home.',
      priceInr: '₹2,400'
    }
  ];

  let lastFocusedElement = null;
  let lastSubmittedBrief = null;
  let closeTimeoutId = null;
  let previousInertStates = [];

  /* ------------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ------------------------------------------------------------------------
     Header scroll state
     ------------------------------------------------------------------------ */
  function updateHeaderState() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 18);
  }

  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  /* ------------------------------------------------------------------------
     Mobile menu toggle
     ------------------------------------------------------------------------ */
  function setMobileMenuOpen(isOpen) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    mobileNav.hidden = !isOpen;
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', function () {
      const currentlyOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMobileMenuOpen(!currentlyOpen);
    });

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMobileMenuOpen(false);
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 720) {
        setMobileMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Scroll reveal animations
     ------------------------------------------------------------------------ */
  const revealElements = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('js-reveal');

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    revealElements.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  /* ------------------------------------------------------------------------
     Gift Brief Preview Modal
     ------------------------------------------------------------------------ */
  function renderSampleRecommendations() {
    if (!resultsGrid || resultsGrid.children.length > 0) return;

    const fragment = document.createDocumentFragment();
    SAMPLE_RECOMMENDATIONS.slice(0, 3).forEach(function (item, index) {
      const card = document.createElement('article');
      card.className = 'rec-card';

      const top = document.createElement('div');
      top.className = 'rec-card-top';

      const indexEl = document.createElement('span');
      indexEl.className = 'rec-index';
      indexEl.textContent = String(index + 1).padStart(2, '0');

      const tag = document.createElement('span');
      tag.className = 'rec-tag';
      tag.textContent = 'Sample';

      top.appendChild(indexEl);
      top.appendChild(tag);

      const title = document.createElement('h3');
      title.className = 'rec-title';
      title.textContent = item.name;

      const reason = document.createElement('p');
      reason.className = 'rec-reason';
      reason.textContent = item.reason;

      const footer = document.createElement('div');
      footer.className = 'rec-footer';

      const priceLabel = document.createElement('span');
      priceLabel.className = 'rec-price-label';
      priceLabel.textContent = 'Est. Price';

      const price = document.createElement('span');
      price.className = 'rec-price';
      price.textContent = item.priceInr;

      footer.appendChild(priceLabel);
      footer.appendChild(price);

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(reason);
      card.appendChild(footer);
      fragment.appendChild(card);
    });

    resultsGrid.appendChild(fragment);
  }

  function showFormView() {
    if (briefFormView) briefFormView.hidden = false;
    if (briefSummaryView) briefSummaryView.hidden = true;
    if (sampleResultsView) sampleResultsView.hidden = true;
    if (modalDialog) modalDialog.classList.remove('is-wide');
    if (modal) modal.setAttribute('aria-labelledby', 'modalTitle');
    if (copyFeedback) {
      copyFeedback.hidden = true;
      copyFeedback.textContent = '';
    }
  }

  function showSummaryView(brief) {
    if (summaryRecipient) summaryRecipient.textContent = brief.recipient;
    if (summaryOccasion) summaryOccasion.textContent = brief.occasion;
    if (summaryBudget) summaryBudget.textContent = brief.budget;
    if (summaryInterests) summaryInterests.textContent = brief.interests;
    if (briefFormView) briefFormView.hidden = true;
    if (briefSummaryView) briefSummaryView.hidden = false;
    if (sampleResultsView) sampleResultsView.hidden = true;
    if (modalDialog) modalDialog.classList.remove('is-wide');
    if (modal) modal.setAttribute('aria-labelledby', 'summaryTitle');
  }

  function showResultsView() {
    renderSampleRecommendations();
    if (resultsBriefMeta && lastSubmittedBrief) {
      resultsBriefMeta.textContent =
        'Previewing layout for: ' +
        lastSubmittedBrief.recipient +
        ' · ' +
        lastSubmittedBrief.occasion +
        ' · ' +
        lastSubmittedBrief.budget;
    }
    if (briefFormView) briefFormView.hidden = true;
    if (briefSummaryView) briefSummaryView.hidden = true;
    if (sampleResultsView) sampleResultsView.hidden = false;
    if (modalDialog) {
      modalDialog.classList.add('is-wide');
      modalDialog.scrollTop = 0;
    }
    if (modal) modal.setAttribute('aria-labelledby', 'resultsTitle');
  }

  function setBackgroundInert(isInert) {
    if (isInert) {
      previousInertStates = [];
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === modal || el.tagName === 'SCRIPT') return;
        previousInertStates.push({ element: el, inert: Boolean(el.inert) });
        el.inert = true;
      });
    } else {
      previousInertStates.forEach(function (entry) {
        entry.element.inert = entry.inert;
      });
      previousInertStates = [];
    }
  }

  const FOCUSABLE_SELECTOR = [
    'a[href]',
    'area[href]',
    'button:not(:disabled)',
    'input:not(:disabled):not([type="hidden"])',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
    'iframe',
    'summary',
    '[contenteditable]:not([contenteditable="false"])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  function isElementVisible(element) {
    if (element.closest('[hidden], [inert]')) return false;
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return element.getClientRects().length > 0;
  }

  function getFocusableElements(container) {
    if (!container) return [];
    const candidates = Array.prototype.filter.call(
      container.querySelectorAll(FOCUSABLE_SELECTOR),
      function (element) {
        if (element.matches(':disabled') || element.tabIndex < 0) return false;
        return isElementVisible(element);
      }
    );

    // Match native tab order for radio groups (only the checked radio, or first if none checked)
    const radioGroups = new Map();
    candidates.forEach(function (element) {
      if (element.tagName === 'INPUT' && element.type === 'radio' && element.name) {
        if (!radioGroups.has(element.name)) {
          radioGroups.set(element.name, []);
        }
        radioGroups.get(element.name).push(element);
      }
    });

    const activeRadios = new Set();
    radioGroups.forEach(function (group) {
      const checked = group.find(function (radio) {
        return radio.checked;
      });
      activeRadios.add(checked || group[0]);
    });

    return candidates.filter(function (element) {
      if (element.tagName === 'INPUT' && element.type === 'radio' && element.name) {
        return activeRadios.has(element);
      }
      return true;
    });
  }

  function handleModalKeydown(event) {
    if (!modal || modal.hidden) return;

    if (event.key === 'Escape') {
      closeModal();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = getFocusableElements(modal);
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const activeElement = document.activeElement;
    const focusIsInside = modal.contains(activeElement);

    if (event.shiftKey) {
      if (!focusIsInside || activeElement === first || activeElement === modal) {
        event.preventDefault();
        last.focus();
      }
    } else if (!focusIsInside || activeElement === last || activeElement === modal) {
      event.preventDefault();
      first.focus();
    }
  }

  function openModal(presetOccasion) {
    if (!modal) return;
    if (closeTimeoutId !== null) {
      window.clearTimeout(closeTimeoutId);
      closeTimeoutId = null;
    }

    const activeElement = document.activeElement;
    if (mobileNav && mobileNav.contains(activeElement) && menuToggle) {
      lastFocusedElement = menuToggle;
    } else {
      lastFocusedElement = activeElement;
    }

    setMobileMenuOpen(false);

    if (formError) {
      formError.hidden = true;
      formError.textContent = '';
    }

    if (presetOccasion && occasionSelect) {
      occasionSelect.value = presetOccasion;
    }

    showFormView();
    modal.hidden = false;
    setBackgroundInert(true);
    document.body.classList.add('modal-open');
    document.removeEventListener('keydown', handleModalKeydown);
    document.addEventListener('keydown', handleModalKeydown);

    // Trigger transition on the next animation frame
    window.requestAnimationFrame(function () {
      modal.classList.add('is-open');
      if (recipientSelect && !recipientSelect.value) {
        recipientSelect.focus();
      } else if (occasionSelect && !occasionSelect.value) {
        occasionSelect.focus();
      } else if (interestsInput) {
        interestsInput.focus();
      }
    });
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    document.removeEventListener('keydown', handleModalKeydown);
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    setBackgroundInert(false);

    closeTimeoutId = window.setTimeout(function () {
      closeTimeoutId = null;
      modal.hidden = true;
      if (lastFocusedElement && lastFocusedElement.isConnected && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
    }, 260);
  }

  openFinderTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      const presetOccasion = trigger.getAttribute('data-occasion') || '';
      openModal(presetOccasion);
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }

  if (modal) {
    modal.addEventListener('click', function (event) {
      if (event.target === modal) {
        closeModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Brief form validation & honest preview state (no fake AI recommendations)
     ------------------------------------------------------------------------ */
  if (briefForm) {
    briefForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const recipient = recipientSelect ? recipientSelect.value.trim() : '';
      const occasion = occasionSelect ? occasionSelect.value.trim() : '';
      const checkedBudget = briefForm.querySelector('input[name="budget"]:checked');
      const budget = checkedBudget ? checkedBudget.value : 'Flexible';
      const interests = interestsInput ? interestsInput.value.trim() : '';

      if (!recipient) {
        showError('Please choose who the gift is for.');
        if (recipientSelect) recipientSelect.focus();
        return;
      }

      if (!occasion) {
        showError('Please select an occasion.');
        if (occasionSelect) occasionSelect.focus();
        return;
      }

      if (interests.length < 4) {
        showError('Share a short detail about their interests or style to preview your brief.');
        if (interestsInput) interestsInput.focus();
        return;
      }

      if (formError) {
        formError.hidden = true;
        formError.textContent = '';
      }

      lastSubmittedBrief = { recipient, occasion, budget, interests };
      showSummaryView(lastSubmittedBrief);
      if (summaryTitle) summaryTitle.focus();
    });
  }

  function showError(message) {
    if (!formError) return;
    formError.textContent = message;
    formError.hidden = false;
  }

  if (viewResultsBtn) {
    viewResultsBtn.addEventListener('click', function () {
      showResultsView();
      if (resultsTitle) resultsTitle.focus();
    });
  }

  if (backToBriefBtn) {
    backToBriefBtn.addEventListener('click', function () {
      if (!lastSubmittedBrief) {
        showFormView();
        if (recipientSelect) recipientSelect.focus();
        return;
      }
      showSummaryView(lastSubmittedBrief);
      if (viewResultsBtn) viewResultsBtn.focus();
    });
  }

  if (editFromResultsBtn) {
    editFromResultsBtn.addEventListener('click', function () {
      showFormView();
      if (interestsInput) interestsInput.focus();
    });
  }

  if (editBriefBtn) {
    editBriefBtn.addEventListener('click', function () {
      showFormView();
      if (interestsInput) interestsInput.focus();
    });
  }

  if (copyBriefBtn) {
    copyBriefBtn.addEventListener('click', function () {
      if (!lastSubmittedBrief) return;
      const summaryText = [
        'Gift Genie Brief',
        'Recipient: ' + lastSubmittedBrief.recipient,
        'Occasion: ' + lastSubmittedBrief.occasion,
        'Budget: ' + lastSubmittedBrief.budget,
        'Interests & Details: ' + lastSubmittedBrief.interests
      ].join('\n');

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(summaryText).then(
          function () {
            displayCopyFeedback('Brief copied to your clipboard.');
          },
          function () {
            displayCopyFeedback('Could not copy automatically. Please select and copy the summary above.');
          }
        );
      } else {
        displayCopyFeedback('Clipboard access is unavailable in this browser. Please select and copy manually.');
      }
    });
  }

  function displayCopyFeedback(message) {
    if (!copyFeedback) return;
    copyFeedback.textContent = message;
    copyFeedback.hidden = false;
  }
})();
