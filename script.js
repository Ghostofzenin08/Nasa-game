/**
 * Horizon-X | NASA Space Mission Design Game
 * Controller: Main Menu, Missions, Objective, Settings, and 3D FPS Facility Room
 * Phase 1 Architecture:
 * - Workflow: Start -> Missions -> Objective -> Start -> Smooth Transition -> Facility Enter
 * - Facility Controller Voiceover & Audio Transmission Sequencer (3 dialogues)
 * - Desk 01 (East Wall):
 *   1. Laptop (Marketplace with $150,000 budget & flight hardware requisition)
 *   2. Computer (Check IN & Registration Terminal, unlocking Mechanical Department control)
 *   3. Assembly & Research Papers (Technical Memorandum & schematics)
 *   4. Coffee Cup (NIO - Non-Interact Object)
 *   5. Workbench (Torque calibration & Damper installation)
 * - HUD: Mechanical Department status, Main Task, and Subtasks [SUB-TSK-M-01] & [SUB-TSK-M-02]
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- Web Audio Synthesizer for Authentic Aerospace SFX ---
  let audioCtx = null;
  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playRadioBeep(freq = 880, duration = 0.08, type = 'sine') {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }

  function playCommsChirp() {
    playRadioBeep(1200, 0.06, 'triangle');
    setTimeout(() => playRadioBeep(1800, 0.08, 'sine'), 60);
  }

  function playSuccessChime() {
    playRadioBeep(523.25, 0.12, 'sine'); // C5
    setTimeout(() => playRadioBeep(659.25, 0.12, 'sine'), 100); // E5
    setTimeout(() => playRadioBeep(783.99, 0.15, 'sine'), 200); // G5
    setTimeout(() => playRadioBeep(1046.50, 0.25, 'sine'), 300); // C6
  }

  // --- Enhanced Authentic Aerospace Audio System ---
  function playCalmAlertSound() {
    if (isAudioMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Soft, calming two-tone harmonic bell (non-jarring, friendly feedback)
      [520, 440].forEach((freq, i) => {
        const t = now + i * 0.12;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    } catch (e) {}
  }

  function playInstrumentEquipped() {
    if (isAudioMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Crisp mechanical tool holster/snap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(840, now);
      osc.frequency.exponentialRampToValueAtTime(1400, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch (e) {}
  }

  function playPartFitted() {
    if (isAudioMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Heavy mechanical docking clack + secondary acoustic chime
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(180, now);
      osc1.frequency.exponentialRampToValueAtTime(45, now + 0.15);
      gain1.gain.setValueAtTime(0.25, now);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.17);

      setTimeout(() => {
        if (isAudioMuted) return;
        const t = ctx.currentTime;
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(960, t);
        gain2.gain.setValueAtTime(0.14, t);
        gain2.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(t);
        osc2.stop(t + 0.30);
      }, 40);
    } catch (e) {}
  }

  function playCheckoutStamp() {
    if (isAudioMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Digital authorization stamp
      [440, 660, 880].forEach((freq, idx) => {
        const t = now + idx * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.20);
      });
    } catch (e) {}
  }

  function playMissionAccomplished() {
    if (isAudioMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Grand celebratory aerospace fanfare: C5, E5, G5, B5, C6
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.50];
      chord.forEach((freq, idx) => {
        const t = now + idx * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.90);
      });
    } catch (e) {}
  }

  window.nasaAudio = {
    playCalmAlertSound,
    playInstrumentEquipped,
    playPartFitted,
    playCheckoutStamp,
    playMissionAccomplished,
    playSuccessChime
  };

  // --- Center Pointer Calm Alert Notification ---
  let calmAlertTimer = null;
  function showCenterCalmAlert(title, message, icon = '🛡️') {
    const alertEl = document.getElementById('hudCenterCalmAlert');
    const titleEl = document.getElementById('calmAlertTitle');
    const msgEl = document.getElementById('calmAlertMsg');
    const iconEl = document.getElementById('calmAlertIcon');
    if (!alertEl || !titleEl || !msgEl) return;

    titleEl.textContent = title;
    msgEl.textContent = message;
    if (iconEl) iconEl.textContent = icon;

    alertEl.classList.remove('hidden');
    playCalmAlertSound();

    if (calmAlertTimer) clearTimeout(calmAlertTimer);
    calmAlertTimer = setTimeout(() => {
      alertEl.classList.add('hidden');
    }, 3400);
  }
  window.showCenterCalmAlert = showCenterCalmAlert;

  // --- Background Audio & Click SFX ---
  const bgMusic = document.getElementById('bgMusic');
  const clickSfx = document.getElementById('clickSfx');
  const audioToggleBtn = document.getElementById('audioToggleBtn');
  const audioIconOn = document.getElementById('audioIconOn');
  const audioIconOff = document.getElementById('audioIconOff');
  const audioStatusText = document.getElementById('audioStatusText');
  const settingAudioToggle = document.getElementById('settingAudioToggle');
  const settingAudioDot = document.getElementById('settingAudioDot');
  const settingAudioStatusText = document.getElementById('settingAudioStatusText');

  // --- Screens ---
  const screens = {
    menu: document.getElementById('mainMenuScreen'),
    missions: document.getElementById('missionsScreen'),
    objective: document.getElementById('objectiveScreen'),
    room: document.getElementById('roomScreen'),
    proom: document.getElementById('pRoomScreen'),
    settings: document.getElementById('settingsScreen'),
    facility: document.getElementById('facilityScreen')
  };

  let facilityRoomInstance = null;
  let activeScreenKey = 'menu';
  let screenBeforeSettings = 'menu';

  // --- Audio Logic ---
  let isAudioMuted = true;
  window.isNasaAudioMuted = () => isAudioMuted;
  let bgMusicStarted = false;
  if (bgMusic) bgMusic.volume = 0.45;
  if (clickSfx) clickSfx.volume = 0.6;

  function playClick() {
    try {
      if (clickSfx) {
        clickSfx.currentTime = 0;
        clickSfx.play().catch(() => {});
      }
    } catch (e) {}
  }

  function toggleAudio() {
    playClick();
    getAudioContext();
    if (!bgMusic) return;
    if (bgMusic.paused) {
      bgMusic.play().then(() => {
        isAudioMuted = false;
        bgMusicStarted = true;
        updateAudioUI();
      }).catch((e) => console.log('Audio blocked:', e));
    } else {
      bgMusic.pause();
      isAudioMuted = true;
      if (sadm3DInstance && sadm3DInstance.stopServoHum) {
        sadm3DInstance.stopServoHum();
      }
      updateAudioUI();
    }
  }

  function updateAudioUI() {
    if (isAudioMuted) {
      if (audioIconOn) audioIconOn.classList.add('hidden');
      if (audioIconOff) audioIconOff.classList.remove('hidden');
      if (audioStatusText) {
        audioStatusText.textContent = 'OFF';
        audioStatusText.style.color = 'rgba(255, 255, 255, 0.4)';
      }
      if (settingAudioStatusText) {
        settingAudioStatusText.textContent = 'AUDIO: DISABLED (CLICK TO ENABLE)';
      }
      if (settingAudioDot) {
        settingAudioDot.className = 'settings-audio-dot dot-off';
      }
    } else {
      if (audioIconOn) audioIconOn.classList.remove('hidden');
      if (audioIconOff) audioIconOff.classList.add('hidden');
      if (audioStatusText) {
        audioStatusText.textContent = 'ON';
        audioStatusText.style.color = '#ffffff';
      }
      if (settingAudioStatusText) {
        settingAudioStatusText.textContent = 'AUDIO: ENABLED (CLICK TO MUTE)';
      }
      if (settingAudioDot) {
        settingAudioDot.className = 'settings-audio-dot dot-on';
      }
    }
  }

  if (audioToggleBtn) audioToggleBtn.addEventListener('click', toggleAudio);
  if (settingAudioToggle) settingAudioToggle.addEventListener('click', toggleAudio);
  updateAudioUI();

  document.body.addEventListener('click', () => {
    getAudioContext();
    if (!bgMusicStarted && !isAudioMuted && bgMusic) {
      bgMusic.play().then(() => {
        bgMusicStarted = true;
        updateAudioUI();
      }).catch(() => {});
    }
  }, { once: true });

  // --- Screen Navigation ---
  function showScreen(screenKey) {
    playClick();

    if (screenKey === 'settings') {
      screenBeforeSettings = activeScreenKey;
    }
    activeScreenKey = screenKey;

    if (facilityRoomInstance && screenKey !== 'facility') {
      facilityRoomInstance.stop();
    }

    Object.keys(screens).forEach((key) => {
      if (screens[key]) {
        screens[key].classList.remove('active');
      }
    });

    if (screens[screenKey]) {
      screens[screenKey].classList.add('active');
      window.location.hash = screenKey;

      if (screenKey === 'facility') {
        gameState.hasEnteredFacility = true;
        if (!facilityRoomInstance && window.FacilityFPSRoom) {
          facilityRoomInstance = new window.FacilityFPSRoom('facility3dCanvasContainer');
        }
        if (facilityRoomInstance) {
          facilityRoomInstance.start();
          setTimeout(() => facilityRoomInstance.onWindowResize(), 60);
        }
        // Initialize Player Frame HUD & Mission Checklist
        updatePlayerFrameUI();
        updateMissionChecklistUI();
        // Trigger Phase 1 Facility Controller Transmission
        if (!gameState.commsDone) {
          initFacilityCommsSequence();
        }
      }
    }
  }

  function handleHashChange() {
    const hash = window.location.hash.replace('#', '').toLowerCase();
    if (hash === 'missions') showScreen('missions');
    else if (hash === 'objective') showScreen('objective');
    else if (hash === 'room') showScreen('room');
    else if (hash === 'proom' || hash === 'private-room') showScreen('proom');
    else if (hash === 'settings') showScreen('settings');
    else if (hash === 'facility') showScreen('facility');
    else showScreen('menu');
  }

  // --- Main Menu Navigation ---
  const SAVE_KEY = 'nasa_space_design_autosave';
  const btnContinue = document.getElementById('btnContinue');
  const continueBadge = document.getElementById('continueBadge');
  const btnStart = document.getElementById('btnStart');
  const btnRoom = document.getElementById('btnRoom');
  const btnSettings = document.getElementById('btnSettings');

  if (btnContinue) {
    btnContinue.addEventListener('click', () => {
      loadAutoSave();
    });
  }

  if (btnStart) {
    btnStart.addEventListener('click', () => {
      resetGameState();
      showScreen('missions');
    });
  }
  if (btnRoom) btnRoom.addEventListener('click', () => showScreen('room'));
  if (btnSettings) {
    btnSettings.addEventListener('click', () => {
      captureBaselineSettings();
      showScreen('settings');
    });
  }

  // --- Missions Navigation ---
  const missionCard1 = document.getElementById('missionCard1');
  const missionCard2 = document.getElementById('missionCard2');
  const btnMissionsBack = document.getElementById('btnMissionsBack');

  if (missionCard1) missionCard1.addEventListener('click', () => showScreen('objective'));
  if (missionCard2) missionCard2.addEventListener('click', () => showScreen('objective'));
  if (btnMissionsBack) btnMissionsBack.addEventListener('click', () => showScreen('menu'));

  // --- Objective Navigation ---
  const btnObjectivePrev = document.getElementById('btnObjectivePrev');
  const btnObjectiveStart = document.getElementById('btnObjectiveStart');

  if (btnObjectivePrev) btnObjectivePrev.addEventListener('click', () => showScreen('missions'));
  if (btnObjectiveStart) {
    btnObjectiveStart.addEventListener('click', () => triggerFacilitySpawnTransition());
  }

  function triggerFacilitySpawnTransition() {
    playClick();
    const overlay = document.getElementById('facilityTransitionOverlay');
    if (overlay) {
      overlay.classList.add('active');
      setTimeout(() => {
        showScreen('facility');
        if (facilityRoomInstance && facilityRoomInstance.player) {
          facilityRoomInstance.player.pos.x = 0;
          facilityRoomInstance.player.pos.z = 5.0;
          facilityRoomInstance.player.yaw = 0;
          facilityRoomInstance.player.pitch = 0;
        }
        setTimeout(() => overlay.classList.remove('active'), 150);
      }, 420);
    } else {
      showScreen('facility');
    }
  }

  // Facility Exit Button
  const btnExitFacility = document.getElementById('btnExitFacility');
  if (btnExitFacility) {
    btnExitFacility.addEventListener('click', () => {
      if (gameState.subtask01Complete && gameState.subtask02Complete && gameState.isCheckedIn) {
        showCenterCalmAlert("MANDATORY PROTOCOL", "All repairs verified! Please check out at the Computer Terminal to sign and archive mission logs.", "📋");
        return;
      }
      autoSaveGame();
      showScreen('menu');
      updateContinueButtonState();
    });
  }

  // =========================================================================
  // PHASE 1: GAME STATE & MECHANICAL DEPARTMENT ARCHITECTURE
  // =========================================================================
  const gameState = {
    hasEnteredFacility: false,
    isCheckedIn: false,
    operatorName: 'Engineer Apprentice',
    checkInTimestamp: null,
    durationInterval: null,
    budget: 150000,
    purchased: {},      // Items bought with budget { [itemId]: true }
    playerFrame: [],    // The Player's Frame: up to 5 equipped instruments
    selectedSlot: 0,    // Currently selected instrument slot index
    papersChecked: false,
    inventory: {
      pgt: false,
      pins: false,
      gyro: false,
      hex: false,
      damper: false,
      sadm: false
    },
    damperInstalled: false,
    subtask01Complete: false,
    subtask02Complete: false,
    commsDone: false
  };
  window.getNasaGameState = () => gameState;
  window.hasPurchasedTool = (toolId) => {
    return !!(gameState.purchased?.[toolId] || gameState.inventory?.[toolId] || (gameState.playerFrame && gameState.playerFrame.includes(toolId)));
  };

  let lastSavedFacilityPlayer = null;
  let lastSavedWb3dState = null;
  let lastSavedSadmState = null;

  function resetGameState() {
    gameState.hasEnteredFacility = false;
    gameState.isCheckedIn = false;
    gameState.operatorName = 'Engineer Apprentice';
    gameState.checkInTimestamp = null;
    if (gameState.durationInterval) {
      clearInterval(gameState.durationInterval);
      gameState.durationInterval = null;
    }
    gameState.budget = 150000;
    gameState.purchased = {};
    gameState.playerFrame = [];
    gameState.selectedSlot = 0;
    gameState.papersChecked = false;
    gameState.inventory = {
      pgt: false,
      pins: false,
      gyro: false,
      hex: false,
      damper: false,
      sadm: false
    };
    gameState.damperInstalled = false;
    gameState.subtask01Complete = false;
    gameState.subtask02Complete = false;
    gameState.commsDone = false;
    lastSavedFacilityPlayer = null;
    lastSavedWb3dState = null;
    lastSavedSadmState = null;
    if (workbench3DInstance) {
      try { workbench3DInstance.destroy(); } catch (e) {}
      workbench3DInstance = null;
    }
    if (sadm3DInstance) {
      try { sadm3DInstance.destroy(); } catch (e) {}
      sadm3DInstance = null;
    }
  }

  function autoSaveGame() {
    try {
      if (!gameState.hasEnteredFacility && !gameState.isCheckedIn && gameState.budget === 150000 && gameState.playerFrame.length === 0) {
        return;
      }

      let currentFacilityPlayer = null;
      if (facilityRoomInstance && facilityRoomInstance.player) {
        currentFacilityPlayer = {
          x: facilityRoomInstance.player.pos.x,
          y: facilityRoomInstance.player.pos.y,
          z: facilityRoomInstance.player.pos.z,
          yaw: facilityRoomInstance.player.yaw,
          pitch: facilityRoomInstance.player.pitch
        };
        lastSavedFacilityPlayer = currentFacilityPlayer;
      } else {
        currentFacilityPlayer = lastSavedFacilityPlayer;
      }

      if (workbench3DInstance && workbench3DInstance.getState) {
        lastSavedWb3dState = workbench3DInstance.getState();
      }
      if (sadm3DInstance && sadm3DInstance.getState) {
        lastSavedSadmState = sadm3DInstance.getState();
      }

      const savePayload = {
        version: 1,
        savedAt: Date.now(),
        gameState: {
          hasEnteredFacility: !!gameState.hasEnteredFacility,
          isCheckedIn: !!gameState.isCheckedIn,
          operatorName: gameState.operatorName || 'Engineer Apprentice',
          checkInTimestamp: gameState.checkInTimestamp ? gameState.checkInTimestamp.toISOString() : null,
          budget: gameState.budget,
          purchased: gameState.purchased || {},
          playerFrame: gameState.playerFrame || [],
          selectedSlot: gameState.selectedSlot || 0,
          papersChecked: !!gameState.papersChecked,
          inventory: gameState.inventory || {},
          damperInstalled: !!gameState.damperInstalled,
          subtask01Complete: !!gameState.subtask01Complete,
          subtask02Complete: !!gameState.subtask02Complete,
          commsDone: !!gameState.commsDone
        },
        facilityPlayer: currentFacilityPlayer,
        workbench3d: lastSavedWb3dState,
        sadm3d: lastSavedSadmState
      };

      localStorage.setItem(SAVE_KEY, JSON.stringify(savePayload));
      updateContinueButtonState();
    } catch (e) {
      console.warn('Auto-save error:', e);
    }
  }

  function updateContinueButtonState() {
    if (!btnContinue) return;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        btnContinue.disabled = true;
        if (continueBadge) continueBadge.classList.add('hidden');
        return;
      }

      const data = JSON.parse(raw);
      if (!data || !data.savedAt || !data.gameState) {
        btnContinue.disabled = true;
        if (continueBadge) continueBadge.classList.add('hidden');
        return;
      }

      btnContinue.disabled = false;
      if (continueBadge) {
        continueBadge.classList.remove('hidden');
        const diffMs = Math.max(0, Date.now() - data.savedAt);
        const mins = Math.floor(diffMs / 60000);
        if (mins < 1) {
          continueBadge.textContent = 'AUTO-SAVED: JUST NOW';
        } else if (mins < 60) {
          continueBadge.textContent = `AUTO-SAVED: ${mins}M AGO`;
        } else {
          const hours = Math.floor(mins / 60);
          continueBadge.textContent = `AUTO-SAVED: ${hours}H AGO`;
        }
      }
    } catch (e) {
      btnContinue.disabled = true;
      if (continueBadge) continueBadge.classList.add('hidden');
    }
  }

  function loadAutoSave() {
    playClick();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        showToast('No auto-save found. Starting fresh mission.', '⚠️');
        return;
      }
      const data = JSON.parse(raw);
      if (!data || !data.gameState) {
        showToast('Auto-save data corrupted.', '⚠️');
        return;
      }

      // 1. Restore gameState
      Object.assign(gameState, data.gameState);

      if (gameState.checkInTimestamp) {
        gameState.checkInTimestamp = new Date(gameState.checkInTimestamp);
        if (gameState.isCheckedIn) {
          if (gameState.durationInterval) clearInterval(gameState.durationInterval);
          gameState.durationInterval = setInterval(() => {
            if (!gameState.isCheckedIn || !gameState.checkInTimestamp) return;
            const diffMs = Date.now() - gameState.checkInTimestamp.getTime();
            const totalSec = Math.floor(diffMs / 1000);
            const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
            const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
            const ss = String(totalSec % 60).padStart(2, '0');
            if (sessionLogDuration) {
              sessionLogDuration.innerHTML = `<span>Active Working Duration:</span> <span>${hh}:${mm}:${ss}</span>`;
            }
          }, 1000);
        }
      }

      // 2. Cache 3D states
      lastSavedFacilityPlayer = data.facilityPlayer || null;
      lastSavedWb3dState = data.workbench3d || null;
      lastSavedSadmState = data.sadm3d || null;

      // 3. Switch directly to Facility room
      showScreen('facility');

      // 4. Restore 3D player position in facilityRoomInstance
      if (lastSavedFacilityPlayer && facilityRoomInstance && facilityRoomInstance.player) {
        facilityRoomInstance.player.pos.x = lastSavedFacilityPlayer.x;
        facilityRoomInstance.player.pos.y = lastSavedFacilityPlayer.y || 1.7;
        facilityRoomInstance.player.pos.z = lastSavedFacilityPlayer.z;
        if (typeof lastSavedFacilityPlayer.yaw === 'number') {
          facilityRoomInstance.player.yaw = lastSavedFacilityPlayer.yaw;
          facilityRoomInstance.player.pitch = lastSavedFacilityPlayer.pitch || 0;
        }
        if (facilityRoomInstance.camera) {
          facilityRoomInstance.camera.position.set(
            facilityRoomInstance.player.pos.x,
            facilityRoomInstance.player.pos.y,
            facilityRoomInstance.player.pos.z
          );
          facilityRoomInstance.camera.rotation.y = facilityRoomInstance.player.yaw;
          facilityRoomInstance.camera.rotation.x = facilityRoomInstance.player.pitch;
        }
      }

      // 5. Dismiss comms if already completed
      if (gameState.commsDone) {
        closeComms();
      }

      // 6. Update all UI components
      updatePlayerFrameUI();
      updateMissionChecklistUI();
      updateSessionSheetUI();
      renderMarketplace();
      updateWorkbenchUI();

      // 7. Update HUD Tasks
      if (gameState.isCheckedIn) {
        if (hudMainTaskCard) hudMainTaskCard.classList.add('completed');
        if (mainTaskStatusBadge) {
          mainTaskStatusBadge.textContent = 'CONTROL TAKEN';
          mainTaskStatusBadge.classList.remove('pending');
          mainTaskStatusBadge.classList.add('completed');
        }
        if (mainTaskHint) {
          mainTaskHint.textContent = 'Control authorized! Proceed to Laptop (Marketplace) & Workbench.';
        }
        if (subtaskCard01) {
          subtaskCard01.classList.remove('locked');
          if (gameState.subtask01Complete) {
            subtaskCard01.classList.remove('active');
            subtaskCard01.classList.add('done');
          } else {
            subtaskCard01.classList.add('active');
          }
        }
        if (subtaskPill01) subtaskPill01.textContent = gameState.subtask01Complete ? 'COMPLETED' : 'ACTIVE';

        if (subtaskCard02) {
          subtaskCard02.classList.remove('locked');
          if (gameState.subtask02Complete) {
            subtaskCard02.classList.remove('active');
            subtaskCard02.classList.add('done');
          } else {
            subtaskCard02.classList.add('active');
          }
        }
        if (subtaskPill02) subtaskPill02.textContent = gameState.subtask02Complete ? 'COMPLETED' : 'ACTIVE';
      }

      playSuccessChime();
      showToast(`Mission restored. Welcome back, ${gameState.operatorName}!`, '🚀');
    } catch (e) {
      console.error('Failed to load auto-save:', e);
      showToast('Error restoring saved game.', '⚠️');
    }
  }

  // --- Facility Controller Transmission Sequencer ---
  const commsDialogues = [
    "You are assigned to repair and assemble the minor parts of the Hubble Space Telescope",
    "The complete telescope has been largely assembled by senior engineers, but for practical experience as a fresher, you are required to handle this task.",
    "All the resources are provided in the research papers, and the assembly method has been outlined. Please read them carefully and complete the mission within the given time limit."
  ];

  let commsStep = 0;
  let commsActive = false;

  const commsOverlay = document.getElementById('facilityCommsOverlay');
  const commsDialogueText = document.getElementById('commsDialogueText');
  const commsProgressText = document.getElementById('commsProgressText');
  const btnCommsNext = document.getElementById('btnCommsNext');
  const btnCommsSkip = document.getElementById('btnCommsSkip');

  function initFacilityCommsSequence() {
    if (!commsOverlay || gameState.commsDone) return;
    commsStep = 0;
    commsActive = true;
    commsOverlay.classList.remove('hidden');
    displayCommsStep(0);
  }

  function displayCommsStep(index) {
    if (index >= commsDialogues.length) {
      closeComms();
      return;
    }

    playCommsChirp();
    const text = commsDialogues[index];
    if (commsDialogueText) commsDialogueText.textContent = `"${text}"`;
    if (commsProgressText) commsProgressText.textContent = `TRANSMISSION ${index + 1} / ${commsDialogues.length}`;

    // Web Speech API Voiceover (Voice of Chief Flight Controller)
    if (!isAudioMuted && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.02;
        utterance.pitch = 0.95;
        // Search for natural English voice
        const voices = window.speechSynthesis.getVoices();
        const enVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('David') || v.name.includes('Google') || v.name.includes('Male')));
        if (enVoice) utterance.voice = enVoice;
        window.speechSynthesis.speak(utterance);
      } catch (e) {}
    }
  }

  function nextCommsStep() {
    playClick();
    commsStep++;
    if (commsStep < commsDialogues.length) {
      displayCommsStep(commsStep);
    } else {
      closeComms();
    }
  }

  function closeComms() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    commsActive = false;
    gameState.commsDone = true;
    if (commsOverlay) commsOverlay.classList.add('hidden');
    autoSaveGame();
  }

  if (btnCommsNext) btnCommsNext.addEventListener('click', nextCommsStep);
  if (btnCommsSkip) btnCommsSkip.addEventListener('click', closeComms);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && commsActive && screens.facility?.classList.contains('active')) {
      const anyModalOpen = document.querySelector('.facility-modal-backdrop:not(.hidden)');
      if (!anyModalOpen) {
        e.preventDefault();
        nextCommsStep();
      }
    }
  });

  // --- Toast Notification Helper ---
  const toastNIO = document.getElementById('toastNIO');
  const toastMsg = document.getElementById('toastMsg');
  let toastTimer = null;

  function showToast(msg, icon = '☕') {
    if (!toastNIO) return;
    if (toastMsg) toastMsg.textContent = msg;
    const iconEl = toastNIO.querySelector('.toast-icon');
    if (iconEl) iconEl.textContent = icon;
    toastNIO.classList.remove('hidden');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastNIO.classList.add('hidden');
    }, 3500);
  }

  // --- Dynamic Facility Modals Manager ---
  const modals = {
    computer: document.getElementById('modalComputerSession'),
    laptop: document.getElementById('modalLaptopMarket'),
    papers: document.getElementById('modalResearchPapers'),
    workbench: document.getElementById('modalWorkbench')
  };

  function openModal(modalKey) {
    playClick();
    // Close any other open modal
    closeAllModals();

    const targetModal = modals[modalKey];
    if (targetModal) {
      targetModal.classList.remove('hidden');

      // Refresh specific content
      if (modalKey === 'computer') updateSessionSheetUI();
      else if (modalKey === 'laptop') renderMarketplace();
      else if (modalKey === 'papers') {
        gameState.papersChecked = true;
        updateMissionChecklistUI();
        autoSaveGame();
      }
      else if (modalKey === 'workbench') {
        updateWorkbenchUI();
        const view02 = document.getElementById('wbViewSubtask02');
        if (view02 && !view02.classList.contains('hidden')) {
          initOrResizeSadm3D();
        } else {
          initOrResizeWorkbench3D();
        }
      }
    }
  }

  function closeAllModals() {
    if (sadm3DInstance && sadm3DInstance.stopServoHum) {
      sadm3DInstance.stopServoHum();
    }
    Object.values(modals).forEach((m) => {
      if (m) m.classList.add('hidden');
    });
  }

  // Listen to 3D Event Dispatcher
  window.addEventListener('facilityInteract', (e) => {
    const detail = e.detail || {};
    const type = detail.type;

    if (type === 'computer') {
      openModal('computer');
    } else if (type === 'laptop') {
      if (!gameState.isCheckedIn) {
        showCenterCalmAlert("GSFC CLEARANCE REQUIRED", "Check in at the Computer Terminal first to authorize mechanical department access.", "🛡️");
        return;
      }
      openModal('laptop');
    } else if (type === 'papers') {
      openModal('papers');
    } else if (type === 'workbench') {
      if (!gameState.isCheckedIn) {
        showCenterCalmAlert("SECURITY PROTOCOL", "Check in at the Computer Terminal first to unlock the mechanical assembly station.", "🛡️");
        return;
      }
      openModal('workbench');
    } else if (type === 'coffee') {
      showToast('Hot Coffee. Essential fuel for NASA aerospace apprentices. (NIO)', '☕');
    } else if (type === 'hubble') {
      if (!gameState.isCheckedIn) {
        showCenterCalmAlert("EXAMINATION NOTICE", "Check in at the Computer Terminal first to view authorized maintenance diagnostics.", "🔭");
      } else if (!gameState.subtask01Complete) {
        showCenterCalmAlert("HST DIAGNOSTICS", "Bay 2 Gyro Recess requires RSU-02 replacement. Proceed to Workbench on Desk 01.", "🔭");
      } else if (!gameState.subtask02Complete) {
        showCenterCalmAlert("HST DIAGNOSTICS", "Solar Array Drive hinge slipping. Service SADM latch & damper on Desk 01.", "☀️");
      } else {
        showToast('Hubble Space Telescope: All mechanical assemblies certified and operational! Proceed to Check-Out.', '✅');
      }
    } else if (type === 'console') {
      showToast('Mission Computer Terminal Online: Systems nominal.', '💻');
    }
  });

  // Close buttons on all modals
  ['btnCloseComputerModal', 'btnCloseLaptopModal', 'btnClosePapersModal', 'btnCloseWorkbenchModal', 'btnCloseDebriefModal'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', closeAllModals);
  });

  const btnDebriefExplore = document.getElementById('btnDebriefExplore');
  const btnDebriefMainMenu = document.getElementById('btnDebriefMainMenu');
  if (btnDebriefExplore) {
    btnDebriefExplore.addEventListener('click', () => {
      playClick();
      closeAllModals();
      showToast('Mission certified! Feel free to explore the cleanroom facility.', '🚀');
    });
  }
  if (btnDebriefMainMenu) {
    btnDebriefMainMenu.addEventListener('click', () => {
      playClick();
      closeAllModals();
      showScreen('menu');
      updateContinueButtonState();
    });
  }

  // Backdrop click closes modal
  document.querySelectorAll('.facility-modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAllModals();
    });
  });

  // =========================================================================
  // 1. COMPUTER CHECK-IN & SESSION SHEET
  // =========================================================================
  const sessionSheetClock = document.getElementById('sessionSheetClock');
  const inputOperatorName = document.getElementById('inputOperatorName');
  const btnPerformCheckIn = document.getElementById('btnPerformCheckIn');
  const btnPerformCheckOut = document.getElementById('btnPerformCheckOut');
  const sessionStatusBanner = document.getElementById('sessionStatusBanner');
  const sessionStatusLabel = document.getElementById('sessionStatusLabel');
  const sessionLogCheckinTime = document.getElementById('sessionLogCheckinTime');
  const sessionLogDuration = document.getElementById('sessionLogDuration');

  // Main Task & Subtask HUD Elements
  const hudMainTaskCard = document.getElementById('hudMainTaskCard');
  const mainTaskStatusBadge = document.getElementById('mainTaskStatusBadge');
  const mainTaskHint = document.getElementById('mainTaskHint');
  const subtaskCard01 = document.getElementById('subtaskCard01');
  const subtaskPill01 = document.getElementById('subtaskPill01');
  const subtaskCard02 = document.getElementById('subtaskCard02');
  const subtaskPill02 = document.getElementById('subtaskPill02');
  const hudBudgetChip = document.getElementById('hudBudgetChip');

  // Live Clock on Session Sheet
  function updateSessionClock() {
    if (!sessionSheetClock) return;
    const now = new Date();
    const utcStr = now.toUTCString().replace('GMT', 'UTC');
    sessionSheetClock.value = utcStr;
  }
  setInterval(updateSessionClock, 1000);
  updateSessionClock();

  function updateSessionSheetUI() {
    if (inputOperatorName) inputOperatorName.value = gameState.operatorName;

    if (gameState.isCheckedIn) {
      if (sessionStatusBanner) {
        sessionStatusBanner.classList.add('checked');
        const dot = sessionStatusBanner.querySelector('.status-indicator-dot');
        if (dot) {
          dot.classList.remove('not-checked');
          dot.classList.add('checked');
        }
      }
      if (sessionStatusLabel) sessionStatusLabel.textContent = 'STATUS: CHECKED IN (ACTIVE WORK SHIFT)';
      if (btnPerformCheckIn) {
        btnPerformCheckIn.disabled = true;
        btnPerformCheckIn.classList.add('disabled');
      }
      if (btnPerformCheckOut) {
        btnPerformCheckOut.disabled = false;
        btnPerformCheckOut.classList.remove('disabled');
      }
    } else {
      if (sessionStatusBanner) {
        sessionStatusBanner.classList.remove('checked');
        const dot = sessionStatusBanner.querySelector('.status-indicator-dot');
        if (dot) {
          dot.classList.remove('checked');
          dot.classList.add('not-checked');
        }
      }
      if (sessionStatusLabel) sessionStatusLabel.textContent = 'STATUS: NOT CHECKED IN (VISITOR / PENDING)';
      if (btnPerformCheckIn) {
        btnPerformCheckIn.disabled = false;
        btnPerformCheckIn.classList.remove('disabled');
      }
      if (btnPerformCheckOut) {
        btnPerformCheckOut.disabled = true;
        btnPerformCheckOut.classList.add('disabled');
      }
    }
  }

  if (btnPerformCheckIn) {
    btnPerformCheckIn.addEventListener('click', () => {
      playClick();
      playSuccessChime();

      gameState.isCheckedIn = true;
      if (inputOperatorName && inputOperatorName.value.trim()) {
        gameState.operatorName = inputOperatorName.value.trim();
      }
      gameState.checkInTimestamp = new Date();

      if (sessionLogCheckinTime) {
        sessionLogCheckinTime.innerHTML = `<span>Check-in Timestamp:</span> <span>${gameState.checkInTimestamp.toLocaleTimeString()} UTC</span>`;
      }

      // Start duration counter
      if (gameState.durationInterval) clearInterval(gameState.durationInterval);
      gameState.durationInterval = setInterval(() => {
        if (!gameState.isCheckedIn || !gameState.checkInTimestamp) return;
        const diffMs = Date.now() - gameState.checkInTimestamp.getTime();
        const totalSec = Math.floor(diffMs / 1000);
        const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
        const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
        const ss = String(totalSec % 60).padStart(2, '0');
        if (sessionLogDuration) {
          sessionLogDuration.innerHTML = `<span>Active Working Duration:</span> <span>${hh}:${mm}:${ss}</span>`;
        }
      }, 1000);

      updateSessionSheetUI();

      // Update Main Task: "Take control of mechanical department" -> COMPLETE!
      if (hudMainTaskCard) hudMainTaskCard.classList.add('completed');
      if (mainTaskStatusBadge) {
        mainTaskStatusBadge.textContent = 'CONTROL TAKEN';
        mainTaskStatusBadge.classList.remove('pending');
        mainTaskStatusBadge.classList.add('completed');
      }
      if (mainTaskHint) {
        mainTaskHint.textContent = 'Control authorized! Proceed to Laptop (Marketplace) & Workbench.';
      }

      // Unlock Subtasks
      if (subtaskCard01) {
        subtaskCard01.classList.remove('locked');
        subtaskCard01.classList.add('active');
      }
      if (subtaskPill01) subtaskPill01.textContent = 'ACTIVE';

      if (subtaskCard02) {
        subtaskCard02.classList.remove('locked');
        subtaskCard02.classList.add('active');
      }
      if (subtaskPill02) subtaskPill02.textContent = 'ACTIVE';

      updateMissionChecklistUI();
      showToast(`Welcome ${gameState.operatorName}. Mechanical Department control authorized!`, '✅');
      autoSaveGame();
    });
  }

  if (btnPerformCheckOut) {
    btnPerformCheckOut.addEventListener('click', () => {
      if (!gameState.isCheckedIn) return;
      playClick();
      playCheckoutStamp();
      gameState.isCheckedIn = false;
      if (gameState.durationInterval) clearInterval(gameState.durationInterval);
      updateMissionChecklistUI();
      closeAllModals();
      autoSaveGame();

      if (gameState.subtask01Complete && gameState.subtask02Complete) {
        showMissionAccomplishedDebrief();
      } else {
        showToast('Checked out of GSFC Cleanroom session.', '📋');
      }
    });
  }

  function showMissionAccomplishedDebrief() {
    playMissionAccomplished();
    const modal = document.getElementById('modalMissionAccomplished');
    const opEl = document.getElementById('debriefOperatorName');
    const durEl = document.getElementById('debriefDuration');
    const budEl = document.getElementById('debriefBudget');

    if (opEl) opEl.textContent = gameState.operatorName;
    if (durEl && sessionLogDuration) {
      durEl.textContent = sessionLogDuration.querySelector('span:last-child')?.textContent || '00:08:42';
    }
    if (budEl) budEl.textContent = `$${gameState.budget.toLocaleString()}`;

    if (modal) modal.classList.remove('hidden');
  }

  // =========================================================================
  // 2. LAPTOP MARKETPLACE & THE PLAYER'S FRAME (MAX 5 INSTRUMENTS)
  // =========================================================================
  const marketRemainingBudget = document.getElementById('marketRemainingBudget');
  const marketItemsGrid = document.getElementById('marketItemsGrid');
  const hudTopBudget = document.getElementById('hudTopBudget');
  const playerFrameSlots = document.getElementById('playerFrameSlots');
  const frameCountBadge = document.getElementById('frameCountBadge');
  const frameAlertBanner = document.getElementById('frameAlertBanner');

  const marketCatalog = [
    {
      id: 'pgt',
      name: 'Pistol Grip Torque Wrench (PGT)',
      shortName: 'PGT Torque Wrench',
      keyLabel: 'p',
      category: 'tool',
      price: 18500,
      image: 'assets/images/image 2.png',
      desc: 'Precision computerized micro-torque driver with calibrated breakaway limiter for delicate flight bolts.'
    },
    {
      id: 'pins',
      name: 'Alignment Guide Pin Set',
      shortName: 'Alignment Pin',
      keyLabel: 'A',
      category: 'tool',
      price: 4200,
      image: 'assets/images/image 3.png',
      desc: 'High-tensile titanium alignment pins to guide canister insertion into Aft Shroud without rail damage.'
    },
    {
      id: 'gyro',
      name: 'RSU-02 Gyroscope Canister',
      shortName: 'Gyro Canister',
      keyLabel: 'G',
      category: 'part',
      price: 45000,
      image: 'assets/images/tool_gyro.svg',
      desc: 'Rate Sensing Unit containing dual high-inertia spinning rotors for telescope pointing.'
    },
    {
      id: 'hex',
      name: 'Drive Latch Hex Key (5mm)',
      shortName: 'Hex Key 5mm',
      keyLabel: 'H',
      category: 'tool',
      price: 2800,
      image: 'assets/images/tool_hex.svg',
      desc: 'Non-magnetic Beryllium-Copper aerospace hex driver for unlocking solar array drive shafts.'
    },
    {
      id: 'damper',
      name: 'Thermal Damper Clip & Lube',
      shortName: 'Damper Clip',
      keyLabel: 'D',
      category: 'tool',
      price: 6500,
      image: 'assets/images/tool_damper.svg',
      desc: 'Viscoelastic damping clip and space-rated grease to isolate solar panel thermal shock oscillations.'
    },
    {
      id: 'sadm',
      name: 'SADM Solar Drive Gear & Hinge',
      shortName: 'SADM Drive Gear',
      keyLabel: 'S',
      category: 'part',
      price: 38000,
      image: 'assets/images/tool_sadm.svg',
      desc: 'Motorized bi-stem drive mechanism that rotates the primary solar array wings to face the Sun.'
    }
  ];

  // --- THE PLAYER'S FRAME CONTROLLER ---
  function updatePlayerFrameUI() {
    if (hudTopBudget) {
      hudTopBudget.textContent = gameState.budget.toFixed(2);
    }
    if (hudBudgetChip) {
      hudBudgetChip.textContent = `BUDGET: $${gameState.budget.toLocaleString()}`;
    }
    if (marketRemainingBudget) {
      marketRemainingBudget.textContent = `$${gameState.budget.toLocaleString()}`;
    }

    if (!playerFrameSlots) return;
    playerFrameSlots.innerHTML = '';

    // Only render the equipped instruments (no empty boxes, no glow)
    gameState.playerFrame.forEach((itemId, i) => {
      const item = marketCatalog.find(c => c.id === itemId);
      if (!item) return;

      const slotEl = document.createElement('div');
      slotEl.className = 'frame-slot-item';
      slotEl.setAttribute('data-slot', i);
      slotEl.setAttribute('data-id', item.id);
      slotEl.title = `${item.name} (Click or press [R] to drop)`;

      slotEl.innerHTML = `
        <img src="${item.image}" alt="${item.name}" class="slot-tool-img">
        <span class="slot-key-label">${item.keyLabel}</span>
      `;

      // Click on tool drops it
      slotEl.addEventListener('click', () => {
        gameState.selectedSlot = i;
        dropInstrument(item.id);
      });

      playerFrameSlots.appendChild(slotEl);
    });

    // Sync inventory map for workbench compatibility
    marketCatalog.forEach(it => {
      gameState.inventory[it.id] = gameState.playerFrame.includes(it.id);
    });
  }

  // --- DROP INSTRUMENT ACTION ---
  function dropInstrument(itemId) {
    const idx = gameState.playerFrame.indexOf(itemId);
    if (idx === -1) return;

    const item = marketCatalog.find(c => c.id === itemId);
    const itemName = item ? item.shortName : itemId;

    // Remove from frame
    gameState.playerFrame.splice(idx, 1);
    gameState.inventory[itemId] = false;

    // Adjust selected slot if needed
    if (gameState.selectedSlot >= gameState.playerFrame.length) {
      gameState.selectedSlot = Math.max(0, gameState.playerFrame.length - 1);
    }

    playRadioBeep(520, 0.12, 'sine');
    showToast(`Dropped ${itemName}. Available to EQUIP in Market.`, '📦');

    updatePlayerFrameUI();
    renderMarketplace();
    updateWorkbenchUI();
    autoSaveGame();
  }

  // --- EQUIP INSTRUMENT ACTION (FROM MARKET) ---
  function equipInstrument(itemId) {
    if (gameState.playerFrame.length >= 5) {
      alert("Inventory frame full (maximum 5 instruments). Press [R] to drop an instrument first!");
      return;
    }

    if (!gameState.playerFrame.includes(itemId)) {
      gameState.playerFrame.push(itemId);
      gameState.inventory[itemId] = true;
    }

    const item = marketCatalog.find(c => c.id === itemId);
    const itemName = item ? item.shortName : itemId;

    playSuccessChime();
    showToast(`Equipped ${itemName} to frame.`, '🎒');

    updatePlayerFrameUI();
    renderMarketplace();
    updateWorkbenchUI();
    autoSaveGame();
  }

  // --- BUY MARKET ITEM ACTION ---
  function buyMarketItem(item) {
    if (gameState.budget < item.price) {
      alert(`Requisition Denied: Insufficient budget for ${item.name}. Remaining: $${gameState.budget.toLocaleString()}`);
      return;
    }

    playClick();
    playRadioBeep(980, 0.1, 'sine');

    gameState.budget -= item.price;
    gameState.purchased[item.id] = true;

    // Add to player frame if under capacity (5)
    if (gameState.playerFrame.length < 5) {
      gameState.playerFrame.push(item.id);
      gameState.inventory[item.id] = true;
      showToast(`Acquired & equipped: ${item.shortName} to frame.`, '📦');
    } else {
      showToast(`Acquired: ${item.shortName}. Frame is full (5/5) — use [R] to drop a tool to equip it.`, '⚠️');
    }

    renderMarketplace();
    updatePlayerFrameUI();
    updateWorkbenchUI();
    autoSaveGame();
  }

  // --- RENDER MARKETPLACE ---
  function renderMarketplace() {
    if (marketRemainingBudget) {
      marketRemainingBudget.textContent = `$${gameState.budget.toLocaleString()}`;
    }

    if (!marketItemsGrid) return;
    marketItemsGrid.innerHTML = '';

    marketCatalog.forEach((item) => {
      const isPurchased = !!gameState.purchased[item.id];
      const isEquipped = gameState.playerFrame.includes(item.id);

      const card = document.createElement('div');
      card.className = 'market-item-card';

      let buttonHtml = '';
      if (!isPurchased) {
        buttonHtml = `
          <button class="btn-buy-item" data-action="buy" data-id="${item.id}">
            REQUISITION [-$${item.price.toLocaleString()}]
          </button>
        `;
      } else if (isEquipped) {
        buttonHtml = `
          <div class="market-equipped-group">
            <span class="market-equipped-tag">EQUIPPED (IN FRAME)</span>
            <button class="btn-drop-market" data-action="drop" data-id="${item.id}" title="Drop this tool [R]">
              DROP [R]
            </button>
          </div>
        `;
      } else {
        // Purchased but currently dropped: SHOW EQUIP BUTTON!
        buttonHtml = `
          <button class="btn-buy-item btn-equip-item" data-action="equip" data-id="${item.id}">
            EQUIP TO FRAME
          </button>
        `;
      }

      card.innerHTML = `
        <div style="display: flex; gap: 14px; align-items: center;">
          <img src="${item.image}" alt="${item.name}" style="width: 48px; height: 64px; object-fit: contain; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));">
          <div>
            <div class="item-badge-row">
              <span class="item-category-tag ${item.category}">${item.category.toUpperCase()}</span>
              <span class="item-price">${isPurchased ? 'OWNED' : `$${item.price.toLocaleString()}`}</span>
            </div>
            <h4 class="item-name">${item.name}</h4>
            <p class="item-desc">${item.desc}</p>
          </div>
        </div>
        ${buttonHtml}
      `;

      // Event delegation for card buttons
      const btnBuy = card.querySelector('[data-action="buy"]');
      if (btnBuy) {
        btnBuy.addEventListener('click', () => buyMarketItem(item));
      }

      const btnEquip = card.querySelector('[data-action="equip"]');
      if (btnEquip) {
        btnEquip.addEventListener('click', () => equipInstrument(item.id));
      }

      const btnDrop = card.querySelector('[data-action="drop"]');
      if (btnDrop) {
        btnDrop.addEventListener('click', () => dropInstrument(item.id));
      }

      marketItemsGrid.appendChild(card);
    });
  }

  // =========================================================================
  // 3. RESEARCH & ASSEMBLY PAPERS (Technical Memorandum)
  // =========================================================================
  const paperTabs = document.querySelectorAll('.paper-tab');
  const paperPages = document.querySelectorAll('.paper-page');

  paperTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      playClick();
      paperTabs.forEach(t => t.classList.remove('active'));
      paperPages.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetId = tab.getAttribute('data-tab');
      const targetPage = document.getElementById(targetId);
      if (targetPage) targetPage.classList.add('active');
    });
  });

  // =========================================================================
  // 4. ASSEMBLY WORKBENCH INTERACTION & 3D CALIBRATION
  // =========================================================================
  let workbench3DInstance = null;

  function initOrResizeWorkbench3D() {
    const container = document.getElementById('wb3dCanvasContainer');
    if (!container) return;

    if (!workbench3DInstance && window.Workbench3D) {
      workbench3DInstance = new window.Workbench3D('wb3dCanvasContainer', {
        onComplete: () => {
          gameState.subtask01Complete = true;
          updateMissionChecklistUI();
          updateWorkbenchUI();

          if (subtaskCard01) {
            subtaskCard01.classList.remove('active');
            subtaskCard01.classList.add('done');
          }
          if (subtaskPill01) subtaskPill01.textContent = 'COMPLETED';

          showToast('SUBTASK 01 COMPLETE: RSU-02 Gyroscope Mounted and Torqued to 30 N·m!', '🚀');
          autoSaveGame();
        }
      });
      if (lastSavedWb3dState && workbench3DInstance.restoreState) {
        workbench3DInstance.restoreState(lastSavedWb3dState);
      }
    } else if (workbench3DInstance) {
      if (lastSavedWb3dState && workbench3DInstance.restoreState) {
        workbench3DInstance.restoreState(lastSavedWb3dState);
      }
      setTimeout(() => workbench3DInstance.onResize(), 60);
    }
  }

  let sadm3DInstance = null;

  function initOrResizeSadm3D() {
    const container = document.getElementById('wb3dCanvasContainerSadm');
    if (!container) return;

    if (!sadm3DInstance && window.Sadm3D) {
      sadm3DInstance = new window.Sadm3D('wb3dCanvasContainerSadm', {
        onComplete: () => {
          gameState.subtask02Complete = true;
          gameState.damperInstalled = true;
          updateMissionChecklistUI();
          updateWorkbenchUI();

          if (subtaskCard02) {
            subtaskCard02.classList.remove('active');
            subtaskCard02.classList.add('done');
          }
          if (subtaskPill02) subtaskPill02.textContent = 'COMPLETED';

          showToast('TASK 02 COMPLETE: Solar Array Drive Serviced, Damped, and Synchronized!', '☀️');
          autoSaveGame();
        }
      });
      if (lastSavedSadmState && sadm3DInstance.restoreState) {
        sadm3DInstance.restoreState(lastSavedSadmState);
      }
    } else if (sadm3DInstance) {
      if (lastSavedSadmState && sadm3DInstance.restoreState) {
        sadm3DInstance.restoreState(lastSavedSadmState);
      }
      setTimeout(() => sadm3DInstance.onResize(), 60);
    }
  }

  // Workbench Navigation Tabs
  const tabSubtask01 = document.getElementById('tabSubtask01');
  const tabSubtask02 = document.getElementById('tabSubtask02');
  const wbViewSubtask01 = document.getElementById('wbViewSubtask01');
  const wbViewSubtask02 = document.getElementById('wbViewSubtask02');

  if (tabSubtask01 && tabSubtask02 && wbViewSubtask01 && wbViewSubtask02) {
    tabSubtask01.addEventListener('click', () => {
      playClick();
      if (sadm3DInstance && sadm3DInstance.stopServoHum) {
        sadm3DInstance.stopServoHum();
      }
      tabSubtask01.classList.add('active');
      tabSubtask02.classList.remove('active');
      wbViewSubtask01.classList.remove('hidden');
      wbViewSubtask02.classList.add('hidden');
      initOrResizeWorkbench3D();
    });

    tabSubtask02.addEventListener('click', () => {
      playClick();
      if (!gameState.subtask01Complete) {
        showCenterCalmAlert("SEQUENCE PROTOCOL", "Complete Sub-Task 01 (RSU-02 Gyroscope Assembly) before servicing Solar Array Drive.", "⚙️");
        return;
      }
      tabSubtask02.classList.add('active');
      tabSubtask01.classList.remove('active');
      wbViewSubtask02.classList.remove('hidden');
      wbViewSubtask01.classList.add('hidden');
      initOrResizeSadm3D();
    });
  }

  const gyroPartStatus = document.getElementById('gyroPartStatus');
  const wbGyroOverallDot = document.getElementById('wbGyroOverallDot');
  const reqGyroPart = document.getElementById('reqGyroPart');
  const reqPGTTool = document.getElementById('reqPGTTool');
  const reqGuidePins = document.getElementById('reqGuidePins');

  const sadmPartStatus = document.getElementById('sadmPartStatus');
  const wbSadmOverallDot = document.getElementById('wbSadmOverallDot');
  const reqSadmPart = document.getElementById('reqSadmPart');
  const reqHexKey = document.getElementById('reqHexKey');
  const reqDamperClip = document.getElementById('reqDamperClip');
  const damperClipStatusTxt = document.getElementById('damperClipStatusTxt');
  const btnInstallDamper = document.getElementById('btnInstallDamper');
  const btnServiceSadm = document.getElementById('btnServiceSadm');

  function updateWorkbenchUI() {
    if (tabSubtask02) {
      if (!gameState.subtask01Complete) {
        tabSubtask02.classList.add('locked');
        tabSubtask02.title = "LOCKED: Complete Subtask 01 (Gyroscope) first";
      } else {
        tabSubtask02.classList.remove('locked');
        tabSubtask02.title = "";
      }
    }

    // 1. Gyro Requirements Tags in Footer
    const hasGyro = gameState.inventory.gyro;
    const hasPGT = gameState.inventory.pgt;
    const hasPins = gameState.inventory.pins;

    if (reqGyroPart) reqGyroPart.classList.toggle('ready', hasGyro);
    if (reqPGTTool) reqPGTTool.classList.toggle('ready', hasPGT);
    if (reqGuidePins) reqGuidePins.classList.toggle('ready', hasPins);

    if (gyroPartStatus) {
      if (gameState.subtask01Complete) {
        gyroPartStatus.textContent = 'MOUNTED & TORQUED TO 30 N·m [DONE]';
        gyroPartStatus.style.color = '#10b981';
        if (wbGyroOverallDot) wbGyroOverallDot.style.background = '#10b981';
      } else {
        gyroPartStatus.textContent = '3D PRECISION ASSEMBLY BAY ACTIVE';
        gyroPartStatus.style.color = '#38bdf8';
        if (wbGyroOverallDot) wbGyroOverallDot.style.background = '#38bdf8';
      }
    }

    // 2. SADM Requirements Tags in Footer
    const hasSadm = gameState.inventory.sadm;
    const hasHex = gameState.inventory.hex;
    const hasDamper = gameState.inventory.damper;

    if (reqSadmPart) reqSadmPart.classList.toggle('ready', hasSadm);
    if (reqHexKey) reqHexKey.classList.toggle('ready', hasHex);
    if (reqDamperClip) reqDamperClip.classList.toggle('ready', hasDamper);

    if (sadmPartStatus) {
      if (gameState.subtask02Complete) {
        sadmPartStatus.textContent = 'LATCHED, DAMPED & CALIBRATED [DONE]';
        sadmPartStatus.style.color = '#10b981';
        if (wbSadmOverallDot) wbSadmOverallDot.style.background = '#10b981';
      } else {
        sadmPartStatus.textContent = '3D SOLAR DRIVE STATION ACTIVE';
        sadmPartStatus.style.color = '#38bdf8';
        if (wbSadmOverallDot) wbSadmOverallDot.style.background = '#38bdf8';
      }
    }

    updateReqItem(reqSadmPart, hasSadm);
    updateReqItem(reqHexKey, hasHex);
    updateReqItem(reqDamperClip, hasDamper);

    if (btnInstallDamper) {
      btnInstallDamper.disabled = !hasDamper || gameState.damperInstalled || gameState.subtask02Complete;
    }

    if (damperClipStatusTxt) {
      damperClipStatusTxt.textContent = gameState.damperInstalled ? 'Damper Clip: INSTALLED & LUBRICATED' : 'Damper Clip: NOT INSTALLED';
      damperClipStatusTxt.style.color = gameState.damperInstalled ? '#10b981' : '#f59e0b';
    }

    if (btnServiceSadm) {
      const eligible = hasSadm && hasHex && gameState.damperInstalled && !gameState.subtask02Complete;
      btnServiceSadm.disabled = !eligible;
      if (gameState.subtask02Complete) {
        btnServiceSadm.textContent = 'SERVICED & LATCHED [COMPLETED]';
        btnServiceSadm.classList.add('assembled');
      }
    }
  }

  function updateReqItem(el, hasItem) {
    if (!el) return;
    const valEl = el.querySelector('.req-val');
    if (valEl) {
      valEl.textContent = hasItem ? 'Present' : 'Missing';
      valEl.className = `req-val ${hasItem ? 'ok' : 'missing'}`;
    }
  }

  if (btnInstallDamper) {
    btnInstallDamper.addEventListener('click', () => {
      playClick();
      playRadioBeep(750, 0.15, 'sine');
      gameState.damperInstalled = true;
      updateWorkbenchUI();
      showToast('Thermal Damper Clip successfully installed over SADM hinge.', '🔧');
    });
  }

  if (btnServiceSadm) {
    btnServiceSadm.addEventListener('click', () => {
      playClick();
      playSuccessChime();

      gameState.subtask02Complete = true;
      updateWorkbenchUI();

      // Update Subtask 02 Card on HUD
      if (subtaskCard02) {
        subtaskCard02.classList.remove('active');
        subtaskCard02.classList.add('done');
      }
      if (subtaskPill02) subtaskPill02.textContent = 'COMPLETED';

      showToast('SUBTASK 02 COMPLETE: Solar Array Drive Mechanism Serviced & Latched!', '🌟');
      updateMissionChecklistUI();
    });
  }

  // --- Mission Checklist Syncer ---
  const chkCheckIn = document.getElementById('chkCheckIn');
  const chkCheckInIcon = document.getElementById('chkCheckInIcon');
  const chkAssembleReport = document.getElementById('chkAssembleReport');
  const chkReportIcon = document.getElementById('chkReportIcon');
  const chkGyroAssembly = document.getElementById('chkGyroAssembly');
  const chkGyroIcon = document.getElementById('chkGyroIcon');
  const chkSadmAssembly = document.getElementById('chkSadmAssembly');
  const chkSadmIcon = document.getElementById('chkSadmIcon');
  const btnFacilitySettings = document.getElementById('btnFacilitySettings');
  const btnFacilityRestart = document.getElementById('btnFacilityRestart');
  const btnFacilityQuit = document.getElementById('btnFacilityQuit');
  const btnWbRestart = document.getElementById('btnWbRestart');
  const btnWbQuit = document.getElementById('btnWbQuit');
  const btnSettingsRestartMission = document.getElementById('btnSettingsRestartMission');
  const btnSettingsQuitMenu = document.getElementById('btnSettingsQuitMenu');

  if (btnFacilitySettings) {
    btnFacilitySettings.addEventListener('click', () => {
      playClick();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      captureBaselineSettings();
      showScreen('settings');
    });
  }

  function performFullMissionRestart() {
    playClick();

    // 1. Clear saved progress in localStorage
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (e) {
      console.warn('Auto-save clearance error:', e);
    }

    // 2. Clear state variables
    resetGameState();

    // 3. Reset 3D interactive bay instances if active
    if (workbench3DInstance) {
      try { workbench3DInstance.destroy(); } catch (e) {}
      workbench3DInstance = null;
    }
    if (sadm3DInstance) {
      try { sadm3DInstance.destroy(); } catch (e) {}
      sadm3DInstance = null;
    }

    // 4. Reset Facility 3D room player coordinates and telemetry visuals
    if (facilityRoomInstance) {
      if (facilityRoomInstance.player) {
        facilityRoomInstance.player.pos.set(0, 1.7, 4.2);
        facilityRoomInstance.player.yaw = 0;
        facilityRoomInstance.player.pitch = 0;
      }
      if (facilityRoomInstance.camera) {
        facilityRoomInstance.camera.position.set(0, 1.7, 4.2);
        facilityRoomInstance.camera.rotation.set(0, 0, 0);
      }
      if (typeof facilityRoomInstance.updateMissionVisuals === 'function') {
        facilityRoomInstance.updateMissionVisuals(gameState);
      }
    }

    // 5. Close any open overlays or modals
    closeAllModals();

    // 6. Reset HUD indicators & frames
    const hudTopBudget = document.getElementById('hudTopBudget');
    if (hudTopBudget) hudTopBudget.textContent = '150000.00';
    const marketRemainingBudget = document.getElementById('marketRemainingBudget');
    if (marketRemainingBudget) marketRemainingBudget.textContent = '$150,000';

    updatePlayerFrameUI();
    updateMissionChecklistUI();
    updateSessionSheetUI();
    renderMarketplace();
    updateWorkbenchUI();
    updateContinueButtonState();

    // Reset comms dialogue sequencer
    commsStep = 0;
    commsActive = false;

    // Reset task badges on HUD
    if (hudMainTaskCard) hudMainTaskCard.classList.remove('completed');
    if (mainTaskStatusBadge) {
      mainTaskStatusBadge.textContent = 'PENDING CHECK-IN';
      mainTaskStatusBadge.classList.remove('completed');
      mainTaskStatusBadge.classList.add('pending');
    }
    if (mainTaskHint) {
      mainTaskHint.textContent = 'Walk to Desk 01 and check in on the Computer to begin.';
    }
    if (subtaskCard01) {
      subtaskCard01.classList.remove('active', 'done');
      subtaskCard01.classList.add('locked');
    }
    if (subtaskPill01) subtaskPill01.textContent = 'LOCKED';
    if (subtaskCard02) {
      subtaskCard02.classList.remove('active', 'done');
      subtaskCard02.classList.add('locked');
    }
    if (subtaskPill02) subtaskPill02.textContent = 'LOCKED';

    playSuccessChime();
    showToast('MISSION RESTARTED: Clean slate initialized. Budget reset to $150,000.00.', '🔄');
  }

  function performQuitToMenu() {
    playClick();
    // Auto-save current progress so Continue is available on menu
    autoSaveGame();

    // Release pointer lock
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }

    // Close any open modals
    closeAllModals();

    // Navigate to menu
    showScreen('menu');
    updateContinueButtonState();
    showToast('Returned to Main Menu. Mission progress auto-saved.', '🚪');
  }

  if (btnFacilityRestart) {
    btnFacilityRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      playClick();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      showConfirmation(
        'RESTART MISSION FROM SCRATCH? All saved progress, inventory, and telemetry will be reset. Budget restores to $150,000.00.',
        () => {
          performFullMissionRestart();
        }
      );
    });
  }

  if (btnFacilityQuit) {
    btnFacilityQuit.addEventListener('click', (e) => {
      e.stopPropagation();
      performQuitToMenu();
    });
  }

  if (btnWbRestart) {
    btnWbRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      playClick();
      showConfirmation(
        'RESTART MISSION FROM SCRATCH? All saved progress, inventory, and telemetry will be reset. Budget restores to $150,000.00.',
        () => {
          performFullMissionRestart();
        }
      );
    });
  }

  if (btnWbQuit) {
    btnWbQuit.addEventListener('click', (e) => {
      e.stopPropagation();
      performQuitToMenu();
    });
  }

  if (btnSettingsRestartMission) {
    btnSettingsRestartMission.addEventListener('click', () => {
      playClick();
      showConfirmation(
        'RESTART MISSION FROM SCRATCH? All saved progress, inventory, and telemetry will be reset. Budget restores to $150,000.00.',
        () => {
          performFullMissionRestart();
          showScreen('facility');
        }
      );
    });
  }

  if (btnSettingsQuitMenu) {
    btnSettingsQuitMenu.addEventListener('click', () => {
      performQuitToMenu();
    });
  }

  function updateMissionChecklistUI() {
    if (chkCheckInIcon && chkCheckIn) {
      if (gameState.isCheckedIn) {
        chkCheckInIcon.textContent = '✓';
        chkCheckIn.classList.add('done');
      } else {
        chkCheckInIcon.textContent = '○';
        chkCheckIn.classList.remove('done');
      }
    }

    if (chkReportIcon && chkAssembleReport) {
      if (gameState.papersChecked) {
        chkReportIcon.textContent = '✓';
        chkAssembleReport.classList.add('done');
      } else {
        chkReportIcon.textContent = '○';
        chkAssembleReport.classList.remove('done');
      }
    }

    if (chkGyroIcon && chkGyroAssembly) {
      if (gameState.subtask01Complete) {
        chkGyroIcon.textContent = '✓';
        chkGyroAssembly.classList.add('done');
      } else {
        chkGyroIcon.textContent = '○';
        chkGyroAssembly.classList.remove('done');
      }
    }

    if (chkSadmIcon && chkSadmAssembly) {
      if (gameState.subtask02Complete) {
        chkSadmIcon.textContent = '✓';
        chkSadmAssembly.classList.add('done');
      } else {
        chkSadmIcon.textContent = '○';
        chkSadmAssembly.classList.remove('done');
      }
    }

    // When both subtasks are finished, update the top HUD to reflect Mandatory Check-Out
    const mainTaskEl = document.getElementById('hudMainTaskText');
    const subTaskEl = document.getElementById('hudSubTaskText');
    if (gameState.subtask01Complete && gameState.subtask02Complete) {
      if (mainTaskEl) {
        mainTaskEl.textContent = "ALL REPAIRS VERIFIED: MANDATORY SHIFT CHECK-OUT";
        mainTaskEl.style.color = "#10b981";
      }
      if (subTaskEl) {
        subTaskEl.textContent = "Return to Computer Terminal to sign out and log mission shift";
        subTaskEl.style.color = "#38bdf8";
      }
    } else {
      if (mainTaskEl) {
        mainTaskEl.textContent = "Take controlled of mechanical department";
        mainTaskEl.style.color = "";
      }
      if (subTaskEl) {
        subTaskEl.textContent = "Fixed-head star tracker & rate gyro assembly";
        subTaskEl.style.color = "";
      }
    }

    if (facilityRoomInstance && facilityRoomInstance.updateMissionVisuals) {
      facilityRoomInstance.updateMissionVisuals(gameState);
    }
  }

  // --- Keyboard Drop [R] and Slot Selection [1-5] ---
  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName?.toLowerCase();
    if (activeTag === 'input' || activeTag === 'textarea') return;

    const code = e.code;
    const key = e.key;

    // [R] Key to DROP active/selected instrument from frame
    if (code === 'KeyR' || key === 'r' || key === 'R') {
      if (gameState.playerFrame.length > 0) {
        const targetId = gameState.playerFrame[gameState.selectedSlot] || gameState.playerFrame[0];
        if (targetId) {
          e.preventDefault();
          dropInstrument(targetId);
        }
      }
    }

    // Keys 1 to 5 to select hotbar slot
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(code) || ['1', '2', '3', '4', '5'].includes(key)) {
      const slotNum = parseInt(key) - 1;
      if (slotNum >= 0 && slotNum < gameState.playerFrame.length) {
        gameState.selectedSlot = slotNum;
        updatePlayerFrameUI();
      }
    }

    // Key [U] to inspect/use
    if (code === 'KeyU' || key === 'u' || key === 'U') {
      if (gameState.playerFrame.length > 0) {
        const activeId = gameState.playerFrame[gameState.selectedSlot];
        const activeItem = marketCatalog.find(c => c.id === activeId);
        if (activeItem) {
          showToast(`Active Instrument: ${activeItem.name}. Ready for assembly at Workbench.`, '🔧');
        }
      }
    }
  });

  // --- Room Screen Navigation (Node 378:46) ---
  const btnOpenPrivateRoom = document.getElementById('btnOpenPrivateRoom');
  const btnRoomBack = document.getElementById('btnRoomBack');
  const joinGameInput = document.getElementById('joinGameInput');
  const joinGameSubmitBtn = document.getElementById('joinGameSubmitBtn');

  if (btnOpenPrivateRoom) btnOpenPrivateRoom.addEventListener('click', () => showScreen('proom'));
  if (btnRoomBack) btnRoomBack.addEventListener('click', () => showScreen('menu'));

  function handleJoinRoom() {
    playClick();
    const val = (joinGameInput.value || '').trim();
    if (!val) {
      alert('Please enter a valid Room IP or Passcode.');
      joinGameInput.focus();
      return;
    }
    alert(`Connecting to Room: ${val}...`);
  }

  if (joinGameSubmitBtn) joinGameSubmitBtn.addEventListener('click', handleJoinRoom);
  if (joinGameInput) {
    joinGameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleJoinRoom();
    });
  }

  // --- Private Room Screen (Node 378:72) ---
  const btnPRoomBack = document.getElementById('btnPRoomBack');
  const ipAddressField = document.getElementById('ipAddressField');
  const btnRefreshIp = document.getElementById('btnRefreshIp');
  const passcodeField = document.getElementById('passcodeField');
  const btnRefreshPasscode = document.getElementById('btnRefreshPasscode');
  const btnPlayerDec = document.getElementById('btnPlayerDec');
  const btnPlayerInc = document.getElementById('btnPlayerInc');
  const playerCountDisplay = document.getElementById('playerCountDisplay');

  let playerCount = 4;
  if (btnPRoomBack) btnPRoomBack.addEventListener('click', () => showScreen('room'));

  const sampleIps = [
    '192.168.1.104:7777',
    '192.168.0.42:8080',
    '10.0.4.15:9000',
    '172.16.2.88:7777',
    '192.168.10.12:6543'
  ];

  if (btnRefreshIp && ipAddressField) {
    btnRefreshIp.addEventListener('click', () => {
      playClick();
      const current = ipAddressField.value;
      const filtered = sampleIps.filter(ip => ip !== current);
      const nextIp = filtered[Math.floor(Math.random() * filtered.length)];
      ipAddressField.value = nextIp;
    });
  }

  const samplePasscodes = [
    'NASA-2026',
    'APOLLO-XI',
    'ARTEMIS-3',
    'HUBBLE-HST',
    'VOYAGER-1',
    'HORIZON-X'
  ];

  if (btnRefreshPasscode && passcodeField) {
    btnRefreshPasscode.addEventListener('click', () => {
      playClick();
      const current = passcodeField.value;
      const filtered = samplePasscodes.filter(p => p !== current);
      const nextCode = filtered[Math.floor(Math.random() * filtered.length)];
      passcodeField.value = nextCode;
    });
  }

  function updatePlayerCountUI() {
    if (playerCountDisplay) playerCountDisplay.textContent = playerCount;
  }

  if (btnPlayerDec) {
    btnPlayerDec.addEventListener('click', () => {
      playClick();
      if (playerCount > 1) {
        playerCount--;
        updatePlayerCountUI();
      }
    });
  }

  if (btnPlayerInc) {
    btnPlayerInc.addEventListener('click', () => {
      playClick();
      if (playerCount < 4) {
        playerCount++;
        updatePlayerCountUI();
      }
    });
  }

  // --- Settings Screen (Node 378:131) ---
  const btnSettingsBack = document.getElementById('btnSettingsBack');
  const settingPlayerName = document.getElementById('settingPlayerName');
  const sliderMasterVolume = document.getElementById('sliderMasterVolume');
  const sliderBrightness = document.getElementById('sliderBrightness');
  const brightnessValText = document.getElementById('brightnessValText');
  const sliderHorizSens = document.getElementById('sliderHorizSens');
  const sliderVertSens = document.getElementById('sliderVertSens');
  const sliderInstrumentVolume = document.getElementById('sliderInstrumentVolume');

  window.currentGameBrightness = 50;

  function applyGameBrightness(val) {
    const num = Math.max(25, Math.min(80, parseInt(val) || 50));
    window.currentGameBrightness = num;

    const container = document.getElementById('facility3dCanvasContainer');
    if (container) {
      const factor = (num / 50).toFixed(2);
      container.style.filter = `brightness(${factor})`;
    }

    if (facilityRoomInstance && typeof facilityRoomInstance.setBrightness === 'function') {
      facilityRoomInstance.setBrightness(num);
    }

    if (brightnessValText) {
      brightnessValText.textContent = `${num}%`;
    }
  }

  if (sliderBrightness) {
    sliderBrightness.addEventListener('input', (e) => {
      applyGameBrightness(e.target.value);
    });
  }

  let baselineSettings = {};

  function captureBaselineSettings() {
    baselineSettings = {
      playerName: settingPlayerName ? settingPlayerName.value : '',
      masterVolume: sliderMasterVolume ? sliderMasterVolume.value : '80',
      brightness: sliderBrightness ? sliderBrightness.value : '50',
      horizSens: sliderHorizSens ? sliderHorizSens.value : '80',
      vertSens: sliderVertSens ? sliderVertSens.value : '80',
      instrumentVolume: sliderInstrumentVolume ? sliderInstrumentVolume.value : '80'
    };
  }

  function hasSettingsChanged() {
    if (!settingPlayerName) return false;
    return (
      settingPlayerName.value !== baselineSettings.playerName ||
      sliderMasterVolume.value !== baselineSettings.masterVolume ||
      (sliderBrightness && sliderBrightness.value !== baselineSettings.brightness) ||
      sliderHorizSens.value !== baselineSettings.horizSens ||
      sliderVertSens.value !== baselineSettings.vertSens ||
      sliderInstrumentVolume.value !== baselineSettings.instrumentVolume
    );
  }

  function applySettings() {
    if (sliderMasterVolume && bgMusic) {
      bgMusic.volume = (sliderMasterVolume.value / 100) * 0.5;
    }
    if (sliderBrightness) {
      applyGameBrightness(sliderBrightness.value);
    }
    if (sliderInstrumentVolume && clickSfx) {
      clickSfx.volume = (sliderInstrumentVolume.value / 100);
    }
  }

  function handleSettingsBack() {
    playClick();
    const returnTarget = screenBeforeSettings || 'menu';
    if (hasSettingsChanged()) {
      showConfirmation('Really Wants save changes ?', () => {
        applySettings();
        captureBaselineSettings();
        showScreen(returnTarget);
      }, () => {
        if (settingPlayerName) settingPlayerName.value = baselineSettings.playerName;
        if (sliderMasterVolume) sliderMasterVolume.value = baselineSettings.masterVolume;
        if (sliderBrightness) {
          sliderBrightness.value = baselineSettings.brightness;
          applyGameBrightness(baselineSettings.brightness);
        }
        if (sliderHorizSens) sliderHorizSens.value = baselineSettings.horizSens;
        if (sliderVertSens) sliderVertSens.value = baselineSettings.vertSens;
        if (sliderInstrumentVolume) sliderInstrumentVolume.value = baselineSettings.instrumentVolume;
        showScreen(returnTarget);
      });
    } else {
      showScreen(returnTarget);
    }
  }

  if (btnSettingsBack) btnSettingsBack.addEventListener('click', handleSettingsBack);

  // --- Confirmation Pop-Up Modal (Node 381:273) ---
  const confirmationOverlay = document.getElementById('confirmationOverlay');
  const confirmationQuestionText = document.getElementById('confirmationQuestionText');
  const btnConfirmNo = document.getElementById('btnConfirmNo');
  const btnConfirmYes = document.getElementById('btnConfirmYes');

  let confirmCallbackYes = null;
  let confirmCallbackNo = null;

  function showConfirmation(questionText, onYes, onNo) {
    if (!confirmationOverlay || !confirmationQuestionText) return;
    confirmationQuestionText.textContent = questionText;
    confirmCallbackYes = onYes;
    confirmCallbackNo = onNo;
    confirmationOverlay.classList.remove('hidden');
  }

  function hideConfirmation() {
    if (!confirmationOverlay) return;
    confirmationOverlay.classList.add('hidden');
    confirmCallbackYes = null;
    confirmCallbackNo = null;
  }

  if (btnConfirmYes) {
    btnConfirmYes.addEventListener('click', () => {
      playClick();
      const cb = confirmCallbackYes;
      hideConfirmation();
      if (typeof cb === 'function') cb();
    });
  }

  if (btnConfirmNo) {
    btnConfirmNo.addEventListener('click', () => {
      playClick();
      const cb = confirmCallbackNo;
      hideConfirmation();
      if (typeof cb === 'function') cb();
    });
  }

  if (confirmationOverlay) {
    confirmationOverlay.addEventListener('click', (e) => {
      if (e.target === confirmationOverlay) {
        playClick();
        hideConfirmation();
      }
    });
  }

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openModal = document.querySelector('.facility-modal-backdrop:not(.hidden)');
      if (openModal) {
        playClick();
        closeAllModals();
        return;
      }
      if (confirmationOverlay && !confirmationOverlay.classList.contains('hidden')) {
        playClick();
        hideConfirmation();
        return;
      }
      if (screens.objective?.classList.contains('active')) showScreen('missions');
      else if (screens.missions?.classList.contains('active')) showScreen('menu');
      else if (screens.proom?.classList.contains('active')) showScreen('room');
      else if (screens.room?.classList.contains('active')) showScreen('menu');
      else if (screens.settings?.classList.contains('active')) handleSettingsBack();
      else if (screens.facility?.classList.contains('active')) showScreen('menu');
    }
  });

  // --- Background Auto-Save Loop & Window Lifecycle Listeners ---
  setInterval(() => {
    if (activeScreenKey === 'facility' || document.querySelector('.facility-modal-backdrop:not(.hidden)')) {
      autoSaveGame();
    }
  }, 4000);

  // Refresh Continue button relative time every 10s on menu
  setInterval(() => {
    if (activeScreenKey === 'menu') {
      updateContinueButtonState();
    }
  }, 10000);

  window.addEventListener('beforeunload', () => autoSaveGame());
  window.addEventListener('pagehide', () => autoSaveGame());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      autoSaveGame();
    }
  });

  // Initialize Continue button state on page load
  updateContinueButtonState();

  if (window.location.hash) {
    handleHashChange();
  }
});
