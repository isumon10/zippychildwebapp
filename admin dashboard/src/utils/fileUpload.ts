export interface FileReadResult {
  dataUrl: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20MB

export function readFileAsDataUrl(
  file: File,
  kind: 'image' | 'pdf' = 'image',
): Promise<FileReadResult> {
  return new Promise((resolve, reject) => {
    const limit = kind === 'pdf' ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
    if (file.size > limit) {
      const maxMb = Math.round(limit / (1024 * 1024));
      reject(new Error(`File exceeds maximum allowed size of ${maxMb} MB.`));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Failed to read file contents.'));
        return;
      }
      resolve({
        dataUrl: result,
        fileName: file.name,
        sizeBytes: file.size,
        mimeType: file.type,
      });
    };
    reader.onerror = () => {
      reject(new Error('Could not read the selected file.'));
    };
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
