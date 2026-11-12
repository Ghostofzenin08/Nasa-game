// =========================================================================
// Horizon-X | NASA Space Design Game
// Multiplayer Client Manager (Socket.io WebSocket Client)
// =========================================================================

class MultiplayerManager {
  constructor() {
    this.socket = null;
    this.currentRoom = null;
    this.isConnected = false;
    this.isInRoom = false;
    this.isHost = false;
    let savedName = 'Astronaut_01';
    try {
      savedName = localStorage.getItem('nasa_operator_name') || savedName;
    } catch (e) {}
    this.localPlayerName = savedName;
    this.serverUrl = 'https://nasa-game.onrender.com'; // Default local relay, can be set to Render URL

    // Callbacks
    this.onPlayerJoined = null;
    this.onPlayerMoved = null;
    this.onPlayerLeft = null;
    this.onStationLockUpdate = null;
    this.onChatReceived = null;
    this.onError = null;
    this.onRoomStateChanged = null;

    // Movement throttle timer (30 Hz)
    this.lastSentMovement = 0;
    this.sendIntervalMs = 33;
    this.savedRoomSession = null; // ~30 packets/sec
  }

  // Parse server URL from input: handles raw IPs like "192.168.1.104:7777" or full URLs
  formatServerUrl(input) {
    let clean = (input || '').trim();
    if (!clean || clean.startsWith('192.168.')) return this.serverUrl;

    if (!clean.startsWith('http://') && !clean.startsWith('https://') && !clean.startsWith('ws://') && !clean.startsWith('wss://')) {
      // If it looks like a hostname or IP:port
      if (clean.includes('onrender.com') || clean.includes('railway.app') || clean.includes('.app')) {
        clean = 'https://' + clean;
      } else {
        clean = 'http://' + clean;
      }
    }
    return clean;
  }

  // Initialize Socket.io Connection
  connect(targetUrl) {
    return new Promise((resolve, reject) => {
      if (typeof io === 'undefined') {
        const errMsg = 'Socket.io client library not loaded. Check internet connection or CDN script.';
        console.error(errMsg);
        if (this.onError) this.onError(errMsg);
        return reject(new Error(errMsg));
      }

      const formattedUrl = this.formatServerUrl(targetUrl);
      this.serverUrl = formattedUrl;

      if (this.socket && this.socket.connected) {
        return resolve(this.socket);
      }

      console.log(`[MULTIPLAYER] Connecting to relay server at: ${formattedUrl}...`);

      this.socket = io(formattedUrl, {
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnectionAttempts: 3
      });

      this.socket.on('connect', () => {
        console.log(`[MULTIPLAYER] Connected to server! Socket ID: ${this.socket.id}`);
        this.isConnected = true;
        resolve(this.socket);
      });

      this.socket.on('connect_error', (err) => {
        console.warn(`[MULTIPLAYER] Connection error to ${formattedUrl}:`, err.message);
        this.isConnected = false;
        reject(err);
      });

      this.socket.on('disconnect', (reason) => {
        console.log(`[MULTIPLAYER] Disconnected: ${reason}`);
        this.isConnected = false;
        this.isInRoom = false;
        if (this.onRoomStateChanged) this.onRoomStateChanged(null);
      });

      // Register server packet listeners
      this.setupSocketListeners();
    });
  }

  setupSocketListeners() {
    if (!this.socket) return;

    this.socket.on('player_joined', (data) => {
      console.log('[MULTIPLAYER] Remote player joined:', data);
      if (this.onPlayerJoined) this.onPlayerJoined(data);
    });

    this.socket.on('player_moved', (data) => {
      if (this.onPlayerMoved) this.onPlayerMoved(data);
    });

    this.socket.on('player_left', (data) => {
      console.log('[MULTIPLAYER] Remote player left:', data);
      if (this.onPlayerLeft) this.onPlayerLeft(data);
    });

    this.socket.on('station_lock_update', (data) => {
      if (this.onStationLockUpdate) this.onStationLockUpdate(data);
    });

    this.socket.on('chat_received', (data) => {
      if (data && typeof data.text === 'string' && data.text.startsWith('{"__nasa_sync__":true')) {
        try {
          const syncPacket = JSON.parse(data.text);
          if (this.onSyncEvent) {
            this.onSyncEvent(syncPacket.type, syncPacket.payload, syncPacket.sender, syncPacket.socketId);
          }
          return;
        } catch (e) {}
      }
      if (this.onChatReceived) this.onChatReceived(data);
    });
  }

  // Create Private Room
  async createRoom({ serverUrl, roomId, passcode, maxPlayers, playerName }) {
    try {
      await this.connect(serverUrl);
      this.localPlayerName = playerName || 'Flight_Engineer';

      return new Promise((resolve, reject) => {
        this.socket.emit('create_room', {
          roomId,
          passcode,
          maxPlayers,
          playerName: this.localPlayerName
        }, (res) => {
          if (res && res.success) {
            this.currentRoom = res.room;
            this.isInRoom = true;
            this.isHost = true;
            this.savedRoomSession = { roomId, passcode, playerName: this.localPlayerName };
            if (this.onRoomStateChanged) this.onRoomStateChanged(this.currentRoom);
            resolve(res.room);
          } else {
            const err = res?.error || 'Failed to create room.';
            reject(new Error(err));
          }
        });
      });
    } catch (e) {
      throw e;
    }
  }

  // Join Existing Private Room
  async joinRoom({ serverUrl, roomId, passcode, playerName }) {
    try {
      await this.connect(serverUrl);
      this.localPlayerName = playerName || 'Flight_Engineer';

      return new Promise((resolve, reject) => {
        this.socket.emit('join_room', {
          roomId,
          passcode,
          playerName: this.localPlayerName
        }, (res) => {
          if (res && res.success) {
            this.currentRoom = res.room;
            this.isInRoom = true;
            this.isHost = !!res.isHost;
            this.savedRoomSession = { roomId, passcode, playerName: this.localPlayerName };
            if (this.onRoomStateChanged) this.onRoomStateChanged(this.currentRoom);
            resolve(res.room);
          } else {
            const err = res?.error || 'Failed to join room.';
            reject(new Error(err));
          }
        });
      });
    } catch (e) {
      throw e;
    }
  }

  // Send Local Movement Packet (Throttled to 30Hz)
  sendMovement(pos) {
    if (!this.socket || !this.isConnected || !this.isInRoom) return;

    const now = performance.now();
    if (now - this.lastSentMovement < this.sendIntervalMs) return;
    this.lastSentMovement = now;

    this.socket.emit('player_move', {
      name: pos.name || this.localPlayerName,
      x: Number(pos.x.toFixed(3)),
      y: Number(pos.y.toFixed(3)),
      z: Number(pos.z.toFixed(3)),
      yaw: Number(pos.yaw.toFixed(3)),
      pitch: Number(pos.pitch.toFixed(3)),
      isMoving: !!pos.isMoving,
      activeDept: pos.activeDept || 'mechanical',
      avatarId: pos.avatarId || (typeof window !== 'undefined' && window.gameState && window.gameState.localAvatarId) || 'boy_1'
    });
  }

  // Lock / Unlock a Cleanroom Station
  sendStationInteract(stationId, inUse) {
    if (!this.socket || !this.isConnected || !this.isInRoom) return;
    this.socket.emit('station_interact', {
      stationId,
      inUse: !!inUse
    });
  }

  // Send In-Game Text Chat
  sendChat(text) {
    if (!this.socket || !this.isConnected || !this.isInRoom) return;
    this.socket.emit('send_chat', { text });
  }

  // Broadcast real-time state synchronization packet across room
  broadcastSync(type, payload) {
    if (!this.socket || !this.isConnected || !this.isInRoom) return;
    const packet = {
      __nasa_sync__: true,
      type,
      payload,
      sender: this.localPlayerName,
      socketId: this.socket.id,
      timestamp: Date.now()
    };
    this.sendChat(JSON.stringify(packet));
  }

  // Phase 02: Sync Tool Purchase & Single-Equip Lock ("Instrument Equipped already")
  syncToolPurchase(itemId, tier, price, durationSec, dept, newBudget) {
    this.broadcastSync('SYNC_TOOL_PURCHASE', {
      itemId,
      tier,
      price,
      durationSec,
      dept: dept || 'mechanical',
      newBudget,
      purchasedBy: this.localPlayerName
    });
  }

  // Phase 02: Sync Tool Release/Drop (Frees up for other players)
  syncToolRelease(itemId, dept) {
    this.broadcastSync('SYNC_TOOL_RELEASE', {
      itemId,
      dept: dept || 'mechanical',
      releasedBy: this.localPlayerName
    });
  }

  // Sync Shared Mission Budget
  syncBudget(newBudget, item, dept) {
    this.broadcastSync('SYNC_BUDGET', {
      budget: newBudget,
      itemId: item ? item.id : null,
      itemName: item ? item.name : null,
      itemPrice: item ? item.price : 0,
      dept: dept || 'mechanical'
    });
  }

  // Sync Station Check-In Lock
  syncStationLock(dept, inUse) {
    this.sendStationInteract(dept, inUse);
    this.broadcastSync('SYNC_STATION_LOCK', {
      dept: dept,
      inUse: !!inUse,
      playerName: this.localPlayerName
    });
  }

  // Phase 02: Sync Hubble Assembly Department Claiming & Concurrency Lock
  syncAssemblyPasscodeUnlocked(dept, passcode) {
    this.broadcastSync('SYNC_ASSEMBLY_PASSCODE', {
      dept: dept,
      passcode: passcode,
      playerName: this.localPlayerName
    });
  }

  // Deprecated stub for backward compatibility
  syncAssemblyClaim(dept, isClaimed = true) {}


  // Sync Task Completion
  syncTaskCompletion(taskId, dept) {
    this.broadcastSync('SYNC_TASK_COMPLETED', {
      taskId,
      dept,
      playerName: this.localPlayerName
    });
  }

  // Phase 03 M2: Sync Keycard Registration & Credential Issuance
  syncKeycardRegistration(registrationData = {}) {
    const payload = {
      playerName: this.localPlayerName,
      callsign: registrationData.callsign || this.localPlayerName,
      department: registrationData.department || 'electronic',
      clearance: registrationData.clearance || 'STS-61 Mission Ground Prep',
      hasKeycard: true,
      timestamp: Date.now()
    };
    this.broadcastSync('SYNC_KEYCARD_REGISTRATION', payload);
    return payload;
  }

  // Leave Room
  leaveRoom() {
    if (this.socket && this.isInRoom) {
      this.socket.emit('leave_room');
    }
    this.currentRoom = null;
    this.isInRoom = false;
    this.isHost = false;
    this.savedRoomSession = null;
    if (this.onRoomStateChanged) this.onRoomStateChanged(null);
  }
}

// Global instance
window.multiplayerManager = new MultiplayerManager();
