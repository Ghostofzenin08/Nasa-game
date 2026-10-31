/**
 * Horizon-X | NASA Space Mission Design Game
 * 3D FPS Room of Facility (Cleanroom Testing Chamber)
 * Phase 1 Architecture:
 * - Walls: Figma Node 401:8 Theme (#F8F3F0 base + #014BAA top/bottom trim)
 * - Floor: #463F3A with 10% white #FFFFFF grid lines
 * - Ceiling: #F3EEE0 with ambient cleanroom downlights
 * - East Wall: Digital rectangular double-border clock (HRS : MIN : SEC)
 * - DESK NO (01) (East Wall):
 *   1. Laptop (Marketplace for instruments and parts within budget)
 *   2. Computer (Check IN & Check Out session registration)
 *   3. Assembly & Research Papers Notes (Technical context & instructions)
 *   4. Coffee Cup (NIO - Not Interact Object)
 *   5. Workbench (Interactive assembly & calibration area)
 * - Center Black Slab: Hubble Space Telescope 3D photorealistic exhibition model
 * - Controls: 360° Mouse Look (Pointer Lock) + WASD walking + Sprint + Collisions + E interact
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

    // Obstacle 3: Desk No 01 (East Wall)
    this.desk01Box = {
      minX: 3.8,
      maxX: 5.9,
      minZ: -2.6,
      maxZ: 2.6,
      height: 0.88
    };

    // Interactive target coordinates on Desk 01 & Center
    this.interactables = {
      computer: { x: 4.8, z: -0.2, label: 'CHECK IN / ACCESS SESSION SHEET' },
      laptop: { x: 4.8, z: -1.3, label: 'OPEN MARKETPLACE (LAPTOP)' },
      papers: { x: 4.8, z: 0.8, label: 'READ RESEARCH & ASSEMBLY PAPERS' },
      coffee: { x: 4.3, z: -1.8, label: 'COFFEE CUP (NIO - NOT INTERACT OBJECT)' },
      workbench: { x: 4.8, z: 1.8, label: 'ACCESS ASSEMBLY WORKBENCH' },
      hubble: { x: 0.0, z: 0.0, label: 'EXAMINE HUBBLE SPACE TELESCOPE' },
      console: { x: -4.0, z: -0.5, label: 'ACCESS MISSION CONSOLE' }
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
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(ambientLight);

    // Ceiling Main Downlights
    const light1 = new THREE.PointLight(0xffffff, 0.75, 16);
    light1.position.set(-2.8, 3.8, -2.5);
    light1.castShadow = true;
    this.scene.add(light1);

    const light2 = new THREE.PointLight(0xffffff, 0.75, 16);
    light2.position.set(2.8, 3.8, -2.5);
    light2.castShadow = true;
    this.scene.add(light2);

    // Center Slab Spotlight for Hubble
    const centerLight = new THREE.SpotLight(0xffffff, 1.2, 12, Math.PI / 4, 0.4);
    centerLight.position.set(0, 4.0, 0);
    centerLight.target.position.set(0, 1.2, 0);
    centerLight.castShadow = true;
    this.scene.add(centerLight);
    this.scene.add(centerLight.target);

    // East Desk 01 Task Downlight
    const desk01Light = new THREE.PointLight(0xffffff, 0.9, 8);
    desk01Light.position.set(4.5, 3.2, 0);
    this.scene.add(desk01Light);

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

    // --- 4. EAST WALL: DIGITAL DOUBLE-BORDER CLOCK ---
    this.createEastWallDigitalClock(W / 2 - 0.04, 2.5, 0);

    // --- 5. INITIAL BLACK DESK (West Wall - Preserved) ---
    this.createInitialDesk();

    // --- 6. NEW DESK NO (01) (East Wall - Direction: East) ---
    this.createDesk01East();

    // --- 7. CENTER BLACK SLAB & HUBBLE 3D TELESCOPE ---
    this.createCenterBlackSlab();
    this.loadHubbleTelescopeOnSlab();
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

  // East Wall: Digital Rectangular Double-Border Clock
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

  // --- Initial Black Desk (West Wall - Preserved) ---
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

  // --- NEW DESK NO (01) (East Wall - Direction: East) ---
  createDesk01East() {
    const d = this.desk01Box;
    const width = d.maxX - d.minX;   // ~2.1m
    const length = d.maxZ - d.minZ;  // ~5.2m
    const height = d.height;         // 0.88m
    const posX = d.minX + width / 2; // ~4.85m
    const posZ = d.minZ + length / 2; // ~0.0m

    // Modern aerospace brushed slate material
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x1b1d24,
      roughness: 0.35,
      metalness: 0.5
    });

    // Top table surface
    const topGeo = new THREE.BoxGeometry(width, 0.08, length);
    const topMesh = new THREE.Mesh(topGeo, deskMat);
    topMesh.position.set(posX, height, posZ);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    this.scene.add(topMesh);

    // Front/Back/Inner support structure
    const legMat = new THREE.MeshStandardMaterial({ color: 0x121318, metalness: 0.7, roughness: 0.3 });
    const innerSideLegGeo = new THREE.BoxGeometry(0.08, height, length);
    const innerSideLeg = new THREE.Mesh(innerSideLegGeo, legMat);
    innerSideLeg.position.set(d.minX + 0.04, height / 2, posZ);
    innerSideLeg.castShadow = true;
    innerSideLeg.receiveShadow = true;
    this.scene.add(innerSideLeg);

    // Cable tray accent line (NASA Blue)
    const trayGeo = new THREE.BoxGeometry(0.04, 0.04, length - 0.4);
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x014baa, emissive: 0x014baa, emissiveIntensity: 0.4 });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.set(d.minX + 0.08, height - 0.1, posZ);
    this.scene.add(trayMesh);

    // Desk 01 Plaque / Identifier Badge
    const plaqueGeo = new THREE.PlaneGeometry(0.6, 0.16);
    const plaqueCanvas = document.createElement('canvas');
    plaqueCanvas.width = 256;
    plaqueCanvas.height = 64;
    const pctx = plaqueCanvas.getContext('2d');
    pctx.fillStyle = '#014baa';
    pctx.fillRect(0, 0, 256, 64);
    pctx.fillStyle = '#ffffff';
    pctx.font = '700 24px "Tektur", sans-serif';
    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    pctx.fillText('DESK NO. 01 // MECH', 128, 32);
    const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
    const plaqueMesh = new THREE.Mesh(plaqueGeo, new THREE.MeshBasicMaterial({ map: plaqueTex }));
    plaqueMesh.position.set(d.minX - 0.01, height - 0.18, posZ);
    plaqueMesh.rotation.y = -Math.PI / 2;
    this.scene.add(plaqueMesh);

    // --- Place Objects On Desk 01 ---
    const deskY = height + 0.04;

    // 1. Laptop (Marketplace)
    this.create3DLaptop(4.8, deskY, -1.3);

    // 2. Computer (Check IN & Registration Terminal)
    this.create3DComputerStation(4.8, deskY, -0.2);

    // 3. Assembly and Research Papers Notes
    this.create3DResearchPapers(4.8, deskY, 0.8);

    // 4. Coffee Cup (NIO - Not Interact Object)
    this.create3DCoffeeCup(4.3, deskY, -1.8);

    // 5. Workbench Section (Mat, parts tray, work light)
    this.create3DWorkbenchZone(4.8, deskY, 1.8);
  }

  // --- 1. 3D Laptop (Marketplace Requisition) ---
  create3DLaptop(x, y, z) {
    const laptopGroup = new THREE.Group();

    // Base chassis
    const baseGeo = new THREE.BoxGeometry(0.38, 0.015, 0.28);
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x2a2d36, metalness: 0.85, roughness: 0.25 });
    const baseMesh = new THREE.Mesh(baseGeo, metalMat);
    baseMesh.position.y = 0.008;
    laptopGroup.add(baseMesh);

    // Keyboard tray
    const kbGeo = new THREE.BoxGeometry(0.32, 0.002, 0.14);
    const kbMat = new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.6 });
    const kbMesh = new THREE.Mesh(kbGeo, kbMat);
    kbMesh.position.set(0, 0.016, -0.02);
    laptopGroup.add(kbMesh);

    // Trackpad
    const padGeo = new THREE.BoxGeometry(0.12, 0.002, 0.08);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.4 });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.set(0, 0.016, 0.08);
    laptopGroup.add(padMesh);

    // Screen Lid (Tilted back 110 degrees)
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.016, -0.14);

    const lidBackGeo = new THREE.BoxGeometry(0.38, 0.26, 0.01);
    const lidBack = new THREE.Mesh(lidBackGeo, metalMat);
    lidBack.position.set(0, 0.13, 0);
    lidGroup.add(lidBack);

    // Screen Display with glowing canvas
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
    sctx.fillStyle = '#014baa';
    sctx.fillRect(30, 270, 452, 40);
    sctx.fillStyle = '#ffffff';
    sctx.font = '700 18px "Tektur", sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText('PROCURE FLIGHT HARDWARE', 256, 296);

    const screenTex = new THREE.CanvasTexture(screenCanvas);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
    const screenGeo = new THREE.PlaneGeometry(0.35, 0.23);
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0.13, 0.006);
    lidGroup.add(screenMesh);

    // Soft screen light
    const screenGlow = new THREE.PointLight(0x34d399, 0.35, 1.5);
    screenGlow.position.set(0, 0.14, 0.08);
    lidGroup.add(screenGlow);

    lidGroup.rotation.x = -Math.PI / 1.35;
    laptopGroup.add(lidGroup);

    // Orientation on Desk: Facing West (towards room interior)
    laptopGroup.position.set(x, y, z);
    laptopGroup.rotation.y = -Math.PI / 2;
    this.scene.add(laptopGroup);
  }

  // --- 2. 3D Computer Station (Check IN & Registration Terminal) ---
  create3DComputerStation(x, y, z) {
    const compGroup = new THREE.Group();

    // Stand base
    const baseGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.02, 16);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x333640, metalness: 0.8, roughness: 0.2 });
    const baseMesh = new THREE.Mesh(baseGeo, standMat);
    baseMesh.position.y = 0.01;
    compGroup.add(baseMesh);

    // Ergonomic Arm
    const armGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.28, 12);
    const armMesh = new THREE.Mesh(armGeo, standMat);
    armMesh.position.set(0, 0.15, -0.06);
    armMesh.rotation.x = 0.1;
    compGroup.add(armMesh);

    // Widescreen 24" Monitor Frame
    const monW = 0.65;
    const monH = 0.40;
    const frameGeo = new THREE.BoxGeometry(monW, monH, 0.03);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.3 });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.set(0, 0.30, 0);
    compGroup.add(frameMesh);

    // Digital Screen Display (GSFC Check-In)
    const dispCanvas = document.createElement('canvas');
    dispCanvas.width = 800;
    dispCanvas.height = 500;
    const dctx = dispCanvas.getContext('2d');
    dctx.fillStyle = '#0a0d14';
    dctx.fillRect(0, 0, 800, 500);

    // Header bar
    dctx.fillStyle = '#014baa';
    dctx.fillRect(0, 0, 800, 70);
    dctx.fillStyle = '#ffffff';
    dctx.font = '700 28px "Tektur", sans-serif';
    dctx.fillText('GSFC // ATTENDANCE & CHECK-IN', 30, 46);

    // Status
    dctx.fillStyle = '#fbbf24';
    dctx.font = '700 32px "Tektur", sans-serif';
    dctx.fillText('STATUS: NOT CHECKED IN', 30, 150);

    dctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    dctx.font = '500 24px "Tektur", sans-serif';
    dctx.fillText('POSITION: Apprentice (Mechanical Dept)', 30, 210);
    dctx.fillText('TASK: Take Control of Mechanical Bay', 30, 260);

    // Big green button prompt
    dctx.fillStyle = '#10b981';
    dctx.fillRect(30, 340, 740, 80);
    dctx.fillStyle = '#0c0d11';
    dctx.font = '700 34px "Tektur", sans-serif';
    dctx.textAlign = 'center';
    dctx.fillText('PRESS [E] TO CHECK IN NOW', 400, 392);

    const dispTex = new THREE.CanvasTexture(dispCanvas);
    const dispMat = new THREE.MeshBasicMaterial({ map: dispTex });
    const dispGeo = new THREE.PlaneGeometry(monW - 0.03, monH - 0.03);
    const dispMesh = new THREE.Mesh(dispGeo, dispMat);
    dispMesh.position.set(0, 0.30, 0.016);
    compGroup.add(dispMesh);

    // Monitor light glow
    const monGlow = new THREE.PointLight(0x014baa, 0.6, 2.0);
    monGlow.position.set(0, 0.30, 0.2);
    compGroup.add(monGlow);

    // Keyboard & Mouse
    const kbGeo = new THREE.BoxGeometry(0.44, 0.015, 0.16);
    const kbMesh = new THREE.Mesh(kbGeo, new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.5 }));
    kbMesh.position.set(0, 0.008, 0.22);
    compGroup.add(kbMesh);

    const mouseGeo = new THREE.BoxGeometry(0.06, 0.02, 0.10);
    const mouseMesh = new THREE.Mesh(mouseGeo, new THREE.MeshStandardMaterial({ color: 0x222530, roughness: 0.4 }));
    mouseMesh.position.set(0.30, 0.01, 0.22);
    compGroup.add(mouseMesh);

    compGroup.position.set(x, y, z);
    compGroup.rotation.y = -Math.PI / 2;
    this.scene.add(compGroup);
  }

  // --- 3. 3D Assembly & Research Papers Notes ---
  create3DResearchPapers(x, y, z) {
    const papersGroup = new THREE.Group();

    // Large Blue 3-Ring Technical Binder
    const binderGeo = new THREE.BoxGeometry(0.34, 0.05, 0.42);
    const binderMat = new THREE.MeshStandardMaterial({ color: 0x014baa, roughness: 0.5 });
    const binderMesh = new THREE.Mesh(binderGeo, binderMat);
    binderMesh.position.set(0, 0.025, 0);
    papersGroup.add(binderMesh);

    // Open Printed Research Sheets on top
    const paperGeo = new THREE.PlaneGeometry(0.30, 0.38);
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 512;
    pCanvas.height = 640;
    const pctx = pCanvas.getContext('2d');
    pctx.fillStyle = '#f8f8fa';
    pctx.fillRect(0, 0, 512, 640);

    // NASA Blueprint header
    pctx.fillStyle = '#014baa';
    pctx.fillRect(20, 20, 472, 60);
    pctx.fillStyle = '#ffffff';
    pctx.font = '700 24px "Tektur", sans-serif';
    pctx.fillText('NASA TECHNICAL MEMO', 40, 58);

    pctx.fillStyle = '#111113';
    pctx.font = '700 20px "Tektur", sans-serif';
    pctx.fillText('HST-SM1 MECHANICAL ASSEMBLY', 30, 120);

    // Schematic lines
    pctx.strokeStyle = '#014baa';
    pctx.lineWidth = 2;
    pctx.strokeRect(30, 140, 452, 220);
    pctx.strokeRect(50, 160, 180, 180); // Canister diagram
    pctx.strokeRect(270, 160, 190, 180); // SADM diagram

    pctx.fillStyle = '#333338';
    pctx.font = '400 15px "Tektur", sans-serif';
    pctx.fillText('SUB-01: RSU-02 GYRO (14.5 N·m)', 40, 400);
    pctx.fillText('SUB-02: SADM DRIVE & DAMPER', 40, 430);
    pctx.fillText('PRESS [E] TO READ FULL PAPERS', 40, 480);

    const paperTex = new THREE.CanvasTexture(pCanvas);
    const paperMat = new THREE.MeshBasicMaterial({ map: paperTex });
    const paperMesh = new THREE.Mesh(paperGeo, paperMat);
    paperMesh.rotation.x = -Math.PI / 2;
    paperMesh.position.set(0, 0.052, 0);
    papersGroup.add(paperMesh);

    papersGroup.position.set(x, y, z);
    papersGroup.rotation.y = -Math.PI / 2 + 0.15; // Slightly angled naturally
    this.scene.add(papersGroup);
  }

  // --- 4. 3D Coffee Cup (NIO - NOT INTERACT OBJECT) ---
  create3DCoffeeCup(x, y, z) {
    const mugGroup = new THREE.Group();

    // White ceramic body
    const bodyGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.10, 16);
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f4, roughness: 0.15, metalness: 0.05 });
    const bodyMesh = new THREE.Mesh(bodyGeo, ceramicMat);
    bodyMesh.position.y = 0.05;
    mugGroup.add(bodyMesh);

    // Handle
    const handleGeo = new THREE.TorusGeometry(0.026, 0.007, 8, 16, Math.PI * 1.2);
    const handleMesh = new THREE.Mesh(handleGeo, ceramicMat);
    handleMesh.position.set(0.045, 0.05, 0);
    handleMesh.rotation.y = Math.PI / 2;
    mugGroup.add(handleMesh);

    // Dark liquid surface
    const liquidGeo = new THREE.CircleGeometry(0.04, 16);
    const liquidMat = new THREE.MeshBasicMaterial({ color: 0x2b1d0c });
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.rotation.x = -Math.PI / 2;
    liquidMesh.position.set(0, 0.095, 0);
    mugGroup.add(liquidMesh);

    mugGroup.position.set(x, y, z);
    this.scene.add(mugGroup);
  }

  // --- 5. 3D Workbench Section (On Desk 01) ---
  create3DWorkbenchZone(x, y, z) {
    const wbGroup = new THREE.Group();

    // Blue ESD Anti-Static Mat
    const matGeo = new THREE.PlaneGeometry(0.8, 1.2);
    const matMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.8, metalness: 0.1 });
    const matMesh = new THREE.Mesh(matGeo, matMat);
    matMesh.rotation.x = -Math.PI / 2;
    matMesh.position.set(0, 0.005, 0);
    wbGroup.add(matMesh);

    // Component Assembly Docking Tray
    const trayGeo = new THREE.BoxGeometry(0.4, 0.04, 0.5);
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x1f2430, metalness: 0.6, roughness: 0.3 });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.set(0, 0.025, 0);
    wbGroup.add(trayMesh);

    // Small Task Lamp
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.02, 16), trayMat);
    lampBase.position.set(-0.28, 0.01, -0.4);
    wbGroup.add(lampBase);

    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), trayMat);
    lampArm.position.set(-0.28, 0.22, -0.4);
    lampArm.rotation.z = -0.3;
    wbGroup.add(lampArm);

    const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    lampHead.position.set(-0.16, 0.40, -0.4);
    lampHead.rotation.z = Math.PI / 1.3;
    wbGroup.add(lampHead);

    const lampLight = new THREE.PointLight(0xfff7ed, 0.85, 2.5);
    lampLight.position.set(-0.14, 0.38, -0.35);
    wbGroup.add(lampLight);

    wbGroup.position.set(x, y, z);
    wbGroup.rotation.y = -Math.PI / 2;
    this.scene.add(wbGroup);
  }

  // --- Center Black Slab & Hubble Space Telescope Model ---
  createCenterBlackSlab() {
    const c = this.centerSlabBox;
    const width = c.maxX - c.minX;   // 2.4m
    const length = c.maxZ - c.minZ;  // 1.6m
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

    const topPlateGeo = new THREE.BoxGeometry(width + 0.04, 0.05, length + 0.04);
    const topPlate = new THREE.Mesh(topPlateGeo, slabMat);
    topPlate.position.set(0, height, 0);
    topPlate.castShadow = true;
    topPlate.receiveShadow = true;
    this.scene.add(topPlate);

    // Glowing exhibition perimeter strip
    const stripGeo = new THREE.BoxGeometry(width + 0.06, 0.02, length + 0.06);
    const stripMat = new THREE.MeshStandardMaterial({
      color: 0x014baa,
      emissive: 0x014baa,
      emissiveIntensity: 0.8
    });
    const stripMesh = new THREE.Mesh(stripGeo, stripMat);
    stripMesh.position.set(0, height + 0.02, 0);
    this.scene.add(stripMesh);
  }

  loadHubbleTelescopeOnSlab() {
    // Attempt loading official Hubble GLB from 3D-assets/
    if (typeof THREE.GLTFLoader !== 'undefined') {
      const loader = new THREE.GLTFLoader();
      loader.load(
        '3D-assets/Hubble Space Telescope (A).glb',
        (gltf) => {
          this.hubbleModel = gltf.scene;
          // Scale & orient above center slab
          this.hubbleModel.scale.set(0.24, 0.24, 0.24);
          this.hubbleModel.position.set(0, 1.85, 0);
          this.hubbleModel.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          this.scene.add(this.hubbleModel);
        },
        undefined,
        (err) => {
          console.warn('GLB load fallback, generating procedural Hubble model:', err);
          this.createProceduralHubbleModel();
        }
      );
    } else {
      this.createProceduralHubbleModel();
    }
  }

  // Realistic Procedural Fallback in case GLTF is loading or offline
  createProceduralHubbleModel() {
    const hubbleGroup = new THREE.Group();

    // Main Tube Assembly (Aft shroud + forward shell)
    const tubeGeo = new THREE.CylinderGeometry(0.35, 0.40, 1.6, 32);
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xd8dde8,
      metalness: 0.95,
      roughness: 0.15
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, silverMat);
    tubeMesh.rotation.z = Math.PI / 2;
    tubeMesh.position.y = 0;
    hubbleGroup.add(tubeMesh);

    // Gold Foil Electronics Section
    const goldGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.5, 32);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.9,
      roughness: 0.2
    });
    const goldMesh = new THREE.Mesh(goldGeo, goldMat);
    goldMesh.rotation.z = Math.PI / 2;
    goldMesh.position.set(-0.45, 0, 0);
    hubbleGroup.add(goldMesh);

    // Front Light Shield & Open Aperture Door
    const hatchGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.04, 32);
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.8 });
    const hatchMesh = new THREE.Mesh(hatchGeo, blackMat);
    hatchMesh.position.set(0.82, 0.2, 0);
    hatchMesh.rotation.x = 0.5;
    hubbleGroup.add(hatchMesh);

    // Solar Array Wings (Port & Starboard)
    const solarGeo = new THREE.BoxGeometry(0.02, 0.45, 1.2);
    const solarMat = new THREE.MeshStandardMaterial({
      color: 0x0f2b5c,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0x02163b,
      emissiveIntensity: 0.3
    });

    const solarWing1 = new THREE.Mesh(solarGeo, solarMat);
    solarWing1.position.set(0, 0, 0.95);
    hubbleGroup.add(solarWing1);

    const solarWing2 = new THREE.Mesh(solarGeo, solarMat);
    solarWing2.position.set(0, 0, -0.95);
    hubbleGroup.add(solarWing2);

    // Antenna Dishes
    const dishGeo = new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.4);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const dish1 = new THREE.Mesh(dishGeo, whiteMat);
    dish1.position.set(0.1, 0.35, 0.4);
    dish1.rotation.x = -Math.PI / 3;
    hubbleGroup.add(dish1);

    const dish2 = new THREE.Mesh(dishGeo, whiteMat);
    dish2.position.set(0.1, 0.35, -0.4);
    dish2.rotation.x = Math.PI / 3;
    hubbleGroup.add(dish2);

    hubbleGroup.position.set(0, 1.75, 0);
    this.hubbleModel = hubbleGroup;
    this.scene.add(hubbleGroup);
  }

  createDeskTerminal(x, y, z) {
    const terminalGroup = new THREE.Group();

    const baseGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.04, 16);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x333338, metalness: 0.8, roughness: 0.3 });
    const baseMesh = new THREE.Mesh(baseGeo, standMat);
    baseMesh.position.y = 0.02;
    terminalGroup.add(baseMesh);

    const stemGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.25, 12);
    const stemMesh = new THREE.Mesh(stemGeo, standMat);
    stemMesh.position.y = 0.15;
    terminalGroup.add(stemMesh);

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

  // --- Controls & Pointer Lock ---
  setupControls() {
    const canvas = this.renderer.domElement;
    const lockPrompt = document.getElementById('hudLockPrompt');

    canvas.addEventListener('click', () => {
      // Only lock if no modal is active
      const anyModalOpen = document.querySelector('.facility-modal-backdrop:not(.hidden)');
      if (!anyModalOpen) {
        canvas.requestPointerLock();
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

    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked) return;

      const sensitivity = 0.0022;
      this.player.yaw -= e.movementX * sensitivity;
      this.player.pitch -= e.movementY * sensitivity;

      const maxPitch = Math.PI / 2.2;
      this.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.player.pitch));
    });

    window.addEventListener('keydown', (e) => {
      // Movement
      switch (e.code) {
        case 'KeyW': this.keys.forward = true; break;
        case 'KeyS': this.keys.backward = true; break;
        case 'KeyA': this.keys.left = true; break;
        case 'KeyD': this.keys.right = true; break;
        case 'ShiftLeft':
        case 'ShiftRight': this.keys.sprint = true; break;
        case 'KeyE':
          this.handleInteractKey();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW': this.keys.forward = false; break;
        case 'KeyS': this.keys.backward = false; break;
        case 'KeyA': this.keys.left = false; break;
        case 'KeyD': this.keys.right = false; break;
        case 'ShiftLeft':
        case 'ShiftRight': this.keys.sprint = false; break;
      }
    });
  }

  // --- Interaction Key [E] Handler ---
  handleInteractKey() {
    if (!this.activeInteractable) return;

    // Release mouse pointer lock so the user can interact with the modal dialog
    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock();
    }

    // Dispatch global event for script.js to handle UI popups
    window.dispatchEvent(new CustomEvent('facilityInteract', {
      detail: {
        type: this.activeInteractable.type,
        label: this.activeInteractable.label
      }
    }));
  }

  // --- Physics & Collision ---
  updatePhysics(delta) {
    let moveX = 0;
    let moveZ = 0;

    const currentSpeed = this.player.speed * (this.keys.sprint ? this.player.sprintMult : 1.0);

    if (this.keys.forward) moveZ -= 1;
    if (this.keys.backward) moveZ += 1;
    if (this.keys.left) moveX -= 1;
    if (this.keys.right) moveX += 1;

    const len = Math.hypot(moveX, moveZ);
    if (len > 0) {
      moveX /= len;
      moveZ /= len;

      const cos = Math.cos(this.player.yaw);
      const sin = Math.sin(this.player.yaw);
      const worldMoveX = (moveX * cos - moveZ * sin) * currentSpeed * delta;
      const worldMoveZ = (moveX * sin + moveZ * cos) * currentSpeed * delta;

      this.player.vel.x = worldMoveX;
      this.player.vel.z = worldMoveZ;

      this.bobTimer += delta * (this.keys.sprint ? 14 : 9);
      this.camera.position.y = this.player.height + Math.sin(this.bobTimer) * 0.04;
    } else {
      this.player.vel.x = 0;
      this.player.vel.z = 0;
      this.camera.position.y = this.player.height;
    }

    let targetX = this.player.pos.x + this.player.vel.x;
    let targetZ = this.player.pos.z + this.player.vel.z;

    const pad = this.player.radius;

    // 1. Perimeter Walls Collision
    const halfW = this.room.width / 2;
    const halfD = this.room.depth / 2;
    targetX = Math.max(-halfW + pad, Math.min(halfW - pad, targetX));
    targetZ = Math.max(-halfD + pad, Math.min(halfD - pad, targetZ));

    // 2. Initial Desk Collision (West Wall)
    const d = this.deskBox;
    if (targetX >= (d.minX - pad) && targetX <= (d.maxX + pad) &&
        targetZ >= (d.minZ - pad) && targetZ <= (d.maxZ + pad)) {
      const distLeft = Math.abs(targetX - (d.minX - pad));
      const distRight = Math.abs(targetX - (d.maxX + pad));
      const distFront = Math.abs(targetZ - (d.maxZ + pad));
      const distBack = Math.abs(targetZ - (d.minZ - pad));

      const minDist = Math.min(distLeft, distRight, distFront, distBack);
      if (minDist === distLeft) targetX = d.minX - pad;
      else if (minDist === distRight) targetX = d.maxX + pad;
      else if (minDist === distFront) targetZ = d.maxZ + pad;
      else targetZ = d.minZ - pad;
    }

    // 3. Center Black Slab Collision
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

    // 4. Desk No 01 Collision (East Wall)
    const d1 = this.desk01Box;
    if (targetX >= (d1.minX - pad) && targetX <= (d1.maxX + pad) &&
        targetZ >= (d1.minZ - pad) && targetZ <= (d1.maxZ + pad)) {
      const distLeft = Math.abs(targetX - (d1.minX - pad));
      const distRight = Math.abs(targetX - (d1.maxX + pad));
      const distFront = Math.abs(targetZ - (d1.maxZ + pad));
      const distBack = Math.abs(targetZ - (d1.minZ - pad));

      const minDist = Math.min(distLeft, distRight, distFront, distBack);
      if (minDist === distLeft) targetX = d1.minX - pad;
      else if (minDist === distRight) targetX = d1.maxX + pad;
      else if (minDist === distFront) targetZ = d1.maxZ + pad;
      else targetZ = d1.minZ - pad;
    }

    this.player.pos.x = targetX;
    this.player.pos.z = targetZ;

    this.camera.position.x = this.player.pos.x;
    this.camera.position.z = this.player.pos.z;
    this.camera.rotation.y = this.player.yaw;
    this.camera.rotation.x = this.player.pitch;

    // --- Dynamic Object Proximity Detection ---
    this.checkInteractiveProximity();

    // Update Coordinates HUD
    const posHud = document.getElementById('hudCoordinates');
    if (posHud) {
      posHud.textContent = `X: ${this.player.pos.x.toFixed(1)}m | Z: ${this.player.pos.z.toFixed(1)}m`;
    }
  }

  checkInteractiveProximity() {
    const px = this.player.pos.x;
    const pz = this.player.pos.z;

    const items = this.interactables;
    const distComputer = Math.hypot(px - items.computer.x, pz - items.computer.z);
    const distLaptop = Math.hypot(px - items.laptop.x, pz - items.laptop.z);
    const distPapers = Math.hypot(px - items.papers.x, pz - items.papers.z);
    const distCoffee = Math.hypot(px - items.coffee.x, pz - items.coffee.z);
    const distWorkbench = Math.hypot(px - items.workbench.x, pz - items.workbench.z);
    const distHubble = Math.hypot(px - items.hubble.x, pz - items.hubble.z);
    const distConsole = Math.hypot(px - items.console.x, pz - items.console.z);

    const promptEl = document.getElementById('hudInteractionPrompt');
    const labelEl = document.getElementById('interactionPromptLabel');

    if (distComputer < 2.0) {
      this.activeInteractable = { type: 'computer', label: items.computer.label };
    } else if (distLaptop < 2.0) {
      this.activeInteractable = { type: 'laptop', label: items.laptop.label };
    } else if (distPapers < 2.0) {
      this.activeInteractable = { type: 'papers', label: items.papers.label };
    } else if (distCoffee < 1.5) {
      this.activeInteractable = { type: 'coffee', label: items.coffee.label };
    } else if (distWorkbench < 2.0) {
      this.activeInteractable = { type: 'workbench', label: items.workbench.label };
    } else if (distHubble < 2.6) {
      this.activeInteractable = { type: 'hubble', label: items.hubble.label };
    } else if (distConsole < 2.4) {
      this.activeInteractable = { type: 'console', label: items.console.label };
    } else {
      this.activeInteractable = null;
    }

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

      const delta = (time - this.lastTime) / 1000;
      this.lastTime = time;

      // Update Digital Clock once per second
      const currentSec = Math.floor(time / 1000);
      if (currentSec !== this.lastClockSec) {
        this.lastClockSec = currentSec;
        this.updateClockTexture();
      }

      // Gentle exhibition rotation for Hubble 3D model on center slab
      if (this.hubbleModel) {
        this.hubbleModel.rotation.y += 0.0025;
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
