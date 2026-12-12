import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _targetVec = new THREE.Vector3();

function createEventCardTexture(
  title: string,
  meta: string,
  accentHex: string,
  seatsLabel: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Card surface background
    const grad = ctx.createLinearGradient(0, 0, 512, 320);
    grad.addColorStop(0, '#151A2B');
    grad.addColorStop(1, '#0B0F1D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 320);

    // Subtle geometric grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 32; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }

    // Accent bar
    ctx.fillStyle = accentHex;
    ctx.fillRect(32, 36, 56, 4);

    // Metadata line
    ctx.fillStyle = '#A5ADC0';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(meta, 32, 74);

    // Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    const words = title.split(' ');
    let line = '';
    let y = 130;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 440) {
        ctx.fillText(line, 32, y);
        line = word;
        y += 40;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 32, y);

    // Bottom separator & seat metric
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(32, 246);
    ctx.lineTo(480, 246);
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(seatsLabel, 32, 282);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildFloatingCardGroup(
  title: string,
  meta: string,
  accentHex: string,
  seatsLabel: string,
  maxAnisotropy: number
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const texture = createEventCardTexture(title, meta, accentHex, seatsLabel);
  texture.anisotropy = maxAnisotropy;

  const frameGeo = new THREE.BoxGeometry(2.35, 1.5, 0.08);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x151a2b,
    roughness: 0.35,
    metalness: 0.65,
  });
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  group.add(frameMesh);

  const faceGeo = new THREE.PlaneGeometry(2.2, 1.36);
  const faceMat = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.1,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = 0.043;
  group.add(faceMesh);

  const rimGeo = new THREE.BoxGeometry(2.38, 1.53, 0.02);
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.25,
    metalness: 0.8,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.z = -0.025;
  group.add(rimMesh);

  const pinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12);
  const pinMat = new THREE.MeshStandardMaterial({
    color: 0xd0d6e6,
    roughness: 0.2,
    metalness: 0.9,
  });
  const offsets: Array<[number, number]> = [
    [-1.08, 0.66],
    [1.08, 0.66],
    [-1.08, -0.66],
    [1.08, -0.66],
  ];
  for (const [px, py] of offsets) {
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(px, py, 0.01);
    group.add(pin);
  }

  return {
    group,
    dispose: () => {
      texture.dispose();
      frameGeo.dispose();
      frameMat.dispose();
      faceGeo.dispose();
      faceMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      pinGeo.dispose();
      pinMat.dispose();
    },
  };
}

export function HeroCampusScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    const onContextRestored = () => {
      setFallbackMode(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080b16, 0.036);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    const applyCameraFraming = (w: number, h: number) => {
      const aspect = w / h;
      camera.aspect = aspect;
      if (aspect < 1.0) {
        camera.fov = 44;
        camera.position.z = 11.4;
      } else if (aspect < 1.3) {
        camera.fov = 42;
        camera.position.z = 9.8;
      } else {
        camera.fov = 42;
        camera.position.z = 9.2;
      }
      camera.updateProjectionMatrix();
    };
    camera.position.set(0, 0.55, 9.2);
    applyCameraFraming(width, height);

    // 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0x88b8ff, 0x080b16, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.0);
    keyLight.position.set(5, 7, 6);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x815bff, 1.5);
    rimLight.position.set(-6, 3, -4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x42c8f5, 0.9);
    fillLight.position.set(4, -3, 2);
    scene.add(fillLight);

    // Composite central Campus Pavilion Beacon (6 parts)
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0.2, -0.1, 0);

    const baseGeo = new THREE.CylinderGeometry(1.35, 1.55, 0.24, 32);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x101626,
      roughness: 0.75,
      metalness: 0.25,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -1.65;
    beaconGroup.add(baseMesh);

    const collarGeo = new THREE.TorusGeometry(1.38, 0.045, 16, 48);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x9aa6c4,
      roughness: 0.22,
      metalness: 0.92,
    });
    const collarMesh = new THREE.Mesh(collarGeo, collarMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = -1.5;
    beaconGroup.add(collarMesh);

    const crystalGeo = new THREE.OctahedronGeometry(1.05, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x9980ff,
      roughness: 0.12,
      metalness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.48 : 1,
      ior: 1.5,
      thickness: 1.1,
      clearcoat: 1,
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.position.y = 0.05;
    beaconGroup.add(crystalMesh);

    const coreGeo = new THREE.OctahedronGeometry(0.48, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x42c8f5,
      emissive: 0x42c8f5,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.4,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.05;
    beaconGroup.add(coreMesh);

    const orbitRingGeo = new THREE.TorusGeometry(1.78, 0.03, 16, 64);
    const orbitRingMat = new THREE.MeshStandardMaterial({
      color: 0x815bff,
      roughness: 0.28,
      metalness: 0.85,
    });
    const orbitRing1 = new THREE.Mesh(orbitRingGeo, orbitRingMat);
    orbitRing1.rotation.set(Math.PI / 3, 0.4, 0.2);
    beaconGroup.add(orbitRing1);

    const orbitRing2 = new THREE.Mesh(orbitRingGeo, collarMat);
    orbitRing2.scale.setScalar(0.86);
    orbitRing2.rotation.set(-Math.PI / 3.4, -0.5, 0.1);
    beaconGroup.add(orbitRing2);

    scene.add(beaconGroup);

    // 3 Floating Event Cards
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const cardSpecs = [
      {
        title: 'Horizon Hack 2026 Buildathon',
        meta: 'HACKATHONS · NORTH ATRIUM',
        accent: '#815BFF',
        seats: '38 SEATS LEFT',
        pos: new THREE.Vector3(-1.7, 0.98, 0.85),
        rot: new THREE.Euler(0.08, 0.3, -0.04),
      },
      {
        title: 'Autonomous Robotics Trials',
        meta: 'TECHNICAL · LAB BLOCK C',
        accent: '#42C8F5',
        seats: '26 SEATS LEFT',
        pos: new THREE.Vector3(1.75, -0.45, 1.05),
        rot: new THREE.Euler(-0.06, -0.32, 0.04),
      },
      {
        title: 'Solstice Cultural Amphitheater',
        meta: 'CULTURAL · MAIN STAGE',
        accent: '#A78BFA',
        seats: '132 SEATS LEFT',
        pos: new THREE.Vector3(-1.1, -1.2, 1.5),
        rot: new THREE.Euler(-0.08, 0.22, 0.03),
      },
    ];

    const floatingCards = cardSpecs.map((spec) => {
      const built = buildFloatingCardGroup(spec.title, spec.meta, spec.accent, spec.seats, maxAniso);
      built.group.position.copy(spec.pos);
      built.group.rotation.copy(spec.rot);
      scene.add(built.group);
      return { ...built, basePos: spec.pos, baseRot: spec.rot };
    });

    // Instanced subtle constellation nodes
    const nodeCount = 42;
    const nodeGeo = new THREE.OctahedronGeometry(0.045, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x9eb4ff,
      roughness: 0.35,
      metalness: 0.7,
    });
    const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2;
      const radius = 2.6 + (i % 5) * 0.55;
      dummy.position.set(
        Math.cos(angle) * radius,
        ((i % 7) - 3) * 0.55,
        Math.sin(angle) * radius - 1.5
      );
      const s = 0.65 + (i % 4) * 0.25;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      instancedNodes.setMatrixAt(i, dummy.matrix);
    }
    instancedNodes.instanceMatrix.needsUpdate = true;
    instancedNodes.computeBoundingSphere();
    scene.add(instancedNodes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      applyCameraFraming(w, h);
      renderer.setSize(w, h);
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function renderFrame(now: number) {
      if (disposed) return;
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      crystalMesh.rotation.y = elapsed * 0.28;
      coreMesh.rotation.y = -elapsed * 0.45;
      orbitRing1.rotation.z = elapsed * 0.2;
      orbitRing2.rotation.z = -elapsed * 0.16;
      instancedNodes.rotation.y = elapsed * 0.04;

      floatingCards.forEach((card, idx) => {
        const phase = elapsed * 0.9 + idx * 2.1;
        card.group.position.y = card.basePos.y + Math.sin(phase) * 0.12;
        card.group.rotation.y = card.baseRot.y + Math.sin(phase * 0.6) * 0.06;
      });

      const targetCamX = pointerRef.current.x * 0.4;
      const targetCamY = 0.55 - pointerRef.current.y * 0.3;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4, dt);
      _targetVec.set(0, 0, 0);
      camera.lookAt(_targetVec);

      renderer.render(scene, camera);

      if (!prefersReducedMotion) {
        if (isSoftwareGl) {
          afterDraw(() => renderFrame(performance.now()));
        } else {
          frameId = requestAnimationFrame(renderFrame);
        }
      }
    }

    if (prefersReducedMotion) {
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    } else {
      frameId = requestAnimationFrame(renderFrame);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      floatingCards.forEach((c) => c.dispose());
      baseGeo.dispose();
      baseMat.dispose();
      collarGeo.dispose();
      collarMat.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      orbitRingGeo.dispose();
      orbitRingMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  if (fallbackMode) {
    return (
      <div
        data-testid="hero-3d-fallback"
        className="relative flex h-full min-h-[380px] w-full items-center justify-center rounded-2xl border border-white/10 bg-[#101626] p-8"
      >
        <svg viewBox="0 0 400 300" className="h-64 w-full max-w-md" aria-hidden="true">
          <defs>
            <linearGradient id="cc-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#815BFF" />
              <stop offset="100%" stopColor="#42C8F5" />
            </linearGradient>
          </defs>
          <circle cx="200" cy="150" r="95" fill="none" stroke="url(#cc-grad)" strokeWidth="1.5" strokeOpacity="0.45" />
          <circle cx="200" cy="150" r="62" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.18" />
          <polygon points="200,72 252,150 200,228 148,150" fill="#151A2B" stroke="#815BFF" strokeWidth="2" />
          <rect x="46" y="48" width="128" height="72" rx="8" fill="#151A2B" stroke="rgba(255,255,255,0.14)" />
          <rect x="228" y="176" width="128" height="72" rx="8" fill="#151A2B" stroke="rgba(66,200,245,0.4)" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="hero-3d-canvas"
      className="h-full min-h-[380px] w-full select-none"
      aria-label="Interactive 3D CampusConnect event showcase"
    />
  );
}
