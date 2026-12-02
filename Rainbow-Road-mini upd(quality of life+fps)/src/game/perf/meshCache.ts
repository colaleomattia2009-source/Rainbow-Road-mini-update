import * as THREE from 'three';
import { BALL_RADIUS, TUNNEL_RADIUS } from '../rules';

/**
 * Shared GPU geometries & materials kept alive across runs and modes.
 * Every cached resource sets `userData.shared = true` so `disposeObject()`
 * never frees shared buffers when swapping tracks or tearing down chunks.
 */
export class EngineMeshCache {
  public readonly tunnelMat: THREE.MeshStandardMaterial;
  public readonly bridgeMat: THREE.MeshStandardMaterial;
  public readonly boostPadMat: THREE.MeshStandardMaterial;
  public readonly archGeo1P: THREE.TorusGeometry;
  public readonly archGeo2P: THREE.TorusGeometry;
  public readonly cutsceneRingGeo1P: THREE.TorusGeometry;
  public readonly cutsceneRingGeo2P: THREE.TorusGeometry;
  public readonly editorCursorGeo: THREE.TorusGeometry;
  public readonly editorCursorMat: THREE.MeshBasicMaterial;
  public readonly editorHoleMat: THREE.MeshBasicMaterial;
  private readonly archMats = new Map<number, THREE.MeshStandardMaterial>();

  constructor(tileTexture: THREE.CanvasTexture) {
    this.tunnelMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      map: tileTexture,
      roughness: 0.32,
      metalness: 0.1,
      envMapIntensity: 0.25,
      transparent: false,
    });
    this.tunnelMat.userData.shared = true;
    this.tunnelMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += diffuseColor.rgb * 0.30;`
      );
    };

    this.bridgeMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 1.15,
      map: tileTexture,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      roughness: 0.25,
      metalness: 0.35,
    });
    this.bridgeMat.userData.shared = true;

    this.boostPadMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.55,
      map: tileTexture,
      side: THREE.DoubleSide,
      roughness: 0.16,
      metalness: 0.45,
    });
    this.boostPadMat.userData.shared = true;

    this.archGeo1P = new THREE.TorusGeometry(TUNNEL_RADIUS + 0.85, 0.44, 10, 44);
    this.archGeo1P.userData.shared = true;

    this.archGeo2P = new THREE.TorusGeometry(TUNNEL_RADIUS + 0.85, 0.44, 6, 28);
    this.archGeo2P.userData.shared = true;

    this.cutsceneRingGeo1P = new THREE.TorusGeometry(BALL_RADIUS * 1.45, 0.12, 10, 36);
    this.cutsceneRingGeo1P.userData.shared = true;

    this.cutsceneRingGeo2P = new THREE.TorusGeometry(BALL_RADIUS * 1.45, 0.12, 8, 28);
    this.cutsceneRingGeo2P.userData.shared = true;

    this.editorCursorGeo = new THREE.TorusGeometry(TUNNEL_RADIUS - 0.15, 0.22, 8, 32);
    this.editorCursorGeo.userData.shared = true;

    this.editorCursorMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.editorCursorMat.userData.shared = true;

    this.editorHoleMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      wireframe: true,
    });
    this.editorHoleMat.userData.shared = true;
  }

  public getArchMaterial(colorHex: number): THREE.MeshStandardMaterial {
    let mat = this.archMats.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.82,
        metalness: 0.85,
        roughness: 0.22,
      });
      mat.userData.shared = true;
      this.archMats.set(colorHex, mat);
    }
    return mat;
  }

  public dispose(): void {
    this.tunnelMat.dispose();
    this.bridgeMat.dispose();
    this.boostPadMat.dispose();
    this.archGeo1P.dispose();
    this.archGeo2P.dispose();
    this.cutsceneRingGeo1P.dispose();
    this.cutsceneRingGeo2P.dispose();
    this.editorCursorGeo.dispose();
    this.editorCursorMat.dispose();
    this.editorHoleMat.dispose();
    this.archMats.forEach((m) => m.dispose());
    this.archMats.clear();
  }
}
