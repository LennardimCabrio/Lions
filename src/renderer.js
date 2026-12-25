// ============================================================================
// src/renderer.js — Stylized Low-Poly 3D Streetball Court, Characters & FX
// ============================================================================

import * as THREE from 'three';
import { COURT } from './physics.js';
import { createBallTexture, createJerseyTexture } from './customization.js';

function makeCourtTexture() {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Warm weathered asphalt base
  ctx.fillStyle = '#33363d';
  ctx.fillRect(0, 0, w, h);

  // Asphalt subtle speckle & grain
  for (let i = 0; i < 6500; i++) {
    const shade = 40 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${shade},${shade + 1},${shade + 3})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2);
  }

  // World-to-canvas helper (court X: -7.5..7.5, Z: -7.5..7.2)
  const tx = (x) => ((x - COURT.MIN_X) / COURT.WIDTH) * w;
  const tz = (z) => ((z - COURT.MIN_Z) / (COURT.MAX_Z - COURT.MIN_Z)) * h;
  const sx = w / COURT.WIDTH;

  // Sunset court painted border apron
  ctx.strokeStyle = '#ff9e2c';
  ctx.lineWidth = 10;
  ctx.strokeRect(tx(-7.3), tz(-7.3), 14.6 * sx, 14.3 * (h / (COURT.MAX_Z - COURT.MIN_Z)));

  // Teal painted key (paint area)
  const keyX = tx(-COURT.KEY_HALF_W);
  const keyY = tz(-7.3);
  const keyW = COURT.KEY_HALF_W * 2 * sx;
  const keyH = (COURT.KEY_FRONT_Z - -7.3) * (h / (COURT.MAX_Z - COURT.MIN_Z));
  ctx.fillStyle = '#1e8a82';
  ctx.fillRect(keyX, keyY, keyW, keyH);

  // Warm amber inner lane accent
  ctx.fillStyle = 'rgba(255, 158, 44, 0.2)';
  ctx.fillRect(keyX + 18, keyY, keyW - 36, keyH - 18);

  // Paint outline
  ctx.strokeStyle = '#fff5e6';
  ctx.lineWidth = 8;
  ctx.strokeRect(keyX, keyY, keyW, keyH);

  // Free throw circle
  ctx.beginPath();
  ctx.arc(tx(0), tz(COURT.KEY_FRONT_Z), 1.8 * sx, 0, Math.PI * 2);
  ctx.stroke();

  // Restricted area arc under rim
  ctx.beginPath();
  ctx.arc(tx(COURT.RIM_POS.x), tz(COURT.RIM_POS.z), 1.25 * sx, 0, Math.PI);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Three-point arc
  ctx.beginPath();
  ctx.arc(tx(COURT.RIM_POS.x), tz(COURT.RIM_POS.z), COURT.THREE_PT_RADIUS * sx, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.strokeStyle = '#fff5e6';
  ctx.lineWidth = 9;
  ctx.stroke();

  // Center emblem near top of key / check spot
  ctx.save();
  ctx.translate(tx(0), tz(2.9));
  ctx.beginPath();
  ctx.arc(0, 0, 1.45 * sx, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 107, 53, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 245, 230, 0.78)';
  ctx.font = '800 38px "Barlow Condensed", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1V1 STREET', 0, -4);
  ctx.font = '700 20px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('SUNSET COURT', 0, 26);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeChainLinkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(215, 210, 200, 0.52)';
  ctx.lineWidth = 3;
  for (let i = -128; i < 256; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

function makeGraffitiTexture(word, bgHex, accentHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);

  // Subtle brick lines
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 192; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const off = (y / 24) % 2 === 0 ? 0 : 28;
    for (let x = off; x < 512; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 24);
      ctx.stroke();
    }
  }

  // Spray paint splatters
  [accentHex, '#ffd166', '#24c4b5'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(120 + i * 140, 96, 90, 48, (i - 1) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Bold indie streetball lettering
  ctx.save();
  ctx.translate(256, 102);
  ctx.rotate(-0.04);
  ctx.font = '800 84px "Barlow Condensed", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#121317';
  ctx.strokeText(word, 0, 0);
  ctx.fillStyle = accentHex;
  ctx.fillText(word, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff7eb';
  ctx.strokeText(word, -2, -2);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class StreetballRenderer {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd87b52, 0.0155);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 180);
    this.camera.position.set(0, 5.4, 8.6);
    this.camera.lookAt(0, 1.5, -2.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    // Camera state
    this.camMode = 'menu'; // 'menu' | 'play' | 'locker' | 'cinematic'
    this.camPos = new THREE.Vector3(0, 5.4, 8.6);
    this.camLook = new THREE.Vector3(0, 1.5, -2.5);
    this.shakeIntensity = 0;
    this.shakeTimer = 0;
    this.cinematicTimer = 0;
    this.cinematicTarget = new THREE.Vector3();
    this.cinematicOffset = new THREE.Vector3(2.8, 1.6, 3.2);
    this.lockerYaw = 0.25;
    this.menuOrbit = 0;

    // Animated hoop parts
    this.rimSpring = 0;
    this.rimVel = 0;
    this.boardShake = 0;
    this.netSwishTimer = 0;

    // Particle / FX pools
    this.particles = [];
    this.trailPoints = [];
    this.trailMeshes = [];
    this.flyingShoes = [];
    this.shockwaves = [];
    this.lightningBolts = [];
    this.elapsed = 0;

    this._setupLightsAndSky();
    this._buildCourtAndEnvironment();
    this._buildHoop();
    this._buildBall();
    this._buildTrailPool();

    this.playerRig = null;
    this.botRig = null;
    this.currentBallStyle = 'classic';
    this.currentTrailStyle = 'flames';

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }

  _setupLightsAndSky() {
    // Sunset Sky Dome Shader
    const skyGeo = new THREE.SphereGeometry(95, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x283655) },
        midColor: { value: new THREE.Color(0xc9644a) },
        horizonColor: { value: new THREE.Color(0xffb35c) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(horizonColor, midColor, smoothstep(-0.04, 0.24, h));
          col = mix(col, topColor, smoothstep(0.22, 0.72, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Glowing Sunset Disc
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(9.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe09c, fog: false })
    );
    sun.position.set(-14, 14, -68);
    sun.lookAt(0, 0, 0);
    this.scene.add(sun);

    // Warm Hemisphere + Directional Sunset Key Light
    const hemi = new THREE.HemisphereLight(0xffcf99, 0x3b4252, 0.92);
    this.scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xffdfa8, 1.55);
    sunLight.position.set(-12, 18, -10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 48;
    const d = 14;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    this.scene.add(sunLight);

    // Cool subtle rim light from opposite side for low-poly silhouette pop
    const fillLight = new THREE.DirectionalLight(0x52c7c0, 0.45);
    fillLight.position.set(10, 8, 12);
    this.scene.add(fillLight);
  }

  _buildCourtAndEnvironment() {
    // Ground surround asphalt plaza
    const plaza = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.92 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = -0.02;
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Painted Half-Court slab
    const courtTex = makeCourtTexture();
    const courtMat = new THREE.MeshStandardMaterial({
      map: courtTex,
      roughness: 0.78,
      metalness: 0.04,
    });
    const courtMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(COURT.WIDTH, COURT.MAX_Z - COURT.MIN_Z),
      courtMat
    );
    courtMesh.rotation.x = -Math.PI / 2;
    courtMesh.position.set(0, 0, (COURT.MIN_Z + COURT.MAX_Z) * 0.5);
    courtMesh.receiveShadow = true;
    this.scene.add(courtMesh);

    // Pulsing 3-Point Clear-Zone Highlight Ring
    const clearRingGeo = new THREE.RingGeometry(COURT.THREE_PT_RADIUS - 0.14, COURT.THREE_PT_RADIUS + 0.18, 64, 1, 0, Math.PI);
    this.clearRingMat = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    this.clearRing = new THREE.Mesh(clearRingGeo, this.clearRingMat);
    this.clearRing.rotation.x = -Math.PI / 2;
    this.clearRing.rotation.z = Math.PI;
    this.clearRing.position.set(COURT.RIM_POS.x, 0.025, COURT.RIM_POS.z);
    this.scene.add(this.clearRing);

    // Chain-link perimeter fences
    const fenceTex = makeChainLinkTexture();
    const fenceMat = new THREE.MeshBasicMaterial({
      map: fenceTex,
      transparent: true,
      side: THREE.DoubleSide,
      opacity: 0.85,
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x454a54, metalness: 0.65, roughness: 0.35 });

    const backFence = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.6), fenceMat);
    backFence.position.set(0, 1.8, COURT.MIN_Z - 0.45);
    this.scene.add(backFence);

    [-7.9, 7.9].forEach((fx) => {
      const sideFence = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 3.6), fenceMat);
      sideFence.position.set(fx, 1.8, -0.2);
      sideFence.rotation.y = Math.PI / 2;
      this.scene.add(sideFence);

      // Fence posts
      [-7.4, -2.5, 2.5, 7.2].forEach((fz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 8), postMat);
        post.position.set(fx, 1.9, fz);
        this.scene.add(post);
      });
    });

    // Graffiti Mural Walls behind court edges
    const wallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 2.3, 0.3),
      new THREE.MeshStandardMaterial({ map: makeGraffitiTexture('ANKLES?', '#2e2b33', '#ff6b35'), roughness: 0.88 })
    );
    wallLeft.position.set(-5.2, 1.15, -8.35);
    this.scene.add(wallLeft);

    const wallRight = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 2.3, 0.3),
      new THREE.MeshStandardMaterial({ map: makeGraffitiTexture('SWISH!', '#242b33', '#24c4b5'), roughness: 0.88 })
    );
    wallRight.position.set(5.2, 1.15, -8.35);
    this.scene.add(wallRight);

    // 4 Warm Floodlight Towers
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });
    [
      [-8.3, -7.8],
      [8.3, -7.8],
      [-8.3, 6.2],
      [8.3, 6.2],
    ].forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 7.8, 8), postMat);
      pole.position.set(lx, 3.9, lz);
      this.scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(lx < 0 ? 1.0 : 1.0, 0.16, 0.36), postMat);
      arm.position.set(lx + (lx < 0 ? 0.45 : -0.45), 7.6, lz);
      this.scene.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.28), lampMat);
      bulb.position.set(lx + (lx < 0 ? 0.5 : -0.5), 7.5, lz);
      this.scene.add(bulb);
    });

    // Park Benches & Boombox prop on sideline
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.8 });
    [-1.5, 2.2].forEach((bz) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 2.1), woodMat);
      bench.position.set(-8.65, 0.46, bz);
      bench.castShadow = true;
      this.scene.add(bench);
    });

    // Stylized Retro Boombox
    const boombox = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.48, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.5 })
    );
    boombox.position.set(8.55, 0.24, -1.2);
    boombox.rotation.y = -0.3;
    this.scene.add(boombox);

    // Silhouetted Indie City Skyline & Low-Poly Trees
    const skyMat = new THREE.MeshStandardMaterial({ color: 0x3b2a34, roughness: 0.95 });
    for (let i = -8; i <= 8; i++) {
      const bw = 2.8 + (Math.abs(i * 17) % 3);
      const bh = 6 + (Math.abs(i * 23) % 12);
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 3.2), skyMat);
      b.position.set(i * 3.8, bh * 0.5 - 0.1, -24 - (Math.abs(i) % 3) * 4);
      this.scene.add(b);
    }

    // Low-poly park trees around sidelines
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e3629, roughness: 0.95 });
    const leafColors = [0x3d6e4c, 0x4f7d3a, 0xc76d3c];
    [
      [-11.2, -5],
      [-12.0, 2],
      [11.4, -4],
      [12.2, 3],
      [-10.5, -12],
      [10.8, -11],
    ].forEach(([tx, tz], idx) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.4, 7), trunkMat);
      trunk.position.set(tx, 1.7, tz);
      this.scene.add(trunk);
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.75 + (idx % 2) * 0.35, 0),
        new THREE.MeshStandardMaterial({ color: leafColors[idx % leafColors.length], flatShading: true, roughness: 0.85 })
      );
      crown.position.set(tx, 4.1, tz);
      this.scene.add(crown);
    });
  }

  _buildHoop() {
    this.hoopGroup = new THREE.Group();
    this.hoopGroup.position.set(COURT.RIM_POS.x, 0, COURT.BACKBOARD_Z - 0.55);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.6, roughness: 0.38 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.65 });

    // Stanchion Pole & Protective Pad
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.0, 0.24), poleMat);
    pole.position.set(0, 2.0, 0);
    pole.castShadow = true;
    this.hoopGroup.add(pole);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.9, 0.36), padMat);
    pad.position.set(0, 1.15, 0.05);
    this.hoopGroup.add(pad);

    // Extension Arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.7), poleMat);
    arm.position.set(0, 3.42, 0.32);
    this.hoopGroup.add(arm);

    this.scene.add(this.hoopGroup);

    // Backboard Group (shakes on slam/clang)
    this.backboardGroup = new THREE.Group();
    this.backboardGroup.position.set(COURT.RIM_POS.x, COURT.BACKBOARD_Y, COURT.BACKBOARD_Z);

    const boardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(COURT.BACKBOARD_W, COURT.BACKBOARD_H, 0.06),
      new THREE.MeshPhysicalMaterial({
        color: 0xeaf4ff,
        transparent: true,
        opacity: 0.62,
        roughness: 0.14,
        metalness: 0.05,
      })
    );
    boardMesh.castShadow = true;
    this.backboardGroup.add(boardMesh);

    // White border frame & orange shooter's square
    const borderMat = new THREE.MeshBasicMaterial({ color: 0xfff5e6 });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(COURT.BACKBOARD_W, 0.06, 0.075), borderMat);
    topBar.position.y = COURT.BACKBOARD_H * 0.5;
    const botBar = topBar.clone();
    botBar.position.y = -COURT.BACKBOARD_H * 0.5;
    const sideBarL = new THREE.Mesh(new THREE.BoxGeometry(0.06, COURT.BACKBOARD_H, 0.075), borderMat);
    sideBarL.position.x = -COURT.BACKBOARD_W * 0.5;
    const sideBarR = sideBarL.clone();
    sideBarR.position.x = COURT.BACKBOARD_W * 0.5;
    this.backboardGroup.add(topBar, botBar, sideBarL, sideBarR);

    const sqMat = new THREE.MeshBasicMaterial({ color: 0xff5a36 });
    const sqTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.08), sqMat);
    sqTop.position.set(0, -0.05, 0.01);
    const sqBot = sqTop.clone();
    sqBot.position.set(0, -0.45, 0.01);
    const sqL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.08), sqMat);
    sqL.position.set(-0.27, -0.25, 0.01);
    const sqR = sqL.clone();
    sqR.position.set(0.27, -0.25, 0.01);
    this.backboardGroup.add(sqTop, sqBot, sqL, sqR);

    this.scene.add(this.backboardGroup);

    // Spring-mounted Orange Rim Group (pivots from back bracket)
    this.rimPivot = new THREE.Group();
    this.rimPivot.position.set(COURT.RIM_POS.x, COURT.RIM_POS.y, COURT.BACKBOARD_Z + 0.14);

    const rimMat = new THREE.MeshStandardMaterial({ color: 0xff551a, metalness: 0.55, roughness: 0.3 });
    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(COURT.RIM_RADIUS, 0.024, 10, 28), rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.set(0, 0, COURT.RIM_POS.z - (COURT.BACKBOARD_Z + 0.14));
    rimMesh.castShadow = true;
    this.rimPivot.add(rimMesh);

    // Animated Low-Poly Net (open truncated cone wireframe + translucent mesh)
    this.netGeo = new THREE.CylinderGeometry(COURT.RIM_RADIUS * 0.96, COURT.RIM_RADIUS * 0.62, 0.46, 12, 3, true);
    this.netBasePos = this.netGeo.attributes.position.array.slice();
    const netMat = new THREE.MeshBasicMaterial({
      color: 0xfff5e6,
      wireframe: true,
      transparent: true,
      opacity: 0.88,
    });
    this.netMesh = new THREE.Mesh(this.netGeo, netMat);
    this.netMesh.position.set(0, -0.24, COURT.RIM_POS.z - (COURT.BACKBOARD_Z + 0.14));
    this.rimPivot.add(this.netMesh);

    this.scene.add(this.rimPivot);
  }

  _buildBall() {
    const tex = createBallTexture('classic');
    this.ballMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.52,
      metalness: 0.08,
    });
    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(COURT.BALL_RADIUS, 20, 14), this.ballMat);
    this.ballMesh.castShadow = true;
    this.scene.add(this.ballMesh);

    // Ground contact shadow ellipse for clear spatial depth perception
    this.ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.015;
    this.scene.add(this.ballShadow);
  }

  _buildTrailPool() {
    const geo = new THREE.SphereGeometry(0.11, 8, 8);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xff9e2c, transparent: true, opacity: 0 });
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      this.scene.add(m);
      this.trailMeshes.push(m);
    }
  }

  updateBallStyle(ballStyle, trailStyle) {
    if (ballStyle && ballStyle !== this.currentBallStyle) {
      this.currentBallStyle = ballStyle;
      const oldMap = this.ballMat.map;
      this.ballMat.map = createBallTexture(ballStyle);
      this.ballMat.needsUpdate = true;
      if (oldMap) oldMap.dispose();
    }
    if (trailStyle) {
      this.currentTrailStyle = trailStyle;
    }
  }

  // -------------------------------------------------------------------------
  // Character Rig Builder (Low-Poly Stylized Proportions + Full Locker Support)
  // -------------------------------------------------------------------------
  createCharacterRig(profile, isBot = false) {
    const root = new THREE.Group();

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: profile.skinTone, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: profile.hairColor, roughness: 0.8 });
    const jerseyTex = createJerseyTexture(profile);
    const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.68 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: profile.jerseyAccent, roughness: 0.72 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: profile.shoeColor, roughness: 0.48 });

    // Legs & detachable sneakers
    const legGeo = new THREE.BoxGeometry(0.19, 0.56, 0.19);
    const legL = new THREE.Mesh(legGeo, skinMat);
    legL.position.set(-0.15, 0.42, 0);
    legL.castShadow = true;
    const legR = legL.clone();
    legR.position.x = 0.15;
    bodyPivot.add(legL, legR);

    const shoeGeo = new THREE.BoxGeometry(0.22, 0.16, 0.36);
    const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
    shoeL.position.set(-0.15, 0.08, 0.06);
    shoeL.castShadow = true;
    const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
    shoeR.position.set(0.15, 0.08, 0.06);
    shoeR.castShadow = true;
    bodyPivot.add(shoeL, shoeR);

    // Shorts
    const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.34), shortsMat);
    shorts.position.set(0, 0.78, 0);
    shorts.castShadow = true;
    bodyPivot.add(shorts);

    // Torso (custom jersey texture!)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.66, 12), jerseyMat);
    torso.position.set(0, 1.24, 0);
    torso.rotation.y = -Math.PI / 2;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Arms (pivoted at shoulders)
    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.34, 1.48, 0);
    const armGeo = new THREE.BoxGeometry(0.15, 0.58, 0.15);
    const armLMesh = new THREE.Mesh(armGeo, skinMat);
    armLMesh.position.set(0, -0.26, 0);
    armLMesh.castShadow = true;
    const sleeveMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.168, 0.44, 0.168),
      new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.6 })
    );
    sleeveMesh.position.set(0, -0.22, 0);
    armLPivot.add(armLMesh, sleeveMesh);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.34, 1.48, 0);
    const armRMesh = new THREE.Mesh(armGeo, skinMat);
    armRMesh.position.set(0, -0.26, 0);
    armRMesh.castShadow = true;
    armRPivot.add(armRMesh);

    bodyPivot.add(armLPivot, armRPivot);

    // Hand markers for exact 3D hitbox & ball attachment
    const handLMarker = new THREE.Object3D();
    handLMarker.position.set(0, -0.56, 0.05);
    armLPivot.add(handLMarker);

    const handRMarker = new THREE.Object3D();
    handRMarker.position.set(0, -0.56, 0.05);
    armRPivot.add(handRMarker);

    // Head group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.82, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.36), skinMat);
    head.castShadow = true;
    headGroup.add(head);

    // Expressive eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x141414 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.03), eyeMat);
    eyeL.position.set(-0.085, 0.04, 0.185);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.085;
    headGroup.add(eyeL, eyeR);

    // Accessories containers rebuilt on customization change
    const hairContainer = new THREE.Group();
    const beardContainer = new THREE.Group();
    const glassesContainer = new THREE.Group();
    const headbandMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.41, 0.07, 0.39),
      new THREE.MeshStandardMaterial({ color: profile.headbandColor || '#ff9e2c', roughness: 0.7 })
    );
    headbandMesh.position.set(0, 0.13, 0);
    headGroup.add(hairContainer, beardContainer, glassesContainer, headbandMesh);

    bodyPivot.add(headGroup);

    // Ground selection / stamina ring
    const ringGeo = new THREE.RingGeometry(0.46, 0.56, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isBot ? 0x24c4b5 : 0xff9e2c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const groundRing = new THREE.Mesh(ringGeo, ringMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.02;
    root.add(groundRing);

    // Takeover Fire Aura cylinder
    const auraMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.72, 2.2, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: isBot ? 0x24f0e2 : 0xff9e2c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    auraMesh.position.y = 1.1;
    root.add(auraMesh);

    const rig = {
      root,
      bodyPivot,
      headGroup,
      legL,
      legR,
      shoeL,
      shoeR,
      shorts,
      torso,
      armLPivot,
      armRPivot,
      handLMarker,
      handRMarker,
      sleeveMesh,
      hairContainer,
      beardContainer,
      glassesContainer,
      headbandMesh,
      groundRing,
      auraMesh,
      skinMat,
      hairMat,
      jerseyMat,
      shortsMat,
      shoeMat,
    };

    this.updateCharacterVisuals(rig, profile);
    this.scene.add(root);
    return rig;
  }

  updateCharacterVisuals(rig, profile) {
    if (!rig || !profile) return;
    rig.skinMat.color.set(profile.skinTone || '#c68652');
    rig.hairMat.color.set(profile.hairColor || '#1c1816');
    rig.shortsMat.color.set(profile.jerseyAccent || '#fff7eb');
    rig.shoeMat.color.set(profile.shoeColor || '#fff7eb');
    rig.sleeveMesh.visible = Boolean(profile.sleeve);
    rig.headbandMesh.visible = Boolean(profile.headband);
    rig.headbandMesh.material.color.set(profile.headbandColor || '#ff9e2c');

    // Update jersey CanvasTexture cleanly without leaking GPU memory
    const oldTex = rig.jerseyMat.map;
    rig.jerseyMat.map = createJerseyTexture(profile);
    rig.jerseyMat.needsUpdate = true;
    if (oldTex) oldTex.dispose();

    // Clear & rebuild hair
    rig.hairContainer.clear();
    if (profile.hairStyle === 'fade') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.14, 0.37), rig.hairMat);
      top.position.set(0, 0.24, -0.01);
      rig.hairContainer.add(top);
    } else if (profile.hairStyle === 'afro') {
      const afro = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), rig.hairMat);
      afro.position.set(0, 0.24, -0.02);
      rig.hairContainer.add(afro);
    } else if (profile.hairStyle === 'dreads') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.38), rig.hairMat);
      cap.position.set(0, 0.22, -0.01);
      rig.hairContainer.add(cap);
      for (let i = -2; i <= 2; i++) {
        const strand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), rig.hairMat);
        strand.position.set(i * 0.08, 0.08, -0.18);
        rig.hairContainer.add(strand);
      }
      [-0.2, 0.2].forEach((sx) => {
        const sideStrand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), rig.hairMat);
        sideStrand.position.set(sx, 0.08, -0.02);
        rig.hairContainer.add(sideStrand);
      });
    } else if (profile.hairStyle === 'buzz') {
      const buzz = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.07, 0.37), rig.hairMat);
      buzz.position.set(0, 0.21, 0);
      rig.hairContainer.add(buzz);
    }

    // Rebuild facial hair
    rig.beardContainer.clear();
    if (profile.facialHair === 'goatee') {
      const g = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.05), rig.hairMat);
      g.position.set(0, -0.12, 0.18);
      rig.beardContainer.add(g);
    } else if (profile.facialHair === 'full') {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.18), rig.hairMat);
      f.position.set(0, -0.12, 0.12);
      rig.beardContainer.add(f);
    } else if (profile.facialHair === 'mustache') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), rig.hairMat);
      m.position.set(0, -0.06, 0.185);
      rig.beardContainer.add(m);
    }

    // Rebuild glasses
    rig.glassesContainer.clear();
    if (profile.glasses === 'sport' || profile.glasses === 'shades') {
      const frameColor = profile.glasses === 'sport' ? 0x24c4b5 : 0x111216;
      const lensColor = profile.glasses === 'sport' ? 0xff9e2c : 0x050507;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.09, 0.06),
        new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.4, roughness: 0.2 })
      );
      bar.position.set(0, 0.04, 0.19);
      const lens = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.065, 0.07),
        new THREE.MeshStandardMaterial({ color: lensColor, metalness: 0.85, roughness: 0.1 })
      );
      lens.position.set(0, 0.04, 0.195);
      rig.glassesContainer.add(bar, lens);
    }
  }

  ensureRigs(playerProfile, botProfile) {
    if (!this.playerRig) {
      this.playerRig = this.createCharacterRig(playerProfile, false);
    } else {
      this.updateCharacterVisuals(this.playerRig, playerProfile);
    }
    if (!this.botRig) {
      this.botRig = this.createCharacterRig(botProfile, true);
    } else {
      this.updateCharacterVisuals(this.botRig, botProfile);
    }
    this.updateBallStyle(playerProfile.ballStyle, playerProfile.trail);
  }

  getHandWorldPos(isBot, side = 'right') {
    const rig = isBot ? this.botRig : this.playerRig;
    if (!rig) return { x: 0, y: 1.5, z: 0 };
    const marker = side === 'left' ? rig.handLMarker : rig.handRMarker;
    const v = new THREE.Vector3();
    marker.getWorldPosition(v);
    return { x: v.x, y: v.y, z: v.z };
  }

  projectToScreen(worldPos) {
    const v = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z);
    v.project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z >= -1 && v.z <= 1,
    };
  }

  // -------------------------------------------------------------------------
  // Camera & Juice Triggers
  // -------------------------------------------------------------------------
  setMode(mode) {
    this.camMode = mode;
    if (mode !== 'cinematic') this.cinematicTimer = 0;
  }

  rotateLockerPreview(deltaYaw) {
    this.lockerYaw += deltaYaw;
  }

  setClearZoneActive(active) {
    this.clearZoneActive = active;
  }

  triggerRimSlam(strength = 1.0) {
    this.rimVel -= strength * 6.5;
    this.boardShake = Math.min(0.28, 0.16 * strength);
    this.netSwishTimer = 0.72;
  }

  triggerNetSwish() {
    this.netSwishTimer = 0.65;
  }

  triggerShake(intensity = 0.25, duration = 0.26) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  triggerCinematic(targetPos, offset, duration = 0.75) {
    this.cinematicTarget.set(targetPos.x, targetPos.y + 1.1, targetPos.z);
    this.cinematicOffset.set(offset.x, offset.y, offset.z);
    this.cinematicTimer = duration;
  }

  spawnParticles(pos, count, colorHex, speed = 4.2, size = 0.12, life = 0.65, gravity = 9.0) {
    const geo = new THREE.BoxGeometry(size, size, size);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos.x, pos.y, pos.z);
      this.scene.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * sp,
        vy: speed * (0.45 + Math.random() * 0.75),
        vz: Math.sin(ang) * sp,
        life,
        maxLife: life,
        gravity,
      });
    }
  }

  spawnShockwave(pos, colorHex = 0xff9e2c, maxScale = 4.2) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.44, 28), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.05, pos.z);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: 0.55, maxLife: 0.55, maxScale });
  }

  spawnFlyingShoe(pos, colorHex) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 0.38),
      new THREE.MeshStandardMaterial({ color: colorHex || 0xffffff, roughness: 0.45 })
    );
    mesh.position.set(pos.x, 0.25, pos.z);
    mesh.castShadow = true;
    this.scene.add(mesh);
    const side = Math.random() > 0.5 ? 1 : -1;
    this.flyingShoes.push({
      mesh,
      vx: side * (3.2 + Math.random() * 2.0),
      vy: 4.5 + Math.random() * 1.6,
      vz: (Math.random() - 0.5) * 3.5,
      spinX: 11,
      spinZ: 9 * side,
      life: 3.4,
    });
  }

  spawnGreenFX(pos, fxType) {
    if (fxType === 'explosion_ring') {
      this.spawnShockwave(pos, 0x22e584, 4.8);
      this.spawnParticles({ x: pos.x, y: pos.y + 1.2, z: pos.z }, 18, 0x22e584, 5.2, 0.13, 0.72, 4.5);
    } else if (fxType === 'lightning_bolt') {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.16, 9.0, 6),
        new THREE.MeshBasicMaterial({ color: 0x7ef9ff, transparent: true, opacity: 0.95 })
      );
      bolt.position.set(pos.x, 4.5, pos.z);
      this.scene.add(bolt);
      this.lightningBolts.push({ mesh: bolt, life: 0.38, maxLife: 0.38 });
      this.spawnParticles({ x: pos.x, y: 0.4, z: pos.z }, 20, 0x7ef9ff, 6.2, 0.11, 0.55, 8.0);
    } else if (fxType === 'confetti') {
      const palette = [0x22e584, 0xffd166, 0xff6b35, 0x24c4b5, 0xffffff];
      palette.forEach((col) => {
        this.spawnParticles({ x: pos.x, y: pos.y + 2.4, z: pos.z }, 7, col, 4.6, 0.14, 1.35, 3.2);
      });
    } else if (fxType === 'flame_aura') {
      this.spawnParticles({ x: pos.x, y: pos.y + 0.6, z: pos.z }, 22, 0xff6b35, 3.8, 0.18, 0.78, -2.5);
      this.spawnParticles({ x: pos.x, y: pos.y + 0.8, z: pos.z }, 12, 0xffd166, 3.0, 0.14, 0.62, -3.5);
    } else if (fxType === 'meme_burst') {
      this.spawnShockwave(pos, 0xffd166, 5.2);
      this.spawnParticles({ x: pos.x, y: pos.y + 1.8, z: pos.z }, 16, 0xffd166, 5.6, 0.16, 0.9, 3.5);
    }
  }

  // -------------------------------------------------------------------------
  // Per-Frame Pose & World Update
  // -------------------------------------------------------------------------
  _animateRig(rig, entity, hasBall, dt) {
    if (!rig || !entity) return;
    rig.root.position.set(entity.pos.x, entity.pos.y, entity.pos.z);
    rig.root.rotation.y = entity.facing;

    // Missing sneaker visual toggle
    rig.shoeL.visible = !(entity.missingShoeTimer > 0 && entity.missingShoeSide === 'left');
    rig.shoeR.visible = !(entity.missingShoeTimer > 0 && entity.missingShoeSide === 'right');

    // Ground ring & takeover aura
    rig.groundRing.material.opacity = entity.takeoverTimer > 0 ? 0.95 : 0.62;
    rig.auraMesh.material.opacity =
      entity.takeoverTimer > 0 ? 0.22 + Math.sin(this.elapsed * 12) * 0.08 : 0;
    if (entity.takeoverTimer > 0) rig.auraMesh.rotation.y += dt * 4;

    const speed = Math.hypot(entity.vel.x, entity.vel.z);
    const runSwing = Math.sin(entity.dribblePhase * 2.1) * Math.min(0.65, speed * 0.11);

    // Defaults
    let bodyTiltX = 0;
    let bodyTiltZ = 0;
    let bodyDropY = 0;
    let armLX = -runSwing * 0.7;
    let armRX = runSwing * 0.7;
    let armLZ = -0.14;
    let armRZ = 0.14;

    if (entity.state === 'anklebroken') {
      // Dramatic comic slip-fall backward!
      bodyTiltX = -1.25;
      bodyTiltZ = Math.sin(this.elapsed * 18) * 0.18;
      bodyDropY = -0.45;
      armLX = -2.2;
      armRX = -2.1;
      armLZ = -0.7;
      armRZ = 0.7;
    } else if (entity.state === 'posterized') {
      bodyTiltX = -1.38;
      bodyDropY = -0.5;
      armLX = -2.6;
      armRX = -2.6;
    } else if (entity.state === 'staggered') {
      bodyTiltX = -0.25;
      bodyTiltZ = Math.sin(this.elapsed * 24) * 0.26;
      armLZ = -0.8;
      armRZ = 0.8;
    } else if (entity.state === 'dunking') {
      const p = entity.dunkState.progress;
      const t = entity.dunkState.type;
      bodyTiltX = 0.28;
      if (t === 'windmill') {
        armRX = -p * Math.PI * 2.4;
        armLX = -1.1;
      } else if (t === 'power_two_hand') {
        armRX = -2.75;
        armLX = -2.75;
      } else if (t === 'tomahawk') {
        armRX = p < 0.55 ? -3.1 : -1.8;
        armLX = -0.5;
      } else {
        // 360 dunk
        armRX = -2.65;
        armLX = -1.5;
      }
    } else if (entity.state === 'shooting') {
      const t = Math.min(1, entity.shotState.holdTime / Math.max(0.1, entity.shotState.idealTime));
      bodyDropY = t < 0.55 ? -0.14 : 0.22 * (t - 0.55);
      armRX = -2.55 * t;
      armLX = -2.25 * t;
    } else if (entity.state === 'pump_fake') {
      armRX = -1.75;
      armLX = -1.65;
      bodyDropY = -0.08;
    } else if (entity.state === 'blocking') {
      armRX = -2.9;
      armLX = -2.75;
    } else if (entity.state === 'stealing') {
      bodyTiltX = 0.35;
      armRX = -1.55;
      armRZ = -0.45;
    } else if (entity.isClampsActive) {
      bodyDropY = -0.18;
      bodyTiltX = 0.18;
      armLZ = -0.95;
      armRZ = 0.95;
      armLX = -0.55;
      armRX = -0.55;
    } else if (entity.isContesting) {
      armRX = -2.7;
      armLX = -2.4;
    } else if (hasBall) {
      // Dribble arm pump
      const bounce = Math.abs(Math.sin(entity.dribblePhase * 1.45));
      if (entity.dribbleHand === 'right') {
        armRX = -0.45 - bounce * 0.45;
        armRZ = 0.38;
      } else {
        armLX = -0.45 - bounce * 0.45;
        armLZ = -0.38;
      }
    }

    if (entity.missingShoeTimer > 0 && !['anklebroken', 'posterized'].includes(entity.state)) {
      bodyTiltZ += Math.sin(this.elapsed * 12) * 0.12;
    }

    rig.bodyPivot.position.y = bodyDropY;
    rig.bodyPivot.rotation.x = bodyTiltX;
    rig.bodyPivot.rotation.z = bodyTiltZ;
    rig.legL.rotation.x = runSwing;
    rig.legR.rotation.x = -runSwing;
    rig.shoeL.position.z = 0.06 + runSwing * 0.14;
    rig.shoeR.position.z = 0.06 - runSwing * 0.14;
    rig.armLPivot.rotation.x = armLX;
    rig.armLPivot.rotation.z = armLZ;
    rig.armRPivot.rotation.x = armRX;
    rig.armRPivot.rotation.z = armRZ;
  }

  _updateTrail(ballPos, isActive, dt) {
    if (this.currentTrailStyle === 'none' || !isActive) {
      this.trailPoints.length = 0;
      this.trailMeshes.forEach((m) => (m.visible = false));
      return;
    }

    this.trailPoints.unshift({ x: ballPos.x, y: ballPos.y, z: ballPos.z });
    if (this.trailPoints.length > this.trailMeshes.length) this.trailPoints.pop();

    const rainbow = [0xff4242, 0xff9e2c, 0xffd166, 0x22e584, 0x24c4b5, 0x5c8df6];

    for (let i = 0; i < this.trailMeshes.length; i++) {
      const m = this.trailMeshes[i];
      const pt = this.trailPoints[i];
      if (!pt) {
        m.visible = false;
        continue;
      }
      const frac = 1 - i / this.trailMeshes.length;
      m.visible = true;
      m.position.set(pt.x, pt.y, pt.z);
      if (this.currentTrailStyle === 'lightning') {
        m.position.x += (Math.random() - 0.5) * 0.14;
        m.position.y += (Math.random() - 0.5) * 0.14;
        m.material.color.setHex(i % 2 === 0 ? 0x7ef9ff : 0xffffff);
      } else if (this.currentTrailStyle === 'rainbow') {
        m.material.color.setHex(rainbow[i % rainbow.length]);
      } else if (this.currentTrailStyle === 'neon_ribbon') {
        m.material.color.setHex(0x22e584);
      } else if (this.currentTrailStyle === 'pixel_smoke') {
        m.material.color.setHex(i % 2 === 0 ? 0xd8d8d8 : 0x787e88);
      } else {
        // flames
        m.material.color.setHex(i < 5 ? 0xffe066 : 0xff5a1f);
      }
      const s = frac * (this.currentTrailStyle === 'pixel_smoke' ? 1.35 : 0.98);
      m.scale.set(s, s, s);
      m.material.opacity = frac * 0.72;
    }
  }

  _updateEffects(dt) {
    // Clear-Zone glowing pulse on 3PT arc
    if (this.clearRingMat) {
      const targetOp = this.clearZoneActive ? 0.52 + Math.sin(this.elapsed * 7) * 0.25 : 0;
      this.clearRingMat.opacity += (targetOp - this.clearRingMat.opacity) * Math.min(1, dt * 8);
    }

    // Rim spring physics
    const k = 120;
    const damp = 10;
    this.rimVel += (-k * this.rimSpring - damp * this.rimVel) * dt;
    this.rimSpring += this.rimVel * dt;
    this.rimPivot.rotation.x = Math.max(-0.08, Math.min(0.45, -this.rimSpring));

    // Backboard shake
    if (this.boardShake > 0.001) {
      this.boardShake *= Math.pow(0.02, dt);
      this.backboardGroup.position.z =
        COURT.BACKBOARD_Z + Math.sin(this.elapsed * 55) * this.boardShake;
    } else {
      this.backboardGroup.position.z = COURT.BACKBOARD_Z;
    }

    // Animated net swish ripple
    if (this.netSwishTimer > 0) {
      this.netSwishTimer = Math.max(0, this.netSwishTimer - dt);
      const amp = this.netSwishTimer * 0.22;
      const posAttr = this.netGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = this.netBasePos[i * 3];
        const by = this.netBasePos[i * 3 + 1];
        const bz = this.netBasePos[i * 3 + 2];
        const weight = Math.max(0, (0.23 - by) / 0.46);
        const wave = Math.sin(this.elapsed * 22 + by * 10) * amp * weight;
        posAttr.setXYZ(i, bx * (1 + wave * 1.4), by + Math.abs(wave) * 0.2, bz * (1 + wave * 1.4));
      }
      posAttr.needsUpdate = true;
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.04, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - s.life / s.maxLife;
      const sc = 0.5 + p * s.maxScale;
      s.mesh.scale.set(sc, sc, 1);
      s.mesh.material.opacity = (1 - p) * 0.9;
    }

    // Lightning bolts
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const l = this.lightningBolts[i];
      l.life -= dt;
      if (l.life <= 0) {
        this.scene.remove(l.mesh);
        l.mesh.geometry.dispose();
        l.mesh.material.dispose();
        this.lightningBolts.splice(i, 1);
        continue;
      }
      l.mesh.material.opacity = (l.life / l.maxLife) * 0.95;
    }

    // Detached flying sneakers!
    for (let i = this.flyingShoes.length - 1; i >= 0; i--) {
      const fs = this.flyingShoes[i];
      fs.life -= dt;
      if (fs.life <= 0) {
        this.scene.remove(fs.mesh);
        fs.mesh.geometry.dispose();
        fs.mesh.material.dispose();
        this.flyingShoes.splice(i, 1);
        continue;
      }
      fs.vy -= 14.5 * dt;
      fs.mesh.position.x += fs.vx * dt;
      fs.mesh.position.y += fs.vy * dt;
      fs.mesh.position.z += fs.vz * dt;
      if (fs.mesh.position.y <= 0.08) {
        fs.mesh.position.y = 0.08;
        fs.vy = Math.abs(fs.vy) > 0.7 ? Math.abs(fs.vy) * 0.42 : 0;
        fs.vx *= 0.78;
        fs.vz *= 0.78;
        fs.spinX *= 0.5;
        fs.spinZ *= 0.5;
      } else {
        fs.mesh.rotation.x += fs.spinX * dt;
        fs.mesh.rotation.z += fs.spinZ * dt;
      }
    }
  }

  _updateCamera(player, bot, ballPhysics, dt) {
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (this.camMode === 'menu') {
      this.menuOrbit += dt * 0.14;
      desiredPos.set(Math.sin(this.menuOrbit) * 9.5, 4.6, 5.2 + Math.cos(this.menuOrbit) * 2.2);
      desiredLook.set(0, 1.8, -3.5);
    } else if (this.camMode === 'locker' && player) {
      // Split-screen preview: shift target slightly left so player sits in left half of screen
      const radius = 4.1;
      desiredPos.set(
        player.pos.x + Math.sin(this.lockerYaw) * radius + 0.85,
        1.75,
        player.pos.z + Math.cos(this.lockerYaw) * radius
      );
      desiredLook.set(player.pos.x + 0.72, 1.15, player.pos.z);
    } else if (this.cinematicTimer > 0) {
      this.cinematicTimer = Math.max(0, this.cinematicTimer - dt);
      desiredPos.copy(this.cinematicTarget).add(this.cinematicOffset);
      desiredLook.copy(this.cinematicTarget);
    } else if (player && bot) {
      // Classic consistent 2K Half-Court camera on +Z side looking toward basket (-Z)
      const focusX = player.pos.x * 0.62 + ballPhysics.pos.x * 0.38;
      const focusZ = Math.max(-3.6, Math.min(3.5, player.pos.z * 0.55 + ballPhysics.pos.z * 0.25 + bot.pos.z * 0.2));
      desiredPos.set(focusX * 0.58, 4.95 + Math.max(0, focusZ * 0.22), Math.max(4.4, focusZ + 7.2));
      desiredLook.set(focusX * 0.38, 1.35, Math.min(-2.2, focusZ - 3.6));
    }

    const lerpRate = this.cinematicTimer > 0 ? 9.0 : this.camMode === 'locker' ? 10.0 : 5.2;
    this.camPos.lerp(desiredPos, Math.min(1, dt * lerpRate));
    this.camLook.lerp(desiredLook, Math.min(1, dt * lerpRate));

    this.camera.position.copy(this.camPos);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const s = this.shakeIntensity * (this.shakeTimer / 0.26);
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }

    this.camera.lookAt(this.camLook);
  }

  render(dt, player, bot, ballPhysics) {
    this.elapsed += dt;

    this._animateRig(this.playerRig, player, ballPhysics.owner === 'player', dt);
    this._animateRig(this.botRig, bot, ballPhysics.owner === 'bot', dt);

    // Position basketball mesh
    if (ballPhysics.mode === 'held' && ballPhysics.owner) {
      const ownerEnt = ballPhysics.owner === 'player' ? player : bot;
      const ownerIsBot = ballPhysics.owner === 'bot';
      const handPos = this.getHandWorldPos(ownerIsBot, ownerEnt.dribbleHand);
      const dribbleDip =
        ownerEnt.state === 'shooting' || ownerEnt.state === 'pump_fake'
          ? 0
          : Math.abs(Math.sin(ownerEnt.dribblePhase * 1.45)) * Math.max(0.2, handPos.y - COURT.BALL_RADIUS);
      ballPhysics.pos.x = handPos.x + Math.sin(ownerEnt.facing) * 0.16;
      ballPhysics.pos.z = handPos.z + Math.cos(ownerEnt.facing) * 0.16;
      ballPhysics.pos.y =
        ownerEnt.state === 'shooting' || ownerEnt.state === 'pump_fake'
          ? Math.max(1.5, handPos.y + 0.12)
          : Math.max(COURT.BALL_RADIUS, handPos.y - dribbleDip * 0.92);
    }

    // In Locker Room preview hold ball casually beside hip
    if (this.camMode === 'locker' && player && this.playerRig) {
      this.ballMesh.position.set(player.pos.x + 0.55, 0.96 + Math.sin(this.elapsed * 2.5) * 0.04, player.pos.z + 0.25);
      this.ballMesh.rotation.y += dt * 1.5;
    } else {
      this.ballMesh.position.set(ballPhysics.pos.x, ballPhysics.pos.y, ballPhysics.pos.z);
      this.ballMesh.rotation.x += ballPhysics.spin.x * dt;
      this.ballMesh.rotation.y += ballPhysics.spin.y * dt;
      this.ballMesh.rotation.z += ballPhysics.spin.z * dt;
    }

    // Ball ground shadow scales subtly with height
    this.ballShadow.position.x = this.ballMesh.position.x;
    this.ballShadow.position.z = this.ballMesh.position.z;
    const sc = Math.max(0.45, 1.15 - this.ballMesh.position.y * 0.1);
    this.ballShadow.scale.set(sc, sc, 1);

    // Ball trail visible on shots, passes, dunks, or Takeover
    const trailActive =
      this.camMode !== 'locker' &&
      (ballPhysics.mode === 'shot' ||
        ballPhysics.mode === 'pass' ||
        ballPhysics.mode === 'dunk_attached' ||
        (ballPhysics.owner === 'player' && player && player.takeoverTimer > 0));
    this._updateTrail(this.ballMesh.position, trailActive, dt);

    this._updateEffects(dt);
    this._updateCamera(player, bot, ballPhysics, dt);
    this.renderer.render(this.scene, this.camera);
  }
}
