import * as Notifications from 'expo-notifications';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { startAlarmRing, stopAlarmSound } from '@/services/alarmAudio';
import {
  cancelNotificationById,
  cancelTaskAlarms,
  configureNotifications,
  getNotificationPermissionStatus,
  requestNotificationPermissions,
  scheduleRestTimerDoneNotification,
  scheduleSnoozeAlarm,
  scheduleTaskAlarms,
} from '@/services/notifications';
import {
  loadLogsFromStorage,
  loadTasksFromStorage,
  saveLogsToStorage,
  saveTasksToStorage,
} from '@/storage/taskStorage';
import type {
  DailyLogsMap,
  DailyTask,
  DayLog,
  RestTimerState,
} from '@/types/task';
import {
  createId,
  getTodayKey,
  isTaskScheduledForDate,
  parseTime24,
  sortTasksForDay,
} from '@/utils/date';
import {
  triggerLightHaptic,
  triggerMediumHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';

const EMPTY_DAY_LOG: DayLog = {
  completedTaskIds: [],
  completedChecklistIds: {},
  completedWorkoutSets: {},
};

const INITIAL_REST_TIMER: RestTimerState = {
  isActive: false,
  isPaused: false,
  totalSeconds: 60,
  remainingSeconds: 0,
  label: 'Rest',
};

export type NewTaskInput = Omit<DailyTask, 'id' | 'createdAt' | 'notificationIds'>;

interface TaskContextValue {
  isLoaded: boolean;
  tasks: DailyTask[];
  logs: DailyLogsMap;
  selectedDate: string;
  setSelectedDate: (dateKey: string) => void;
  highlightedTaskId: string | null;
  setHighlightedTaskId: (taskId: string | null) => void;

  // Queries
  getTasksForDate: (dateKey: string) => DailyTask[];
  getDayLog: (dateKey: string) => DayLog;
  isTaskCompleted: (taskId: string, dateKey: string) => boolean;
  getTaskById: (taskId: string) => DailyTask | undefined;

  // Task CRUD
  addTask: (input: NewTaskInput) => Promise<DailyTask>;
  updateTask: (taskId: string, updates: Partial<NewTaskInput>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  clearAllTasks: () => Promise<void>;
  toggleTaskAlarm: (taskId: string) => Promise<void>;

  // Daily progress actions
  toggleTaskDone: (taskId: string, dateKey: string) => void;
  toggleChecklistItem: (taskId: string, itemId: string, dateKey: string) => void;
  addQuickChecklistItem: (taskId: string, text: string) => void;
  removeChecklistItem: (taskId: string, itemId: string) => void;
  toggleWorkoutSet: (
    taskId: string,
    exerciseId: string,
    setIndex: number,
    dateKey: string,
    autoStartRest?: boolean
  ) => void;
  resetWorkoutSetsForTask: (taskId: string, dateKey: string) => void;

  // Rest Timer
  restTimer: RestTimerState;
  startRestTimer: (seconds: number, label: string, taskId?: string) => void;
  pauseRestTimer: () => void;
  resumeRestTimer: () => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;

  // In-app Alarm overlay & permissions
  ringingTask: DailyTask | null;
  triggerAlarmPreview: (task: DailyTask) => void;
  dismissRingingAlarm: (focusTask?: boolean) => void;
  snoozeRingingAlarm: (minutes?: number) => Promise<void>;
  notificationPermission: 'granted' | 'denied' | 'undetermined' | 'web';
  requestPermissions: () => Promise<boolean>;
}

const TaskContext = createContext<TaskContextValue | null>(null);

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [logs, setLogs] = useState<DailyLogsMap>({});
  const [selectedDate, setSelectedDateState] = useState<string>(getTodayKey());
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [restTimer, setRestTimer] = useState<RestTimerState>(INITIAL_REST_TIMER);
  const [ringingTask, setRingingTask] = useState<DailyTask | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    'granted' | 'denied' | 'undetermined' | 'web'
  >(Platform.OS === 'web' ? 'web' : 'undetermined');

  const tasksRef = useRef<DailyTask[]>(tasks);
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const restEndTimestampRef = useRef<number | null>(null);
  const restNotificationIdRef = useRef<string | null>(null);

  // Initial load + notification setup
  useEffect(() => {
    configureNotifications();

    let mounted = true;
    (async () => {
      const [storedTasks, storedLogs, permStatus] = await Promise.all([
        loadTasksFromStorage(),
        loadLogsFromStorage(),
        getNotificationPermissionStatus(),
      ]);

      if (!mounted) return;
      setNotificationPermission(permStatus);

      // Clean out any legacy starter/seed tasks from previous versions
      const legacySeedTasks = storedTasks.filter((t) =>
        t.id.startsWith('seed_')
      );
      let initialTasks = storedTasks;
      if (legacySeedTasks.length > 0) {
        await Promise.all(
          legacySeedTasks.map((t) => cancelTaskAlarms(t.notificationIds))
        );
        initialTasks = storedTasks.filter((t) => !t.id.startsWith('seed_'));
        await saveTasksToStorage(initialTasks);
      }

      if (!mounted) return;
      setTasks(initialTasks);
      setLogs(storedLogs);

      // Automatically highlight the first incomplete task for today
      const todayKey = getTodayKey();
      const todayTasks = sortTasksForDay(
        initialTasks.filter((t) => isTaskScheduledForDate(t, todayKey))
      );
      const todayCompleted = storedLogs[todayKey]?.completedTaskIds ?? [];
      const firstIncomplete = todayTasks.find(
        (t) => !todayCompleted.includes(t.id)
      );
      if (firstIncomplete) {
        setHighlightedTaskId(firstIncomplete.id);
      }

      setIsLoaded(true);

      // On native mobile, request notification permissions & sync any unscheduled active alarms
      if (Platform.OS !== 'web') {
        const granted = await requestNotificationPermissions();
        if (!mounted) return;
        const freshStatus = await getNotificationPermissionStatus();
        if (!mounted) return;
        setNotificationPermission(freshStatus);

        if (granted) {
          const needsSync = initialTasks.some((t) => {
            if (!t.alarmEnabled || !t.time) return false;
            const parsed = parseTime24(t.time);
            const hasExactSecondsRecurring =
              t.repeatMode !== 'once' && Boolean(parsed && parsed.second > 0);
            return (
              hasExactSecondsRecurring ||
              !t.notificationIds ||
              t.notificationIds.length === 0
            );
          });
          if (needsSync) {
            const synced = await Promise.all(
              initialTasks.map(async (t) => {
                if (!t.alarmEnabled || !t.time) return t;
                const parsed = parseTime24(t.time);
                const hasExactSecondsRecurring =
                  t.repeatMode !== 'once' && Boolean(parsed && parsed.second > 0);
                if (
                  hasExactSecondsRecurring ||
                  !t.notificationIds ||
                  t.notificationIds.length === 0
                ) {
                  const ids = await scheduleTaskAlarms(t);
                  return { ...t, notificationIds: ids };
                }
                return t;
              })
            );
            if (!mounted) return;
            setTasks(synced);
            void saveTasksToStorage(synced);
          }
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Listen for incoming native alarm notifications
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const receivedSub = Notifications.addNotificationReceivedListener(
      (notification) => {
        const data = notification.request.content.data as
          | { type?: string; taskId?: string }
          | undefined;
        if (data?.type === 'task-alarm' && data.taskId) {
          const found = tasksRef.current.find((t) => t.id === data.taskId);
          if (found) {
            triggerWarningHaptic();
            setRingingTask(found);
          }
        }
      }
    );

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as
          | { type?: string; taskId?: string }
          | undefined;
        if (data?.type === 'task-alarm' && data.taskId) {
          const found = tasksRef.current.find((t) => t.id === data.taskId);
          if (found) {
            setSelectedDateState(getTodayKey());
            setHighlightedTaskId(found.id);
            setRingingTask(found);
          }
        }
      }
    );

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  // Rest timer accurate ticker
  useEffect(() => {
    if (!restTimer.isActive || restTimer.isPaused) return;

    const interval = setInterval(() => {
      const endTs = restEndTimestampRef.current;
      if (!endTs) return;
      const remaining = Math.max(0, Math.ceil((endTs - Date.now()) / 1000));

      if (remaining <= 0) {
        restEndTimestampRef.current = null;
        restNotificationIdRef.current = null;
        triggerSuccessHaptic();
        setRestTimer((prev) => ({
          ...prev,
          remainingSeconds: 0,
          isPaused: false,
          finishedAt: Date.now(),
        }));
      } else {
        setRestTimer((prev) =>
          prev.remainingSeconds === remaining
            ? prev
            : { ...prev, remainingSeconds: remaining }
        );
      }
    }, 250);

    return () => clearInterval(interval);
  }, [restTimer.isActive, restTimer.isPaused]);

  const persistTasks = useCallback((nextTasks: DailyTask[]) => {
    setTasks(nextTasks);
    void saveTasksToStorage(nextTasks);
  }, []);

  const persistLogs = useCallback((nextLogs: DailyLogsMap) => {
    setLogs(nextLogs);
    void saveLogsToStorage(nextLogs);
  }, []);

  const setSelectedDate = useCallback(
    (dateKey: string) => {
      setSelectedDateState(dateKey);
      const dayTasks = sortTasksForDay(
        tasksRef.current.filter((t) => isTaskScheduledForDate(t, dateKey))
      );
      const completed = logs[dateKey]?.completedTaskIds ?? [];
      const firstIncomplete = dayTasks.find((t) => !completed.includes(t.id));
      setHighlightedTaskId(firstIncomplete?.id ?? dayTasks[0]?.id ?? null);
    },
    [logs]
  );

  const getTasksForDate = useCallback(
    (dateKey: string): DailyTask[] => {
      return sortTasksForDay(
        tasks.filter((t) => isTaskScheduledForDate(t, dateKey))
      );
    },
    [tasks]
  );

  const getDayLog = useCallback(
    (dateKey: string): DayLog => logs[dateKey] ?? EMPTY_DAY_LOG,
    [logs]
  );

  const isTaskCompleted = useCallback(
    (taskId: string, dateKey: string): boolean => {
      return (logs[dateKey]?.completedTaskIds ?? []).includes(taskId);
    },
    [logs]
  );

  const getTaskById = useCallback(
    (taskId: string) => tasks.find((t) => t.id === taskId),
    [tasks]
  );

  const requestPermissions = useCallback(async () => {
    const granted = await requestNotificationPermissions();
    const status = await getNotificationPermissionStatus();
    setNotificationPermission(status);

    if (granted) {
      // Sync all enabled alarms so starter/existing alarms immediately schedule natively
      const updated = await Promise.all(
        tasksRef.current.map(async (task) => {
          if (task.alarmEnabled && task.time) {
            const ids = await scheduleTaskAlarms(task);
            return { ...task, notificationIds: ids };
          }
          return task;
        })
      );
      persistTasks(updated);
    }

    return granted;
  }, [persistTasks]);

  const addTask = useCallback(
    async (input: NewTaskInput): Promise<DailyTask> => {
      const baseTask: DailyTask = {
        ...input,
        id: createId('task'),
        createdAt: new Date().toISOString(),
      };
      const notificationIds = await scheduleTaskAlarms(baseTask);
      const createdTask: DailyTask = { ...baseTask, notificationIds };

      const next = [...tasksRef.current, createdTask];
      persistTasks(next);
      setHighlightedTaskId(createdTask.id);
      const status = await getNotificationPermissionStatus();
      setNotificationPermission(status);
      return createdTask;
    },
    [persistTasks]
  );

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<NewTaskInput>): Promise<void> => {
      const existing = tasksRef.current.find((t) => t.id === taskId);
      if (!existing) return;

      const merged: DailyTask = {
        ...existing,
        ...updates,
      };
      const notificationIds = await scheduleTaskAlarms(merged);
      const finalTask: DailyTask = { ...merged, notificationIds };

      const next = tasksRef.current.map((t) =>
        t.id === taskId ? finalTask : t
      );
      persistTasks(next);
      const status = await getNotificationPermissionStatus();
      setNotificationPermission(status);
    },
    [persistTasks]
  );

  const deleteTask = useCallback(
    async (taskId: string): Promise<void> => {
      const existing = tasksRef.current.find((t) => t.id === taskId);
      if (existing?.notificationIds?.length) {
        await cancelTaskAlarms(existing.notificationIds);
      }
      const next = tasksRef.current.filter((t) => t.id !== taskId);
      persistTasks(next);
      if (highlightedTaskId === taskId) {
        setHighlightedTaskId(null);
      }
    },
    [highlightedTaskId, persistTasks]
  );

  const clearAllTasks = useCallback(async (): Promise<void> => {
    await Promise.all(
      tasksRef.current.map((t) => cancelTaskAlarms(t.notificationIds))
    );
    persistTasks([]);
    persistLogs({});
    setHighlightedTaskId(null);
    triggerMediumHaptic();
  }, [persistLogs, persistTasks]);

  const toggleTaskAlarm = useCallback(
    async (taskId: string): Promise<void> => {
      const existing = tasksRef.current.find((t) => t.id === taskId);
      if (!existing) return;
      triggerLightHaptic();
      await updateTask(taskId, {
        alarmEnabled: !existing.alarmEnabled,
        time: existing.time ?? '07:00',
      });
    },
    [updateTask]
  );

  const toggleTaskDone = useCallback(
    (taskId: string, dateKey: string) => {
      const currentLog = logs[dateKey] ?? EMPTY_DAY_LOG;
      const alreadyDone = currentLog.completedTaskIds.includes(taskId);
      const nextCompleted = alreadyDone
        ? currentLog.completedTaskIds.filter((id) => id !== taskId)
        : [...currentLog.completedTaskIds, taskId];

      const nextLogs: DailyLogsMap = {
        ...logs,
        [dateKey]: {
          ...currentLog,
          completedTaskIds: nextCompleted,
        },
      };
      persistLogs(nextLogs);

      if (!alreadyDone) {
        triggerSuccessHaptic();
        // Auto-advance highlight to the next incomplete task on that day!
        if (highlightedTaskId === taskId) {
          const dayTasks = sortTasksForDay(
            tasksRef.current.filter((t) => isTaskScheduledForDate(t, dateKey))
          );
          const currentIndex = dayTasks.findIndex((t) => t.id === taskId);
          const nextIncomplete =
            dayTasks
              .slice(currentIndex + 1)
              .find((t) => !nextCompleted.includes(t.id)) ??
            dayTasks.find((t) => !nextCompleted.includes(t.id));
          setHighlightedTaskId(nextIncomplete?.id ?? null);
        }
      } else {
        triggerLightHaptic();
        setHighlightedTaskId(taskId);
      }
    },
    [highlightedTaskId, logs, persistLogs]
  );

  const toggleChecklistItem = useCallback(
    (taskId: string, itemId: string, dateKey: string) => {
      triggerLightHaptic();
      const currentLog = logs[dateKey] ?? EMPTY_DAY_LOG;
      const existingIds = currentLog.completedChecklistIds[taskId] ?? [];
      const exists = existingIds.includes(itemId);
      const nextIds = exists
        ? existingIds.filter((id) => id !== itemId)
        : [...existingIds, itemId];

      const nextLogs: DailyLogsMap = {
        ...logs,
        [dateKey]: {
          ...currentLog,
          completedChecklistIds: {
            ...currentLog.completedChecklistIds,
            [taskId]: nextIds,
          },
        },
      };
      persistLogs(nextLogs);
    },
    [logs, persistLogs]
  );

  const addQuickChecklistItem = useCallback(
    (taskId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const next = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              checklist: [...t.checklist, { id: createId('chk'), text: trimmed }],
            }
          : t
      );
      persistTasks(next);
    },
    [persistTasks]
  );

  const removeChecklistItem = useCallback(
    (taskId: string, itemId: string) => {
      const next = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              checklist: t.checklist.filter((c) => c.id !== itemId),
            }
          : t
      );
      persistTasks(next);
    },
    [persistTasks]
  );

  const startRestTimer = useCallback(
    (seconds: number, label: string, taskId?: string) => {
      const safeSeconds = Math.max(5, Math.round(seconds));
      triggerMediumHaptic();

      void cancelNotificationById(restNotificationIdRef.current);
      restEndTimestampRef.current = Date.now() + safeSeconds * 1000;

      void scheduleRestTimerDoneNotification(safeSeconds, label).then((id) => {
        restNotificationIdRef.current = id;
      });

      setRestTimer({
        isActive: true,
        isPaused: false,
        totalSeconds: safeSeconds,
        remainingSeconds: safeSeconds,
        label,
        taskId,
        finishedAt: undefined,
      });
    },
    []
  );

  const pauseRestTimer = useCallback(() => {
    triggerLightHaptic();
    void cancelNotificationById(restNotificationIdRef.current);
    restNotificationIdRef.current = null;
    restEndTimestampRef.current = null;
    setRestTimer((prev) =>
      prev.isActive ? { ...prev, isPaused: true } : prev
    );
  }, []);

  const resumeRestTimer = useCallback(() => {
    triggerLightHaptic();
    setRestTimer((prev) => {
      if (!prev.isActive || prev.remainingSeconds <= 0) return prev;
      restEndTimestampRef.current = Date.now() + prev.remainingSeconds * 1000;
      void scheduleRestTimerDoneNotification(
        prev.remainingSeconds,
        prev.label
      ).then((id) => {
        restNotificationIdRef.current = id;
      });
      return { ...prev, isPaused: false };
    });
  }, []);

  const adjustRestTimer = useCallback((deltaSeconds: number) => {
    triggerLightHaptic();
    setRestTimer((prev) => {
      if (!prev.isActive) return prev;
      const nextRemaining = Math.max(5, prev.remainingSeconds + deltaSeconds);
      const nextTotal = Math.max(prev.totalSeconds, nextRemaining);
      if (!prev.isPaused) {
        restEndTimestampRef.current = Date.now() + nextRemaining * 1000;
        void cancelNotificationById(restNotificationIdRef.current);
        void scheduleRestTimerDoneNotification(nextRemaining, prev.label).then(
          (id) => {
            restNotificationIdRef.current = id;
          }
        );
      }
      return {
        ...prev,
        remainingSeconds: nextRemaining,
        totalSeconds: nextTotal,
        finishedAt: undefined,
      };
    });
  }, []);

  const stopRestTimer = useCallback(() => {
    triggerLightHaptic();
    void cancelNotificationById(restNotificationIdRef.current);
    restNotificationIdRef.current = null;
    restEndTimestampRef.current = null;
    setRestTimer(INITIAL_REST_TIMER);
  }, []);

  const toggleWorkoutSet = useCallback(
    (
      taskId: string,
      exerciseId: string,
      setIndex: number,
      dateKey: string,
      autoStartRest = true
    ) => {
      const currentLog = logs[dateKey] ?? EMPTY_DAY_LOG;
      const existingSets = currentLog.completedWorkoutSets[exerciseId] ?? [];
      const alreadyDone = existingSets.includes(setIndex);
      const nextSets = alreadyDone
        ? existingSets.filter((idx) => idx !== setIndex)
        : [...existingSets, setIndex].sort((a, b) => a - b);

      const nextLogs: DailyLogsMap = {
        ...logs,
        [dateKey]: {
          ...currentLog,
          completedWorkoutSets: {
            ...currentLog.completedWorkoutSets,
            [exerciseId]: nextSets,
          },
        },
      };
      persistLogs(nextLogs);

      if (!alreadyDone) {
        triggerSuccessHaptic();
        if (autoStartRest) {
          const task = tasksRef.current.find((t) => t.id === taskId);
          const exercise = task?.workoutExercises.find(
            (e) => e.id === exerciseId
          );
          if (exercise && exercise.restSeconds > 0) {
            const setNum = setIndex + 1;
            const isLastSet = setNum >= exercise.sets;
            startRestTimer(
              exercise.restSeconds,
              isLastSet
                ? `${exercise.name} finished — recover`
                : `${exercise.name} • Next: Set ${setNum + 1}/${exercise.sets}`,
              taskId
            );
          }
        }
      } else {
        triggerLightHaptic();
      }
    },
    [logs, persistLogs, startRestTimer]
  );

  const resetWorkoutSetsForTask = useCallback(
    (taskId: string, dateKey: string) => {
      const task = tasksRef.current.find((t) => t.id === taskId);
      if (!task) return;
      const currentLog = logs[dateKey] ?? EMPTY_DAY_LOG;
      const nextSets = { ...currentLog.completedWorkoutSets };
      for (const ex of task.workoutExercises) {
        delete nextSets[ex.id];
      }
      persistLogs({
        ...logs,
        [dateKey]: {
          ...currentLog,
          completedWorkoutSets: nextSets,
        },
      });
      triggerLightHaptic();
    },
    [logs, persistLogs]
  );

  // Play looping alarm audio + vibration whenever ringingTask is open
  useEffect(() => {
    if (ringingTask) {
      void startAlarmRing(ringingTask.alarmTone, ringingTask.alarmVibration);
    } else {
      stopAlarmSound();
    }
    return () => {
      stopAlarmSound();
    };
  }, [ringingTask]);

  const triggerAlarmPreview = useCallback((task: DailyTask) => {
    triggerWarningHaptic();
    setRingingTask(task);
  }, []);

  const dismissRingingAlarm = useCallback(
    (focusTask = true) => {
      stopAlarmSound();
      if (focusTask && ringingTask) {
        setSelectedDateState(getTodayKey());
        setHighlightedTaskId(ringingTask.id);
      }
      setRingingTask(null);
      triggerLightHaptic();
    },
    [ringingTask]
  );

  const snoozeRingingAlarm = useCallback(
    async (minutes = 5) => {
      stopAlarmSound();
      if (ringingTask) {
        await scheduleSnoozeAlarm(ringingTask, minutes);
      }
      setRingingTask(null);
      triggerMediumHaptic();
    },
    [ringingTask]
  );

  const value = useMemo<TaskContextValue>(
    () => ({
      isLoaded,
      tasks,
      logs,
      selectedDate,
      setSelectedDate,
      highlightedTaskId,
      setHighlightedTaskId,
      getTasksForDate,
      getDayLog,
      isTaskCompleted,
      getTaskById,
      addTask,
      updateTask,
      deleteTask,
      clearAllTasks,
      toggleTaskAlarm,
      toggleTaskDone,
      toggleChecklistItem,
      addQuickChecklistItem,
      removeChecklistItem,
      toggleWorkoutSet,
      resetWorkoutSetsForTask,
      restTimer,
      startRestTimer,
      pauseRestTimer,
      resumeRestTimer,
      adjustRestTimer,
      stopRestTimer,
      ringingTask,
      triggerAlarmPreview,
      dismissRingingAlarm,
      snoozeRingingAlarm,
      notificationPermission,
      requestPermissions,
    }),
    [
      isLoaded,
      tasks,
      logs,
      selectedDate,
      setSelectedDate,
      highlightedTaskId,
      getTasksForDate,
      getDayLog,
      isTaskCompleted,
      getTaskById,
      addTask,
      updateTask,
      deleteTask,
      clearAllTasks,
      toggleTaskAlarm,
      toggleTaskDone,
      toggleChecklistItem,
      addQuickChecklistItem,
      removeChecklistItem,
      toggleWorkoutSet,
      resetWorkoutSetsForTask,
      restTimer,
      startRestTimer,
      pauseRestTimer,
      resumeRestTimer,
      adjustRestTimer,
      stopRestTimer,
      ringingTask,
      triggerAlarmPreview,
      dismissRingingAlarm,
      snoozeRingingAlarm,
      notificationPermission,
      requestPermissions,
    ]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks(): TaskContextValue {
  const ctx = useContext(TaskContext);
  if (!ctx) {
    throw new Error('useTasks must be used within TaskProvider');
  }
  return ctx;
}
