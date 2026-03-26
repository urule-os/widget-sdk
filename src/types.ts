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
