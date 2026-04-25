import { Blob as NodeBlob } from 'node:buffer';
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

Object.defineProperty(globalThis, 'Blob', {
  value: NodeBlob,
});
