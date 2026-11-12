/**
 * Horizon-X | Mobile & Touch Interactive Controls Manager
 * Provides full mobile support:
 * 1. Virtual Analog On-Screen Joystick (Move / Strafe / Auto-Sprint)
 * 2. Multi-Touch 360° Camera Look Surface (Yaw & Pitch)
 * 3. Ergonomic Floating Mobile Action Hub:
 *    - [E] USE / INTERACT / PICKUP with proximity beacon glow & dynamic action labels
 *    - [RUN] Sprint Lock / Toggle
 *    - [VIEW] 1P / 3P Perspective Toggle
 *    - [JUMP] Jump / Vault
 *    - [MIC] Radio Voice Mic Toggle
 * 4. Tap-to-Interact 3D Raycasting for intuitive object pickups on touch screens
 * 5. Automatic device detection and viewport responsiveness
 *
 * Adheres strictly to AGENTS.md rules (window export, clean state isolation).
 */

class MobileControlsManager {
  constructor() {
    this.overlay = null;
    this.joystickZone = null;
    this.joystickBase = null;
    this.joystickKnob = null;
    this.touchLookZone = null;
    this.actionsCluster = null;

    this.btnInteract = null;
    this.btnInteractLabel = null;
    this.btnSprint = null;
    this.btnCamera = null;
    this.btnJump = null;
    this.btnVoice = null;

    this.isTouchDevice = false;
    this.isActive = false;

    // Multi-touch tracking
    this.joystickTouchId = null;
    this.lookTouchId = null;

    // Joystick kinematics
    this.joystickCenter = { x: 0, y: 0 };
    this.maxRadius = 50; // pixels
    this.currentVector = { x: 0, y: 0 };

    // Look drag kinematics
    this.lastLookX = 0;
    this.lastLookY = 0;
    this.lookSensitivity = 0.0038;

    // Action states
    this.sprintLocked = false;
    this.interactPulseTimer = null;
    this.lastTapTime = 0;
    this.touchStartPos = { x: 0, y: 0 };

    this.init();
  }

  init() {
    this.detectDevice();
    this.injectDOM();
    this.bindTouchEvents();
    this.bindActionButtons();
    this.startStateMonitor();
  }

  detectDevice() {
    this.isTouchDevice = (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      navigator.msMaxTouchPoints > 0 ||
      window.innerWidth <= 1024
    );
  }

  getActiveRoom() {
    if (typeof window !== 'undefined') {
      if (window.lobbyRoomInstance && window.lobbyRoomInstance.isRunning) {
        return window.lobbyRoomInstance;
      }
      if (window.facilityRoomInstance && window.facilityRoomInstance.isRunning) {
        return window.facilityRoomInstance;
      }
    }
    return null;
  }

  injectDOM() {
    if (document.getElementById('mobileControlsOverlay')) {
      this.overlay = document.getElementById('mobileControlsOverlay');
      this.cacheDOMElements();
      return;
    }

    const facilityScreen = document.getElementById('facilityScreen');
    if (!facilityScreen) return;

    const overlay = document.createElement('div');
    overlay.id = 'mobileControlsOverlay';
    overlay.className = 'mobile-controls-overlay';
    overlay.setAttribute('aria-label', 'Mobile Touch Controls');

    overlay.innerHTML = `
      <!-- LEFT: Virtual Floating Analog Joystick -->
      <div id="mobileJoystickZone" class="mobile-joystick-zone">
        <div id="mobileJoystickBase" class="mobile-joystick-base">
          <div class="joystick-ring-outer"></div>
          <div class="joystick-compass-tick n"></div>
          <div class="joystick-compass-tick s"></div>
          <div class="joystick-compass-tick w"></div>
          <div class="joystick-compass-tick e"></div>
          <div id="mobileJoystickKnob" class="mobile-joystick-knob">
            <div class="knob-core"></div>
            <div class="knob-ring"></div>
          </div>
        </div>
        <div class="joystick-label">TOUCH & DRAG TO MOVE</div>
      </div>

      <!-- CENTER / RIGHT: Multi-Touch 360 Camera Drag Surface -->
      <div id="mobileTouchLookZone" class="mobile-touch-look-zone"></div>

      <!-- RIGHT: Ergonomic Cyber Action Cluster -->
      <div id="mobileActionsCluster" class="mobile-actions-cluster">
        <!-- Main Primary Contextual Action Button (Interact / Use / Pick Up) -->
        <button type="button" id="btnMobileInteract" class="mobile-action-btn btn-interact" aria-label="Interact / Use [E]">
          <span class="btn-interact-pulse"></span>
          <span class="btn-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="action-svg">
              <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"></path>
              <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"></path>
              <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"></path>
              <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path>
            </svg>
          </span>
          <span class="btn-label" id="mobileInteractBtnLabel">[E] USE</span>
        </button>

        <!-- Secondary Action Cluster Arc -->
        <div class="mobile-sub-actions-row">
          <!-- Sprint / Boost Toggle -->
          <button type="button" id="btnMobileSprint" class="mobile-action-btn btn-sub btn-sprint" aria-label="Toggle Sprint">
            <span class="btn-sub-icon">⚡</span>
            <span class="btn-sub-label">RUN</span>
          </button>

          <!-- 1P / 3P Camera Perspective Toggle -->
          <button type="button" id="btnMobileCamera" class="mobile-action-btn btn-sub btn-camera" aria-label="Toggle Camera View">
            <span class="btn-sub-icon">🎥</span>
            <span class="btn-sub-label">VIEW</span>
          </button>

          <!-- Jump / Vault -->
          <button type="button" id="btnMobileJump" class="mobile-action-btn btn-sub btn-jump" aria-label="Jump / Hop">
            <span class="btn-sub-icon">▲</span>
            <span class="btn-sub-label">JUMP</span>
          </button>

          <!-- Radio Voice Chat Mic Toggle -->
          <button type="button" id="btnMobileVoice" class="mobile-action-btn btn-sub btn-voice" aria-label="Radio Microphone">
            <span class="btn-sub-icon">🎙️</span>
            <span class="btn-sub-label">MIC</span>
          </button>
        </div>
      </div>
    `;

    facilityScreen.appendChild(overlay);
    this.overlay = overlay;
    this.cacheDOMElements();
  }

  cacheDOMElements() {
    this.joystickZone = document.getElementById('mobileJoystickZone');
    this.joystickBase = document.getElementById('mobileJoystickBase');
    this.joystickKnob = document.getElementById('mobileJoystickKnob');
    this.touchLookZone = document.getElementById('mobileTouchLookZone');
    this.actionsCluster = document.getElementById('mobileActionsCluster');
    this.btnInteract = document.getElementById('btnMobileInteract');
    this.btnInteractLabel = document.getElementById('mobileInteractBtnLabel');
    this.btnSprint = document.getElementById('btnMobileSprint');
    this.btnCamera = document.getElementById('btnMobileCamera');
    this.btnJump = document.getElementById('btnMobileJump');
    this.btnVoice = document.getElementById('btnMobileVoice');
  }

  bindTouchEvents() {
    if (!this.overlay || !this.joystickZone || !this.touchLookZone) return;

    // --- JOYSTICK TOUCH HANDLING ---
    const handleJoystickStart = (e) => {
      e.preventDefault();
      const touches = e.changedTouches;
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        if (this.joystickTouchId === null) {
          this.joystickTouchId = touch.identifier;
          this.updateJoystickCenter();
          this.handleJoystickMove(touch.clientX, touch.clientY);
          break;
        }
      }
    };

    const handleJoystickMoveEvent = (e) => {
      e.preventDefault();
      const touches = e.changedTouches;
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        if (touch.identifier === this.joystickTouchId) {
          this.handleJoystickMove(touch.clientX, touch.clientY);
          break;
        }
      }
    };

    const handleJoystickEnd = (e) => {
      const touches = e.changedTouches;
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        if (touch.identifier === this.joystickTouchId) {
          this.resetJoystick();
          break;
        }
      }
    };

    this.joystickZone.addEventListener('touchstart', handleJoystickStart, { passive: false });
    window.addEventListener('touchmove', handleJoystickMoveEvent, { passive: false });
    window.addEventListener('touchend', handleJoystickEnd, { passive: false });
    window.addEventListener('touchcancel', handleJoystickEnd, { passive: false });

    // --- TOUCH LOOK (CAMERA 360 PAN) ---
    const handleLookStart = (e) => {
      const touches = e.changedTouches;
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        if (this.lookTouchId === null && touch.identifier !== this.joystickTouchId) {
          this.lookTouchId = touch.identifier;
          this.lastLookX = touch.clientX;
          this.lastLookY = touch.clientY;
          this.touchStartPos = { x: touch.clientX, y: touch.clientY };
          this.lastTapTime = performance.now();
          break;
        }
      }
    };

    const handleLookMove = (e) => {
      const touches = e.changedTouches;
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        if (touch.identifier === this.lookTouchId) {
          const dx = touch.clientX - this.lastLookX;
          const dy = touch.clientY - this.lastLookY;
          this.lastLookX = touch.clientX;
          this.lastLookY = touch.clientY;

          const room = this.getActiveRoom();
          if (room && room.player) {
            room.player.yaw -= dx * this.lookSensitivity;
            const maxPitch = Math.PI / 2.2;
            room.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, room.player.pitch - dy * this.lookSensitivity));
          }
          break;
        }
      }
    };

    const handleLookEnd = (e) => {
      const touches = e.changedTouches;
      for (let i = 0; i < touches.length; i++) {
        const touch = touches[i];
        if (touch.identifier === this.lookTouchId) {
          // Check for quick tap (under 240ms, moved < 10px) to trigger tap-to-pickup / interact
          const elapsed = performance.now() - this.lastTapTime;
          const distMoved = Math.hypot(touch.clientX - this.touchStartPos.x, touch.clientY - this.touchStartPos.y);
          if (elapsed < 260 && distMoved < 12) {
            this.handleTapRaycast(touch.clientX, touch.clientY);
          }
          this.lookTouchId = null;
          break;
        }
      }
    };

    this.touchLookZone.addEventListener('touchstart', handleLookStart, { passive: true });
    window.addEventListener('touchmove', handleLookMove, { passive: true });
    window.addEventListener('touchend', handleLookEnd, { passive: true });
    window.addEventListener('touchcancel', handleLookEnd, { passive: true });
  }

  updateJoystickCenter() {
    if (!this.joystickBase) return;
    const rect = this.joystickBase.getBoundingClientRect();
    this.joystickCenter = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
  }

  handleJoystickMove(clientX, clientY) {
    let dx = clientX - this.joystickCenter.x;
    let dy = clientY - this.joystickCenter.y;
    const dist = Math.hypot(dx, dy);

    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }

    if (this.joystickKnob) {
      this.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    // Normalized kinematics [-1, 1]
    const nx = dx / this.maxRadius;
    const ny = dy / this.maxRadius;
    this.currentVector = { x: nx, y: ny };

    const room = this.getActiveRoom();
    if (!room || !room.keys) return;

    // Deadzone threshold
    const deadzone = 0.22;
    room.keys.forward = ny < -deadzone;
    room.keys.backward = ny > deadzone;
    room.keys.left = nx < -deadzone;
    room.keys.right = nx > deadzone;

    // Auto-sprint if stick pushed past 82% displacement
    const mag = Math.hypot(nx, ny);
    if (mag > 0.82 || this.sprintLocked) {
      room.keys.sprint = true;
      if (this.joystickBase) this.joystickBase.classList.add('boost');
    } else {
      room.keys.sprint = false;
      if (this.joystickBase) this.joystickBase.classList.remove('boost');
    }
  }

  resetJoystick() {
    this.joystickTouchId = null;
    this.currentVector = { x: 0, y: 0 };

    if (this.joystickKnob) {
      this.joystickKnob.style.transform = 'translate(0px, 0px)';
    }
    if (this.joystickBase) {
      this.joystickBase.classList.remove('boost');
    }

    const room = this.getActiveRoom();
    if (room && room.keys) {
      room.keys.forward = false;
      room.keys.backward = false;
      room.keys.left = false;
      room.keys.right = false;
      if (!this.sprintLocked) {
        room.keys.sprint = false;
      }
    }
  }

  bindActionButtons() {
    // 1. Primary Contextual Interact / Pickup Button
    if (this.btnInteract) {
      const triggerInteract = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.triggerInteractAction();
      };
      this.btnInteract.addEventListener('touchstart', triggerInteract, { passive: false });
      this.btnInteract.addEventListener('click', triggerInteract);
    }

    // 2. Sprint Lock Toggle
    if (this.btnSprint) {
      const toggleSprint = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.sprintLocked = !this.sprintLocked;
        this.btnSprint.classList.toggle('active', this.sprintLocked);
        const room = this.getActiveRoom();
        if (room && room.keys) {
          room.keys.sprint = this.sprintLocked;
        }
      };
      this.btnSprint.addEventListener('touchstart', toggleSprint, { passive: false });
      this.btnSprint.addEventListener('click', toggleSprint);
    }

    // 3. 1P / 3P Camera View Toggle
    if (this.btnCamera) {
      const toggleCamera = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const room = this.getActiveRoom();
        if (room && typeof room.toggleCameraMode === 'function') {
          room.toggleCameraMode();
        } else {
          const btn = document.getElementById('btnToggleCameraView');
          if (btn) btn.click();
        }
      };
      this.btnCamera.addEventListener('touchstart', toggleCamera, { passive: false });
      this.btnCamera.addEventListener('click', toggleCamera);
    }

    // 4. Jump / Vault Action
    if (this.btnJump) {
      const triggerJump = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const room = this.getActiveRoom();
        if (room && room.player) {
          // Subtle aerospace micro-gravity hop
          const baseHeight = room.player.height || 1.7;
          room.player.pos.y = Math.min(room.player.pos.y + 0.35, 1.2);
          setTimeout(() => {
            if (room.player) room.player.pos.y = 0;
          }, 320);
        }
      };
      this.btnJump.addEventListener('touchstart', triggerJump, { passive: false });
      this.btnJump.addEventListener('click', triggerJump);
    }

    // 5. Radio Voice Microphone Toggle
    if (this.btnVoice) {
      const toggleVoice = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (window.voiceManager && typeof window.voiceManager.toggleMute === 'function') {
          window.voiceManager.toggleMute();
          const isMuted = window.voiceManager.isMuted;
          this.btnVoice.classList.toggle('muted', isMuted);
          this.btnVoice.classList.toggle('active', !isMuted);
        } else {
          const btn = document.getElementById('btnVoiceMicToggle');
          if (btn) btn.click();
        }
      };
      this.btnVoice.addEventListener('touchstart', toggleVoice, { passive: false });
      this.btnVoice.addEventListener('click', toggleVoice);
    }

    // Window resize handler to maintain responsiveness
    window.addEventListener('resize', () => {
      this.detectDevice();
      this.updateJoystickCenter();
    });
  }

  triggerInteractAction() {
    const room = this.getActiveRoom();
    if (room && typeof room.handleInteractKey === 'function') {
      room.handleInteractKey();
    } else {
      // Dispatch standard interaction events
      window.dispatchEvent(new CustomEvent('facilityInteract', {
        detail: { type: 'manual_touch_interact' }
      }));
    }
  }

  handleTapRaycast(clientX, clientY) {
    const room = this.getActiveRoom();
    if (!room || !room.camera || !room.scene) return;

    try {
      const rect = room.renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, room.camera);

      // Check objects in scene
      const intersects = raycaster.intersectObjects(room.scene.children, true);
      if (intersects.length > 0) {
        const hit = intersects[0];
        // If hit is close enough (< 4.5m), trigger interaction
        if (hit.distance < 4.8) {
          this.triggerInteractAction();
        }
      }
    } catch (e) {
      // Fallback: trigger standard interaction
      this.triggerInteractAction();
    }
  }

  startStateMonitor() {
    const checkState = () => {
      this.updateProximityBeacon();
      this.updateVisibility();
      requestAnimationFrame(checkState);
    };
    requestAnimationFrame(checkState);
  }

  updateProximityBeacon() {
    if (!this.btnInteract) return;

    const room = this.getActiveRoom();
    const hasInteractable = !!(room && room.activeInteractable);

    if (hasInteractable) {
      this.btnInteract.classList.add('in-range');
      const item = room.activeInteractable;
      const type = item.type || '';

      if (this.btnInteractLabel) {
        if (type.includes('laptop') || type.includes('market')) {
          this.btnInteractLabel.textContent = '[E] REQUISITION';
        } else if (type.includes('computer') || type.includes('terminal')) {
          this.btnInteractLabel.textContent = '[E] CHECK IN';
        } else if (type.includes('workbench')) {
          this.btnInteractLabel.textContent = '[E] WORKBENCH';
        } else if (type.includes('hubble')) {
          this.btnInteractLabel.textContent = '[E] ASSEMBLE';
        } else if (type.includes('scanner') || type.includes('keycard')) {
          this.btnInteractLabel.textContent = '[E] SCAN CARD';
        } else if (type.includes('door') || type.includes('airlock')) {
          this.btnInteractLabel.textContent = '[E] AIRLOCK';
        } else {
          this.btnInteractLabel.textContent = '[E] INTERACT';
        }
      }
    } else {
      this.btnInteract.classList.remove('in-range');
      if (this.btnInteractLabel) {
        this.btnInteractLabel.textContent = '[E] USE';
      }
    }
  }

  updateVisibility() {
    if (!this.overlay) return;

    // Check if we are currently inside the 3D facility screen
    const facilityScreen = document.getElementById('facilityScreen');
    const isFacilityActive = facilityScreen && facilityScreen.classList.contains('active');

    // Check if any full-screen modal or workbench is open
    const openModal = document.querySelector('.facility-modal-backdrop:not(.hidden), .wb-screen.active, .modal-engineering-decision:not(.hidden)');

    // Show only on touch devices/mobile widths during 3D room gameplay without obstructing modals
    const shouldShow = isFacilityActive && !openModal && this.isTouchDevice;

    if (shouldShow && !this.isActive) {
      this.overlay.classList.add('visible');
      this.isActive = true;
      this.updateJoystickCenter();
    } else if (!shouldShow && this.isActive) {
      this.overlay.classList.remove('visible');
      this.isActive = false;
      this.resetJoystick();
    }
  }
}

// CRITICAL (AGENTS.md Rule 1): Always explicitly export to window
window.MobileControlsManager = MobileControlsManager;
