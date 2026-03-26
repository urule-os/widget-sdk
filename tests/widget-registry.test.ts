import { describe, it, expect } from 'vitest';
import { WidgetRegistry } from '../src/registry/widget-registry.js';
import type { WidgetManifest } from '../src/types.js';

function createManifest(overrides: Partial<WidgetManifest> = {}): WidgetManifest {
  return {
    id: 'widget-1',
    name: 'Widget One',
    version: '1.0.0',
    description: 'Test widget',
    author: 'Tester',
    mountPoints: ['sidebar', 'main-panel'],
    entryType: 'external',
    entryUrl: 'https://example.com/widget',
    permissions: ['read:data'],
    defaultConfig: { theme: 'dark' },
    category: 'monitoring',
    ...overrides,
  };
}

describe('WidgetRegistry', () => {
  it('should register and get a manifest', () => {
    const registry = new WidgetRegistry();
    const manifest = createManifest();
    registry.registerManifest(manifest);

    const retrieved = registry.getManifest('widget-1');
    expect(retrieved).toBeDefined();
    expect(retrieved!.name).toBe('Widget One');
  });

  it('should list manifests with filter', () => {
    const registry = new WidgetRegistry();
    registry.registerManifest(createManifest({ id: 'w1', category: 'monitoring' }));
    registry.registerManifest(createManifest({ id: 'w2', category: 'productivity' }));
    registry.registerManifest(createManifest({ id: 'w3', category: 'monitoring', mountPoints: ['modal'] }));

    const monitoring = registry.listManifests({ category: 'monitoring' });
    expect(monitoring).toHaveLength(2);

    const sidebarWidgets = registry.listManifests({ mountPoint: 'sidebar' });
    expect(sidebarWidgets).toHaveLength(2);
  });

  it('should create and get an instance', () => {
    const registry = new WidgetRegistry();
    registry.registerManifest(createManifest());

    const instance = registry.createInstance({
      manifestId: 'widget-1',
      workspaceId: 'ws-1',
      mountPoint: 'sidebar',
    });

    expect(instance.id).toBeDefined();
    expect(instance.manifestId).toBe('widget-1');
    expect(instance.workspaceId).toBe('ws-1');
    expect(instance.mountPoint).toBe('sidebar');

    const retrieved = registry.getInstance(instance.id);
    expect(retrieved).toBeDefined();
    expect(retrieved!.id).toBe(instance.id);
  });

  it('should list instances with filter', () => {
    const registry = new WidgetRegistry();
    registry.registerManifest(createManifest());

    registry.createInstance({ manifestId: 'widget-1', workspaceId: 'ws-1', mountPoint: 'sidebar' });
    registry.createInstance({ manifestId: 'widget-1', workspaceId: 'ws-1', mountPoint: 'main-panel' });
    registry.createInstance({ manifestId: 'widget-1', workspaceId: 'ws-2', mountPoint: 'sidebar' });

    const ws1 = registry.listInstances({ workspaceId: 'ws-1' });
    expect(ws1).toHaveLength(2);

    const sidebars = registry.listInstances({ mountPoint: 'sidebar' });
    expect(sidebars).toHaveLength(2);
  });

  it('should update and remove an instance', () => {
    const registry = new WidgetRegistry();
    registry.registerManifest(createManifest());

    const instance = registry.createInstance({
      manifestId: 'widget-1',
      workspaceId: 'ws-1',
      mountPoint: 'sidebar',
    });

    const updated = registry.updateInstance(instance.id, { position: 5 });
    expect(updated.position).toBe(5);

    const removed = registry.removeInstance(instance.id);
    expect(removed).toBe(true);

    const gone = registry.getInstance(instance.id);
    expect(gone).toBeUndefined();
  });

  it('should return instances sorted by position via getInstancesByMountPoint', () => {
    const registry = new WidgetRegistry();
    registry.registerManifest(createManifest());

    registry.createInstance({ manifestId: 'widget-1', workspaceId: 'ws-1', mountPoint: 'sidebar', position: 3 });
    registry.createInstance({ manifestId: 'widget-1', workspaceId: 'ws-1', mountPoint: 'sidebar', position: 1 });
    registry.createInstance({ manifestId: 'widget-1', workspaceId: 'ws-1', mountPoint: 'sidebar', position: 2 });
    registry.createInstance({ manifestId: 'widget-1', workspaceId: 'ws-1', mountPoint: 'main-panel', position: 0 });

    const sorted = registry.getInstancesByMountPoint('ws-1', 'sidebar');
    expect(sorted).toHaveLength(3);
    expect(sorted[0].position).toBe(1);
    expect(sorted[1].position).toBe(2);
    expect(sorted[2].position).toBe(3);
  });

  it('should filter manifests by entryType', () => {
    const registry = new WidgetRegistry();
    registry.registerManifest(createManifest({ id: 'ext-1', entryType: 'external', entryUrl: 'https://example.com' }));
    registry.registerManifest(createManifest({ id: 'ext-2', entryType: 'external', entryUrl: 'https://example.com/2' }));
    registry.registerManifest(createManifest({ id: 'nat-1', entryType: 'native', componentPath: './components/NativeWidget' }));

    const external = registry.listManifests({ entryType: 'external' });
    expect(external).toHaveLength(2);
    expect(external.every((m) => m.entryType === 'external')).toBe(true);

    const native = registry.listManifests({ entryType: 'native' });
    expect(native).toHaveLength(1);
    expect(native[0].id).toBe('nat-1');
  });
});
