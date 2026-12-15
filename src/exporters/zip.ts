import { strToU8, zipSync } from 'fflate';
import { err, ok, type Result } from '../core/result';

/** One file inside the zip. */
export interface ZipEntry {
  readonly name: string;
  readonly data: string | Uint8Array;
}

/** Bundles files into one `.zip`. */
export function exportZip(entries: readonly ZipEntry[]): Result<Uint8Array> {
  try {
    const files: Record<string, Uint8Array> = {};
    for (const entry of entries) {
      files[entry.name] =
        typeof entry.data === 'string' ? strToU8(entry.data) : entry.data;
    }
    return ok(zipSync(files, { level: 6 }));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(`Could not build the zip file: ${reason}`);
  }
}
