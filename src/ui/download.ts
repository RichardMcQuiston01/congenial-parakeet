import { err, ok, type Result } from '../core/result';

/** Saves `content` as a file through a temporary object URL. */
export function downloadFile(
  fileName: string,
  content: string | Uint8Array,
  mimeType: string
): Result<void> {
  try {
    const url = URL.createObjectURL(
      new Blob([content as BlobPart], { type: mimeType })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    // Give the browser a moment to start the download before revoking.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return ok(undefined);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(`Could not save ${fileName}: ${reason}`);
  }
}
