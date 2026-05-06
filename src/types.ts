export type WidgetMountPoint = 'sidebar' | 'main-panel' | 'modal' | 'status-bar' | 'drawer';

export interface WidgetManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  mountPoints: WidgetMountPoint[];
  entryType: 'native' | 'external';
  entryUrl?: string;
  componentPath?: string;
  permissions: string[];
  defaultConfig: Record<string, unknown>;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  icon?: string;
  category?: 'monitoring' | 'productivity' | 'communication' | 'development' | 'admin';
}

export interface WidgetInstance {
  id: string;
  manifestId: string;
  workspaceId: string;
  mountPoint: WidgetMountPoint;
  position: number;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface WidgetRenderContext {
  widgetId: string;
  manifestId: string;
  workspaceId: string;
  mountPoint: WidgetMountPoint;
  config: Record<string, unknown>;
  theme: WidgetTheme;
  permissions: string[];
}

export type BridgeMessageType =
  | 'widget:init'
  | 'widget:ready'
  | 'widget:config'
  | 'widget:resize'
  | 'widget:navigate'
  | 'widget:action'
  | 'widget:data'
  | 'widget:error'
  // Widget-to-widget peer messaging — sent FROM a widget, the host
  // routes it to the named peer or to every subscribed peer.
  | 'widget:peer-send'
  // Re-emitted BY the host into the destination widget(s). The
  // payload preserves the original sender so the receiver can
  // address replies back.
  | 'host:peer-message'
  | 'host:config'
  | 'host:data'
  | 'host:theme'
  | 'host:navigate'
  | 'host:destroy';

export interface BridgeMessage<T = unknown> {
  type: BridgeMessageType;
  widgetId: string;
  payload: T;
  requestId?: string;
  timestamp: number;
}

export interface WidgetTheme {
  mode: 'dark' | 'light';
  colors: {
    primary: string;
    background: string;
    surface: string;
    text: string;
    textMuted: string;
    border: string;
    accent: {
      success: string;
      warning: string;
      error: string;
    };
  };
  fontFamily: string;
  monoFontFamily: string;
}

export interface WidgetInitPayload {
  widgetId: string;
  manifestId: string;
  workspaceId: string;
  config: Record<string, unknown>;
  theme: WidgetTheme;
  permissions: string[];
}

export interface WidgetResizePayload {
  width?: number;
  height?: number;
}

export interface WidgetActionPayload {
  action: string;
  data?: unknown;
}

export interface WidgetDataRequest {
  resource: string;
  params?: Record<string, unknown>;
}

export interface WidgetDataResponse {
  resource: string;
  data: unknown;
  error?: string;
}

/**
 * `widget:peer-send` payload — emitted by the source widget when it
 * wants to talk to one or all peer widgets in the same workspace.
 *
 * - `target: '*'` — broadcast to every widget in the workspace
 *   (excluding the sender). Future-friendly: a `peer-channel`
 *   discriminator can be added without breaking this shape.
 * - `target: '<widgetId>'` — direct send.
 *
 * `topic` is a free-form string the receiver pattern-matches on, in
 * the same vein as DOM CustomEvent.type. Senders should namespace
 * (`'mywidget:item-selected'`) so peers don't accidentally collide.
 */
export interface WidgetPeerSendPayload<T = unknown> {
  /** `'*'` for broadcast, otherwise the destination widgetId. */
  target: '*' | string;
  /** Caller-defined topic; receiver pattern-matches. */
  topic: string;
  /** Arbitrary serialisable payload. */
  data: T;
}

/**
 * `host:peer-message` payload — what the host re-emits to receivers.
 * Mirrors `WidgetPeerSendPayload` plus the `from` field so the
 * receiver knows which peer originated the message and can address
 * replies back. `from` is always set by the host — widgets cannot
 * spoof it.
 */
export interface WidgetPeerMessagePayload<T = unknown> {
  /** widgetId of the originator. Set by the host. */
  from: string;
  topic: string;
  data: T;
}
