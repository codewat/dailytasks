import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { Platform, Vibration } from 'react-native';
import {
  getAlarmToneOption,
  getVibrationOption,
} from '@/constants/alarmOptions';
import type { AlarmTone, VibrationMode } from '@/types/task';

let activePlayer: AudioPlayer | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let audioModeReady = false;

async function ensureAudioMode(): Promise<void> {
  if (audioModeReady || Platform.OS === 'web') return;
  audioModeReady = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });
  } catch {
    // Non-fatal fallback
  }
}

export function stopAlarmSound(): void {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activePlayer) {
    try {
      activePlayer.pause();
      activePlayer.remove();
    } catch {
      // Ignore cleanup errors
    }
    activePlayer = null;
  }
  if (Platform.OS !== 'web') {
    try {
      Vibration.cancel();
    } catch {
      // Ignore
    }
  }
}

export async function previewAlarmTone(tone: AlarmTone): Promise<void> {
  stopAlarmSound();
  const option = getAlarmToneOption(tone);
  if (!option.asset) return;

  await ensureAudioMode();
  try {
    const player = createAudioPlayer(option.asset);
    player.loop = false;
    player.volume = 1.0;
    activePlayer = player;
    player.play();

    stopTimer = setTimeout(() => {
      if (activePlayer === player) {
        stopAlarmSound();
      }
    }, 3600);
  } catch (error) {
    console.warn('Audio preview failed:', error);
  }
}

export function previewVibrationMode(mode: VibrationMode): void {
  if (Platform.OS === 'web') return;
  try {
    Vibration.cancel();
    const opt = getVibrationOption(mode);
    if (opt.enabled && opt.pattern.length > 0) {
      Vibration.vibrate(opt.pattern, false);
    }
  } catch {
    // Ignore
  }
}

export async function startAlarmRing(
  tone?: AlarmTone,
  vibration?: VibrationMode
): Promise<void> {
  stopAlarmSound();

  const toneOpt = getAlarmToneOption(tone);
  const vibeOpt = getVibrationOption(vibration);

  if (Platform.OS !== 'web' && vibeOpt.enabled && vibeOpt.pattern.length > 0) {
    try {
      Vibration.vibrate(vibeOpt.pattern, true);
    } catch {
      // Ignore
    }
  }

  if (!toneOpt.asset) return;

  await ensureAudioMode();
  try {
    const player = createAudioPlayer(toneOpt.asset);
    player.loop = true;
    player.volume = 1.0;
    activePlayer = player;
    player.play();
  } catch (error) {
    console.warn('Alarm audio playback failed:', error);
  }
}
