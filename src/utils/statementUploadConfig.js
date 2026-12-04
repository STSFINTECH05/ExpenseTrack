export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MiB
export const MAX_BATCH_BYTES = 250 * 1024 * 1024; // 250 MiB
export const MAX_BATCH_PAGES = 120;

export const ACCEPTED_FILE_EXTENSIONS = [
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.heic',
  '.heif',
  '.csv',
  '.xls',
  '.xlsx',
];

export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.heic', '.heif'];

export function isStatementUploadFeatureEnabled(envObj) {
  const source =
    envObj ||
    (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {});
  return String(source.VITE_ENABLE_STATEMENT_UPLOAD || '').toLowerCase() === 'true';
}

export function getFileExtension(filename = '') {
  const idx = String(filename).lastIndexOf('.');
  return idx >= 0 ? String(filename).slice(idx).toLowerCase() : '';
}

export function isImageFilename(filename = '') {
  return IMAGE_EXTENSIONS.includes(getFileExtension(filename));
}

export function validateClientSelectedFiles(files = []) {
  if (!Array.isArray(files) || files.length === 0) {
    return { valid: false, error: 'Please select at least one statement file.' };
  }
  if (files.length > MAX_BATCH_PAGES) {
    return {
      valid: false,
      error: `Too many files/pages selected (${files.length}). Maximum is ${MAX_BATCH_PAGES}.`,
    };
  }

  let totalBytes = 0;
  for (const f of files) {
    const ext = getFileExtension(f.name);
    if (!ACCEPTED_FILE_EXTENSIONS.includes(ext)) {
      return {
        valid: false,
        error: `Unsupported file "${f.name}". Allowed: PDF, JPG, PNG, HEIC, CSV, XLS, XLSX.`,
      };
    }
    const size = Number(f.size) || 0;
    if (size <= 0) {
      return { valid: false, error: `File "${f.name}" is empty.` };
    }
    if (size > MAX_FILE_BYTES) {
      return {
        valid: false,
        error: `File "${f.name}" exceeds the 25 MB per-file limit.`,
      };
    }
    totalBytes += size;
  }

  if (totalBytes > MAX_BATCH_BYTES) {
    return {
      valid: false,
      error: 'Total selected batch exceeds the 250 MB limit.',
    };
  }

  return { valid: true, totalBytes };
}

export function buildStatementGroupsManifest(files = [], { groupPhotos = true } = {}) {
  const imageIndices = [];
  const otherGroups = [];

  files.forEach((file, idx) => {
    if (isImageFilename(file.name)) {
      imageIndices.push(idx);
    } else {
      otherGroups.push({
        type: 'single',
        label: file.name,
        fileIndices: [idx],
      });
    }
  });

  const groups = [];
  if (imageIndices.length > 0) {
    if (groupPhotos && imageIndices.length > 1) {
      groups.push({
        type: 'photo_group',
        label: `Photo Statement (${imageIndices.length} pages)`,
        fileIndices: imageIndices,
      });
    } else {
      imageIndices.forEach((idx) => {
        groups.push({
          type: 'single',
          label: files[idx].name,
          fileIndices: [idx],
        });
      });
    }
  }

  groups.push(...otherGroups);
  return groups;
}
