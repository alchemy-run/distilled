/**
 * CRC32 checksum in plain JavaScript, for runtimes without Node's
 * `zlib.crc32` (browsers; Node before 20.15). The checksum itself is
 * Effect's `effect/encoding/Crc32`.
 */

import * as EffectCrc32 from "effect/encoding/Crc32";
import type { Checksum } from "./checksum.ts";

export const checksumBytes = (checksum: number): Uint8Array =>
  Uint8Array.of(
    (checksum & 0xff000000) >>> 24,
    (checksum & 0x00ff0000) >>> 16,
    (checksum & 0x0000ff00) >>> 8,
    checksum & 0x000000ff,
  );

export class Crc32 implements Checksum {
  private checksum = 0;

  update(data: Uint8Array) {
    this.checksum = EffectCrc32.update(this.checksum, data);
  }

  digest(): Uint8Array {
    return checksumBytes(this.checksum >>> 0);
  }

  reset() {
    this.checksum = 0;
  }
}
