/**
 * KOI Thé Self-Service Ordering Kiosk — Interactive Prototype Controller
 * Manages state, navigation, customization modal, cart math, simulated QR pairing,
 * simulated payment, and Golden Bubble Pearls reward celebration.
 */

(() => {
  const DATA = window.KOI_DATA;
  const QR = window.KoiQrSessionManager;
  const BGM = window.KoiBgm || {
    tryPlay() {},
    isMuted: () => true,
    setMuted: () => true,
    toggle: () => true
  };
  const SFX = window.KoiSfx || {
    toggle: () => false,
    isEnabled: () => false,
    tap() {},
    pop() {},
    unpop() {},
    numpad() {},
    moodSelect() {},
    addToCart() {},
    remove() {},
    error() {},
    qrScan() {},
    bearConnected() {},
    paymentStart() {},
    paymentSuccess() {},
    pearlClaim() {}
  };

  // =========================================================================
  // APPLICATION STATE
  // =========================================================================
  const state = {
    currentScreen: 'welcome', // 'welcome' | 'mood' | 'menu' | 'cart' | 'payment' | 'success'
    loyaltyConnected: false,
    loyaltyProfile: null,
    selectedMoodId: null,
    activeCategory: 'all',
    cart: [],
    selectedPaymentMethodId: 'qris',
    lastCompletedOrder: null,
    customizer: {
      drinkId: null,
      editCartItemId: null,
      sizeId: 'regular',
      sugarId: '50%',
      iceId: 'regular-ice',
      toppingIds: [],
      qty: 1
    }
  };

  let toastTimer = null;
  let qrAutoProceedTimer = null;
  let paymentTimers = [];
  let waveLoopTimer = null;
  let waveCleanupTimer = null;
  let waveStepIndex = 0;

  // Ping-pong sequence: 1 → 2 → 3 → 4 → 5 → 4 → 3 → 2 → (loops back to 1 → 2 → 3 → 4 → 5...)
  const WAVE_SEQUENCE = [1, 2, 3, 4, 5, 4, 3, 2];

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const el = {
    shell: document.getElementById('kiosk-shell'),
    announcer: document.getElementById('kiosk-announcer'),
    toast: document.getElementById('kiosk-toast'),
    toastIcon: document.getElementById('kiosk-toast-icon'),
    toastText: document.getElementById('kiosk-toast-text'),

    screens: {
      welcome: document.getElementById('screen-welcome'),
      mood: document.getElementById('screen-mood'),
      menu: document.getElementById('screen-menu'),
      cart: document.getElementById('screen-cart'),
      payment: document.getElementById('screen-payment'),
      success: document.getElementById('screen-success')
    },

    // Screen 01
    baristaWaveStage: document.getElementById('barista-wave-stage'),
    tabConnectQr: document.getElementById('tab-connect-qr'),
    tabConnectPhone: document.getElementById('tab-connect-phone'),
    panelConnectQr: document.getElementById('panel-connect-qr'),
    panelConnectPhone: document.getElementById('panel-connect-phone'),
    phoneInputShell: document.getElementById('phone-input-shell'),
    inputMemberPhone: document.getElementById('input-member-phone'),
    btnPhoneClearInline: document.getElementById('btn-phone-clear-inline'),
    phoneInputError: document.getElementById('phone-input-error'),
    kioskNumpad: document.getElementById('kiosk-numpad'),
    qrMatrixContainer: document.getElementById('qr-matrix-container'),
    qrSessionTag: document.getElementById('qr-session-tag'),
    btnQrScanBox: document.getElementById('btn-qr-scan-box'),
    btnSimulateScan: document.getElementById('btn-simulate-scan'),
    btnContinueGuest: document.getElementById('btn-continue-guest'),
    qrOverlay: document.getElementById('qr-connect-overlay'),
    qrOverlayTitle: document.getElementById('qr-overlay-title'),
    connectLoading: document.getElementById('connect-state-loading'),
    connectSuccess: document.getElementById('connect-state-success'),
    connectBearImg: document.getElementById('connect-bear-img'),
    connectWelcomeName: document.getElementById('connect-welcome-name'),
    connectMemberMeta: document.getElementById('connect-member-meta'),
    connectPearlCount: document.getElementById('connect-pearl-count'),
    btnProceedMood: document.getElementById('btn-proceed-mood'),

    // Screen 02
    moodBearChip: document.getElementById('mood-bear-chip'),
    moodBearName: document.getElementById('mood-bear-name'),
    moodBearPearls: document.getElementById('mood-bear-pearls'),
    moodCompanionImg: document.getElementById('mood-companion-img'),
    moodDialogueTag: document.getElementById('mood-dialogue-tag'),
    moodQuestion: document.getElementById('mood-question'),
    moodSubcopy: document.getElementById('mood-subcopy'),
    moodSelectorView: document.getElementById('mood-selector-view'),
    moodGrid: document.getElementById('mood-grid'),
    moodResultsView: document.getElementById('mood-results-view'),
    btnChangeMood: document.getElementById('btn-change-mood'),
    selectedMoodPill: document.getElementById('selected-mood-pill'),
    moodQuickStrip: document.getElementById('mood-quick-strip'),
    recommendationList: document.getElementById('recommendation-list'),
    btnMoodExploreMenu: document.getElementById('btn-mood-explore-menu'),
    btnSkipToOrder: document.getElementById('btn-skip-to-order'),
    btnSkipToOrderBottom: document.getElementById('btn-skip-to-order-bottom'),
    btnMoodViewCart: document.getElementById('btn-mood-view-cart'),
    moodCartCount: document.getElementById('mood-cart-count'),
    moodCartTotal: document.getElementById('mood-cart-total'),

    // Screen 03
    menuBearIndicator: document.getElementById('menu-bear-indicator'),
    menuTopbarCart: document.getElementById('menu-topbar-cart'),
    menuTopbarCartCount: document.getElementById('menu-topbar-cart-count'),
    menuCompanionStrip: document.getElementById('menu-companion-strip'),
    categoryTabs: document.getElementById('category-tabs'),
    menuCategoryHeading: document.getElementById('menu-category-heading'),
    menuCountBadge: document.getElementById('menu-count-badge'),
    drinkGrid: document.getElementById('drink-grid'),
    btnMenuOpenCart: document.getElementById('btn-menu-open-cart'),
    menuCartCount: document.getElementById('menu-cart-count'),
    menuCartTitle: document.getElementById('menu-cart-title'),
    menuCartSub: document.getElementById('menu-cart-sub'),
    menuCartTotal: document.getElementById('menu-cart-total'),
    menuCartCta: document.getElementById('menu-cart-cta'),

    // Screen 04 (<dialog>)
    dialog: document.getElementById('customization-dialog'),
    btnCloseDialog: document.getElementById('btn-close-dialog'),
    customDrinkThumbBg: document.getElementById('custom-drink-thumb-bg'),
    customDrinkImg: document.getElementById('custom-drink-img'),
    customDrinkTag: document.getElementById('custom-drink-tag'),
    customDrinkName: document.getElementById('custom-drink-name'),
    customDrinkDesc: document.getElementById('custom-drink-desc'),
    customBasePrice: document.getElementById('custom-base-price'),
    customSizeOptions: document.getElementById('custom-size-options'),
    customSugarOptions: document.getElementById('custom-sugar-options'),
    customIceOptions: document.getElementById('custom-ice-options'),
    customToppingOptions: document.getElementById('custom-topping-options'),
    btnCustomQtyDec: document.getElementById('btn-custom-qty-dec'),
    btnCustomQtyInc: document.getElementById('btn-custom-qty-inc'),
    customQtyValue: document.getElementById('custom-qty-value'),
    btnCustomSubmit: document.getElementById('btn-custom-submit'),
    customSubmitLabel: document.getElementById('custom-submit-label'),
    customSubmitPrice: document.getElementById('custom-submit-price'),

    // Screen 05
    btnCartBack: document.getElementById('btn-cart-back'),
    cartBearIndicator: document.getElementById('cart-bear-indicator'),
    cartEmptyState: document.getElementById('cart-empty-state'),
    btnEmptyBrowse: document.getElementById('btn-empty-browse'),
    cartItemsList: document.getElementById('cart-items-list'),
    cartLoyaltyPreview: document.getElementById('cart-loyalty-preview'),
    cartLoyaltyTitle: document.getElementById('cart-loyalty-title'),
    cartLoyaltySub: document.getElementById('cart-loyalty-sub'),
    cartSummaryCard: document.getElementById('cart-summary-card'),
    cartSummaryItemsLabel: document.getElementById('cart-summary-items-label'),
    cartSummarySubtotal: document.getElementById('cart-summary-subtotal'),
    cartSummaryTotal: document.getElementById('cart-summary-total'),
    btnAddMoreDrinks: document.getElementById('btn-add-more-drinks'),
    btnCartCheckout: document.getElementById('btn-cart-checkout'),

    // Screen 06
    btnPaymentBack: document.getElementById('btn-payment-back'),
    paymentTotalAmount: document.getElementById('payment-total-amount'),
    paymentRewardPearls: document.getElementById('payment-reward-pearls'),
    paymentItemsPreview: document.getElementById('payment-items-preview'),
    paymentMethodGrid: document.getElementById('payment-method-grid'),
    paymentHintText: document.getElementById('payment-hint-text'),
    btnPayNow: document.getElementById('btn-pay-now'),
    btnPayNowLabel: document.getElementById('btn-pay-now-label'),
    paymentOverlay: document.getElementById('payment-processing-overlay'),
    processingBearImg: document.getElementById('processing-bear-img'),
    processingMethodTag: document.getElementById('processing-method-tag'),
    payProcTitle: document.getElementById('pay-proc-title'),
    payProcDesc: document.getElementById('pay-proc-desc'),

    // Screen 07
    celebrationBubbles: document.getElementById('celebration-bubbles'),
    successEarnedHeadline: document.getElementById('success-earned-headline'),
    successEarnedBadge: document.getElementById('success-earned-badge'),
    successBearImg: document.getElementById('success-bear-img'),
    successLoyaltyCard: document.getElementById('success-loyalty-card'),
    successOrderNumber: document.getElementById('success-order-number'),
    successPaymentMethod: document.getElementById('success-payment-method'),
    successItemCount: document.getElementById('success-item-count'),
    successTotalPaid: document.getElementById('success-total-paid'),
    btnStartNewOrder: document.getElementById('btn-start-new-order')
  };

  // =========================================================================
  // SVG ICONS (Mood Illustrations & Payment Method Icons)
  // =========================================================================
  const MOOD_ICONS = {
    happy: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="18" fill="#FFD166" stroke="#5C3926" stroke-width="3"/>
      <path d="M32 6V11M32 53V58M6 32H11M53 32H58M13.6 13.6L17.2 17.2M46.8 46.8L50.4 50.4M50.4 13.6L46.8 17.2M17.2 46.8L13.6 50.4" stroke="#F5A623" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="26" cy="29" r="2.4" fill="#5C3926"/>
      <circle cx="38" cy="29" r="2.4" fill="#5C3926"/>
      <path d="M25 36.5C27.2 40 36.8 40 39 36.5" stroke="#5C3926" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
    sad: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M18 42H46C51.5 42 56 37.8 56 32.5C56 27.6 52.1 23.6 47.2 23.2C45.3 16.7 39.3 12 32.2 12C23.8 12 17 18.6 16.7 26.8C12.3 27.6 9 31.3 9 35.8C9 39.3 13 42 18 42Z" fill="#E9C9A5" stroke="#5C3926" stroke-width="3" stroke-linejoin="round"/>
      <path d="M24 49C24 47 26 45 26 45C26 45 28 47 28 49C28 50.3 27.1 51.3 26 51.3C24.9 51.3 24 50.3 24 49Z" fill="#B77B46"/>
      <path d="M36 51C36 49 38 47 38 47C38 47 40 49 40 51C40 52.3 39.1 53.3 38 53.3C36.9 53.3 36 52.3 36 51Z" fill="#B77B46"/>
      <path d="M27 33C29 30.5 35 30.5 37 33" stroke="#5C3926" stroke-width="2.8" stroke-linecap="round"/>
    </svg>`,
    tired: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M44 39.5C34.5 39.5 26.8 31.8 26.8 22.3C26.8 18.2 28.2 14.4 30.6 11.4C20.5 12.6 12.8 21.2 12.8 31.6C12.8 42.8 21.9 52 33.2 52C42.1 52 49.7 46.2 52.4 38.2C49.8 39 47 39.5 44 39.5Z" fill="#F5C77E" stroke="#5C3926" stroke-width="3" stroke-linejoin="round"/>
      <path d="M38 14H46L39 22H47" stroke="#B77B46" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M49 24H55L50 30H56" stroke="#B77B46" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
    energetic: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M35 8L16 35H31L27 56L48 28H33L35 8Z" fill="#F5A623" stroke="#5C3926" stroke-width="3" stroke-linejoin="round"/>
      <path d="M51 12L53 16L57 18L53 20L51 24L49 20L45 18L49 16L51 12Z" fill="#F5A623"/>
      <circle cx="14" cy="20" r="3" fill="#B77B46"/>
    </svg>`,
    stressed: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M50 14C30 14 16 25 14 48C37 46 50 34 50 14Z" fill="#B6D39A" stroke="#5C3926" stroke-width="3" stroke-linejoin="round"/>
      <path d="M14 48C23 39 34 30 45 21" stroke="#5C3926" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M20 20C22 16 26 15 29 17" stroke="#85A967" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="46" cy="44" r="3.5" fill="#F5A623"/>
    </svg>`,
    'just-because': `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 52C32 52 12 39.5 12 24.8C12 18.2 17 13 23.2 13C27 13 30.3 15 32 18C33.7 15 37 13 40.8 13C47 13 52 18.2 52 24.8C52 39.5 32 52 32 52Z" fill="#F8B464" stroke="#5C3926" stroke-width="3" stroke-linejoin="round"/>
      <path d="M24 23C24 20.5 26 19 28 19" stroke="#FFFDF8" stroke-width="3" stroke-linecap="round"/>
      <path d="M52 10L53.5 13.5L57 15L53.5 16.5L52 20L50.5 16.5L47 15L50.5 13.5L52 10Z" fill="#F5A623"/>
    </svg>`
  };

  const PAYMENT_ICONS = {
    qris: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="5" y="5" width="11" height="11" rx="2.5" stroke="currentColor" stroke-width="2.6"/>
      <rect x="8.5" y="8.5" width="4" height="4" rx="1" fill="currentColor"/>
      <rect x="24" y="5" width="11" height="11" rx="2.5" stroke="currentColor" stroke-width="2.6"/>
      <rect x="27.5" y="8.5" width="4" height="4" rx="1" fill="currentColor"/>
      <rect x="5" y="24" width="11" height="11" rx="2.5" stroke="currentColor" stroke-width="2.6"/>
      <rect x="8.5" y="27.5" width="4" height="4" rx="1" fill="currentColor"/>
      <path d="M24 24H29V29H24V24ZM31 24H35V28H31V24ZM24 31H28V35H24V31ZM31 31H35V35H31V31Z" fill="currentColor"/>
    </svg>`,
    ewallet: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="5" y="9" width="30" height="22" rx="5" stroke="currentColor" stroke-width="2.6"/>
      <path d="M25 17H35V23H25C23.3 23 22 21.7 22 20C22 18.3 23.3 17 25 17Z" stroke="currentColor" stroke-width="2.4"/>
      <circle cx="26" cy="20" r="1.5" fill="currentColor"/>
    </svg>`,
    card: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="4" y="9" width="32" height="22" rx="4.5" stroke="currentColor" stroke-width="2.6"/>
      <path d="M4 16H36" stroke="currentColor" stroke-width="2.6"/>
      <rect x="9" y="22" width="8" height="4" rx="1.2" fill="currentColor"/>
      <path d="M23 24H31" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,
    'koi-pay': `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="14" stroke="currentColor" stroke-width="2.6"/>
      <circle cx="14" cy="14" r="3" stroke="currentColor" stroke-width="2.2"/>
      <circle cx="26" cy="14" r="3" stroke="currentColor" stroke-width="2.2"/>
      <circle cx="17" cy="20" r="1.6" fill="currentColor"/>
      <circle cx="23" cy="20" r="1.6" fill="currentColor"/>
      <path d="M17.5 24.5C19 26 21 26 22.5 24.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`
  };

  // =========================================================================
  // UTILITY HELPERS
  // =========================================================================
  function announce(message) {
    if (!el.announcer) return;
    el.announcer.textContent = '';
    window.requestAnimationFrame(() => {
      el.announcer.textContent = message;
    });
  }

  function showToast(message, icon = '✨') {
    window.clearTimeout(toastTimer);
    el.toastIcon.textContent = icon;
    el.toastText.textContent = message;
    el.toast.hidden = false;
    window.requestAnimationFrame(() => {
      el.toast.classList.add('is-visible');
    });
    toastTimer = window.setTimeout(() => {
      el.toast.classList.remove('is-visible');
      window.setTimeout(() => {
        el.toast.hidden = true;
      }, 280);
    }, 2400);
  }

  function computeCustomUnitPrice(drink, sizeId, toppingIds) {
    const size = DATA.getSizeById(sizeId);
    const toppingsSum = toppingIds.reduce((acc, tid) => {
      const t = DATA.getToppingById(tid);
      return acc + (t ? t.price : 0);
    }, 0);
    return drink.price + size.priceAdd + toppingsSum;
  }

  function getCartTotals() {
    let totalQty = 0;
    let totalPrice = 0;
    state.cart.forEach(item => {
      totalQty += item.qty;
      totalPrice += item.unitPrice * item.qty;
    });
    return { totalQty, totalPrice };
  }

  function buildConfigKey(drinkId, sizeId, sugarId, iceId, toppingIds) {
    const sortedToppings = [...toppingIds].sort().join(',');
    return `${drinkId}|${sizeId}|${sugarId}|${iceId}|${sortedToppings}`;
  }

  function formatItemSummaryLine(item) {
    const size = DATA.getSizeById(item.sizeId).label;
    const ice = DATA.getIceById(item.iceId).label;
    return `${size} • ${item.sugarId} Sugar • ${ice}`;
  }

  // =========================================================================
  // SCREEN NAVIGATION
  // =========================================================================
  function navigateTo(screenName) {
    if (!el.screens[screenName]) return;

    Object.entries(el.screens).forEach(([name, node]) => {
      if (name === screenName) {
        node.hidden = false;
        window.requestAnimationFrame(() => {
          node.classList.add('is-active');
        });
        const scroller = node.querySelector('.screen-scroll');
        if (scroller) scroller.scrollTop = 0;
      } else {
        node.classList.remove('is-active');
        node.hidden = true;
      }
    });

    state.currentScreen = screenName;
    el.shell.dataset.screen = screenName;

    // Refresh screen-specific views on enter
    if (screenName === 'welcome') {
      startBaristaWaveAnimation();
    } else {
      stopBaristaWaveAnimation();
    }
    if (screenName === 'mood') renderMoodScreen();
    if (screenName === 'menu') renderMenuScreen();
    if (screenName === 'cart') renderCartScreen();
    if (screenName === 'payment') renderPaymentScreen();
    if (screenName === 'success') renderSuccessScreen();

    announce(`Navigated to ${screenName} screen`);
  }

  // =========================================================================
  // SCREEN 01 — WELCOME, WAVING MASCOT LOOP & QR CONNECTION FLOW
  // =========================================================================
  function startBaristaWaveAnimation() {
    stopBaristaWaveAnimation();
    if (!el.baristaWaveStage) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frames = Array.from(el.baristaWaveStage.querySelectorAll('[data-wave-frame]'));
    if (frames.length === 0) return;

    const getFrameNode = num => frames.find(f => Number(f.dataset.waveFrame) === num);

    // Ensure clean initial frame state
    waveStepIndex = 0;
    frames.forEach(f => {
      f.classList.remove('is-active', 'is-leaving');
    });
    const first = getFrameNode(WAVE_SEQUENCE[0]);
    if (first) first.classList.add('is-active');

    if (prefersReduced) return;

    const advanceWave = () => {
      if (state.currentScreen !== 'welcome') return;

      const prevFrameNum = WAVE_SEQUENCE[waveStepIndex];
      waveStepIndex = (waveStepIndex + 1) % WAVE_SEQUENCE.length;
      const nextFrameNum = WAVE_SEQUENCE[waveStepIndex];

      const prevNode = getFrameNode(prevFrameNum);
      const nextNode = getFrameNode(nextFrameNum);

      // Clear any older frames outside this transition pair
      frames.forEach(f => {
        if (f !== prevNode && f !== nextNode) {
          f.classList.remove('is-active', 'is-leaving');
        }
      });

      // Soft overlapping cross-fade: incoming frame fades in smoothly on top
      // while previous frame holds briefly then gently dissolves underneath
      if (prevNode) {
        prevNode.classList.remove('is-active');
        prevNode.classList.add('is-leaving');
      }

      if (nextNode) {
        nextNode.classList.remove('is-leaving');
        void nextNode.offsetWidth;
        nextNode.classList.add('is-active');
      }

      window.clearTimeout(waveCleanupTimer);
      waveCleanupTimer = window.setTimeout(() => {
        if (prevNode && prevNode !== nextNode) {
          prevNode.classList.remove('is-leaving');
        }
      }, 290);

      // Relaxed, unhurried waving tempo with a soft natural pause at endpoints (1 & 5)
      const isEndpoint = nextFrameNum === 1 || nextFrameNum === 5;
      const delay = isEndpoint ? 420 : 280;
      waveLoopTimer = window.setTimeout(advanceWave, delay);
    };

    waveLoopTimer = window.setTimeout(advanceWave, 420);
  }

  function stopBaristaWaveAnimation() {
    window.clearTimeout(waveLoopTimer);
    window.clearTimeout(waveCleanupTimer);
    waveLoopTimer = null;
    waveCleanupTimer = null;
  }

  function switchConnectTab(mode) {
    const isPhone = mode === 'phone';
    el.tabConnectQr.classList.toggle('is-active', !isPhone);
    el.tabConnectQr.setAttribute('aria-selected', String(!isPhone));
    el.tabConnectPhone.classList.toggle('is-active', isPhone);
    el.tabConnectPhone.setAttribute('aria-selected', String(isPhone));

    el.panelConnectQr.hidden = isPhone;
    el.panelConnectPhone.hidden = !isPhone;
    clearPhoneError();

    if (isPhone && el.inputMemberPhone) {
      el.inputMemberPhone.focus();
    }
  }

  function extractPhoneDigits(raw) {
    return String(raw || '').replace(/\D/g, '').slice(0, 14);
  }

  function formatPhoneDisplay(digits) {
    if (!digits) return '';
    // Group digits cleanly for readability (e.g., 812-3456-7890 or 0812-3456-7890)
    const first = digits.startsWith('0') ? 4 : 3;
    const p1 = digits.slice(0, first);
    const p2 = digits.slice(first, first + 4);
    const p3 = digits.slice(first + 4, first + 8);
    const p4 = digits.slice(first + 8);
    return [p1, p2, p3, p4].filter(Boolean).join('-');
  }

  function clearPhoneError() {
    if (el.phoneInputShell) el.phoneInputShell.classList.remove('is-error');
    if (el.phoneInputError) {
      el.phoneInputError.hidden = true;
      el.phoneInputError.textContent = '';
    }
  }

  function showPhoneError(msg) {
    if (el.phoneInputError) {
      el.phoneInputError.textContent = msg;
      el.phoneInputError.hidden = false;
    }
    if (el.phoneInputShell) {
      el.phoneInputShell.classList.remove('is-error');
      void el.phoneInputShell.offsetWidth;
      el.phoneInputShell.classList.add('is-error');
    }
  }

  function setPhoneInputDigits(rawDigits) {
    const digits = extractPhoneDigits(rawDigits);
    el.inputMemberPhone.value = formatPhoneDisplay(digits);
    el.btnPhoneClearInline.hidden = digits.length === 0;
    clearPhoneError();
  }

  function initWelcomeScreen() {
    const session = QR.createSession();
    el.qrSessionTag.textContent = `UPH Gedung B • Kiosk #${session.sessionId}`;
    el.qrMatrixContainer.innerHTML = QR.buildQrSvg(session.sessionId);
    el.qrOverlay.hidden = true;
    el.connectLoading.hidden = false;
    el.connectSuccess.hidden = true;
    setPhoneInputDigits('');
    switchConnectTab('qr');
    startBaristaWaveAnimation();
  }

  function showConnectedSuccessOverlay(profile) {
    state.loyaltyConnected = true;
    state.loyaltyProfile = { ...profile };

    // Populate "Bear connected!" celebration overlay with emphasized member name
    el.connectBearImg.src = profile.bearAvatar;
    el.connectWelcomeName.textContent = `${profile.memberName}!`;
    const viaNote = profile.connectionMethod === 'phone' && profile.phoneNumber
      ? `<br><span style="font-size:0.86em;opacity:0.85;">Connected via ${profile.phoneNumber}</span>`
      : '';
    el.connectMemberMeta.innerHTML =
      `<strong>${profile.bearName}</strong> is here with you! Let’s pick a drink together.${viaNote}`;
    el.connectPearlCount.textContent = `${profile.pearls} Golden Bubble Pearls`;

    el.connectLoading.hidden = true;
    el.connectSuccess.hidden = false;
    SFX.bearConnected();
    announce(`Bear connected! Welcome back, ${profile.memberName}. ${profile.bearName} is here with you.`);

    // Smoothly auto-advance if the user waits, or let them tap the button immediately
    qrAutoProceedTimer = window.setTimeout(() => {
      proceedToMoodAfterConnect();
    }, 2800);
  }

  async function handleSimulateQrScan() {
    SFX.qrScan();
    window.clearTimeout(qrAutoProceedTimer);
    if (el.qrOverlayTitle) el.qrOverlayTitle.textContent = 'Connecting to KOI Thé App...';
    el.qrOverlay.hidden = false;
    el.connectLoading.hidden = false;
    el.connectSuccess.hidden = true;

    const profile = await QR.simulateAppScan();
    showConnectedSuccessOverlay(profile);
  }

  async function handlePhoneConnectSubmit(event) {
    event.preventDefault();
    const digits = extractPhoneDigits(el.inputMemberPhone.value);
    if (digits.length < 9) {
      SFX.error();
      showPhoneError('Please enter a valid phone number (at least 9 digits).');
      el.inputMemberPhone.focus();
      return;
    }

    SFX.qrScan();
    const normalized = digits.startsWith('0') ? digits.slice(1) : digits;
    const formattedFull = `+62 ${formatPhoneDisplay(normalized)}`;

    window.clearTimeout(qrAutoProceedTimer);
    if (el.qrOverlayTitle) el.qrOverlayTitle.textContent = 'Finding your KOI Thé account...';
    el.qrOverlay.hidden = false;
    el.connectLoading.hidden = false;
    el.connectSuccess.hidden = true;

    const profile = await QR.simulatePhoneConnect(formattedFull);
    showConnectedSuccessOverlay(profile);
  }

  function proceedToMoodAfterConnect() {
    window.clearTimeout(qrAutoProceedTimer);
    el.qrOverlay.hidden = true;
    state.selectedMoodId = null;
    navigateTo('mood');
  }

  function handleContinueGuest() {
    window.clearTimeout(qrAutoProceedTimer);
    state.loyaltyConnected = false;
    state.loyaltyProfile = null;
    state.selectedMoodId = null;
    navigateTo('menu');
  }

  // =========================================================================
  // SCREEN 02 — MOOD-BASED DRINK RECOMMENDATION
  // =========================================================================
  function renderMoodScreen() {
    const bearName = state.loyaltyProfile ? state.loyaltyProfile.bearName : 'KOI Bear';
    const bearAvatar = state.loyaltyProfile
      ? state.loyaltyProfile.bearAvatar
      : 'assets/image/bear-teen-tight.png';

    el.moodCompanionImg.src = bearAvatar;
    el.moodBearChip.querySelector('.bear-chip-avatar').src = bearAvatar;
    el.moodBearName.textContent = bearName;
    el.moodBearPearls.textContent = state.loyaltyProfile ? state.loyaltyProfile.pearls : 'Guest';

    renderMoodGrid();
    renderMoodViewState();
    updateMoodCartBar();
  }

  function renderMoodGrid() {
    el.moodGrid.innerHTML = DATA.MOODS.map(mood => `
      <button type="button" class="mood-card" data-mood-id="${mood.id}" role="listitem">
        <span class="mood-icon-badge" style="--mood-tint: ${mood.color}">
          ${MOOD_ICONS[mood.id] || ''}
        </span>
        <h2 class="mood-card-title">${mood.label}</h2>
        <p class="mood-card-tagline">${mood.tagline}</p>
      </button>
    `).join('');
  }

  function renderMoodViewState() {
    const bearName = state.loyaltyProfile ? state.loyaltyProfile.bearName : 'KOI Bear';

    if (!state.selectedMoodId) {
      el.moodDialogueTag.textContent = `${bearName} asks`;
      el.moodQuestion.textContent = 'How are you feeling today?';
      if (state.loyaltyProfile) {
        el.moodSubcopy.innerHTML = `Hi <strong class="member-name-highlight">${state.loyaltyProfile.memberName}</strong>! Tap a mood below and I’ll pick the perfect KOI Thé drinks for you!`;
      } else {
        el.moodSubcopy.textContent = 'Tap a mood below and I’ll pick the perfect KOI Thé drinks for you!';
      }
      el.moodSelectorView.hidden = false;
      el.moodResultsView.hidden = true;
      return;
    }

    const mood = DATA.getMoodById(state.selectedMoodId);
    if (!mood) return;

    el.moodDialogueTag.textContent = `${bearName} recommends`;
    el.moodQuestion.textContent = `“${mood.speech}”`;
    el.moodSubcopy.textContent = mood.subcopy;
    el.selectedMoodPill.textContent = `Mood: ${mood.label}`;

    el.moodSelectorView.hidden = true;
    el.moodResultsView.hidden = false;

    // Quick mood switcher strip
    el.moodQuickStrip.innerHTML = DATA.MOODS.map(m => `
      <button
        type="button"
        class="mood-quick-pill ${m.id === mood.id ? 'is-selected' : ''}"
        data-quick-mood="${m.id}"
        aria-pressed="${m.id === mood.id}"
      >
        ${m.label}
      </button>
    `).join('');

    // Render 3 recommended drinks
    const picks = mood.drinkIds.map(id => DATA.getDrinkById(id)).filter(Boolean);
    const rankLabels = ['Bear’s #1 Match', 'Great Pairing', 'Cozy Alternative'];

    el.recommendationList.innerHTML = picks.map((drink, idx) => `
      <article class="rec-card">
        <div class="rec-drink-stage" style="background: ${drink.bgTint}">
          <img src="${drink.image}" alt="${drink.name}" />
        </div>
        <div class="rec-body">
          <span class="rec-rank-tag">${rankLabels[idx] || 'Recommended'}</span>
          <h3 class="rec-title">${drink.name}</h3>
          <p class="rec-desc">${drink.description}</p>
          <div class="rec-footer">
            <span class="rec-price">${DATA.CURRENCY.format(drink.price)}</span>
            <button type="button" class="btn btn--primary btn--rec-add" data-open-drink="${drink.id}">
              Add to Order
            </button>
          </div>
        </div>
      </article>
    `).join('');
  }

  function updateMoodCartBar() {
    const { totalQty, totalPrice } = getCartTotals();
    if (totalQty > 0) {
      el.btnMoodViewCart.hidden = false;
      el.moodCartCount.textContent = totalQty;
      el.moodCartTotal.textContent = DATA.CURRENCY.format(totalPrice);
    } else {
      el.btnMoodViewCart.hidden = true;
    }
  }

  // =========================================================================
  // SCREEN 03 — MAIN MENU / ORDERING
  // =========================================================================
  function renderMenuScreen() {
    renderBearIndicators();
    renderMenuCompanionStrip();
    renderCategoryTabs();
    renderDrinkGrid();
    updateCartBadges();
  }

  function renderBearIndicators() {
    if (state.loyaltyConnected && state.loyaltyProfile) {
      const p = state.loyaltyProfile;
      el.menuBearIndicator.className = 'bear-chip bear-chip--interactive';
      el.menuBearIndicator.title = `Ask ${p.bearName} for mood recommendations`;
      el.menuBearIndicator.innerHTML = `
        <img src="${p.bearAvatar}" alt="" class="bear-chip-avatar" />
        <div class="bear-chip-meta">
          <span class="bear-chip-name">${p.bearName}</span>
          <span class="bear-chip-pearls">
            <img src="assets/image/golden-bubble-icon.png" alt="" />
            <span>${p.pearls}</span>
          </span>
        </div>
      `;

      el.cartBearIndicator.className = 'bear-chip';
      el.cartBearIndicator.innerHTML = `
        <img src="${p.bearAvatar}" alt="" class="bear-chip-avatar" />
        <span class="bear-chip-pearls">
          <img src="assets/image/golden-bubble-icon.png" alt="" />
          <span>${p.pearls}</span>
        </span>
      `;
    } else {
      el.menuBearIndicator.className = 'bear-chip bear-chip--guest bear-chip--interactive';
      el.menuBearIndicator.title = 'Connect KOI Thé Loyalty App';
      el.menuBearIndicator.innerHTML = `<span>📱 Connect App</span>`;

      el.cartBearIndicator.className = 'bear-chip bear-chip--guest';
      el.cartBearIndicator.innerHTML = `<span>Guest</span>`;
    }
  }

  function renderMenuCompanionStrip() {
    if (state.loyaltyConnected && state.loyaltyProfile) {
      const p = state.loyaltyProfile;
      const mood = state.selectedMoodId ? DATA.getMoodById(state.selectedMoodId) : null;
      const msg = mood
        ? `<strong>${p.bearName}</strong> picked drinks for your <strong>${mood.label}</strong> mood!`
        : `Not sure what to sip? Ask <strong>${p.bearName}</strong> for mood picks!`;
      el.menuCompanionStrip.innerHTML = `
        <div class="companion-strip-left">
          <img src="${p.bearAvatar}" alt="" class="companion-strip-bear" />
          <div class="companion-strip-text">${msg}</div>
        </div>
        <button type="button" class="btn--strip-action" id="btn-strip-mood">Mood Picks</button>
      `;
    } else {
      const { totalPrice } = getCartTotals();
      const pendingPearls = DATA.calculateEarnedPearls(totalPrice);
      const rewardCopy = pendingPearls > 0
        ? `earn <strong>+${pendingPearls} Pearls</strong> on this order`
        : `earn <strong>10 Pearls</strong> every Rp 10.000`;
      el.menuCompanionStrip.innerHTML = `
        <div class="companion-strip-left">
          <img src="assets/image/golden-bubble-icon.png" alt="" class="companion-strip-bear" />
          <div class="companion-strip-text">
            Connect your <strong>KOI Thé App</strong> to bring your bear &amp; ${rewardCopy}!
          </div>
        </div>
        <button type="button" class="btn--strip-action" id="btn-strip-connect">Scan QR</button>
      `;
    }
  }

  function renderCategoryTabs() {
    el.categoryTabs.innerHTML = DATA.CATEGORIES.map(cat => `
      <button
        type="button"
        role="tab"
        class="cat-tab ${cat.id === state.activeCategory ? 'is-active' : ''}"
        aria-selected="${cat.id === state.activeCategory}"
        data-category-id="${cat.id}"
      >
        ${cat.label}
      </button>
    `).join('');
  }

  function renderDrinkGrid() {
    const activeCatObj = DATA.CATEGORIES.find(c => c.id === state.activeCategory) || DATA.CATEGORIES[0];
    const filtered = state.activeCategory === 'all'
      ? DATA.DRINKS
      : DATA.DRINKS.filter(d => d.category === state.activeCategory);

    el.menuCategoryHeading.textContent = activeCatObj.label;
    el.menuCountBadge.textContent = `${filtered.length} ${filtered.length === 1 ? 'drink' : 'drinks'}`;

    el.drinkGrid.innerHTML = filtered.map(drink => `
      <article class="drink-card" data-open-drink="${drink.id}" tabindex="0" role="button" aria-label="Customize ${drink.name}, starting at ${DATA.CURRENCY.format(drink.price)}">
        <div class="drink-card-stage" style="background: ${drink.bgTint}">
          ${drink.badge ? `<span class="drink-badge">${drink.badge}</span>` : ''}
          <img src="${drink.image}" alt="${drink.name}" loading="lazy" />
        </div>
        <h2 class="drink-card-title">${drink.name}</h2>
        <p class="drink-card-desc">${drink.description}</p>
        <div class="drink-card-foot">
          <div class="drink-price-wrap">
            <span class="drink-price-from">Starts at</span>
            <span class="drink-price">${DATA.CURRENCY.format(drink.price)}</span>
          </div>
          <span class="btn-drink-add" aria-hidden="true">+ Add</span>
        </div>
      </article>
    `).join('');
  }

  function updateCartBadges() {
    const { totalQty, totalPrice } = getCartTotals();

    el.menuTopbarCartCount.textContent = totalQty;
    el.menuCartCount.textContent = totalQty;
    el.menuCartTotal.textContent = DATA.CURRENCY.format(totalPrice);

    if (totalQty > 0) {
      el.btnMenuOpenCart.classList.remove('is-empty');
      el.menuCartTitle.textContent = `${totalQty} ${totalQty === 1 ? 'Drink' : 'Drinks'} Ready`;
      el.menuCartSub.textContent = 'Tap to review or checkout';
      el.menuCartCta.textContent = 'View Cart →';
    } else {
      el.btnMenuOpenCart.classList.add('is-empty');
      el.menuCartTitle.textContent = 'Your Cup Holder';
      el.menuCartSub.textContent = 'Tap any drink to customize';
      el.menuCartCta.textContent = 'Empty';
    }

    if (!state.loyaltyConnected) {
      renderMenuCompanionStrip();
    }
    updateMoodCartBar();
  }

  // =========================================================================
  // SCREEN 04 — DRINK CUSTOMIZATION MODAL (<dialog>)
  // =========================================================================
  function openCustomizationModal(drinkId, editCartItemId = null) {
    const drink = DATA.getDrinkById(drinkId);
    if (!drink) return;

    if (editCartItemId) {
      const existing = state.cart.find(item => item.id === editCartItemId);
      if (existing) {
        state.customizer = {
          drinkId: existing.drinkId,
          editCartItemId: existing.id,
          sizeId: existing.sizeId,
          sugarId: existing.sugarId,
          iceId: existing.iceId,
          toppingIds: [...existing.toppingIds],
          qty: existing.qty
        };
      }
    } else {
      state.customizer = {
        drinkId: drink.id,
        editCartItemId: null,
        sizeId: 'regular',
        sugarId: '50%',
        iceId: 'regular-ice',
        toppingIds: [...(drink.defaultToppings || [])],
        qty: 1
      };
    }

    // Header info
    el.customDrinkThumbBg.style.background = drink.bgTint;
    el.customDrinkImg.src = drink.image;
    el.customDrinkImg.alt = drink.name;
    el.customDrinkName.textContent = drink.name;
    el.customDrinkDesc.textContent = drink.description;
    el.customBasePrice.textContent = `Base price: ${DATA.CURRENCY.format(drink.price)}`;

    if (drink.badge) {
      el.customDrinkTag.textContent = drink.badge;
      el.customDrinkTag.hidden = false;
    } else {
      el.customDrinkTag.hidden = true;
    }

    el.customSubmitLabel.textContent = editCartItemId ? 'Update Drink' : 'Add to Cart';

    renderCustomizerOptions();
    updateCustomizerPricing();

    const body = document.getElementById('customization-body');
    if (body) body.scrollTop = 0;

    if (!el.dialog.open) {
      el.dialog.showModal();
    }
  }

  function closeCustomizationModal() {
    if (el.dialog.open) {
      el.dialog.close();
    }
  }

  function renderCustomizerOptions() {
    const c = state.customizer;

    // 1. Size
    el.customSizeOptions.innerHTML = DATA.SIZES.map(s => `
      <button
        type="button"
        class="option-tile ${c.sizeId === s.id ? 'is-selected' : ''}"
        data-custom-size="${s.id}"
        aria-pressed="${c.sizeId === s.id}"
      >
        <span class="option-tile-label">${s.label}</span>
        <span class="option-tile-sub">${s.priceAdd > 0 ? '+' + DATA.CURRENCY.format(s.priceAdd) : s.badge}</span>
      </button>
    `).join('');

    // 2. Sugar
    el.customSugarOptions.innerHTML = DATA.SUGAR_LEVELS.map(sg => `
      <button
        type="button"
        class="option-tile ${c.sugarId === sg.id ? 'is-selected' : ''}"
        data-custom-sugar="${sg.id}"
        aria-pressed="${c.sugarId === sg.id}"
      >
        <span class="option-tile-label">${sg.label}</span>
        <span class="option-tile-sub">${sg.hint}</span>
      </button>
    `).join('');

    // 3. Ice
    el.customIceOptions.innerHTML = DATA.ICE_LEVELS.map(ic => `
      <button
        type="button"
        class="option-tile ${c.iceId === ic.id ? 'is-selected' : ''}"
        data-custom-ice="${ic.id}"
        aria-pressed="${c.iceId === ic.id}"
      >
        <span class="option-tile-label">${ic.label}</span>
        <span class="option-tile-sub">${ic.hint}</span>
      </button>
    `).join('');

    // 4. Toppings (Multi-select)
    el.customToppingOptions.innerHTML = DATA.TOPPINGS.map(tp => {
      const checked = c.toppingIds.includes(tp.id);
      return `
        <button
          type="button"
          class="topping-tile ${checked ? 'is-selected' : ''}"
          data-custom-topping="${tp.id}"
          aria-pressed="${checked}"
        >
          <span class="topping-info">
            <span class="topping-name">${tp.label}</span>
            <span class="topping-price">+${DATA.CURRENCY.format(tp.price)}</span>
          </span>
          <span class="topping-check" aria-hidden="true">${checked ? '✓' : ''}</span>
        </button>
      `;
    }).join('');
  }

  function updateCustomizerPricing() {
    const drink = DATA.getDrinkById(state.customizer.drinkId);
    if (!drink) return;
    const unitPrice = computeCustomUnitPrice(drink, state.customizer.sizeId, state.customizer.toppingIds);
    const lineTotal = unitPrice * state.customizer.qty;

    el.customQtyValue.textContent = state.customizer.qty;
    el.btnCustomQtyDec.disabled = state.customizer.qty <= 1;
    el.customSubmitPrice.textContent = DATA.CURRENCY.format(lineTotal);
  }

  function handleCustomizerSubmit() {
    const c = state.customizer;
    const drink = DATA.getDrinkById(c.drinkId);
    if (!drink) return;

    const unitPrice = computeCustomUnitPrice(drink, c.sizeId, c.toppingIds);
    const configKey = buildConfigKey(c.drinkId, c.sizeId, c.sugarId, c.iceId, c.toppingIds);

    if (c.editCartItemId) {
      const idx = state.cart.findIndex(item => item.id === c.editCartItemId);
      if (idx !== -1) {
        state.cart[idx] = {
          ...state.cart[idx],
          sizeId: c.sizeId,
          sugarId: c.sugarId,
          iceId: c.iceId,
          toppingIds: [...c.toppingIds],
          qty: c.qty,
          unitPrice,
          configKey
        };
      }
      showToast(`Updated ${drink.name}!`, '🧋');
    } else {
      // Merge if an identical configuration already exists
      const match = state.cart.find(item => item.configKey === configKey);
      if (match) {
        match.qty += c.qty;
      } else {
        state.cart.push({
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          drinkId: drink.id,
          sizeId: c.sizeId,
          sugarId: c.sugarId,
          iceId: c.iceId,
          toppingIds: [...c.toppingIds],
          qty: c.qty,
          unitPrice,
          configKey
        });
      }
      showToast(`Added ${c.qty}× ${drink.name} to cart!`, '🧋');
    }

    SFX.addToCart();
    closeCustomizationModal();
    updateCartBadges();

    if (state.currentScreen === 'cart') {
      renderCartScreen();
    }
  }

  // =========================================================================
  // SCREEN 05 — CART
  // =========================================================================
  function renderCartScreen() {
    renderBearIndicators();
    const { totalQty, totalPrice } = getCartTotals();

    const isEmpty = state.cart.length === 0;
    el.cartEmptyState.hidden = !isEmpty;
    el.cartItemsList.hidden = isEmpty;
    el.cartLoyaltyPreview.hidden = isEmpty;
    el.cartSummaryCard.hidden = isEmpty;
    el.btnCartCheckout.disabled = isEmpty;

    if (isEmpty) {
      el.cartItemsList.innerHTML = '';
      return;
    }

    // Loyalty preview message (10 Golden Bubble Pearls per Rp 10.000, rounded down)
    const earnedPearls = DATA.calculateEarnedPearls(totalPrice);
    if (state.loyaltyConnected && state.loyaltyProfile) {
      el.cartLoyaltyTitle.textContent = `+${earnedPearls} Golden Bubble Pearls for ${state.loyaltyProfile.bearName}!`;
      el.cartLoyaltySub.textContent = `10 pearls per Rp 10.000 • Synced to ${state.loyaltyProfile.memberName}’s account.`;
    } else {
      el.cartLoyaltyTitle.textContent = `Earn +${earnedPearls} Golden Bubble Pearls!`;
      el.cartLoyaltySub.textContent = '10 pearls per Rp 10.000 • Connect your KOI Thé App to collect them.';
    }

    el.cartItemsList.innerHTML = state.cart.map(item => {
      const drink = DATA.getDrinkById(item.drinkId);
      const size = DATA.getSizeById(item.sizeId);
      const ice = DATA.getIceById(item.iceId);
      const toppings = item.toppingIds.map(id => DATA.getToppingById(id)).filter(Boolean);
      const subtotal = item.unitPrice * item.qty;

      return `
        <article class="cart-item-card" data-cart-id="${item.id}">
          <div class="cart-item-thumb" style="background: ${drink.bgTint}">
            <img src="${drink.image}" alt="${drink.name}" />
          </div>
          <div class="cart-item-content">
            <div class="cart-item-head">
              <h2 class="cart-item-name">${drink.name}</h2>
              <span class="cart-item-subtotal">${DATA.CURRENCY.format(subtotal)}</span>
            </div>

            <div class="cart-item-tags">
              <span class="custom-tag">${size.label}</span>
              <span class="custom-tag">${item.sugarId} Sugar</span>
              <span class="custom-tag">${ice.label}</span>
              ${toppings.map(tp => `<span class="custom-tag custom-tag--topping">+ ${tp.label}</span>`).join('')}
            </div>

            <div class="cart-item-actions">
              <div class="cart-item-links">
                <button type="button" class="btn-text-edit" data-cart-edit="${item.id}">Edit</button>
                <button type="button" class="btn-text-remove" data-cart-remove="${item.id}">Remove</button>
              </div>
              <div class="qty-stepper qty-stepper--sm" aria-label="Quantity for ${drink.name}">
                <button type="button" class="qty-btn" data-cart-dec="${item.id}" aria-label="Decrease quantity">−</button>
                <span class="qty-value">${item.qty}</span>
                <button type="button" class="qty-btn" data-cart-inc="${item.id}" aria-label="Increase quantity">+</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');

    el.cartSummaryItemsLabel.textContent = `Items (${totalQty} ${totalQty === 1 ? 'cup' : 'cups'})`;
    el.cartSummarySubtotal.textContent = DATA.CURRENCY.format(totalPrice);
    el.cartSummaryTotal.textContent = DATA.CURRENCY.format(totalPrice);
  }

  function updateCartItemQty(cartItemId, delta) {
    const idx = state.cart.findIndex(i => i.id === cartItemId);
    if (idx === -1) return;

    const item = state.cart[idx];
    const nextQty = item.qty + delta;
    if (nextQty <= 0) {
      const drink = DATA.getDrinkById(item.drinkId);
      state.cart.splice(idx, 1);
      SFX.remove();
      showToast(`Removed ${drink ? drink.name : 'drink'}`, '🗑️');
    } else {
      item.qty = nextQty;
      if (delta > 0) SFX.pop();
      else SFX.unpop();
    }

    updateCartBadges();
    renderCartScreen();
  }

  function removeCartItem(cartItemId) {
    const idx = state.cart.findIndex(i => i.id === cartItemId);
    if (idx === -1) return;
    const drink = DATA.getDrinkById(state.cart[idx].drinkId);
    state.cart.splice(idx, 1);
    SFX.remove();
    showToast(`Removed ${drink ? drink.name : 'drink'}`, '🗑️');
    updateCartBadges();
    renderCartScreen();
  }

  // =========================================================================
  // SCREEN 06 — PAYMENT
  // =========================================================================
  function renderPaymentScreen() {
    const { totalPrice } = getCartTotals();
    const earnedPearls = DATA.calculateEarnedPearls(totalPrice);
    el.paymentTotalAmount.textContent = DATA.CURRENCY.format(totalPrice);
    el.paymentRewardPearls.textContent = `+${earnedPearls} Pearls`;
    el.btnPayNowLabel.textContent = `Pay Now • ${DATA.CURRENCY.format(totalPrice)}`;

    el.paymentItemsPreview.innerHTML = state.cart.map(item => {
      const drink = DATA.getDrinkById(item.drinkId);
      return `
        <div class="payment-item-line">
          <span>${item.qty}× ${drink.name} (${formatItemSummaryLine(item)})</span>
          <span>${DATA.CURRENCY.format(item.unitPrice * item.qty)}</span>
        </div>
      `;
    }).join('');

    renderPaymentMethods();
    el.paymentOverlay.hidden = true;
  }

  function renderPaymentMethods() {
    el.paymentMethodGrid.innerHTML = DATA.PAYMENT_METHODS.map(method => {
      const isSelected = state.selectedPaymentMethodId === method.id;
      return `
        <button
          type="button"
          role="radio"
          aria-checked="${isSelected}"
          class="payment-method-card ${isSelected ? 'is-selected' : ''}"
          data-payment-id="${method.id}"
        >
          <span class="payment-icon-box">${PAYMENT_ICONS[method.id] || ''}</span>
          <span class="payment-method-info">
            <span class="payment-method-top">
              <span class="payment-method-name">${method.name}</span>
              ${method.badge ? `<span class="payment-method-badge">${method.badge}</span>` : ''}
            </span>
            <p class="payment-method-sub">${method.subtitle}</p>
          </span>
          <span class="payment-radio-dot" aria-hidden="true"></span>
        </button>
      `;
    }).join('');

    const active = DATA.getPaymentMethodById(state.selectedPaymentMethodId);
    el.paymentHintText.textContent = active.hint;
  }

  function handlePayNow() {
    if (state.cart.length === 0) return;

    paymentTimers.forEach(id => window.clearTimeout(id));
    paymentTimers = [];

    const method = DATA.getPaymentMethodById(state.selectedPaymentMethodId);
    const { totalQty, totalPrice } = getCartTotals();

    SFX.paymentStart();
    // Setup simulated processing overlay
    el.processingBearImg.src = state.loyaltyProfile
      ? state.loyaltyProfile.bearAvatar
      : 'assets/image/bear-adult-tight.png';
    el.processingMethodTag.textContent = method.name;
    el.payProcTitle.textContent = 'Processing Payment...';
    el.payProcDesc.textContent = method.processingText;
    el.paymentOverlay.hidden = false;
    announce(`Processing ${method.name} payment`);

    const t1 = window.setTimeout(() => {
      el.payProcTitle.textContent = 'Payment Approved!';
      el.payProcDesc.textContent = 'Sending your order to the KOI Thé baristas...';
    }, 1150);

    const t2 = window.setTimeout(() => {
      // Credit dynamic Golden Bubble Pearls (10 pearls per Rp 10.000, rounded down)
      const earnedPearls = DATA.calculateEarnedPearls(totalPrice);
      let pearlCredit = null;
      if (state.loyaltyConnected && state.loyaltyProfile) {
        pearlCredit = QR.creditPearls(earnedPearls);
        state.loyaltyProfile.pearls = pearlCredit.current;
      }

      const orderNum = `#KOI-${Math.floor(100 + Math.random() * 899)}`;
      state.lastCompletedOrder = {
        orderNumber: orderNum,
        paymentMethodName: method.name,
        itemCount: totalQty,
        totalPaid: totalPrice,
        pearlsEarned: earnedPearls,
        pearlCredit,
        claimedByGuest: false
      };

      el.paymentOverlay.hidden = true;
      navigateTo('success');
    }, 2050);

    paymentTimers.push(t1, t2);
  }

  // =========================================================================
  // SCREEN 07 — PAYMENT SUCCESS & GOLDEN BUBBLE PEARLS
  // =========================================================================
  function spawnCelebrationBubbles() {
    el.celebrationBubbles.innerHTML = '';
    const count = 14;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('span');
      b.className = 'float-pearl';
      const size = 14 + Math.round(Math.random() * 24);
      const left = 4 + Math.round(Math.random() * 92);
      const dur = (3.8 + Math.random() * 3.4).toFixed(2);
      const delay = (Math.random() * 2.6).toFixed(2);
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.left = `${left}%`;
      b.style.setProperty('--dur', `${dur}s`);
      b.style.setProperty('--delay', `${delay}s`);
      el.celebrationBubbles.appendChild(b);
    }
  }

  function animateCounter(node, from, to, duration = 900) {
    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = Math.round(from + (to - from) * eased);
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      }
    }
    window.requestAnimationFrame(tick);
  }

  function renderSuccessScreen() {
    const order = state.lastCompletedOrder;
    if (!order) return;

    SFX.paymentSuccess();
    spawnCelebrationBubbles();

    el.successBearImg.src = state.loyaltyProfile
      ? state.loyaltyProfile.bearAvatar
      : 'assets/image/bear-adult-tight.png';

    el.successEarnedHeadline.textContent = `+${order.pearlsEarned} Golden Bubble Pearls!`;
    el.successEarnedBadge.textContent = `+${order.pearlsEarned}`;
    el.successOrderNumber.textContent = order.orderNumber;
    el.successPaymentMethod.textContent = order.paymentMethodName;
    el.successItemCount.textContent = `${order.itemCount} ${order.itemCount === 1 ? 'Cup' : 'Cups'}`;
    el.successTotalPaid.textContent = DATA.CURRENCY.format(order.totalPaid);

    renderSuccessLoyaltyCard();
  }

  function renderSuccessLoyaltyCard() {
    const order = state.lastCompletedOrder;
    if (!order) return;

    if (state.loyaltyConnected && state.loyaltyProfile) {
      const p = state.loyaltyProfile;
      const fromVal = order.pearlCredit ? order.pearlCredit.previous : p.pearls - order.pearlsEarned;
      const toVal = order.pearlCredit ? order.pearlCredit.current : p.pearls;

      el.successLoyaltyCard.innerHTML = `
        <div class="loyalty-credited-row">
          <div class="loyalty-credited-left">
            <img src="assets/image/golden-bubble-icon.png" alt="" class="loyalty-credited-icon" />
            <div>
              <h2 class="loyalty-credited-title">Added to ${p.bearName}’s Account!</h2>
              <p class="loyalty-credited-sub">
                +${order.pearlsEarned} Golden Bubble Pearls synced to <strong class="member-name-highlight">${p.memberName}</strong>’s KOI Thé App
              </p>
            </div>
          </div>
          <div class="loyalty-balance-box">
            <span class="loyalty-balance-label">New Balance</span>
            <span class="loyalty-balance-num" id="animated-pearl-balance">${fromVal}</span>
          </div>
        </div>
      `;

      const balanceNode = document.getElementById('animated-pearl-balance');
      if (balanceNode) {
        window.setTimeout(() => animateCounter(balanceNode, fromVal, toVal, 950), 220);
      }
    } else {
      el.successLoyaltyCard.innerHTML = `
        <div class="guest-claim-box">
          <p>
            <strong>+${order.pearlsEarned} Golden Bubble Pearls</strong> are waiting!
            Connect your <strong>KOI Thé Loyalty App</strong> next time to collect your pearls and grow your bear.
          </p>
          <button type="button" class="btn btn--secondary btn--full" id="btn-guest-claim-pearls">
            <span>📱 Simulate App Scan to Claim +${order.pearlsEarned} Pearls</span>
          </button>
        </div>
      `;
    }
  }

  async function handleGuestPostOrderClaim() {
    const pearlsToClaim = state.lastCompletedOrder ? state.lastCompletedOrder.pearlsEarned : 0;
    const profile = await QR.simulateAppScan();
    state.loyaltyConnected = true;
    state.loyaltyProfile = { ...profile };
    const credit = QR.creditPearls(pearlsToClaim);
    state.loyaltyProfile.pearls = credit.current;

    if (state.lastCompletedOrder) {
      state.lastCompletedOrder.pearlCredit = credit;
      state.lastCompletedOrder.claimedByGuest = true;
    }

    el.successBearImg.src = state.loyaltyProfile.bearAvatar;
    renderSuccessLoyaltyCard();
    SFX.pearlClaim();
    showToast(`Claimed +${pearlsToClaim} Golden Bubble Pearls!`, '✨');
  }

  function handleStartNewOrder() {
    paymentTimers.forEach(id => window.clearTimeout(id));
    paymentTimers = [];
    window.clearTimeout(qrAutoProceedTimer);

    state.loyaltyConnected = false;
    state.loyaltyProfile = null;
    state.selectedMoodId = null;
    state.activeCategory = 'all';
    state.cart = [];
    state.selectedPaymentMethodId = 'qris';
    state.lastCompletedOrder = null;

    initWelcomeScreen();
    updateCartBadges();
    navigateTo('welcome');
  }

  function syncSfxToggleButtons() {
    const isOn = SFX.isEnabled();
    document.querySelectorAll('[data-sfx-toggle]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(isOn));
      btn.title = isOn ? 'Sound effects on' : 'Sound effects muted';
      btn.classList.toggle('is-muted', !isOn);
      const icon = btn.querySelector('span');
      if (icon) icon.textContent = isOn ? '🔊' : '🔇';
    });
  }

  function syncBgmToggleButtons() {
    const isMuted = BGM.isMuted();
    document.querySelectorAll('[data-bgm-toggle]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(!isMuted));
      btn.title = isMuted ? 'Background music muted' : 'Background music on';
      btn.classList.toggle('is-muted', isMuted);
    });
  }

  // =========================================================================
  // EVENT LISTENERS (DELEGATED & DIRECT)
  // =========================================================================
  function bindEvents() {
    // Background music mute/unmute buttons across screens
    document.addEventListener('click', event => {
      const bgmBtn = event.target.closest('[data-bgm-toggle]');
      if (!bgmBtn) return;
      const nowMuted = BGM.toggle();
      syncBgmToggleButtons();
      if (nowMuted) SFX.unpop();
      else SFX.tap();
      showToast(nowMuted ? 'Background music muted' : 'Background music ON!', '🎵');
    });

    // Sound effects toggle buttons across screens
    document.addEventListener('click', event => {
      const toggleBtn = event.target.closest('[data-sfx-toggle]');
      if (!toggleBtn) return;
      const nowOn = SFX.toggle();
      syncSfxToggleButtons();
      showToast(nowOn ? 'Sound effects ON!' : 'Sound effects muted', nowOn ? '🔊' : '🔇');
    });

    // Screen 01
    el.tabConnectQr.addEventListener('click', () => {
      SFX.tap();
      switchConnectTab('qr');
    });
    el.tabConnectPhone.addEventListener('click', () => {
      SFX.tap();
      switchConnectTab('phone');
    });
    el.inputMemberPhone.addEventListener('input', event => {
      setPhoneInputDigits(event.target.value);
    });
    el.btnPhoneClearInline.addEventListener('click', () => {
      SFX.unpop();
      setPhoneInputDigits('');
      el.inputMemberPhone.focus();
    });
    el.kioskNumpad.addEventListener('click', event => {
      const keyBtn = event.target.closest('[data-numpad]');
      if (!keyBtn) return;
      const action = keyBtn.dataset.numpad;
      SFX.numpad(action);
      const current = extractPhoneDigits(el.inputMemberPhone.value);
      if (action === 'clear') {
        setPhoneInputDigits('');
      } else if (action === 'back') {
        setPhoneInputDigits(current.slice(0, -1));
      } else {
        setPhoneInputDigits(current + action);
      }
      el.inputMemberPhone.focus();
    });
    el.panelConnectPhone.addEventListener('submit', handlePhoneConnectSubmit);

    el.btnQrScanBox.addEventListener('click', handleSimulateQrScan);
    el.btnSimulateScan.addEventListener('click', handleSimulateQrScan);
    el.btnProceedMood.addEventListener('click', () => {
      SFX.tap();
      proceedToMoodAfterConnect();
    });
    el.btnContinueGuest.addEventListener('click', () => {
      SFX.tap();
      handleContinueGuest();
    });

    // Screen 02
    el.moodGrid.addEventListener('click', event => {
      const card = event.target.closest('[data-mood-id]');
      if (!card) return;
      state.selectedMoodId = card.dataset.moodId;
      SFX.moodSelect(state.selectedMoodId);
      renderMoodViewState();
      const mood = DATA.getMoodById(state.selectedMoodId);
      if (mood) announce(`Showing drink recommendations for ${mood.label} mood`);
    });

    el.moodQuickStrip.addEventListener('click', event => {
      const pill = event.target.closest('[data-quick-mood]');
      if (!pill) return;
      state.selectedMoodId = pill.dataset.quickMood;
      SFX.moodSelect(state.selectedMoodId);
      renderMoodViewState();
    });

    el.btnChangeMood.addEventListener('click', () => {
      SFX.unpop();
      state.selectedMoodId = null;
      renderMoodViewState();
    });

    el.recommendationList.addEventListener('click', event => {
      const btn = event.target.closest('[data-open-drink]');
      if (!btn) return;
      SFX.pop();
      openCustomizationModal(btn.dataset.openDrink);
    });

    el.btnMoodExploreMenu.addEventListener('click', () => {
      SFX.tap();
      navigateTo('menu');
    });
    el.btnSkipToOrder.addEventListener('click', () => {
      SFX.tap();
      navigateTo('menu');
    });
    el.btnSkipToOrderBottom.addEventListener('click', () => {
      SFX.tap();
      navigateTo('menu');
    });
    el.btnMoodViewCart.addEventListener('click', () => {
      SFX.tap();
      navigateTo('cart');
    });

    // Screen 03
    el.menuBearIndicator.addEventListener('click', () => {
      SFX.tap();
      if (state.loyaltyConnected) {
        navigateTo('mood');
      } else {
        navigateTo('welcome');
      }
    });

    el.menuCompanionStrip.addEventListener('click', event => {
      if (event.target.closest('#btn-strip-mood')) {
        SFX.tap();
        navigateTo('mood');
      } else if (event.target.closest('#btn-strip-connect')) {
        SFX.tap();
        navigateTo('welcome');
      }
    });

    el.categoryTabs.addEventListener('click', event => {
      const tab = event.target.closest('[data-category-id]');
      if (!tab) return;
      SFX.tap();
      state.activeCategory = tab.dataset.categoryId;
      renderCategoryTabs();
      renderDrinkGrid();
    });

    el.drinkGrid.addEventListener('click', event => {
      const card = event.target.closest('[data-open-drink]');
      if (!card) return;
      SFX.pop();
      openCustomizationModal(card.dataset.openDrink);
    });

    el.drinkGrid.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = event.target.closest('[data-open-drink]');
      if (!card) return;
      event.preventDefault();
      SFX.pop();
      openCustomizationModal(card.dataset.openDrink);
    });

    el.menuTopbarCart.addEventListener('click', () => {
      SFX.tap();
      navigateTo('cart');
    });
    el.btnMenuOpenCart.addEventListener('click', () => {
      if (state.cart.length === 0) {
        SFX.error();
        showToast('Tap any drink to customize and add it!', '🧋');
        return;
      }
      SFX.tap();
      navigateTo('cart');
    });

    // Screen 04 (<dialog>)
    el.btnCloseDialog.addEventListener('click', () => {
      SFX.unpop();
      closeCustomizationModal();
    });
    el.dialog.addEventListener('click', event => {
      // Light dismiss when clicking outside the .dialog-sheet
      if (event.target === el.dialog) {
        SFX.unpop();
        closeCustomizationModal();
      }
    });

    el.customSizeOptions.addEventListener('click', event => {
      const btn = event.target.closest('[data-custom-size]');
      if (!btn) return;
      SFX.tap();
      state.customizer.sizeId = btn.dataset.customSize;
      renderCustomizerOptions();
      updateCustomizerPricing();
    });

    el.customSugarOptions.addEventListener('click', event => {
      const btn = event.target.closest('[data-custom-sugar]');
      if (!btn) return;
      SFX.tap();
      state.customizer.sugarId = btn.dataset.customSugar;
      renderCustomizerOptions();
    });

    el.customIceOptions.addEventListener('click', event => {
      const btn = event.target.closest('[data-custom-ice]');
      if (!btn) return;
      SFX.tap();
      state.customizer.iceId = btn.dataset.customIce;
      renderCustomizerOptions();
    });

    el.customToppingOptions.addEventListener('click', event => {
      const btn = event.target.closest('[data-custom-topping]');
      if (!btn) return;
      const tid = btn.dataset.customTopping;
      const idx = state.customizer.toppingIds.indexOf(tid);
      if (idx === -1) {
        state.customizer.toppingIds.push(tid);
        SFX.pop();
      } else {
        state.customizer.toppingIds.splice(idx, 1);
        SFX.unpop();
      }
      renderCustomizerOptions();
      updateCustomizerPricing();
    });

    el.btnCustomQtyDec.addEventListener('click', () => {
      if (state.customizer.qty > 1) {
        SFX.unpop();
        state.customizer.qty -= 1;
        updateCustomizerPricing();
      }
    });

    el.btnCustomQtyInc.addEventListener('click', () => {
      if (state.customizer.qty < 20) {
        SFX.pop();
        state.customizer.qty += 1;
        updateCustomizerPricing();
      }
    });

    el.btnCustomSubmit.addEventListener('click', handleCustomizerSubmit);

    // Screen 05
    el.btnCartBack.addEventListener('click', () => {
      SFX.unpop();
      navigateTo('menu');
    });
    el.btnEmptyBrowse.addEventListener('click', () => {
      SFX.tap();
      navigateTo('menu');
    });
    el.btnAddMoreDrinks.addEventListener('click', () => {
      SFX.tap();
      navigateTo('menu');
    });
    el.btnCartCheckout.addEventListener('click', () => {
      if (state.cart.length === 0) return;
      SFX.pop();
      navigateTo('payment');
    });

    el.cartItemsList.addEventListener('click', event => {
      const incBtn = event.target.closest('[data-cart-inc]');
      if (incBtn) {
        updateCartItemQty(incBtn.dataset.cartInc, 1);
        return;
      }
      const decBtn = event.target.closest('[data-cart-dec]');
      if (decBtn) {
        updateCartItemQty(decBtn.dataset.cartDec, -1);
        return;
      }
      const removeBtn = event.target.closest('[data-cart-remove]');
      if (removeBtn) {
        removeCartItem(removeBtn.dataset.cartRemove);
        return;
      }
      const editBtn = event.target.closest('[data-cart-edit]');
      if (editBtn) {
        const item = state.cart.find(i => i.id === editBtn.dataset.cartEdit);
        if (item) {
          SFX.pop();
          openCustomizationModal(item.drinkId, item.id);
        }
      }
    });

    // Screen 06
    el.btnPaymentBack.addEventListener('click', () => {
      SFX.unpop();
      navigateTo('cart');
    });
    el.paymentMethodGrid.addEventListener('click', event => {
      const card = event.target.closest('[data-payment-id]');
      if (!card) return;
      SFX.tap();
      state.selectedPaymentMethodId = card.dataset.paymentId;
      renderPaymentMethods();
    });
    el.btnPayNow.addEventListener('click', handlePayNow);

    // Screen 07
    el.successLoyaltyCard.addEventListener('click', event => {
      if (event.target.closest('#btn-guest-claim-pearls')) {
        handleGuestPostOrderClaim();
      }
    });
    el.btnStartNewOrder.addEventListener('click', () => {
      SFX.tap();
      handleStartNewOrder();
    });
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  function init() {
    initWelcomeScreen();
    renderMoodGrid();
    bindEvents();
    syncSfxToggleButtons();
    syncBgmToggleButtons();
    updateCartBadges();
  }

  init();
})();
