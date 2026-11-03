/**
 * Horizon-X: NASA Space Mission Design Game
 * Phase 02: Hubble Space Telescope Subsystem Assembly & Integration Facility
 * 
 * Complies with AGENTS.md:
 * - Rule 1: window.Assembly3D = Assembly3D
 * - Rule 5: Department & State Isolation
 */

class Assembly3D {
  constructor(options = {}) {
    this.container = options.container || document.getElementById('modalHubbleAssembly');
    this.leftCanvas = document.getElementById('assemblyTelescopeCanvas');
    this.rightCanvas = document.getElementById('assemblyPartCanvas');
    
    this.currentDept = 'mech'; // 'mech' | 'elec' | 'net'
    this.assembledStages = {
      mech: false,
      elec: false,
      net: false
    };

    // 3D Scenes
    this.sceneLeft = null;
    this.cameraLeft = null;
    this.rendererLeft = null;
    this.hubbleModel = null;
    this.attachMarkers = {};

    this.sceneRight = null;
    this.cameraRight = null;
    this.rendererRight = null;
    this.partMesh = null;

    this.animId = null;
    this.isDraggingLeft = false;
    this.prevMouseLeft = { x: 0, y: 0 };
    this.isDraggingRight = false;
    this.prevMouseRight = { x: 0, y: 0 };

    // Mini-game state
    this.alignmentAngle = 0;
    this.targetAngle = 45;
    this.torqueValue = 0;
    this.isTorquing = false;
    this.torqueInterval = null;

    this.init();
  }

  init() {
    this.setupLeftViewport();
    this.setupRightViewport();
    this.bindEvents();
    this.updateTelemetryUI();
  }

  // --- 1. LEFT VIEWPORT: 3D HUBBLE TELESCOPE ---
  setupLeftViewport() {
    if (!this.leftCanvas) return;
    const w = this.leftCanvas.clientWidth || 480;
    const h = this.leftCanvas.clientHeight || 420;

    this.sceneLeft = new THREE.Scene();
    this.sceneLeft.background = new THREE.Color(0x070b14);

    this.cameraLeft = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this.cameraLeft.position.set(0, 1.5, 6.0);

    this.rendererLeft = new THREE.WebGLRenderer({ canvas: this.leftCanvas, antialias: true, alpha: true });
    this.rendererLeft.setSize(w, h);
    this.rendererLeft.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Space / Cleanroom Lighting
    const amb = new THREE.AmbientLight(0xffffff, 0.7);
    this.sceneLeft.add(amb);
    const dir = new THREE.DirectionalLight(0x93c5fd, 1.2);
    dir.position.set(5, 10, 7);
    this.sceneLeft.add(dir);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.8);
    rim.position.set(-5, -3, -5);
    this.sceneLeft.add(rim);

    // Grid Floor
    const grid = new THREE.GridHelper(8, 16, 0x1e3a8a, 0x0f172a);
    grid.position.y = -1.5;
    this.sceneLeft.add(grid);

    this.loadHubbleGlb();
  }

  loadHubbleGlb() {
    if (typeof THREE.GLTFLoader !== 'undefined') {
      const loader = new THREE.GLTFLoader();
      loader.load(
        '3D-assets/hubble.glb',
        (gltf) => {
          this.hubbleModel = gltf.scene;
          this.hubbleModel.scale.set(0.65, 0.65, 0.65);
          this.hubbleModel.position.set(0, -0.6, 0);
          this.sceneLeft.add(this.hubbleModel);
          this.createAttachmentMarkers();
        },
        undefined,
        (err) => {
          console.warn('Assembly3D: fallback to procedural Hubble', err);
          this.createProceduralHubble();
        }
      );
    } else {
      this.createProceduralHubble();
    }
  }

  createProceduralHubble() {
    const group = new THREE.Group();
    const foilMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3 });
    const dishMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 });

    // Main Tube
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 3.2, 32), foilMat);
    group.add(body);

    // Aft Shroud
    const aft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.2, 32), foilMat);
    aft.position.y = -1.2;
    group.add(aft);

    // Solar panels
    const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.8, 0.6), solarMat);
    sp1.position.set(1.5, 0, 0);
    group.add(sp1);
    const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.8, 0.6), solarMat);
    sp2.position.set(-1.5, 0, 0);
    group.add(sp2);

    // Radio dish
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), dishMat);
    dish.position.set(0.8, 1.2, 0.6);
    dish.rotation.x = Math.PI / 3;
    group.add(dish);

    group.position.set(0, -0.2, 0);
    this.hubbleModel = group;
    this.sceneLeft.add(this.hubbleModel);
    this.createAttachmentMarkers();
  }

  createAttachmentMarkers() {
    // 3 Attachment Rings on the Hubble for Mech, Elec, Net
    const markerMat = (col) => new THREE.MeshBasicMaterial({ color: col, wireframe: true });
    
    // Mech: Aft Hatch / Gyro Bay
    const mechMarker = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 8, 24), markerMat(0x38bdf8));
    mechMarker.position.set(0, -1.2, 0.86);
    this.attachMarkers.mech = mechMarker;

    // Elec: Solar Drive Port
    const elecMarker = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 24), markerMat(0x10b981));
    elecMarker.position.set(0.85, 0, 0);
    elecMarker.rotation.y = Math.PI / 2;
    this.attachMarkers.elec = elecMarker;

    // Net: HGA Gimbal Mast
    const netMarker = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 24), markerMat(0x06b6d4));
    netMarker.position.set(0.8, 1.2, 0.6);
    this.attachMarkers.net = netMarker;

    if (this.hubbleModel) {
      this.hubbleModel.add(mechMarker);
      this.hubbleModel.add(elecMarker);
      this.hubbleModel.add(netMarker);
    } else {
      this.sceneLeft.add(mechMarker);
      this.sceneLeft.add(elecMarker);
      this.sceneLeft.add(netMarker);
    }
  }

  // --- 2. RIGHT VIEWPORT: REPAIRED SUBSYSTEM STL PART ---
  setupRightViewport() {
    if (!this.rightCanvas) return;
    const w = this.rightCanvas.clientWidth || 360;
    const h = this.rightCanvas.clientHeight || 320;

    this.sceneRight = new THREE.Scene();
    this.sceneRight.background = new THREE.Color(0x0b1120);

    this.cameraRight = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    this.cameraRight.position.set(0, 0.6, 2.8);
    this.cameraRight.lookAt(0, 0, 0);

    this.rendererRight = new THREE.WebGLRenderer({ canvas: this.rightCanvas, antialias: true, alpha: true });
    this.rendererRight.setSize(w, h);
    this.rendererRight.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const amb = new THREE.AmbientLight(0xffffff, 0.8);
    this.sceneRight.add(amb);
    const key = new THREE.DirectionalLight(0x38bdf8, 1.4);
    key.position.set(3, 4, 5);
    this.sceneRight.add(key);

    this.loadSubsystemPart(this.currentDept);
  }

  loadSubsystemPart(dept) {
    if (this.partMesh) {
      this.sceneRight.remove(this.partMesh);
      this.partMesh = null;
    }

    const stlMap = {
      mech: { path: '3D-assets/Cover hatch.stl', color: 0x38bdf8, scale: 0.0035 },
      elec: { path: '3D-assets/Solar panels.stl', color: 0x10b981, scale: 0.0035 },
      net: { path: '3D-assets/Radio dishes.stl', color: 0x06b6d4, scale: 0.0035 }
    };

    const target = stlMap[dept] || stlMap.mech;

    if (typeof THREE.STLLoader !== 'undefined') {
      const loader = new THREE.STLLoader();
      loader.load(
        target.path,
        (geo) => {
          geo.center();
          geo.computeVertexNormals();
          const mat = new THREE.MeshStandardMaterial({
            color: target.color,
            metalness: 0.75,
            roughness: 0.3
          });
          this.partMesh = new THREE.Mesh(geo, mat);
          this.partMesh.scale.set(target.scale, target.scale, target.scale);
          this.sceneRight.add(this.partMesh);
        },
        undefined,
        () => {
          this.createFallbackPartMesh(target.color);
        }
      );
    } else {
      this.createFallbackPartMesh(target.color);
    }
  }

  createFallbackPartMesh(color) {
    const geo = new THREE.BoxGeometry(0.6, 0.6, 0.4);
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.3 });
    this.partMesh = new THREE.Mesh(geo, mat);
    this.sceneRight.add(this.partMesh);
  }

  // --- 3. EVENT BINDINGS & ORBIT CONTROLS ---
  bindEvents() {
    // Left Canvas rotation
    if (this.leftCanvas) {
      this.leftCanvas.addEventListener('mousedown', (e) => {
        this.isDraggingLeft = true;
        this.prevMouseLeft = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('mouseup', () => { this.isDraggingLeft = false; });
      window.addEventListener('mousemove', (e) => {
        if (!this.isDraggingLeft || !this.hubbleModel) return;
        const dx = e.clientX - this.prevMouseLeft.x;
        const dy = e.clientY - this.prevMouseLeft.y;
        this.hubbleModel.rotation.y += dx * 0.01;
        this.hubbleModel.rotation.x += dy * 0.01;
        this.prevMouseLeft = { x: e.clientX, y: e.clientY };
      });
    }

    // Right Canvas rotation
    if (this.rightCanvas) {
      this.rightCanvas.addEventListener('mousedown', (e) => {
        this.isDraggingRight = true;
        this.prevMouseRight = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('mouseup', () => { this.isDraggingRight = false; });
      window.addEventListener('mousemove', (e) => {
        if (!this.isDraggingRight || !this.partMesh) return;
        const dx = e.clientX - this.prevMouseRight.x;
        const dy = e.clientY - this.prevMouseRight.y;
        this.partMesh.rotation.y += dx * 0.01;
        this.partMesh.rotation.x += dy * 0.01;
        this.prevMouseRight = { x: e.clientX, y: e.clientY };
      });
    }

    // Alignment Slider
    const alignSlider = document.getElementById('assemblyAlignSlider');
    if (alignSlider) {
      alignSlider.addEventListener('input', (e) => {
        this.alignmentAngle = parseFloat(e.target.value);
        if (this.partMesh) {
          this.partMesh.rotation.z = (this.alignmentAngle * Math.PI) / 180;
        }
        this.checkAlignmentTolerance();
      });
    }

    // Torque Drive Button (Press & Hold)
    const btnTorque = document.getElementById('btnDriveAssemblyTorque');
    if (btnTorque) {
      const startTorque = (e) => {
        e.preventDefault();
        this.isTorquing = true;
        btnTorque.classList.add('active');
        this.torqueInterval = setInterval(() => {
          if (this.torqueValue < 100) {
            this.torqueValue += 2.5;
            this.updateTorqueUI();
            if (this.torqueValue >= 100) {
              clearInterval(this.torqueInterval);
              this.onAssemblyMiniGameComplete();
            }
          }
        }, 50);
      };

      const stopTorque = () => {
        this.isTorquing = false;
        btnTorque.classList.remove('active');
        if (this.torqueInterval) clearInterval(this.torqueInterval);
      };

      btnTorque.addEventListener('mousedown', startTorque);
      btnTorque.addEventListener('mouseup', stopTorque);
      btnTorque.addEventListener('mouseleave', stopTorque);
      btnTorque.addEventListener('touchstart', startTorque, { passive: false });
      btnTorque.addEventListener('touchend', stopTorque);
    }

    // Department Tab Selection Buttons
    ['mech', 'elec', 'net'].forEach((dept) => {
      const btn = document.getElementById(`btnAssemblyDept_${dept}`);
      if (btn) {
        btn.addEventListener('click', () => {
          this.switchDepartment(dept);
        });
      }
    });

    // Close Modal Button
    const btnClose = document.getElementById('btnCloseAssemblyModal');
    if (btnClose) {
      btnClose.addEventListener('click', () => {
        this.close();
      });
    }

    // Launch Button
    const btnLaunch = document.getElementById('btnCertifyAndLaunch');
    if (btnLaunch) {
      btnLaunch.addEventListener('click', () => {
        if (!btnLaunch.disabled) {
          alert('🚀 STS-61 MISSION CERTIFIED! Hubble Space Telescope is Flight Ready. Launch sequence confirmed for Phase 03!');
        }
      });
    }
  }

  switchDepartment(dept) {
    this.currentDept = dept;
    document.querySelectorAll('.assembly-dept-tab').forEach((el) => {
      el.classList.toggle('active', el.dataset.dept === dept);
    });

    const targetAngles = { mech: 45, elec: 30, net: 60 };
    this.targetAngle = targetAngles[dept] || 45;

    const titleMap = {
      mech: 'AFT SHROUD COVER HATCH [.STL]',
      elec: 'SOLAR ARRAY DRIVE & WING PANEL [.STL]',
      net: 'HIGH-GAIN ANTENNA DISH GIMBAL [.STL]'
    };
    const titleEl = document.getElementById('assemblyPartTitle');
    if (titleEl && titleMap[dept]) {
      titleEl.textContent = titleMap[dept];
    }

    // Reset calibration mini-game
    this.alignmentAngle = 0;
    this.torqueValue = 0;
    const alignSlider = document.getElementById('assemblyAlignSlider');
    if (alignSlider) alignSlider.value = 0;
    this.updateTorqueUI();

    const alignStatus = document.getElementById('assemblyAlignStatus');
    if (alignStatus) {
      alignStatus.textContent = `ALIGNMENT: ±0.0° [TARGET: ${this.targetAngle}.0°]`;
      alignStatus.className = 'mini-game-status pending';
    }

    const btnTorque = document.getElementById('btnDriveAssemblyTorque');
    if (btnTorque) btnTorque.disabled = true;

    this.loadSubsystemPart(dept);
    this.updateTelemetryUI();
  }

  checkAlignmentTolerance() {
    const diff = Math.abs(this.alignmentAngle - this.targetAngle);
    const alignStatus = document.getElementById('assemblyAlignStatus');
    const btnTorque = document.getElementById('btnDriveAssemblyTorque');

    if (diff <= 3.0) {
      if (alignStatus) {
        alignStatus.textContent = 'ALIGNMENT: CALIBRATED (Within ±3.0° Tolerance)';
        alignStatus.className = 'mini-game-status ok';
      }
      if (btnTorque && !this.assembledStages[this.currentDept]) {
        btnTorque.disabled = false;
      }
    } else {
      if (alignStatus) {
        alignStatus.textContent = `ALIGNMENT: ${this.alignmentAngle.toFixed(1)}° [SEEK ${this.targetAngle.toFixed(1)}°]`;
        alignStatus.className = 'mini-game-status pending';
      }
      if (btnTorque) {
        btnTorque.disabled = true;
      }
    }
  }

  updateTorqueUI() {
    const bar = document.getElementById('assemblyTorqueProgressBar');
    const label = document.getElementById('assemblyTorqueValText');
    if (bar) bar.style.width = `${Math.min(100, this.torqueValue)}%`;
    if (label) label.textContent = `${(this.torqueValue * 0.145).toFixed(1)} Nm / 14.5 Nm`;
  }

  onAssemblyMiniGameComplete() {
    this.assembledStages[this.currentDept] = true;

    // Pulse attach marker green on Hubble
    if (this.attachMarkers[this.currentDept]) {
      this.attachMarkers[this.currentDept].material.color.setHex(0x22c55e);
    }

    // Update Stage status badge
    const badge = document.getElementById(`stageBadge_${this.currentDept}`);
    if (badge) {
      badge.textContent = 'INSTALLED & CERTIFIED';
      badge.className = 'stage-badge completed';
    }

    // Play sound if SoundFX exists
    if (window.soundFX && window.soundFX.playSuccess) {
      window.soundFX.playSuccess();
    }

    // Check if all 3 stages completed
    if (this.assembledStages.mech && this.assembledStages.elec && this.assembledStages.net) {
      const btnLaunch = document.getElementById('btnCertifyAndLaunch');
      if (btnLaunch) {
        btnLaunch.disabled = false;
        btnLaunch.classList.remove('disabled');
        btnLaunch.classList.add('ready');
      }
      const overallStatus = document.getElementById('assemblyOverallStatus');
      if (overallStatus) {
        overallStatus.textContent = 'ALL SUBSYSTEMS CERTIFIED // READY FOR STS-61 LAUNCH';
        overallStatus.className = 'overall-status-ready';
      }
    }

    // Broadcast in multiplayer
    if (window.syncMultiplayerAssemblyStep) {
      window.syncMultiplayerAssemblyStep(this.currentDept);
    }
  }

  updateTelemetryUI() {
    // 6 Constraints Dashboard values
    const massEl = document.getElementById('telemetryMass');
    const powerEl = document.getElementById('telemetryPower');
    const dataEl = document.getElementById('telemetryDataRate');
    const budgetEl = document.getElementById('telemetryBudget');

    const totalBudget = window.nasaBudget || 150000;
    if (massEl) massEl.textContent = '11,110 kg / 11,600 kg (Within Limit)';
    if (powerEl) powerEl.textContent = '+2,400W / -1,850W (+550W Margin)';
    if (dataEl) dataEl.textContent = '1.0 Mbps (Ku-Band HGA Tracking)';
    if (budgetEl) budgetEl.textContent = `$${totalBudget.toLocaleString()}`;
  }

  // --- 4. RENDER LOOP & LIFECYCLE ---
  resizeViewports() {
    if (this.leftCanvas && this.rendererLeft && this.cameraLeft) {
      const wrap = this.leftCanvas.parentElement;
      const w = (wrap ? wrap.clientWidth : this.leftCanvas.clientWidth) || 480;
      const h = (wrap ? wrap.clientHeight : this.leftCanvas.clientHeight) || 420;
      if (w > 0 && h > 0) {
        this.cameraLeft.aspect = w / h;
        this.cameraLeft.updateProjectionMatrix();
        this.rendererLeft.setSize(w, h);
      }
    }
    if (this.rightCanvas && this.rendererRight && this.cameraRight) {
      const wrap = this.rightCanvas.parentElement;
      const w = (wrap ? wrap.clientWidth : this.rightCanvas.clientWidth) || 360;
      const h = (wrap ? wrap.clientHeight : this.rightCanvas.clientHeight) || 320;
      if (w > 0 && h > 0) {
        this.cameraRight.aspect = w / h;
        this.cameraRight.updateProjectionMatrix();
        this.rendererRight.setSize(w, h);
      }
    }
  }

  start() {
    if (this.animId) return;
    this.resizeViewports();

    const animate = () => {
      this.animId = requestAnimationFrame(animate);

      // Slow idle rotations
      if (this.hubbleModel && !this.isDraggingLeft) {
        this.hubbleModel.rotation.y += 0.003;
      }
      if (this.partMesh && !this.isDraggingRight) {
        this.partMesh.rotation.y += 0.005;
      }

      if (this.rendererLeft && this.sceneLeft && this.cameraLeft) {
        this.rendererLeft.render(this.sceneLeft, this.cameraLeft);
      }
      if (this.rendererRight && this.sceneRight && this.cameraRight) {
        this.rendererRight.render(this.sceneRight, this.cameraRight);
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
    if (this.rendererLeft) this.rendererLeft.dispose();
    if (this.rendererRight) this.rendererRight.dispose();
  }
}

// Explicit export to window per AGENTS.md Rule 1
window.Assembly3D = Assembly3D;
