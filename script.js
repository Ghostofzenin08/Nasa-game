/**
 * Horizon-X | NASA Space Mission Design Game
 * Controller: Main Menu, Room, and Private Room Screens
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- Audio Elements ---
  const bgMusic = document.getElementById('bgMusic');
  const clickSfx = document.getElementById('clickSfx');
  const audioToggleBtn = document.getElementById('audioToggleBtn');
  const audioIconOn = document.getElementById('audioIconOn');
  const audioIconOff = document.getElementById('audioIconOff');
  const audioStatusText = document.getElementById('audioStatusText');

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

  // --- Audio Logic ---
  let isAudioMuted = true;
  let bgMusicStarted = false;
  bgMusic.volume = 0.45;
  clickSfx.volume = 0.6;

  function playClick() {
    try {
      clickSfx.currentTime = 0;
      clickSfx.play().catch(() => {});
    } catch (e) {}
  }

  function toggleAudio() {
    playClick();
    if (bgMusic.paused) {
      bgMusic.play().then(() => {
        isAudioMuted = false;
        bgMusicStarted = true;
        updateAudioUI();
      }).catch((e) => console.log('Audio blocked:', e));
    } else {
      bgMusic.pause();
      isAudioMuted = true;
      updateAudioUI();
    }
  }

  function updateAudioUI() {
    if (isAudioMuted) {
      audioIconOn.classList.add('hidden');
      audioIconOff.classList.remove('hidden');
      audioStatusText.textContent = 'OFF';
      audioStatusText.style.color = 'rgba(255, 255, 255, 0.4)';
    } else {
      audioIconOn.classList.remove('hidden');
      audioIconOff.classList.add('hidden');
      audioStatusText.textContent = 'ON';
      audioStatusText.style.color = '#ffffff';
    }
  }

  audioToggleBtn.addEventListener('click', toggleAudio);

  // Auto-unlock audio context on first user interaction anywhere
  document.body.addEventListener('click', () => {
    if (!bgMusicStarted && !isAudioMuted) {
      bgMusic.play().then(() => {
        bgMusicStarted = true;
        updateAudioUI();
      }).catch(() => {});
    }
  }, { once: true });

  // --- Screen Navigation ---
  function showScreen(screenKey) {
    playClick();

    // If leaving facility screen, pause 3D loop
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

      // If opening facility screen, start 3D FPS loop
      if (screenKey === 'facility') {
        if (!facilityRoomInstance && window.FacilityFPSRoom) {
          facilityRoomInstance = new window.FacilityFPSRoom('facility3dCanvasContainer');
        }
        if (facilityRoomInstance) {
          facilityRoomInstance.start();
          setTimeout(() => facilityRoomInstance.onWindowResize(), 50);
        }
      }
    }
  }

  // Handle URL hash on initial load
  function handleHashChange() {
    const hash = window.location.hash.replace('#', '').toLowerCase();
    if (hash === 'missions') {
      showScreen('missions');
    } else if (hash === 'objective') {
      showScreen('objective');
    } else if (hash === 'room') {
      showScreen('room');
    } else if (hash === 'proom' || hash === 'private-room') {
      showScreen('proom');
    } else if (hash === 'settings') {
      showScreen('settings');
    } else if (hash === 'facility') {
      showScreen('facility');
    } else {
      showScreen('menu');
    }
  }

  // --- Main Menu Navigation ---
  const btnStart = document.getElementById('btnStart');
  const btnRoom = document.getElementById('btnRoom');
  const btnSettings = document.getElementById('btnSettings');

  // WORKFLOW STEP 1: Main Menu Start -> Missions Screen
  if (btnStart) {
    btnStart.addEventListener('click', () => {
      showScreen('missions');
    });
  }

  if (btnRoom) {
    btnRoom.addEventListener('click', () => {
      showScreen('room');
    });
  }

  if (btnSettings) {
    btnSettings.addEventListener('click', () => {
      captureBaselineSettings();
      showScreen('settings');
    });
  }

  // --- Missions Screen Navigation (Figma Node 391:2) ---
  const missionCard1 = document.getElementById('missionCard1');
  const missionCard2 = document.getElementById('missionCard2');
  const btnMissionsBack = document.getElementById('btnMissionsBack');

  // WORKFLOW STEP 2: Missions -> Objective Screen
  if (missionCard1) {
    missionCard1.addEventListener('click', () => {
      showScreen('objective');
    });
  }

  if (missionCard2) {
    missionCard2.addEventListener('click', () => {
      showScreen('objective');
    });
  }

  if (btnMissionsBack) {
    btnMissionsBack.addEventListener('click', () => {
      showScreen('menu');
    });
  }

  // --- Objective Screen Navigation (Figma Node 391:60) ---
  const btnObjectivePrev = document.getElementById('btnObjectivePrev');
  const btnObjectiveStart = document.getElementById('btnObjectiveStart');

  if (btnObjectivePrev) {
    btnObjectivePrev.addEventListener('click', () => {
      showScreen('missions');
    });
  }

  // WORKFLOW STEP 3: Objective Start -> Smooth Transition -> Facility Enter Spawn
  if (btnObjectiveStart) {
    btnObjectiveStart.addEventListener('click', () => {
      triggerFacilitySpawnTransition();
    });
  }

  function triggerFacilitySpawnTransition() {
    playClick();
    const overlay = document.getElementById('facilityTransitionOverlay');
    if (overlay) {
      overlay.classList.add('active');

      setTimeout(() => {
        // Switch to Facility 3D FPS Screen
        showScreen('facility');

        // Reset player spawn position in front of entrance
        if (facilityRoomInstance && facilityRoomInstance.player) {
          facilityRoomInstance.player.pos.x = 0;
          facilityRoomInstance.player.pos.z = 5.2; // Spawns near entrance
          facilityRoomInstance.player.yaw = 0;     // Looking forward towards back wall
          facilityRoomInstance.player.pitch = 0;
        }

        // Fade out overlay smoothly to reveal the 3D room
        setTimeout(() => {
          overlay.classList.remove('active');
        }, 150);
      }, 420);
    } else {
      showScreen('facility');
    }
  }

  // --- Facility 3D FPS Screen Handlers ---
  const btnExitFacility = document.getElementById('btnExitFacility');
  if (btnExitFacility) {
    btnExitFacility.addEventListener('click', () => {
      showScreen('menu');
    });
  }

  // --- Room Screen Navigation (Node 378:46) ---
  const btnOpenPrivateRoom = document.getElementById('btnOpenPrivateRoom');
  const btnRoomBack = document.getElementById('btnRoomBack');
  const joinGameInput = document.getElementById('joinGameInput');
  const joinGameSubmitBtn = document.getElementById('joinGameSubmitBtn');

  if (btnOpenPrivateRoom) {
    btnOpenPrivateRoom.addEventListener('click', () => {
      showScreen('proom');
    });
  }

  if (btnRoomBack) {
    btnRoomBack.addEventListener('click', () => {
      showScreen('menu');
    });
  }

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

  if (joinGameSubmitBtn) {
    joinGameSubmitBtn.addEventListener('click', handleJoinRoom);
  }

  if (joinGameInput) {
    joinGameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        handleJoinRoom();
      }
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

  let playerCount = 4; // Default 4 players (matching challenge max)

  if (btnPRoomBack) {
    btnPRoomBack.addEventListener('click', () => {
      showScreen('room');
    });
  }

  // Regenerate Random IP
  const sampleIps = [
    '192.168.1.104:7777',
    '192.168.0.42:8080',
    '10.0.4.15:9000',
    '172.16.2.88:7777',
    '192.168.29.5:8000'
  ];
  let ipIndex = 0;
  if (btnRefreshIp && ipAddressField) {
    btnRefreshIp.addEventListener('click', () => {
      playClick();
      ipIndex = (ipIndex + 1) % sampleIps.length;
      ipAddressField.value = sampleIps[ipIndex];
    });
  }

  // Regenerate Passcode
  const samplePasscodes = [
    'NASA-2026',
    'APOLLO-11',
    'ORBIT-42',
    'VOYAGER-1',
    'ARTEMIS-3',
    'CURIOSITY-7',
    'HUBBLE-99'
  ];
  let passIndex = 0;
  if (btnRefreshPasscode && passcodeField) {
    btnRefreshPasscode.addEventListener('click', () => {
      playClick();
      passIndex = (passIndex + 1) % samplePasscodes.length;
      passcodeField.value = samplePasscodes[passIndex];
    });
  }

  // Increase/Decrease Players (Min 1, Max 4)
  if (btnPlayerDec && playerCountDisplay) {
    btnPlayerDec.addEventListener('click', () => {
      playClick();
      if (playerCount > 1) {
        playerCount--;
        playerCountDisplay.textContent = playerCount;
      }
    });
  }

  if (btnPlayerInc && playerCountDisplay) {
    btnPlayerInc.addEventListener('click', () => {
      playClick();
      if (playerCount < 4) {
        playerCount++;
        playerCountDisplay.textContent = playerCount;
      }
    });
  }

  // --- Settings Screen (Node 378:131) ---
  const btnSettingsBack = document.getElementById('btnSettingsBack');
  const settingPlayerName = document.getElementById('settingPlayerName');
  const sliderMasterVolume = document.getElementById('sliderMasterVolume');
  const sliderHorizSens = document.getElementById('sliderHorizSens');
  const sliderVertSens = document.getElementById('sliderVertSens');
  const sliderInstrumentVolume = document.getElementById('sliderInstrumentVolume');

  let baselineSettings = {
    playerName: 'Player_0223',
    masterVol: '80',
    horizSens: '80',
    vertSens: '80',
    instVol: '80'
  };

  function captureBaselineSettings() {
    baselineSettings = {
      playerName: settingPlayerName ? settingPlayerName.value : 'Player_0223',
      masterVol: sliderMasterVolume ? sliderMasterVolume.value : '80',
      horizSens: sliderHorizSens ? sliderHorizSens.value : '80',
      vertSens: sliderVertSens ? sliderVertSens.value : '80',
      instVol: sliderInstrumentVolume ? sliderInstrumentVolume.value : '80'
    };
  }

  function hasSettingsChanged() {
    if (!settingPlayerName || !sliderMasterVolume || !sliderHorizSens || !sliderVertSens || !sliderInstrumentVolume) return false;
    return (
      settingPlayerName.value !== baselineSettings.playerName ||
      sliderMasterVolume.value !== baselineSettings.masterVol ||
      sliderHorizSens.value !== baselineSettings.horizSens ||
      sliderVertSens.value !== baselineSettings.vertSens ||
      sliderInstrumentVolume.value !== baselineSettings.instVol
    );
  }

  function saveSettingsToStorage() {
    try {
      if (settingPlayerName) localStorage.setItem('horizonx_player_name', settingPlayerName.value.trim());
      if (sliderMasterVolume) localStorage.setItem('horizonx_master_vol', sliderMasterVolume.value);
      if (sliderHorizSens) localStorage.setItem('horizonx_horiz_sens', sliderHorizSens.value);
      if (sliderVertSens) localStorage.setItem('horizonx_vert_sens', sliderVertSens.value);
      if (sliderInstrumentVolume) localStorage.setItem('horizonx_inst_vol', sliderInstrumentVolume.value);
    } catch (e) {}
    captureBaselineSettings();
  }

  function revertSettings() {
    if (settingPlayerName) settingPlayerName.value = baselineSettings.playerName;
    if (sliderMasterVolume) {
      sliderMasterVolume.value = baselineSettings.masterVol;
      bgMusic.volume = (Number(baselineSettings.masterVol) / 100) * 0.55;
      clickSfx.volume = (Number(baselineSettings.masterVol) / 100) * 0.7;
    }
    if (sliderHorizSens) sliderHorizSens.value = baselineSettings.horizSens;
    if (sliderVertSens) sliderVertSens.value = baselineSettings.vertSens;
    if (sliderInstrumentVolume) sliderInstrumentVolume.value = baselineSettings.instVol;
  }

  function handleSettingsBack() {
    if (hasSettingsChanged()) {
      showConfirmation(
        'Really Wants save changes ?',
        // On YES: Save and exit
        () => {
          saveSettingsToStorage();
          showScreen('menu');
        },
        // On NO: Discard changes and exit
        () => {
          revertSettings();
          showScreen('menu');
        }
      );
    } else {
      showScreen('menu');
    }
  }

  if (btnSettingsBack) {
    btnSettingsBack.addEventListener('click', handleSettingsBack);
  }

  // Load saved settings if present
  try {
    const savedName = localStorage.getItem('horizonx_player_name');
    if (savedName && settingPlayerName) settingPlayerName.value = savedName;

    const savedMasterVol = localStorage.getItem('horizonx_master_vol');
    if (savedMasterVol !== null && sliderMasterVolume) {
      sliderMasterVolume.value = savedMasterVol;
      bgMusic.volume = (savedMasterVol / 100) * 0.55;
      clickSfx.volume = (savedMasterVol / 100) * 0.7;
    }

    const savedHorizSens = localStorage.getItem('horizonx_horiz_sens');
    if (savedHorizSens !== null && sliderHorizSens) sliderHorizSens.value = savedHorizSens;

    const savedVertSens = localStorage.getItem('horizonx_vert_sens');
    if (savedVertSens !== null && sliderVertSens) sliderVertSens.value = savedVertSens;

    const savedInstVol = localStorage.getItem('horizonx_inst_vol');
    if (savedInstVol !== null && sliderInstrumentVolume) sliderInstrumentVolume.value = savedInstVol;
  } catch (e) {}

  captureBaselineSettings();

  // Real-time audio preview while sliding
  if (sliderMasterVolume) {
    sliderMasterVolume.addEventListener('input', (e) => {
      const val = e.target.value;
      bgMusic.volume = (val / 100) * 0.55;
      clickSfx.volume = (val / 100) * 0.7;
    });
  }

  // --- Confirmation Pop-Up (Figma Node 381:273) ---
  const confirmationOverlay = document.getElementById('confirmationOverlay');
  const confirmationQuestionText = document.getElementById('confirmationQuestionText');
  const btnConfirmNo = document.getElementById('btnConfirmNo');
  const btnConfirmYes = document.getElementById('btnConfirmYes');

  let confirmCallbackYes = null;
  let confirmCallbackNo = null;

  function showConfirmation(questionText = 'Confirmation Question?', onYes = null, onNo = null) {
    playClick();
    if (confirmationQuestionText) {
      confirmationQuestionText.textContent = questionText;
    }
    confirmCallbackYes = onYes;
    confirmCallbackNo = onNo;

    if (confirmationOverlay) {
      confirmationOverlay.classList.remove('hidden');
      confirmationOverlay.setAttribute('aria-hidden', 'false');
    }
  }

  function hideConfirmation() {
    if (confirmationOverlay) {
      confirmationOverlay.classList.add('hidden');
      confirmationOverlay.setAttribute('aria-hidden', 'true');
    }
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

  window.showConfirmation = showConfirmation;
  window.hideConfirmation = hideConfirmation;

  // Keyboard navigation (Escape goes back)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (confirmationOverlay && !confirmationOverlay.classList.contains('hidden')) {
        playClick();
        hideConfirmation();
        return;
      }
      if (screens.objective && screens.objective.classList.contains('active')) {
        showScreen('missions');
      } else if (screens.missions && screens.missions.classList.contains('active')) {
        showScreen('menu');
      } else if (screens.proom && screens.proom.classList.contains('active')) {
        showScreen('room');
      } else if (screens.room && screens.room.classList.contains('active')) {
        showScreen('menu');
      } else if (screens.settings && screens.settings.classList.contains('active')) {
        handleSettingsBack();
      } else if (screens.facility && screens.facility.classList.contains('active')) {
        showScreen('menu');
      }
    }
  });

  // Check URL hash if opened directly with e.g. #room or #proom or #settings
  if (window.location.hash) {
    handleHashChange();
  }
});
