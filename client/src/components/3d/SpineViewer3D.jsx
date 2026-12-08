/**
 * MediGuide AI — Cinematic Animated Spine Experience
 *
 * Implements a true 33-vertebra orthopedic spine with sequential scanning reveal:
 * - 7 Cervical (C1–C7)
 * - 12 Thoracic (T1–T12)
 * - 5 Lumbar (L1–L5)
 * - Sacrum & Coccyx
 * Features intervertebral discs, central spinal cord with pulsing neural action potentials,
 * laser scanning line, region inspection, zoom, play/pause, and educational telemetry.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { SPINE_SEGMENTS } from '../../utils/biomarkerAnatomyMap';
import {
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Activity,
  Layers,
  ChevronRight,
  Info,
} from 'lucide-react';
import './SpineViewer3D.css';

// Master list of all 24 individual articulating vertebrae + Sacrum + Coccyx
const ALL_VERTEBRAE = [
  // Cervical (7)
  { id: 'C1', name: 'C1 Atlas', region: 'cervical', yPos: 2.3, width: 0.16, depth: 0.14 },
  { id: 'C2', name: 'C2 Axis', region: 'cervical', yPos: 2.18, width: 0.165, depth: 0.15 },
  { id: 'C3', name: 'C3', region: 'cervical', yPos: 2.06, width: 0.17, depth: 0.155 },
  { id: 'C4', name: 'C4', region: 'cervical', yPos: 1.94, width: 0.175, depth: 0.16 },
  { id: 'C5', name: 'C5', region: 'cervical', yPos: 1.82, width: 0.18, depth: 0.165 },
  { id: 'C6', name: 'C6', region: 'cervical', yPos: 1.70, width: 0.185, depth: 0.17 },
  { id: 'C7', name: 'C7 Prominens', region: 'cervical', yPos: 1.58, width: 0.19, depth: 0.175 },

  // Thoracic (12)
  { id: 'T1', name: 'T1', region: 'thoracic', yPos: 1.45, width: 0.20, depth: 0.18 },
  { id: 'T2', name: 'T2', region: 'thoracic', yPos: 1.33, width: 0.205, depth: 0.185 },
  { id: 'T3', name: 'T3', region: 'thoracic', yPos: 1.21, width: 0.21, depth: 0.19 },
  { id: 'T4', name: 'T4', region: 'thoracic', yPos: 1.09, width: 0.215, depth: 0.195 },
  { id: 'T5', name: 'T5', region: 'thoracic', yPos: 0.97, width: 0.22, depth: 0.20 },
  { id: 'T6', name: 'T6', region: 'thoracic', yPos: 0.85, width: 0.225, depth: 0.205 },
  { id: 'T7', name: 'T7', region: 'thoracic', yPos: 0.73, width: 0.23, depth: 0.21 },
  { id: 'T8', name: 'T8', region: 'thoracic', yPos: 0.61, width: 0.235, depth: 0.215 },
  { id: 'T9', name: 'T9', region: 'thoracic', yPos: 0.49, width: 0.24, depth: 0.22 },
  { id: 'T10', name: 'T10', region: 'thoracic', yPos: 0.37, width: 0.245, depth: 0.225 },
  { id: 'T11', name: 'T11', region: 'thoracic', yPos: 0.25, width: 0.25, depth: 0.23 },
  { id: 'T12', name: 'T12', region: 'thoracic', yPos: 0.13, width: 0.255, depth: 0.235 },

  // Lumbar (5)
  { id: 'L1', name: 'L1', region: 'lumbar', yPos: 0.0, width: 0.265, depth: 0.245 },
  { id: 'L2', name: 'L2', region: 'lumbar', yPos: -0.14, width: 0.275, depth: 0.255 },
  { id: 'L3', name: 'L3', region: 'lumbar', yPos: -0.28, width: 0.285, depth: 0.265 },
  { id: 'L4', name: 'L4', region: 'lumbar', yPos: -0.42, width: 0.295, depth: 0.275 },
  { id: 'L5', name: 'L5', region: 'lumbar', yPos: -0.56, width: 0.305, depth: 0.285 },

  // Sacrum & Coccyx
  { id: 'Sacrum', name: 'Sacrum (S1-S5)', region: 'sacrum_coccyx', yPos: -0.78, width: 0.32, depth: 0.22 },
  { id: 'Coccyx', name: 'Coccyx (Tailbone)', region: 'sacrum_coccyx', yPos: -1.02, width: 0.14, depth: 0.12 },
];

export default function SpineViewer3D({ onSelectVertebra = null }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const spineGroupRef = useRef(null);
  const scanLaserRef = useRef(null);
  const vertebraMeshesRef = useRef({});
  const animFrameIdRef = useRef(null);

  // Animation States
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedVertebra, setSelectedVertebra] = useState(null);
  const [activeRegion, setActiveRegion] = useState('all'); // 'all' | 'cervical' | 'thoracic' | 'lumbar' | 'sacrum_coccyx'
  const [scanProgress, setScanProgress] = useState(0); // 0 to 1
  const [currentLevelInfo, setCurrentLevelInfo] = useState(ALL_VERTEBRAE[0]);

  const scanProgressRef = useRef(0);
  const isPlayingRef = useRef(true);
  const targetCameraPosRef = useRef(new THREE.Vector3(0, 0.6, 3.2));
  const targetLookAtRef = useRef(new THREE.Vector3(0, 0.6, 0));
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const spineRotationRef = useRef({ x: 0, y: 0.2 });

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 560;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera focused on spine
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 0.6, 3.2);
    cameraRef.current = camera;

    // 3. Renderer with ACES Filmic Tone Mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    rendererRef.current = renderer;

    container.replaceChildren(renderer.domElement);

    // 4. Lighting: Electric Cyan & Deep Sapphire
    const ambientLight = new THREE.AmbientLight(0x061524, 2.5);
    scene.add(ambientLight);

    const keyCyan = new THREE.DirectionalLight(0x00f5ff, 3.0);
    keyCyan.position.set(2, 3, 3);
    scene.add(keyCyan);

    const rimViolet = new THREE.DirectionalLight(0xa855f7, 2.4);
    rimViolet.position.set(-2, 1, -2);
    scene.add(rimViolet);

    const spineBackLight = new THREE.PointLight(0x38bdf8, 2.0, 8);
    spineBackLight.position.set(0, 0.5, -1.2);
    scene.add(spineBackLight);

    // 5. Master Spine Group
    const spineGroup = new THREE.Group();
    spineGroup.rotation.y = 0.2; // Slight 3/4 medical angle
    scene.add(spineGroup);
    spineGroupRef.current = spineGroup;

    // 6. Translucent Human Body Outline (for anatomical context)
    const bodyGhostMat = new THREE.MeshPhysicalMaterial({
      color: 0x071e33,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.08,
      transparent: true,
      opacity: 0.18,
      wireframe: true,
      depthWrite: false,
    });
    const torsoGhost = new THREE.CylinderGeometry(0.52, 0.44, 2.8, 16);
    torsoGhost.scale(1.2, 1, 0.6);
    const ghostMesh = new THREE.Mesh(torsoGhost, bodyGhostMat);
    ghostMesh.position.set(0, 0.6, 0);
    spineGroup.add(ghostMesh);

    // 7. Vertebrae & Discs Assembly
    const vertebraMeshes = {};

    ALL_VERTEBRAE.forEach((vert, idx) => {
      const vGroup = new THREE.Group();
      vGroup.userData = { vertebraId: vert.id, index: idx, region: vert.region };

      // Base bone / metallic material
      const vertMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x00f5ff,
        emissiveIntensity: 0.15, // Starts dark, illuminates with scan
        roughness: 0.35,
        metalness: 0.2,
      });

      // Vertebral Body (Anterior drum cylinder)
      const bodyGeom = new THREE.CylinderGeometry(
        vert.width * 0.45,
        vert.width * 0.48,
        0.065,
        14
      );
      bodyGeom.rotateZ(Math.PI / 2);
      const bodyMesh = new THREE.Mesh(bodyGeom, vertMat);
      bodyMesh.position.set(0, vert.yPos, 0.04);
      vGroup.add(bodyMesh);

      // Posterior Neural Arch & Spinous Process (The visible ridge of the back)
      const spinousGeom = new THREE.BoxGeometry(0.04, 0.04, 0.14);
      const spinousMesh = new THREE.Mesh(spinousGeom, vertMat);
      spinousMesh.position.set(0, vert.yPos - 0.01, -0.07);
      spinousMesh.rotation.x = -0.25;
      vGroup.add(spinousMesh);

      // Transverse Processes (Bilateral lateral wings)
      const transGeom = new THREE.BoxGeometry(vert.width * 1.1, 0.03, 0.05);
      const transMesh = new THREE.Mesh(transGeom, vertMat);
      transMesh.position.set(0, vert.yPos, -0.02);
      vGroup.add(transMesh);

      // Intervertebral Disc (between vertebrae)
      if (idx < ALL_VERTEBRAE.length - 2) {
        const discGeom = new THREE.CylinderGeometry(
          vert.width * 0.4,
          vert.width * 0.42,
          0.035,
          12
        );
        discGeom.rotateZ(Math.PI / 2);
        const discMat = new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          emissive: 0x0284c7,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.75,
        });
        const discMesh = new THREE.Mesh(discGeom, discMat);
        discMesh.position.set(0, vert.yPos - 0.055, 0.04);
        vGroup.add(discMesh);
      }

      spineGroup.add(vGroup);
      vertebraMeshes[vert.id] = { group: vGroup, material: vertMat, vert };
    });

    vertebraMeshesRef.current = vertebraMeshes;

    // 8. Spinal Cord Neural Tube (Continuous luminous core)
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.45, -0.02),
      new THREE.Vector3(0, 1.45, 0.01),
      new THREE.Vector3(0, 0.2, -0.02),
      new THREE.Vector3(0, -0.6, -0.01),
      new THREE.Vector3(0, -1.05, 0),
    ]);
    const cordGeom = new THREE.TubeGeometry(cordCurve, 40, 0.018, 10, false);
    const cordMat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff,
      transparent: true,
      opacity: 0.9,
    });
    const cordMesh = new THREE.Mesh(cordGeom, cordMat);
    spineGroup.add(cordMesh);

    // 9. Laser Scanning Beam Plane
    const laserGeom = new THREE.PlaneGeometry(1.6, 0.03);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const laserMesh = new THREE.Mesh(laserGeom, laserMat);
    laserMesh.position.set(0, 2.5, 0);
    spineGroup.add(laserMesh);
    scanLaserRef.current = laserMesh;

    // ── Mouse Drag Controls ──────────────────────────────────────────────────
    const handlePointerDown = (e) => {
      isDraggingRef.current = true;
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e) => {
      if (isDraggingRef.current) {
        const deltaX = e.clientX - previousMousePositionRef.current.x;
        const deltaY = e.clientY - previousMousePositionRef.current.y;
        spineRotationRef.current.y += deltaX * 0.009;
        spineRotationRef.current.x = Math.max(
          -0.4,
          Math.min(0.4, spineRotationRef.current.x + deltaY * 0.009)
        );
        previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handlePointerUp = () => {
      isDraggingRef.current = false;
    };

    const handleWheel = (e) => {
      e.preventDefault();
      const zoomDelta = e.deltaY * 0.0025;
      targetCameraPosRef.current.z = Math.max(
        1.5,
        Math.min(5.0, targetCameraPosRef.current.z + zoomDelta)
      );
    };

    container.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('wheel', handleWheel, { passive: false });

    // Resize Handler
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const newWidth = container.clientWidth || 500;
      const newHeight = container.clientHeight || 560;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    // ── Animation Loop (throttled state updates + off-screen pause) ────────
    let elapsed = 0;
    let lastTimestamp = performance.now();
    let lastReportedPct = -1;
    let lastReportedIdx = -1;
    let isCanvasVisible = true;

    const animate = (now = performance.now()) => {
      if (!isCanvasVisible || document.hidden) {
        animFrameIdRef.current = null;
        return;
      }

      animFrameIdRef.current = requestAnimationFrame(animate);

      const delta = Math.min(0.05, (now - lastTimestamp) / 1000);
      lastTimestamp = now;
      elapsed += delta;

      // 1. Smooth rotation
      spineGroup.rotation.y = spineRotationRef.current.y;
      spineGroup.rotation.x = spineRotationRef.current.x;

      // 2. Camera Lerping
      camera.position.lerp(targetCameraPosRef.current, 0.08);
      camera.lookAt(targetLookAtRef.current);

      // 3. Sequential Scanning Beam
      if (isPlayingRef.current) {
        scanProgressRef.current += delta * 0.22;
        if (scanProgressRef.current > 1.1) {
          scanProgressRef.current = 0; // Loop scanning
        }
        const clamped = Math.min(1, scanProgressRef.current);
        const pct = Math.round(clamped * 25); // Update UI ~25 times per sweep instead of 60fps
        if (pct !== lastReportedPct) {
          lastReportedPct = pct;
          setScanProgress(clamped);
        }
      }

      // Position laser line (from y = 2.4 down to -1.1)
      const laserY = 2.4 - scanProgressRef.current * 3.5;
      if (scanLaserRef.current) {
        scanLaserRef.current.position.y = laserY;
      }

      // 4. Illuminate Vertebrae Sequentially based on laser position
      const totalV = ALL_VERTEBRAE.length;
      const activeIdx = Math.floor(scanProgressRef.current * totalV);

      if (activeIdx >= 0 && activeIdx < totalV && activeIdx !== lastReportedIdx) {
        lastReportedIdx = activeIdx;
        setCurrentLevelInfo(ALL_VERTEBRAE[activeIdx]);
      }

      ALL_VERTEBRAE.forEach((vert) => {
        const item = vertebraMeshesRef.current[vert.id];
        if (!item) return;

        const isScanned = vert.yPos >= laserY;
        const isSelected = selectedVertebra?.id === vert.id;
        const isCurrentLaser = Math.abs(vert.yPos - laserY) < 0.12;

        let targetEmissive = 0.15;
        if (isSelected) {
          targetEmissive = 1.8 + Math.sin(elapsed * 8) * 0.4;
        } else if (isCurrentLaser) {
          targetEmissive = 1.6;
        } else if (isScanned) {
          targetEmissive = 0.75;
        }

        item.material.emissiveIntensity = THREE.MathUtils.lerp(
          item.material.emissiveIntensity,
          targetEmissive,
          0.12
        );

        if (isSelected || isCurrentLaser) {
          item.material.emissive.setHex(0x00f5ff);
        } else if (isScanned) {
          if (vert.region === 'cervical') item.material.emissive.setHex(0x00e5ff);
          else if (vert.region === 'thoracic') item.material.emissive.setHex(0x38bdf8);
          else if (vert.region === 'lumbar') item.material.emissive.setHex(0x60a5fa);
          else item.material.emissive.setHex(0x818cf8);
        } else {
          item.material.emissive.setHex(0x1e3a5f);
        }
      });

      // Pulse spinal cord
      cordMat.opacity = 0.75 + Math.sin(elapsed * 5) * 0.25;

      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (!animFrameIdRef.current && isCanvasVisible && !document.hidden) {
        lastTimestamp = performance.now();
        animFrameIdRef.current = requestAnimationFrame(animate);
      }
    };

    const visibilityObserver = 'IntersectionObserver' in window
      ? new IntersectionObserver(
          ([entry]) => {
            isCanvasVisible = Boolean(entry?.isIntersecting);
            if (isCanvasVisible) startLoop();
          },
          { threshold: 0.01 }
        )
      : null;

    visibilityObserver?.observe(container);

    const handleVisibilityChange = () => {
      if (!document.hidden) startLoop();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    renderer.render(scene, camera);
    startLoop();

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      container.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Frame Selected Region / Vertebra
  const handleSelectRegion = (regionId) => {
    setActiveRegion(regionId);
    setSelectedVertebra(null);

    if (regionId === 'cervical') {
      targetCameraPosRef.current.set(0, 1.9, 1.8);
      targetLookAtRef.current.set(0, 1.9, 0);
    } else if (regionId === 'thoracic') {
      targetCameraPosRef.current.set(0, 0.8, 2.2);
      targetLookAtRef.current.set(0, 0.8, 0);
    } else if (regionId === 'lumbar') {
      targetCameraPosRef.current.set(0, -0.2, 1.9);
      targetLookAtRef.current.set(0, -0.2, 0);
    } else if (regionId === 'sacrum_coccyx') {
      targetCameraPosRef.current.set(0, -0.8, 1.8);
      targetLookAtRef.current.set(0, -0.8, 0);
    } else {
      // All
      targetCameraPosRef.current.set(0, 0.6, 3.2);
      targetLookAtRef.current.set(0, 0.6, 0);
    }
  };

  // Click single vertebra
  const handleSelectVertebra = (vert) => {
    setSelectedVertebra(vert);
    targetCameraPosRef.current.set(0, vert.yPos, 1.6);
    targetLookAtRef.current.set(0, vert.yPos, 0);
    if (onSelectVertebra) onSelectVertebra(vert);
  };

  // Replay
  const handleReplay = () => {
    scanProgressRef.current = 0;
    setScanProgress(0);
    setIsPlaying(true);
    setSelectedVertebra(null);
    targetCameraPosRef.current.set(0, 0.6, 3.2);
    targetLookAtRef.current.set(0, 0.6, 0);
  };

  return (
    <div className="spine-3d-wrapper">
      {/* Three.js Viewport */}
      <div className="spine-3d-canvas-container" ref={mountRef} />

      {/* Futuristic Scan HUD Overlay */}
      <div className="spine-hud-reticle" aria-hidden="true">
        <div className="spine-scan-tracker">
          <span className="tracker-ping" />
          <span className="tracker-text">
            SCANNING AXIAL COLUMN • {Math.round(scanProgress * 100)}%
          </span>
        </div>
      </div>

      {/* Floating Active Vertebra HUD Badge */}
      <div className="spine-level-telemetry">
        <div className="telemetry-badge-header">
          <Activity size={14} className="cyan-glow" />
          <span>ACTIVE BIOMECHANICAL LEVEL</span>
        </div>
        <div className="telemetry-level-name">
          {selectedVertebra ? selectedVertebra.name : currentLevelInfo?.name || 'C1 Atlas'}
        </div>
        <div className="telemetry-region-pill">
          REGION: {selectedVertebra ? selectedVertebra.region.toUpperCase() : currentLevelInfo?.region?.toUpperCase() || 'CERVICAL'}
        </div>
      </div>

      {/* Region Selector Tabs */}
      <div className="spine-region-pills">
        <button
          type="button"
          className={`region-pill ${activeRegion === 'all' ? 'active' : ''}`}
          onClick={() => handleSelectRegion('all')}
        >
          Full Spine (33)
        </button>
        <button
          type="button"
          className={`region-pill ${activeRegion === 'cervical' ? 'active' : ''}`}
          onClick={() => handleSelectRegion('cervical')}
        >
          Cervical (C1–C7)
        </button>
        <button
          type="button"
          className={`region-pill ${activeRegion === 'thoracic' ? 'active' : ''}`}
          onClick={() => handleSelectRegion('thoracic')}
        >
          Thoracic (T1–T12)
        </button>
        <button
          type="button"
          className={`region-pill ${activeRegion === 'lumbar' ? 'active' : ''}`}
          onClick={() => handleSelectRegion('lumbar')}
        >
          Lumbar (L1–L5)
        </button>
        <button
          type="button"
          className={`region-pill ${activeRegion === 'sacrum_coccyx' ? 'active' : ''}`}
          onClick={() => handleSelectRegion('sacrum_coccyx')}
        >
          Sacrum & Coccyx
        </button>
      </div>

      {/* Playback & Controls Toolbar */}
      <div className="spine-toolbar">
        <button
          type="button"
          className="spine-btn"
          onClick={() => setIsPlaying(!isPlaying)}
          title={isPlaying ? 'Pause Sequential Scan' : 'Resume Scan'}
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <button
          type="button"
          className="spine-btn"
          onClick={handleReplay}
          title="Replay Cinematic Scan Sequence"
        >
          <RotateCcw size={14} />
          <span>Replay</span>
        </button>

        <div className="spine-btn-divider" />

        <button
          type="button"
          className="spine-btn icon-only"
          onClick={() => {
            targetCameraPosRef.current.z = Math.max(1.5, targetCameraPosRef.current.z - 0.5);
          }}
          title="Zoom In"
        >
          <ZoomIn size={15} />
        </button>

        <button
          type="button"
          className="spine-btn icon-only"
          onClick={() => {
            targetCameraPosRef.current.z = Math.min(5.0, targetCameraPosRef.current.z + 0.5);
          }}
          title="Zoom Out"
        >
          <ZoomOut size={15} />
        </button>
      </div>
    </div>
  );
}

