/**
 * Horizon-X | NASA Space Mission Design Game
 * 3D FPS Room of Facility
 * Specifications:
 * - Walls (All 4: North, East, West, South): Figma Node 401:8 Theme
 *   Base: #F8F3F0 | Top Trim: #014BAA | Bottom Trim: #014BAA
 * - Floor: #463F3A with 10% white #FFFFFF grid lines
 * - Ceiling: Unchanged (#F3EEE0)
 * - East Wall: Digital rectangular double border with live HRS : MIN : SEC clock (00 : 00 : 00)
 * - Room Objects: Initial black desk + Center black slab with nothing on top
 * - Controls: 360° Mouse Look (Pointer Lock) + WASD walking + Sprint + Collisions
 */

class FacilityFPSRoom {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Player State
    this.player = {
      height: 1.7, // eye level in meters
      pos: { x: 0, y: 1.7, z: 5.0 }, // Spawns near entrance looking North
      vel: { x: 0, y: 0, z: 0 },
      yaw: 0,   // Facing North (-Z)
      pitch: 0,
      speed: 3.8,
      sprintMult: 1.7,
      radius: 0.45
    };

    // Movement keys
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false
    };

    this.isLocked = false;
    this.isRunning = false;
    this.lastTime = performance.now();
    this.bobTimer = 0;
    this.animationFrameId = null;

    // Room Dimensions
    this.room = {
      width: 12.0,  // X: -6.0 to +6.0 (West to East)
      depth: 14.0,  // Z: -7.0 to +7.0 (North to South)
      height: 4.2   // Y: 0 to 4.2 (Floor to Ceiling)
    };

    // Obstacle 1: Initial Black Desk (West Wall)
    this.deskBox = {
      minX: -5.9,
      maxX: -3.8,
      minZ: -4.5,
      maxZ: 1.5,
      height: 0.88
    };

    // Obstacle 2: Center Black Slab (Center of Room)
    this.centerSlabBox = {
      minX: -1.2,
      maxX: 1.2,
      minZ: -0.8,
      maxZ: 0.8,
      height: 0.88
    };

    // Clock update throttle
    this.lastClockSec = -1;
    this.clockTexture = null;
    this.clockCanvas = null;
    this.clockCtx = null;

    this.init();
  }

  init() {
    if (typeof THREE === 'undefined') {
      console.warn('Three.js loading, waiting for library...');
      setTimeout(() => this.init(), 100);
      return;
    }

    // --- 1. Scene & Camera Setup ---
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x18181c);

    const aspect = this.container.clientWidth / this.container.clientHeight || (window.innerWidth / window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 100);
    this.camera.position.set(this.player.pos.x, this.player.pos.y, this.player.pos.z);
    this.camera.rotation.order = 'YXZ';

    // --- 2. WebGL Renderer ---
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // --- 3. Lighting (Auto-Adjusted for #F8F3F0 / #014BAA Theme) ---
    this.setupLighting();

    // --- 4. Room Geometry ---
    this.buildFacilityRoom();

    // --- 5. Event Listeners ---
    this.setupControls();

    window.addEventListener('resize', () => this.onWindowResize());
  }

  setupLighting() {
    // Ambient Light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(ambientLight);

    // Ceiling Main Downlights
    const light1 = new THREE.PointLight(0xffffff, 0.75, 16);
    light1.position.set(-2.8, 3.8, -2.5);
    light1.castShadow = true;
    light1.shadow.mapSize.width = 1024;
    light1.shadow.mapSize.height = 1024;
    this.scene.add(light1);

    const light2 = new THREE.PointLight(0xffffff, 0.75, 16);
    light2.position.set(2.8, 3.8, -2.5);
    light2.castShadow = true;
    this.scene.add(light2);

    // Center Slab Spotlight
    const centerLight = new THREE.PointLight(0xffffff, 0.65, 12);
    centerLight.position.set(0, 3.8, 0);
    this.scene.add(centerLight);

    // East Wall Digital Clock Accent Light
    const eastClockLight = new THREE.PointLight(0x014baa, 0.6, 8);
    eastClockLight.position.set(5.2, 2.4, 0);
    this.scene.add(eastClockLight);

    // Soft Entrance Fill Light
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.35);
    fillLight.position.set(0, 3.5, 6);
    this.scene.add(fillLight);
  }

  buildFacilityRoom() {
    const W = this.room.width;
    const D = this.room.depth;
    const H = this.room.height;

    // --- 1. FLOOR (#463f3a with 10% White Grid Lines) ---
    const floorTexture = this.generateGridFloorTexture();
    const floorMaterial = new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.45,
      metalness: 0.1
    });

    const floorGeo = new THREE.PlaneGeometry(W, D);
    const floorMesh = new THREE.Mesh(floorGeo, floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, 0);
    floorMesh.receiveShadow = true;
    this.scene.add(floorMesh);

    // 10% White Grid Overlay for tactile grid line depth
    const gridHelper = new THREE.GridHelper(W, 12, 0xffffff, 0xffffff);
    gridHelper.material.opacity = 0.10;
    gridHelper.material.transparent = true;
    gridHelper.position.set(0, 0.005, 0);
    this.scene.add(gridHelper);

    // --- 2. CEILING (Unchanged) ---
    const ceilingMaterial = new THREE.MeshLambertMaterial({
      color: 0xf3eee0
    });
    const ceilingGeo = new THREE.PlaneGeometry(W, D);
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMaterial);
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.set(0, H, 0);
    this.scene.add(ceilingMesh);

    // Ceiling light fixtures
    this.createCeilingFixtures();

    // --- 3. ALL 4 WALLS (Figma Node 401:8 Theme: #014BAA + #F8F3F0) ---
    const wallTexture = this.generateFacilityWallTexture();
    const wallMaterial = new THREE.MeshStandardMaterial({
      map: wallTexture,
      roughness: 0.55,
      metalness: 0.08,
      side: THREE.FrontSide
    });

    // North Wall (Back: Z = -D/2)
    const northWallGeo = new THREE.PlaneGeometry(W, H);
    const northWall = new THREE.Mesh(northWallGeo, wallMaterial);
    northWall.position.set(0, H / 2, -D / 2);
    northWall.receiveShadow = true;
    this.scene.add(northWall);

    // South Wall (Front / Entrance: Z = +D/2)
    const southWall = new THREE.Mesh(northWallGeo, wallMaterial);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, H / 2, D / 2);
    southWall.receiveShadow = true;
    this.scene.add(southWall);

    // West Wall (Left: X = -W/2)
    const sideWallGeo = new THREE.PlaneGeometry(D, H);
    const westWall = new THREE.Mesh(sideWallGeo, wallMaterial);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-W / 2, H / 2, 0);
    westWall.receiveShadow = true;
    this.scene.add(westWall);

    // East Wall (Right: X = +W/2)
    const eastWall = new THREE.Mesh(sideWallGeo, wallMaterial);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(W / 2, H / 2, 0);
    eastWall.receiveShadow = true;
    this.scene.add(eastWall);

    // --- 4. EAST WALL: DIGITAL DOUBLE-BORDER CLOCK (HRS : MIN : SEC) ---
    this.createEastWallDigitalClock(W / 2 - 0.04, 2.3, 0);

    // --- 5. INITIAL BLACK DESK (Along West Wall - Preserved) ---
    this.createInitialDesk();

    // --- 6. CENTER BLACK SLAB (Clean rectangular black slab with nothing on top) ---
    this.createCenterBlackSlab();
  }

  // Generates wall texture according to Figma Node 401:8 (#014BAA top/bottom trim + #F8F3F0 base)
  generateFacilityWallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // 1. Base Wall Color: #F8F3F0
    ctx.fillStyle = '#f8f3f0';
    ctx.fillRect(0, 0, 512, 1024);

    // 2. Top Trim Stripe: #014BAA (8.4% of wall height ~ 86px on 1024px)
    ctx.fillStyle = '#014baa';
    ctx.fillRect(0, 0, 512, 86);

    // 3. Bottom Trim Stripe: #014BAA (8.4% of wall height ~ 86px on 1024px)
    ctx.fillRect(0, 1024 - 86, 512, 86);

    // Subtle crisp border seams between the blue trim and white wall
    ctx.strokeStyle = 'rgba(1, 75, 170, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 86);
    ctx.lineTo(512, 86);
    ctx.moveTo(0, 1024 - 86);
    ctx.lineTo(512, 1024 - 86);
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  }

  // Generates floor texture with #463f3a background and 10% white lines
  generateGridFloorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Base color #463f3a
    ctx.fillStyle = '#463f3a';
    ctx.fillRect(0, 0, 512, 512);

    // 10% opacity white grid lines (#FFFFFF 10%)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 3;

    const tileSize = 64; // 8x8 tiles per texture block
    for (let x = 0; x <= 512; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 7); // Repeats across 12m x 14m room
    return texture;
  }

  // East Wall: Digital Rectangular Double-Border Clock
  createEastWallDigitalClock(posX, posY, posZ) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 420;
    this.clockCanvas = canvas;
    this.clockCtx = canvas.getContext('2d');

    this.clockTexture = new THREE.CanvasTexture(canvas);
    this.clockTexture.minFilter = THREE.LinearFilter;

    // Render initial clock state
    this.updateClockTexture();

    const displayMat = new THREE.MeshBasicMaterial({
      map: this.clockTexture,
      transparent: true
    });

    const displayGeo = new THREE.PlaneGeometry(3.6, 1.48);
    const displayMesh = new THREE.Mesh(displayGeo, displayMat);

    // Positioned on East wall facing West (into room)
    displayMesh.position.set(posX, posY, posZ);
    displayMesh.rotation.y = -Math.PI / 2;
    this.scene.add(displayMesh);

    // Double Border Physical Frame Base (Recessed Wall Mount)
    const frameGeo = new THREE.BoxGeometry(0.04, 1.56, 3.68);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x18181a,
      roughness: 0.3,
      metalness: 0.8
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.set(posX + 0.02, posY, posZ);
    this.scene.add(frameMesh);
  }

  updateClockTexture() {
    if (!this.clockCtx || !this.clockCanvas) return;
    const ctx = this.clockCtx;
    const W = this.clockCanvas.width;
    const H = this.clockCanvas.height;

    // Clear
    ctx.clearRect(0, 0, W, H);

    // Digital Housing Background
    ctx.fillStyle = '#0a0a0d';
    ctx.fillRect(0, 0, W, H);

    // --- RECTANGULAR DOUBLE BORDER ---
    // Outer Border
    ctx.strokeStyle = '#014baa';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // Inner Border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, W - 68, H - 68);

    // Sub-header Label
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.font = '500 24px "Tektur", sans-serif';
    ctx.textAlign = 'center';
    ctx.letterSpacing = '6px';
    ctx.fillText('FACILITY MISSION CLOCK // UTC', W / 2, 75);

    // Live HRS : MIN : SEC
    const now = new Date();
    const hrs = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const sec = String(now.getSeconds()).padStart(2, '0');
    const timeString = `${hrs} : ${min} : ${sec}`;

    // Large Digital Readout
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 105px "Tektur", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(timeString, W / 2, H / 2 + 18);

    // Secondary Sub-label
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '400 20px "Tektur", sans-serif';
    ctx.fillText('HRS      :      MIN      :      SEC', W / 2, H - 55);

    if (this.clockTexture) {
      this.clockTexture.needsUpdate = true;
    }
  }

  // --- Initial Black Desk (West Wall - Preserved) ---
  createInitialDesk() {
    const d = this.deskBox;
    const width = d.maxX - d.minX; // ~2.1m
    const length = d.maxZ - d.minZ; // ~6.0m
    const height = d.height; // 0.88m
    const posX = d.minX + width / 2;
    const posZ = d.minZ + length / 2;

    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x111113, // Solid black
      roughness: 0.4,
      metalness: 0.2
    });

    // Top
    const topGeo = new THREE.BoxGeometry(width, 0.08, length);
    const topMesh = new THREE.Mesh(topGeo, deskMat);
    topMesh.position.set(posX, height, posZ);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    this.scene.add(topMesh);

    // Front Leg
    const frontLegGeo = new THREE.BoxGeometry(width, height, 0.08);
    const frontLeg = new THREE.Mesh(frontLegGeo, deskMat);
    frontLeg.position.set(posX, height / 2, d.maxZ);
    frontLeg.castShadow = true;
    frontLeg.receiveShadow = true;
    this.scene.add(frontLeg);

    // Inner Side Leg
    const sideLegGeo = new THREE.BoxGeometry(0.08, height, length);
    const sideLeg = new THREE.Mesh(sideLegGeo, deskMat);
    sideLeg.position.set(d.maxX, height / 2, posZ);
    sideLeg.castShadow = true;
    sideLeg.receiveShadow = true;
    this.scene.add(sideLeg);

    // Back Leg
    const backLeg = new THREE.Mesh(frontLegGeo, deskMat);
    backLeg.position.set(posX, height / 2, d.minZ);
    this.scene.add(backLeg);

    // Terminal Monitor on the initial desk
    this.createDeskTerminal(posX + 0.3, height + 0.04, posZ - 0.8);
  }

  // --- Center Black Slab (New Object in Room Center, Nothing on Top) ---
  createCenterBlackSlab() {
    const c = this.centerSlabBox;
    const width = c.maxX - c.minX;   // 2.4m
    const length = c.maxZ - c.minZ;  // 1.6m
    const height = c.height;         // 0.88m

    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x111113, // Solid black slab
      roughness: 0.35,
      metalness: 0.25
    });

    // Main Center Slab Solid Rectangular Block
    const slabGeo = new THREE.BoxGeometry(width, height, length);
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.position.set(0, height / 2, 0); // Exactly in the center of the room
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;
    this.scene.add(slabMesh);

    // Clean subtle chamfered top plate
    const topPlateGeo = new THREE.BoxGeometry(width + 0.04, 0.05, length + 0.04);
    const topPlate = new THREE.Mesh(topPlateGeo, slabMat);
    topPlate.position.set(0, height, 0);
    topPlate.castShadow = true;
    topPlate.receiveShadow = true;
    this.scene.add(topPlate);
    // Nothing placed on top of this center slab as requested!
  }

  createDeskTerminal(x, y, z) {
    const terminalGroup = new THREE.Group();

    // Stand
    const baseGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.04, 16);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x333338, metalness: 0.8, roughness: 0.3 });
    const baseMesh = new THREE.Mesh(baseGeo, standMat);
    baseMesh.position.y = 0.02;
    terminalGroup.add(baseMesh);

    const stemGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.25, 12);
    const stemMesh = new THREE.Mesh(stemGeo, standMat);
    stemMesh.position.y = 0.15;
    terminalGroup.add(stemMesh);

    // Monitor
    const screenGeo = new THREE.BoxGeometry(0.85, 0.48, 0.05);
    const screenCasingMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1f });
    const screenMesh = new THREE.Mesh(screenGeo, screenCasingMat);
    screenMesh.position.set(0, 0.4, 0);
    screenMesh.rotation.y = Math.PI / 4;
    terminalGroup.add(screenMesh);

    const displayGeo = new THREE.PlaneGeometry(0.80, 0.43);
    const displayMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const displayFace = new THREE.Mesh(displayGeo, displayMat);
    displayFace.position.set(0, 0.4, 0.03);
    displayFace.rotation.y = Math.PI / 4;
    terminalGroup.add(displayFace);

    const termLight = new THREE.PointLight(0x00f0ff, 0.45, 3);
    termLight.position.set(0, 0.45, 0.2);
    terminalGroup.add(termLight);

    terminalGroup.position.set(x, y, z);
    this.scene.add(terminalGroup);
  }

  createCeilingFixtures() {
    const fixtureMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const fixtureGeo = new THREE.BoxGeometry(1.4, 0.05, 3.5);

    const f1 = new THREE.Mesh(fixtureGeo, fixtureMat);
    f1.position.set(-2.8, this.room.height - 0.02, -2.5);
    this.scene.add(f1);

    const f2 = new THREE.Mesh(fixtureGeo, fixtureMat);
    f2.position.set(2.8, this.room.height - 0.02, -2.5);
    this.scene.add(f2);
  }

  // --- Controls & Pointer Lock ---
  setupControls() {
    const canvas = this.renderer.domElement;

    canvas.addEventListener('click', () => {
      if (!this.isLocked) {
        canvas.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = (document.pointerLockElement === canvas);
      const hudLockPrompt = document.getElementById('hudLockPrompt');
      if (hudLockPrompt) {
        hudLockPrompt.style.display = this.isLocked ? 'none' : 'block';
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked) return;

      const sensitivity = 0.0022;
      this.player.yaw -= e.movementX * sensitivity;
      this.player.pitch -= e.movementY * sensitivity;

      const maxPitch = Math.PI / 2 - 0.08;
      this.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.player.pitch));
    });

    window.addEventListener('keydown', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.keys.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.keys.sprint = true;
          break;
        case 'KeyE':
          this.interactConsole();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.keys.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.keys.sprint = false;
          break;
      }
    });
  }

  interactConsole() {
    const dist = Math.hypot(this.player.pos.x - (-4.0), this.player.pos.z - (-0.5));
    if (dist < 2.5) {
      if (window.showConfirmation) {
        window.showConfirmation(
          'ACCESS FACILITY MISSION COMPUTER?',
          () => {
            alert('Mission Computer Online: Initializing Spacecraft Design Subsystem...');
          }
        );
      }
    }
  }

  // --- Physics & Collision (Perimeter Walls + Left Desk + Center Slab) ---
  updatePhysics(delta) {
    if (delta > 0.1) delta = 0.1;

    let speed = this.player.speed;
    if (this.keys.sprint) speed *= this.player.sprintMult;

    const forwardX = -Math.sin(this.player.yaw);
    const forwardZ = -Math.cos(this.player.yaw);
    const rightX = Math.cos(this.player.yaw);
    const rightZ = -Math.sin(this.player.yaw);

    let moveX = 0;
    let moveZ = 0;

    if (this.keys.forward) {
      moveX += forwardX;
      moveZ += forwardZ;
    }
    if (this.keys.backward) {
      moveX -= forwardX;
      moveZ -= forwardZ;
    }
    if (this.keys.left) {
      moveX -= rightX;
      moveZ -= rightZ;
    }
    if (this.keys.right) {
      moveX += rightX;
      moveZ += rightZ;
    }

    const length = Math.hypot(moveX, moveZ);
    if (length > 0) {
      moveX = (moveX / length) * speed * delta;
      moveZ = (moveZ / length) * speed * delta;

      this.bobTimer += delta * (this.keys.sprint ? 14 : 9);
      const bobAmount = Math.sin(this.bobTimer) * 0.035;
      this.camera.position.y = this.player.height + bobAmount;
    } else {
      this.camera.position.y = this.player.height;
    }

    const nextX = this.player.pos.x + moveX;
    const nextZ = this.player.pos.z + moveZ;

    // 1. Collision with Perimeter Walls
    const pad = this.player.radius;
    const minWallX = -this.room.width / 2 + pad;
    const maxWallX = this.room.width / 2 - pad;
    const minWallZ = -this.room.depth / 2 + pad;
    const maxWallZ = this.room.depth / 2 - pad;

    let targetX = Math.max(minWallX, Math.min(maxWallX, nextX));
    let targetZ = Math.max(minWallZ, Math.min(maxWallZ, nextZ));

    // 2. Collision with Left Black Desk
    const d = this.deskBox;
    if (targetX >= (d.minX - pad) && targetX <= (d.maxX + pad) &&
        targetZ >= (d.minZ - pad) && targetZ <= (d.maxZ + pad)) {
      const distRight = Math.abs(targetX - (d.maxX + pad));
      const distFront = Math.abs(targetZ - (d.maxZ + pad));
      const distBack = Math.abs(targetZ - (d.minZ - pad));

      if (distRight < distFront && distRight < distBack) {
        targetX = d.maxX + pad;
      } else if (distFront < distBack) {
        targetZ = d.maxZ + pad;
      } else {
        targetZ = d.minZ - pad;
      }
    }

    // 3. Collision with Center Black Slab
    const c = this.centerSlabBox;
    if (targetX >= (c.minX - pad) && targetX <= (c.maxX + pad) &&
        targetZ >= (c.minZ - pad) && targetZ <= (c.maxZ + pad)) {
      const distLeft = Math.abs(targetX - (c.minX - pad));
      const distRight = Math.abs(targetX - (c.maxX + pad));
      const distFront = Math.abs(targetZ - (c.maxZ + pad));
      const distBack = Math.abs(targetZ - (c.minZ - pad));

      const minDist = Math.min(distLeft, distRight, distFront, distBack);
      if (minDist === distLeft) targetX = c.minX - pad;
      else if (minDist === distRight) targetX = c.maxX + pad;
      else if (minDist === distFront) targetZ = c.maxZ + pad;
      else targetZ = c.minZ - pad;
    }

    this.player.pos.x = targetX;
    this.player.pos.z = targetZ;

    this.camera.position.x = this.player.pos.x;
    this.camera.position.z = this.player.pos.z;
    this.camera.rotation.y = this.player.yaw;
    this.camera.rotation.x = this.player.pitch;

    // Proximity to Left Desk Console
    const distToConsole = Math.hypot(this.player.pos.x - (-4.0), this.player.pos.z - (-0.5));
    const consolePrompt = document.getElementById('hudConsolePrompt');
    if (consolePrompt) {
      consolePrompt.style.display = distToConsole < 2.5 ? 'block' : 'none';
    }

    // Update Coordinates HUD
    const posHud = document.getElementById('hudCoordinates');
    if (posHud) {
      posHud.textContent = `X: ${this.player.pos.x.toFixed(1)}m | Z: ${this.player.pos.z.toFixed(1)}m`;
    }
  }

  // --- Animation Loop ---
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();

    const loop = (time) => {
      if (!this.isRunning) return;

      const delta = (time - this.lastTime) / 1000;
      this.lastTime = time;

      // Update Digital Clock once per second
      const currentSec = Math.floor(time / 1000);
      if (currentSec !== this.lastClockSec) {
        this.lastClockSec = currentSec;
        this.updateClockTexture();
      }

      this.updatePhysics(delta);
      this.renderer.render(this.scene, this.camera);

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  stop() {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock();
    }
  }

  onWindowResize() {
    if (!this.renderer || !this.camera || !this.container) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}

// Global instance launcher
window.FacilityFPSRoom = FacilityFPSRoom;
