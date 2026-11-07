const fs = require('fs');

let code = fs.readFileSync('script.js', 'utf8');

// 1. Add lobby stop on screen switch
const stopTarget = `    if (facilityRoomInstance && screenKey !== 'facility') {\r\n      facilityRoomInstance.stop();\r\n    }`;
const stopReplacement = `    if (facilityRoomInstance && screenKey !== 'facility') {\r\n      facilityRoomInstance.stop();\r\n    }\r\n    if (window.lobbyRoomInstance && screenKey !== 'facility') {\r\n      window.lobbyRoomInstance.stop();\r\n    }`;

if (!code.includes(stopTarget)) {
  console.error('stopTarget not found!');
  process.exit(1);
}
code = code.replace(stopTarget, stopReplacement);

// 2. In showScreen('facility')
const facilityTarget = `        gameState.hasEnteredFacility = true;\r\n        const FacClass = window.FacilityFPSRoom || (typeof FacilityFPSRoom !== 'undefined' ? FacilityFPSRoom : null);\r\n        if (!facilityRoomInstance && FacClass) {\r\n          facilityRoomInstance = new FacClass('facility3dCanvasContainer');\r\n          window.facilityRoomInstance = facilityRoomInstance;\r\n        }\r\n        if (facilityRoomInstance) {\r\n          facilityRoomInstance.start();\r\n          setTimeout(() => facilityRoomInstance.onWindowResize(), 60);\r\n        }\r\n        // Initialize Player Frame HUD & Mission Checklist\r\n        updatePlayerFrameUI();\r\n        updateMissionChecklistUI();\r\n        // Trigger Phase 1 Facility Controller Transmission\r\n        if (!gameState.commsDone) {\r\n          initFacilityCommsSequence();\r\n        }`;

const facilityReplacement = `        if (!gameState.hasEnteredFacility) {\r\n          // --- Phase 3: Player Spawns in Lobby Area First ---\r\n          const LobbyClass = window.LobbyFPSRoom || (typeof LobbyFPSRoom !== 'undefined' ? LobbyFPSRoom : null);\r\n          if (!window.lobbyRoomInstance && LobbyClass) {\r\n            window.lobbyRoomInstance = new LobbyClass('facility3dCanvasContainer');\r\n          }\r\n          if (window.lobbyRoomInstance) {\r\n            window.lobbyRoomInstance.start();\r\n            setTimeout(() => window.lobbyRoomInstance && window.lobbyRoomInstance.onWindowResize(), 60);\r\n          }\r\n        } else {\r\n          // --- Player Has Crossed into Cleanroom Facility Room ---\r\n          const FacClass = window.FacilityFPSRoom || (typeof FacilityFPSRoom !== 'undefined' ? FacilityFPSRoom : null);\r\n          if (!facilityRoomInstance && FacClass) {\r\n            facilityRoomInstance = new FacClass('facility3dCanvasContainer');\r\n            window.facilityRoomInstance = facilityRoomInstance;\r\n          }\r\n          if (facilityRoomInstance) {\r\n            facilityRoomInstance.start();\r\n            setTimeout(() => facilityRoomInstance.onWindowResize(), 60);\r\n          }\r\n          // Initialize Player Frame HUD & Mission Checklist\r\n          updatePlayerFrameUI();\r\n          updateMissionChecklistUI();\r\n          // Trigger Phase 1 Facility Controller Transmission\r\n          if (!gameState.commsDone) {\r\n            initFacilityCommsSequence();\r\n          }\r\n        }`;

if (!code.includes(facilityTarget)) {
  console.error('facilityTarget not found!');
  process.exit(1);
}
code = code.replace(facilityTarget, facilityReplacement);

// 3. onCleanroomEntered transition
const cleanroomTarget = `  function onCleanroomEntered() {\r\n    if (gameState) {\r\n      gameState.hasEnteredFacility = true;\r\n    }\r\n    updatePlayerFrameUI();\r\n    updateMissionChecklistUI();\r\n    if (!gameState.commsDone && typeof initFacilityCommsSequence === 'function') {\r\n      initFacilityCommsSequence();\r\n    }\r\n    showToast('AIRLOCK CYCLE COMPLETE: Entered Cleanroom Facility Room.', '🚪');\r\n  }`;

const cleanroomReplacement = `  function onCleanroomEntered() {\r\n    if (gameState) {\r\n      gameState.hasEnteredFacility = true;\r\n    }\r\n    // Clean up Lobby instance\r\n    if (window.lobbyRoomInstance) {\r\n      try { window.lobbyRoomInstance.destroy(); } catch (e) {}\r\n      window.lobbyRoomInstance = null;\r\n    }\r\n    // Initialize & mount Cleanroom Facility Room\r\n    const FacClass = window.FacilityFPSRoom || (typeof FacilityFPSRoom !== 'undefined' ? FacilityFPSRoom : null);\r\n    if (!facilityRoomInstance && FacClass) {\r\n      facilityRoomInstance = new FacClass('facility3dCanvasContainer');\r\n      window.facilityRoomInstance = facilityRoomInstance;\r\n    }\r\n    if (facilityRoomInstance) {\r\n      if (facilityRoomInstance.player) {\r\n        facilityRoomInstance.player.pos.x = 4.5;\r\n        facilityRoomInstance.player.pos.z = 6.8;\r\n        facilityRoomInstance.player.yaw = 0;\r\n      }\r\n      facilityRoomInstance.start();\r\n      setTimeout(() => facilityRoomInstance.onWindowResize(), 60);\r\n    }\r\n    updatePlayerFrameUI();\r\n    updateMissionChecklistUI();\r\n    if (!gameState.commsDone && typeof initFacilityCommsSequence === 'function') {\r\n      initFacilityCommsSequence();\r\n    }\r\n    showToast('AIRLOCK CYCLE COMPLETE: Entered Cleanroom Facility Room.', '🚪');\r\n  }`;

if (!code.includes(cleanroomTarget)) {
  console.error('cleanroomTarget not found!');
  process.exit(1);
}
code = code.replace(cleanroomTarget, cleanroomReplacement);

// 4. In resetGameState
const resetTarget = `    if (networkWorkbenchInstance) {\r\n      try { networkWorkbenchInstance.destroy(); } catch (e) {}\r\n      networkWorkbenchInstance = null;\r\n    }`;
const resetReplacement = `    if (networkWorkbenchInstance) {\r\n      try { networkWorkbenchInstance.destroy(); } catch (e) {}\r\n      networkWorkbenchInstance = null;\r\n    }\r\n    if (window.lobbyRoomInstance) {\r\n      try { window.lobbyRoomInstance.destroy(); } catch (e) {}\r\n      window.lobbyRoomInstance = null;\r\n    }`;

if (!code.includes(resetTarget)) {
  console.error('resetTarget not found!');
  process.exit(1);
}
code = code.replace(resetTarget, resetReplacement);

fs.writeFileSync('script.js', code, 'utf8');
console.log('Successfully wired Lobby spawn and cleanroom transition into script.js!');
