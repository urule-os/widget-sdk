import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WidgetClientBridge } from '../src/bridge/widget-bridge.js';

describe('WidgetClientBridge', () => {
  let mockPostMessage: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockPostMessage = vi.fn();
    vi.stubGlobal('window', {
      parent: { postMessage: mockPostMessage },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should send widget:ready message', () => {
    const bridge = new WidgetClientBridge('widget-1');
    bridge.ready();

    expect(mockPostMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'widget:ready', widgetId: 'widget-1' }),
      '*',
    );
  });

  it('should send widget:resize message', () => {
    const bridge = new WidgetClientBridge('widget-1');
    bridge.resize({ width: 400, height: 300 });

    expect(mockPostMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'widget:resize',
        widgetId: 'widget-1',
        payload: { width: 400, height: 300 },
      }),
      '*',
    );
  });

  it('should send widget:action message', () => {
    const bridge = new WidgetClientBridge('widget-1');
    bridge.sendAction({ action: 'click', data: { target: 'btn' } });

    expect(mockPostMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'widget:action',
        widgetId: 'widget-1',
        payload: { action: 'click', data: { target: 'btn' } },
      }),
      '*',
    );
  });
});
