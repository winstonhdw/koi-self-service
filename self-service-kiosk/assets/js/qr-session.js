/**
 * KOI Thé Self-Service Kiosk — Simulated QR Loyalty Pairing Session Adapter
 *
 * Structured cleanly as a replaceable session service so a real QR pairing API
 * (WebSocket / SSE / polling endpoint) can replace `simulateAppScan()` later
 * without changing UI screens.
 */

window.KoiQrSessionManager = (() => {
  class QrSessionService {
    constructor() {
      this.sessionId = null;
      this.status = 'idle'; // 'idle' | 'awaiting_scan' | 'connecting' | 'connected'
      this.connectedProfile = null;
      this.listeners = new Set();
      this._timers = [];
    }

    /**
     * Initialize a new kiosk pairing session and generate a fresh session token.
     */
    createSession() {
      this.clearTimers();
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      this.sessionId = `KT-${randomNum}`;
      this.status = 'awaiting_scan';
      this.connectedProfile = null;
      this.emit();
      return {
        sessionId: this.sessionId,
        pairingPayload: `koithe://kiosk/pair?terminal=KIOSK-04&session=${this.sessionId}`
      };
    }

    /**
     * Subscribe to session state updates.
     */
    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }

    emit() {
      const snapshot = this.getSnapshot();
      this.listeners.forEach(fn => fn(snapshot));
    }

    getSnapshot() {
      return {
        sessionId: this.sessionId,
        status: this.status,
        profile: this.connectedProfile ? { ...this.connectedProfile } : null
      };
    }

    /**
     * Simulate a customer scanning the kiosk QR code with the KOI Thé Loyalty App.
     * Resolves with the connected bear profile after a realistic handshake delay.
     */
    simulateAppScan() {
      if (this.status === 'connecting' || this.status === 'connected') {
        return Promise.resolve(this.connectedProfile);
      }

      this.clearTimers();
      this.status = 'connecting';
      this.emit();

      return new Promise(resolve => {
        const t1 = window.setTimeout(() => {
          this.status = 'connected';
          this.connectedProfile = {
            ...window.KOI_DATA.MOCK_LOYALTY_PROFILE,
            connectionMethod: 'qr'
          };
          this.emit();
          resolve(this.connectedProfile);
        }, 950);
        this._timers.push(t1);
      });
    }

    /**
     * Simulate connecting a customer's KOI Thé Loyalty account via phone number.
     */
    simulatePhoneConnect(formattedPhone) {
      if (this.status === 'connecting' || this.status === 'connected') {
        return Promise.resolve(this.connectedProfile);
      }

      this.clearTimers();
      this.status = 'connecting';
      this.emit();

      return new Promise(resolve => {
        const t1 = window.setTimeout(() => {
          this.status = 'connected';
          this.connectedProfile = {
            ...window.KOI_DATA.MOCK_LOYALTY_PROFILE,
            connectionMethod: 'phone',
            phoneNumber: formattedPhone
          };
          this.emit();
          resolve(this.connectedProfile);
        }, 850);
        this._timers.push(t1);
      });
    }

    /**
     * Award simulated Golden Bubble Pearls to the connected loyalty account.
     */
    creditPearls(amount) {
      if (!this.connectedProfile) return null;
      const previous = this.connectedProfile.pearls;
      this.connectedProfile.pearls = previous + amount;
      this.emit();
      return { previous, current: this.connectedProfile.pearls, earned: amount };
    }

    /**
     * Reset pairing for the next kiosk customer.
     */
    reset() {
      return this.createSession();
    }

    clearTimers() {
      this._timers.forEach(id => window.clearTimeout(id));
      this._timers = [];
    }

    /**
     * Generate a clean, authentic-looking deterministic SVG QR code matrix
     * for the current session ID with a centered cutout for the KOI Bear QR emblem.
     */
    buildQrSvg(sessionSeed = 'KT-8291') {
      const size = 21; // 21x21 Version 1 QR grid
      let hash = 2166136261;
      for (let i = 0; i < sessionSeed.length; i++) {
        hash ^= sessionSeed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }

      const isFinder = (r, c) =>
        (r < 7 && c < 7) ||
        (r < 7 && c >= size - 7) ||
        (r >= size - 7 && c < 7);

      const isCenterBadge = (r, c) => r >= 7 && r <= 13 && c >= 7 && c <= 13;

      const rects = [];
      const cell = 10;
      const pad = 12;

      // Finder patterns (rounded warm brown style)
      const drawFinder = (originR, originC) => {
        const x = pad + originC * cell;
        const y = pad + originR * cell;
        return `
          <rect x="${x}" y="${y}" width="${7 * cell}" height="${7 * cell}" rx="12" fill="none" stroke="#5C3926" stroke-width="10"/>
          <rect x="${x + 2 * cell}" y="${y + 2 * cell}" width="${3 * cell}" height="${3 * cell}" rx="7" fill="#5C3926"/>
        `;
      };

      const finders =
        drawFinder(0, 0) +
        drawFinder(0, size - 7) +
        drawFinder(size - 7, 0);

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (isFinder(r, c) || isCenterBadge(r, c)) continue;
          // Deterministic pseudo-random module pattern
          const v = Math.imul((r + 3) * 31 + (c + 7) * 17 + hash, 2654435761) >>> 0;
          const timing = (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0);
          if (timing || (v % 100) < 52) {
            const x = pad + c * cell + 1;
            const y = pad + r * cell + 1;
            rects.push(
              `<rect x="${x}" y="${y}" width="${cell - 2}" height="${cell - 2}" rx="2.6" fill="#5C3926"/>`
            );
          }
        }
      }

      const total = pad * 2 + size * cell;
      return `
        <svg viewBox="0 0 ${total} ${total}" class="qr-svg" role="img" aria-label="KOI Thé Loyalty App Pairing QR Code">
          <rect width="${total}" height="${total}" rx="18" fill="#FFFDF8"/>
          ${finders}
          ${rects.join('')}
        </svg>
      `;
    }
  }

  return new QrSessionService();
})();
