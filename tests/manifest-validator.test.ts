import { describe, it, expect } from 'vitest';
import { validateManifest, validatePermissions } from '../src/manifest/validator.js';
import type { WidgetManifest } from '../src/types.js';

function createValidManifest(overrides?: Partial<WidgetManifest>): WidgetManifest {
  return {
    id: 'test-widget',
    name: 'Test Widget',
    version: '1.0.0',
    description: 'A test widget',
    author: 'Test Author',
    mountPoints: ['sidebar'],
    entryType: 'external',
    entryUrl: 'https://example.com/widget',
    permissions: ['read:data', 'write:config'],
    defaultConfig: { key: 'value' },
    ...overrides,
  };
}

describe('validateManifest', () => {
  it('should pass for a valid manifest', () => {
    const result = validateManifest(createValidManifest());
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should fail when name is missing', () => {
    const manifest = createValidManifest({ name: '' });
    const result = validateManifest(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('name'))).toBe(true);
  });

  it('should fail for invalid mount point', () => {
    const manifest = createValidManifest({ mountPoints: ['invalid-point' as any] });
    const result = validateManifest(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('invalid-point') || e.includes('Invalid'))).toBe(true);
  });

  it('should fail for invalid permission format', () => {
    const manifest = createValidManifest({ permissions: ['invalid-permission'] });
    const result = validateManifest(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.toLowerCase().includes('permission'))).toBe(true);
  });

  it('should validate permissions correctly via validatePermissions', () => {
    const valid = validatePermissions(['read:data', 'write:config']);
    expect(valid.valid).toBe(true);
    expect(valid.errors).toHaveLength(0);

    const invalid = validatePermissions(['bad', 'also bad', 'read:ok']);
    expect(invalid.valid).toBe(false);
    expect(invalid.errors).toHaveLength(2);
  });

  it('should pass for a valid native manifest with componentPath', () => {
    const manifest = createValidManifest({
      entryType: 'native',
      componentPath: './components/MyWidget',
      entryUrl: undefined,
    });
    const result = validateManifest(manifest);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should pass for a valid external manifest with entryUrl', () => {
    const manifest = createValidManifest({
      entryType: 'external',
      entryUrl: 'https://example.com/widget',
    });
    const result = validateManifest(manifest);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should fail for a native manifest without componentPath', () => {
    const manifest = createValidManifest({
      entryType: 'native',
      componentPath: undefined,
      entryUrl: undefined,
    });
    const result = validateManifest(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('componentPath'))).toBe(true);
  });

  it('should fail for an external manifest without entryUrl', () => {
    const manifest = createValidManifest({
      entryType: 'external',
      entryUrl: undefined,
    });
    const result = validateManifest(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('entryUrl'))).toBe(true);
  });

  it('should pass for a legacy manifest without entryType but with entryUrl (backward compat)', () => {
    const manifest = createValidManifest({
      entryType: undefined as any,
      entryUrl: 'https://example.com/widget',
    });
    // Remove entryType to simulate legacy manifest
    delete (manifest as any).entryType;
    const result = validateManifest(manifest);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});
