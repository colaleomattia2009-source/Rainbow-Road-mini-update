import { SEGMENTS } from '../rules';

/**
 * Pre-allocated TypedArray scratch pool used when building 2P infinite tunnel chunks
 * so streaming new 40-ring chunks allocates zero temporary JS arrays or GC garbage.
 */
export class ChunkBufferPool {
  public readonly chunkRings: number;
  public readonly pos: Float32Array;
  public readonly norm: Float32Array;
  public readonly col: Float32Array;
  public readonly uv: Float32Array;
  public readonly idx: Uint16Array;

  public readonly bridgePos: Float32Array;
  public readonly bridgeNorm: Float32Array;
  public readonly bridgeUv: Float32Array;
  public readonly bridgeIdx: Uint16Array;

  constructor(chunkRings = 40) {
    this.chunkRings = chunkRings;
    const maxQuads = chunkRings * SEGMENTS;
    const maxVerts = maxQuads * 4;
    const maxIndices = maxQuads * 6;

    this.pos = new Float32Array(maxVerts * 3);
    this.norm = new Float32Array(maxVerts * 3);
    this.col = new Float32Array(maxVerts * 3);
    this.uv = new Float32Array(maxVerts * 2);
    this.idx = new Uint16Array(maxIndices);

    this.bridgePos = new Float32Array(maxVerts * 3);
    this.bridgeNorm = new Float32Array(maxVerts * 3);
    this.bridgeUv = new Float32Array(maxVerts * 2);
    this.bridgeIdx = new Uint16Array(maxIndices);
  }
}
