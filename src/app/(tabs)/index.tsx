import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TaskCard } from '@/components/TaskCard';
import { COLORS, SHADOW } from '@/constants/theme';
import { useTasks } from '@/context/TaskContext';
import {
  addDays,
  formatFullDate,
  formatRelativeDayLabel,
  getTodayKey,
  getWeekStrip,
} from '@/utils/date';
import { triggerSelectionHaptic } from '@/utils/haptics';

export default function DailyTasksScreen() {
  const {
    isLoaded,
    tasks,
    selectedDate,
    setSelectedDate,
    highlightedTaskId,
    setHighlightedTaskId,
    getTasksForDate,
    getDayLog,
    toggleTaskDone,
    toggleChecklistItem,
    clearAllTasks,
    restTimer,
  } = useTasks();

  const todayKey = getTodayKey();
  const yesterdayKey = addDays(todayKey, -1);
  const tomorrowKey = addDays(todayKey, 1);

  const dayTasks = useMemo(
    () => getTasksForDate(selectedDate),
    [getTasksForDate, selectedDate]
  );
  const dayLog = getDayLog(selectedDate);
  const weekStrip = useMemo(() => getWeekStrip(selectedDate), [selectedDate]);

  const completedCount = dayTasks.filter((t) =>
    dayLog.completedTaskIds.includes(t.id)
  ).length;
  const progressRatio =
    dayTasks.length > 0 ? completedCount / dayTasks.length : 0;

  const handleSelectDate = (dateKey: string) => {
    triggerSelectionHaptic();
    setSelectedDate(dateKey);
  };

  const handleClearAll = () => {
    if (Platform.OS === 'web') {
      void clearAllTasks();
      return;
    }
    Alert.alert(
      'Clear All Tasks?',
      'Remove all tasks and cancel all scheduled alarms?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            void clearAllTasks();
          },
        },
      ]
    );
  };

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.dayTitle}>
            {formatRelativeDayLabel(selectedDate)}
          </Text>
          <Text style={styles.dateSubtitle}>{formatFullDate(selectedDate)}</Text>
        </View>

        <View style={styles.headerRight}>
          {tasks.length > 0 ? (
            <Pressable
              onPress={handleClearAll}
              hitSlop={8}
              style={styles.clearAllBtn}
              accessibilityLabel="Clear all tasks"
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </Pressable>
          ) : null}
          <View style={styles.progressBadge}>
            <Text style={styles.progressNumber}>
              {completedCount}/{dayTasks.length}
            </Text>
            <Text style={styles.progressLabel}>Done</Text>
          </View>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrackWrap}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progressRatio * 100}%`,
                backgroundColor:
                  progressRatio === 1 && dayTasks.length > 0
                    ? COLORS.success
                    : COLORS.primary,
              },
            ]}
          />
        </View>
      </View>

      {/* Quick Day Jumper Pills */}
      <View style={styles.quickJumpRow}>
        {[
          { label: 'Yesterday', key: yesterdayKey },
          { label: 'Today', key: todayKey },
          { label: 'Tomorrow', key: tomorrowKey },
        ].map((item) => {
          const active = selectedDate === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => handleSelectDate(item.key)}
              style={[styles.jumpChip, active && styles.jumpChipActive]}
            >
              <Text
                style={[styles.jumpChipText, active && styles.jumpChipTextActive]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 7-Day Week Strip */}
      <View style={styles.weekBar}>
        <Pressable
          onPress={() => handleSelectDate(addDays(selectedDate, -7))}
          hitSlop={8}
          style={styles.weekArrow}
        >
          <Ionicons name="chevron-back" size={18} color={COLORS.inkSecondary} />
        </Pressable>

        <View style={styles.weekDaysRow}>
          {weekStrip.map((d) => {
            const isSelected = d.dateKey === selectedDate;
            const count = getTasksForDate(d.dateKey).length;
            const done = getDayLog(d.dateKey).completedTaskIds.filter((id) =>
              getTasksForDate(d.dateKey).some((t) => t.id === id)
            ).length;
            const allDone = count > 0 && done >= count;

            return (
              <Pressable
                key={d.dateKey}
                onPress={() => handleSelectDate(d.dateKey)}
                style={[
                  styles.weekCell,
                  isSelected && styles.weekCellSelected,
                  d.isToday && !isSelected && styles.weekCellToday,
                ]}
              >
                <Text
                  style={[
                    styles.weekDayShort,
                    isSelected && styles.weekDayShortSelected,
                  ]}
                >
                  {d.dayShort}
                </Text>
                <Text
                  style={[
                    styles.weekDayNum,
                    isSelected && styles.weekDayNumSelected,
                  ]}
                >
                  {d.dayNumber}
                </Text>
                <View
                  style={[
                    styles.weekDot,
                    count === 0 && { opacity: 0 },
                    allDone
                      ? { backgroundColor: COLORS.success }
                      : {
                          backgroundColor: isSelected
                            ? COLORS.white
                            : COLORS.primary,
                        },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => handleSelectDate(addDays(selectedDate, 7))}
          hitSlop={8}
          style={styles.weekArrow}
        >
          <Ionicons
            name="chevron-forward"
            size={18}
            color={COLORS.inkSecondary}
          />
        </Pressable>
      </View>

      {/* Task List */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          restTimer.isActive && { paddingBottom: 210 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {dayTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name="checkmark-done-outline"
                size={32}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>No tasks for this day</Text>
            <Text style={styles.emptySubtitle}>
              Add a daily routine, alarm reminder, cooking checklist, or workout
              set to get started.
            </Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/task-editor',
                  params: { defaultDate: selectedDate },
                })
              }
              style={styles.emptyBtn}
            >
              <Ionicons name="add" size={20} color={COLORS.white} />
              <Text style={styles.emptyBtnText}>Add First Task</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.listHintRow}>
              <Text style={styles.listSectionLabel}>
                DAILY SCHEDULE ({dayTasks.length})
              </Text>
              <Text style={styles.listHintText}>Tap a task to highlight</Text>
            </View>

            {dayTasks.map((task) => {
              const isCompleted = dayLog.completedTaskIds.includes(task.id);
              const isHighlighted = highlightedTaskId === task.id;
              return (
                <TaskCard
                  key={task.id}
                  task={task}
                  isHighlighted={isHighlighted}
                  isCompleted={isCompleted}
                  completedChecklistIds={
                    dayLog.completedChecklistIds[task.id] ?? []
                  }
                  completedWorkoutSets={dayLog.completedWorkoutSets}
                  onHighlight={() => {
                    triggerSelectionHaptic();
                    setHighlightedTaskId(isHighlighted ? null : task.id);
                  }}
                  onToggleDone={() => toggleTaskDone(task.id, selectedDate)}
                  onToggleChecklistItem={(itemId) =>
                    toggleChecklistItem(task.id, itemId, selectedDate)
                  }
                  onOpenDetails={() =>
                    router.push({
                      pathname: '/task/[id]',
                      params: { id: task.id, date: selectedDate },
                    })
                  }
                  onEdit={() =>
                    router.push({
                      pathname: '/task-editor',
                      params: { id: task.id },
                    })
                  }
                />
              );
            })}

            {completedCount === dayTasks.length && dayTasks.length > 0 ? (
              <View style={styles.allDoneBanner}>
                <Ionicons
                  name="trophy-outline"
                  size={22}
                  color={COLORS.success}
                />
                <Text style={styles.allDoneText}>
                  All {dayTasks.length} tasks completed for{' '}
                  {formatRelativeDayLabel(selectedDate)}!
                </Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Floating Add Task Button */}
      <Pressable
        onPress={() =>
          router.push({
            pathname: '/task-editor',
            params: { defaultDate: selectedDate },
          })
        }
        style={({ pressed }) => [
          styles.fab,
          restTimer.isActive && { bottom: 168 },
          pressed && { transform: [{ scale: 0.96 }] },
        ]}
      >
        <Ionicons name="add" size={24} color={COLORS.white} />
        <Text style={styles.fabText}>Add Task</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 6,
  },
  dayTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  dateSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearAllBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBadge: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
    minWidth: 66,
  },
  progressNumber: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
    fontVariant: ['tabular-nums'],
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
  },
  progressTrackWrap: {
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  quickJumpRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 8,
    marginBottom: 10,
  },
  jumpChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  jumpChipActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  jumpChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  jumpChipTextActive: {
    color: COLORS.white,
  },
  weekBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  weekArrow: {
    width: 28,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDaysRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 12,
    gap: 3,
  },
  weekCellSelected: {
    backgroundColor: COLORS.primary,
  },
  weekCellToday: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  weekDayShort: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
  },
  weekDayShortSelected: {
    color: '#FFE5DA',
  },
  weekDayNum: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  weekDayNumSelected: {
    color: COLORS.white,
  },
  weekDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 110,
  },
  listHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  listSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  listHintText: {
    fontSize: 12,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 20,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 6,
  },
  emptyBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  allDoneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: 14,
    padding: 14,
    marginTop: 6,
  },
  allDoneText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.success,
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 99,
    ...SHADOW.elevated,
  },
  fabText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
