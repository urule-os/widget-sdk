import { describe, it, expect, vi } from 'vitest';
import { WidgetHostBridge } from '../src/bridge/host-bridge.js';
import { DEFAULT_URULE_THEME } from '../src/theme/default-theme.js';

function createMockIframe() {
  const mockPostMessage = vi.fn();
  const mockIframe = {
    contentWindow: { postMessage: mockPostMessage },
  } as unknown as HTMLIFrameElement;
  return { mockIframe, mockPostMessage };
}

describe('WidgetHostBridge', () => {
  it('should send widget:init message', () => {
    const { mockIframe, mockPostMessage } = createMockIframe();
    const bridge = new WidgetHostBridge(mockIframe, 'widget-1');

    bridge.init({
      widgetId: 'widget-1',
      manifestId: 'm1',
      workspaceId: 'ws1',
      config: {},
      theme: DEFAULT_URULE_THEME,
      permissions: [],
    });

    expect(mockPostMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'widget:init', widgetId: 'widget-1' }),
      '*',
    );
  });

  it('should send host:theme message', () => {
    const { mockIframe, mockPostMessage } = createMockIframe();
    const bridge = new WidgetHostBridge(mockIframe, 'widget-1');

    bridge.sendTheme(DEFAULT_URULE_THEME);

    expect(mockPostMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'host:theme', widgetId: 'widget-1' }),
      '*',
    );
  });

  it('should send host:destroy message', () => {
    const { mockIframe, mockPostMessage } = createMockIframe();
    const bridge = new WidgetHostBridge(mockIframe, 'widget-1');

    bridge.destroy();

    expect(mockPostMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'host:destroy', widgetId: 'widget-1' }),
      '*',
    );
  });
});
