import { createMockPhotoSource, defaultAssets } from '../src/photo-source/mockPhotoSource';
import { testPhotoSourceContract } from './photo-source-contract';

testPhotoSourceContract('mock (browser channel)', (variant = 'standard') => ({
  source: createMockPhotoSource(variant === 'empty' ? [] : defaultAssets),
  knownAssetId: defaultAssets[0].id,
  unknownAssetId: 'does-not-exist',
}));

// A9 (2026-08-22 addendum, spec.md AC21): the onBatch assertions used to live here as a
// mock-only describe block — the four real PhotoSource implementations had not wired `onBatch`
// yet at that point. They were graduated into the shared suite in tests/photo-source-contract.ts
// during Cmok's AC21/AC22 build, so they now run against every implementation via every runner of
// this suite (see also tests/browser-source.test.ts and tests/tauri-source.test.ts).
