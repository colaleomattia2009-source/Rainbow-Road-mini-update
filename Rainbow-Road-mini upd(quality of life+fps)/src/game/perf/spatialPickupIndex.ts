/**
 * Ring-bucketed spatial index for pickups & shards so frame updates only iterate
 * items inside the active Z-window around the player rather than scanning the entire level.
 */
export class SpatialPickupIndex<T extends { ring: number; collected: boolean }> {
  private readonly bucketSize: number;
  private buckets = new Map<number, T[]>();

  constructor(bucketSize = 8) {
    this.bucketSize = Math.max(1, bucketSize);
  }

  public clear(): void {
    this.buckets.clear();
  }

  public insert(item: T): void {
    const key = Math.floor(item.ring / this.bucketSize);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = [];
      this.buckets.set(key, bucket);
    }
    bucket.push(item);
  }

  public rebuild(items: readonly T[]): void {
    this.buckets.clear();
    for (let i = 0; i < items.length; i++) {
      this.insert(items[i]);
    }
  }

  /**
   * Visits every non-collected pickup in buckets overlapping `[minRing, maxRing]`.
   */
  public queryRange(minRing: number, maxRing: number, visitor: (item: T) => void): void {
    const startBucket = Math.floor(minRing / this.bucketSize);
    const endBucket = Math.floor(maxRing / this.bucketSize);
    for (let b = startBucket; b <= endBucket; b++) {
      const bucket = this.buckets.get(b);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const item = bucket[i];
        if (!item.collected) {
          visitor(item);
        }
      }
    }
  }
}
