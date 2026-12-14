import './style.css';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { Game } from './game';

async function nativeSetup(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.hide();
    await ScreenOrientation.lock({ orientation: 'portrait' });
  } catch { /* plugin unavailable: ignore */ }
}

new Game();
void nativeSetup();
