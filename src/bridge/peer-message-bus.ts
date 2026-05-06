import type {
  BridgeMessage,
  WidgetPeerSendPayload,
  WidgetPeerMessagePayload,
} from '../types.js';

/*
 * Widget-to-widget message router for the iframe bridge protocol.
 *
 * Native (in-process) widgets don't need this — they share React state
 * through the host. External widgets, sandboxed in iframes, can only
 * communicate via the host's message channel; this class is the
 * coordinator that knows about every active iframe and routes a
 * `widget:peer-send` from one to a `host:peer-message` on another.
 *
 * Sender identity is stamped server-side (here, in `from`) — widgets
 * cannot forge a different `from` because the bus uses the registered
 * widgetId of the iframe whose contentWindow originated the event.
 *
 * Usage:
 *   const bus = new PeerMessageBus();
 *   bus.attach();                          // start listening
 *   bus.register('w1', iframeOne);
 *   bus.register('w2', iframeTwo);
 *   // …later:
 *   bus.unregister('w2');
 *   bus.detach();                           // remove the global listener
 *
 * One bus instance per host page. Office-ui creates and shares it
 * with every WidgetHostBridge it spawns.
 */

interface RegisteredPeer {
  widgetId: string;
  iframe: HTMLIFrameElement;
}

type GlobalLike = {
  addEventListener: typeof window.addEventListener;
  removeEventListener: typeof window.removeEventListener;
};

export class PeerMessageBus {
  private peers = new Map<string, RegisteredPeer>();
  private listener: ((event: MessageEvent) => void) | null = null;
  private globalRef: GlobalLike | null = null;

  /**
   * Start listening for peer-send messages. Idempotent — calling
   * `attach()` twice is a no-op.
   */
  attach(globalLike: GlobalLike = globalThis as unknown as GlobalLike): void {
    if (this.listener) return;
    this.globalRef = globalLike;
    this.listener = (event: MessageEvent) => {
      this.handleMessage(event);
    };
    globalLike.addEventListener('message', this.listener as EventListener);
  }

  /** Stop listening; safe to call from a host-side cleanup hook. */
  detach(): void {
    if (this.listener && this.globalRef) {
      this.globalRef.removeEventListener('message', this.listener as EventListener);
    }
    this.listener = null;
    this.globalRef = null;
  }

  register(widgetId: string, iframe: HTMLIFrameElement): void {
    this.peers.set(widgetId, { widgetId, iframe });
  }

  unregister(widgetId: string): void {
    this.peers.delete(widgetId);
  }

  /** Bus state — useful for debug HUDs. */
  size(): number {
    return this.peers.size;
  }

  /**
   * Test seam: synchronously dispatch a peer-send as if it had come
   * from `fromWidgetId` (sender id is the bus's authority — the test
   * passes the id explicitly rather than spoofing through the
   * MessageEvent.source channel).
   */
  dispatchPeerSendForTest(fromWidgetId: string, payload: WidgetPeerSendPayload): void {
    this.routePeerSend(fromWidgetId, payload);
  }

  private handleMessage(event: MessageEvent): void {
    const msg = event.data as BridgeMessage<WidgetPeerSendPayload> | undefined;
    if (!msg || msg.type !== 'widget:peer-send') return;

    // Identify the sender by matching the source contentWindow against
    // a registered iframe. This is what makes `from` unforgeable —
    // we never trust msg.widgetId; we set `from` to the registered
    // widgetId of whatever iframe the browser tells us posted this
    // message.
    let sender: string | null = null;
    for (const peer of this.peers.values()) {
      if (peer.iframe.contentWindow === event.source) {
        sender = peer.widgetId;
        break;
      }
    }
    if (!sender) return; // unknown source — drop

    this.routePeerSend(sender, msg.payload);
  }

  private routePeerSend(from: string, payload: WidgetPeerSendPayload): void {
    if (!payload || typeof payload !== 'object' || !payload.topic) return;

    const out: WidgetPeerMessagePayload = {
      from,
      topic: payload.topic,
      data: payload.data,
    };

    if (payload.target === '*') {
      for (const peer of this.peers.values()) {
        if (peer.widgetId === from) continue; // don't echo back to sender
        this.deliver(peer, out);
      }
      return;
    }
    const target = this.peers.get(payload.target);
    if (!target) return; // silently drop — peer may have unmounted
    this.deliver(target, out);
  }

  private deliver(peer: RegisteredPeer, payload: WidgetPeerMessagePayload): void {
    const msg: BridgeMessage<WidgetPeerMessagePayload> = {
      type: 'host:peer-message',
      widgetId: peer.widgetId,
      payload,
      timestamp: Date.now(),
    };
    peer.iframe.contentWindow?.postMessage(msg, '*');
  }
}
