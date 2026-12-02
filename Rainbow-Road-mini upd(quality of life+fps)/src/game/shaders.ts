import * as THREE from 'three';
import { getSkinById } from './catalog';
import { BALL_RADIUS, TUNNEL_RADIUS } from './rules';
import { PowerUpType, ShaderQuality, SkinId } from './types';

export interface AnimatedSkinRig {
  group: THREE.Group;
  shaderMaterials: THREE.Material[];
  spinParts: { mesh: THREE.Object3D; rx: number; ry: number; rz: number }[];
  shieldHalo: THREE.Mesh;
}

export function createTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 132);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.75, 'rgba(232,235,255,0.92)');
  grad.addColorStop(1, 'rgba(175,185,225,0.82)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(10, 12, 28, 0.45)';
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 240);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBallBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#b8b8b8';
  ctx.lineWidth = 3;
  for (let i = 0; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function attachSkinShader(
  material: THREE.MeshPhysicalMaterial,
  skinId: SkinId,
  quality: ShaderQuality
): THREE.MeshPhysicalMaterial {
  if (quality === 'minimal') return material;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uQuality = { value: quality === 'maximum' ? 1.0 : 0.5 };
    material.userData.shader = shader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
       varying vec3 vLocalPos;
       varying vec3 vWorldPosCustom;`
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vLocalPos = position;
       vWorldPosCustom = (modelMatrix * vec4(transformed, 1.0)).xyz;`
    );

    const commonFrag = `
      #include <common>
      uniform float uTime;
      uniform float uQuality;
      varying vec3 vLocalPos;
      varying vec3 vWorldPosCustom;
      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
              mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
              mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
    `;

    let effectSnippet = '';
    if (skinId === 'prism') {
      effectSnippet = `
        vec3 viewDirW = normalize(cameraPosition - vWorldPosCustom);
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
        float wave = sin(vLocalPos.y * 6.0 + vLocalPos.x * 4.0 + uTime * 3.5);
        vec3 rainbow = 0.5 + 0.5 * cos(uTime * 2.2 + vLocalPos.xyz * 2.5 + vec3(0.0, 2.09, 4.18));
        diffuseColor.rgb = mix(diffuseColor.rgb, rainbow, 0.55 + 0.25 * wave);
        totalEmissiveRadiance += rainbow * fres * (0.85 * uQuality + 0.35);
      `;
    } else if (skinId === 'solar') {
      effectSnippet = `
        float n = noise3(vLocalPos * 4.2 + vec3(uTime * 1.6, -uTime * 1.1, uTime * 0.8));
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
        vec3 magma = mix(vec3(0.95, 0.12, 0.02), vec3(1.0, 0.88, 0.2), smoothstep(0.32, 0.78, n));
        diffuseColor.rgb = mix(diffuseColor.rgb, magma, 0.8);
        totalEmissiveRadiance += magma * (0.45 + fres * 1.2) * uQuality;
      `;
    } else if (skinId === 'chronos') {
      effectSnippet = `
        float scan = smoothstep(0.7, 0.98, sin(vLocalPos.y * 18.0 - uTime * 6.0));
        float grid = smoothstep(0.82, 0.96, abs(sin(vLocalPos.x * 12.0)) * abs(cos(vLocalPos.z * 12.0)));
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.4);
        vec3 neon = mix(vec3(0.05, 0.85, 1.0), vec3(0.68, 0.25, 1.0), 0.5 + 0.5 * sin(uTime * 2.0));
        diffuseColor.rgb = mix(vec3(0.05, 0.10, 0.22), neon, clamp(scan + grid * 0.8, 0.0, 1.0));
        totalEmissiveRadiance += neon * (scan * 0.8 + fres * 1.1) * uQuality;
      `;
    } else if (skinId === 'magnetar') {
      effectSnippet = `
        float pulse = 0.5 + 0.5 * sin(length(vLocalPos.xz) * 14.0 - uTime * 5.0);
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
        vec3 em = mix(vec3(0.02, 0.72, 0.48), vec3(0.68, 1.0, 0.22), pulse);
        diffuseColor.rgb = mix(diffuseColor.rgb, em, 0.65);
        totalEmissiveRadiance += em * (0.35 + pulse * 0.45 + fres * 0.95) * uQuality;
      `;
    } else if (skinId === 'sakura') {
      effectSnippet = `
        float swirl = sin(vLocalPos.x * 8.0 + vLocalPos.y * 8.0 + uTime * 2.8);
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.3);
        vec3 petal = mix(vec3(0.96, 0.45, 0.72), vec3(1.0, 0.92, 0.65), 0.5 + 0.5 * swirl);
        diffuseColor.rgb = mix(diffuseColor.rgb, petal, 0.65);
        totalEmissiveRadiance += petal * (0.35 + fres * 0.95) * uQuality;
      `;
    } else if (skinId === 'aurora') {
      effectSnippet = `
        float wave = sin(vLocalPos.y * 9.0 + uTime * 3.4 + sin(vLocalPos.x * 5.0));
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
        vec3 rib = mix(vec3(0.15, 0.88, 0.76), vec3(0.52, 0.45, 0.98), 0.5 + 0.5 * wave);
        diffuseColor.rgb = mix(diffuseColor.rgb, rib, 0.68);
        totalEmissiveRadiance += rib * (0.4 + fres * 1.1) * uQuality;
      `;
    } else if (skinId === 'zenith') {
      effectSnippet = `
        float bands = smoothstep(0.35, 0.85, abs(sin(vLocalPos.z * 14.0 - uTime * 6.5)));
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.3);
        vec3 col = mix(vec3(0.98, 0.56, 0.22), vec3(0.22, 0.78, 1.0), bands);
        diffuseColor.rgb = mix(diffuseColor.rgb, col, 0.72);
        totalEmissiveRadiance += col * (0.42 + bands * 0.4 + fres * 1.05) * uQuality;
      `;
    } else if (skinId === 'celestial') {
      effectSnippet = `
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 1.9);
        float shimmer = 0.5 + 0.5 * sin(vLocalPos.y * 12.0 + vLocalPos.x * 7.0 - uTime * 4.5);
        vec3 angel = mix(vec3(1.0, 0.94, 0.52), vec3(0.22, 0.78, 1.0), shimmer * 0.65);
        diffuseColor.rgb = mix(diffuseColor.rgb, angel, 0.75);
        totalEmissiveRadiance += angel * (0.55 + shimmer * 0.4 + fres * 1.45) * uQuality;
      `;
    } else {
      // omega void singularity
      effectSnippet = `
        float fres = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.1);
        float swirl = sin(atan(vLocalPos.z, vLocalPos.x) * 5.0 + uTime * 4.0 + vLocalPos.y * 6.0);
        vec3 rimCol = mix(vec3(0.65, 0.2, 1.0), vec3(1.0, 0.85, 0.25), 0.5 + 0.5 * swirl);
        diffuseColor.rgb = mix(vec3(0.02, 0.01, 0.05), rimCol, fres * 0.9);
        totalEmissiveRadiance += rimCol * pow(fres, 1.4) * (1.4 * uQuality + 0.4);
      `;
    }

    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', commonFrag);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       ${effectSnippet}`
    );
  };

  return material;
}

export function buildPlayerSkinGroup(
  skinId: SkinId,
  shaderQuality: ShaderQuality,
  bumpTex: THREE.Texture
): AnimatedSkinRig {
  const skinCfg = getSkinById(skinId);
  const group = new THREE.Group();
  const shaderMaterials: THREE.Material[] = [];
  const spinParts: { mesh: THREE.Object3D; rx: number; ry: number; rz: number }[] = [];

  // 1. Primary Silhouette Sphere with Custom GLSL Shader + Clearcoat PBR
  const coreMat = attachSkinShader(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinCfg.primaryColor),
      metalness: skinId === 'omega' ? 0.95 : 0.72,
      roughness: skinId === 'solar' ? 0.35 : 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: skinId === 'prism' ? 1.0 : 0.3,
      bumpMap: bumpTex,
      bumpScale: 0.025,
    }),
    skinId,
    shaderQuality
  );
  shaderMaterials.push(coreMat);

  const mainSphere = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS * 0.92, 32, 32), coreMat);
  group.add(mainSphere);

  // 2. Inner Glowing Heart
  const heartMat = new THREE.MeshBasicMaterial({
    color: skinCfg.accentHex,
    transparent: true,
    opacity: 0.85,
  });
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(BALL_RADIUS * 0.42, 0), heartMat);
  group.add(heart);
  spinParts.push({ mesh: heart, rx: 1.4, ry: 2.1, rz: 0.6 });

  // 3. Secondary & Accent Composite Parts (3-12 part procedural silhouette)
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinCfg.secondaryColor),
    emissive: new THREE.Color(skinCfg.secondaryColor),
    emissiveIntensity: 0.65,
    metalness: 0.9,
    roughness: 0.2,
  });
  const matteRimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.55,
    roughness: 0.52,
  });

  if (skinId === 'prism') {
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.16, 0.06, 12, 48), trimMat);
    ring1.rotation.x = Math.PI * 0.35;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.26, 0.045, 12, 48), matteRimMat);
    ring2.rotation.y = Math.PI * 0.4;
    group.add(ring1, ring2);
    spinParts.push({ mesh: ring1, rx: 1.5, ry: 1.8, rz: 0.5 });
    spinParts.push({ mesh: ring2, rx: -1.1, ry: 1.3, rz: 1.7 });
  } else if (skinId === 'solar') {
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.18, 0.06, 10, 36), trimMat);
    group.add(crownRing);
    spinParts.push({ mesh: crownRing, rx: 1.0, ry: 2.5, rz: 0.8 });

    const finGeo = new THREE.ConeGeometry(0.14, 0.46, 5);
    const finGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, trimMat);
      fin.position.set(Math.cos(a) * BALL_RADIUS * 1.15, Math.sin(a) * BALL_RADIUS * 1.15, 0);
      fin.rotation.z = a - Math.PI / 2;
      finGroup.add(fin);
    }
    group.add(finGroup);
    spinParts.push({ mesh: finGroup, rx: 0.4, ry: 0.4, rz: 3.0 });
  } else if (skinId === 'chronos') {
    const cage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(BALL_RADIUS * 1.12, 1),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.55 })
    );
    const dial = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.24, 0.05, 8, 32), trimMat);
    dial.rotation.x = Math.PI / 2;
    group.add(cage, dial);
    spinParts.push({ mesh: cage, rx: 0.6, ry: -1.4, rz: 0.9 });
    spinParts.push({ mesh: dial, rx: 0.2, ry: 2.2, rz: 0.0 });
  } else if (skinId === 'magnetar') {
    const satGeo = new THREE.OctahedronGeometry(0.18, 0);
    const satGroup = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sat = new THREE.Mesh(satGeo, trimMat);
      sat.position.set(Math.cos(a) * BALL_RADIUS * 1.32, 0, Math.sin(a) * BALL_RADIUS * 1.32);
      satGroup.add(sat);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.32, 0.035, 10, 40), matteRimMat);
    ring.rotation.x = Math.PI / 2;
    satGroup.add(ring);
    group.add(satGroup);
    spinParts.push({ mesh: satGroup, rx: 0.8, ry: 2.8, rz: 0.4 });
  } else if (skinId === 'sakura') {
    const petalGroup = new THREE.Group();
    const petalGeo = new THREE.ConeGeometry(0.19, 0.48, 4);
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: 0xf472b6,
      emissiveIntensity: 0.48,
      metalness: 0.35,
      roughness: 0.52,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, petalMat);
      petal.position.set(Math.cos(a) * BALL_RADIUS * 1.18, Math.sin(a) * BALL_RADIUS * 1.18, 0);
      petal.rotation.z = a - Math.PI / 2;
      petal.rotation.x = 0.25;
      petalGroup.add(petal);
    }
    const goldCrown = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.14, 0.045, 10, 40), trimMat);
    goldCrown.rotation.y = Math.PI * 0.32;
    group.add(petalGroup, goldCrown);
    spinParts.push({ mesh: petalGroup, rx: 0.35, ry: 0.75, rz: 2.1 });
    spinParts.push({ mesh: goldCrown, rx: -1.1, ry: 1.6, rz: 0.4 });
  } else if (skinId === 'aurora') {
    const ribbon1 = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.24, 0.055, 10, 44), trimMat);
    ribbon1.rotation.x = Math.PI * 0.28;
    const ribbon2 = new THREE.Mesh(
      new THREE.TorusGeometry(BALL_RADIUS * 1.36, 0.04, 10, 44),
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x2dd4bf,
        emissiveIntensity: 0.72,
        metalness: 0.85,
        roughness: 0.18,
      })
    );
    ribbon2.rotation.y = Math.PI * 0.45;
    const iceCollar = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.08, 0.05, 8, 32), matteRimMat);
    iceCollar.rotation.x = Math.PI / 2;
    group.add(ribbon1, ribbon2, iceCollar);
    spinParts.push({ mesh: ribbon1, rx: 1.2, ry: 1.9, rz: -0.6 });
    spinParts.push({ mesh: ribbon2, rx: -0.9, ry: 1.4, rz: 1.5 });
    spinParts.push({ mesh: iceCollar, rx: 0.2, ry: -2.0, rz: 0.4 });
  } else if (skinId === 'zenith') {
    const turbine = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.22, 0.065, 10, 40), trimMat);
    turbine.rotation.x = Math.PI * 0.5;
    const finGroup = new THREE.Group();
    const finGeo = new THREE.BoxGeometry(0.12, 0.44, 0.18);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, matteRimMat);
      fin.position.set(Math.cos(a) * BALL_RADIUS * 1.18, 0, Math.sin(a) * BALL_RADIUS * 1.18);
      fin.rotation.y = -a;
      finGroup.add(fin);
    }
    group.add(turbine, finGroup);
    spinParts.push({ mesh: turbine, rx: 1.3, ry: 2.6, rz: 0.5 });
    spinParts.push({ mesh: finGroup, rx: 0.0, ry: -2.4, rz: 0.35 });
  } else if (skinId === 'celestial') {
    // Celestial Seraph: angelic crown halo + 6 symmetrical wing blades + sky-blue celestial ring
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(BALL_RADIUS * 1.24, 0.055, 12, 48),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.25,
        metalness: 0.9,
        roughness: 0.14,
      })
    );
    crown.rotation.x = Math.PI * 0.36;

    const skyHalo = new THREE.Mesh(
      new THREE.TorusGeometry(BALL_RADIUS * 1.46, 0.036, 10, 48),
      trimMat
    );
    skyHalo.rotation.y = Math.PI * 0.32;

    const wingGroup = new THREE.Group();
    const wingBladeGeo = new THREE.ConeGeometry(0.14, 0.68, 4);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.38,
    });
    for (const side of [-1, 1]) {
      for (let w = 0; w < 3; w++) {
        const blade = new THREE.Mesh(wingBladeGeo, wingMat);
        const fanAngle = (w - 1) * 0.38;
        blade.position.set(
          side * (BALL_RADIUS * 1.22 + w * 0.06),
          Math.sin(fanAngle) * 0.36,
          -0.12 - w * 0.08
        );
        blade.rotation.z = side * (-Math.PI / 2 + fanAngle * 0.7);
        blade.rotation.y = side * 0.25;
        wingGroup.add(blade);
      }
    }

    group.add(crown, skyHalo, wingGroup);
    spinParts.push({ mesh: crown, rx: 0.5, ry: 2.2, rz: 0.6 });
    spinParts.push({ mesh: skyHalo, rx: -0.9, ry: 1.5, rz: 1.4 });
    spinParts.push({ mesh: wingGroup, rx: 0.0, ry: 1.25, rz: 0.0 });
  } else {
    // omega void accretion disc + tilted halo
    const disc = new THREE.Mesh(
      new THREE.TorusGeometry(BALL_RADIUS * 1.38, 0.11, 12, 48),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0x9333ea,
        emissiveIntensity: 1.1,
        metalness: 0.85,
        roughness: 0.18,
      })
    );
    disc.rotation.x = Math.PI * 0.42;
    const outerArc = new THREE.Mesh(new THREE.TorusGeometry(BALL_RADIUS * 1.56, 0.035, 8, 48), matteRimMat);
    outerArc.rotation.y = Math.PI * 0.35;
    group.add(disc, outerArc);
    spinParts.push({ mesh: disc, rx: 0.3, ry: 0.0, rz: 2.8 });
    spinParts.push({ mesh: outerArc, rx: -1.2, ry: 1.9, rz: 0.4 });
  }

  // 4. Active Shield Halo (toggled visible when shield/power active)
  const shieldHalo = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS * 1.48, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false,
    })
  );
  shieldHalo.visible = false;
  group.add(shieldHalo);

  return { group, shaderMaterials, spinParts, shieldHalo };
}

interface SharedPickupPool {
  shardGeo: THREE.OctahedronGeometry;
  shardRingGeo: THREE.TorusGeometry;
  shardRingMat: THREE.MeshBasicMaterial;
  novaCoreGeo: THREE.OctahedronGeometry;
  novaRingAGeo: THREE.TorusGeometry;
  novaRingAMat: THREE.MeshBasicMaterial;
  novaRingBGeo: THREE.TorusGeometry;
  novaRingBMat: THREE.MeshBasicMaterial;
  auraGeo: THREE.SphereGeometry;
  innerGeos: Record<'shield' | 'turbo' | 'magnet' | 'bridge', THREE.BufferGeometry>;
  outerRing1Geo: THREE.TorusGeometry;
  outerRing2Geo: THREE.TorusGeometry;
  coreMats: Record<PowerUpType, THREE.MeshStandardMaterial>;
  ring1Mats: Record<'shield' | 'turbo' | 'magnet' | 'bridge', THREE.MeshStandardMaterial>;
  ring2Mats: Record<'shield' | 'turbo' | 'magnet' | 'bridge', THREE.MeshBasicMaterial>;
  auraMats: Record<'shield' | 'turbo' | 'magnet' | 'bridge' | 'nova', THREE.MeshBasicMaterial>;
  symbolMats: Record<'shield' | 'turbo' | 'magnet' | 'bridge' | 'nova', THREE.SpriteMaterial>;
}

let cachedPickupPool: SharedPickupPool | null = null;

function markShared<T extends { userData: Record<string, unknown> }>(item: T): T {
  item.userData.shared = true;
  return item;
}

function createPowerUpSymbolTexture(
  type: 'shield' | 'turbo' | 'magnet' | 'bridge' | 'nova',
  hexColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);

  // Outer glowing rim + dark contrast core disc so the icon pops in any tunnel color
  const glow = ctx.createRadialGradient(128, 128, 52, 128, 128, 124);
  glow.addColorStop(0, `${hexColor}cc`);
  glow.addColorStop(0.7, `${hexColor}66`);
  glow.addColorStop(1, `${hexColor}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(6, 10, 26, 0.92)';
  ctx.beginPath();
  ctx.arc(128, 128, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 10;
  ctx.strokeStyle = hexColor;
  ctx.beginPath();
  ctx.arc(128, 128, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'shield') {
    // Crisp holographic shield crest
    ctx.fillStyle = `${hexColor}44`;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(128, 70);
    ctx.lineTo(176, 90);
    ctx.lineTo(170, 140);
    ctx.quadraticCurveTo(156, 174, 128, 190);
    ctx.quadraticCurveTo(100, 174, 86, 140);
    ctx.lineTo(80, 90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(106, 130);
    ctx.lineTo(124, 148);
    ctx.lineTo(154, 112);
    ctx.stroke();
  } else if (type === 'turbo') {
    // Twin hyper-speed chevrons >>
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(82, 92);
    ctx.lineTo(120, 128);
    ctx.lineTo(82, 164);
    ctx.stroke();

    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(130, 92);
    ctx.lineTo(168, 128);
    ctx.lineTo(130, 164);
    ctx.stroke();
  } else if (type === 'magnet') {
    // Bold U-horseshoe magnet with contrasting red/cyan pole tips
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(128, 134, 42, 0, Math.PI, false);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(86, 134);
    ctx.lineTo(86, 92);
    ctx.moveTo(170, 134);
    ctx.lineTo(170, 92);
    ctx.stroke();

    // Pole tips
    ctx.fillStyle = '#ff2a5f';
    ctx.fillRect(74, 80, 24, 24);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(158, 80, 24, 24);

    // Attraction pulse wave
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 92, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (type === 'bridge') {
    // Arched Cosmic Bridge deck + anti-hole barrier
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(74, 146);
    ctx.lineTo(182, 146);
    ctx.stroke();

    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(128, 146, 44, Math.PI, 0, false);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(82, 146, 14, 30);
    ctx.fillRect(160, 146, 14, 30);
  } else if (type === 'nova') {
    // 8-point starburst Nova cross
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = hexColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 54 : 20;
      const px = 128 + Math.cos(a) * r;
      const py = 128 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  return tex;
}

function getSharedPickupPool(): SharedPickupPool {
  if (cachedPickupPool) return cachedPickupPool;

  const colorMap: Record<PowerUpType, number> = {
    shield: 0x00e5ff,
    turbo: 0xff6d00,
    magnet: 0x00e676,
    bridge: 0xa020f0,
    shard: 0xfacc15,
    nova: 0xff1493,
  };

  const makeCoreMat = (type: PowerUpType) =>
    markShared(
      new THREE.MeshStandardMaterial({
        color: colorMap[type],
        emissive: colorMap[type],
        emissiveIntensity: type === 'nova' ? 2.1 : type === 'shard' ? 0.48 : 1.75,
        metalness: type === 'shard' ? 0.72 : 0.3,
        roughness: type === 'shard' ? 0.24 : 0.16,
      })
    );

  const makeRing1Mat = (hex: number) =>
    markShared(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.45,
        metalness: 0.65,
        roughness: 0.16,
      })
    );

  const makeRing2Mat = (hex: number) =>
    markShared(
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.94,
      })
    );

  const makeAuraMat = (hex: number, opacity: number) =>
    markShared(
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

  const makeSymbolMat = (type: 'shield' | 'turbo' | 'magnet' | 'bridge' | 'nova', hexCss: string) =>
    markShared(
      new THREE.SpriteMaterial({
        map: createPowerUpSymbolTexture(type, hexCss),
        transparent: true,
        depthWrite: false,
        depthTest: true,
      })
    );

  cachedPickupPool = {
    shardGeo: markShared(new THREE.OctahedronGeometry(0.54, 0)),
    shardRingGeo: markShared(new THREE.TorusGeometry(0.78, 0.035, 8, 20)),
    shardRingMat: markShared(
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.38 })
    ),
    novaCoreGeo: markShared(new THREE.OctahedronGeometry(0.92, 0)),
    novaRingAGeo: markShared(new THREE.TorusGeometry(1.42, 0.1, 8, 24)),
    novaRingAMat: markShared(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96 })
    ),
    novaRingBGeo: markShared(new THREE.TorusGeometry(1.66, 0.075, 8, 24)),
    novaRingBMat: markShared(
      new THREE.MeshBasicMaterial({ color: 0xff1493, transparent: true, opacity: 0.94 })
    ),
    auraGeo: markShared(new THREE.SphereGeometry(1.52, 16, 16)),
    innerGeos: {
      shield: markShared(new THREE.IcosahedronGeometry(0.76, 0)),
      turbo: markShared(new THREE.ConeGeometry(0.66, 1.38, 6)),
      magnet: markShared(new THREE.TorusGeometry(0.6, 0.22, 10, 22, Math.PI * 1.28)),
      bridge: markShared(new THREE.BoxGeometry(1.36, 0.32, 0.94)),
    },
    outerRing1Geo: markShared(new THREE.TorusGeometry(1.18, 0.095, 8, 24)),
    outerRing2Geo: markShared(new THREE.TorusGeometry(1.38, 0.06, 6, 24)),
    coreMats: {
      shield: makeCoreMat('shield'),
      turbo: makeCoreMat('turbo'),
      magnet: makeCoreMat('magnet'),
      bridge: makeCoreMat('bridge'),
      shard: makeCoreMat('shard'),
      nova: makeCoreMat('nova'),
    },
    ring1Mats: {
      shield: makeRing1Mat(colorMap.shield),
      turbo: makeRing1Mat(colorMap.turbo),
      magnet: makeRing1Mat(colorMap.magnet),
      bridge: makeRing1Mat(colorMap.bridge),
    },
    ring2Mats: {
      shield: makeRing2Mat(colorMap.shield),
      turbo: makeRing2Mat(colorMap.turbo),
      magnet: makeRing2Mat(colorMap.magnet),
      bridge: makeRing2Mat(colorMap.bridge),
    },
    auraMats: {
      shield: makeAuraMat(colorMap.shield, 0.34),
      turbo: makeAuraMat(colorMap.turbo, 0.34),
      magnet: makeAuraMat(colorMap.magnet, 0.36),
      bridge: makeAuraMat(colorMap.bridge, 0.38),
      nova: makeAuraMat(colorMap.nova, 0.46),
    },
    symbolMats: {
      shield: makeSymbolMat('shield', '#00e5ff'),
      turbo: makeSymbolMat('turbo', '#ff6d00'),
      magnet: makeSymbolMat('magnet', '#00e676'),
      bridge: makeSymbolMat('bridge', '#a020f0'),
      nova: makeSymbolMat('nova', '#ff1493'),
    },
  };

  return cachedPickupPool;
}

export function buildPowerUpMesh(type: PowerUpType): THREE.Group {
  const g = new THREE.Group();
  const pool = getSharedPickupPool();

  if (type === 'shard') {
    const gem = new THREE.Mesh(pool.shardGeo, pool.coreMats.shard);
    const halo = new THREE.Mesh(pool.shardRingGeo, pool.shardRingMat);
    g.add(gem, halo);
    return g;
  }

  if (type === 'nova') {
    const core = new THREE.Mesh(pool.novaCoreGeo, pool.coreMats.nova);
    const ringA = new THREE.Mesh(pool.novaRingAGeo, pool.novaRingAMat);
    ringA.rotation.x = Math.PI / 4;
    const ringB = new THREE.Mesh(pool.novaRingBGeo, pool.novaRingBMat);
    ringB.rotation.y = Math.PI / 3;
    const aura = new THREE.Mesh(pool.auraGeo, pool.auraMats.nova);
    const badge = new THREE.Sprite(pool.symbolMats.nova);
    badge.scale.set(2.35, 2.35, 1);
    badge.position.set(0, 1.55, 0);
    g.add(core, ringA, ringB, aura, badge);
    return g;
  }

  const inner = new THREE.Mesh(pool.innerGeos[type], pool.coreMats[type]);
  const ring1 = new THREE.Mesh(pool.outerRing1Geo, pool.ring1Mats[type]);
  ring1.rotation.x = Math.PI / 3;
  const ring2 = new THREE.Mesh(pool.outerRing2Geo, pool.ring2Mats[type]);
  ring2.rotation.y = Math.PI / 3;
  const aura = new THREE.Mesh(pool.auraGeo, pool.auraMats[type]);

  // Crisp always-facing symbol badge floating cleanly above/over the power-up core
  const badge = new THREE.Sprite(pool.symbolMats[type]);
  badge.scale.set(2.2, 2.2, 1);
  badge.position.set(0, 1.45, 0);

  g.add(inner, ring1, ring2, aura, badge);
  return g;
}

export interface FinishPortalHandle {
  group: THREE.Group;
  portalMat: THREE.ShaderMaterial;
  spinRings: THREE.Mesh[];
}

export function buildFinishPortal(
  zPos: number,
  yCenter = 0,
  accentHex = 0x22d3ee
): FinishPortalHandle {
  const group = new THREE.Group();
  group.position.set(0, yCenter, zPos);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x161b30,
    metalness: 0.88,
    roughness: 0.24,
    side: THREE.DoubleSide,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.5,
    metalness: 0.65,
    roughness: 0.16,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 1.65,
    metalness: 0.72,
    roughness: 0.14,
  });

  // 1. Armored Tunnel-Flush Docking Sleeve & Stargate Gantry (seals tunnel mouth with zero void gap)
  const dockingSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(TUNNEL_RADIUS + 0.28, TUNNEL_RADIUS + 0.28, 9.0, 32, 1, true),
    hullMat
  );
  dockingSleeve.rotation.x = Math.PI / 2;
  dockingSleeve.position.z = 1.5;

  const dockingFlange = new THREE.Mesh(
    new THREE.RingGeometry(TUNNEL_RADIUS - 0.15, 20.6, 48),
    hullMat
  );
  dockingFlange.position.z = 0.25;

  const gantry = new THREE.Mesh(new THREE.TorusGeometry(19.6, 1.85, 16, 48), hullMat);
  const neonRim = new THREE.Mesh(new THREE.TorusGeometry(TUNNEL_RADIUS + 0.45, 0.55, 12, 48), trimMat);
  neonRim.position.z = 0.65;
  group.add(dockingSleeve, dockingFlange, gantry, neonRim);

  // 2. Counter-Rotating Hyperspace Accelerator Rings
  const spinRings: THREE.Mesh[] = [];
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(15.6, 0.34, 10, 40), goldMat);
  ring1.position.z = 1.35;
  ring1.userData = { spinZ: 0.85, spinY: 0 };
  spinRings.push(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(14.3, 0.24, 10, 40), trimMat);
  ring2.position.z = -0.55;
  ring2.userData = { spinZ: -1.15, spinY: 0 };
  spinRings.push(ring2);
  group.add(ring1, ring2);

  // 3. 8 Structural Buttress Pylons & Exit Beacon Pods around perimeter
  const pylonGeo = new THREE.BoxGeometry(2.6, 5.4, 4.2);
  const beaconGeo = new THREE.SphereGeometry(0.78, 12, 12);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const pylon = new THREE.Mesh(pylonGeo, hullMat);
    pylon.position.set(Math.cos(angle) * 19.6, Math.sin(angle) * 19.6, 0);
    pylon.rotation.z = angle + Math.PI / 2;
    group.add(pylon);

    const beacon = new THREE.Mesh(beaconGeo, i % 2 === 0 ? goldMat : trimMat);
    beacon.position.set(Math.cos(angle) * 17.2, Math.sin(angle) * 17.2, 1.35);
    group.add(beacon);
  }

  // 4. Opaque Deep-Space Seal Backing + Custom GLSL Radial Hyperspace Vortex Disk
  const accentColor = new THREE.Color(accentHex);
  const sealColor = accentColor.clone().multiplyScalar(0.18).add(new THREE.Color(0x060818));
  const opaqueSeal = new THREE.Mesh(
    new THREE.CircleGeometry(15.4, 48),
    new THREE.MeshBasicMaterial({
      color: sealColor,
      side: THREE.DoubleSide,
      transparent: false,
    })
  );
  opaqueSeal.position.z = -0.9;
  group.add(opaqueSeal);

  const portalMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: accentColor },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uAccent;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float angle = atan(p.y, p.x);
        float spiral = sin(angle * 7.0 - r * 14.0 - uTime * 5.2) * 0.5 + 0.5;
        float ripple = sin(r * 22.0 - uTime * 6.5) * 0.5 + 0.5;
        float rim = smoothstep(0.62, 0.98, r);
        float core = exp(-r * r * 5.5);
        vec3 col = mix(uAccent, vec3(1.0, 0.92, 0.45), spiral * 0.55 + rim * 0.35);
        col += vec3(0.95, 0.98, 1.0) * core * 1.15;
        float alpha = (0.48 + 0.42 * ripple + 0.35 * rim + 0.5 * core) * smoothstep(1.0, 0.9, r);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.98));
      }
    `,
  });
  const vortexDisk = new THREE.Mesh(new THREE.CircleGeometry(15.0, 48), portalMat);
  vortexDisk.position.z = -0.15;
  group.add(vortexDisk);

  // 5. Realistic Portal Exit Illumination
  const exitLight = new THREE.PointLight(accentHex, 4.8, 105, 1.4);
  exitLight.position.set(0, 0, 12);
  group.add(exitLight);

  return { group, portalMat, spinRings };
}

export function createStarSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.22, 'rgba(240,249,255,0.88)');
  grad.addColorStop(0.55, 'rgba(186,230,253,0.28)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNebulaCloudTexture(primaryHex: string, secondaryHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const lobes = [
    { x: 128, y: 128, r: 112, c: primaryHex, a: '44' },
    { x: 96, y: 108, r: 82, c: secondaryHex, a: '3d' },
    { x: 158, y: 148, r: 86, c: primaryHex, a: '34' },
  ];
  for (const l of lobes) {
    const g = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
    g.addColorStop(0, `${l.c}${l.a}`);
    g.addColorStop(0.55, `${l.c}16`);
    g.addColorStop(1, `${l.c}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVenusTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base creamy golden sulfuric atmosphere gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 256);
  baseGrad.addColorStop(0.0, '#d8aa5b');
  baseGrad.addColorStop(0.18, '#f0d28b');
  baseGrad.addColorStop(0.38, '#f7e4b2');
  baseGrad.addColorStop(0.5, '#e2b05e');
  baseGrad.addColorStop(0.65, '#f6dfb0');
  baseGrad.addColorStop(0.84, '#c9873b');
  baseGrad.addColorStop(1.0, '#b5722c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Dense horizontal cloud bands & equatorial V-chevron sulfuric waves characteristic of Venus
  const bandPalette = [
    'rgba(255, 244, 214, 0.42)',
    'rgba(226, 176, 94, 0.36)',
    'rgba(201, 135, 59, 0.32)',
    'rgba(247, 228, 178, 0.45)',
    'rgba(181, 114, 44, 0.25)',
  ];

  for (let b = 0; b < 28; b++) {
    const baseY = (b / 28) * 256;
    const thickness = 5 + ((b * 7) % 10);
    ctx.strokeStyle = bandPalette[b % bandPalette.length];
    ctx.lineWidth = thickness;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const wave =
        Math.sin((x / 512) * Math.PI * 4 + b * 0.7) * 5.5 +
        Math.cos((x / 512) * Math.PI * 8 - b * 0.4) * 2.5;
      const chevron = Math.sin((x / 512) * Math.PI * 2) * (1 - Math.abs(baseY - 128) / 128) * 7.0;
      const y = baseY + wave + chevron;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Soft swirling cloud wisps across the upper troposphere
  for (let w = 0; w < 18; w++) {
    const cx = ((w * 79) % 480) + 16;
    const cy = ((w * 43) % 210) + 22;
    const rx = 38 + ((w * 17) % 44);
    const ry = 8 + ((w * 5) % 8);
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0, w % 2 === 0 ? 'rgba(255, 248, 228, 0.34)' : 'rgba(196, 128, 48, 0.26)');
    g.addColorStop(1, 'rgba(255, 244, 214, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.restore();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface CosmicBackdropHandle {
  group: THREE.Group;
  planetGroup: THREE.Group;
  nebulaSprites: THREE.Sprite[];
  planetMesh: THREE.Mesh;
}

export function buildCosmicBackdrop(theme: 'dark' | 'light'): CosmicBackdropHandle {
  const group = new THREE.Group();
  const planetGroup = new THREE.Group();
  planetGroup.position.set(104, 44, -440);

  const isLight = theme === 'light';
  const venusTex = createVenusTexture();
  const planetMat = new THREE.MeshStandardMaterial({
    map: venusTex,
    emissiveMap: venusTex,
    emissive: 0xd99b43,
    emissiveIntensity: isLight ? 0.26 : 0.38,
    metalness: 0.04,
    roughness: 0.78,
    transparent: false,
    opacity: 1.0,
    fog: false,
  });
  const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(56, 40, 30), planetMat);
  planetMesh.rotation.z = 0.08;
  planetGroup.add(planetMesh);

  // Subtle golden Venusian atmospheric limb glow (solid planet, no planetary rings)
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: isLight ? 0.16 : 0.22,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(59.5, 28, 20), haloMat);
  planetGroup.add(halo);
  group.add(planetGroup);

  const nebulaTexA = createNebulaCloudTexture(
    isLight ? '#38bdf8' : '#6366f1',
    isLight ? '#a855f7' : '#ec4899'
  );
  const nebulaTexB = createNebulaCloudTexture(
    isLight ? '#818cf8' : '#06b6d4',
    isLight ? '#f472b6' : '#a855f7'
  );

  const nebulaSprites: THREE.Sprite[] = [];
  const anchors = [
    { x: -165, y: 85, z: -260, s: 250, tex: nebulaTexA },
    { x: 180, y: -95, z: -340, s: 270, tex: nebulaTexB },
    { x: -145, y: -110, z: -520, s: 290, tex: nebulaTexB },
    { x: 195, y: 120, z: -640, s: 310, tex: nebulaTexA },
    { x: 40, y: 155, z: -430, s: 240, tex: nebulaTexA },
    { x: -70, y: -155, z: -760, s: 320, tex: nebulaTexB },
  ];

  anchors.forEach((a, idx) => {
    const mat = new THREE.SpriteMaterial({
      map: a.tex,
      transparent: true,
      opacity: isLight ? 0.26 : 0.56,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(a.x, a.y, a.z);
    sprite.scale.set(a.s, a.s, 1);
    sprite.userData = { baseZ: a.z, driftPhase: idx * 1.1 };
    group.add(sprite);
    nebulaSprites.push(sprite);
  });

  return { group, planetGroup, nebulaSprites, planetMesh };
}

export function buildMenuAstrolabe(yCenter: number, zCenter = -22): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, yCenter, zCenter);

  const ringDefs = [
    { r: 9.2, tube: 0.34, color: 0xff007f, rx: 0.4, ry: 0.2, rz: 0.1 },
    { r: 11.6, tube: 0.28, color: 0x00e5ff, rx: -0.3, ry: 0.5, rz: -0.2 },
    { r: 14.0, tube: 0.22, color: 0xfacc15, rx: 0.2, ry: -0.4, rz: 0.35 },
  ];

  ringDefs.forEach((def) => {
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.color,
      emissiveIntensity: 0.85,
      metalness: 0.88,
      roughness: 0.18,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(def.r, def.tube, 14, 72), mat);
    ring.userData = { speedX: def.rx, speedY: def.ry, speedZ: def.rz };
    g.add(ring);
  });

  return g;
}
