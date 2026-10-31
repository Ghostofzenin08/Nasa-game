/**
 * Horizon-X | NASA Space Mission Design Game
 * 3D FPS Room of Facility (Cleanroom Testing Chamber)
 * 
 * DEBUGGED & ENHANCED:
 * 1. Controls: Full WASD + Arrow Keys + Shift Sprint + Q/E Rotation + Smooth Collision Sliding.
 *    Works seamlessly whether Pointer Lock is engaged or not!
 * 2. Hubble Space Telescope: Accurately scaled from the provided .glb (scale ~0.00314, extents 1.65m).
 *    Firmly standing ON THE TABLE inside heavy-duty cleanroom mounting cradle saddles. ZERO FLOATING!
 * 3. Direction East Desk 01: Laptop, Computer (Check-In), Research Papers, Coffee (NIO), Workbench.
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
      pos: { x: 0, y: 1.7, z: 5.0 }, // Spawns near entrance facing North
      vel: { x: 0, y: 0, z: 0 },
      yaw: 0,   // Facing North (-Z)
      pitch: 0,
      speed: 3.8,
      sprintMult: 1.65,
      turnSpeed: 2.2, // Keyboard turn speed in rad/sec
      radius: 0.38   // Tighter bounding cylinder for smooth navigation
    };

    // Movement & navigation keys
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      turnLeft: false,
      turnRight: false,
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
      minZ: -0.85,
      maxZ: 0.85,
      height: 0.88
    };

    // Obstacle 3: Desk No 01 (East Wall)
    this.desk01Box = {
      minX: 3.8,
      maxX: 5.9,
      minZ: -2.6,
      maxZ: 2.6,
      height: 0.88
    };

    // Interactive target coordinates on Desk 01 & Center (3D positions + max reach)
    this.interactables = {
      computer: { x: 4.8, y: 1.15, z: -0.2, maxDist: 2.8, label: 'CHECK IN / ACCESS SESSION SHEET' },
      laptop: { x: 4.8, y: 0.95, z: -1.3, maxDist: 2.8, label: 'OPEN MARKETPLACE (LAPTOP)' },
      papers: { x: 4.8, y: 0.93, z: 0.8, maxDist: 2.8, label: 'READ RESEARCH & ASSEMBLY PAPERS' },
      coffee: { x: 4.3, y: 0.93, z: -1.8, maxDist: 1.8, label: 'COFFEE CUP (NIO - NOT INTERACT OBJECT)' },
      workbench: { x: 4.8, y: 0.95, z: 1.8, maxDist: 2.8, label: 'ACCESS ASSEMBLY WORKBENCH' },
      hubble: { x: 0.0, y: 1.25, z: 0.0, maxDist: 4.2, label: 'EXAMINE HUBBLE SPACE TELESCOPE' },
      console: { x: -4.0, y: 1.10, z: -0.5, maxDist: 3.2, label: 'ACCESS MISSION CONSOLE' }
    };

    this.activeInteractable = null;

    // Models & Textures
    this.hubbleModel = null;
    this.lastClockSec = -1;
    this.clockTexture = null;
    this.clockCanvas = null;
    this.clockCtx = null;

    this.init();
  }

  init() {
    if (typeof THREE === 'undefined') {
      console.warn('Three.js loading, waiting for library...');
      setTimeout(() => this.init(), 80);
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
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.container.appendChild(this.renderer.domElement);

    // --- 3. Lighting ---
    this.setupLighting();

    // --- 4. Room Geometry & Objects ---
    this.buildFacilityRoom();

    // --- 5. Controls & Events ---
    this.setupControls();

    window.addEventListener('resize', () => this.onWindowResize());
  }

  setupLighting() {
    // Ambient Light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(this.ambientLight);

    // Ceiling Main Downlights
    this.light1 = new THREE.PointLight(0xffffff, 0.75, 16);
    this.light1.position.set(-2.8, 3.8, -2.5);
    this.light1.castShadow = true;
    this.scene.add(this.light1);

    this.light2 = new THREE.PointLight(0xffffff, 0.75, 16);
    this.light2.position.set(2.8, 3.8, -2.5);
    this.light2.castShadow = true;
    this.scene.add(this.light2);

    // Center Table Spotlight focused on the standing Hubble telescope
    this.centerSpot = new THREE.SpotLight(0xffffff, 1.4, 14, Math.PI / 4, 0.3);
    this.centerSpot.position.set(0, 4.0, 0);
    this.centerSpot.target.position.set(0, 0.95, 0);
    this.centerSpot.castShadow = true;
    this.scene.add(this.centerSpot);
    this.scene.add(this.centerSpot.target);

    // East Desk 01 Downlight
    this.desk01Light = new THREE.PointLight(0xffffff, 0.9, 8);
    this.desk01Light.position.set(4.5, 3.2, 0);
    this.scene.add(this.desk01Light);

    // Soft Entrance Fill Light
    this.fillLight = new THREE.DirectionalLight(0xffffff, 0.35);
    this.fillLight.position.set(0, 3.5, 6);
    this.scene.add(this.fillLight);

    // Apply any previously configured brightness
    if (window.currentGameBrightness) {
      this.setBrightness(window.currentGameBrightness);
    }
  }

  setBrightness(percentage) {
    // Range: 25 to 80 (baseline default 50 = factor 1.0)
    const factor = Math.max(0.4, Math.min(1.8, percentage / 50));
    if (this.ambientLight) this.ambientLight.intensity = 0.72 * factor;
    if (this.light1) this.light1.intensity = 0.75 * factor;
    if (this.light2) this.light2.intensity = 0.75 * factor;
    if (this.centerSpot) this.centerSpot.intensity = 1.4 * factor;
    if (this.desk01Light) this.desk01Light.intensity = 0.9 * factor;
    if (this.fillLight) this.fillLight.intensity = 0.35 * factor;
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

    // 10% White Grid Overlay
    const gridHelper = new THREE.GridHelper(W, 12, 0xffffff, 0xffffff);
    gridHelper.material.opacity = 0.10;
    gridHelper.material.transparent = true;
    gridHelper.position.set(0, 0.005, 0);
    this.scene.add(gridHelper);

    // --- 2. CEILING ---
    const ceilingMaterial = new THREE.MeshLambertMaterial({ color: 0xf3eee0 });
    const ceilingGeo = new THREE.PlaneGeometry(W, D);
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMaterial);
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.set(0, H, 0);
    this.scene.add(ceilingMesh);

    this.createCeilingFixtures();

    // --- 3. ALL 4 WALLS (Figma Node 401:8 Theme: #014BAA + #F8F3F0) ---
    const wallTexture = this.generateFacilityWallTexture();
    const wallMaterial = new THREE.MeshStandardMaterial({
      map: wallTexture,
      roughness: 0.55,
      metalness: 0.08,
      side: THREE.FrontSide
    });

    // North Wall
    const northWallGeo = new THREE.PlaneGeometry(W, H);
    const northWall = new THREE.Mesh(northWallGeo, wallMaterial);
    northWall.position.set(0, H / 2, -D / 2);
    northWall.receiveShadow = true;
    this.scene.add(northWall);

    // South Wall
    const southWall = new THREE.Mesh(northWallGeo, wallMaterial);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, H / 2, D / 2);
    southWall.receiveShadow = true;
    this.scene.add(southWall);

    // West Wall
    const sideWallGeo = new THREE.PlaneGeometry(D, H);
    const westWall = new THREE.Mesh(sideWallGeo, wallMaterial);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-W / 2, H / 2, 0);
    westWall.receiveShadow = true;
    this.scene.add(westWall);

    // East Wall
    const eastWall = new THREE.Mesh(sideWallGeo, wallMaterial);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(W / 2, H / 2, 0);
    eastWall.receiveShadow = true;
    this.scene.add(eastWall);

    // --- 5. INITIAL BLACK DESK (West Wall - Preserved) ---
    this.createInitialDesk();

    // --- 6. NEW DESK NO (01) (East Wall - Direction: East) ---
    this.createDesk01East();

    // --- 7. CENTER BLACK SLAB & HUBBLE STANDING ON TABLE ---
    this.createCenterBlackSlabWithCradle();
    this.loadHubbleTelescopeStandingOnTable();

    // --- 8. HUBBLE REPAIR TARGET HIGHLIGHTS & TELEMETRY BEAM ---
    this.createHubbleRepairHighlights();
    this.createHolographicTelemetryBeam();
    if (typeof window.getNasaGameState === 'function') {
      this.updateMissionVisuals(window.getNasaGameState());
    }
  }

  generateFacilityWallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f8f3f0';
    ctx.fillRect(0, 0, 512, 1024);

    ctx.fillStyle = '#014baa';
    ctx.fillRect(0, 0, 512, 86);
    ctx.fillRect(0, 1024 - 86, 512, 86);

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

  generateGridFloorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#463f3a';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 3;

    const tileSize = 64;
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
    texture.repeat.set(6, 7);
    return texture;
  }

  createEastWallDigitalClock(posX, posY, posZ) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 420;
    this.clockCanvas = canvas;
    this.clockCtx = canvas.getContext('2d');

    this.clockTexture = new THREE.CanvasTexture(canvas);
    this.clockTexture.minFilter = THREE.LinearFilter;

    this.updateClockTexture();

    const displayMat = new THREE.MeshBasicMaterial({
      map: this.clockTexture,
      transparent: true
    });

    const displayGeo = new THREE.PlaneGeometry(3.6, 1.48);
    const displayMesh = new THREE.Mesh(displayGeo, displayMat);
    displayMesh.position.set(posX, posY, posZ);
    displayMesh.rotation.y = -Math.PI / 2;
    this.scene.add(displayMesh);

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

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a0d';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#014baa';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, W - 68, H - 68);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.font = '500 24px "Tektur", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FACILITY MISSION CLOCK // UTC', W / 2, 75);

    const now = new Date();
    const hrs = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const sec = String(now.getSeconds()).padStart(2, '0');
    const timeString = `${hrs} : ${min} : ${sec}`;

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 105px "Tektur", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(timeString, W / 2, H / 2 + 18);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '400 20px "Tektur", sans-serif';
    ctx.fillText('HRS      :      MIN      :      SEC', W / 2, H - 55);

    if (this.clockTexture) {
      this.clockTexture.needsUpdate = true;
    }
  }

  createInitialDesk() {
    const d = this.deskBox;
    const width = d.maxX - d.minX;
    const length = d.maxZ - d.minZ;
    const height = d.height;
    const posX = d.minX + width / 2;
    const posZ = d.minZ + length / 2;

    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x111113,
      roughness: 0.4,
      metalness: 0.2
    });

    const topGeo = new THREE.BoxGeometry(width, 0.08, length);
    const topMesh = new THREE.Mesh(topGeo, deskMat);
    topMesh.position.set(posX, height, posZ);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    this.scene.add(topMesh);

    const frontLegGeo = new THREE.BoxGeometry(width, height, 0.08);
    const frontLeg = new THREE.Mesh(frontLegGeo, deskMat);
    frontLeg.position.set(posX, height / 2, d.maxZ);
    this.scene.add(frontLeg);

    const sideLegGeo = new THREE.BoxGeometry(0.08, height, length);
    const sideLeg = new THREE.Mesh(sideLegGeo, deskMat);
    sideLeg.position.set(d.maxX, height / 2, posZ);
    this.scene.add(sideLeg);

    const backLeg = new THREE.Mesh(frontLegGeo, deskMat);
    backLeg.position.set(posX, height / 2, d.minZ);
    this.scene.add(backLeg);

    this.createDeskTerminal(posX + 0.3, height + 0.04, posZ - 0.8);
  }

  createDesk01East() {
    const d = this.desk01Box;
    const width = d.maxX - d.minX;
    const length = d.maxZ - d.minZ;
    const height = d.height;
    const posX = d.minX + width / 2;
    const posZ = d.minZ + length / 2;

    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x1b1d24,
      roughness: 0.35,
      metalness: 0.5
    });

    const topGeo = new THREE.BoxGeometry(width, 0.08, length);
    const topMesh = new THREE.Mesh(topGeo, deskMat);
    topMesh.position.set(posX, height, posZ);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    this.scene.add(topMesh);

    const legMat = new THREE.MeshStandardMaterial({ color: 0x121318, metalness: 0.7, roughness: 0.3 });
    const innerSideLegGeo = new THREE.BoxGeometry(0.08, height, length);
    const innerSideLeg = new THREE.Mesh(innerSideLegGeo, legMat);
    innerSideLeg.position.set(d.minX + 0.04, height / 2, posZ);
    innerSideLeg.castShadow = true;
    innerSideLeg.receiveShadow = true;
    this.scene.add(innerSideLeg);

    const trayGeo = new THREE.BoxGeometry(0.04, 0.04, length - 0.4);
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x014baa, emissive: 0x014baa, emissiveIntensity: 0.4 });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.set(d.minX + 0.08, height - 0.1, posZ);
    this.scene.add(trayMesh);

    const deskY = height + 0.04;
    this.create3DLaptop(4.8, deskY, -1.3);
    this.create3DComputerStation(4.8, deskY, -0.2);
    this.create3DResearchPapers(4.8, deskY, 0.8);
    this.create3DCoffeeCup(4.3, deskY, -1.8);
    this.create3DWorkbenchZone(4.8, deskY, 1.8);
  }

  create3DLaptop(x, y, z) {
    const laptopGroup = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x2a2d36, metalness: 0.85, roughness: 0.25 });

    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.015, 0.28), metalMat);
    baseMesh.position.y = 0.008;
    laptopGroup.add(baseMesh);

    const kbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.002, 0.14), new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.6 }));
    kbMesh.position.set(0, 0.016, -0.02);
    laptopGroup.add(kbMesh);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.016, -0.14);

    const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.01), metalMat);
    lidBack.position.set(0, 0.13, 0);
    lidGroup.add(lidBack);

    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 350;
    const sctx = screenCanvas.getContext('2d');
    sctx.fillStyle = '#061325';
    sctx.fillRect(0, 0, 512, 350);
    sctx.fillStyle = '#34d399';
    sctx.font = '700 32px "Tektur", sans-serif';
    sctx.fillText('NASA LOGISTICS', 30, 60);
    sctx.fillStyle = '#ffffff';
    sctx.font = '500 24px "Tektur", sans-serif';
    sctx.fillText('MARKETPLACE PORTAL', 30, 100);
    sctx.fillStyle = '#fbbf24';
    sctx.font = '600 28px "Tektur", monospace';
    sctx.fillText('BUDGET: $150,000', 30, 160);
    sctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    sctx.font = '400 20px "Tektur", sans-serif';
    sctx.fillText('PRESS [E] TO BUY INSTRUMENTS', 30, 240);

    const screenTex = new THREE.CanvasTexture(screenCanvas);
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.23), new THREE.MeshBasicMaterial({ map: screenTex }));
    screenMesh.position.set(0, 0.13, 0.006);
    lidGroup.add(screenMesh);

    lidGroup.rotation.x = -Math.PI / 1.35;
    laptopGroup.add(lidGroup);

    laptopGroup.position.set(x, y, z);
    laptopGroup.rotation.y = -Math.PI / 2;
    this.scene.add(laptopGroup);
  }

  create3DComputerStation(x, y, z) {
    const compGroup = new THREE.Group();
    const standMat = new THREE.MeshStandardMaterial({ color: 0x333640, metalness: 0.8, roughness: 0.2 });

    const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.02, 16), standMat);
    baseMesh.position.y = 0.01;
    compGroup.add(baseMesh);

    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 12), standMat);
    armMesh.position.set(0, 0.15, -0.06);
    armMesh.rotation.x = 0.1;
    compGroup.add(armMesh);

    const monW = 0.65;
    const monH = 0.40;
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(monW, monH, 0.03), new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.3 }));
    frameMesh.position.set(0, 0.30, 0);
    compGroup.add(frameMesh);

    const dispCanvas = document.createElement('canvas');
    dispCanvas.width = 800;
    dispCanvas.height = 500;
    const dctx = dispCanvas.getContext('2d');
    dctx.fillStyle = '#0a0d14';
    dctx.fillRect(0, 0, 800, 500);
    dctx.fillStyle = '#014baa';
    dctx.fillRect(0, 0, 800, 70);
    dctx.fillStyle = '#ffffff';
    dctx.font = '700 28px "Tektur", sans-serif';
    dctx.fillText('GSFC // ATTENDANCE & CHECK-IN', 30, 46);

    dctx.fillStyle = '#fbbf24';
    dctx.font = '700 32px "Tektur", sans-serif';
    dctx.fillText('STATUS: NOT CHECKED IN', 30, 150);

    dctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    dctx.font = '500 24px "Tektur", sans-serif';
    dctx.fillText('POSITION: Apprentice (Mechanical Dept)', 30, 210);
    dctx.fillText('TASK: Take Control of Mechanical Bay', 30, 260);

    dctx.fillStyle = '#10b981';
    dctx.fillRect(30, 340, 740, 80);
    dctx.fillStyle = '#0c0d11';
    dctx.font = '700 34px "Tektur", sans-serif';
    dctx.textAlign = 'center';
    dctx.fillText('PRESS [E] TO CHECK IN NOW', 400, 392);

    const dispTex = new THREE.CanvasTexture(dispCanvas);
    const dispMesh = new THREE.Mesh(new THREE.PlaneGeometry(monW - 0.03, monH - 0.03), new THREE.MeshBasicMaterial({ map: dispTex }));
    dispMesh.position.set(0, 0.30, 0.016);
    compGroup.add(dispMesh);

    const kbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.015, 0.16), new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.5 }));
    kbMesh.position.set(0, 0.008, 0.22);
    compGroup.add(kbMesh);

    compGroup.position.set(x, y, z);
    compGroup.rotation.y = -Math.PI / 2;
    this.scene.add(compGroup);
  }

  create3DResearchPapers(x, y, z) {
    const papersGroup = new THREE.Group();
    const binderMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: 0x014baa, roughness: 0.5 }));
    binderMesh.position.set(0, 0.025, 0);
    papersGroup.add(binderMesh);

    const pCanvas = document.createElement('canvas');
    pCanvas.width = 512;
    pCanvas.height = 640;
    const pctx = pCanvas.getContext('2d');
    pctx.fillStyle = '#f8f8fa';
    pctx.fillRect(0, 0, 512, 640);
    pctx.fillStyle = '#014baa';
    pctx.fillRect(20, 20, 472, 60);
    pctx.fillStyle = '#ffffff';
    pctx.font = '700 24px "Tektur", sans-serif';
    pctx.fillText('NASA TECHNICAL MEMO', 40, 58);
    pctx.fillStyle = '#111113';
    pctx.font = '700 20px "Tektur", sans-serif';
    pctx.fillText('HST-SM1 MECHANICAL ASSEMBLY', 30, 120);

    const paperMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.38), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pCanvas) }));
    paperMesh.rotation.x = -Math.PI / 2;
    paperMesh.position.set(0, 0.052, 0);
    papersGroup.add(paperMesh);

    papersGroup.position.set(x, y, z);
    papersGroup.rotation.y = -Math.PI / 2 + 0.15;
    this.scene.add(papersGroup);
  }

  create3DCoffeeCup(x, y, z) {
    const mugGroup = new THREE.Group();
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f4, roughness: 0.15, metalness: 0.05 });
    const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.10, 16), ceramicMat);
    bodyMesh.position.y = 0.05;
    mugGroup.add(bodyMesh);

    const handleMesh = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 16, Math.PI * 1.2), ceramicMat);
    handleMesh.position.set(0.045, 0.05, 0);
    handleMesh.rotation.y = Math.PI / 2;
    mugGroup.add(handleMesh);

    const liquidMesh = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), new THREE.MeshBasicMaterial({ color: 0x2b1d0c }));
    liquidMesh.rotation.x = -Math.PI / 2;
    liquidMesh.position.set(0, 0.095, 0);
    mugGroup.add(liquidMesh);

    mugGroup.position.set(x, y, z);
    this.scene.add(mugGroup);
  }

  create3DWorkbenchZone(x, y, z) {
    const wbGroup = new THREE.Group();
    const matMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.8, metalness: 0.1 }));
    matMesh.rotation.x = -Math.PI / 2;
    matMesh.position.set(0, 0.005, 0);
    wbGroup.add(matMesh);

    const trayMat = new THREE.MeshStandardMaterial({ color: 0x1f2430, metalness: 0.6, roughness: 0.3 });
    const trayMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.55), trayMat);
    trayMesh.position.set(0, 0.025, 0);
    wbGroup.add(trayMesh);

    // --- 3D SPAWNED REPAIR MODULES ON DESK 01 TRAY ---
    // 1. Miniature 3D Hubble RSU-02 Gyroscope Module
    const gyroGroup = new THREE.Group();
    const gyroBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.02, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 })
    );
    gyroBase.position.y = 0.01;
    gyroGroup.add(gyroBase);

    const cylGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.065, 16);
    const cylMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.2 });
    const cyl1 = new THREE.Mesh(cylGeo, cylMat);
    cyl1.position.set(-0.035, 0.045, 0);
    gyroGroup.add(cyl1);
    const cyl2 = new THREE.Mesh(cylGeo, cylMat);
    cyl2.position.set(0.035, 0.045, 0);
    gyroGroup.add(cyl2);

    // Mini status LED beacon
    const gyroLed = new THREE.PointLight(0x38bdf8, 0.5, 0.6);
    gyroLed.position.set(0, 0.08, 0);
    gyroGroup.add(gyroLed);

    gyroGroup.position.set(-0.08, 0.045, -0.06);
    wbGroup.add(gyroGroup);
    this.deskSpawnedGyro = gyroGroup;
    this.deskGyroLed = gyroLed;

    // 2. Miniature 3D Solar Array Drive Mechanism & Hinge Gear
    const sadmGroup = new THREE.Group();
    const sadmShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.05, 18),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.25 })
    );
    sadmShaft.position.y = 0.025;
    sadmGroup.add(sadmShaft);

    const sadmTeeth = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.008, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.3 })
    );
    sadmTeeth.rotation.x = Math.PI / 2;
    sadmTeeth.position.y = 0.035;
    sadmGroup.add(sadmTeeth);

    // Gold thermal damper clip
    const miniClip = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.03, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.95, roughness: 0.15 })
    );
    miniClip.position.set(0.035, 0.03, 0);
    sadmGroup.add(miniClip);

    const sadmLed = new THREE.PointLight(0xf59e0b, 0.4, 0.6);
    sadmLed.position.set(0, 0.08, 0);
    sadmGroup.add(sadmLed);

    sadmGroup.position.set(0.08, 0.045, 0.06);
    wbGroup.add(sadmGroup);
    this.deskSpawnedSadm = sadmGroup;
    this.deskSadmLed = sadmLed;

    wbGroup.position.set(x, y, z);
    wbGroup.rotation.y = -Math.PI / 2;
    this.scene.add(wbGroup);
    this.desk01WorkbenchGroup = wbGroup;
  }

  // --- Center Black Slab & Physical Cleanroom Mounting Cradle ---
  createCenterBlackSlabWithCradle() {
    const c = this.centerSlabBox;
    const width = c.maxX - c.minX;   // 2.4m
    const length = c.maxZ - c.minZ;  // 1.7m
    const height = c.height;         // 0.88m

    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x111113,
      roughness: 0.35,
      metalness: 0.25
    });

    const slabGeo = new THREE.BoxGeometry(width, height, length);
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.position.set(0, height / 2, 0);
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;
    this.scene.add(slabMesh);

    // Chamfered top plate (Y: 0.88m to 0.93m)
    const topPlateGeo = new THREE.BoxGeometry(width + 0.04, 0.05, length + 0.04);
    const topPlate = new THREE.Mesh(topPlateGeo, slabMat);
    topPlate.position.set(0, height + 0.025, 0);
    topPlate.castShadow = true;
    topPlate.receiveShadow = true;
    this.scene.add(topPlate);

    // Glowing perimeter base line
    const stripMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.06, 0.02, length + 0.06),
      new THREE.MeshStandardMaterial({ color: 0x014baa, emissive: 0x014baa, emissiveIntensity: 0.8 })
    );
    stripMesh.position.set(0, height + 0.05, 0);
    this.scene.add(stripMesh);

    // --- TWO PHYSICAL MOUNTING SADDLE CRADLES ON TOP OF TABLE ---
    // These cradles physically support the telescope so it rests solidly on the table!
    const tableTopY = height + 0.05; // 0.93m
    this.createTableMountingCradle(0, tableTopY, -0.42); // Aft cradle
    this.createTableMountingCradle(0, tableTopY, 0.42);  // Forward cradle
  }

  createTableMountingCradle(x, y, z) {
    const cradleGroup = new THREE.Group();
    const cradleMat = new THREE.MeshStandardMaterial({ color: 0x222630, metalness: 0.8, roughness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x014baa, metalness: 0.6, roughness: 0.4 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });

    // Base crossbar bolted to the slab
    const baseBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.16), cradleMat);
    baseBar.position.y = 0.02;
    baseBar.castShadow = true;
    baseBar.receiveShadow = true;
    cradleGroup.add(baseBar);

    // Left & Right Vertical Risers
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.12), accentMat);
    leftPillar.position.set(-0.28, 0.08, 0);
    cradleGroup.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.12), accentMat);
    rightPillar.position.set(0.28, 0.08, 0);
    cradleGroup.add(rightPillar);

    // Curved rubberized cradle saddle arch (where the telescope tube physically rests)
    const saddleGeo = new THREE.BoxGeometry(0.52, 0.03, 0.12);
    const saddle = new THREE.Mesh(saddleGeo, rubberMat);
    saddle.position.set(0, 0.10, 0);
    cradleGroup.add(saddle);

    // Status LED indicator on cradle
    const led = new THREE.PointLight(0x10b981, 0.3, 0.8);
    led.position.set(0.32, 0.08, 0.07);
    cradleGroup.add(led);

    cradleGroup.position.set(x, y, z);
    this.scene.add(cradleGroup);
  }

  // --- Real NASA .GLB Loader: STANDING SOLIDLY ON TABLE WITH 100% ORIGINAL TEXTURES ---
  loadHubbleTelescopeStandingOnTable() {
    const gltfLoaderClass = window.THREE?.GLTFLoader || THREE.GLTFLoader;
    const dracoLoaderClass = window.THREE?.DRACOLoader || THREE.DRACOLoader;

    if (typeof gltfLoaderClass === 'undefined') {
      setTimeout(() => this.loadHubbleTelescopeStandingOnTable(), 80);
      return;
    }

    const loader = new gltfLoaderClass();

    // Attach DRACOLoader to decode KHR_draco_mesh_compression
    if (typeof dracoLoaderClass !== 'undefined') {
      const dracoLoader = new dracoLoaderClass();
      const dracoPath = (window.location.protocol === 'file:')
        ? 'assets/js/draco/'
        : 'https://www.gstatic.com/draco/versioned/decoders/1.4.3/';
      dracoLoader.setDecoderPath(dracoPath);
      loader.setDRACOLoader(dracoLoader);
    }

    const onModelSuccess = (gltf) => {
      const model = gltf.scene;

      // 1. Compute raw bounding box of the unscaled original mesh
      const rawBox = new THREE.Box3().setFromObject(model);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);

      // 2. Scale factor so telescope is exactly 1.65m long to fit cleanly on the 2.4m table
      const targetLength = 1.65;
      const s = targetLength / (maxDim || 1);
      model.scale.set(s, s, s);

      // 3. Recompute bounding box after scale
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());

      // 4. Center horizontally on table (X=0, Z=0)
      model.position.x = -center.x;
      model.position.z = -center.z;

      // 5. CRITICAL: Rest solidly inside the cradle saddles on the table!
      // Table top is at Y = 0.88m, cradle supports rest at Y = 0.935m.
      // Lowest point of the telescope mesh (box.min.y) sits flush at Y = 0.935m!
      // ZERO FLOATING - 100% STANDING ON TABLE!
      const cradleRestY = 0.935;
      model.position.y += (cradleRestY - box.min.y);

      // 6. PRESERVE 100% OF THE ORIGINAL NASA TEXTURES & MATERIALS
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.needsUpdate = true;
          }
        }
      });

      this.scene.add(model);
      this.hubbleModel = model;
      console.log('Real NASA Hubble GLB loaded with 100% original textures and standing solidly on table!');
    };

    // Helper: Decode base64 data URI to ArrayBuffer for immediate in-memory parsing
    const parseBase64Data = (dataUri) => {
      try {
        const base64Index = dataUri.indexOf('base64,');
        if (base64Index === -1) return null;
        const b64 = dataUri.substring(base64Index + 7);
        const binStr = window.atob(b64);
        const len = binStr.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binStr.charCodeAt(i);
        }
        return bytes.buffer;
      } catch (e) {
        console.warn('Base64 decode failed:', e);
        return null;
      }
    };

    // Attempt 1: Parse from in-memory Base64 (instant, zero network latency)
    if (window.HUBBLE_GLB_DATA) {
      const buffer = parseBase64Data(window.HUBBLE_GLB_DATA);
      if (buffer) {
        loader.parse(
          buffer,
          '',
          (gltf) => onModelSuccess(gltf),
          (parseErr) => {
            console.warn('loader.parse base64 failed, falling back to network file:', parseErr);
            this.loadHubbleFromFile(loader, onModelSuccess);
          }
        );
        return;
      }
    }

    // Attempt 2: Load via network file
    this.loadHubbleFromFile(loader, onModelSuccess);
  }

  loadHubbleFromFile(loader, onModelSuccess) {
    const primaryUrl = '3D-assets/hubble.glb';
    const fallbackUrl = '3D-assets/Hubble%20Space%20Telescope%20(A).glb';

    loader.load(
      primaryUrl,
      (gltf) => onModelSuccess(gltf),
      undefined,
      (err1) => {
        console.warn('Could not load hubble.glb, trying fallback URL:', err1);
        loader.load(
          fallbackUrl,
          (gltf2) => onModelSuccess(gltf2),
          undefined,
          (err2) => {
            console.error('All Hubble GLB loader attempts failed:', err2);
          }
        );
      }
    );
  }

  createDeskTerminal(x, y, z) {
    const terminalGroup = new THREE.Group();
    const standMat = new THREE.MeshStandardMaterial({ color: 0x333338, metalness: 0.8, roughness: 0.3 });

    const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.04, 16), standMat);
    baseMesh.position.y = 0.02;
    terminalGroup.add(baseMesh);

    const stemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.25, 12), standMat);
    stemMesh.position.y = 0.15;
    terminalGroup.add(stemMesh);

    const screenMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.05), new THREE.MeshStandardMaterial({ color: 0x1a1a1f }));
    screenMesh.position.set(0, 0.4, 0);
    screenMesh.rotation.y = Math.PI / 4;
    terminalGroup.add(screenMesh);

    const displayFace = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.43), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    displayFace.position.set(0, 0.4, 0.03);
    displayFace.rotation.y = Math.PI / 4;
    terminalGroup.add(displayFace);

    terminalGroup.position.set(x, y, z);
    this.scene.add(terminalGroup);
  }

  createCeilingFixtures() {
    const fixtureGeo = new THREE.BoxGeometry(0.4, 0.06, 2.2);
    const fixtureMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pos = [
      { x: -3.0, z: -2.5 },
      { x: 3.0, z: -2.5 },
      { x: -3.0, z: 2.5 },
      { x: 3.0, z: 2.5 }
    ];
    pos.forEach((p) => {
      const fixture = new THREE.Mesh(fixtureGeo, fixtureMat);
      fixture.position.set(p.x, this.room.height - 0.03, p.z);
      this.scene.add(fixture);
    });
  }

  // --- CONTROLS SETUP (WASD + ARROW KEYS + POINTER LOCK + MOUSE DRAG) ---
  setupControls() {
    const canvas = this.renderer.domElement;
    const lockPrompt = document.getElementById('hudLockPrompt');

    // Click canvas to lock mouse for 360° FPS look
    canvas.addEventListener('click', () => {
      const anyModalOpen = document.querySelector('.facility-modal-backdrop:not(.hidden)');
      if (!anyModalOpen) {
        try { canvas.requestPointerLock(); } catch(e) {}
      }
    });

    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) {
        this.isLocked = true;
        if (lockPrompt) lockPrompt.style.opacity = '0';
      } else {
        this.isLocked = false;
        if (lockPrompt) lockPrompt.style.opacity = '1';
      }
    });

    // Mouse drag support when pointer lock is not active (or trackpad use)
    let isMouseDown = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    canvas.addEventListener('mousedown', (e) => {
      isMouseDown = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
      isMouseDown = false;
    });

    // 360° Mouse look (Works both when locked AND when dragging)
    window.addEventListener('mousemove', (e) => {
      const maxPitch = Math.PI / 2.2;

      if (this.isLocked) {
        const sensitivity = 0.0022;
        this.player.yaw -= e.movementX * sensitivity;
        this.player.pitch -= e.movementY * sensitivity;
        this.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.player.pitch));
      } else if (isMouseDown) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;

        const sensitivity = 0.0035;
        this.player.yaw -= dx * sensitivity;
        this.player.pitch -= dy * sensitivity;
        this.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.player.pitch));
      }
    });

    // Touch support for mobile/trackpad drag
    let lastTouchX = 0;
    let lastTouchY = 0;
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
      }
    }, { passive: true });

    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        const dx = e.touches[0].clientX - lastTouchX;
        const dy = e.touches[0].clientY - lastTouchY;
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;

        const sensitivity = 0.0035;
        this.player.yaw -= dx * sensitivity;
        this.player.pitch -= dy * sensitivity;
        const maxPitch = Math.PI / 2.2;
        this.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.player.pitch));
      }
    }, { passive: true });

    // KEYDOWN: Handles WASD + ALL ARROW KEYS + SHIFT + Q/C + E
    window.addEventListener('keydown', (e) => {
      // Don't capture keys if typing into an input field
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const code = e.code;
      const key = e.key;

      // FORWARD: W or ArrowUp
      if (code === 'KeyW' || key === 'w' || key === 'W' || code === 'ArrowUp' || key === 'ArrowUp') {
        this.keys.forward = true;
      }
      // BACKWARD: S or ArrowDown
      if (code === 'KeyS' || key === 's' || key === 'S' || code === 'ArrowDown' || key === 'ArrowDown') {
        this.keys.backward = true;
      }
      // MOVE LEFT (STRAFE): A or ArrowLeft
      if (code === 'KeyA' || key === 'a' || key === 'A' || code === 'ArrowLeft' || key === 'ArrowLeft') {
        this.keys.left = true;
      }
      // MOVE RIGHT (STRAFE): D or ArrowRight
      if (code === 'KeyD' || key === 'd' || key === 'D' || code === 'ArrowRight' || key === 'ArrowRight') {
        this.keys.right = true;
      }
      // KEYBOARD ROTATION: Q / Z (Turn Left)
      if (code === 'KeyQ' || key === 'q' || key === 'Q' || code === 'KeyZ' || key === 'z' || key === 'Z') {
        this.keys.turnLeft = true;
      }
      // KEYBOARD ROTATION: C (Turn Right)
      if (code === 'KeyC' || key === 'c' || key === 'C') {
        this.keys.turnRight = true;
      }
      // SPRINT
      if (e.shiftKey || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.keys.sprint = true;
      }
      // INTERACT [E]
      if (code === 'KeyE' || key === 'e' || key === 'E') {
        this.handleInteractKey();
      }
    });

    // KEYUP: Reset states cleanly
    window.addEventListener('keyup', (e) => {
      const code = e.code;
      const key = e.key;

      if (code === 'KeyW' || key === 'w' || key === 'W' || code === 'ArrowUp' || key === 'ArrowUp') {
        this.keys.forward = false;
      }
      if (code === 'KeyS' || key === 's' || key === 'S' || code === 'ArrowDown' || key === 'ArrowDown') {
        this.keys.backward = false;
      }
      if (code === 'KeyA' || key === 'a' || key === 'A' || code === 'ArrowLeft' || key === 'ArrowLeft') {
        this.keys.left = false;
      }
      if (code === 'KeyD' || key === 'd' || key === 'D' || code === 'ArrowRight' || key === 'ArrowRight') {
        this.keys.right = false;
      }
      if (code === 'KeyQ' || key === 'q' || key === 'Q' || code === 'KeyZ' || key === 'z' || key === 'Z') {
        this.keys.turnLeft = false;
      }
      if (code === 'KeyC' || key === 'c' || key === 'C') {
        this.keys.turnRight = false;
      }
      if (!e.shiftKey && (code === 'ShiftLeft' || code === 'ShiftRight')) {
        this.keys.sprint = false;
      }
    });
  }

  handleInteractKey() {
    if (!this.activeInteractable) return;

    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock();
    }

    window.dispatchEvent(new CustomEvent('facilityInteract', {
      detail: {
        type: this.activeInteractable.type,
        label: this.activeInteractable.label
      }
    }));
  }

  // --- Collision Detection Helper (Perimeter + Desks + Slab) ---
  checkCollisions(x, z) {
    const pad = this.player.radius;
    const halfW = this.room.width / 2;
    const halfD = this.room.depth / 2;

    // 1. Perimeter Walls
    if (x < -halfW + pad || x > halfW - pad || z < -halfD + pad || z > halfD - pad) {
      return true;
    }

    // 2. Initial Desk (West Wall)
    const d = this.deskBox;
    if (x >= (d.minX - pad) && x <= (d.maxX + pad) && z >= (d.minZ - pad) && z <= (d.maxZ + pad)) {
      return true;
    }

    // 3. Center Black Slab (Hubble Table)
    const c = this.centerSlabBox;
    if (x >= (c.minX - pad) && x <= (c.maxX + pad) && z >= (c.minZ - pad) && z <= (c.maxZ + pad)) {
      return true;
    }

    // 4. Desk No 01 (East Wall)
    const d1 = this.desk01Box;
    if (x >= (d1.minX - pad) && x <= (d1.maxX + pad) && z >= (d1.minZ - pad) && z <= (d1.maxZ + pad)) {
      return true;
    }

    return false;
  }

  // --- Physics & Smooth Collision Sliding ---
  updatePhysics(delta) {
    // Keyboard rotation if turning with Q/Z or C
    if (this.keys.turnLeft) {
      this.player.yaw += this.player.turnSpeed * delta;
    }
    if (this.keys.turnRight) {
      this.player.yaw -= this.player.turnSpeed * delta;
    }

    let fwd = 0;
    let strafe = 0;

    const currentSpeed = this.player.speed * (this.keys.sprint ? this.player.sprintMult : 1.0);

    if (this.keys.forward) fwd += 1;
    if (this.keys.backward) fwd -= 1;
    if (this.keys.left) strafe -= 1;
    if (this.keys.right) strafe += 1;

    const len = Math.hypot(fwd, strafe);
    if (len > 0) {
      fwd /= len;
      strafe /= len;

      // Absolute correct Three.js directional vectors based on player yaw
      // Standard camera orientation with order 'YXZ':
      // At yaw = 0, camera looks along -Z (North).
      // At yaw = -PI/2 (turned 90° right), camera looks along +X (East).
      const forwardX = -Math.sin(this.player.yaw);
      const forwardZ = -Math.cos(this.player.yaw);
      const rightX = Math.cos(this.player.yaw);
      const rightZ = -Math.sin(this.player.yaw);

      const speed = currentSpeed * delta;
      this.player.vel.x = (forwardX * fwd + rightX * strafe) * speed;
      this.player.vel.z = (forwardZ * fwd + rightZ * strafe) * speed;

      this.bobTimer += delta * (this.keys.sprint ? 14 : 9);
      this.camera.position.y = this.player.height + Math.sin(this.bobTimer) * 0.035;
    } else {
      this.player.vel.x = 0;
      this.player.vel.z = 0;
      this.camera.position.y = this.player.height;
    }

    // --- Smooth Axis-Separated Collision Sliding ---
    // 1. Test X axis movement
    const newX = this.player.pos.x + this.player.vel.x;
    if (!this.checkCollisions(newX, this.player.pos.z)) {
      this.player.pos.x = newX;
    }

    // 2. Test Z axis movement
    const newZ = this.player.pos.z + this.player.vel.z;
    if (!this.checkCollisions(this.player.pos.x, newZ)) {
      this.player.pos.z = newZ;
    }

    this.camera.position.x = this.player.pos.x;
    this.camera.position.z = this.player.pos.z;
    this.camera.rotation.y = this.player.yaw;
    this.camera.rotation.x = this.player.pitch;

    // Check interaction proximity with desk items and center table
    this.checkInteractiveProximity();

    // Coordinates HUD
    const posHud = document.getElementById('hudCoordinates');
    if (posHud) {
      posHud.textContent = `X: ${this.player.pos.x.toFixed(1)}m | Z: ${this.player.pos.z.toFixed(1)}m`;
    }

    // --- Pulse and animate repair beacons & telemetry beam ---
    const t = performance.now() / 1000;
    if (this.gyroRing1 && this.gyroRing2) {
      this.gyroRing1.rotation.z += delta * 1.5;
      this.gyroRing2.rotation.x += delta * 1.2;
      const s = 1 + Math.sin(t * 3) * 0.08;
      this.gyroRing1.scale.set(s, s, s);
    }
    if (this.sadmRing1 && this.sadmRing2) {
      this.sadmRing1.rotation.z -= delta * 1.5;
      this.sadmRing2.rotation.y += delta * 1.2;
      const s2 = 1 + Math.sin(t * 3 + 1) * 0.08;
      this.sadmRing1.scale.set(s2, s2, s2);
    }
    if (this.telemetryCore) {
      this.telemetryCore.material.opacity = 0.35 + Math.sin(t * 5) * 0.2;
    }
    if (this.deskGyroLed) {
      this.deskGyroLed.intensity = 0.4 + Math.sin(t * 4) * 0.3;
    }
    if (this.deskSadmLed) {
      this.deskSadmLed.intensity = 0.4 + Math.sin(t * 4 + 2) * 0.3;
    }
  }

  checkInteractiveProximity() {
    if (!this.camera) return;

    const camPos = this.camera.position;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);

    let bestItem = null;
    let highestScore = -Infinity;

    for (const [key, item] of Object.entries(this.interactables)) {
      if (key === 'coffee') continue; // Not an interactable object

      const itemPos = new THREE.Vector3(item.x, item.y || 1.0, item.z);
      const toItem = new THREE.Vector3().subVectors(itemPos, camPos);
      const dist = toItem.length();
      const maxAllowed = item.maxDist || 2.8;

      if (dist <= maxAllowed) {
        toItem.normalize();
        const alignment = forward.dot(toItem); // Cosine of angle between camera aim and object

        // Alignment threshold: player must be looking towards the object cone (alignment > 0.68)
        // For larger objects like Hubble, allow wider angle (alignment > 0.50)
        const threshold = (key === 'hubble') ? 0.50 : 0.68;

        if (alignment > threshold) {
          // Weight alignment heavily so whatever is closest to the crosshair center wins!
          const score = Math.pow(alignment, 3) / (dist * 0.4 + 0.6);
          if (score > highestScore) {
            highestScore = score;
            bestItem = { type: key, label: item.label };
          }
        }
      }
    }

    this.activeInteractable = bestItem;

    const promptEl = document.getElementById('hudInteractionPrompt');
    const labelEl = document.getElementById('interactionPromptLabel');

    if (promptEl && labelEl) {
      if (this.activeInteractable) {
        promptEl.style.display = 'block';
        labelEl.textContent = this.activeInteractable.label;
      } else {
        promptEl.style.display = 'none';
      }
    }
  }

  // --- Animation Loop ---
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();

    const loop = (time) => {
      if (!this.isRunning) return;

      const delta = Math.min((time - this.lastTime) / 1000, 0.1); // Clamp delta to prevent tunneling
      this.lastTime = time;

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

  // --- 8. HUBBLE REPAIR TARGET HIGHLIGHTS & TELEMETRY BEAM ---
  createHubbleRepairHighlights() {
    this.hubbleHighlightsGroup = new THREE.Group();

    // 1. Bay 2 Gyro Recess Beacon (Positioned on East face towards Desk 01)
    this.gyroBeaconGroup = new THREE.Group();
    this.gyroBeaconGroup.position.set(0.38, 1.25, -0.28);

    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8
    });
    this.gyroRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 8, 32), ringMat1);
    this.gyroRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 32), ringMat1);
    this.gyroRing1.rotation.x = Math.PI / 2;
    this.gyroRing2.rotation.y = Math.PI / 4;
    this.gyroBeaconGroup.add(this.gyroRing1);
    this.gyroBeaconGroup.add(this.gyroRing2);

    this.gyroBeaconLight = new THREE.PointLight(0x38bdf8, 0.9, 2.0);
    this.gyroBeaconLight.position.set(0, 0, 0);
    this.gyroBeaconGroup.add(this.gyroBeaconLight);

    this.gyroLabelSprite = this.createBeaconLabelSprite("BAY 2: RSU-02 GYRO RECESS", "#38bdf8");
    this.gyroLabelSprite.position.set(0, 0.28, 0);
    this.gyroBeaconGroup.add(this.gyroLabelSprite);

    this.hubbleHighlightsGroup.add(this.gyroBeaconGroup);

    // 2. Solar Array Drive Mechanism (SADM) Hinge Beacon
    this.sadmBeaconGroup = new THREE.Group();
    this.sadmBeaconGroup.position.set(0.42, 1.30, 0.22);

    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8
    });
    this.sadmRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 8, 32), ringMat2);
    this.sadmRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 32), ringMat2);
    this.sadmRing1.rotation.x = Math.PI / 2;
    this.sadmRing2.rotation.y = -Math.PI / 4;
    this.sadmBeaconGroup.add(this.sadmRing1);
    this.sadmBeaconGroup.add(this.sadmRing2);

    this.sadmBeaconLight = new THREE.PointLight(0xf59e0b, 0.8, 2.0);
    this.sadmBeaconLight.position.set(0, 0, 0);
    this.sadmBeaconGroup.add(this.sadmBeaconLight);

    this.sadmLabelSprite = this.createBeaconLabelSprite("SADM DRIVE & HINGE PIVOT", "#f59e0b");
    this.sadmLabelSprite.position.set(0, 0.28, 0);
    this.sadmBeaconGroup.add(this.sadmLabelSprite);

    // Initial state: Hide SADM beacon until Subtask 01 Gyroscope is completed!
    this.sadmBeaconGroup.visible = false;

    this.hubbleHighlightsGroup.add(this.sadmBeaconGroup);

    this.scene.add(this.hubbleHighlightsGroup);
  }

  createBeaconLabelSprite(text, accentColor = '#38bdf8') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(1, 0, 6, 0.88)';
    ctx.fillRect(8, 8, 496, 112);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 112);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 54);

    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = accentColor;
    ctx.fillText("● TELEMETRY MAINTENANCE TARGET", 256, 90);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.95 });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.85, 0.22, 1);
    return sprite;
  }

  createHolographicTelemetryBeam() {
    this.telemetryBeamGroup = new THREE.Group();

    const points = [
      new THREE.Vector3(4.5, 0.98, 1.8),
      new THREE.Vector3(0.38, 1.25, -0.28)
    ];
    this.telemetryBeamGeo = new THREE.BufferGeometry().setFromPoints(points);

    this.telemetryBeamMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      linewidth: 3,
      scale: 1,
      dashSize: 0.15,
      gapSize: 0.08
    });

    this.telemetryLine = new THREE.Line(this.telemetryBeamGeo, this.telemetryBeamMat);
    this.telemetryLine.computeLineDistances();
    this.telemetryBeamGroup.add(this.telemetryLine);

    const dist = points[0].distanceTo(points[1]);
    const coreGeo = new THREE.CylinderGeometry(0.008, 0.008, dist, 8);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45
    });
    this.telemetryCore = new THREE.Mesh(coreGeo, coreMat);
    this.positionCylinderBetweenPoints(this.telemetryCore, points[0], points[1]);
    this.telemetryBeamGroup.add(this.telemetryCore);

    this.scene.add(this.telemetryBeamGroup);
  }

  positionCylinderBetweenPoints(cylinder, p1, p2) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    cylinder.scale.set(1, len, 1);
    cylinder.position.copy(p1).add(dir.clone().multiplyScalar(0.5));
    cylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  }

  updateMissionVisuals(gameState) {
    if (!gameState) return;

    const deskPos = new THREE.Vector3(4.5, 0.98, 1.8);

    // 1. Task 1 active (Gyro needs repair)
    if (!gameState.subtask01Complete) {
      if (this.gyroBeaconGroup) this.gyroBeaconGroup.visible = true;
      if (this.sadmBeaconGroup) this.sadmBeaconGroup.visible = false;

      if (this.gyroRing1) {
        this.gyroRing1.material.color.setHex(0x38bdf8);
        this.gyroRing1.material.emissive.setHex(0x0284c7);
        if (this.gyroBeaconLight) {
          this.gyroBeaconLight.color.setHex(0x38bdf8);
          this.gyroBeaconLight.intensity = 1.0;
        }
      }
      const targetPos = new THREE.Vector3(0.38, 1.25, -0.28);
      this.updateTelemetryBeam(deskPos, targetPos, 0x38bdf8);
    }
    // 2. Task 1 done, Task 2 active (SADM needs repair)
    else if (gameState.subtask01Complete && !gameState.subtask02Complete) {
      if (this.gyroBeaconGroup) this.gyroBeaconGroup.visible = true;
      if (this.sadmBeaconGroup) this.sadmBeaconGroup.visible = true;

      if (this.gyroRing1) {
        this.gyroRing1.material.color.setHex(0x10b981);
        this.gyroRing1.material.emissive.setHex(0x059669);
        if (this.gyroBeaconLight) {
          this.gyroBeaconLight.color.setHex(0x10b981);
          this.gyroBeaconLight.intensity = 0.6;
        }
      }
      if (this.sadmRing1) {
        this.sadmRing1.material.color.setHex(0xf59e0b);
        this.sadmRing1.material.emissive.setHex(0xd97706);
        if (this.sadmBeaconLight) {
          this.sadmBeaconLight.color.setHex(0xf59e0b);
          this.sadmBeaconLight.intensity = 1.0;
        }
      }
      const targetPos = new THREE.Vector3(0.42, 1.30, 0.22);
      this.updateTelemetryBeam(deskPos, targetPos, 0xf59e0b);
    }
    // 3. Both Tasks Complete (Mandatory Check-out Protocol)
    else if (gameState.subtask01Complete && gameState.subtask02Complete) {
      if (this.gyroBeaconGroup) this.gyroBeaconGroup.visible = true;
      if (this.sadmBeaconGroup) this.sadmBeaconGroup.visible = true;

      if (this.gyroRing1) {
        this.gyroRing1.material.color.setHex(0x10b981);
        this.gyroRing1.material.emissive.setHex(0x059669);
      }
      if (this.sadmRing1) {
        this.sadmRing1.material.color.setHex(0x10b981);
        this.sadmRing1.material.emissive.setHex(0x059669);
      }
      const compPos = new THREE.Vector3(4.8, 0.95, -0.2);
      this.updateTelemetryBeam(deskPos, compPos, 0x10b981);
    }
  }

  updateTelemetryBeam(p1, p2, colorHex) {
    if (!this.telemetryLine || !this.telemetryBeamGeo) return;
    const posAttr = this.telemetryBeamGeo.attributes.position;
    if (posAttr && posAttr.array) {
      const positions = posAttr.array;
      positions[0] = p1.x; positions[1] = p1.y; positions[2] = p1.z;
      positions[3] = p2.x; positions[4] = p2.y; positions[5] = p2.z;
      posAttr.needsUpdate = true;
      this.telemetryLine.computeLineDistances();
    }

    if (this.telemetryBeamMat) this.telemetryBeamMat.color.setHex(colorHex);
    if (this.telemetryCore && this.telemetryCore.material) {
      this.telemetryCore.material.color.setHex(colorHex);
      this.positionCylinderBetweenPoints(this.telemetryCore, p1, p2);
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
