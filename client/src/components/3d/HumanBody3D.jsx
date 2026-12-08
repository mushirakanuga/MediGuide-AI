/**
 * MediGuide AI — Realistic Interactive 3D Human Anatomy Experience
 *
 * Built with Three.js.
 * Renders an anatomically structured, translucent human digital twin
 * with illuminated, selectable organs and interactive raycasting.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { ANATOMICAL_SYSTEMS } from '../../utils/biomarkerAnatomyMap';
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Eye,
  RefreshCw,
  Compass,
  Layers,
  Sparkles,
} from 'lucide-react';
import './HumanBody3D.css';

export default function HumanBody3D({
  selectedOrganId,
  onSelectOrgan,
  activeReportData = null,
  highlightMarkers = true,
}) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const organMeshesRef = useRef({});
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2(-999, -999));
  const hoveredOrganRef = useRef(null);
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const targetRotationRef = useRef({ x: 0, y: 0 });
  const currentRotationRef = useRef({ x: 0, y: 0 });
  const cameraTargetPosRef = useRef(new THREE.Vector3(0, 1.4, 4.2));
  const cameraLookAtRef = useRef(new THREE.Vector3(0, 1.4, 0));
  const animFrameIdRef = useRef(null);

  const [hoveredInfo, setHoveredInfo] = useState(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [viewAngle, setViewAngle] = useState('front'); // 'front' | 'back'
  const [layerMode, setLayerMode] = useState('all'); // 'all' | 'organs_only' | 'skeleton_only'

  // Initialize Three.js Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 560;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 4.2);
    cameraRef.current = camera;

    // 3. Renderer with high-aesthetic tone mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    rendererRef.current = renderer;

    container.replaceChildren(renderer.domElement);

    // 4. Cinematic Lighting
    const ambientLight = new THREE.AmbientLight(0x0a192f, 2.2);
    scene.add(ambientLight);

    // Cyan Front Key Light
    const keyLight = new THREE.DirectionalLight(0x00f5ff, 2.8);
    keyLight.position.set(2, 4, 3);
    scene.add(keyLight);

    // Deep Sapphire Fill Light
    const fillLight = new THREE.DirectionalLight(0x1e40af, 2.2);
    fillLight.position.set(-2, 2, 2);
    scene.add(fillLight);

    // Violet Rim / Back Halo Light
    const rimLight = new THREE.DirectionalLight(0xa855f7, 3.2);
    rimLight.position.set(0, 3, -3);
    scene.add(rimLight);

    // Bottom Ambient Uplight
    const bottomLight = new THREE.PointLight(0x0284c7, 1.8, 10);
    bottomLight.position.set(0, -2, 1);
    scene.add(bottomLight);

    // 5. Atmospheric Floating Particles
    const particleCount = 180;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePositions[i] = (Math.random() - 0.5) * 6;
      particlePositions[i + 1] = Math.random() * 4 - 0.5;
      particlePositions[i + 2] = (Math.random() - 0.5) * 6;
    }
    particleGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particleMaterial = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.035,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // 6. Master Human Body Assembly
    const bodyGroup = new THREE.Group();
    scene.add(bodyGroup);

    // ── Build Anatomical Structures ──────────────────────────────────────────
    const organMeshes = {};

    // Holographic Translucent Outer Body Silhouette
    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x0c2540,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.12,
      roughness: 0.35,
      metalness: 0.1,
      transmission: 0.85,
      thickness: 1.2,
      transparent: true,
      opacity: 0.28,
      wireframe: false,
      depthWrite: false,
    });

    const bodyWireMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.09,
    });

    // Head
    const headGeom = new THREE.SphereGeometry(0.38, 24, 24);
    headGeom.scale(1, 1.25, 1.1);
    const headMesh = new THREE.Mesh(headGeom, bodyMaterial);
    headMesh.position.set(0, 3.1, 0);
    bodyGroup.add(headMesh);
    const headWire = new THREE.Mesh(headGeom, bodyWireMaterial);
    headWire.position.set(0, 3.1, 0);
    bodyGroup.add(headWire);

    // Neck
    const neckGeom = new THREE.CylinderGeometry(0.18, 0.22, 0.35, 16);
    const neckMesh = new THREE.Mesh(neckGeom, bodyMaterial);
    neckMesh.position.set(0, 2.5, 0);
    bodyGroup.add(neckMesh);

    // Torso / Chest / Abdomen
    const torsoGeom = new THREE.CylinderGeometry(0.55, 0.42, 1.6, 24);
    torsoGeom.scale(1.2, 1, 0.7);
    const torsoMesh = new THREE.Mesh(torsoGeom, bodyMaterial);
    torsoMesh.position.set(0, 1.5, 0);
    bodyGroup.add(torsoMesh);
    const torsoWire = new THREE.Mesh(torsoGeom, bodyWireMaterial);
    torsoWire.position.set(0, 1.5, 0);
    bodyGroup.add(torsoWire);

    // Pelvis outer
    const pelvisGeom = new THREE.CylinderGeometry(0.42, 0.46, 0.5, 20);
    pelvisGeom.scale(1.15, 1, 0.75);
    const pelvisMesh = new THREE.Mesh(pelvisGeom, bodyMaterial);
    pelvisMesh.position.set(0, 0.5, 0);
    bodyGroup.add(pelvisMesh);

    // Arms & Legs Silhouettes
    const limbMaterial = bodyMaterial.clone();
    limbMaterial.opacity = 0.22;

    // Left Arm
    const lArmGeom = new THREE.CylinderGeometry(0.12, 0.09, 1.4, 12);
    lArmGeom.rotateZ(-0.2);
    const lArmMesh = new THREE.Mesh(lArmGeom, limbMaterial);
    lArmMesh.position.set(0.85, 1.4, 0);
    bodyGroup.add(lArmMesh);

    // Right Arm
    const rArmGeom = new THREE.CylinderGeometry(0.12, 0.09, 1.4, 12);
    rArmGeom.rotateZ(0.2);
    const rArmMesh = new THREE.Mesh(rArmGeom, limbMaterial);
    rArmMesh.position.set(-0.85, 1.4, 0);
    bodyGroup.add(rArmMesh);

    // Legs
    const legGeom = new THREE.CylinderGeometry(0.16, 0.11, 1.6, 14);
    const lLegMesh = new THREE.Mesh(legGeom, limbMaterial);
    lLegMesh.position.set(0.28, -0.5, 0);
    bodyGroup.add(lLegMesh);

    const rLegMesh = new THREE.Mesh(legGeom, limbMaterial);
    rLegMesh.position.set(-0.28, -0.5, 0);
    bodyGroup.add(rLegMesh);

    // ── Internal Organs (With Raycasting Targets) ───────────────────────────

    // Helper to create glowing organ material
    const createOrganMaterial = (hexColor, baseEmissive = 0.45) => {
      return new THREE.MeshStandardMaterial({
        color: hexColor,
        emissive: hexColor,
        emissiveIntensity: baseEmissive,
        roughness: 0.3,
        metalness: 0.2,
        transparent: true,
        opacity: 0.88,
      });
    };

    // 1. BRAIN
    const brainGroup = new THREE.Group();
    brainGroup.userData = { organId: 'brain' };
    const brainL = new THREE.SphereGeometry(0.19, 18, 18);
    brainL.scale(0.85, 1, 1.1);
    const brainMat = createOrganMaterial(0x38bdf8, 0.6);
    const bMeshL = new THREE.Mesh(brainL, brainMat);
    bMeshL.position.set(-0.11, 3.12, 0.02);
    const bMeshR = new THREE.Mesh(brainL, brainMat);
    bMeshR.position.set(0.11, 3.12, 0.02);
    brainGroup.add(bMeshL, bMeshR);
    bodyGroup.add(brainGroup);
    organMeshes.brain = brainGroup;

    // 2. SKULL
    const skullGroup = new THREE.Group();
    skullGroup.userData = { organId: 'skull' };
    const skullGeom = new THREE.DodecahedronGeometry(0.36, 1);
    skullGeom.scale(0.95, 1.1, 1.0);
    const skullMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x475569,
      emissiveIntensity: 0.25,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const skullMesh = new THREE.Mesh(skullGeom, skullMat);
    skullMesh.position.set(0, 3.08, 0.05);
    skullGroup.add(skullMesh);
    bodyGroup.add(skullGroup);
    organMeshes.skull = skullGroup;

    // 3. SPINE (Articulating Vertebrae & Neural Cord)
    const spineGroup = new THREE.Group();
    spineGroup.userData = { organId: 'spine' };
    const spineVertMat = createOrganMaterial(0x00e5ff, 0.65);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      roughness: 0.4,
      transparent: true,
      opacity: 0.75,
    });

    // 24 Vertebrae + Sacrum
    const vertebraCount = 24;
    const startY = 2.45;
    const totalHeight = 2.1;
    for (let i = 0; i < vertebraCount; i++) {
      const progress = i / vertebraCount;
      const y = startY - progress * totalHeight;
      // Natural S-curve of human spine
      const zCurve = Math.sin(progress * Math.PI * 2) * 0.08 - 0.05;
      const width = 0.12 + progress * 0.11; // Wider at lumbar

      const vertGeom = new THREE.BoxGeometry(width, 0.055, 0.14);
      const vMesh = new THREE.Mesh(vertGeom, spineVertMat);
      vMesh.position.set(0, y, zCurve);
      spineGroup.add(vMesh);

      // Intervertebral disc
      if (i < vertebraCount - 1) {
        const discGeom = new THREE.CylinderGeometry(width * 0.45, width * 0.45, 0.025, 10);
        discGeom.rotateZ(Math.PI / 2);
        const dMesh = new THREE.Mesh(discGeom, discMat);
        dMesh.position.set(0, y - 0.04, zCurve);
        spineGroup.add(dMesh);
      }
    }

    // Sacrum triangle
    const sacrumGeom = new THREE.ConeGeometry(0.22, 0.35, 4);
    sacrumGeom.rotateZ(Math.PI);
    const sacrumMesh = new THREE.Mesh(sacrumGeom, spineVertMat);
    sacrumMesh.position.set(0, 0.28, -0.06);
    spineGroup.add(sacrumMesh);

    // Spinal Cord Neural Line (Luminous core running through spine canal)
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.5, -0.02),
      new THREE.Vector3(0, 1.8, 0.04),
      new THREE.Vector3(0, 1.2, -0.06),
      new THREE.Vector3(0, 0.4, -0.06),
    ]);
    const cordGeom = new THREE.TubeGeometry(cordCurve, 20, 0.022, 8, false);
    const cordMat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff,
      transparent: true,
      opacity: 0.9,
    });
    const cordMesh = new THREE.Mesh(cordGeom, cordMat);
    spineGroup.add(cordMesh);

    bodyGroup.add(spineGroup);
    organMeshes.spine = spineGroup;

    // 4. HEART
    const heartGroup = new THREE.Group();
    heartGroup.userData = { organId: 'heart' };
    const heartGeom = new THREE.SphereGeometry(0.16, 16, 16);
    heartGeom.scale(1.1, 1.25, 0.9);
    const heartMat = createOrganMaterial(0xf43f5e, 0.85);
    const heartMesh = new THREE.Mesh(heartGeom, heartMat);
    heartMesh.position.set(0.12, 1.95, 0.08);
    heartMesh.rotation.z = -0.25;
    heartGroup.add(heartMesh);

    // Aortic Arch
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.1, 2.05, 0.08),
      new THREE.Vector3(0.08, 2.22, 0.05),
      new THREE.Vector3(-0.02, 2.18, 0.02),
      new THREE.Vector3(-0.05, 1.9, -0.02),
    ]);
    const aortaGeom = new THREE.TubeGeometry(aortaCurve, 16, 0.035, 8, false);
    const aortaMat = createOrganMaterial(0xfb7185, 0.7);
    const aortaMesh = new THREE.Mesh(aortaGeom, aortaMat);
    heartGroup.add(aortaMesh);

    bodyGroup.add(heartGroup);
    organMeshes.heart = heartGroup;

    // 5. LUNGS
    const lungsGroup = new THREE.Group();
    lungsGroup.userData = { organId: 'lungs' };
    const lungMat = createOrganMaterial(0x67e8f9, 0.55);

    // Left Lung (anatomical left = +X)
    const lungGeomL = new THREE.CapsuleGeometry(0.17, 0.52, 14, 14);
    lungGeomL.scale(1, 1, 0.75);
    const lungL = new THREE.Mesh(lungGeomL, lungMat);
    lungL.position.set(0.3, 1.88, 0.02);
    lungL.rotation.z = -0.12;

    // Right Lung (anatomical right = -X)
    const lungGeomR = new THREE.CapsuleGeometry(0.18, 0.54, 14, 14);
    lungGeomR.scale(1, 1, 0.75);
    const lungR = new THREE.Mesh(lungGeomR, lungMat);
    lungR.position.set(-0.3, 1.88, 0.02);
    lungR.rotation.z = 0.12;

    lungsGroup.add(lungL, lungR);
    bodyGroup.add(lungsGroup);
    organMeshes.lungs = lungsGroup;

    // 6. LIVER
    const liverGroup = new THREE.Group();
    liverGroup.userData = { organId: 'liver' };
    const liverGeom = new THREE.BoxGeometry(0.42, 0.28, 0.24);
    liverGeom.rotateZ(0.2);
    const liverMat = createOrganMaterial(0xf59e0b, 0.65);
    const liverMesh = new THREE.Mesh(liverGeom, liverMat);
    liverMesh.position.set(-0.22, 1.42, 0.06);
    liverGroup.add(liverMesh);
    bodyGroup.add(liverGroup);
    organMeshes.liver = liverGroup;

    // 7. STOMACH
    const stomachGroup = new THREE.Group();
    stomachGroup.userData = { organId: 'stomach' };
    const stomachGeom = new THREE.TorusGeometry(0.15, 0.08, 12, 18, Math.PI * 1.2);
    stomachGeom.rotateZ(-0.6);
    const stomachMat = createOrganMaterial(0xfb923c, 0.65);
    const stomachMesh = new THREE.Mesh(stomachGeom, stomachMat);
    stomachMesh.position.set(0.16, 1.38, 0.08);
    stomachGroup.add(stomachMesh);
    bodyGroup.add(stomachGroup);
    organMeshes.stomach = stomachGroup;

    // 8. PANCREAS
    const pancreasGroup = new THREE.Group();
    pancreasGroup.userData = { organId: 'pancreas' };
    const pancGeom = new THREE.CapsuleGeometry(0.045, 0.28, 10, 10);
    pancGeom.rotateZ(1.3);
    const pancMat = createOrganMaterial(0xa855f7, 0.75);
    const pancMesh = new THREE.Mesh(pancGeom, pancMat);
    pancMesh.position.set(0.04, 1.26, 0.02);
    pancreasGroup.add(pancMesh);
    bodyGroup.add(pancreasGroup);
    organMeshes.pancreas = pancreasGroup;

    // 9. KIDNEYS
    const kidneysGroup = new THREE.Group();
    kidneysGroup.userData = { organId: 'kidneys' };
    const kidneyMat = createOrganMaterial(0x38bdf8, 0.7);
    const kGeom = new THREE.SphereGeometry(0.11, 14, 14);
    kGeom.scale(0.8, 1.35, 0.7);

    // Left Kidney (+X posterior)
    const kMeshL = new THREE.Mesh(kGeom, kidneyMat);
    kMeshL.position.set(0.24, 1.22, -0.08);
    kMeshL.rotation.z = -0.2;

    // Right Kidney (-X posterior, slightly lower due to liver)
    const kMeshR = new THREE.Mesh(kGeom, kidneyMat);
    kMeshR.position.set(-0.24, 1.15, -0.08);
    kMeshR.rotation.z = 0.2;

    kidneysGroup.add(kMeshL, kMeshR);
    bodyGroup.add(kidneysGroup);
    organMeshes.kidneys = kidneysGroup;

    // 10. INTESTINES
    const intestinesGroup = new THREE.Group();
    intestinesGroup.userData = { organId: 'intestines' };
    const intMat = createOrganMaterial(0x34d399, 0.6);
    const intGeom = new THREE.TorusKnotGeometry(0.22, 0.045, 36, 8, 2, 3);
    const intMesh = new THREE.Mesh(intGeom, intMat);
    intMesh.position.set(0, 0.86, 0.06);
    intMesh.scale.set(1.2, 0.85, 0.6);
    intestinesGroup.add(intMesh);
    bodyGroup.add(intestinesGroup);
    organMeshes.intestines = intestinesGroup;

    // 11. PELVIS
    const pelvisGroup = new THREE.Group();
    pelvisGroup.userData = { organId: 'pelvis' };
    const pGirdleGeom = new THREE.TorusGeometry(0.38, 0.06, 12, 24);
    pGirdleGeom.rotateX(Math.PI / 2.3);
    const pGirdleMat = createOrganMaterial(0xc084fc, 0.55);
    const pGirdleMesh = new THREE.Mesh(pGirdleGeom, pGirdleMat);
    pGirdleMesh.position.set(0, 0.42, 0);
    pelvisGroup.add(pGirdleMesh);
    bodyGroup.add(pelvisGroup);
    organMeshes.pelvis = pelvisGroup;

    // 12. BONES & MUSCLES (Rib Cage)
    const bonesGroup = new THREE.Group();
    bonesGroup.userData = { organId: 'bones_muscles' };
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      transparent: true,
      opacity: 0.65,
    });
    // 8 visible thoracic rib pairs
    for (let r = 0; r < 8; r++) {
      const ribY = 2.15 - r * 0.11;
      const ribRadius = 0.34 + Math.sin((r / 8) * Math.PI) * 0.12;
      const ribGeom = new THREE.TorusGeometry(ribRadius, 0.016, 8, 24, Math.PI * 1.5);
      ribGeom.rotateX(Math.PI / 2);
      ribGeom.rotateZ(-Math.PI * 0.75);
      const rMesh = new THREE.Mesh(ribGeom, ribMat);
      rMesh.position.set(0, ribY, 0.02);
      bonesGroup.add(rMesh);
    }
    bodyGroup.add(bonesGroup);
    organMeshes.bones_muscles = bonesGroup;

    organMeshesRef.current = organMeshes;

    // ── Mouse & Interaction Handlers ─────────────────────────────────────────

    let pointerDirty = false;
    let isCanvasVisible = true;

    const handlePointerDown = (e) => {
      isDraggingRef.current = true;
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleContainerPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      mouseRef.current.set(mouseX, mouseY);
      pointerDirty = true;
    };

    const handlePointerMove = (e) => {
      // Drag Rotation
      if (isDraggingRef.current) {
        const deltaX = e.clientX - previousMousePositionRef.current.x;
        const deltaY = e.clientY - previousMousePositionRef.current.y;
        targetRotationRef.current.y += deltaX * 0.008;
        targetRotationRef.current.x = Math.max(
          -0.5,
          Math.min(0.5, targetRotationRef.current.x + deltaY * 0.008)
        );
        previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handlePointerLeave = () => {
      mouseRef.current.set(-999, -999);
      pointerDirty = true;
    };

    const handlePointerUp = () => {
      isDraggingRef.current = false;
    };

    const handleClick = () => {
      if (hoveredOrganRef.current && onSelectOrgan) {
        onSelectOrgan(hoveredOrganRef.current);
      }
    };

    const handleWheel = (e) => {
      e.preventDefault();
      const zoomDelta = e.deltaY * 0.003;
      cameraTargetPosRef.current.z = Math.max(
        1.8,
        Math.min(6.5, cameraTargetPosRef.current.z + zoomDelta)
      );
    };

    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handleContainerPointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('click', handleClick);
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

    // ── Animation Loop (pauses automatically when scrolled off-screen) ──────
    let elapsedTime = 0;
    let lastTimestamp = performance.now();

    const animate = (now = performance.now()) => {
      if (!isCanvasVisible || document.hidden) {
        animFrameIdRef.current = null;
        return;
      }

      animFrameIdRef.current = requestAnimationFrame(animate);

      const delta = Math.min(0.05, (now - lastTimestamp) / 1000);
      lastTimestamp = now;
      elapsedTime += delta;

      // 1. Smooth Camera & Body Lerping
      if (autoRotate && !isDraggingRef.current) {
        targetRotationRef.current.y += 0.005;
      }

      currentRotationRef.current.y +=
        (targetRotationRef.current.y - currentRotationRef.current.y) * 0.08;
      currentRotationRef.current.x +=
        (targetRotationRef.current.x - currentRotationRef.current.x) * 0.08;

      bodyGroup.rotation.y = currentRotationRef.current.y;
      bodyGroup.rotation.x = currentRotationRef.current.x;

      camera.position.lerp(cameraTargetPosRef.current, 0.06);
      camera.lookAt(cameraLookAtRef.current);

      // 2. Anatomical Dynamics: Heartbeat & Particle Drift
      const heartObj = organMeshesRef.current.heart;
      if (heartObj) {
        // Natural dual-pulse systolic/diastolic heartbeat (approx 72 bpm)
        const pulse = 1 + Math.pow(Math.sin(elapsedTime * 4.2), 4) * 0.09;
        heartObj.scale.set(pulse, pulse, pulse);
      }

      // Floating dust drift
      particles.rotation.y = elapsedTime * 0.02;

      // 3. Raycasting for Organ Picking & Hover (only when pointer actually moved)
      if (pointerDirty) {
        pointerDirty = false;
        raycasterRef.current.setFromCamera(mouseRef.current, camera);
        const interactiveTargets = Object.values(organMeshesRef.current);
        const intersects = raycasterRef.current.intersectObjects(
          interactiveTargets,
          true
        );

        let currentHovered = null;
        if (intersects.length > 0) {
          let obj = intersects[0].object;
          while (obj && obj !== bodyGroup) {
            if (obj.userData?.organId) {
              currentHovered = obj.userData.organId;
              break;
            }
            obj = obj.parent;
          }
        }

        if (currentHovered !== hoveredOrganRef.current) {
          hoveredOrganRef.current = currentHovered;
          if (currentHovered) {
            container.style.cursor = 'pointer';
            const organData = ANATOMICAL_SYSTEMS[currentHovered];
            setHoveredInfo(organData || null);
          } else {
            container.style.cursor = 'default';
            setHoveredInfo(null);
          }
        }
      }

      // 4. Update Emissive Glow Intensities (Hover & Selection)
      Object.keys(organMeshesRef.current).forEach((key) => {
        const group = organMeshesRef.current[key];
        const isHovered = key === hoveredOrganRef.current;
        const isSelected = key === selectedOrganId;

        // Check if user has active abnormal biomarkers for this organ
        const reportMatch = activeReportData?.[key];
        const hasAttention = reportMatch?.statusSummary === 'attention';

        group.traverse((child) => {
          if (child.isMesh && child.material && child.material.emissive) {
            let targetIntensity = 0.45;
            if (isSelected) {
              targetIntensity = 1.6 + Math.sin(elapsedTime * 6) * 0.3;
            } else if (isHovered) {
              targetIntensity = 1.1;
            } else if (hasAttention && highlightMarkers) {
              targetIntensity = 0.9 + Math.sin(elapsedTime * 3) * 0.25;
            }

            child.material.emissiveIntensity = THREE.MathUtils.lerp(
              child.material.emissiveIntensity || 0.45,
              targetIntensity,
              0.1
            );
          }
        });
      });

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

    // Render first frame immediately
    renderer.render(scene, camera);
    startLoop();

    // Cleanup
    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handleContainerPointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('click', handleClick);
      container.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Sync Camera Frame with Selected Organ
  useEffect(() => {
    if (!selectedOrganId || !ANATOMICAL_SYSTEMS[selectedOrganId]) {
      // Default full-body frame
      cameraTargetPosRef.current.set(
        0,
        1.4,
        viewAngle === 'back' ? -4.2 : 4.2
      );
      cameraLookAtRef.current.set(0, 1.4, 0);
      return;
    }

    const organConfig = ANATOMICAL_SYSTEMS[selectedOrganId];
    if (organConfig && organConfig.cameraTarget) {
      const zOffset = viewAngle === 'back' ? -organConfig.cameraPosition.z : organConfig.cameraPosition.z;
      cameraTargetPosRef.current.set(
        organConfig.cameraPosition.x,
        organConfig.cameraPosition.y,
        zOffset
      );
      cameraLookAtRef.current.set(
        organConfig.cameraTarget.x,
        organConfig.cameraTarget.y,
        organConfig.cameraTarget.z
      );
    }
  }, [selectedOrganId, viewAngle]);

  // View Angle Toggle (Front vs Back)
  const toggleViewAngle = () => {
    const nextAngle = viewAngle === 'front' ? 'back' : 'front';
    setViewAngle(nextAngle);
    targetRotationRef.current.y = nextAngle === 'back' ? Math.PI : 0;
  };

  // Zoom Controls
  const handleZoom = (direction) => {
    const delta = direction === 'in' ? -0.6 : 0.6;
    cameraTargetPosRef.current.z = Math.max(
      1.8,
      Math.min(6.5, cameraTargetPosRef.current.z + delta)
    );
  };

  // Reset Camera
  const handleResetCamera = () => {
    targetRotationRef.current = { x: 0, y: 0 };
    cameraTargetPosRef.current.set(0, 1.4, 4.2);
    cameraLookAtRef.current.set(0, 1.4, 0);
    setViewAngle('front');
    if (onSelectOrgan) onSelectOrgan(null);
  };

  return (
    <div className="human-3d-wrapper">
      {/* 3D WebGL Canvas Viewport */}
      <div className="human-3d-canvas-container" ref={mountRef} />

      {/* Futuristic Medical Reticle Overlay */}
      <div className="human-3d-reticle" aria-hidden="true">
        <span className="reticle-corner top-left" />
        <span className="reticle-corner top-right" />
        <span className="reticle-corner bottom-left" />
        <span className="reticle-corner bottom-right" />
        <div className="scanner-sweep-line" />
      </div>

      {/* Floating Organ Inspection Tooltip */}
      {hoveredInfo && !selectedOrganId && (
        <div className="human-3d-hover-tag">
          <div className="hover-tag-header">
            <span
              className="hover-tag-dot"
              style={{ backgroundColor: hoveredInfo.color }}
            />
            <span className="hover-tag-name">{hoveredInfo.name}</span>
          </div>
          <span className="hover-tag-category">{hoveredInfo.category}</span>
          <span className="hover-tag-cta">Click to examine biological profile</span>
        </div>
      )}

      {/* Floating 3D Navigation & Camera Controls Toolbar */}
      <div className="human-3d-toolbar">
        <button
          type="button"
          className="hud-tool-btn"
          onClick={toggleViewAngle}
          title={`Switch to ${viewAngle === 'front' ? 'Posterior / Back' : 'Anterior / Front'} View`}
          aria-label="Toggle Anterior/Posterior view"
        >
          <Compass size={16} />
          <span>{viewAngle === 'front' ? 'Anterior' : 'Posterior'}</span>
        </button>

        <button
          type="button"
          className={`hud-tool-btn ${autoRotate ? 'active' : ''}`}
          onClick={() => setAutoRotate(!autoRotate)}
          title="Toggle Slow Diagnostic Rotation"
          aria-label="Toggle auto rotation"
        >
          <RefreshCw size={15} className={autoRotate ? 'spin' : ''} />
          <span>Auto-Rotate</span>
        </button>

        <div className="hud-toolbar-divider" />

        <button
          type="button"
          className="hud-tool-btn icon-only"
          onClick={() => handleZoom('in')}
          title="Zoom In"
          aria-label="Zoom in"
        >
          <ZoomIn size={16} />
        </button>

        <button
          type="button"
          className="hud-tool-btn icon-only"
          onClick={() => handleZoom('out')}
          title="Zoom Out"
          aria-label="Zoom out"
        >
          <ZoomOut size={16} />
        </button>

        <button
          type="button"
          className="hud-tool-btn icon-only"
          onClick={handleResetCamera}
          title="Reset Camera & Center View"
          aria-label="Reset camera"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      {/* Telemetry Status Ribbon */}
      <div className="human-3d-telemetry-ribbon">
        <div className="telemetry-pill">
          <span className="pulse-dot" />
          <span>DIGITAL TWIN: READY</span>
        </div>
        <div className="telemetry-meta">
          <span>MODEL: HUMAN ANATOMY v4.2</span>
          <span>•</span>
          <span>SYSTEMS: 12 INTERACTIVE</span>
        </div>
      </div>
    </div>
  );
}

