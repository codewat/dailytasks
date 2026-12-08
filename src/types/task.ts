export type RepeatMode = 'everyday' | 'weekdays' | 'once';

export type TaskCategory =
  | 'routine'
  | 'meal'
  | 'workout'
  | 'work'
  | 'reminder'
  | 'personal';

export type AlarmTone =
  | 'classic'
  | 'sunrise'
  | 'bell'
  | 'pulse'
  | 'default'
  | 'silent';

export type VibrationMode = 'normal' | 'strong' | 'heartbeat' | 'off';

export interface ChecklistItem {
  id: string;
  text: string;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
}

export interface DailyTask {
  id: string;
  title: string;
  notes: string;
  category: TaskCategory;
  /** 24-hour time string "HH:mm" or "HH:mm:ss", e.g. "06:30:15" */
  time?: string;
  alarmEnabled: boolean;
  alarmTone?: AlarmTone;
  alarmVibration?: VibrationMode;
  repeatMode: RepeatMode;
  /** Local date string "YYYY-MM-DD" when repeatMode === 'once' */
  specificDate?: string;
  /** 0 = Sun, 1 = Mon, ..., 6 = Sat when repeatMode === 'weekdays' */
  weekdays?: number[];
  checklist: ChecklistItem[];
  workoutExercises: WorkoutExercise[];
  createdAt: string;
  notificationIds?: string[];
}

export interface DayLog {
  completedTaskIds: string[];
  /** Map of taskId -> array of completed checklist item IDs */
  completedChecklistIds: Record<string, string[]>;
  /** Map of exerciseId -> array of completed 0-based set indices */
  completedWorkoutSets: Record<string, number[]>;
}

export type DailyLogsMap = Record<string, DayLog>;

export interface RestTimerState {
  isActive: boolean;
  isPaused: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  label: string;
  taskId?: string;
  finishedAt?: number;
}
