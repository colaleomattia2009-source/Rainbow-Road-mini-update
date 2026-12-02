import * as THREE from 'three';
import { CosmicBackdropHandle } from '../shaders';
import { ThemeMode } from '../types';

export function buildGpuStarfield(
  count: number,
  theme: ThemeMode,
  spriteTexture: THREE.CanvasTexture | null,
  scrollUniform: { value: number }
): THREE.Points {
  const clampedCount = Math.max(200, Math.min(5000, Math.round(count)));
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(clampedCount * 3);
  const colors = new Float32Array(clampedCount * 3);

  const isLight = theme === 'light';
  const palette = isLight
    ? [
        new THREE.Color(0x312e81),
        new THREE.Color(0x1d4ed8),
        new THREE.Color(0x6d28d9),
        new THREE.Color(0xd97706),
        new THREE.Color(0x0e7490),
        new THREE.Color(0xbe185d),
      ]
    : [
        new THREE.Color(0xffffff),
        new THREE.Color(0xbfdbfe),
        new THREE.Color(0xfef08a),
        new THREE.Color(0xfdba74),
        new THREE.Color(0xc4b5fd),
        new THREE.Color(0x67e8f9),
      ];

  for (let i = 0; i < clampedCount; i++) {
    const radius = 54 + Math.random() * 380;
    const theta = Math.random() * Math.PI * 2;
    const z = -1350 + Math.random() * 1400;

    positions[i * 3] = radius * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(theta);
    positions[i * 3 + 2] = z;

    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: isLight ? 4.4 : 2.9,
    map: spriteTexture,
    vertexColors: true,
    transparent: true,
    opacity: isLight ? 0.92 : 0.95,
    blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uStarScroll = scrollUniform;
    shader.vertexShader = `uniform float uStarScroll;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       transformed.z = mod(transformed.z + uStarScroll + 1350.0, 1400.0) - 1350.0;`
    );
  };
  mat.customProgramCacheKey = () => `starfield-gpu-scroll-${isLight ? 'l' : 'd'}`;

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

export function stepCosmicEnvironment(
  dt: number,
  speed: number,
  playerZ: number,
  scrollUniform: { value: number },
  starfieldPoints: THREE.Points | null,
  cosmicBackdrop: CosmicBackdropHandle | null,
  skipPositionMove = false
): void {
  scrollUniform.value = (scrollUniform.value + speed * dt) % 1400;
  if (starfieldPoints && !skipPositionMove) {
    starfieldPoints.position.set(0, 0, playerZ);
  }

  if (cosmicBackdrop) {
    if (!skipPositionMove) {
      cosmicBackdrop.group.position.set(0, 0, playerZ);
    }
    cosmicBackdrop.planetMesh.rotation.y += dt * 0.032;
    const sprites = cosmicBackdrop.nebulaSprites;
    for (let i = 0; i < sprites.length; i++) {
      const sp = sprites[i];
      sp.position.z += speed * 0.18 * dt;
      if (sp.position.z > 40) {
        sp.position.z = -760;
      } else if (sp.position.z < -850) {
        const baseZ = typeof sp.userData?.baseZ === 'number' ? sp.userData.baseZ : -400;
        sp.position.z = baseZ;
      }
    }
  }
}
