const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  pingInterval: 10000,
  pingTimeout: 5000
});

const PORT = process.env.PORT || 3000;

// In-Memory Room Store
// Map<roomId, { id, passcode, maxPlayers, hostId, players: Map<socketId, PlayerState>, stationLocks: Object }>
const rooms = new Map();

// Helper to sanitize room payload for clients
function serializeRoom(room) {
  const playersList = [];
  for (const [sId, p] of room.players.entries()) {
    playersList.push({
      socketId: sId,
      name: p.name,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      pitch: p.pitch,
      activeDept: p.activeDept,
      isHost: sId === room.hostId
    });
  }
  return {
    roomId: room.id,
    maxPlayers: room.maxPlayers,
    playersCount: room.players.size,
    players: playersList,
    stationLocks: room.stationLocks || {}
  };
}

// Health check endpoints
app.get('/', (req, res) => {
  res.json({
    service: 'Horizon-X NASA Cleanroom Multiplayer Relay',
    status: 'ONLINE',
    uptimeSeconds: Math.floor(process.uptime()),
    activeRooms: rooms.size,
    totalConnectedSockets: io.engine.clientsCount
  });
});

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Socket.io Connection Logic
io.on('connection', (socket) => {
  let currentRoomId = null;

  // 1. Create a Private Room
  socket.on('create_room', (data, callback) => {
    try {
      const roomId = (data.roomId || '').trim().toUpperCase();
      const passcode = (data.passcode || '').trim();
      const maxPlayers = Math.min(8, Math.max(2, parseInt(data.maxPlayers, 10) || 4));
      const playerName = (data.playerName || 'Astronaut_' + socket.id.slice(0, 4)).trim();

      if (!roomId) {
        return callback?.({ success: false, error: 'Room ID / Code cannot be empty.' });
      }

      if (rooms.has(roomId)) {
        return callback?.({ success: false, error: `Room ${roomId} already exists. Please choose a different code or join it.` });
      }

      const newRoom = {
        id: roomId,
        passcode: passcode,
        maxPlayers: maxPlayers,
        hostId: socket.id,
        createdAt: Date.now(),
        players: new Map(),
        stationLocks: {}
      };

      // Add Host Player
      newRoom.players.set(socket.id, {
        name: playerName,
        x: 0.0,
        y: 1.7,
        z: 4.5,
        yaw: 0,
        pitch: 0,
        activeDept: 'mechanical'
      });

      rooms.set(roomId, newRoom);
      currentRoomId = roomId;
      socket.join(roomId);

      console.log(`[ROOM CREATED] ${roomId} by ${playerName} (${socket.id}) | Passcode: ${passcode ? 'YES' : 'NONE'}`);

      callback?.({
        success: true,
        isHost: true,
        room: serializeRoom(newRoom)
      });
    } catch (err) {
      console.error('create_room error:', err);
      callback?.({ success: false, error: 'Server error creating room.' });
    }
  });

  // 2. Join an Existing Private Room
  socket.on('join_room', (data, callback) => {
    try {
      const roomId = (data.roomId || '').trim().toUpperCase();
      const passcode = (data.passcode || '').trim();
      const playerName = (data.playerName || 'Astronaut_' + socket.id.slice(0, 4)).trim();

      // Resilient room lookup (matches with or without ROOM- prefix)
      let effectiveRoomId = roomId;
      let room = rooms.get(roomId);
      if (!room && roomId.startsWith('ROOM-')) {
        const altId = roomId.replace(/^ROOM-/, '');
        if (rooms.has(altId)) {
          room = rooms.get(altId);
          effectiveRoomId = altId;
        }
      }
      if (!room && !roomId.startsWith('ROOM-')) {
        const altId = 'ROOM-' + roomId;
        if (rooms.has(altId)) {
          room = rooms.get(altId);
          effectiveRoomId = altId;
        }
      }

      if (!room) {
        return callback?.({ success: false, error: `Room ${roomId} not found. Check the Room Code or create a new one.` });
      }

      // Verify Passcode
      if (room.passcode && room.passcode !== passcode) {
        return callback?.({ success: false, error: 'Incorrect Passcode for this room.' });
      }

      // Verify Capacity
      if (room.players.size >= room.maxPlayers) {
        return callback?.({ success: false, error: `Room ${roomId} is at full capacity (${room.maxPlayers} players).` });
      }

      // Add Player
      const newPlayerData = {
        name: playerName,
        x: (Math.random() - 0.5) * 1.5,
        y: 1.7,
        z: 4.5 + Math.random() * 0.8,
        yaw: 0,
        pitch: 0,
        activeDept: 'mechanical'
      };

      room.players.set(socket.id, newPlayerData);
      currentRoomId = roomId;
      socket.join(roomId);

      console.log(`[PLAYER JOINED] ${playerName} (${socket.id}) -> ${roomId} (${room.players.size}/${room.maxPlayers})`);

      // Notify others in room
      socket.to(effectiveRoomId).emit('player_joined', {
        socketId: socket.id,
        name: playerName,
        ...newPlayerData,
        isHost: false
      });

      // Reply to joining player with current room snapshot
      callback?.({
        success: true,
        isHost: socket.id === room.hostId,
        room: serializeRoom(room)
      });
    } catch (err) {
      console.error('join_room error:', err);
      callback?.({ success: false, error: 'Server error joining room.' });
    }
  });

  // 3. High-Frequency Movement Sync (30Hz tick from clients)
  socket.on('player_move', (posData) => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    const p = room.players.get(socket.id);
    if (!p) return;

    p.x = posData.x;
    p.y = posData.y;
    p.z = posData.z;
    p.yaw = posData.yaw;
    p.pitch = posData.pitch;
    if (posData.activeDept) p.activeDept = posData.activeDept;

    // Relay to other players in the room
    socket.to(currentRoomId).emit('player_moved', {
      socketId: socket.id,
      x: posData.x,
      y: posData.y,
      z: posData.z,
      yaw: posData.yaw,
      pitch: posData.pitch,
      activeDept: posData.activeDept
    });
  });

  // 4. Station Interaction Locking (Prevents two players conflicting at the same bench)
  socket.on('station_interact', (data) => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    const stationId = data.stationId;
    const inUse = !!data.inUse;

    if (inUse) {
      room.stationLocks[stationId] = {
        lockedBy: socket.id,
        playerName: room.players.get(socket.id)?.name || 'Crew Member',
        timestamp: Date.now()
      };
    } else {
      if (room.stationLocks[stationId]?.lockedBy === socket.id) {
        delete room.stationLocks[stationId];
      }
    }

    io.to(currentRoomId).emit('station_lock_update', {
      stationId,
      inUse,
      lockedBy: inUse ? socket.id : null,
      playerName: inUse ? room.stationLocks[stationId]?.playerName : null
    });
  });

  // 5. Cleanroom Text Chat Message
  socket.on('send_chat', (data) => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    const p = room.players.get(socket.id);
    const text = (data.text || '').trim();
    if (!text || text.length > 200) return;

    const chatPacket = {
      socketId: socket.id,
      sender: p ? p.name : 'Astronaut',
      text: text,
      timestamp: Date.now()
    };

    io.to(currentRoomId).emit('chat_received', chatPacket);
  });

  // 6. Handle Disconnection & Room Cleanup
  function handleLeave() {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    const leavingPlayer = room.players.get(socket.id);
    const pName = leavingPlayer ? leavingPlayer.name : socket.id;

    room.players.delete(socket.id);
    socket.leave(currentRoomId);

    // Release any stations locked by this player
    for (const [stId, lock] of Object.entries(room.stationLocks || {})) {
      if (lock.lockedBy === socket.id) {
        delete room.stationLocks[stId];
        io.to(currentRoomId).emit('station_lock_update', { stationId: stId, inUse: false });
      }
    }

    // Broadcast departure
    socket.to(currentRoomId).emit('player_left', {
      socketId: socket.id,
      name: pName,
      remainingCount: room.players.size
    });

    console.log(`[PLAYER LEFT] ${pName} (${socket.id}) left ${currentRoomId}. Remaining: ${room.players.size}`);

    // If host left, reassign host or if room empty, delete room
    if (room.players.size === 0) {
      rooms.delete(currentRoomId);
      console.log(`[ROOM DELETED] ${currentRoomId} (Empty)`);
    } else if (room.hostId === socket.id) {
      const nextHostId = room.players.keys().next().value;
      room.hostId = nextHostId;
      io.to(currentRoomId).emit('host_reassigned', { newHostSocketId: nextHostId });
    }

    currentRoomId = null;
  }

  socket.on('leave_room', handleLeave);
  socket.on('disconnect', handleLeave);
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`★ Horizon-X NASA Multiplayer Server Online on Port ${PORT} ★`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`=======================================================`);
});
