import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getSkinById } from '../game/catalog';
import { AnimatedSkinRig, buildPlayerSkinGroup, createBallBumpTexture } from '../game/shaders';
import { ShaderQuality, SkinId } from '../game/types';

interface SkinPreview3DProps {
  skinId: SkinId;
  shaderQuality?: ShaderQuality;
  className?: string;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const SkinPreview3D: React.FC<SkinPreview3DProps> = ({
  skinId,
  shaderQuality = 'maximum',
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<AnimatedSkinRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const bumpTexRef = useRef<THREE.CanvasTexture | null>(null);
  const haloRingRef = useRef<THREE.Mesh | null>(null);
  const shaderQualityRef = useRef<ShaderQuality>(shaderQuality);
  shaderQualityRef.current = shaderQuality;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(220, mount.clientWidth || 260);
    const height = Math.max(200, mount.clientHeight || 240);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 5.4);
    camera.lookAt(0, 0, 0);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(getSkinById(skinId).accentHex, 24, 18, 1.5);
    rimLight.position.set(-3, 2, -2);
    scene.add(rimLight);

    const bumpTex = createBallBumpTexture();
    bumpTexRef.current = bumpTex;

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.045, 12, 64),
      new THREE.MeshBasicMaterial({
        color: getSkinById(skinId).accentHex,
        transparent: true,
        opacity: 0.55,
      })
    );
    haloRing.rotation.x = Math.PI * 0.38;
    scene.add(haloRing);
    haloRingRef.current = haloRing;

    const rig = buildPlayerSkinGroup(skinId, shaderQualityRef.current, bumpTex);
    scene.add(rig.group);
    rigRef.current = rig;

    let disposed = false;
    let frameId = 0;
    let isTimeout = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const ro = new ResizeObserver(() => {
      if (disposed || !mount) return;
      const w = Math.max(180, mount.clientWidth);
      const h = Math.max(160, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(mount);

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const activeRig = rigRef.current;
      if (activeRig) {
        activeRig.group.rotation.y += dt * 1.15;
        activeRig.group.rotation.x = Math.sin(elapsed * 1.4) * 0.16;
        for (const sp of activeRig.spinParts) {
          sp.mesh.rotation.x += sp.rx * dt;
          sp.mesh.rotation.y += sp.ry * dt;
          sp.mesh.rotation.z += sp.rz * dt;
        }
        for (const mat of activeRig.shaderMaterials) {
          const sh = mat.userData?.shader;
          if (sh?.uniforms?.uTime) {
            sh.uniforms.uTime.value = elapsed;
          }
        }
      }

      if (haloRingRef.current) {
        haloRingRef.current.rotation.z += dt * 0.7;
        haloRingRef.current.rotation.y += dt * 0.45;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        isTimeout = true;
        frameId = window.setTimeout(() => tick(performance.now()), 120);
      } else {
        isTimeout = false;
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      isTimeout = true;
      frameId = window.setTimeout(() => tick(performance.now()), 30);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      ro.disconnect();
      if (isTimeout) window.clearTimeout(frameId);
      else window.cancelAnimationFrame(frameId);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else if (mesh.material) mesh.material.dispose();
      });
      bumpTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      rigRef.current = null;
      sceneRef.current = null;
      bumpTexRef.current = null;
      haloRingRef.current = null;
    };
    // Intentionally mount renderer once per modal session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap 3D skin rig live when inspecting locked or unlocked skins
  useEffect(() => {
    const scene = sceneRef.current;
    const bumpTex = bumpTexRef.current;
    if (!scene || !bumpTex) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.group);
      rigRef.current.group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else if (mesh.material) mesh.material.dispose();
      });
    }

    const nextRig = buildPlayerSkinGroup(skinId, shaderQuality, bumpTex);
    scene.add(nextRig.group);
    rigRef.current = nextRig;

    if (haloRingRef.current) {
      const mat = haloRingRef.current.material as THREE.MeshBasicMaterial;
      mat.color.setHex(getSkinById(skinId).accentHex);
    }
  }, [skinId, shaderQuality]);

  return (
    <div
      ref={mountRef}
      data-testid="skin-preview-3d"
      aria-label={`Anteprima modello 3D della skin ${getSkinById(skinId).name}`}
      className={`relative w-full h-full overflow-hidden rounded-2xl border border-white/10 bg-[#050714] ${className}`}
    />
  );
};
