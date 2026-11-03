/**
 * Horizon-X: NASA Space Mission Design Game
 * Phase 02: Hubble Space Telescope Subsystem Assembly & Integration Facility
 * 
 * STRICT COMPLIANCE WITH FIGMA NODE 427:2 (Exact 1:1 Pixel Match)
 * - Top Bar 98px: "Assembly" | "Hubble  Space telescope" | Restart | Close
 * - Subheader 58px: "Department Name" | "Launch"
 * - Main 2-Col Layout:
 *   - Left Box: "Hubble telescope 3d view & examie" (3D Interactive Orbit)
 *   - Right Box: Stacked Cards:
 *     - "Task _01 Part of WORKBECH" + [Assemble] Button
 *     - "Task _02 Part of WORKBECH" + [Assemble] Button
 * - Bottom Bar 65px: MASS -- | Power -- | Data & Transmission rate -- | Expenditure --
 * 
 * Complies with AGENTS.md:
 * - Rule 1: window.Assembly3D = Assembly3D
 * - Rule 5: Department & State Isolation
 */

class Assembly3D {
  constructor(options = {}) {
    this.container = options.container || document.getElementById('modalHubbleAssembly');
    this.telescopeCanvas = document.getElementById('assemblyTelescopeCanvas');
    this.part1Canvas = document.getElementById('assemblyPart1Canvas');
    this.part2Canvas = document.getElementById('assemblyPart2Canvas');

    this.currentDept = 'mech'; // 'mech' | 'elec' | 'net'
    this.assembledStages = {
      mech_task1: false,
      mech_task2: false,
      elec_task1: false,
      elec_task2: false,
      net_task1: false,
      net_task2: false
    };

    // 3D Scenes
    this.sceneHubble = null;
    this.cameraHubble = null;
    this.rendererHubble = null;
    this.hubbleModel = null;
    this.installedMeshes = {};

    this.scenePart1 = null;
    this.cameraPart1 = null;
    this.rendererPart1 = null;
    this.meshPart1 = null;

    this.scenePart2 = null;
    this.cameraPart2 = null;
    this.rendererPart2 = null;
    this.meshPart2 = null;

    this.animId = null;
    this.isDraggingHubble = false;
    this.prevMouseHubble = { x: 0, y: 0 };
    this.hubbleRotVelocity = { x: 0, y: 0 };
    this.hubbleZoom = 5.2;

    this.init();
  }

  init() {
    this.setupHubbleViewport();
    this.setupPart1Viewport();
    this.setupPart2Viewport();
    this.bindEvents();
    this.updateTelemetryUI();
  }

  // --- 1. LEFT VIEWPORT: 3D HUBBLE TELESCOPE ---
  setupHubbleViewport() {
    if (!this.telescopeCanvas) return;
    const w = this.telescopeCanvas.clientWidth || 799;
    const h = this.telescopeCanvas.clientHeight || 694;

    this.sceneHubble = new THREE.Scene();
    this.sceneHubble.background = new THREE.Color(0x010006);

    this.cameraHubble = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this.cameraHubble.position.set(0, 0.6, this.hubbleZoom);

    this.rendererHubble = new THREE.WebGLRenderer({
      canvas: this.telescopeCanvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.rendererHubble.setSize(w, h);
    this.rendererHubble.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Space & cleanroom lighting
    const amb = new THREE.AmbientLight(0xffffff, 0.85);
    this.sceneHubble.add(amb);
    const dir1 = new THREE.DirectionalLight(0x93c5fd, 1.4);
    dir1.position.set(6, 8, 8);
    this.sceneHubble.add(dir1);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-6, -4, -6);
    this.sceneHubble.add(rim);

    // Subtle Aerospace Metrology Grid
    const grid = new THREE.GridHelper(10, 20, 0x1e3a8a, 0x0f172a);
    grid.position.y = -1.8;
    this.sceneHubble.add(grid);

    this.loadHubbleModel();
  }

  loadHubbleModel() {
    const onModelSuccess = (gltf) => {
      this.hubbleModel = gltf.scene;
      this.hubbleModel.scale.set(0.72, 0.72, 0.72);
      this.hubbleModel.position.set(0, -0.4, 0);
      this.hubbleModel.rotation.set(0.1, -0.6, 0);
      this.sceneHubble.add(this.hubbleModel);
      this.createInstalledPartSlots();
    };

    if (typeof THREE.GLTFLoader !== 'undefined') {
      const loader = new THREE.GLTFLoader();

      // Attempt 1: Parse from embedded Base64 (instant, zero network latency)
      if (window.HUBBLE_GLB_DATA) {
        try {
          const base64Index = window.HUBBLE_GLB_DATA.indexOf(';base64,');
          if (base64Index !== -1) {
            const b64 = window.HUBBLE_GLB_DATA.substring(base64Index + 7);
            const binStr = window.atob(b64);
            const len = binStr.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
            loader.parse(
              bytes.buffer,
              '',
              (gltf) => onModelSuccess(gltf),
              (err) => {
                console.warn('Assembly3D: base64 parse failed, trying network file:', err);
                this.loadHubbleFromFile(loader, onModelSuccess);
              }
            );
            return;
          }
        } catch (e) {
          console.warn('Assembly3D: Base64 decode failed, trying file:', e);
        }
      }

      this.loadHubbleFromFile(loader, onModelSuccess);
    } else {
      this.createProceduralHubble();
    }
  }

  loadHubbleFromFile(loader, onModelSuccess) {
    loader.load(
      '3D-assets/hubble.glb',
      (gltf) => onModelSuccess(gltf),
      undefined,
      (err1) => {
        console.warn('Assembly3D: load hubble.glb failed, trying fallback:', err1);
        loader.load(
          '3D-assets/Hubble%20Space%20Telescope%20(A).glb',
          (gltf2) => onModelSuccess(gltf2),
          undefined,
          (err2) => {
            console.warn('Assembly3D: all glb loads failed, using procedural fallback:', err2);
            this.createProceduralHubble();
          }
        );
      }
    );
  }

  createProceduralHubble() {
    const group = new THREE.Group();
    const foilMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.85, roughness: 0.25 });
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3 });
    const dishMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 });

    // Main Tube
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.4, 32), foilMat);
    group.add(body);

    // Aft Shroud
    const aft = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 1.3, 32), foilMat);
    aft.position.y = -1.3;
    group.add(aft);

    // Solar panels
    const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.0, 0.7), solarMat);
    sp1.position.set(1.65, 0, 0);
    group.add(sp1);
    const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.0, 0.7), solarMat);
    sp2.position.set(-1.65, 0, 0);
    group.add(sp2);

    // Radio dish
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), dishMat);
    dish.position.set(0.9, 1.3, 0.6);
    dish.rotation.x = Math.PI / 3;
    group.add(dish);

    group.position.set(0, -0.3, 0);
    this.hubbleModel = group;
    this.sceneHubble.add(this.hubbleModel);
    this.createInstalledPartSlots();
  }

  createInstalledPartSlots() {
    if (!this.hubbleModel) return;

    // Glowing attachment points that receive assembled parts
    const createSlotMesh = (colorHex, pos, rot) => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.02, 8, 24),
        new THREE.MeshBasicMaterial({ color: colorHex, wireframe: true, transparent: true, opacity: 0.6 })
      );
      ring.name = 'slotRing';
      g.add(ring);
      g.position.copy(pos);
      if (rot) g.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);
      g.visible = true;
      this.hubbleModel.add(g);
      return g;
    };

    this.installedMeshes = {
      mech_task1: createSlotMesh(0x38bdf8, new THREE.Vector3(0, -1.2, 0.88)), // Gyro Bay Aft
      mech_task2: createSlotMesh(0xfbbf24, new THREE.Vector3(1.1, 0, 0), { y: Math.PI / 2 }), // SADM Solar Drive
      elec_task1: createSlotMesh(0x10b981, new THREE.Vector3(-0.85, 0.4, 0), { y: -Math.PI / 2 }), // Avionics DF-224
      elec_task2: createSlotMesh(0xa855f7, new THREE.Vector3(0, 1.4, 0.7)), // FGS Sensor
      net_task1: createSlotMesh(0x06b6d4, new THREE.Vector3(0.9, 1.3, 0.6)), // HGA Dish Gimbal
      net_task2: createSlotMesh(0xec4899, new THREE.Vector3(0, -0.8, -0.88), { y: Math.PI }) // Fiber Bus
    };
  }

  // --- 2. RIGHT VIEWPORTS: TASK 01 & TASK 02 REPAIRED PARTS ---
  setupPart1Viewport() {
    if (!this.part1Canvas) return;
    const w = this.part1Canvas.clientWidth || 496;
    const h = this.part1Canvas.clientHeight || 260;

    this.scenePart1 = new THREE.Scene();
    this.scenePart1.background = new THREE.Color(0x070b14);

    this.cameraPart1 = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    this.cameraPart1.position.set(0, 0.4, 2.2);

    this.rendererPart1 = new THREE.WebGLRenderer({ canvas: this.part1Canvas, antialias: true, alpha: true });
    this.rendererPart1.setSize(w, h);
    this.rendererPart1.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const amb = new THREE.AmbientLight(0xffffff, 0.9);
    this.scenePart1.add(amb);
    const key = new THREE.DirectionalLight(0x38bdf8, 1.4);
    key.position.set(3, 4, 5);
    this.scenePart1.add(key);

    this.loadPartMesh(1, this.currentDept);
  }

  setupPart2Viewport() {
    if (!this.part2Canvas) return;
    const w = this.part2Canvas.clientWidth || 496;
    const h = this.part2Canvas.clientHeight || 260;

    this.scenePart2 = new THREE.Scene();
    this.scenePart2.background = new THREE.Color(0x070b14);

    this.cameraPart2 = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    this.cameraPart2.position.set(0, 0.4, 2.2);

    this.rendererPart2 = new THREE.WebGLRenderer({ canvas: this.part2Canvas, antialias: true, alpha: true });
    this.rendererPart2.setSize(w, h);
    this.rendererPart2.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const amb = new THREE.AmbientLight(0xffffff, 0.9);
    this.scenePart2.add(amb);
    const key = new THREE.DirectionalLight(0xfbbf24, 1.4);
    key.position.set(3, 4, 5);
    this.scenePart2.add(key);

    this.loadPartMesh(2, this.currentDept);
  }

  loadPartMesh(taskIndex, dept) {
    const targetScene = taskIndex === 1 ? this.scenePart1 : this.scenePart2;
    if (!targetScene) return;

    if (taskIndex === 1 && this.meshPart1) {
      targetScene.remove(this.meshPart1);
      this.meshPart1 = null;
    } else if (taskIndex === 2 && this.meshPart2) {
      targetScene.remove(this.meshPart2);
      this.meshPart2 = null;
    }

    const configs = {
      mech: {
        1: { path: '3D-assets/Cover hatch.stl', color: 0x38bdf8, scale: 0.0038, title: 'RSU-02 GYROSCOPE BAY HATCH' },
        2: { path: '3D-assets/Solar panels.stl', color: 0xfbbf24, scale: 0.0035, title: 'SADM SOLAR ARRAY DRIVE' }
      },
      elec: {
        1: { path: '3D-assets/Cover hatch.stl', color: 0x10b981, scale: 0.0036, title: 'DF-224 FLIGHT BOARD & PCB' },
        2: { path: '3D-assets/Solar panels.stl', color: 0xa855f7, scale: 0.0035, title: 'FINE GUIDANCE SENSOR (FGS)' }
      },
      net: {
        1: { path: '3D-assets/Radio dishes.stl', color: 0x06b6d4, scale: 0.0042, title: 'HGA KU-BAND RADIO DISH' },
        2: { path: '3D-assets/Cover hatch.stl', color: 0xec4899, scale: 0.0036, title: 'SI-C&DH FIBER BUS SPLICER' }
      }
    };

    const cfg = configs[dept]?.[taskIndex] || configs.mech[1];

    const onGeoLoaded = (geo) => {
      geo.center();
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        metalness: 0.8,
        roughness: 0.25
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.set(cfg.scale, cfg.scale, cfg.scale);
      targetScene.add(mesh);
      if (taskIndex === 1) this.meshPart1 = mesh;
      else this.meshPart2 = mesh;
    };

    if (typeof THREE.STLLoader !== 'undefined') {
      const loader = new THREE.STLLoader();
      loader.load(
        cfg.path,
        (geo) => onGeoLoaded(geo),
        undefined,
        () => {
          // Fallback geometric mesh
          const fallbackGeo = taskIndex === 1 ? new THREE.CylinderGeometry(0.35, 0.45, 0.6, 16) : new THREE.BoxGeometry(0.65, 0.45, 0.35);
          onGeoLoaded(fallbackGeo);
        }
      );
    } else {
      const fallbackGeo = taskIndex === 1 ? new THREE.CylinderGeometry(0.35, 0.45, 0.6, 16) : new THREE.BoxGeometry(0.65, 0.45, 0.35);
      onGeoLoaded(fallbackGeo);
    }
  }

  // --- 3. EVENT BINDINGS & ORBIT CONTROLS ---
  bindEvents() {
    // Left Canvas Hubble 360° Drag Orbit & Scroll Zoom
    if (this.telescopeCanvas) {
      this.telescopeCanvas.addEventListener('mousedown', (e) => {
        this.isDraggingHubble = true;
        this.prevMouseHubble = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener('mouseup', () => {
        this.isDraggingHubble = false;
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isDraggingHubble || !this.hubbleModel) return;
        const dx = e.clientX - this.prevMouseHubble.x;
        const dy = e.clientY - this.prevMouseHubble.y;
        this.hubbleModel.rotation.y += dx * 0.008;
        this.hubbleModel.rotation.x += dy * 0.008;
        this.hubbleModel.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.hubbleModel.rotation.x));
        this.prevMouseHubble = { x: e.clientX, y: e.clientY };
      });

      this.telescopeCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.hubbleZoom = Math.max(2.8, Math.min(8.0, this.hubbleZoom + e.deltaY * 0.004));
        if (this.cameraHubble) this.cameraHubble.position.z = this.hubbleZoom;
      }, { passive: false });
    }

    // Assemble Buttons
    const btnAssemble1 = document.getElementById('btnAssemblePart1');
    if (btnAssemble1) {
      btnAssemble1.addEventListener('click', () => {
        this.assembleTask(1);
      });
    }

    const btnAssemble2 = document.getElementById('btnAssemblePart2');
    if (btnAssemble2) {
      btnAssemble2.addEventListener('click', () => {
        this.assembleTask(2);
      });
    }

    // Restart Button (Reset camera view)
    const btnRestart = document.getElementById('btnAssemblyRestart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        if (this.hubbleModel) {
          this.hubbleModel.rotation.set(0.1, -0.6, 0);
        }
        this.hubbleZoom = 5.2;
        if (this.cameraHubble) this.cameraHubble.position.set(0, 0.6, 5.2);
        if (window.showToast) window.showToast('Observatory Metrology Viewport Reset.', '⟳');
      });
    }

    // Close Button
    const btnClose = document.getElementById('btnCloseAssemblyModal');
    if (btnClose) {
      btnClose.addEventListener('click', () => {
        this.close();
      });
    }

    // Launch Button
    const btnLaunch = document.getElementById('btnAssemblyLaunch');
    if (btnLaunch) {
      btnLaunch.addEventListener('click', () => {
        if (!btnLaunch.disabled) {
          this.triggerMissionLaunch();
        }
      });
    }

    window.addEventListener('resize', () => {
      if (this.container && !this.container.classList.contains('hidden')) {
        this.resizeViewports();
      }
    });
  }

  // --- 4. ASSEMBLY ACTION ---
  assembleTask(taskIndex) {
    const key = `${this.currentDept}_task${taskIndex}`;
    if (this.assembledStages[key]) return;

    this.assembledStages[key] = true;

    // Visual feedback on card
    const btn = document.getElementById(taskIndex === 1 ? 'btnAssemblePart1' : 'btnAssemblePart2');
    const statusText = document.getElementById(taskIndex === 1 ? 'assemblyCard1StatusText' : 'assemblyCard2StatusText');

    if (btn) {
      btn.textContent = 'Assembled';
      btn.classList.add('done');
      btn.disabled = true;
    }
    if (statusText) {
      statusText.textContent = 'ASSEMBLED & FLIGHT LOCKED';
      statusText.classList.add('done');
    }

    // Attach part onto Hubble model with high-glow material
    const slot = this.installedMeshes[key];
    if (slot) {
      const ring = slot.getObjectByName('slotRing');
      if (ring) {
        ring.material.color.setHex(0x10b981);
        ring.material.opacity = 1.0;
        ring.material.wireframe = false;
      }
      // Add a representative mounted mesh on the Hubble port
      const mountedGeo = taskIndex === 1 ? new THREE.CylinderGeometry(0.18, 0.22, 0.18, 16) : new THREE.BoxGeometry(0.35, 0.22, 0.18);
      const mountedMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.8, roughness: 0.2 });
      const mountedMesh = new THREE.Mesh(mountedGeo, mountedMat);
      slot.add(mountedMesh);
    }

    if (window.soundFX && window.soundFX.playSuccess) {
      window.soundFX.playSuccess();
    }

    // Update Telemetry metrics
    this.updateTelemetryUI();

    if (window.showToast) {
      window.showToast(`[ASSEMBLY SUCCESS]: ${this.currentDept.toUpperCase()} Task 0${taskIndex} locked onto Hubble Space Telescope!`, '🛰️');
    }

    // Multiplayer sync broadcast
    if (window.syncMultiplayerAssemblyStep) {
      window.syncMultiplayerAssemblyStep(`${this.currentDept}_task${taskIndex}`);
    }

    // Check if both tasks for this department are complete
    this.checkDepartmentReadiness();
  }

  checkDepartmentReadiness() {
    const t1 = this.assembledStages[`${this.currentDept}_task1`];
    const t2 = this.assembledStages[`${this.currentDept}_task2`];

    // If both tasks of the current department are installed, enable launch gate
    const btnLaunch = document.getElementById('btnAssemblyLaunch');
    if (t1 && t2) {
      if (btnLaunch) {
        btnLaunch.disabled = false;
        btnLaunch.classList.add('ready');
      }
      if (window.showToast) {
        window.showToast('🚀 ALL SUBSYSTEMS CERTIFIED! STS-61 MISSION READY FOR LAUNCH!', '✨');
      }
    }
  }

  triggerMissionLaunch() {
    if (window.showCenterCalmAlert) {
      window.showCenterCalmAlert(
        'STS-61 MISSION CERTIFIED! 🚀',
        'Hubble Space Telescope is 100% flight-ready! All subsystems verified within mass, power, communication, and budget constraints. Ready for Phase 03 launch sequence!',
        '✨'
      );
    } else {
      alert('🚀 STS-61 MISSION CERTIFIED! Hubble Space Telescope is Flight Ready. Launch sequence confirmed for Phase 03!');
    }
  }

  switchDepartment(dept) {
    this.currentDept = dept;

    const titles = {
      mech: 'MECHANICAL DEPARTMENT',
      elec: 'ELECTRONIC DEPARTMENT',
      net: 'NETWORK & COMM DEPARTMENT'
    };
    const deptTitleEl = document.getElementById('assemblyDeptTitle');
    if (deptTitleEl) {
      deptTitleEl.textContent = titles[dept] || 'MECHANICAL DEPARTMENT';
    }

    // Reload 3D part previews for this department
    this.loadPartMesh(1, dept);
    this.loadPartMesh(2, dept);

    // Update Card 1 & Card 2 button & status states
    const t1 = this.assembledStages[`${dept}_task1`];
    const btn1 = document.getElementById('btnAssemblePart1');
    const status1 = document.getElementById('assemblyCard1StatusText');
    if (btn1) {
      btn1.textContent = t1 ? 'Assembled' : 'Assemble';
      btn1.classList.toggle('done', !!t1);
      btn1.disabled = !!t1;
    }
    if (status1) {
      status1.textContent = t1 ? 'ASSEMBLED & FLIGHT LOCKED' : 'READY FOR INTEGRATION';
      status1.classList.toggle('done', !!t1);
    }

    const t2 = this.assembledStages[`${dept}_task2`];
    const btn2 = document.getElementById('btnAssemblePart2');
    const status2 = document.getElementById('assemblyCard2StatusText');
    if (btn2) {
      btn2.textContent = t2 ? 'Assembled' : 'Assemble';
      btn2.classList.toggle('done', !!t2);
      btn2.disabled = !!t2;
    }
    if (status2) {
      status2.textContent = t2 ? 'ASSEMBLED & FLIGHT LOCKED' : 'READY FOR INTEGRATION';
      status2.classList.toggle('done', !!t2);
    }

    this.checkDepartmentReadiness();
    this.updateTelemetryUI();
  }

  updateTelemetryUI() {
    const massEl = document.getElementById('telemMassVal');
    const powerEl = document.getElementById('telemPowerVal');
    const dataEl = document.getElementById('telemDataVal');
    const budgetEl = document.getElementById('telemBudgetVal');

    const totalBudget = window.nasaBudget || 150000;

    // Show nominal telemetry once any task is assembled
    const hasAnyAssembly = Object.values(this.assembledStages).some(v => !!v);

    if (massEl) massEl.textContent = hasAnyAssembly ? '11,110 kg' : '--';
    if (powerEl) powerEl.textContent = hasAnyAssembly ? '+2,400W' : '--';
    if (dataEl) dataEl.textContent = hasAnyAssembly ? '1.0 Mbps' : '--';
    if (budgetEl) budgetEl.textContent = hasAnyAssembly ? `$${totalBudget.toLocaleString()}` : '--';
  }

  // --- 5. RENDER LOOP & LIFECYCLE ---
  resizeViewports() {
    if (this.telescopeCanvas && this.rendererHubble && this.cameraHubble) {
      const w = this.telescopeCanvas.clientWidth || 799;
      const h = this.telescopeCanvas.clientHeight || 694;
      if (w > 0 && h > 0) {
        this.cameraHubble.aspect = w / h;
        this.cameraHubble.updateProjectionMatrix();
        this.rendererHubble.setSize(w, h);
      }
    }
    if (this.part1Canvas && this.rendererPart1 && this.cameraPart1) {
      const w = this.part1Canvas.clientWidth || 496;
      const h = this.part1Canvas.clientHeight || 260;
      if (w > 0 && h > 0) {
        this.cameraPart1.aspect = w / h;
        this.cameraPart1.updateProjectionMatrix();
        this.rendererPart1.setSize(w, h);
      }
    }
    if (this.part2Canvas && this.rendererPart2 && this.cameraPart2) {
      const w = this.part2Canvas.clientWidth || 496;
      const h = this.part2Canvas.clientHeight || 260;
      if (w > 0 && h > 0) {
        this.cameraPart2.aspect = w / h;
        this.cameraPart2.updateProjectionMatrix();
        this.rendererPart2.setSize(w, h);
      }
    }
  }

  start() {
    if (this.animId) return;
    this.resizeViewports();

    const animate = () => {
      this.animId = requestAnimationFrame(animate);

      // Slow idle rotations
      if (this.hubbleModel && !this.isDraggingHubble) {
        this.hubbleModel.rotation.y += 0.002;
      }
      if (this.meshPart1) {
        this.meshPart1.rotation.y += 0.006;
      }
      if (this.meshPart2) {
        this.meshPart2.rotation.y += 0.006;
      }

      if (this.rendererHubble && this.sceneHubble && this.cameraHubble) {
        this.rendererHubble.render(this.sceneHubble, this.cameraHubble);
      }
      if (this.rendererPart1 && this.scenePart1 && this.cameraPart1) {
        this.rendererPart1.render(this.scenePart1, this.cameraPart1);
      }
      if (this.rendererPart2 && this.scenePart2 && this.cameraPart2) {
        this.rendererPart2.render(this.scenePart2, this.cameraPart2);
      }
    };
    animate();
  }

  stop() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  open() {
    if (this.container) {
      this.container.classList.remove('hidden');
      this.container.setAttribute('aria-hidden', 'false');
    }
    requestAnimationFrame(() => {
      this.resizeViewports();
    });
    this.start();
    this.updateTelemetryUI();
  }

  close() {
    this.stop();
    if (this.container) {
      this.container.classList.add('hidden');
      this.container.setAttribute('aria-hidden', 'true');
    }
  }

  destroy() {
    this.stop();
    if (this.rendererHubble) this.rendererHubble.dispose();
    if (this.rendererPart1) this.rendererPart1.dispose();
    if (this.rendererPart2) this.rendererPart2.dispose();
  }
}

// Attach to window per Rule 1
window.Assembly3D = Assembly3D;
