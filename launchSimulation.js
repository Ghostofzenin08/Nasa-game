/**
 * launchSimulation.js
 * STS-31 Space Shuttle Discovery & Hubble Space Telescope Launch-to-LEO Simulation.
 * Ported and decoupled for Project Horizon-X (Phase 04 Mission Execution).
 *
 * Conforms to:
 * - AGENTS.md Rule 1: Explicit window.LaunchSimulation attachment.
 * - AGENTS.md Rule 5: Department & state isolation, cleanly stoppable render loop.
 */

class LaunchSimulation {
  constructor(canvasId = 'simulationCanvas', options = {}) {
    this.canvasId = canvasId;
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.options = options;
    this.onComplete = options.onComplete || null;

    const EngineClass = window.RocketSimulationEngine || (typeof RocketSimulationEngine !== 'undefined' ? RocketSimulationEngine : null);
    this.engine = EngineClass ? new EngineClass() : null;

    this.currentState = this.engine ? this.engine.getTelemetryPayload() : null;
    this.lastTimestamp = 0;
    this.animId = null;
    this.isRunning = false;
    this.completedTriggered = false;

    // Dynamic Camera State (tracks Shuttle in vast world coordinates with smooth zoom)
    this.camera = {
      x: 0,
      y: 0,
      zoom: 1.0
    };

    // Parallax Deep-Space Starfield
    this.stars = Array.from({ length: 220 }, () => ({
      wx: (Math.random() - 0.1) * 5500,
      wy: -Math.random() * 3200,
      radius: 0.7 + Math.random() * 1.6,
      alpha: 0.35 + Math.random() * 0.65
    }));

    // High-Altitude Atmospheric Cloud Deck (between 4 km and 14 km world altitude)
    this.clouds = Array.from({ length: 18 }, (_, i) => ({
      wx: (i - 4) * 280 + Math.random() * 120,
      wy: -260 - Math.random() * 240,
      rx: 90 + Math.random() * 110,
      ry: 16 + Math.random() * 18,
      alpha: 0.18 + Math.random() * 0.22
    }));

    // Simulation Visual Assets
    this.assetSources = {
      tower: 'assets/simulation/image 16.png',
      leftSRB: 'assets/simulation/Group 55.png',
      rightSRB: 'assets/simulation/Group 72.png',
      externalTank: 'assets/simulation/Group 71.png',
      orbiter: 'assets/simulation/Group 59.png',
      hubbleComplete: 'assets/simulation/complete_hubble_tel.png',
      hubbleBody: 'assets/simulation/Group 64.png',
      hubbleWing: 'assets/simulation/Group 61.png',
      hubbleAntenna: 'assets/simulation/Group 63.png'
    };

    this.images = {};
    if (typeof Image !== 'undefined') {
      Object.keys(this.assetSources).forEach((key) => {
        const img = new Image();
        img.src = this.assetSources[key];
        this.images[key] = img;
      });
    }

    this.handleResize = this.handleResize.bind(this);
    this.animate = this.animate.bind(this);
  }

  isReady(img) {
    return img && img.complete && img.naturalWidth > 0;
  }

  /**
   * Evaluates a point in vast WORLD coordinates along the 28.45° inclined orbital ascent curve.
   */
  getWorldTrajectoryPoint(u) {
    const p0x = 0;
    const p0y = 0;
    const p1x = 950;
    const p1y = -2150;
    const p2x = 4200;
    const p2y = -2400;

    const inv = 1 - u;
    const wx = inv * inv * p0x + 2 * inv * u * p1x + u * u * p2x;
    const wy = inv * inv * p0y + 2 * inv * u * p1y + u * u * p2y;

    return { wx, wy, p0x, p0y, p1x, p1y, p2x, p2y };
  }

  getTargetCameraZoom(state) {
    const t = state.time;
    if (t < 0) return 0.92;
    if (t < 25) return 0.92 - (t / 25) * 0.34;
    if (t < 110) return 0.46;
    if (t < 142) return 0.68;
    if (t < 500) return 0.40;
    if (t < 555) return 0.66;
    if (t < 2480) return 0.36;
    return 0.88;
  }

  worldToScreen(wx, wy) {
    if (!this.canvas) return { x: 0, y: 0 };
    const cx = this.canvas.width * 0.46;
    const cy = this.canvas.height * 0.60;
    return {
      x: cx + (wx - this.camera.x) * this.camera.zoom,
      y: cy + (wy - this.camera.y) * this.camera.zoom
    };
  }

  updateCameraAndDOM(state) {
    if (!state) return;
    const elThrust = document.getElementById('valSimThrust');
    const elVelocity = document.getElementById('valSimVelocity');
    const elPressure = document.getElementById('valSimPressure');
    const elClock = document.getElementById('valSimClock');
    const elStart = document.getElementById('valSimStart');
    const elNextStage = document.getElementById('valSimNextStage');
    const elDuration = document.getElementById('valSimDuration');
    const elAltitude = document.getElementById('valSimAltitude');
    const elDownrange = document.getElementById('valSimDownrange');
    const elTemperature = document.getElementById('valSimTemperature');
    const elFuel = document.getElementById('valSimFuel');

    if (elClock) elClock.textContent = state.clock_formatted;
    if (elStart) elStart.textContent = state.start_label;
    if (elNextStage) elNextStage.textContent = state.next_stage_label;
    if (elDuration) elDuration.textContent = state.duration_label;

    if (elThrust) elThrust.textContent = state.thrust_display;
    if (elVelocity) elVelocity.textContent = state.velocity_kms.toFixed(2);
    if (elPressure) elPressure.textContent = state.pressure_kpa.toFixed(1);
    if (elAltitude) elAltitude.textContent = state.altitude_km.toFixed(1);
    if (elDownrange) elDownrange.textContent = state.downrange_km.toFixed(0);
    if (elTemperature) elTemperature.textContent = `${state.temperature_c}`;
    if (elFuel) elFuel.textContent = `${state.fuel_percent} %`;

    // Dynamic NASA GMAT R2026a Telemetry Propagation
    const gmatPhase = document.getElementById('gmatTrajectoryPhase');
    const gmatStatus = document.getElementById('gmatLiveStatus');
    const gmatRegime = document.getElementById('gmatOrbitRegime');
    const gmatSMA = document.getElementById('gmatSMA');
    const gmatInc = document.getElementById('gmatInc');
    const gmatEcc = document.getElementById('gmatEcc');
    const gmatPeriod = document.getElementById('gmatPeriod');

    if (gmatPhase) {
      if (state.time < 0) {
        gmatPhase.textContent = 'GMAT PRE-FLIGHT: Coordinate System FK5 / J2000 Earth-Centered Inertial';
        if (gmatStatus) gmatStatus.textContent = '● PRE-LAUNCH VERIFIED';
        if (gmatRegime) gmatRegime.textContent = 'LEO PROPAGATOR';
      } else if (state.time < 124) {
        gmatPhase.textContent = `GMAT STAGE 1: Solid Rocket Boosters Generating 30.16 MN | Alt ${state.altitude_km.toFixed(1)} km`;
        if (gmatStatus) gmatStatus.textContent = '● ASCENT TRAJECTORY';
        if (gmatRegime) gmatRegime.textContent = 'POWERED ASCENT';
      } else if (state.time < 512) {
        gmatPhase.textContent = `GMAT GRAVITY TURN: Inclination 28.47° | Velocity ${state.velocity_kms.toFixed(2)} km/s | Downrange ${state.downrange_km.toFixed(0)} km`;
        if (gmatStatus) gmatStatus.textContent = '● ORBITAL INSERTION';
        if (gmatRegime) gmatRegime.textContent = 'INSERTION BURN';
      } else if (state.time < 2535) {
        gmatPhase.textContent = `GMAT COAST PHASE: Suborbital Arc to 593 km Apogee | OMS-2 Insertion Armed`;
        if (gmatStatus) gmatStatus.textContent = '● APOGEE COAST';
        if (gmatRegime) gmatRegime.textContent = 'APOGEE TRANSFER';
      } else {
        gmatPhase.textContent = `GMAT LEO ACHIEVED: Orbit 593.2 km | a=6,971.5 km, e=0.00028, i=28.47° | HST Deployed!`;
        if (gmatStatus) gmatStatus.textContent = '● LEO STABLE ORBIT';
        if (gmatRegime) gmatRegime.textContent = 'LEO 593 KM ORBIT';
      }
    }

    const maxArc = 475;
    const dashOffset = maxArc * (1 - state.fuel_percent / 100);
    if (document.documentElement && document.documentElement.style && typeof document.documentElement.style.setProperty === 'function') {
      document.documentElement.style.setProperty('--fuel-dashoffset', dashOffset.toFixed(2));
    }

    if (!this.canvas) return;

    // Camera tracks the Shuttle's world position
    const shuttleWorld = this.getWorldTrajectoryPoint(state.traj_u);
    const viewScale = Math.min(1.0, Math.max(0.55, this.canvas.height / 1024));
    const targetZoom = this.getTargetCameraZoom(state) * viewScale;

    if (state.time <= -9.8) {
      this.camera.x = shuttleWorld.wx;
      this.camera.y = shuttleWorld.wy - 210;
      this.camera.zoom = targetZoom;
    } else {
      this.camera.x += (shuttleWorld.wx - this.camera.x) * 0.12;
      this.camera.y += ((shuttleWorld.wy - 180) - this.camera.y) * 0.12;
      this.camera.zoom += (targetZoom - this.camera.zoom) * 0.06;
    }

    const screenOriginY = this.canvas.height * 0.62 - (0 - this.camera.y) * this.camera.zoom;
    const baseGroundTop = this.canvas.height * 0.908;
    const groundDropPx = Math.max(0, screenOriginY - baseGroundTop);
    const groundOpacity = state.altitude_km > 6
      ? 0
      : Math.max(0, 1 - state.altitude_km / 5.5);

    if (document.documentElement && document.documentElement.style && typeof document.documentElement.style.setProperty === 'function') {
      document.documentElement.style.setProperty('--ground-offset-y', `${groundDropPx.toFixed(1)}px`);
      document.documentElement.style.setProperty('--ground-opacity', groundOpacity.toFixed(3));
      document.documentElement.style.setProperty('--camera-zoom', this.camera.zoom.toFixed(4));
    }
  }

  drawSkyAndEarthHorizon(state) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const alt = state.altitude_km;

    const spaceFactor = Math.min(1, alt / 110);
    const grad = ctx.createLinearGradient(0, 0, 0, h);

    if (spaceFactor < 0.45) {
      grad.addColorStop(0, '#03045E');
      grad.addColorStop(0.35, '#023E8A');
      grad.addColorStop(0.72, '#0077B6');
      grad.addColorStop(1, '#CAF0F8');
    } else if (spaceFactor < 0.85) {
      grad.addColorStop(0, '#010214');
      grad.addColorStop(0.45, '#03045E');
      grad.addColorStop(0.80, '#023E8A');
      grad.addColorStop(1, '#0077B6');
    } else {
      grad.addColorStop(0, '#00010a');
      grad.addColorStop(0.68, '#020324');
      grad.addColorStop(0.92, '#023E8A');
      grad.addColorStop(1, '#0077B6');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Parallax Starfield above 18 km
    if (alt > 18) {
      const starVis = Math.min(1, (alt - 18) / 70);
      ctx.save();
      this.stars.forEach((s) => {
        const sx = ((s.wx - this.camera.x * 0.15) % w + w) % w;
        const sy = ((-s.wy - this.camera.y * 0.15) % (h * 0.88) + h * 0.88) % (h * 0.88);
        ctx.fillStyle = `rgba(255, 255, 255, ${(s.alpha * starVis).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Curved Blue Earth Limb Glow
    if (alt > 35) {
      const limbAlpha = Math.min(0.85, (alt - 35) / 120);
      ctx.save();
      const earthRadius = w * 2.2;
      const earthCenterX = w * 0.5;
      const earthCenterY = h + earthRadius - 68;

      const limbGrad = ctx.createRadialGradient(
        earthCenterX,
        earthCenterY,
        earthRadius - 45,
        earthCenterX,
        earthCenterY,
        earthRadius + 35
      );
      limbGrad.addColorStop(0, `rgba(1, 18, 56, ${limbAlpha})`);
      limbGrad.addColorStop(0.55, `rgba(0, 119, 182, ${limbAlpha * 0.85})`);
      limbGrad.addColorStop(0.82, `rgba(202, 240, 248, ${limbAlpha * 0.65})`);
      limbGrad.addColorStop(1, 'rgba(202, 240, 248, 0)');

      ctx.fillStyle = limbGrad;
      ctx.beginPath();
      ctx.arc(earthCenterX, earthCenterY, earthRadius + 35, Math.PI * 1.15, Math.PI * 1.85);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Tropospheric clouds
    if (alt < 45) {
      ctx.save();
      this.clouds.forEach((c) => {
        const sc = this.worldToScreen(c.wx, c.wy);
        if (sc.y > -100 && sc.y < h + 100) {
          ctx.fillStyle = `rgba(202, 240, 248, ${c.alpha})`;
          ctx.beginPath();
          ctx.ellipse(sc.x, sc.y, c.rx * this.camera.zoom, c.ry * this.camera.zoom, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();
    }
  }

  drawWorldTrajectory(state) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    ctx.save();

    // 1. Planned Orbital Trajectory Curve in World Space (dashed)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    const totalSteps = 80;
    for (let i = 0; i <= totalSteps; i++) {
      const u = i / totalSteps;
      const wp = this.getWorldTrajectoryPoint(u);
      const sp = this.worldToScreen(wp.wx, wp.wy);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Active Traveled Trajectory Curve
    if (state.traj_u > 0.002) {
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = 'rgba(0, 229, 255, 0.7)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      const activeSteps = 60;
      for (let i = 0; i <= activeSteps; i++) {
        const u = (state.traj_u * i) / activeSteps;
        const wp = this.getWorldTrajectoryPoint(u);
        const sp = this.worldToScreen(wp.wx, wp.wy);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // 3. Milestone Waypoints
    const waypoints = [
      { u: 0.22, label: 'MAX-Q (11.0 KM)' },
      { u: 0.42, label: 'SRB SEPARATION (46.3 KM)' },
      { u: 0.72, label: 'MECO & ET SEP (115.0 KM)' },
      { u: 0.97, label: 'HUBBLE LEO ORBIT (613.5 KM | 28.45° INC)' }
    ];

    ctx.font = '300 12px "Google Sans Flex", Inter, sans-serif';
    waypoints.forEach((item) => {
      const wp = this.getWorldTrajectoryPoint(item.u);
      const sp = this.worldToScreen(wp.wx, wp.wy);
      if (sp.x < -200 || sp.x > this.canvas.width + 200 || sp.y < 180 || sp.y > this.canvas.height + 100) return;

      const reached = state.traj_u >= item.u;
      ctx.fillStyle = reached ? '#00e5ff' : 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, reached ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = reached ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(item.label, sp.x + 12, sp.y + 18);
    });

    ctx.restore();
  }

  drawLaunchTowerInWorld() {
    if (!this.ctx || !this.canvas || !this.isReady(this.images.tower)) return;
    const ctx = this.ctx;
    const padScreen = this.worldToScreen(-290, 240);
    const towerW = 138 * this.camera.zoom;
    const towerH = 717 * this.camera.zoom;
    const towerX = padScreen.x - towerW * 0.5;
    const towerY = padScreen.y - towerH;

    if (towerY > this.canvas.height + 50 || towerX + towerW < -50) return;

    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.drawImage(this.images.tower, towerX, towerY, towerW, towerH);
    ctx.restore();
  }

  drawExhaustPlume(x, y, width, length, isSRB) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const flicker = 0.9 + Math.random() * 0.2;
    const h = length * flicker;

    const grad = ctx.createRadialGradient(x, y + h * 0.25, width * 0.1, x, y + h * 0.45, h * 0.75);
    if (isSRB) {
      grad.addColorStop(0, 'rgba(255, 255, 240, 0.98)');
      grad.addColorStop(0.35, 'rgba(255, 195, 45, 0.92)');
      grad.addColorStop(0.7, 'rgba(255, 110, 20, 0.55)');
      grad.addColorStop(1, 'rgba(255, 80, 0, 0)');
    } else {
      grad.addColorStop(0, 'rgba(235, 250, 255, 0.95)');
      grad.addColorStop(0.45, 'rgba(110, 210, 255, 0.75)');
      grad.addColorStop(1, 'rgba(0, 119, 182, 0)');
    }

    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y + h * 0.42, width * 0.65, h * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFairingAndHubbleDeployment(anchorX, anchorY, zoomScale, state) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const fairP = state.fairing_open_progress;
    const extP = state.hubble_extract_progress;
    const unfP = state.hubble_unfold_progress;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(zoomScale, zoomScale);

    // 1. Fairing Shells
    if (fairP < 1.0 || extP < 0.85) {
      const fairAlpha = Math.max(0, 1 - extP * 0.95);
      const splitOffset = fairP * 85;
      const fairTilt = fairP * 0.42;

      ctx.save();
      ctx.globalAlpha = fairAlpha;
      ctx.fillStyle = '#e6e9ef';
      ctx.strokeStyle = '#9aa5b1';
      ctx.lineWidth = 2;

      // Left Shell
      ctx.save();
      ctx.translate(-splitOffset, -splitOffset * 0.35);
      ctx.rotate(-fairTilt);
      ctx.beginPath();
      ctx.moveTo(0, -118);
      ctx.quadraticCurveTo(-54, -75, -54, 88);
      ctx.lineTo(-4, 88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Right Shell
      ctx.save();
      ctx.translate(splitOffset, splitOffset * 0.35);
      ctx.rotate(fairTilt);
      ctx.beginPath();
      ctx.moveTo(0, -118);
      ctx.quadraticCurveTo(54, -75, 54, 88);
      ctx.lineTo(4, 88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    // 2. Hubble emerging & unfolding
    const emergeOffsetX = extP * 48;
    const emergeOffsetY = -extP * 12;
    const hubbleScale = 0.58 + 0.34 * extP;

    ctx.save();
    ctx.translate(emergeOffsetX, emergeOffsetY);
    ctx.scale(hubbleScale, hubbleScale);

    if (unfP >= 0.98 && this.isReady(this.images.hubbleComplete)) {
      ctx.drawImage(this.images.hubbleComplete, -115, -130, 230, 260);
    } else {
      // Antennas
      if (unfP > 0.05 && this.isReady(this.images.hubbleAntenna)) {
        const antProgress = Math.min(1, unfP * 1.4);
        ctx.save();
        ctx.translate(-26, -32);
        ctx.rotate(Math.PI - antProgress * 0.78);
        ctx.drawImage(this.images.hubbleAntenna, -14, 0, 28, 105 * antProgress);
        ctx.restore();

        ctx.save();
        ctx.translate(28, 56);
        ctx.rotate(-antProgress * 0.45);
        ctx.drawImage(this.images.hubbleAntenna, -11, 0, 22, 65 * antProgress);
        ctx.restore();
      }

      // Solar Wings
      if (unfP > 0.15 && this.isReady(this.images.hubbleWing)) {
        const wingP = Math.min(1, (unfP - 0.15) / 0.85);
        const wingW = 72 * wingP;
        const wingH = 165;

        ctx.save();
        ctx.translate(30, -72);
        ctx.drawImage(this.images.hubbleWing, 0, 0, wingW, wingH);
        ctx.restore();

        ctx.save();
        ctx.translate(-30, -72);
        ctx.scale(-1, 1);
        ctx.drawImage(this.images.hubbleWing, 0, 0, wingW, wingH);
        ctx.restore();
      }

      // Hubble Stowed Body
      if (this.isReady(this.images.hubbleBody)) {
        ctx.drawImage(this.images.hubbleBody, -42, -112, 84, 224);
      }
    }

    ctx.restore();
    ctx.restore();
  }

  drawShuttleStack(state) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const wp = this.getWorldTrajectoryPoint(state.traj_u);
    const sp = this.worldToScreen(wp.wx, wp.wy);

    const z = this.camera.zoom;
    const tiltRad = ((90 - state.pitch_deg) * Math.PI) / 180;

    const etW = 112 * z;
    const etH = 423 * z;
    const srbW = 64 * z;
    const srbH = 495 * z;
    const orbW = 187 * z;
    const orbH = 274 * z;

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(tiltRad);

    // 1. External Tank (detaches at T+00:08:50)
    if (!state.et_separated || state.et_sep_progress < 1) {
      const etSepP = state.et_sep_progress;
      const etDropY = etSepP * etSepP * 320 * z;
      const etDriftX = -etSepP * 140 * z;

      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - etSepP * 0.95);
      ctx.translate(etDriftX, etDropY);
      ctx.rotate(-etSepP * 0.32);
      if (this.isReady(this.images.externalTank)) {
        ctx.drawImage(this.images.externalTank, -etW * 0.5, -etH * 0.5, etW, etH);
      }
      ctx.restore();
    }

    // 2. Left & Right SRB (detach at T+00:02:04)
    if (!state.srb_separated || state.srb_sep_progress < 1) {
      const sepP = state.srb_separated ? state.srb_sep_progress : 0;
      const spreadX = sepP * 240 * z;
      const dropY = sepP * sepP * 360 * z;
      const srbAlpha = Math.max(0, 1 - sepP * 0.95);

      const leftSrbX = -etW * 0.5 - srbW * 0.35 - spreadX;
      const rightSrbX = etW * 0.5 + srbW * 0.35 + spreadX;
      const srbY = 20 * z + dropY;

      if (state.srb_active) {
        this.drawExhaustPlume(leftSrbX, srbY + srbH * 0.5 - 6 * z, 38 * z, 165 * z, true);
        this.drawExhaustPlume(rightSrbX, srbY + srbH * 0.5 - 6 * z, 38 * z, 165 * z, true);
      }

      ctx.save();
      ctx.globalAlpha = srbAlpha;
      ctx.translate(leftSrbX, srbY);
      ctx.rotate(-sepP * 0.55);
      if (this.isReady(this.images.leftSRB)) {
        ctx.drawImage(this.images.leftSRB, -srbW * 0.5, -srbH * 0.5, srbW, srbH);
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = srbAlpha;
      ctx.translate(rightSrbX, srbY);
      ctx.rotate(sepP * 0.55);
      if (this.isReady(this.images.rightSRB)) {
        ctx.drawImage(this.images.rightSRB, -srbW * 0.5, -srbH * 0.5, srbW, srbH);
      }
      ctx.restore();
    }

    // 3. Space Shuttle Discovery Orbiter
    const leoBackoffX = state.hubble_deployed ? -state.fairing_open_progress * 125 * z : 0;
    const leoBackoffY = state.hubble_deployed ? state.fairing_open_progress * 135 * z : 0;
    const orbOffsetY = 38 * z + leoBackoffY;

    if (state.ssme_active) {
      this.drawExhaustPlume(leoBackoffX, orbOffsetY + orbH * 0.5 - 4 * z, 34 * z, 125 * z, false);
    }

    // Max-Q transonic vapor cone
    if (state.time >= 42 && state.time <= 62) {
      const qIntensity = 1 - Math.abs(state.time - 52) / 10;
      ctx.save();
      ctx.strokeStyle = `rgba(202, 240, 248, ${(qIntensity * 0.65).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, orbOffsetY - orbH * 0.15, orbW * 0.72, 24 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.isReady(this.images.orbiter)) {
      ctx.save();
      ctx.globalAlpha = state.hubble_deployed ? Math.max(0.35, 1 - state.hubble_extract_progress * 0.55) : 1.0;
      ctx.drawImage(this.images.orbiter, -orbW * 0.5 + leoBackoffX, orbOffsetY - orbH * 0.5, orbW, orbH);
      ctx.restore();
    }

    ctx.restore();

    // 4. In 613.5 km LEO: Fairing Split & Hubble Unfolding
    if (state.hubble_deployed) {
      this.drawFairingAndHubbleDeployment(sp.x, sp.y, z, state);
    }

    // 5. Status Caption
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.font = '300 13px "Google Sans Flex", Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const caption = state.completed
      ? 'STS-31 HUBBLE DEPLOYED IN 613.5 KM LEO (28.45° INCLINATION) — ORBITAL INSERTION NOMINAL'
      : `STS-31 DISCOVERY  |  STAGE: ${state.phase}  |  PITCH: ${state.pitch_deg.toFixed(0)}°  |  INCLINATION: ${state.inclination_deg}°  |  CAMERA: ${this.camera.zoom.toFixed(2)}x`;
    ctx.fillText(caption, this.canvas.width * 0.5, this.canvas.height - 26);
    ctx.restore();
  }

  animate(timestamp) {
    if (!this.isRunning) return;

    if (!this.lastTimestamp) this.lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;

    if (this.engine) {
      this.currentState = this.engine.update(dt);
    }
    this.updateCameraAndDOM(this.currentState);

    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.drawSkyAndEarthHorizon(this.currentState);
      this.drawWorldTrajectory(this.currentState);
      this.drawLaunchTowerInWorld();
      this.drawShuttleStack(this.currentState);
    }

    // Check if simulation completed
    if (this.currentState && this.currentState.completed && !this.completedTriggered) {
      this.completedTriggered = true;
      // Hold in orbit for 3.5 seconds to admire Hubble in LEO, then trigger onComplete
      setTimeout(() => {
        if (typeof this.onComplete === 'function') {
          this.onComplete();
        }
      }, 3500);
    }

    this.animId = requestAnimationFrame(this.animate);
  }

  start() {
    this.canvas = document.getElementById(this.canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');

    this.isRunning = true;
    this.completedTriggered = false;
    this.lastTimestamp = 0;

    if (this.engine) {
      this.currentState = this.engine.reset();
    }

    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    this.updateCameraAndDOM(this.currentState);

    if (this.animId) cancelAnimationFrame(this.animId);
    this.animId = requestAnimationFrame(this.animate);
  }

  stop() {
    this.isRunning = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    window.removeEventListener('resize', this.handleResize);
  }

  handleResize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (this.currentState) {
      this.updateCameraAndDOM(this.currentState);
    }
  }
}

// Global window attachment per AGENTS.md Rule 1
if (typeof window !== 'undefined') {
  window.LaunchSimulation = LaunchSimulation;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LaunchSimulation };
}
