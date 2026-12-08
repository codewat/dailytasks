import type { AudioSource } from 'expo-audio';
import type { AlarmTone, VibrationMode } from '@/types/task';

export interface AlarmToneOption {
  id: AlarmTone;
  label: string;
  description: string;
  icon: string;
  /** Sound filename for Android channel & iOS notification, 'default', or null for silent */
  notificationSound: string | null;
  /** Local audio asset for in-app preview & alarm ringing modal */
  asset: AudioSource | null;
}

export interface VibrationOption {
  id: VibrationMode;
  label: string;
  description: string;
  enabled: boolean;
  /** Android VibrationEffect / NotificationChannel pattern in ms: [wait, vibe, pause, vibe, ...] */
  pattern: number[];
}

const SOUND_CLASSIC = require('../../assets/sounds/alarm_classic.wav') as AudioSource;
const SOUND_SUNRISE = require('../../assets/sounds/alarm_sunrise.wav') as AudioSource;
const SOUND_BELL = require('../../assets/sounds/alarm_bell.wav') as AudioSource;
const SOUND_PULSE = require('../../assets/sounds/alarm_pulse.wav') as AudioSource;

export const DEFAULT_ALARM_TONE: AlarmTone = 'classic';
export const DEFAULT_VIBRATION_MODE: VibrationMode = 'strong';

export const ALARM_TONE_OPTIONS: AlarmToneOption[] = [
  {
    id: 'classic',
    label: 'Classic Beep',
    description: 'Crisp digital wake-up beeps',
    icon: 'alarm-outline',
    notificationSound: 'alarm_classic.wav',
    asset: SOUND_CLASSIC,
  },
  {
    id: 'sunrise',
    label: 'Sunrise Chime',
    description: 'Warm melodic morning arpeggio',
    icon: 'sunny-outline',
    notificationSound: 'alarm_sunrise.wav',
    asset: SOUND_SUNRISE,
  },
  {
    id: 'bell',
    label: 'Morning Bell',
    description: 'Bright resonant bell strikes',
    icon: 'notifications-outline',
    notificationSound: 'alarm_bell.wav',
    asset: SOUND_BELL,
  },
  {
    id: 'pulse',
    label: 'Radar Pulse',
    description: 'Energetic workout & focus pulse',
    icon: 'radio-outline',
    notificationSound: 'alarm_pulse.wav',
    asset: SOUND_PULSE,
  },
  {
    id: 'default',
    label: 'Phone Default',
    description: 'Uses your phone’s system sound',
    icon: 'phone-portrait-outline',
    notificationSound: 'default',
    asset: SOUND_CLASSIC,
  },
  {
    id: 'silent',
    label: 'Silent',
    description: 'No sound (vibration / visual only)',
    icon: 'volume-mute-outline',
    notificationSound: null,
    asset: null,
  },
];

export const VIBRATION_OPTIONS: VibrationOption[] = [
  {
    id: 'strong',
    label: 'Strong',
    description: 'Heavy wake-up vibration',
    enabled: true,
    pattern: [0, 500, 200, 500, 200, 700],
  },
  {
    id: 'normal',
    label: 'Normal',
    description: 'Standard double buzz',
    enabled: true,
    pattern: [0, 300, 200, 300],
  },
  {
    id: 'heartbeat',
    label: 'Heartbeat',
    description: 'Quick rhythmic double-taps',
    enabled: true,
    pattern: [0, 150, 100, 150, 400, 150, 100, 150],
  },
  {
    id: 'off',
    label: 'Off',
    description: 'No vibration',
    enabled: false,
    pattern: [],
  },
];

export function getAlarmToneOption(tone?: AlarmTone): AlarmToneOption {
  const id = tone ?? DEFAULT_ALARM_TONE;
  return (
    ALARM_TONE_OPTIONS.find((item) => item.id === id) ?? ALARM_TONE_OPTIONS[0]
  );
}

export function getVibrationOption(mode?: VibrationMode): VibrationOption {
  const id = mode ?? DEFAULT_VIBRATION_MODE;
  return (
    VIBRATION_OPTIONS.find((item) => item.id === id) ?? VIBRATION_OPTIONS[0]
  );
}
