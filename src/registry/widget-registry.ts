import { ulid } from 'ulid';
import type { WidgetManifest, WidgetInstance, WidgetMountPoint } from '../types.js';

export class WidgetRegistry {
  private manifests = new Map<string, WidgetManifest>();
  private instances = new Map<string, WidgetInstance>();

  registerManifest(manifest: WidgetManifest): void {
    this.manifests.set(manifest.id, manifest);
  }

  getManifest(id: string): WidgetManifest | undefined {
    return this.manifests.get(id);
  }

  listManifests(filter?: { category?: string; mountPoint?: WidgetMountPoint; entryType?: 'native' | 'external' }): WidgetManifest[] {
    let results = Array.from(this.manifests.values());

    if (filter?.category) {
      results = results.filter((m) => m.category === filter.category);
    }

    if (filter?.mountPoint) {
      results = results.filter((m) => m.mountPoints.includes(filter.mountPoint!));
    }

    if (filter?.entryType) {
      results = results.filter((m) => m.entryType === filter.entryType);
    }

    return results;
  }

  createInstance(params: {
    manifestId: string;
    workspaceId: string;
    mountPoint: WidgetMountPoint;
    config?: Record<string, unknown>;
    position?: number;
  }): WidgetInstance {
    const manifest = this.manifests.get(params.manifestId);
    if (!manifest) {
      throw new Error(`Manifest not found: ${params.manifestId}`);
    }

    const now = new Date().toISOString();
    const instance: WidgetInstance = {
      id: ulid(),
      manifestId: params.manifestId,
      workspaceId: params.workspaceId,
      mountPoint: params.mountPoint,
      position: params.position ?? 0,
      config: params.config ?? { ...manifest.defaultConfig },
      createdAt: now,
      updatedAt: now,
    };

    this.instances.set(instance.id, instance);
    return instance;
  }

  getInstance(id: string): WidgetInstance | undefined {
    return this.instances.get(id);
  }

  listInstances(filter?: { workspaceId?: string; mountPoint?: WidgetMountPoint }): WidgetInstance[] {
    let results = Array.from(this.instances.values());

    if (filter?.workspaceId) {
      results = results.filter((i) => i.workspaceId === filter.workspaceId);
    }

    if (filter?.mountPoint) {
      results = results.filter((i) => i.mountPoint === filter.mountPoint);
    }

    return results;
  }

  getInstancesByMountPoint(workspaceId: string, mountPoint: WidgetMountPoint): WidgetInstance[] {
    return this.listInstances({ workspaceId, mountPoint }).sort((a, b) => a.position - b.position);
  }

  updateInstance(
    id: string,
    updates: Partial<Pick<WidgetInstance, 'config' | 'position' | 'mountPoint'>>,
  ): WidgetInstance {
    const instance = this.instances.get(id);
    if (!instance) {
      throw new Error(`Instance not found: ${id}`);
    }

    const updated: WidgetInstance = {
      ...instance,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.instances.set(id, updated);
    return updated;
  }

  removeInstance(id: string): boolean {
    return this.instances.delete(id);
  }
}
