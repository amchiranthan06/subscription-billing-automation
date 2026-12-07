import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Full-screen Three.js 3D WebGL Environment:
 * - Glossy clearcoat 3D spheres continuously drifting
 * - Rotating 3D wireframe icosahedron + orbital torus rings
 * - Dynamic undulating 3D particle wave field
 * - Mouse-following camera parallax + scroll-based depth
 */
export default function BillFlow3DScene({ subtle = false, theme = 'dark' }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.fog = new THREE.FogExp2(theme === 'light' ? 0xf8fafc : 0x06060c, 0.032);
    }
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.fog = new THREE.FogExp2(theme === 'light' ? 0xf8fafc : 0x06060c, 0.032);

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 120);
    camera.position.set(0, 1.2, 16);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // ─── Lighting (Purple, Cyan & Indigo) ───
    const ambient = new THREE.AmbientLight(0x6d28d9, 0.65);
    scene.add(ambient);

    const violetLight = new THREE.PointLight(0x8b5cf6, 48, 45);
    violetLight.position.set(-7, 6, 8);
    scene.add(violetLight);

    const cyanLight = new THREE.PointLight(0x06b6d4, 42, 45);
    cyanLight.position.set(8, -4, 7);
    scene.add(cyanLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 1.4);
    rimLight.position.set(0, 10, -6);
    scene.add(rimLight);

    // ─── Central Abstract 3D Core (Icosahedron + Wireframe) ───
    const coreGroup = new THREE.Group();
    coreGroup.position.set(5.8, 1.4, -3.5);

    const coreGeo = new THREE.IcosahedronGeometry(2.1, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b0764,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.45,
      metalness: 0.4,
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.85,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(coreMesh);

    const wireGeo = new THREE.IcosahedronGeometry(2.35, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    coreGroup.add(wireMesh);

    // Orbital Torus Rings
    const torusGeo = new THREE.TorusGeometry(3.4, 0.04, 16, 100);
    const torusMat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.35,
    });
    const torus1 = new THREE.Mesh(torusGeo, torusMat);
    torus1.rotation.x = Math.PI / 2.6;
    coreGroup.add(torus1);

    const torus2 = new THREE.Mesh(
      new THREE.TorusGeometry(4.1, 0.03, 16, 100),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.25 })
    );
    torus2.rotation.y = Math.PI / 3;
    coreGroup.add(torus2);

    scene.add(coreGroup);

    // ─── Floating Glossy 3D Spheres ───
    const sphereSpecs = [
      { pos: [-7.5, 3.8, -4], r: 1.15, color: 0x7c3aed, emissive: 0x4c1d95, speed: 0.65, offset: 0 },
      { pos: [-4.8, -3.5, -2.5], r: 0.65, color: 0x06b6d4, emissive: 0x0e7490, speed: 0.9, offset: 1.4 },
      { pos: [2.2, 4.6, -6], r: 0.85, color: 0x6366f1, emissive: 0x312e81, speed: 0.75, offset: 2.3 },
      { pos: [8.4, -3.6, -3], r: 0.95, color: 0x9333ea, emissive: 0x581c87, speed: 0.55, offset: 3.7 },
      { pos: [-9.5, -0.8, -7], r: 1.4, color: 0x14b8a6, emissive: 0x115e59, speed: 0.45, offset: 4.9 },
      { pos: [0.5, -4.4, -5], r: 0.55, color: 0x22d3ee, emissive: 0x155e75, speed: 1.05, offset: 5.5 },
    ];

    const spheres = sphereSpecs.map((spec) => {
      const geo = new THREE.SphereGeometry(spec.r, 32, 32);
      const mat = new THREE.MeshPhysicalMaterial({
        color: spec.color,
        emissive: spec.emissive,
        emissiveIntensity: 0.4,
        metalness: 0.35,
        roughness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...spec.pos);
      scene.add(mesh);
      return { mesh, basePos: [...spec.pos], speed: spec.speed, offset: spec.offset };
    });

    // ─── Dynamic 3D Particle Wave Field ───
    const cols = 38;
    const rows = 22;
    const count = cols * rows;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cPurple = new THREE.Color(0x8b5cf6);
    const cCyan = new THREE.Color(0x22d3ee);

    let ptr = 0;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = (i - cols / 2) * 0.95;
        const z = (j - rows / 2) * 0.95 - 4;
        positions[ptr * 3] = x;
        positions[ptr * 3 + 1] = -5.2;
        positions[ptr * 3 + 2] = z;

        const mixed = cPurple.clone().lerp(cCyan, i / cols);
        colors[ptr * 3] = mixed.r;
        colors[ptr * 3 + 1] = mixed.g;
        colors[ptr * 3 + 2] = mixed.b;
        ptr++;
      }
    }

    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    waveGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const waveMat = new THREE.PointsMaterial({
      size: 0.095,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const wavePoints = new THREE.Points(waveGeo, waveMat);
    scene.add(wavePoints);

    // ─── Mouse & Scroll Parallax State ───
    const mouse = { x: 0, y: 0 };
    let scrollY = window.scrollY || 0;
    let scrollRatio = 0;

    const onMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      scrollY = window.scrollY || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - document.documentElement.clientHeight
      );
      scrollRatio = Math.min(1, Math.max(0, scrollY / maxScroll));
    };
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    // ─── 60 FPS Animation Loop ───
    const clock = new THREE.Clock();
    let frameId;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Rotate central 3D core & rings (time + scroll-driven angle)
      const scrollSpin = scrollRatio * Math.PI * 2.2;
      coreMesh.rotation.x = t * 0.16 + scrollSpin * 0.35;
      coreMesh.rotation.y = t * 0.24 + scrollSpin;
      wireMesh.rotation.x = -t * 0.12 - scrollSpin * 0.25;
      wireMesh.rotation.y = t * 0.2 + scrollSpin * 0.8;
      torus1.rotation.z = t * 0.22 + scrollSpin * 0.5;
      torus2.rotation.x = t * 0.18 + scrollSpin * 0.4;
      coreGroup.position.y = 1.4 - scrollRatio * 2.6 + Math.sin(t * 0.7) * 0.28;

      // Drift glossy 3D spheres with scroll-driven parallax depth
      for (const s of spheres) {
        s.mesh.position.y = s.basePos[1] + Math.sin(t * s.speed + s.offset) * 0.5 + (scrollRatio - 0.5) * (s.speed * 3.0);
        s.mesh.position.x = s.basePos[0] + Math.cos(t * s.speed * 0.7 + s.offset) * 0.3;
        s.mesh.rotation.y = t * 0.2 + scrollSpin * 0.4;
      }

      // Animate particle wave
      const posAttr = waveGeo.attributes.position;
      let idx = 0;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = posAttr.getX(idx);
          const z = posAttr.getZ(idx);
          const y = -5.4 + Math.sin(x * 0.38 + t * 1.1) * 0.55 + Math.cos(z * 0.42 + t * 0.9) * 0.45;
          posAttr.setY(idx, y);
          idx++;
        }
      }
      posAttr.needsUpdate = true;

      // Smooth mouse + scroll camera parallax
      const targetCamX = mouse.x * 1.15 + Math.sin(scrollRatio * Math.PI) * 1.2;
      const targetCamY = 1.2 + mouse.y * 0.75 - scrollRatio * 2.2;
      const targetCamZ = 16 - scrollRatio * 3.5;

      camera.position.x += (targetCamX - camera.position.x) * 0.045;
      camera.position.y += (targetCamY - camera.position.y) * 0.045;
      camera.position.z += (targetCamZ - camera.position.z) * 0.045;
      camera.lookAt(0, 0, -2);

      // Subtle light orbit
      violetLight.position.x = -7 + Math.sin(t * 0.4) * 2.5;
      cyanLight.position.y = -4 + Math.cos(t * 0.5) * 2.0;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`fixed inset-0 pointer-events-none z-0 transition-opacity duration-500 ${
        theme === 'light'
          ? subtle ? 'opacity-20' : 'opacity-35'
          : subtle ? 'opacity-45' : 'opacity-90'
      }`}
      aria-hidden="true"
    />
  );
}
