import type { TaskCategory } from '@/types/task';

export const COLORS = {
  background: '#F7F6F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F1EFE9',
  border: '#E7E4DC',
  borderStrong: '#D5D0C5',

  ink: '#18181B',
  inkSecondary: '#52525B',
  inkMuted: '#8B8B95',

  primary: '#E85D2A',
  primaryDark: '#C84819',
  primarySoft: '#FFF3EE',
  primaryBorder: '#F9C4AF',

  success: '#16A34A',
  successSoft: '#ECFDF3',
  successBorder: '#BBF7D0',

  workout: '#4F46E5',
  workoutSoft: '#EEF2FF',
  workoutBorder: '#C7D2FE',

  warning: '#D97706',
  warningSoft: '#FEF3C7',

  danger: '#DC2626',
  dangerSoft: '#FEF2F2',

  white: '#FFFFFF',
};

export const CATEGORY_META: Record<
  TaskCategory,
  {
    label: string;
    icon: string;
    color: string;
    bg: string;
  }
> = {
  routine: {
    label: 'Routine',
    icon: 'sunny-outline',
    color: '#D97706',
    bg: '#FEF3C7',
  },
  meal: {
    label: 'Meal / Cook',
    icon: 'restaurant-outline',
    color: '#E85D2A',
    bg: '#FFF3EE',
  },
  workout: {
    label: 'Workout',
    icon: 'barbell-outline',
    color: '#4F46E5',
    bg: '#EEF2FF',
  },
  work: {
    label: 'Work / Study',
    icon: 'briefcase-outline',
    color: '#0284C7',
    bg: '#E0F2FE',
  },
  reminder: {
    label: 'Reminder',
    icon: 'alarm-outline',
    color: '#DB2777',
    bg: '#FCE7F3',
  },
  personal: {
    label: 'Personal',
    icon: 'sparkles-outline',
    color: '#16A34A',
    bg: '#ECFDF3',
  },
};

export const SHADOW = {
  card: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#E85D2A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
};
