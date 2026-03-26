import type { WidgetMountPoint } from '../types.js';

const VALID_MOUNT_POINTS: WidgetMountPoint[] = [
  'sidebar',
  'main-panel',
  'modal',
  'status-bar',
  'drawer',
];

const SEMVER_PATTERN = /^\d+\.\d+\.\d+(-[\w.]+)?$/;
const PERMISSION_PATTERN = /^\w+:\w+$/;

export function validateManifest(manifest: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be a non-null object'] };
  }

  const m = manifest as Record<string, unknown>;

  if (typeof m.id !== 'string' || m.id.length === 0) {
    errors.push('id must be a non-empty string');
  }

  if (typeof m.name !== 'string' || m.name.length === 0) {
    errors.push('name must be a non-empty string');
  }

  if (typeof m.version !== 'string' || !SEMVER_PATTERN.test(m.version)) {
    errors.push('version must match semver pattern (e.g., 1.0.0)');
  }

  if (typeof m.description !== 'string' || m.description.length === 0) {
    errors.push('description must be a non-empty string');
  }

  if (typeof m.author !== 'string' || m.author.length === 0) {
    errors.push('author must be a non-empty string');
  }

  if (!Array.isArray(m.mountPoints) || m.mountPoints.length === 0) {
    errors.push('mountPoints must be a non-empty array');
  } else {
    for (const mp of m.mountPoints) {
      if (!VALID_MOUNT_POINTS.includes(mp as WidgetMountPoint)) {
        errors.push(`Invalid mount point: ${mp}`);
      }
    }
  }

  // Validate entryType-dependent fields
  const entryType = m.entryType;
  if (entryType === 'native') {
    // Native widgets require componentPath, not entryUrl
    if (typeof m.componentPath !== 'string' || (m.componentPath as string).length === 0) {
      errors.push('componentPath must be a non-empty string when entryType is "native"');
    }
  } else if (entryType === 'external') {
    // External widgets require entryUrl
    if (typeof m.entryUrl !== 'string' || (m.entryUrl as string).length === 0) {
      errors.push('entryUrl must be a non-empty string when entryType is "external"');
    }
  } else {
    // Legacy/missing entryType: backward compat — treat as external, require entryUrl
    if (typeof m.entryUrl !== 'string' || (m.entryUrl as string).length === 0) {
      errors.push('entryUrl must be a non-empty string');
    }
  }

  if (!Array.isArray(m.permissions)) {
    errors.push('permissions must be an array of strings');
  } else {
    const permResult = validatePermissions(m.permissions as string[]);
    errors.push(...permResult.errors);
  }

  if (typeof m.defaultConfig !== 'object' || m.defaultConfig === null || Array.isArray(m.defaultConfig)) {
    errors.push('defaultConfig must be a non-null object');
  }

  return { valid: errors.length === 0, errors };
}

export function validatePermissions(permissions: string[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const perm of permissions) {
    if (typeof perm !== 'string' || !PERMISSION_PATTERN.test(perm)) {
      errors.push(`Invalid permission format: "${perm}" (must match "word:word" pattern)`);
    }
  }

  return { valid: errors.length === 0, errors };
}
