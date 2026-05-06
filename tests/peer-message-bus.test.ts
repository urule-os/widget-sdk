import { describe, it, expect, vi } from 'vitest';
import { PeerMessageBus } from '../src/bridge/peer-message-bus.js';
import type { BridgeMessage, WidgetPeerMessagePayload, WidgetPeerSendPayload } from '../src/types.js';

interface FakeIframe {
  contentWindow: { postMessage: ReturnType<typeof vi.fn> };
}

function makePeer(): FakeIframe {
  return { contentWindow: { postMessage: vi.fn() } };
}

/* ------------------------------------------------------------------ *
 * Routing tests use the synchronous test seam (`dispatchPeerSendForTest`)
 * so we don't have to fake postMessage events on a real window. The
 * production path (`handleMessage(MessageEvent)`) is exercised by the
 * sender-identity test below.
 * ------------------------------------------------------------------ */

describe('PeerMessageBus — registration', () => {
  it('size() reflects the current set of registered peers', () => {
    const bus = new PeerMessageBus();
    expect(bus.size()).toBe(0);
    bus.register('w1', makePeer() as unknown as HTMLIFrameElement);
    bus.register('w2', makePeer() as unknown as HTMLIFrameElement);
    expect(bus.size()).toBe(2);
    bus.unregister('w1');
    expect(bus.size()).toBe(1);
  });
});

describe('PeerMessageBus — routing', () => {
  function setup() {
    const bus = new PeerMessageBus();
    const a = makePeer();
    const b = makePeer();
    const c = makePeer();
    bus.register('w-a', a as unknown as HTMLIFrameElement);
    bus.register('w-b', b as unknown as HTMLIFrameElement);
    bus.register('w-c', c as unknown as HTMLIFrameElement);
    return { bus, a, b, c };
  }

  it("'*' broadcasts to every peer except the sender", () => {
    const { bus, a, b, c } = setup();
    bus.dispatchPeerSendForTest('w-a', { target: '*', topic: 'hello', data: { n: 1 } });
    expect(a.contentWindow.postMessage).not.toHaveBeenCalled();
    expect(b.contentWindow.postMessage).toHaveBeenCalledTimes(1);
    expect(c.contentWindow.postMessage).toHaveBeenCalledTimes(1);

    const [msg] = b.contentWindow.postMessage.mock.calls[0]! as [
      BridgeMessage<WidgetPeerMessagePayload>,
      string,
    ];
    expect(msg.type).toBe('host:peer-message');
    expect(msg.widgetId).toBe('w-b');
    expect(msg.payload.from).toBe('w-a');
    expect(msg.payload.topic).toBe('hello');
    expect(msg.payload.data).toEqual({ n: 1 });
  });

  it('targeted send only delivers to the named peer', () => {
    const { bus, a, b, c } = setup();
    bus.dispatchPeerSendForTest('w-a', { target: 'w-b', topic: 't', data: 1 });
    expect(a.contentWindow.postMessage).not.toHaveBeenCalled();
    expect(b.contentWindow.postMessage).toHaveBeenCalledTimes(1);
    expect(c.contentWindow.postMessage).not.toHaveBeenCalled();
  });

  it('drops sends to unknown peers silently', () => {
    const { bus, a, b, c } = setup();
    bus.dispatchPeerSendForTest('w-a', { target: 'w-not-here', topic: 't', data: 1 });
    expect(a.contentWindow.postMessage).not.toHaveBeenCalled();
    expect(b.contentWindow.postMessage).not.toHaveBeenCalled();
    expect(c.contentWindow.postMessage).not.toHaveBeenCalled();
  });

  it('drops payloads without a topic', () => {
    const { bus, b } = setup();
    bus.dispatchPeerSendForTest('w-a', { target: '*', topic: '', data: 1 } as WidgetPeerSendPayload);
    expect(b.contentWindow.postMessage).not.toHaveBeenCalled();
  });
});

describe('PeerMessageBus — sender identity is unforgeable', () => {
  it('uses the registered widgetId of the source iframe, not msg.widgetId', () => {
    // Build a tiny shim of EventTarget so we can attach + dispatch.
    const listeners: Array<(e: MessageEvent) => void> = [];
    const fakeGlobal = {
      addEventListener: (_t: string, l: EventListener) =>
        listeners.push(l as (e: MessageEvent) => void),
      removeEventListener: () => {},
    };

    const bus = new PeerMessageBus();
    bus.attach(fakeGlobal as unknown as { addEventListener: typeof window.addEventListener; removeEventListener: typeof window.removeEventListener });

    const senderIframe = makePeer();
    const recipientIframe = makePeer();
    bus.register('actual-sender', senderIframe as unknown as HTMLIFrameElement);
    bus.register('recipient', recipientIframe as unknown as HTMLIFrameElement);

    // Hostile widget tries to claim it's `someone-else`. The bus
    // ignores `msg.widgetId` and stamps `from` with the registered
    // widgetId of the iframe whose contentWindow posted the event.
    const evt = {
      data: {
        type: 'widget:peer-send',
        widgetId: 'someone-else',
        payload: { target: 'recipient', topic: 'spoof', data: 1 } as WidgetPeerSendPayload,
        timestamp: Date.now(),
      },
      source: senderIframe.contentWindow,
    } as unknown as MessageEvent;

    listeners[0]!(evt);

    const [msg] = recipientIframe.contentWindow.postMessage.mock.calls[0]! as [
      BridgeMessage<WidgetPeerMessagePayload>,
      string,
    ];
    expect(msg.payload.from).toBe('actual-sender');
  });
});
