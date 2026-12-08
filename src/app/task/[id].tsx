import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getAlarmToneOption,
  getVibrationOption,
} from '@/constants/alarmOptions';
import { CATEGORY_META, COLORS, SHADOW } from '@/constants/theme';
import { useTasks } from '@/context/TaskContext';
import {
  formatRelativeDayLabel,
  formatSeconds,
  formatTime12h,
  getScheduleSummary,
} from '@/utils/date';

const QUICK_REST_PRESETS = [30, 45, 60, 90, 120];

export default function TaskDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const taskId = Array.isArray(params.id) ? params.id[0] : params.id;
  const paramDate = Array.isArray(params.date) ? params.date[0] : params.date;

  const {
    selectedDate,
    getTaskById,
    getDayLog,
    toggleTaskDone,
    toggleTaskAlarm,
    toggleChecklistItem,
    addQuickChecklistItem,
    removeChecklistItem,
    toggleWorkoutSet,
    resetWorkoutSetsForTask,
    startRestTimer,
    triggerAlarmPreview,
    deleteTask,
    restTimer,
  } = useTasks();

  const activeDate = paramDate || selectedDate;
  const task = taskId ? getTaskById(taskId) : undefined;
  const [newItemText, setNewItemText] = useState('');

  if (!task) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFoundWrap}>
          <Text style={styles.notFoundTitle}>Task not found</Text>
          <Pressable onPress={() => router.back()} style={styles.backFallbackBtn}>
            <Text style={styles.backFallbackText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const dayLog = getDayLog(activeDate);
  const isCompleted = dayLog.completedTaskIds.includes(task.id);
  const completedChecklistIds = dayLog.completedChecklistIds[task.id] ?? [];
  const meta = CATEGORY_META[task.category];

  const handleAddSubItem = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    addQuickChecklistItem(task.id, trimmed);
    setNewItemText('');
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      void deleteTask(task.id).then(() => router.back());
      return;
    }
    Alert.alert(
      'Delete Task?',
      `Remove "${task.title}" and cancel any scheduled alarms?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteTask(task.id).then(() => router.back());
          },
        },
      ]
    );
  };

  const totalSets = task.workoutExercises.reduce((sum, e) => sum + e.sets, 0);
  const completedSets = task.workoutExercises.reduce(
    (sum, e) => sum + (dayLog.completedWorkoutSets[e.id]?.length ?? 0),
    0
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconCircle}>
          <Ionicons name="arrow-back" size={22} color={COLORS.ink} />
        </Pressable>

        <Text style={styles.topBarDate}>
          {formatRelativeDayLabel(activeDate)}
        </Text>

        <View style={styles.topBarRight}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/task-editor', params: { id: task.id } })
            }
            style={styles.iconCircle}
          >
            <Ionicons name="create-outline" size={20} color={COLORS.ink} />
          </Pressable>
          <Pressable onPress={handleDelete} style={styles.iconCircle}>
            <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            restTimer.isActive && { paddingBottom: 210 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Main Summary Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroMetaRow}>
              <View style={[styles.catBadge, { backgroundColor: meta.bg }]}>
                <Ionicons
                  name={meta.icon as keyof typeof Ionicons.glyphMap}
                  size={14}
                  color={meta.color}
                />
                <Text style={[styles.catBadgeText, { color: meta.color }]}>
                  {meta.label}
                </Text>
              </View>

              <View style={styles.schedulePill}>
                <Ionicons
                  name="repeat-outline"
                  size={13}
                  color={COLORS.inkSecondary}
                />
                <Text style={styles.schedulePillText}>
                  {getScheduleSummary(task)}
                </Text>
              </View>
            </View>

            <Text style={[styles.title, isCompleted && styles.titleDone]}>
              {task.title}
            </Text>

            {task.notes.trim().length > 0 ? (
              <Text style={styles.notes}>{task.notes}</Text>
            ) : null}

            {/* Alarm row inside hero */}
            <View style={styles.alarmStrip}>
              <View style={styles.alarmInfo}>
                <Ionicons
                  name={task.alarmEnabled ? 'alarm' : 'time-outline'}
                  size={20}
                  color={task.alarmEnabled ? COLORS.primary : COLORS.inkMuted}
                />
                <View>
                  <Text style={styles.alarmStripTime}>
                    {task.time ? formatTime12h(task.time) : 'No time set'}
                  </Text>
                  <Text style={styles.alarmStripSub}>
                    {task.alarmEnabled
                      ? `${getAlarmToneOption(task.alarmTone).label} • ${getVibrationOption(task.alarmVibration).label} vibe`
                      : 'Alarm OFF'}
                  </Text>
                </View>
              </View>

              <View style={styles.alarmStripControls}>
                {task.time ? (
                  <Pressable
                    onPress={() => triggerAlarmPreview(task)}
                    style={styles.testRingBtn}
                  >
                    <Text style={styles.testRingText}>Test</Text>
                  </Pressable>
                ) : null}
                <Switch
                  value={task.alarmEnabled}
                  onValueChange={() => void toggleTaskAlarm(task.id)}
                  trackColor={{
                    false: COLORS.borderStrong,
                    true: COLORS.primaryBorder,
                  }}
                  thumbColor={task.alarmEnabled ? COLORS.primary : '#F4F4F5'}
                />
              </View>
            </View>

            {/* Primary Done CTA */}
            <Pressable
              onPress={() => toggleTaskDone(task.id, activeDate)}
              style={({ pressed }) => [
                styles.bigDoneBtn,
                isCompleted && styles.bigDoneBtnCompleted,
                pressed && { opacity: 0.9 },
              ]}
            >
              <Ionicons
                name={isCompleted ? 'checkmark-done-circle' : 'checkmark-circle'}
                size={22}
                color={isCompleted ? COLORS.success : COLORS.white}
              />
              <Text
                style={[
                  styles.bigDoneText,
                  isCompleted && styles.bigDoneTextCompleted,
                ]}
              >
                {isCompleted ? 'Completed for This Day' : 'Mark Task Done'}
              </Text>
            </Pressable>
          </View>

          {/* Checklist / Sub-items Section */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons
                  name="list-circle-outline"
                  size={22}
                  color={COLORS.primary}
                />
                <Text style={styles.sectionTitle}>Details & Checklist</Text>
              </View>
              {task.checklist.length > 0 ? (
                <Text style={styles.sectionCount}>
                  {completedChecklistIds.length}/{task.checklist.length}
                </Text>
              ) : null}
            </View>

            {task.checklist.length === 0 ? (
              <Text style={styles.sectionEmpty}>
                Add steps, ingredients, or sub-tasks below (for example: items to
                cook for breakfast).
              </Text>
            ) : (
              <View style={styles.checklistWrap}>
                {task.checklist.map((item) => {
                  const checked = completedChecklistIds.includes(item.id);
                  return (
                    <View key={item.id} style={styles.checklistRow}>
                      <Pressable
                        onPress={() =>
                          toggleChecklistItem(task.id, item.id, activeDate)
                        }
                        style={styles.checklistToggle}
                      >
                        <Ionicons
                          name={checked ? 'checkbox' : 'square-outline'}
                          size={22}
                          color={checked ? COLORS.success : COLORS.primary}
                        />
                        <Text
                          style={[
                            styles.checklistText,
                            checked && styles.checklistTextDone,
                          ]}
                        >
                          {item.text}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => removeChecklistItem(task.id, item.id)}
                        hitSlop={8}
                        style={styles.removeItemBtn}
                      >
                        <Ionicons
                          name="close"
                          size={16}
                          color={COLORS.inkMuted}
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Quick-add checklist input */}
            <View style={styles.quickAddRow}>
              <TextInput
                value={newItemText}
                onChangeText={setNewItemText}
                placeholder="Add item (e.g. 2 eggs, garlic rice...)"
                placeholderTextColor={COLORS.inkMuted}
                style={styles.quickAddInput}
                returnKeyType="done"
                onSubmitEditing={handleAddSubItem}
              />
              <Pressable
                onPress={handleAddSubItem}
                style={[
                  styles.quickAddBtn,
                  !newItemText.trim() && { opacity: 0.45 },
                ]}
              >
                <Ionicons name="add" size={20} color={COLORS.white} />
              </Pressable>
            </View>
          </View>

          {/* Workout Sets & Rest Timer Section */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons
                  name="barbell-outline"
                  size={22}
                  color={COLORS.workout}
                />
                <Text style={styles.sectionTitle}>Workout Sets & Rest Timer</Text>
              </View>
              {totalSets > 0 ? (
                <Text style={[styles.sectionCount, { color: COLORS.workout }]}>
                  {completedSets}/{totalSets} sets
                </Text>
              ) : null}
            </View>

            {task.workoutExercises.length === 0 ? (
              <View style={styles.emptyWorkoutWrap}>
                <Text style={styles.sectionEmpty}>
                  No workout sets attached to this task yet.
                </Text>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/task-editor',
                      params: { id: task.id },
                    })
                  }
                  style={styles.addWorkoutLinkBtn}
                >
                  <Ionicons name="add-circle-outline" size={18} color={COLORS.workout} />
                  <Text style={styles.addWorkoutLinkText}>
                    Add Workout Exercises in Editor
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={styles.workoutTip}>
                  Tap any set when finished — your rest timer starts automatically.
                </Text>

                {task.workoutExercises.map((ex) => {
                  const doneIndices = dayLog.completedWorkoutSets[ex.id] ?? [];
                  return (
                    <View key={ex.id} style={styles.exerciseCard}>
                      <View style={styles.exerciseHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.exerciseName}>{ex.name}</Text>
                          <Text style={styles.exerciseMeta}>
                            {ex.sets} sets × {ex.reps} • Rest{' '}
                            {formatSeconds(ex.restSeconds)}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() =>
                            startRestTimer(
                              ex.restSeconds,
                              `${ex.name} rest`,
                              task.id
                            )
                          }
                          style={styles.restNowBtn}
                        >
                          <Ionicons
                            name="timer-outline"
                            size={15}
                            color={COLORS.workout}
                          />
                          <Text style={styles.restNowText}>
                            {ex.restSeconds}s
                          </Text>
                        </Pressable>
                      </View>

                      <View style={styles.setsGrid}>
                        {Array.from({ length: ex.sets }).map((_, idx) => {
                          const isSetDone = doneIndices.includes(idx);
                          return (
                            <Pressable
                              key={idx}
                              onPress={() =>
                                toggleWorkoutSet(
                                  task.id,
                                  ex.id,
                                  idx,
                                  activeDate,
                                  true
                                )
                              }
                              style={[
                                styles.setPill,
                                isSetDone && styles.setPillDone,
                              ]}
                            >
                              <Ionicons
                                name={
                                  isSetDone
                                    ? 'checkmark-circle'
                                    : 'ellipse-outline'
                                }
                                size={16}
                                color={
                                  isSetDone ? COLORS.white : COLORS.workout
                                }
                              />
                              <Text
                                style={[
                                  styles.setPillText,
                                  isSetDone && styles.setPillTextDone,
                                ]}
                              >
                                Set {idx + 1}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}

                {/* Quick Rest Timer Bar */}
                <View style={styles.quickTimerBox}>
                  <Text style={styles.quickTimerLabel}>Quick Rest Timer</Text>
                  <View style={styles.quickTimerRow}>
                    {QUICK_REST_PRESETS.map((secs) => (
                      <Pressable
                        key={secs}
                        onPress={() =>
                          startRestTimer(secs, `${task.title} rest`, task.id)
                        }
                        style={styles.quickTimerChip}
                      >
                        <Text style={styles.quickTimerChipText}>
                          {secs >= 60 ? `${secs / 60}m` : `${secs}s`}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {completedSets > 0 ? (
                  <Pressable
                    onPress={() => resetWorkoutSetsForTask(task.id, activeDate)}
                    style={styles.resetSetsBtn}
                  >
                    <Ionicons
                      name="refresh-outline"
                      size={15}
                      color={COLORS.inkSecondary}
                    />
                    <Text style={styles.resetSetsText}>
                      Reset sets for {formatRelativeDayLabel(activeDate)}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  notFoundWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
  },
  backFallbackBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  backFallbackText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarDate: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  topBarRight: {
    flexDirection: 'row',
    gap: 8,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 110,
    gap: 14,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  catBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  schedulePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
    lineHeight: 30,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  notes: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    lineHeight: 21,
  },
  alarmStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  alarmInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  alarmStripTime: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  alarmStripSub: {
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  alarmStripControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  testRingBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  testRingText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  bigDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.success,
    paddingVertical: 14,
    borderRadius: 14,
  },
  bigDoneBtnCompleted: {
    backgroundColor: COLORS.successSoft,
    borderWidth: 1.5,
    borderColor: COLORS.successBorder,
  },
  bigDoneText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.white,
  },
  bigDoneTextCompleted: {
    color: COLORS.success,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  sectionCount: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    fontVariant: ['tabular-nums'],
  },
  sectionEmpty: {
    fontSize: 13,
    color: COLORS.inkMuted,
    lineHeight: 19,
  },
  checklistWrap: {
    gap: 8,
  },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  checklistToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checklistText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.ink,
  },
  checklistTextDone: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  removeItemBtn: {
    padding: 4,
  },
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  quickAddInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  quickAddBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWorkoutWrap: {
    gap: 10,
  },
  addWorkoutLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.workoutSoft,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  addWorkoutLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.workout,
  },
  workoutTip: {
    fontSize: 12,
    color: COLORS.inkSecondary,
  },
  exerciseCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 13,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  exerciseName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  exerciseMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  restNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.workoutSoft,
    borderWidth: 1,
    borderColor: COLORS.workoutBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  restNowText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.workout,
    fontVariant: ['tabular-nums'],
  },
  setsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  setPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.workoutBorder,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  setPillDone: {
    backgroundColor: COLORS.workout,
    borderColor: COLORS.workout,
  },
  setPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.workout,
  },
  setPillTextDone: {
    color: COLORS.white,
  },
  quickTimerBox: {
    backgroundColor: COLORS.workoutSoft,
    borderRadius: 14,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.workoutBorder,
  },
  quickTimerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.workout,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quickTimerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickTimerChip: {
    flex: 1,
    backgroundColor: COLORS.surface,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.workoutBorder,
  },
  quickTimerChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.workout,
    fontVariant: ['tabular-nums'],
  },
  resetSetsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  resetSetsText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
});
