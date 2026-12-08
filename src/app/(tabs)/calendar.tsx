import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TaskCard } from '@/components/TaskCard';
import { COLORS, SHADOW } from '@/constants/theme';
import { useTasks } from '@/context/TaskContext';
import {
  formatFullDate,
  formatMonthYear,
  formatRelativeDayLabel,
  getMonthCalendarCells,
  getTodayKey,
  parseDateKey,
  WEEKDAY_LABELS,
} from '@/utils/date';
import { triggerSelectionHaptic } from '@/utils/haptics';

export default function CalendarScreen() {
  const {
    selectedDate,
    setSelectedDate,
    highlightedTaskId,
    setHighlightedTaskId,
    getTasksForDate,
    getDayLog,
    toggleTaskDone,
    toggleChecklistItem,
    restTimer,
  } = useTasks();

  const initialDate = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const cells = useMemo(
    () => getMonthCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const selectedDayTasks = useMemo(
    () => getTasksForDate(selectedDate),
    [getTasksForDate, selectedDate]
  );
  const dayLog = getDayLog(selectedDate);

  const goPrevMonth = () => {
    triggerSelectionHaptic();
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    triggerSelectionHaptic();
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    triggerSelectionHaptic();
    const today = getTodayKey();
    const d = parseDateKey(today);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(today);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          restTimer.isActive && { paddingBottom: 200 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.screenTitle}>Calendar</Text>
          <Pressable onPress={jumpToToday} style={styles.todayBtn}>
            <Text style={styles.todayBtnText}>Today</Text>
          </Pressable>
        </View>

        {/* Month Card */}
        <View style={styles.calendarCard}>
          <View style={styles.monthHeader}>
            <Pressable onPress={goPrevMonth} style={styles.monthArrow}>
              <Ionicons name="chevron-back" size={20} color={COLORS.ink} />
            </Pressable>
            <Text style={styles.monthLabel}>
              {formatMonthYear(viewYear, viewMonth)}
            </Text>
            <Pressable onPress={goNextMonth} style={styles.monthArrow}>
              <Ionicons name="chevron-forward" size={20} color={COLORS.ink} />
            </Pressable>
          </View>

          {/* Weekday headings */}
          <View style={styles.weekdayRow}>
            {WEEKDAY_LABELS.map((day) => (
              <Text key={day} style={styles.weekdayLabel}>
                {day}
              </Text>
            ))}
          </View>

          {/* Days grid */}
          <View style={styles.grid}>
            {cells.map((cell) => {
              const isSelected = cell.dateKey === selectedDate;
              const cellTasks = getTasksForDate(cell.dateKey);
              const cellDone = getDayLog(
                cell.dateKey
              ).completedTaskIds.filter((id) =>
                cellTasks.some((t) => t.id === id)
              ).length;
              const allDone =
                cellTasks.length > 0 && cellDone >= cellTasks.length;

              return (
                <Pressable
                  key={cell.dateKey}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setSelectedDate(cell.dateKey);
                    const parsed = parseDateKey(cell.dateKey);
                    setViewYear(parsed.getFullYear());
                    setViewMonth(parsed.getMonth());
                  }}
                  style={[
                    styles.dayCell,
                    isSelected && styles.dayCellSelected,
                    cell.isToday && !isSelected && styles.dayCellToday,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumber,
                      !cell.inCurrentMonth && styles.dayNumberMuted,
                      isSelected && styles.dayNumberSelected,
                      cell.isToday && !isSelected && styles.dayNumberToday,
                    ]}
                  >
                    {cell.dayNumber}
                  </Text>
                  <View style={styles.dotRow}>
                    {cellTasks.length > 0 ? (
                      <View
                        style={[
                          styles.dot,
                          allDone
                            ? { backgroundColor: COLORS.success }
                            : {
                                backgroundColor: isSelected
                                  ? COLORS.white
                                  : COLORS.primary,
                              },
                        ]}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Selected Day Section */}
        <View style={styles.selectedHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.selectedTitle}>
              {formatRelativeDayLabel(selectedDate)}
            </Text>
            <Text style={styles.selectedSub}>{formatFullDate(selectedDate)}</Text>
          </View>
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/task-editor',
                params: { defaultDate: selectedDate },
              })
            }
            style={styles.addForDayBtn}
          >
            <Ionicons name="add" size={18} color={COLORS.white} />
            <Text style={styles.addForDayText}>Add Task</Text>
          </Pressable>
        </View>

        {selectedDayTasks.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No tasks scheduled for this date.
            </Text>
          </View>
        ) : (
          selectedDayTasks.map((task) => {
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
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  todayBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  calendarCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
    ...SHADOW.card,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthArrow: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    gap: 2,
  },
  dayCellSelected: {
    backgroundColor: COLORS.primary,
  },
  dayCellToday: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  dayNumberMuted: {
    color: '#C2BEB4',
  },
  dayNumberSelected: {
    color: COLORS.white,
    fontWeight: '900',
  },
  dayNumberToday: {
    color: COLORS.primaryDark,
    fontWeight: '900',
  },
  dotRow: {
    height: 6,
    justifyContent: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  selectedTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.ink,
  },
  selectedSub: {
    fontSize: 13,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },
  addForDayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addForDayText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.white,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.inkMuted,
    fontWeight: '600',
  },
});
