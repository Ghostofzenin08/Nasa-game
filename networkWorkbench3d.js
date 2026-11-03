/**
 * Horizon-X | NASA Space Mission Design Game
 * Network Workbench 3D: Desk No. 03 Interactive Station
 * 
 * Implements:
 * Task Suite 01: [SUB-TSK-N-01] High-Gain Antenna (HGA) Gimbal Drive & Transceiver Realignment
 * - Step 1: Swapping RF Coaxial Coupler (Pneumatic RF Torque Wrench: LOOSEN -> extract cracked -> snap in gold-plated coupler -> TORQUE 12 N-m -> digital beep)
 * - Step 2: Antenna Gimbal Coarse Alignment (Laser Alignment Sight snaps to feed horn -> red laser projects to wall target grid -> adjust Pitch & Yaw until crosshair locked)
 * - Step 3: Signal Phase Synchronization (Vector tracking radar display -> adjust phase angle dial until Hubble & TDRSS dots merge -> solid blue lock & scrolling data ticker)
 * 
 * Task Suite 02: [SUB-TSK-N-02] SI-C&DH Fiber-Optic Bus Repair
 * - Step 1: Stripping & Cleaving Fiber Core (Precision Fiber Stripper & Cleaver -> strip outer orange jacket -> flat 90-degree mirror cut)
 * - Step 2: Fusion Splicing Mini-Game (Automated Fusion Splicer Box -> place in V-grooves -> align microscopic glass rods with arrow controls -> trigger electric arc flash)
 * - Step 3: Applying Heat-Shrink Splice Protector (Thermal protection sleeve -> place in oven unit -> 3-second timer with cooling hiss)
 */

class NetworkWorkbench3D {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.options = options;
    this.onCompleteTask01 = options.onCompleteTask01 || null;
    this.onCompleteTask02 = options.onCompleteTask02 || null;

    // Active Task Mode: 'subtask01' (HGA) or 'subtask02' (Fiber Bus)
    this.activeTask = options.initialTask || 'subtask01';

    // State for SUB-TSK-N-01 (HGA Realignment)
    this.n01 = {
      wrenchMode: 'loosen', // 'loosen' or 'torque'
      oldCouplerLoosened: false,
      oldCouplerExtracted: false,
      newCouplerSeated: false,
      newCouplerTorqued: false,
      laserSightMounted: false,
      pitchAngle: -12.5, // Target: 0.0 ± 0.6 deg
      yawAngle: 18.0,    // Target: 0.0 ± 0.6 deg
      gimbalAligned: false,
      phaseAngle: 135.0, // Target: 0.0 ± 5.0 deg
      phaseLocked: false,
      isComplete: false
    };

    // State for SUB-TSK-N-02 (SI-C&DH Fiber Repair)
    this.n02 = {
      fiberStripped: false,
      fiberCleaved: false,
      fiberInVGrooves: false,
      microX: -22, // Pixels offset, target: 0 ± 3
      microY: 16,  // Pixels offset, target: 0 ± 3
      microAligned: false,
      arcDischarged: false,
      sleeveApplied: false,
      ovenTimerRunning: false,
      ovenTimeLeft: 3.0,
      ovenComplete: false,
      isComplete: false
    };

    // 3D Scene Properties
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.interactiveObjects = [];
    this.animId = null;

    // Radar canvas & texture for Vector Tracking Station
    this.radarCanvas = null;
    this.radarCtx = null;
    this.radarTexture = null;
    this.radarAngle = 0;

    // Microscopic alignment canvas & texture
    this.microCanvas = null;
    this.microCtx = null;
    this.microTexture = null;

    // 3D Model references
    this.models = {};

    this.initAudio();
    this.init();
  }

  // -------------------------------------------------------------------------
  // WEB AUDIO SYNTHESIZER
  // -------------------------------------------------------------------------
  initAudio() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    } catch (e) {}
  }

  ensureAudio() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  isMuted() {
    return typeof window.isNasaAudioMuted === 'function' ? window.isNasaAudioMuted() : false;
  }

  playBeep(freq = 2500, duration = 0.12, type = 'sine') {
    if (this.isMuted()) return;
    this.ensureAudio();
    if (!this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }

  playTorqueClick() {
    if (this.isMuted()) return;
    this.ensureAudio();
    if (!this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {}
  }

  playArcDischarge() {
    if (this.isMuted()) return;
    this.ensureAudio();
    if (!this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      // High-voltage electric arc noise burst + resonant chime
      const bufSize = ctx.sampleRate * 0.22;
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.05));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(3.0, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.23);

      setTimeout(() => this.playBeep(1800, 0.15, 'sine'), 120);
    } catch (e) {}
  }

  playOvenHiss() {
    if (this.isMuted()) return;
    this.ensureAudio();
    if (!this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      // Soft air cooling pneumatic hiss
      const bufSize = ctx.sampleRate * 0.6;
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.6);
    } catch (e) {}
  }

  // -------------------------------------------------------------------------
  // INITIALIZATION & SCENE SETUP
  // -------------------------------------------------------------------------
  init() {
    if (!this.container) return;
    this.container.innerHTML = '';

    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 560;

    // 1. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060913);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    this.camera.position.set(0, 1.85, 2.75);
    this.camera.lookAt(0, 0.35, 0);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // 4. Lighting
    this.setupLighting();

    // 5. Workbench Environment Base
    this.buildWorkbenchBase();

    // 6. Subtask 01 Models: High-Gain Antenna Test Rig & TDRSS Target
    this.buildHgaSubtask01();

    // 7. Subtask 02 Models: SI-C&DH Fiber Box & Fusion Splicer
    this.buildFiberSubtask02();

    // 8. DOM UI Overlays & Controls
    this.createDomOverlays();

    // 9. Event Listeners
    this.setupEvents();
    this.createStepTargetBeacon();
    this.createNetToolShelf();

    // 10. Start Animation Loop
    this.animate();

    // Set initial view
    this.setTaskView(this.activeTask);
  }

  setupLighting() {
    // Ambient fill with cool emerald tint
    const ambient = new THREE.AmbientLight(0xdcfce7, 0.65);
    this.scene.add(ambient);

    // Overhead primary inspection spotlight
    const spot = new THREE.SpotLight(0xffffff, 1.35, 12, Math.PI / 4, 0.35, 1.2);
    spot.position.set(0, 4.2, 1.5);
    spot.target.position.set(0, 0.4, 0);
    spot.castShadow = true;
    spot.shadow.mapSize.width = 1024;
    spot.shadow.mapSize.height = 1024;
    this.scene.add(spot);
    this.scene.add(spot.target);

    // Soft cyan rim light from back wall
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(-2, 2.5, -2);
    this.scene.add(rim);

    // Emerald accent glow from bench strip
    const benchGlow = new THREE.PointLight(0x10b981, 0.8, 4);
    benchGlow.position.set(0, 0.25, 0.8);
    this.scene.add(benchGlow);
  }

  buildWorkbenchBase() {
    // Heavy Industrial ESD Cleanroom Mat (Deep Charcoal Slate with Emerald Grid)
    const matCanvas = document.createElement('canvas');
    matCanvas.width = 512;
    matCanvas.height = 512;
    const mctx = matCanvas.getContext('2d');
    mctx.fillStyle = '#0b1120';
    mctx.fillRect(0, 0, 512, 512);

    // Emerald millimeter measurement grid
    mctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
    mctx.lineWidth = 1.5;
    for (let i = 0; i <= 512; i += 32) {
      mctx.beginPath();
      mctx.moveTo(i, 0);
      mctx.lineTo(i, 512);
      mctx.stroke();
      mctx.beginPath();
      mctx.moveTo(0, i);
      mctx.lineTo(512, i);
      mctx.stroke();
    }
    // NASA GSFC RF Division logo stamp on mat
    mctx.fillStyle = '#10b981';
    mctx.font = 'bold 16px monospace';
    mctx.fillText('GSFC // TELECOM DIVISION [ESD MAT]', 24, 485);

    const matTexture = new THREE.CanvasTexture(matCanvas);
    const matGeo = new THREE.BoxGeometry(2.4, 0.04, 1.4);
    const matMaterial = new THREE.MeshStandardMaterial({
      map: matTexture,
      roughness: 0.4,
      metalness: 0.2
    });
    const matMesh = new THREE.Mesh(matGeo, matMaterial);
    matMesh.position.set(0, 0, 0);
    matMesh.receiveShadow = true;
    this.scene.add(matMesh);

    // Bench front safety lip with glowing fiber status channel
    const lipGeo = new THREE.BoxGeometry(2.44, 0.03, 0.04);
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.6
    });
    const lipMesh = new THREE.Mesh(lipGeo, lipMat);
    lipMesh.position.set(0, 0.015, 0.71);
    this.scene.add(lipMesh);
  }

  // -------------------------------------------------------------------------
  // SUBTASK 01: HIGH-GAIN ANTENNA (HGA) GIMBAL & TRANSCEIVER REALIGNMENT
  // -------------------------------------------------------------------------
  buildHgaSubtask01() {
    const hgaGroup = new THREE.Group();
    this.models.hgaGroup = hgaGroup;

    // 1. Mechanical Test Rig Base (Heavy anodized steel mounting chassis)
    const rigBaseGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.12, 32);
    const rigMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const rigBase = new THREE.Mesh(rigBaseGeo, rigMat);
    rigBase.position.set(-0.35, 0.08, 0.05);
    rigBase.receiveShadow = true;
    hgaGroup.add(rigBase);

    // 2. Dual-Axis Knuckle Gimbal (Pitch & Yaw joints wrapped in Gold MLI thermal foil)
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.92,
      roughness: 0.28,
      emissive: 0x78350f,
      emissiveIntensity: 0.2
    });

    const gimbalPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.28, 24), rigMat);
    gimbalPillar.position.set(-0.35, 0.24, 0.05);
    hgaGroup.add(gimbalPillar);

    const gimbalKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 24), goldMat);
    gimbalKnuckle.position.set(-0.35, 0.42, 0.05);
    hgaGroup.add(gimbalKnuckle);

    // Gimbal Head Group (Rotated by Pitch and Yaw controls)
    const gimbalHead = new THREE.Group();
    gimbalHead.position.set(-0.35, 0.42, 0.05);
    this.models.gimbalHead = gimbalHead;

    // 3. Parabolic Antenna Reflector Dish (White composite ribbed dish)
    const dishMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.35,
      roughness: 0.3,
      side: THREE.DoubleSide
    });
    // Create parabolic shape via LatheGeometry
    const points = [];
    for (let deg = 0; deg <= 38; deg += 2) {
      const rad = (deg * Math.PI) / 180;
      points.push(new THREE.Vector2(Math.sin(rad) * 0.52, (1 - Math.cos(rad)) * 0.22));
    }
    const dishGeo = new THREE.LatheGeometry(points, 36);
    const dishMesh = new THREE.Mesh(dishGeo, dishMat);
    dishMesh.rotation.x = Math.PI / 2;
    dishMesh.position.set(0, 0, 0);
    dishMesh.castShadow = true;
    gimbalHead.add(dishMesh);

    // Central Feed Horn Support Struts & Forward Horn
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.2 });
    const hornStrut1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 12), hornMat);
    hornStrut1.position.set(0.15, 0.15, -0.15);
    hornStrut1.rotation.set(-0.4, 0.4, 0);
    gimbalHead.add(hornStrut1);

    const hornStrut2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 12), hornMat);
    hornStrut2.position.set(-0.15, -0.15, -0.15);
    hornStrut2.rotation.set(0.4, -0.4, 0);
    gimbalHead.add(hornStrut2);

    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 16), goldMat);
    hornTip.rotation.x = -Math.PI / 2;
    hornTip.position.set(0, 0, -0.28);
    gimbalHead.add(hornTip);
    this.models.hornTip = hornTip;

    // Laser Sight Device (Clips to feed horn tip)
    const laserMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.8, roughness: 0.2 });
    const laserDevice = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 16), laserMat);
    laserDevice.rotation.x = Math.PI / 2;
    laserDevice.position.set(0, 0.05, -0.24);
    laserDevice.visible = false;
    gimbalHead.add(laserDevice);
    this.models.laserDevice = laserDevice;

    // Laser Raycast Beam (Projects forward onto wall target)
    const beamGeo = new THREE.CylinderGeometry(0.004, 0.004, 1.8, 12);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85
    });
    const laserBeam = new THREE.Mesh(beamGeo, beamMat);
    laserBeam.rotation.x = Math.PI / 2;
    laserBeam.position.set(0, 0.05, -1.14);
    laserBeam.visible = false;
    gimbalHead.add(laserBeam);
    this.models.laserBeam = laserBeam;

    // 4. Coaxial Connector Port on Antenna Base (Step 1 Target)
    const portGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.06, 16);
    const portMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.2 });
    const portBase = new THREE.Mesh(portGeo, portMat);
    portBase.position.set(0.18, 0.05, 0.08);
    gimbalHead.add(portBase);

    // Old Silver/Cracked Coaxial Barrel Connector
    const oldCouplerGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.07, 16);
    const oldCouplerMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.5
    });
    const oldCoupler = new THREE.Mesh(oldCouplerGeo, oldCouplerMat);
    oldCoupler.position.set(0.18, 0.11, 0.08);
    oldCoupler.userData = { id: 'oldCoupler', clickable: true };
    this.interactiveObjects.push(oldCoupler);
    gimbalHead.add(oldCoupler);
    this.models.oldCoupler = oldCoupler;

    // Replacement Gold Waveguide Coupler (Appears after extraction)
    const newCouplerMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0xb45309,
      emissiveIntensity: 0.25
    });
    const newCoupler = new THREE.Mesh(oldCouplerGeo, newCouplerMat);
    newCoupler.position.set(0.18, 0.11, 0.08);
    newCoupler.visible = false;
    newCoupler.userData = { id: 'newCoupler', clickable: true };
    this.interactiveObjects.push(newCoupler);
    gimbalHead.add(newCoupler);
    this.models.newCoupler = newCoupler;

    hgaGroup.add(gimbalHead);

    // 5. TDRSS Wall Target Grid Panel (Opposite to antenna on bench edge)
    const gridCanvas = document.createElement('canvas');
    gridCanvas.width = 512;
    gridCanvas.height = 512;
    const gctx = gridCanvas.getContext('2d');
    gctx.fillStyle = '#090d16';
    gctx.fillRect(0, 0, 512, 512);

    // Radar coordinate grid rings
    gctx.strokeStyle = '#0284c7';
    gctx.lineWidth = 2;
    [64, 128, 192, 230].forEach(r => {
      gctx.beginPath();
      gctx.arc(256, 256, r, 0, Math.PI * 2);
      gctx.stroke();
    });
    gctx.beginPath();
    gctx.moveTo(256, 16); gctx.lineTo(256, 496);
    gctx.moveTo(16, 256); gctx.lineTo(496, 256);
    gctx.stroke();

    // Center Crosshairs (Green Lock Zone)
    gctx.strokeStyle = '#10b981';
    gctx.lineWidth = 3;
    gctx.beginPath();
    gctx.arc(256, 256, 32, 0, Math.PI * 2);
    gctx.stroke();

    gctx.fillStyle = '#38bdf8';
    gctx.font = 'bold 20px monospace';
    gctx.fillText('TDRSS-EAST [GEO ORBIT 41°W]', 32, 44);
    gctx.fillStyle = '#10b981';
    gctx.fillText('CROSSHAIR TOLERANCE: ±0.5°', 32, 480);

    const targetTexture = new THREE.CanvasTexture(gridCanvas);
    const targetGeo = new THREE.BoxGeometry(0.85, 0.85, 0.04);
    const targetMat = new THREE.MeshStandardMaterial({
      map: targetTexture,
      roughness: 0.35,
      metalness: 0.5
    });
    const targetMesh = new THREE.Mesh(targetGeo, targetMat);
    targetMesh.position.set(-0.35, 0.48, -0.62);
    hgaGroup.add(targetMesh);

    // Dynamic Red Laser Dot on Target Grid
    const dotGeo = new THREE.CircleGeometry(0.016, 16);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide });
    const laserDot = new THREE.Mesh(dotGeo, dotMat);
    laserDot.position.set(-0.35, 0.48, -0.598);
    laserDot.visible = false;
    hgaGroup.add(laserDot);
    this.models.laserDot = laserDot;

    // 6. Vector Signal Tracking Station Chassis (Back right of bench)
    this.buildVectorSignalStation(hgaGroup);

    this.scene.add(hgaGroup);
  }

  buildVectorSignalStation(parentGroup) {
    const stationGroup = new THREE.Group();
    stationGroup.position.set(0.68, 0.32, -0.25);

    // Chassis Box
    const chassisGeo = new THREE.BoxGeometry(0.68, 0.58, 0.42);
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
    stationGroup.add(chassisMesh);

    // Radar Display Screen (Canvas texture)
    this.radarCanvas = document.createElement('canvas');
    this.radarCanvas.width = 512;
    this.radarCanvas.height = 512;
    this.radarCtx = this.radarCanvas.getContext('2d');
    this.radarTexture = new THREE.CanvasTexture(this.radarCanvas);

    const screenGeo = new THREE.PlaneGeometry(0.44, 0.44);
    const screenMat = new THREE.MeshBasicMaterial({ map: this.radarTexture });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0.02, 0.212);
    stationGroup.add(screenMesh);

    // Tactile Phase Tuning Dial Knob on Bench
    const dialGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 24);
    const dialMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.1 });
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.rotation.x = Math.PI / 2;
    dialMesh.position.set(0, -0.22, 0.22);
    dialMesh.userData = { id: 'phaseDial', clickable: true };
    this.interactiveObjects.push(dialMesh);
    stationGroup.add(dialMesh);
    this.models.phaseDial = dialMesh;

    parentGroup.add(stationGroup);
  }

  renderRadarScreen() {
    if (!this.radarCtx) return;
    const ctx = this.radarCtx;
    const cx = 256;
    const cy = 256;

    // Dark radar background
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, 512, 512);

    // Outer phosphor green ring
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 220, 0, Math.PI * 2);
    ctx.stroke();

    // Concentric range circles
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
    ctx.lineWidth = 1.5;
    [60, 120, 180].forEach(r => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cx, 36); ctx.lineTo(cx, 476);
    ctx.moveTo(36, cy); ctx.lineTo(476, cy);
    ctx.stroke();

    // Animated rotating radar sweep beam
    this.radarAngle += 0.035;
    const sweepEndAngle = this.radarAngle;
    const sweepStartAngle = this.radarAngle - 0.45;
    const sweepGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 220);
    sweepGrad.addColorStop(0, 'rgba(16, 185, 129, 0.4)');
    sweepGrad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 220, sweepStartAngle, sweepEndAngle);
    ctx.closePath();
    ctx.fill();

    // Phase angle math between Hubble Signal and TDRSS Satellite
    const phaseRad = (this.n01.phaseAngle * Math.PI) / 180;
    const radius = 135;

    // Hubble Target Dot (Reference at 0 deg, green)
    const hx = cx + radius;
    const hy = cy;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(hx, hy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('HST CARRIER', hx + 14, hy + 5);

    // TDRSS Satellite Signal Dot (Rotates based on this.n01.phaseAngle)
    const sx = cx + radius * Math.cos(phaseRad);
    const sy = cy + radius * Math.sin(phaseRad);

    if (this.n01.phaseLocked) {
      // Synchronized lock: Solid blue link between dots
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(sx, sy, 11, 0, Math.PI * 2);
      ctx.fill();

      // Scrolling data ticker banner
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(20, 460, 472, 36);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 15px monospace';
      ctx.fillText('LOCK: 100% // TDRSS KU-BAND SYNCHRONIZED', 36, 484);
    } else {
      // Out of phase: Red/yellow signal dot
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`TDRSS (Δφ: ${this.n01.phaseAngle.toFixed(1)}°)`, sx + 14, sy - 8);

      // Warning footer
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('STATUS: RF CARRIER OUT OF PHASE', 36, 480);
    }

    if (this.radarTexture) this.radarTexture.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // SUBTASK 02: SI-C&DH FIBER-OPTIC BUS REPAIR
  // -------------------------------------------------------------------------
  buildFiberSubtask02() {
    const fiberGroup = new THREE.Group();
    this.models.fiberGroup = fiberGroup;

    // 1. SI-C&DH Data Distribution Chassis Box (Open metal chassis)
    const boxGeo = new THREE.BoxGeometry(0.85, 0.22, 0.65);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    const boxMesh = new THREE.Mesh(boxGeo, boxMat);
    boxMesh.position.set(-0.35, 0.11, 0.1);
    boxMesh.receiveShadow = true;
    fiberGroup.add(boxMesh);

    // Interior Tray (Recessed dark cavity)
    const cavityGeo = new THREE.BoxGeometry(0.78, 0.18, 0.58);
    const cavityMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
    const cavityMesh = new THREE.Mesh(cavityGeo, cavityMat);
    cavityMesh.position.set(-0.35, 0.14, 0.1);
    fiberGroup.add(cavityMesh);

    // Thick protective orange cable bundles (NASA space-grade optical fiber wrap)
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
    const bundle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.45, 16), orangeMat);
    bundle1.rotation.z = Math.PI / 2;
    bundle1.position.set(-0.35, 0.22, -0.08);
    fiberGroup.add(bundle1);

    const bundle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.45, 16), orangeMat);
    bundle2.rotation.set(0, 0.3, Math.PI / 2);
    bundle2.position.set(-0.35, 0.22, 0.22);
    fiberGroup.add(bundle2);

    // Severed Fiber Cable under Magnifying Station
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.92,
      opacity: 1,
      transparent: true,
      roughness: 0.05,
      ior: 1.46
    });

    // Left severed strand (orange buffer + exposed glass tip)
    const strandLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 12), orangeMat);
    strandLeft.rotation.z = Math.PI / 2;
    strandLeft.position.set(-0.44, 0.23, 0.07);
    fiberGroup.add(strandLeft);

    const coreLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.04, 12), glassMat);
    coreLeft.rotation.z = Math.PI / 2;
    coreLeft.position.set(-0.36, 0.23, 0.07);
    fiberGroup.add(coreLeft);

    // Right severed strand
    const strandRight = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 12), orangeMat);
    strandRight.rotation.z = Math.PI / 2;
    strandRight.position.set(-0.24, 0.23, 0.07);
    fiberGroup.add(strandRight);

    const coreRight = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.04, 12), glassMat);
    coreRight.rotation.z = Math.PI / 2;
    coreRight.position.set(-0.32, 0.23, 0.07);
    fiberGroup.add(coreRight);

    // Welded Joint Segment (Appears when fused)
    const fusedJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 12), glassMat);
    fusedJoint.rotation.z = Math.PI / 2;
    fusedJoint.position.set(-0.34, 0.23, 0.07);
    fusedJoint.visible = false;
    fiberGroup.add(fusedJoint);
    this.models.fusedJoint = fusedJoint;

    // Thermal Heat-Shrink Sleeve over Joint
    const sleeveMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transmission: 0.85,
      transparent: true,
      roughness: 0.15
    });
    const sleeveMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 16), sleeveMat);
    sleeveMesh.rotation.z = Math.PI / 2;
    sleeveMesh.position.set(-0.34, 0.23, 0.07);
    sleeveMesh.visible = false;
    fiberGroup.add(sleeveMesh);
    this.models.sleeveMesh = sleeveMesh;

    // 2. Automated Fusion Splicer Box (Right side of bench)
    this.buildFusionSplicerBox(fiberGroup);

    fiberGroup.visible = false;
    this.scene.add(fiberGroup);
  }

  buildFusionSplicerBox(parentGroup) {
    const splicerGroup = new THREE.Group();
    splicerGroup.position.set(0.48, 0.18, 0.05);

    // Machine Cube Housing (Rugged industrial yellow/dark composite)
    const bodyGeo = new THREE.BoxGeometry(0.55, 0.32, 0.48);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    splicerGroup.add(bodyMesh);

    // Yellow shock bumpers on corners
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.08, 0.50), bumperMat);
    bumper.position.y = -0.12;
    splicerGroup.add(bumper);

    // Clamping platform cavity with V-grooves
    const clampCavity = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.18), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    clampCavity.position.set(-0.1, 0.16, 0.08);
    splicerGroup.add(clampCavity);

    // Glowing Blue Electrodes
    const electroMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.8 });
    const elec1 = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.03, 12), electroMat);
    elec1.position.set(-0.1, 0.19, 0.04);
    elec1.rotation.x = Math.PI;
    splicerGroup.add(elec1);

    const elec2 = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.03, 12), electroMat);
    elec2.position.set(-0.1, 0.19, 0.12);
    splicerGroup.add(elec2);

    // Heating Oven Slot for Heat-Shrink Sleeve
    const ovenCavity = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    ovenCavity.position.set(-0.1, 0.165, -0.14);
    splicerGroup.add(ovenCavity);

    const ovenLedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.2 });
    const ovenLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 12), ovenLedMat);
    ovenLed.position.set(0.02, 0.165, -0.14);
    splicerGroup.add(ovenLed);
    this.models.ovenLed = ovenLed;

    // Microscopic Alignment Screen (5-inch diagonal LCD)
    this.microCanvas = document.createElement('canvas');
    this.microCanvas.width = 512;
    this.microCanvas.height = 360;
    this.microCtx = this.microCanvas.getContext('2d');
    this.microTexture = new THREE.CanvasTexture(this.microCanvas);

    const screenGeo = new THREE.PlaneGeometry(0.26, 0.18);
    const screenMat = new THREE.MeshBasicMaterial({ map: this.microTexture });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0.12, 0.18, 0.06);
    screenMesh.rotation.x = -Math.PI / 4;
    splicerGroup.add(screenMesh);

    parentGroup.add(splicerGroup);
  }

  renderMicroscopicScreen() {
    if (!this.microCtx) return;
    const ctx = this.microCtx;
    const w = 512;
    const h = 360;

    // Dark matrix background with CRT scanline effect
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);

    // Microscopic scale grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Optical Center Target Crosshairs
    ctx.strokeStyle = this.n02.microAligned ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Left Glass Fiber Core (Reference fixed on left)
    const cy = h / 2;
    const cx = w / 2;

    ctx.fillStyle = 'rgba(240, 249, 255, 0.9)';
    ctx.fillRect(40, cy - 14, cx - 44, 28);
    // Microscopic core line inside fiber
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(40, cy - 2, cx - 44, 4);

    // Right Glass Fiber Core (Offset by microX and microY)
    const rx = cx + 4 + this.n02.microX;
    const ry = cy + this.n02.microY;

    ctx.fillStyle = 'rgba(240, 249, 255, 0.9)';
    ctx.fillRect(rx, ry - 14, w - rx - 40, 28);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(rx, ry - 2, w - rx - 40, 4);

    // Arc Flash Animation
    if (this.n02.arcDischarged && !this.n02.ovenComplete) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.fillRect(cx - 16, cy - 30, 32, 60);
    }

    // Header telemetry
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DUAL-AXIS CCD CORE ALIGNMENT', 18, 26);

    const errX = Math.abs(this.n02.microX);
    const errY = Math.abs(this.n02.microY);
    ctx.fillStyle = (errX <= 3 && errY <= 3) ? '#10b981' : '#f59e0b';
    ctx.fillText(`ΔX: ${this.n02.microX}µm | ΔY: ${this.n02.microY}µm [ALIGN: ${this.n02.microAligned ? 'LOCKED' : 'SEVERED'}]`, 18, 48);

    if (this.microTexture) this.microTexture.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // DOM OVERLAYS & UI CONTROLS
  // -------------------------------------------------------------------------
  createDomOverlays() {
    const overlay = document.createElement('div');
    overlay.className = 'wb-net-dom-overlay';
    overlay.id = 'wbNetOverlay';
    overlay.innerHTML = `
      <!-- Top Instruction Ticket Banner -->
      <div class="wb-net-ticket-banner" id="wbNetTicketBanner">
        <div class="ticket-header">
          <span class="ticket-badge" id="netTicketBadge">ID: [SUB-TSK-N-01]</span>
          <span class="ticket-title" id="netTicketTitle">HGA TRANSCEIVER & GIMBAL REALIGNMENT</span>
        </div>
        <div class="ticket-instructions" id="netTicketInstructions">
          STEP 1: Equip Pneumatic RF Torque Wrench. Set mode to [LOOSEN] and click silver coaxial coupler on dish base.
        </div>
      </div>

      <!-- Interactive Controls Panel for Subtask 01 -->
      <div class="wb-net-controls-panel" id="wbNetControlsN01">
        <!-- Step 1 Wrench Mode -->
        <div class="net-ctrl-group" id="groupWrenchMode">
          <span class="net-ctrl-lbl">RF TORQUE WRENCH MODE:</span>
          <button type="button" class="net-toggle-btn active" id="btnWrenchLoosen">LOOSEN</button>
          <button type="button" class="net-toggle-btn" id="btnWrenchTorque">TORQUE [12 N·m]</button>
        </div>

        <!-- Step 2 Gimbal Cranks -->
        <div class="net-ctrl-group hidden" id="groupGimbalCranks">
          <span class="net-ctrl-lbl">GIMBAL COARSE ALIGNMENT:</span>
          <div class="net-slider-row">
            <span>PITCH:</span>
            <input type="range" min="-30" max="30" step="0.5" value="-12.5" id="sliderPitch" class="net-range-input">
            <span id="txtPitchVal">-12.5°</span>
          </div>
          <div class="net-slider-row">
            <span>YAW:</span>
            <input type="range" min="-30" max="30" step="0.5" value="18" id="sliderYaw" class="net-range-input">
            <span id="txtYawVal">+18.0°</span>
          </div>
        </div>

        <!-- Step 3 Phase Tuning Dial -->
        <div class="net-ctrl-group hidden" id="groupPhaseDial">
          <span class="net-ctrl-lbl">VECTOR PHASE SYNCHRONIZATION:</span>
          <div class="net-slider-row">
            <span>PHASE Δφ:</span>
            <input type="range" min="0" max="360" step="1" value="135" id="sliderPhase" class="net-range-input">
            <span id="txtPhaseVal">135°</span>
          </div>
          <button type="button" class="net-action-btn primary" id="btnLockPhase" disabled>CARRIER LOCK</button>
        </div>
      </div>

      <!-- Interactive Controls Panel for Subtask 02 -->
      <div class="wb-net-controls-panel hidden" id="wbNetControlsN02">
        <!-- Step 1 Fiber Strip & Cleave -->
        <div class="net-ctrl-group" id="groupFiberPrep">
          <button type="button" class="net-action-btn" id="btnStripFiber">1. STRIP BUFFER JACKET</button>
          <button type="button" class="net-action-btn" id="btnCleaveFiber" disabled>2. CLEAVE 90° FLAT CUT</button>
          <button type="button" class="net-action-btn" id="btnSeatVGroove" disabled>3. PLACE IN V-GROOVES</button>
        </div>

        <!-- Step 2 Microscopic Align & Arc -->
        <div class="net-ctrl-group hidden" id="groupMicroAlign">
          <span class="net-ctrl-lbl">MICROSCOPIC CORE D-PAD:</span>
          <div class="net-dpad-grid">
            <button type="button" class="dpad-btn" id="dpadUp">▲</button>
            <div class="dpad-mid">
              <button type="button" class="dpad-btn" id="dpadLeft">◀</button>
              <button type="button" class="dpad-btn" id="dpadRight">▶</button>
            </div>
            <button type="button" class="dpad-btn" id="dpadDown">▼</button>
          </div>
          <button type="button" class="net-action-btn primary" id="btnFuseArc" disabled>DISCHARGE ELECTRIC ARC [FUSE]</button>
        </div>

        <!-- Step 3 Oven Shrink -->
        <div class="net-ctrl-group hidden" id="groupOvenShrink">
          <button type="button" class="net-action-btn" id="btnSlideSleeve">APPLY THERMAL SLEEVE</button>
          <button type="button" class="net-action-btn primary" id="btnBakeOven" disabled>BAKE 3S IN HEATING OVEN</button>
        </div>
      </div>
    `;
    this.container.appendChild(overlay);

    this.bindOverlayEvents();
  }

    // -------------------------------------------------------------------------
  // DEDICATED MINI-GAME ACTION METHODS (Direct 3D Click & Tool Shelf Handlers)
  // -------------------------------------------------------------------------
  handleSilverCouplerClick() {
    if (!this.n01.oldCouplerLoosened) {
      if (this.n01.wrenchMode === 'loosen') {
        this.n01.oldCouplerLoosened = true;
        this.playTorqueClick();
        if (this.models.oldCoupler) this.models.oldCoupler.position.y += 0.04;
        this.updateInstructions();
      } else {
        this.playBeep(800, 0.15, 'sawtooth');
        if (window.showCenterCalmAlert) {
          window.showCenterCalmAlert('WRENCH MODE REQUIRED', 'Toggle RF Wrench to [LOOSEN] mode first!', '🔧');
        }
      }
    } else if (!this.n01.oldCouplerExtracted) {
      this.n01.oldCouplerExtracted = true;
      this.playTorqueClick();
      if (this.models.oldCoupler) this.models.oldCoupler.visible = false;
      if (this.models.newCoupler) this.models.newCoupler.visible = true;
      this.updateInstructions();
    }
  }

  handleGoldCouplerClick() {
    if (!this.n01.oldCouplerExtracted) {
      if (window.showCenterCalmAlert) {
        window.showCenterCalmAlert('COUPLER SEAT BLOCKED', 'Extract cracked silver coupler before inserting new waveguide!', '⚠️');
      }
      return;
    }

    if (!this.n01.newCouplerSeated) {
      this.n01.newCouplerSeated = true;
      this.playTorqueClick();
      this.updateInstructions();
    } else if (!this.n01.newCouplerTorqued) {
      if (this.n01.wrenchMode === 'torque') {
        this.n01.newCouplerTorqued = true;
        this.playBeep(2525, 0.2); // Digital confirmation beep
        if (this.models.newCoupler) this.models.newCoupler.material.emissiveIntensity = 0.5;

        // Unlock step 2: Laser sight mountable on horn tip
        if (this.models.hornTip) {
          this.models.hornTip.userData = { id: 'hornTip', clickable: true };
          if (!this.interactiveObjects.includes(this.models.hornTip)) {
            this.interactiveObjects.push(this.models.hornTip);
          }
        }
        if (window.showCenterCalmAlert) {
          window.showCenterCalmAlert('TORQUED: 12 N·m', 'RF Waveguide Coupler securely torqued to 12 N·m specification!', '✓');
        }
        this.updateInstructions();
      } else {
        this.playBeep(800, 0.15, 'sawtooth');
        if (window.showCenterCalmAlert) {
          window.showCenterCalmAlert('TORQUE MODE REQUIRED', 'Toggle RF Wrench to [TORQUE: 12 N·m] mode!', '🔧');
        }
      }
    }
  }

  handleFeedHornClick() {
    if (!this.n01.newCouplerTorqued) {
      if (window.showCenterCalmAlert) {
        window.showCenterCalmAlert('STEP SEQUENCE', 'Replace and torque the RF Coupler before mounting laser sight.', '⚠️');
      }
      return;
    }

    if (!this.n01.laserSightMounted) {
      this.n01.laserSightMounted = true;
      this.playBeep(2100, 0.15);
      if (this.models.laserDevice) this.models.laserDevice.visible = true;
      if (this.models.laserBeam) this.models.laserBeam.visible = true;
      if (this.models.laserDot) this.models.laserDot.visible = true;

      const groupGimbalCranks = document.getElementById('groupGimbalCranks');
      if (groupGimbalCranks) groupGimbalCranks.classList.remove('hidden');

      if (window.showCenterCalmAlert) {
        window.showCenterCalmAlert('LASER SIGHT MOUNTED', 'Ruby laser beam active. Use Pitch & Yaw cranks to center dot on target crosshairs.', '🎯');
      }
      this.updateInstructions();
    }
  }

  tunePhaseAngle(delta) {
    if (this.n01.phaseLocked) return;
    this.n01.phaseAngle = (this.n01.phaseAngle + delta) % 360;
    if (this.n01.phaseAngle < 0) this.n01.phaseAngle += 360;

    const sliderPhase = document.getElementById('sliderPhase');
    const txtPhaseVal = document.getElementById('txtPhaseVal');
    const btnLockPhase = document.getElementById('btnLockPhase');

    if (sliderPhase) sliderPhase.value = this.n01.phaseAngle;
    if (txtPhaseVal) txtPhaseVal.textContent = Math.round(this.n01.phaseAngle) + '°';

    const diff = Math.min(this.n01.phaseAngle, 360 - this.n01.phaseAngle);
    if (btnLockPhase) {
      btnLockPhase.disabled = (diff > 5.0);
    }
  }

  lockCarrierPhase() {
    const diff = Math.min(this.n01.phaseAngle, 360 - this.n01.phaseAngle);
    if (diff > 5.0) {
      if (window.showCenterCalmAlert) {
        window.showCenterCalmAlert('PHASE OUT OF SYNC', 'Rotate phase dial until signal dots merge within ±5° tolerance.', '⚠️');
      }
      return;
    }

    this.n01.phaseLocked = true;
    this.n01.isComplete = true;
    this.playBeep(2400, 0.3);

    const btnLockPhase = document.getElementById('btnLockPhase');
    if (btnLockPhase) {
      btnLockPhase.disabled = true;
      btnLockPhase.textContent = 'CARRIER LOCKED ✓';
      btnLockPhase.classList.add('nominal');
    }

    if (window.showCenterCalmAlert) {
      window.showCenterCalmAlert('CARRIER LOCKED', 'Ku-Band TDRSS Downlink 100% Synchronized! Data stream active.', '📡');
    }

    this.updateInstructions();
    if (typeof this.onCompleteTask01 === 'function') {
      this.onCompleteTask01();
    }
  }

  stripFiber() {
    if (this.n02.fiberStripped) return;
    this.n02.fiberStripped = true;
    this.playTorqueClick();

    const btnStripFiber = document.getElementById('btnStripFiber');
    const btnCleaveFiber = document.getElementById('btnCleaveFiber');
    if (btnStripFiber) {
      btnStripFiber.disabled = true;
      btnStripFiber.textContent = 'BUFFER STRIPPED ✓';
    }
    if (btnCleaveFiber) btnCleaveFiber.disabled = false;

    if (window.showCenterCalmAlert) {
      window.showCenterCalmAlert('BUFFER STRIPPED', 'Orange protective jacket peeled back. Pure silica glass core exposed.', '✂️');
    }
    this.updateInstructions();
  }

  cleaveFiber() {
    if (!this.n02.fiberStripped || this.n02.fiberCleaved) return;
    this.n02.fiberCleaved = true;
    this.playBeep(2100, 0.08, 'triangle');

    const btnCleaveFiber = document.getElementById('btnCleaveFiber');
    const btnSeatVGroove = document.getElementById('btnSeatVGroove');
    if (btnCleaveFiber) {
      btnCleaveFiber.disabled = true;
      btnCleaveFiber.textContent = '90° FLAT CLEAVED ✓';
    }
    if (btnSeatVGroove) btnSeatVGroove.disabled = false;

    if (window.showCenterCalmAlert) {
      window.showCenterCalmAlert('FIBER CLEAVED', 'Diamond blade snapped mirror-smooth 90° face on optical glass.', '💎');
    }
    this.updateInstructions();
  }

  placeFiberInVGrooves() {
    if (!this.n02.fiberCleaved || this.n02.fiberInVGrooves) return;
    this.n02.fiberInVGrooves = true;
    this.playTorqueClick();

    const btnSeatVGroove = document.getElementById('btnSeatVGroove');
    const groupMicroAlign = document.getElementById('groupMicroAlign');
    if (btnSeatVGroove) {
      btnSeatVGroove.disabled = true;
      btnSeatVGroove.textContent = 'SEATED IN V-GROOVES ✓';
    }
    if (groupMicroAlign) groupMicroAlign.classList.remove('hidden');

    if (window.showCenterCalmAlert) {
      window.showCenterCalmAlert('V-GROOVE SEATED', 'Fiber ends clamped in fusion splicer. Use D-Pad arrows to align cores.', '🔬');
    }
    this.updateInstructions();
  }

  adjustMicroCore(dx, dy) {
    if (this.n02.arcDischarged) return;
    this.n02.microX += dx;
    this.n02.microY += dy;
    this.playBeep(1400, 0.04);

    this.n02.microAligned = (Math.abs(this.n02.microX) <= 3 && Math.abs(this.n02.microY) <= 3);
    const btnFuseArc = document.getElementById('btnFuseArc');
    if (btnFuseArc) {
      btnFuseArc.disabled = !this.n02.microAligned || this.n02.arcDischarged;
    }
  }

  dischargeArc() {
    if (!this.n02.microAligned || this.n02.arcDischarged) return;
    this.n02.arcDischarged = true;
    this.playArcDischarge();

    const btnFuseArc = document.getElementById('btnFuseArc');
    if (btnFuseArc) {
      btnFuseArc.disabled = true;
      btnFuseArc.textContent = 'FIBER CORE WELDED ✓';
      btnFuseArc.classList.add('nominal');
    }

    if (this.models.fusedJoint) this.models.fusedJoint.visible = true;

    const groupOvenShrink = document.getElementById('groupOvenShrink');
    if (groupOvenShrink) groupOvenShrink.classList.remove('hidden');

    if (window.showCenterCalmAlert) {
      window.showCenterCalmAlert('FUSION ARC DISCHARGE', 'Electric arc flash welded silica cores! Joint optical attenuation < 0.02 dB.', '⚡');
    }
    this.updateInstructions();
  }

  applyThermalSleeve() {
    if (!this.n02.arcDischarged || this.n02.sleeveApplied) return;
    this.n02.sleeveApplied = true;
    this.playTorqueClick();

    const btnSlideSleeve = document.getElementById('btnSlideSleeve');
    const btnBakeOven = document.getElementById('btnBakeOven');
    if (btnSlideSleeve) {
      btnSlideSleeve.disabled = true;
      btnSlideSleeve.textContent = 'SLEEVE POSITIONED ✓';
    }
    if (this.models.sleeveMesh) this.models.sleeveMesh.visible = true;
    if (btnBakeOven) btnBakeOven.disabled = false;

    if (window.showCenterCalmAlert) {
      window.showCenterCalmAlert('SLEEVE POSITIONED', 'Thermal protection tube positioned over weld. Click Bake in Oven.', '🛡️');
    }
    this.updateInstructions();
  }

  startOvenBake() {
    if (!this.n02.sleeveApplied || this.n02.ovenTimerRunning || this.n02.ovenComplete) return;
    this.startOvenTimer();
  }

  bindOverlayEvents() {
    // --- Subtask 01 Controls ---
    const btnWrenchLoosen = document.getElementById('btnWrenchLoosen');
    const btnWrenchTorque = document.getElementById('btnWrenchTorque');

    if (btnWrenchLoosen && btnWrenchTorque) {
      btnWrenchLoosen.addEventListener('click', () => {
        this.n01.wrenchMode = 'loosen';
        btnWrenchLoosen.classList.add('active');
        btnWrenchTorque.classList.remove('active');
        this.playBeep(1200, 0.08);
        this.updateInstructions();
      });

      btnWrenchTorque.addEventListener('click', () => {
        this.n01.wrenchMode = 'torque';
        btnWrenchTorque.classList.add('active');
        btnWrenchLoosen.classList.remove('active');
        this.playBeep(1600, 0.08);
        this.updateInstructions();
      });
    }

    const sliderPitch = document.getElementById('sliderPitch');
    const sliderYaw = document.getElementById('sliderYaw');
    const txtPitchVal = document.getElementById('txtPitchVal');
    const txtYawVal = document.getElementById('txtYawVal');

    if (sliderPitch && sliderYaw) {
      const onGimbalChange = () => {
        this.n01.pitchAngle = parseFloat(sliderPitch.value);
        this.n01.yawAngle = parseFloat(sliderYaw.value);
        if (txtPitchVal) txtPitchVal.textContent = `${this.n01.pitchAngle > 0 ? '+' : ''}${this.n01.pitchAngle.toFixed(1)}°`;
        if (txtYawVal) txtYawVal.textContent = `${this.n01.yawAngle > 0 ? '+' : ''}${this.n01.yawAngle.toFixed(1)}°`;

        this.updateGimbalRotation();
      };
      sliderPitch.addEventListener('input', onGimbalChange);
      sliderYaw.addEventListener('input', onGimbalChange);
    }

    const sliderPhase = document.getElementById('sliderPhase');
    const txtPhaseVal = document.getElementById('txtPhaseVal');
    const btnLockPhase = document.getElementById('btnLockPhase');

    if (sliderPhase) {
      sliderPhase.addEventListener('input', () => {
        this.n01.phaseAngle = parseFloat(sliderPhase.value);
        if (txtPhaseVal) txtPhaseVal.textContent = `${this.n01.phaseAngle.toFixed(0)}°`;

        const canLock = Math.abs(this.n01.phaseAngle) <= 6 || Math.abs(this.n01.phaseAngle - 360) <= 6;
        if (btnLockPhase) btnLockPhase.disabled = !canLock;
      });
    }

    if (btnLockPhase) {
      btnLockPhase.addEventListener('click', () => {
        this.n01.phaseAngle = 0;
        this.n01.phaseLocked = true;
        this.n01.isComplete = true;
        this.playBeep(2525, 0.25); // NASA Quindar carrier lock
        if (btnLockPhase) {
          btnLockPhase.disabled = true;
          btnLockPhase.textContent = 'CARRIER LOCKED ✓';
          btnLockPhase.classList.add('nominal');
        }
        this.updateInstructions();
        if (typeof this.onCompleteTask01 === 'function') {
          this.onCompleteTask01();
        }
      });
    }

    // --- Subtask 02 Controls ---
    const btnStripFiber = document.getElementById('btnStripFiber');
    const btnCleaveFiber = document.getElementById('btnCleaveFiber');
    const btnSeatVGroove = document.getElementById('btnSeatVGroove');

    if (btnStripFiber) {
      btnStripFiber.addEventListener('click', () => {
        this.n02.fiberStripped = true;
        this.playTorqueClick();
        btnStripFiber.disabled = true;
        btnStripFiber.textContent = 'BUFFER STRIPPED ✓';
        if (btnCleaveFiber) btnCleaveFiber.disabled = false;
        this.updateInstructions();
      });
    }

    if (btnCleaveFiber) {
      btnCleaveFiber.addEventListener('click', () => {
        this.n02.fiberCleaved = true;
        this.playBeep(2100, 0.08, 'triangle');
        btnCleaveFiber.disabled = true;
        btnCleaveFiber.textContent = '90° FLAT CLEAVED ✓';
        if (btnSeatVGroove) btnSeatVGroove.disabled = false;
        this.updateInstructions();
      });
    }

    if (btnSeatVGroove) {
      btnSeatVGroove.addEventListener('click', () => {
        this.n02.fiberInVGrooves = true;
        this.playTorqueClick();
        btnSeatVGroove.disabled = true;
        btnSeatVGroove.textContent = 'SEATED IN V-GROOVES ✓';

        const groupMicroAlign = document.getElementById('groupMicroAlign');
        if (groupMicroAlign) groupMicroAlign.classList.remove('hidden');
        this.updateInstructions();
      });
    }

    // Microscopic D-Pad alignment
    const dpadUp = document.getElementById('dpadUp');
    const dpadDown = document.getElementById('dpadDown');
    const dpadLeft = document.getElementById('dpadLeft');
    const dpadRight = document.getElementById('dpadRight');
    const btnFuseArc = document.getElementById('btnFuseArc');

    const checkMicroAlignment = () => {
      this.n02.microAligned = (Math.abs(this.n02.microX) <= 3 && Math.abs(this.n02.microY) <= 3);
      if (btnFuseArc) btnFuseArc.disabled = !this.n02.microAligned || this.n02.arcDischarged;
    };

    if (dpadUp) dpadUp.addEventListener('click', () => { this.n02.microY -= 2; this.playBeep(1400, 0.04); checkMicroAlignment(); });
    if (dpadDown) dpadDown.addEventListener('click', () => { this.n02.microY += 2; this.playBeep(1400, 0.04); checkMicroAlignment(); });
    if (dpadLeft) dpadLeft.addEventListener('click', () => { this.n02.microX -= 2; this.playBeep(1400, 0.04); checkMicroAlignment(); });
    if (dpadRight) dpadRight.addEventListener('click', () => { this.n02.microX += 2; this.playBeep(1400, 0.04); checkMicroAlignment(); });

    if (btnFuseArc) {
      btnFuseArc.addEventListener('click', () => {
        this.n02.arcDischarged = true;
        this.playArcDischarge();
        btnFuseArc.disabled = true;
        btnFuseArc.textContent = 'FIBER CORE WELDED ✓';
        btnFuseArc.classList.add('nominal');

        if (this.models.fusedJoint) this.models.fusedJoint.visible = true;

        const groupOvenShrink = document.getElementById('groupOvenShrink');
        if (groupOvenShrink) groupOvenShrink.classList.remove('hidden');
        this.updateInstructions();
      });
    }

    const btnSlideSleeve = document.getElementById('btnSlideSleeve');
    const btnBakeOven = document.getElementById('btnBakeOven');

    if (btnSlideSleeve) {
      btnSlideSleeve.addEventListener('click', () => {
        this.n02.sleeveApplied = true;
        this.playTorqueClick();
        btnSlideSleeve.disabled = true;
        btnSlideSleeve.textContent = 'SLEEVE POSITIONED ✓';
        if (this.models.sleeveMesh) this.models.sleeveMesh.visible = true;
        if (btnBakeOven) btnBakeOven.disabled = false;
        this.updateInstructions();
      });
    }

    if (btnBakeOven) {
      btnBakeOven.addEventListener('click', () => {
        this.startOvenTimer();
      });
    }
  }

  startOvenTimer() {
    const btnBakeOven = document.getElementById('btnBakeOven');
    if (this.n02.ovenTimerRunning || this.n02.ovenComplete) return;

    this.n02.ovenTimerRunning = true;
    if (btnBakeOven) btnBakeOven.disabled = true;

    if (this.models.ovenLed) {
      this.models.ovenLed.material.emissive.setHex(0xf59e0b);
      this.models.ovenLed.material.emissiveIntensity = 1.0;
    }

    let timeLeft = 3;
    const interval = setInterval(() => {
      timeLeft--;
      if (btnBakeOven) btnBakeOven.textContent = `BAKING IN OVEN (${timeLeft}s)...`;
      this.playBeep(980, 0.08);

      if (timeLeft <= 0) {
        clearInterval(interval);
        this.n02.ovenTimerRunning = false;
        this.n02.ovenComplete = true;
        this.n02.isComplete = true;

        this.playOvenHiss();
        if (this.models.ovenLed) {
          this.models.ovenLed.material.emissive.setHex(0x10b981);
          this.models.ovenLed.material.emissiveIntensity = 0.8;
        }

        if (btnBakeOven) {
          btnBakeOven.textContent = 'BAKED & INSPECTED ✓';
          btnBakeOven.classList.add('nominal');
        }

        this.updateInstructions();
        if (typeof this.onCompleteTask02 === 'function') {
          this.onCompleteTask02();
        }
      }
    }, 1000);
  }

  updateGimbalRotation() {
    if (!this.models.gimbalHead) return;
    const pitchRad = (this.n01.pitchAngle * Math.PI) / 180;
    const yawRad = (this.n01.yawAngle * Math.PI) / 180;

    this.models.gimbalHead.rotation.x = pitchRad;
    this.models.gimbalHead.rotation.y = yawRad;

    // Laser dot position on target grid
    if (this.models.laserDot) {
      const offsetX = (this.n01.yawAngle / 30) * 0.38;
      const offsetY = -(this.n01.pitchAngle / 30) * 0.38;
      this.models.laserDot.position.x = -0.35 + offsetX;
      this.models.laserDot.position.y = 0.48 + offsetY;
    }

    // Check if within crosshair tolerance
    const aligned = Math.abs(this.n01.pitchAngle) <= 0.6 && Math.abs(this.n01.yawAngle) <= 0.6;
    if (aligned && !this.n01.gimbalAligned) {
      this.n01.gimbalAligned = true;
      this.playBeep(2475, 0.2); // NASA Quindar confirmation
      if (this.models.laserDot) this.models.laserDot.material.color.setHex(0x10b981);

      const groupPhaseDial = document.getElementById('groupPhaseDial');
      if (groupPhaseDial) groupPhaseDial.classList.remove('hidden');
      this.updateInstructions();
    } else if (!aligned && this.n01.gimbalAligned) {
      this.n01.gimbalAligned = false;
      if (this.models.laserDot) this.models.laserDot.material.color.setHex(0xff0000);
    }
  }

  updateInstructions() {
    let msg = '';
    let stepTitle = '';
    let stepDesc = '';
    let toolIndex = 1;

    if (this.activeTask === 'subtask01') {
      stepTitle = 'ID: [SUB-TSK-N-01] HGA TRANSCEIVER & GIMBAL REALIGNMENT';
      if (!this.n01.oldCouplerLoosened) {
        msg = 'EQUIP RF TORQUE WRENCH & CLICK SILVER COUPLER TO LOOSEN';
        stepDesc = 'STEP 1A: Disconnect Cracked Coupler. Select Pneumatic RF Torque Wrench in [LOOSEN] mode and click the silver coaxial coupler on the dish base.';
        toolIndex = 1;
      } else if (!this.n01.oldCouplerExtracted) {
        msg = 'CLICK LOOSENED SILVER COUPLER TO EXTRACT FROM BASE SOCKET';
        stepDesc = 'STEP 1B: Extract Damaged Coupler. Click the loosened silver coupler to remove it from the antenna socket.';
        toolIndex = 1;
      } else if (!this.n01.newCouplerSeated) {
        msg = 'CLICK REPLACEMENT GOLD RF COUPLER TO SEAT INTO SOCKET';
        stepDesc = 'STEP 1C: Seat Waveguide. Click the gold-plated RF Waveguide Coupler to align and slide it into the dish socket.';
        toolIndex = 4;
      } else if (!this.n01.newCouplerTorqued) {
        msg = 'SWITCH WRENCH TO [TORQUE] & CLICK GOLD COUPLER TO TORQUE TO 12 N·m';
        stepDesc = 'STEP 1D: Torque to Specification. Toggle wrench to [TORQUE 12 N·m] and click the gold coupler until confirmation beep.';
        toolIndex = 1;
      } else if (!this.n01.laserSightMounted) {
        msg = 'CLICK FEED HORN TIP TO MOUNT RUBY LASER ALIGNMENT SIGHT';
        stepDesc = 'STEP 2A: Mount Laser Sight. Click the center feed horn tip to snap the ruby laser alignment fixture into place.';
        toolIndex = 2;
      } else if (!this.n01.gimbalAligned) {
        msg = 'ADJUST PITCH & YAW CONTROLS TO CENTER RED LASER IN CROSSHAIRS';
        stepDesc = 'STEP 2B: Gimbal Coarse Alignment. Drag Pitch and Yaw slider controls until the red laser dot centers on the cleanroom target grid (±0.5°).';
        toolIndex = 2;
      } else if (!this.n01.phaseLocked) {
        msg = 'TURN PHASE Δφ DIAL UNTIL CARRIER DOTS MERGE, THEN CLICK [CARRIER LOCK]';
        stepDesc = 'STEP 3: Vector Phase Synchronization. Turn the Phase Δφ dial on the radar station until Hubble and TDRSS signal dots merge, then click [CARRIER LOCK].';
        toolIndex = 3;
      } else {
        msg = 'SUBTASK N-01 COMPLETE! KU-BAND TDRSS DOWNLINK CARRIER LOCKED';
        stepDesc = 'TASK COMPLETE: High-Gain Antenna realigned! Switch to [SUB-TSK-N-02] tab at top for fiber repair.';
      }
    } else {
      stepTitle = 'ID: [SUB-TSK-N-02] SI-C&DH FIBER-OPTIC BUS REPAIR';
      if (!this.n02.fiberStripped) {
        msg = 'CLICK [STRIP BUFFER JACKET] TO EXPOSE OPTICAL SILICA CORE';
        stepDesc = 'STEP 1A: Precision Stripping. Click [STRIP BUFFER JACKET] to peel back the orange protective jacket.';
        toolIndex = 3;
      } else if (!this.n02.fiberCleaved) {
        msg = 'CLICK [CLEAVE 90° FLAT CUT] TO PRODUCE OPTICAL MIRROR FACE';
        stepDesc = 'STEP 1B: Precision Cleaving. Click [CLEAVE 90° FLAT CUT] to snap the glass fiber with an optical mirror finish.';
        toolIndex = 3;
      } else if (!this.n02.fiberInVGrooves) {
        msg = 'CLICK [PLACE IN V-GROOVES] TO CLAMP FIBER IN FUSION SPLICER';
        stepDesc = 'STEP 2A: V-Groove Seating. Click [PLACE IN V-GROOVES] to clamp both prepared fiber ends into the automated splicer.';
        toolIndex = 5;
      } else if (!this.n02.microAligned) {
        msg = 'USE D-PAD ARROWS TO ALIGN X & Y CORES WITHIN ±3µm ON LCD';
        stepDesc = 'STEP 2B: Microscopic Alignment. Use the on-screen D-Pad arrows to align the X and Y core axes within ±3µm tolerance.';
        toolIndex = 5;
      } else if (!this.n02.arcDischarged) {
        msg = 'CLICK [DISCHARGE ELECTRIC ARC] TO FUSE GLASS CORES TOGETHER';
        stepDesc = 'STEP 2C: Fusion Welding. Click [DISCHARGE ELECTRIC ARC] to fire high-voltage arc and weld the silica cores.';
        toolIndex = 5;
      } else if (!this.n02.sleeveApplied) {
        msg = 'CLICK [APPLY THERMAL SLEEVE] OVER WELDED JOINT';
        stepDesc = 'STEP 3A: Protective Sleeve. Click [APPLY THERMAL SLEEVE] to slide the steel-reinforced heat-shrink tube over the splice.';
        toolIndex = 5;
      } else if (!this.n02.ovenComplete) {
        msg = 'CLICK [BAKE 3S IN HEATING OVEN] TO SHRINK-WRAP JOINT';
        stepDesc = 'STEP 3B: Thermal Oven Bake. Click [BAKE 3S IN HEATING OVEN] to shrink and seal the joint. Wait for cooling hiss.';
        toolIndex = 5;
      } else {
        msg = 'NETWORK DEPARTMENT 100% OPERATIONAL! TELEMETRY READY FOR CLEANROOM';
        stepDesc = 'TASK COMPLETE: SI-C&DH fiber data bus repaired! Attenuation loss < 0.02 dB. Mission certified!';
      }
    }

    const banner = document.getElementById('wbNetPromptText');
    if (banner) banner.textContent = msg;

    const tEl = document.getElementById('wbNetTargetId');
    if (tEl && stepTitle) tEl.textContent = stepTitle;

    const dEl = document.getElementById('wbNetTaskDesc');
    if (dEl && stepDesc) dEl.textContent = stepDesc;

    // Legacy fallbacks
    const badge = document.getElementById('netTicketBadge');
    if (badge && stepTitle) badge.textContent = stepTitle;
    const title = document.getElementById('netTicketTitle');
    if (title && stepTitle) title.textContent = stepTitle;
    const inst = document.getElementById('netTicketInstructions');
    if (inst && stepDesc) inst.textContent = stepDesc;

    // Highlight active footer tool tag
    const modal = document.getElementById('modalNetworkWorkbench');
    if (modal) {
      const tags = modal.querySelectorAll('.wb-req-tags .req-tag, .wb-figma-tools .wb-figma-tag');
      tags.forEach((tag, idx) => {
        tag.classList.toggle('task-selected-glow', idx === (toolIndex - 1));
      });
    }

    // Sync in-canvas controls
    this.updateNetToolShelf();
  }

  // -------------------------------------------------------------------------
  // INTERACTIVE 3D RAYCASTING
  // -------------------------------------------------------------------------
  setupFooterToolListeners() {
    const modal = document.getElementById('modalNetworkWorkbench');
    if (!modal) return;

    const tags = modal.querySelectorAll('.wb-figma-tools .wb-figma-tag');
    tags.forEach((tag, idx) => {
      tag.style.cursor = 'pointer';
      tag.addEventListener('click', (e) => {
        e.stopPropagation();
        tags.forEach(t => t.classList.remove('task-selected-glow'));
        tag.classList.add('task-selected-glow');

        const text = tag.textContent.trim().toUpperCase();
        if (text.includes('WRENCH') || text.includes('[1]')) {
          if (!this.n01.oldCouplerLoosened) this.handleSilverCouplerClick();
          else if (!this.n01.newCouplerTorqued && this.n01.newCouplerSeated) this.handleGoldCouplerClick();
        } else if (text.includes('LASER') || text.includes('[2]')) {
          if (!this.n01.laserSightMounted) this.handleFeedHornClick();
        } else if (text.includes('TRACKING') || text.includes('[3]')) {
          this.tunePhaseAngle(15);
        } else if (text.includes('STRIPPER') || text.includes('[4]')) {
          if (!this.n02.fiberStripped) this.stripFiber();
          else if (!this.n02.fiberCleaved) this.cleaveFiber();
        } else if (text.includes('SPLICER') || text.includes('[5]')) {
          if (!this.n02.fiberInVGrooves) this.placeFiberInVGrooves();
          else if (!this.n02.arcDischarged) this.dischargeArc();
        } else if (text.includes('RF COUPLER')) {
          if (!this.n01.newCouplerSeated && this.n01.oldCouplerExtracted) this.handleGoldCouplerClick();
        } else if (text.includes('SLEEVE')) {
          if (!this.n02.sleeveApplied) this.applyThermalSleeve();
          else if (!this.n02.ovenComplete) this.startOvenBake();
        }
      });
    });
  }

    // -------------------------------------------------------------------------
  // IN-CANVAS RIGHT-SIDE TOOL SHELF FOR NETWORK WORKBENCH
  // -------------------------------------------------------------------------
  createNetToolShelf() {
    this.netToolShelf = document.createElement('div');
    this.netToolShelf.className = 'wb-figma-tool-shelf';
    this.netToolShelf.id = 'wbNetToolShelf';
    this.netToolShelf.innerHTML = `
      <div class="wb-figma-tool-card" id="cardToolWrench" title="RF Pneumatic Torque Wrench">
        <div class="tool-img-box"><img src="assets/images/tool_rf_wrench.svg" alt="RF Wrench"></div>
        <span class="tool-name-label">RF WRENCH</span>
      </div>
      <div class="wb-figma-tool-card" id="cardToolLaser" title="Ruby Laser Alignment Sight">
        <div class="tool-img-box"><img src="assets/images/tool_laser_sight.svg" alt="Laser Sight"></div>
        <span class="tool-name-label">LASER SIGHT</span>
      </div>
      <div class="wb-figma-tool-card" id="cardToolStripper" title="Fiber Stripper & Cleaver">
        <div class="tool-img-box"><img src="assets/images/tool_fiber_stripper.svg" alt="Stripper"></div>
        <span class="tool-name-label">FIBER TOOL</span>
      </div>
      <div class="wb-figma-tool-card" id="cardToolCoupler" title="Gold RF Waveguide Coupler">
        <div class="tool-img-box"><img src="assets/images/part_coupler.svg" alt="Coupler"></div>
        <span class="tool-name-label">RF COUPLER</span>
      </div>
      <div class="wb-figma-tool-card" id="cardToolSplicer" title="Fusion Splicer Module">
        <div class="tool-img-box"><img src="assets/images/part_splice_module.svg" alt="Splicer"></div>
        <span class="tool-name-label">SPLICER</span>
      </div>
    `;
    this.container.appendChild(this.netToolShelf);

    const cardWrench = this.netToolShelf.querySelector('#cardToolWrench');
    const cardLaser = this.netToolShelf.querySelector('#cardToolLaser');
    const cardStripper = this.netToolShelf.querySelector('#cardToolStripper');
    const cardCoupler = this.netToolShelf.querySelector('#cardToolCoupler');
    const cardSplicer = this.netToolShelf.querySelector('#cardToolSplicer');

    if (cardWrench) cardWrench.onclick = () => {
      if (!this.n01.oldCouplerLoosened || !this.n01.oldCouplerExtracted) this.handleSilverCouplerClick();
      else if (this.n01.newCouplerSeated && !this.n01.newCouplerTorqued) this.handleGoldCouplerClick();
    };
    if (cardLaser) cardLaser.onclick = () => {
      if (!this.n01.laserSightMounted) this.handleFeedHornClick();
    };
    if (cardStripper) cardStripper.onclick = () => {
      if (!this.n02.fiberStripped) this.stripFiber();
      else if (!this.n02.fiberCleaved) this.cleaveFiber();
    };
    if (cardCoupler) cardCoupler.onclick = () => {
      if (!this.n01.newCouplerSeated && this.n01.oldCouplerExtracted) this.handleGoldCouplerClick();
    };
    if (cardSplicer) cardSplicer.onclick = () => {
      if (!this.n02.fiberInVGrooves) this.placeFiberInVGrooves();
      else if (!this.n02.arcDischarged) this.dischargeArc();
      else if (!this.n02.sleeveApplied) this.applyThermalSleeve();
      else if (!this.n02.ovenComplete) this.startOvenBake();
    };
  }

  updateNetToolShelf() {
    if (!this.netToolShelf) return;
    const cards = this.netToolShelf.querySelectorAll('.wb-figma-tool-card');
    cards.forEach(c => c.classList.remove('task-selected-glow'));

    if (this.activeTask === 'subtask01') {
      if (!this.n01.oldCouplerLoosened || !this.n01.oldCouplerExtracted) {
        const c = this.netToolShelf.querySelector('#cardToolWrench');
        if (c) c.classList.add('task-selected-glow');
      } else if (!this.n01.newCouplerSeated) {
        const c = this.netToolShelf.querySelector('#cardToolCoupler');
        if (c) c.classList.add('task-selected-glow');
      } else if (!this.n01.newCouplerTorqued) {
        const c = this.netToolShelf.querySelector('#cardToolWrench');
        if (c) c.classList.add('task-selected-glow');
      } else if (!this.n01.laserSightMounted) {
        const c = this.netToolShelf.querySelector('#cardToolLaser');
        if (c) c.classList.add('task-selected-glow');
      }
    } else if (this.activeTask === 'subtask02') {
      if (!this.n02.fiberStripped || !this.n02.fiberCleaved) {
        const c = this.netToolShelf.querySelector('#cardToolStripper');
        if (c) c.classList.add('task-selected-glow');
      } else if (!this.n02.ovenComplete) {
        const c = this.netToolShelf.querySelector('#cardToolSplicer');
        if (c) c.classList.add('task-selected-glow');
      }
    }
  }

setupEvents() {
    this.container.addEventListener('pointerdown', (e) => {
      this.onPointerDown(e);
    });

    this.onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Digit1' || e.key === '1') {
        e.preventDefault();
        if (this.activeTask === 'subtask01') {
          if (!this.n01.oldCouplerLoosened) this.handleSilverCouplerClick();
          else if (!this.n01.oldCouplerExtracted) this.handleSilverCouplerClick();
          else if (!this.n01.newCouplerTorqued && this.n01.newCouplerSeated) this.handleGoldCouplerClick();
        }
      } else if (e.code === 'Digit2' || e.key === '2') {
        e.preventDefault();
        if (this.activeTask === 'subtask01') {
          if (!this.n01.laserSightMounted) this.handleFeedHornClick();
        }
      } else if (e.code === 'Digit3' || e.key === '3') {
        e.preventDefault();
        if (this.activeTask === 'subtask01') {
          this.tunePhaseAngle(15);
        }
      } else if (e.code === 'Digit4' || e.key === '4') {
        e.preventDefault();
        if (this.activeTask === 'subtask02') {
          if (!this.n02.fiberStripped) this.stripFiber();
          else if (!this.n02.fiberCleaved) this.cleaveFiber();
        }
      } else if (e.code === 'Digit5' || e.key === '5') {
        e.preventDefault();
        if (this.activeTask === 'subtask02') {
          if (!this.n02.fiberInVGrooves) this.placeFiberInVGrooves();
        }
      } else if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        if (this.activeTask === 'subtask01') {
          if (!this.n01.newCouplerSeated && this.n01.oldCouplerExtracted) {
            this.handleGoldCouplerClick();
          } else if (this.n01.gimbalAligned && !this.n01.phaseLocked) {
            this.lockCarrierPhase();
          }
        } else if (this.activeTask === 'subtask02') {
          if (this.n02.microAligned && !this.n02.arcDischarged) {
            this.dischargeArc();
          } else if (this.n02.arcDischarged && !this.n02.sleeveApplied) {
            this.applyThermalSleeve();
          } else if (this.n02.sleeveApplied && !this.n02.ovenComplete) {
            this.startOvenBake();
          }
        }
      }
    };
    window.addEventListener('keydown', this.onKeyDown);

    window.addEventListener('resize', () => {
      this.resize();
    });

    this.setupFooterToolListeners();
  }

  onPointerDown(e) {
    if (!this.renderer || !this.camera) return;
    if (e.target && e.target.closest && e.target.closest('.wb-net-controls-panel')) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.interactiveObjects, true);

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      const id = hit.userData?.id;

      if (id === 'oldCoupler') {
        this.handleSilverCouplerClick();
      } else if (id === 'newCoupler') {
        this.handleGoldCouplerClick();
      } else if (id === 'hornTip') {
        this.handleFeedHornClick();
      }
    }
  }

  // -------------------------------------------------------------------------
  // TASK SWITCHING
  // -------------------------------------------------------------------------
  setTaskView(taskKey) {
    this.activeTask = taskKey;
    if (this.models.hgaGroup) {
      this.models.hgaGroup.visible = (taskKey === 'subtask01');
    }
    if (this.models.fiberGroup) {
      this.models.fiberGroup.visible = (taskKey === 'subtask02');
    }

    const n01Controls = document.getElementById('wbNetControlsN01');
    const n02Controls = document.getElementById('wbNetControlsN02');

    if (n01Controls && n02Controls) {
      if (taskKey === 'subtask01') {
        n01Controls.classList.remove('hidden');
        n02Controls.classList.add('hidden');
      } else {
        n01Controls.classList.add('hidden');
        n02Controls.classList.remove('hidden');
      }
    }

    this.updateInstructions();
  }

  // -------------------------------------------------------------------------
  // RENDER LOOP & CLEANUP
  // -------------------------------------------------------------------------
    // -------------------------------------------------------------------------
  // STEP TARGET HIGHLIGHTER BEACON (Pulsing Arrow & Ring on Active Component)
  // -------------------------------------------------------------------------
  createStepTargetBeacon() {
    this.beaconGroup = new THREE.Group();

    // Ground ring
    const ringGeo = new THREE.RingGeometry(0.12, 0.18, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    this.beaconRing = new THREE.Mesh(ringGeo, ringMat);
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconGroup.add(this.beaconRing);

    // Hovering arrow
    const arrowGeo = new THREE.ConeGeometry(0.065, 0.16, 16);
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.95
    });
    this.beaconArrow = new THREE.Mesh(arrowGeo, arrowMat);
    this.beaconArrow.rotation.x = Math.PI; // point down
    this.beaconArrow.position.y = 0.32;
    this.beaconGroup.add(this.beaconArrow);

    this.scene.add(this.beaconGroup);
  }

  updateStepTargetBeacon(time) {
    if (!this.beaconGroup) return;

    let targetPos = null;
    let beaconColor = 0x00f0ff;

    if (this.activeTask === 'subtask01') {
      if (!this.n01.oldCouplerLoosened || !this.n01.oldCouplerExtracted) {
        // Coupler on HGA dish base
        targetPos = new THREE.Vector3(0, 0.45, 0.15);
        beaconColor = 0x38bdf8;
      } else if (!this.n01.newCouplerSeated || !this.n01.newCouplerTorqued) {
        // Replacement coupler socket
        targetPos = new THREE.Vector3(0, 0.45, 0.15);
        beaconColor = 0xfacc15;
      } else if (!this.n01.laserSightMounted) {
        // Feed horn tip
        targetPos = new THREE.Vector3(0, 1.15, 0.35);
        beaconColor = 0xef4444;
      } else if (!this.n01.gimbalAligned) {
        // Gimbal pitch/yaw assembly
        targetPos = new THREE.Vector3(0, 0.65, -0.15);
        beaconColor = 0x10b981;
      } else if (!this.n01.phaseLocked) {
        // Radar display station
        targetPos = new THREE.Vector3(1.8, 0.75, -0.3);
        beaconColor = 0x00f0ff;
      }
    } else if (this.activeTask === 'subtask02') {
      if (!this.n02.fiberStripped || !this.n02.fiberCleaved) {
        targetPos = new THREE.Vector3(-0.6, 0.35, 0.4);
        beaconColor = 0xf59e0b;
      } else if (!this.n02.fiberInVGrooves || !this.n02.microAligned) {
        targetPos = new THREE.Vector3(0, 0.42, 0.1);
        beaconColor = 0x10b981;
      } else if (!this.n02.arcDischarged) {
        targetPos = new THREE.Vector3(0, 0.48, 0.1);
        beaconColor = 0x38bdf8;
      } else if (!this.n02.sleeveApplied || !this.n02.ovenComplete) {
        targetPos = new THREE.Vector3(0.8, 0.38, 0.25);
        beaconColor = 0xfacc15;
      }
    }

    if (targetPos) {
      this.beaconGroup.visible = true;
      this.beaconGroup.position.copy(targetPos);

      const pulse = 1.0 + Math.sin(time * 5.5) * 0.22;
      this.beaconRing.scale.set(pulse, pulse, 1.0);
      this.beaconRing.material.color.setHex(beaconColor);
      this.beaconRing.material.opacity = 0.5 + Math.sin(time * 5.5) * 0.4;

      this.beaconArrow.position.y = 0.28 + Math.sin(time * 6.5) * 0.05;
      this.beaconArrow.material.color.setHex(beaconColor);
    } else {
      this.beaconGroup.visible = false;
    }
  }

animate() {
    this.animId = requestAnimationFrame(() => this.animate());
    const time = performance.now() * 0.001;
    this.updateStepTargetBeacon(time);

    if (this.activeTask === 'subtask01') {
      this.renderRadarScreen();
    } else {
      this.renderMicroscopicScreen();
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  resize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  destroy() {
    if (this.onKeyDown) window.removeEventListener('keydown', this.onKeyDown);
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.remove();
    }
    const overlay = document.getElementById('wbNetOverlay');
    if (overlay) overlay.remove();
  }
}

// Expose class globally
window.NetworkWorkbench3D = NetworkWorkbench3D;
