import type {
  BridgeMessage,
  WidgetInitPayload,
  WidgetTheme,
  WidgetDataResponse,
  WidgetResizePayload,
  WidgetActionPayload,
  WidgetDataRequest,
  WidgetPeerMessagePayload,
  WidgetPeerSendPayload,
} from '../types.js';

export class WidgetClientBridge {
  private widgetId: string;
  private handlers = new Map<string, Function>();
  private listener: ((event: MessageEvent) => void) | null = null;

  constructor(widgetId: string) {
    this.widgetId = widgetId;

    this.listener = (event: MessageEvent) => {
      this.handleMessage(event);
    };

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('message', this.listener);
    }
  }

  ready(): void {
    this.postMessage({
      type: 'widget:ready',
      widgetId: this.widgetId,
      payload: null,
      timestamp: Date.now(),
    });
  }

  resize(size: WidgetResizePayload): void {
    this.postMessage({
      type: 'widget:resize',
      widgetId: this.widgetId,
      payload: size,
      timestamp: Date.now(),
    });
  }

  sendAction(action: WidgetActionPayload): void {
    this.postMessage({
      type: 'widget:action',
      widgetId: this.widgetId,
      payload: action,
      timestamp: Date.now(),
    });
  }

  requestData(req: WidgetDataRequest): void {
    this.postMessage({
      type: 'widget:data',
      widgetId: this.widgetId,
      payload: req,
      timestamp: Date.now(),
    });
  }

  onInit(cb: (payload: WidgetInitPayload) => void): void {
    this.handlers.set('widget:init', cb);
  }

  onConfig(cb: (config: Record<string, unknown>) => void): void {
    this.handlers.set('host:config', cb);
  }

  onTheme(cb: (theme: WidgetTheme) => void): void {
    this.handlers.set('host:theme', cb);
  }

  onData(cb: (data: WidgetDataResponse) => void): void {
    this.handlers.set('host:data', cb);
  }

  onDestroy(cb: () => void): void {
    this.handlers.set('host:destroy', cb);
  }

  /**
   * Send a peer message to another widget in the same workspace.
   * Use `target: '*'` to broadcast. Topic is caller-defined; namespace
   * it (`'mywidget:item-selected'`) to avoid colliding with peers.
   */
  sendToPeer<T>(payload: WidgetPeerSendPayload<T>): void {
    this.postMessage({
      type: 'widget:peer-send',
      widgetId: this.widgetId,
      payload,
      timestamp: Date.now(),
    });
  }

  /**
   * Convenience: broadcast to every widget in the workspace.
   */
  broadcastToPeers<T>(topic: string, data: T): void {
    this.sendToPeer<T>({ target: '*', topic, data });
  }

  /**
   * Subscribe to peer messages addressed to this widget. The host
   * stamps `payload.from` with the originator's widgetId so spoofing
   * isn't possible from a malicious widget.
   */
  onPeerMessage<T = unknown>(cb: (payload: WidgetPeerMessagePayload<T>) => void): void {
    this.handlers.set('host:peer-message', cb as (payload: unknown) => void);
  }

  destroy(): void {
    if (this.listener && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('message', this.listener);
      this.listener = null;
    }
  }

  private postMessage(msg: BridgeMessage): void {
    if (typeof window !== 'undefined' && window.parent) {
      window.parent.postMessage(msg, '*');
    }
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
