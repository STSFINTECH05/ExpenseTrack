import assert from 'node:assert';
import {
  MAX_FILE_BYTES,
  MAX_BATCH_PAGES,
  isStatementUploadFeatureEnabled,
  validateClientSelectedFiles,
  buildStatementGroupsManifest,
} from '../src/utils/statementUploadConfig.js';

// 1. Feature flag checks
assert.strictEqual(isStatementUploadFeatureEnabled({}), false, 'Flag must default to disabled');
assert.strictEqual(
  isStatementUploadFeatureEnabled({ VITE_ENABLE_STATEMENT_UPLOAD: 'false' }),
  false
);
assert.strictEqual(
  isStatementUploadFeatureEnabled({ VITE_ENABLE_STATEMENT_UPLOAD: 'true' }),
  true
);

// 2. Client validation checks
assert.strictEqual(validateClientSelectedFiles([]).valid, false);
assert.strictEqual(
  validateClientSelectedFiles([{ name: 'bad.exe', size: 100 }]).valid,
  false
);
assert.strictEqual(
  validateClientSelectedFiles([{ name: 'huge.pdf', size: MAX_FILE_BYTES + 1 }]).valid,
  false
);

const tooMany = Array.from({ length: MAX_BATCH_PAGES + 1 }, (_, i) => ({
  name: `page_${i}.jpg`,
  size: 1024,
}));
assert.strictEqual(validateClientSelectedFiles(tooMany).valid, false);

const validFiles = [
  { name: 'page1.jpg', size: 1024 },
  { name: 'page2.heic', size: 2048 },
  { name: 'december.pdf', size: 4096 },
  { name: 'january.xlsx', size: 4096 },
];
assert.strictEqual(validateClientSelectedFiles(validFiles).valid, true);

// 3. Multi-page photo grouping manifest
const grouped = buildStatementGroupsManifest(validFiles, { groupPhotos: true });
assert.strictEqual(grouped.length, 3);
assert.strictEqual(grouped[0].type, 'photo_group');
assert.deepStrictEqual(grouped[0].fileIndices, [0, 1]);
assert.deepStrictEqual(grouped[1].fileIndices, [2]);
assert.deepStrictEqual(grouped[2].fileIndices, [3]);

const ungrouped = buildStatementGroupsManifest(validFiles, { groupPhotos: false });
assert.strictEqual(ungrouped.length, 4);
assert.ok(ungrouped.every((g) => g.type === 'single'));

console.log('ALL FRONTEND STATEMENT UPLOAD CONFIG TESTS PASSED.');
