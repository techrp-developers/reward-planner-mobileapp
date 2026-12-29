import { TurboModuleRegistry } from 'react-native';
import type React from 'react';

/** The WebView component, or null when this binary was built without its native module. */
export function resolveWebViewComponent(): React.ComponentType<any> | null {
  try {
    if (!TurboModuleRegistry.get('RNCWebViewModule')) return null;
    const mod = require('react-native-webview');
    return mod?.WebView || mod?.default || null;
  } catch {
    return null;
  }
}
