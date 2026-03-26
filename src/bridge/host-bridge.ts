import type {
  BridgeMessage,
  WidgetInitPayload,
  WidgetTheme,
  WidgetDataResponse,
  WidgetResizePayload,
  WidgetActionPayload,
  WidgetDataRequest,
} from '../types.js';

export class WidgetHostBridge {
  private widgetId: string;
  private iframe: HTMLIFrameElement;
  private handlers = new Map<string, Function>();
  private listener: ((event: MessageEvent) => void) | null = null;

  constructor(iframe: HTMLIFrameElement, widgetId: string) {
    this.iframe = iframe;
    this.widgetId = widgetId;

    this.listener = (event: MessageEvent) => {
      this.handleMessage(event);
    };

    if (typeof globalThis.addEventListener === 'function') {
      globalThis.addEventListener('message', this.listener as EventListener);
    }
  }

  init(payload: WidgetInitPayload): void {
    this.postMessage({
      type: 'widget:init',
      widgetId: this.widgetId,
      payload,
      timestamp: Date.now(),
    });
  }

  sendConfig(config: Record<string, unknown>): void {
    this.postMessage({
      type: 'host:config',
      widgetId: this.widgetId,
      payload: config,
      timestamp: Date.now(),
    });
  }

  sendTheme(theme: WidgetTheme): void {
    this.postMessage({
      type: 'host:theme',
      widgetId: this.widgetId,
      payload: theme,
      timestamp: Date.now(),
    });
  }

  sendData(response: WidgetDataResponse): void {
    this.postMessage({
      type: 'host:data',
      widgetId: this.widgetId,
      payload: response,
      timestamp: Date.now(),
    });
  }

  navigate(path: string): void {
    this.postMessage({
      type: 'host:navigate',
      widgetId: this.widgetId,
      payload: { path },
      timestamp: Date.now(),
    });
  }

  destroy(): void {
    this.postMessage({
      type: 'host:destroy',
      widgetId: this.widgetId,
      payload: null,
      timestamp: Date.now(),
    });

    if (this.listener && typeof globalThis.removeEventListener === 'function') {
      globalThis.removeEventListener('message', this.listener as EventListener);
      this.listener = null;
    }
  }

  onReady(cb: () => void): void {
    this.handlers.set('widget:ready', cb);
  }

  onResize(cb: (size: WidgetResizePayload) => void): void {
    this.handlers.set('widget:resize', cb);
  }

  onAction(cb: (action: WidgetActionPayload) => void): void {
    this.handlers.set('widget:action', cb);
  }

  onDataRequest(cb: (req: WidgetDataRequest) => void): void {
    this.handlers.set('widget:data', cb);
  }

  private postMessage(msg: BridgeMessage): void {
    this.iframe.contentWindow?.postMessage(msg, '*');
  }

  handleMessage(event: MessageEvent): void {
    const data = event.data as BridgeMessage;
    if (!data || data.widgetId !== this.widgetId) return;

    const handler = this.handlers.get(data.type);
    if (handler) {
      handler(data.payload);
    }
  }
}
