import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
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
import { TimePickerRow } from '@/components/TimePickerRow';
import {
  ALARM_TONE_OPTIONS,
  DEFAULT_ALARM_TONE,
  DEFAULT_VIBRATION_MODE,
  VIBRATION_OPTIONS,
} from '@/constants/alarmOptions';
import { CATEGORY_META, COLORS } from '@/constants/theme';
import { useTasks } from '@/context/TaskContext';
import {
  previewAlarmTone,
  previewVibrationMode,
  stopAlarmSound,
} from '@/services/alarmAudio';
import type {
  AlarmTone,
  ChecklistItem,
  RepeatMode,
  TaskCategory,
  VibrationMode,
  WorkoutExercise,
} from '@/types/task';
import {
  addDays,
  createId,
  formatFullDate,
  getTodayKey,
  WEEKDAY_LABELS,
} from '@/utils/date';
import { triggerLightHaptic } from '@/utils/haptics';

const CATEGORIES = Object.keys(CATEGORY_META) as TaskCategory[];
const REST_OPTIONS = [30, 45, 60, 90, 120];

export default function TaskEditorScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    defaultDate?: string;
    defaultAlarm?: string;
  }>();
  const editId = Array.isArray(params.id) ? params.id[0] : params.id;
  const defaultDateParam = Array.isArray(params.defaultDate)
    ? params.defaultDate[0]
    : params.defaultDate;
  const defaultAlarmParam = Array.isArray(params.defaultAlarm)
    ? params.defaultAlarm[0]
    : params.defaultAlarm;

  const { getTaskById, addTask, updateTask, selectedDate } = useTasks();
  const existing = editId ? getTaskById(editId) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [category, setCategory] = useState<TaskCategory>(
    existing?.category ?? (defaultAlarmParam === 'true' ? 'reminder' : 'routine')
  );
  const [time, setTime] = useState<string | undefined>(
    existing ? existing.time : defaultAlarmParam === 'true' ? '06:30:00' : '07:00:00'
  );
  const [alarmEnabled, setAlarmEnabled] = useState<boolean>(
    existing ? existing.alarmEnabled : defaultAlarmParam === 'true'
  );
  const [alarmTone, setAlarmTone] = useState<AlarmTone>(
    existing?.alarmTone ?? DEFAULT_ALARM_TONE
  );
  const [alarmVibration, setAlarmVibration] = useState<VibrationMode>(
    existing?.alarmVibration ?? DEFAULT_VIBRATION_MODE
  );

  useEffect(() => {
    return () => {
      stopAlarmSound();
    };
  }, []);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(
    existing?.repeatMode ?? 'everyday'
  );
  const [specificDate, setSpecificDate] = useState<string>(
    existing?.specificDate ?? defaultDateParam ?? selectedDate ?? getTodayKey()
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    existing?.weekdays ?? [1, 2, 3, 4, 5]
  );

  // Checklist builder state
  const [checklist, setChecklist] = useState<ChecklistItem[]>(
    existing?.checklist ?? []
  );
  const [checklistDraft, setChecklistDraft] = useState('');

  // Workout sets builder state
  const [exercises, setExercises] = useState<WorkoutExercise[]>(
    existing?.workoutExercises ?? []
  );
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState(3);
  const [exReps, setExReps] = useState('12 reps');
  const [exRest, setExRest] = useState(60);

  const [isSaving, setIsSaving] = useState(false);

  const toggleWeekday = (dayIdx: number) => {
    triggerLightHaptic();
    setWeekdays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  };

  const handleAddChecklist = () => {
    const trimmed = checklistDraft.trim();
    if (!trimmed) return;
    setChecklist((prev) => [...prev, { id: createId('chk'), text: trimmed }]);
    setChecklistDraft('');
  };

  const handleAddExercise = () => {
    const trimmed = exName.trim();
    if (!trimmed) return;
    setExercises((prev) => [
      ...prev,
      {
        id: createId('ex'),
        name: trimmed,
        sets: Math.max(1, exSets),
        reps: exReps.trim() || '12 reps',
        restSeconds: Math.max(5, exRest),
      },
    ]);
    setExName('');
    setCategory('workout');
  };

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      if (Platform.OS === 'web') return;
      Alert.alert('Task title required', 'Please enter a name for this task.');
      return;
    }

    if (repeatMode === 'weekdays' && weekdays.length === 0) {
      if (Platform.OS === 'web') return;
      Alert.alert(
        'Select days',
        'Please pick at least one day of the week for this schedule.'
      );
      return;
    }

    setIsSaving(true);
    stopAlarmSound();
    try {
      const payload = {
        title: trimmedTitle,
        notes: notes.trim(),
        category,
        time: alarmEnabled ? time ?? '06:30:00' : time,
        alarmEnabled: Boolean(alarmEnabled && (time ?? '06:30:00')),
        alarmTone,
        alarmVibration,
        repeatMode,
        specificDate: repeatMode === 'once' ? specificDate : undefined,
        weekdays: repeatMode === 'weekdays' ? weekdays : undefined,
        checklist,
        workoutExercises: exercises,
      };

      if (existing) {
        await updateTask(existing.id, payload);
      } else {
        await addTask(payload);
      }
      router.back();
    } finally {
      setIsSaving(false);
    }
  };

  const today = getTodayKey();
  const tomorrow = addDays(today, 1);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Modal Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>
          {existing ? 'Edit Task' : 'New Task'}
        </Text>
        <Pressable
          onPress={() => void handleSave()}
          disabled={isSaving || !title.trim()}
          style={[
            styles.saveBtn,
            (!title.trim() || isSaving) && { opacity: 0.45 },
          ]}
        >
          <Text style={styles.saveText}>{isSaving ? 'Saving...' : 'Save'}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Title & Notes */}
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Task Name</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Brush teeth, Prepare breakfast, Workout"
              placeholderTextColor={COLORS.inkMuted}
              style={styles.titleInput}
              autoFocus={!existing}
            />

            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
              Details / Notes (optional)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Add extra instructions or reminders..."
              placeholderTextColor={COLORS.inkMuted}
              style={styles.notesInput}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Category */}
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => {
                      triggerLightHaptic();
                      setCategory(cat);
                    }}
                    style={[
                      styles.categoryChip,
                      active && {
                        backgroundColor: meta.bg,
                        borderColor: meta.color,
                      },
                    ]}
                  >
                    <Ionicons
                      name={meta.icon as keyof typeof Ionicons.glyphMap}
                      size={15}
                      color={active ? meta.color : COLORS.inkMuted}
                    />
                    <Text
                      style={[
                        styles.categoryChipText,
                        active && { color: meta.color, fontWeight: '800' },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Time & Alarm */}
          <View style={styles.card}>
            <TimePickerRow
              value={time}
              onChange={(next) => {
                setTime(next);
                if (!next) setAlarmEnabled(false);
              }}
            />

            <View style={styles.alarmSwitchRow}>
              <View style={styles.alarmSwitchLeft}>
                <Ionicons
                  name="alarm-outline"
                  size={20}
                  color={alarmEnabled ? COLORS.primary : COLORS.inkMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.alarmSwitchTitle}>
                    Alarm Reminder Notification
                  </Text>
                  <Text style={styles.alarmSwitchSub}>
                    Ring & notify at the scheduled time
                  </Text>
                </View>
              </View>
              <Switch
                value={alarmEnabled}
                onValueChange={(val) => {
                  setAlarmEnabled(val);
                  if (val && !time) setTime('06:30:00');
                }}
                trackColor={{
                  false: COLORS.borderStrong,
                  true: COLORS.primaryBorder,
                }}
                thumbColor={alarmEnabled ? COLORS.primary : '#F4F4F5'}
              />
            </View>

            {alarmEnabled ? (
              <View style={styles.alarmCustomizeBox}>
                {/* Alarm Tone Selector */}
                <View style={styles.subHeaderRow}>
                  <Text style={styles.subFieldLabel}>Alarm Tone</Text>
                  <Text style={styles.tapHint}>Tap a tone to preview</Text>
                </View>
                <View style={styles.toneGrid}>
                  {ALARM_TONE_OPTIONS.map((tone) => {
                    const active = alarmTone === tone.id;
                    return (
                      <Pressable
                        key={tone.id}
                        onPress={() => {
                          setAlarmTone(tone.id);
                          void previewAlarmTone(tone.id);
                        }}
                        style={[
                          styles.toneCard,
                          active && styles.toneCardActive,
                        ]}
                      >
                        <View style={styles.toneCardTop}>
                          <Ionicons
                            name={tone.icon as keyof typeof Ionicons.glyphMap}
                            size={16}
                            color={active ? COLORS.primary : COLORS.inkSecondary}
                          />
                          {tone.asset ? (
                            <Ionicons
                              name="volume-high-outline"
                              size={14}
                              color={active ? COLORS.primary : COLORS.inkMuted}
                            />
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.toneCardLabel,
                            active && styles.toneCardLabelActive,
                          ]}
                          numberOfLines={1}
                        >
                          {tone.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Vibration Selector */}
                <View style={[styles.subHeaderRow, { marginTop: 6 }]}>
                  <Text style={styles.subFieldLabel}>Vibration</Text>
                  <Text style={styles.tapHint}>Tap to feel pattern</Text>
                </View>
                <View style={styles.vibeRow}>
                  {VIBRATION_OPTIONS.map((vibe) => {
                    const active = alarmVibration === vibe.id;
                    return (
                      <Pressable
                        key={vibe.id}
                        onPress={() => {
                          setAlarmVibration(vibe.id);
                          previewVibrationMode(vibe.id);
                        }}
                        style={[
                          styles.vibePill,
                          active && styles.vibePillActive,
                        ]}
                      >
                        <Ionicons
                          name={
                            vibe.enabled
                              ? 'phone-portrait-outline'
                              : 'ban-outline'
                          }
                          size={14}
                          color={active ? COLORS.white : COLORS.inkSecondary}
                        />
                        <Text
                          style={[
                            styles.vibePillText,
                            active && styles.vibePillTextActive,
                          ]}
                        >
                          {vibe.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>

          {/* Schedule (Everyday / Specific Days / One-Time Date) */}
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Schedule / Repeat</Text>
            <View style={styles.segmentRow}>
              {(
                [
                  { key: 'everyday', label: 'Every Day' },
                  { key: 'weekdays', label: 'Specific Days' },
                  { key: 'once', label: 'One Date' },
                ] as const
              ).map((opt) => {
                const active = repeatMode === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      triggerLightHaptic();
                      setRepeatMode(opt.key);
                    }}
                    style={[
                      styles.segmentBtn,
                      active && styles.segmentBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active && styles.segmentTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {repeatMode === 'weekdays' ? (
              <View style={{ gap: 10, marginTop: 10 }}>
                <View style={styles.weekdayGrid}>
                  {WEEKDAY_LABELS.map((label, idx) => {
                    const active = weekdays.includes(idx);
                    return (
                      <Pressable
                        key={label}
                        onPress={() => toggleWeekday(idx)}
                        style={[
                          styles.weekdayPill,
                          active && styles.weekdayPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.weekdayPillText,
                            active && styles.weekdayPillTextActive,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.quickDaysRow}>
                  <Pressable
                    onPress={() => setWeekdays([1, 2, 3, 4, 5])}
                    style={styles.quickDayPreset}
                  >
                    <Text style={styles.quickDayPresetText}>Mon–Fri</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setWeekdays([1, 3, 5])}
                    style={styles.quickDayPreset}
                  >
                    <Text style={styles.quickDayPresetText}>Mon/Wed/Fri</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setWeekdays([0, 6])}
                    style={styles.quickDayPreset}
                  >
                    <Text style={styles.quickDayPresetText}>Weekends</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {repeatMode === 'once' ? (
              <View style={{ gap: 10, marginTop: 10 }}>
                <View style={styles.dateStepper}>
                  <Pressable
                    onPress={() => setSpecificDate(addDays(specificDate, -1))}
                    style={styles.dateStepBtn}
                  >
                    <Ionicons name="chevron-back" size={20} color={COLORS.ink} />
                  </Pressable>
                  <Text style={styles.dateStepperValue}>
                    {formatFullDate(specificDate)}
                  </Text>
                  <Pressable
                    onPress={() => setSpecificDate(addDays(specificDate, 1))}
                    style={styles.dateStepBtn}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={COLORS.ink}
                    />
                  </Pressable>
                </View>

                <View style={styles.quickDaysRow}>
                  <Pressable
                    onPress={() => setSpecificDate(today)}
                    style={[
                      styles.quickDayPreset,
                      specificDate === today && styles.quickDayPresetActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickDayPresetText,
                        specificDate === today && { color: COLORS.white },
                      ]}
                    >
                      Today
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setSpecificDate(tomorrow)}
                    style={[
                      styles.quickDayPreset,
                      specificDate === tomorrow && styles.quickDayPresetActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickDayPresetText,
                        specificDate === tomorrow && { color: COLORS.white },
                      ]}
                    >
                      Tomorrow
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>

          {/* Checklist / Sub-items Builder */}
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>
              Sub-items / Cooking List ({checklist.length})
            </Text>
            <Text style={styles.helperText}>
              Add items inside this task (e.g. what to cook for breakfast or steps
              to follow).
            </Text>

            {checklist.map((item) => (
              <View key={item.id} style={styles.listRow}>
                <Ionicons
                  name="checkbox-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.listRowText}>{item.text}</Text>
                <Pressable
                  onPress={() =>
                    setChecklist((prev) => prev.filter((c) => c.id !== item.id))
                  }
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={18} color={COLORS.inkMuted} />
                </Pressable>
              </View>
            ))}

            <View style={styles.inlineInputRow}>
              <TextInput
                value={checklistDraft}
                onChangeText={setChecklistDraft}
                placeholder="e.g. 2 Scrambled eggs, Garlic rice..."
                placeholderTextColor={COLORS.inkMuted}
                style={styles.flexInput}
                returnKeyType="done"
                onSubmitEditing={handleAddChecklist}
              />
              <Pressable
                onPress={handleAddChecklist}
                style={[
                  styles.inlineAddBtn,
                  !checklistDraft.trim() && { opacity: 0.45 },
                ]}
              >
                <Ionicons name="add" size={20} color={COLORS.white} />
              </Pressable>
            </View>
          </View>

          {/* Workout Sets & Rest Timer Builder */}
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>
              Workout Sets & Rest Timer ({exercises.length})
            </Text>
            <Text style={styles.helperText}>
              Optional — attach exercises with sets, reps, and automatic rest
              countdowns.
            </Text>

            {exercises.map((ex) => (
              <View key={ex.id} style={styles.workoutItemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.workoutItemName}>{ex.name}</Text>
                  <Text style={styles.workoutItemSub}>
                    {ex.sets} sets × {ex.reps} • {ex.restSeconds}s rest
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setExercises((prev) => prev.filter((e) => e.id !== ex.id))
                  }
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </Pressable>
              </View>
            ))}

            <View style={styles.workoutBuilderBox}>
              <TextInput
                value={exName}
                onChangeText={setExName}
                placeholder="Exercise name (e.g. Push-ups, Squats, Plank)"
                placeholderTextColor={COLORS.inkMuted}
                style={styles.builderInput}
              />

              <View style={styles.builderRow}>
                <View style={styles.setsStepperBox}>
                  <Text style={styles.miniLabel}>Sets</Text>
                  <View style={styles.miniStepper}>
                    <Pressable
                      onPress={() => setExSets((s) => Math.max(1, s - 1))}
                      style={styles.miniStepBtn}
                    >
                      <Ionicons name="remove" size={16} color={COLORS.ink} />
                    </Pressable>
                    <Text style={styles.miniStepVal}>{exSets}</Text>
                    <Pressable
                      onPress={() => setExSets((s) => Math.min(12, s + 1))}
                      style={styles.miniStepBtn}
                    >
                      <Ionicons name="add" size={16} color={COLORS.ink} />
                    </Pressable>
                  </View>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.miniLabel}>Reps / Time</Text>
                  <TextInput
                    value={exReps}
                    onChangeText={setExReps}
                    placeholder="15 reps"
                    placeholderTextColor={COLORS.inkMuted}
                    style={styles.builderInput}
                  />
                </View>
              </View>

              <View>
                <Text style={styles.miniLabel}>Rest Timer Between Sets</Text>
                <View style={styles.restChipsRow}>
                  {REST_OPTIONS.map((sec) => {
                    const active = exRest === sec;
                    return (
                      <Pressable
                        key={sec}
                        onPress={() => setExRest(sec)}
                        style={[
                          styles.restChip,
                          active && styles.restChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.restChipText,
                            active && styles.restChipTextActive,
                          ]}
                        >
                          {sec}s
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                onPress={handleAddExercise}
                style={[
                  styles.addExerciseBtn,
                  !exName.trim() && { opacity: 0.45 },
                ]}
              >
                <Ionicons name="barbell-outline" size={17} color={COLORS.white} />
                <Text style={styles.addExerciseBtnText}>Add Exercise Set</Text>
              </Pressable>
            </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cancelBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.white,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 60,
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: -4,
  },
  titleInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  notesInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
    minHeight: 74,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  alarmSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 4,
    gap: 10,
  },
  alarmSwitchLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  alarmSwitchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  alarmSwitchSub: {
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  alarmCustomizeBox: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  subHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subFieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tapHint: {
    fontSize: 11,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },
  toneGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toneCard: {
    width: '48%',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 4,
  },
  toneCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  toneCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toneCardLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  toneCardLabelActive: {
    color: COLORS.primaryDark,
  },
  vibeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  vibePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  vibePillActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  vibePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  vibePillTextActive: {
    color: COLORS.white,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.ink,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  weekdayGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  weekdayPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  weekdayPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  weekdayPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  weekdayPillTextActive: {
    color: COLORS.white,
  },
  quickDaysRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickDayPreset: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: COLORS.surfaceMuted,
  },
  quickDayPresetActive: {
    backgroundColor: COLORS.primary,
  },
  quickDayPresetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  dateStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateStepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateStepperValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  listRowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },
  inlineInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  flexInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  inlineAddBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.workoutSoft,
    borderWidth: 1,
    borderColor: COLORS.workoutBorder,
    borderRadius: 12,
    padding: 12,
  },
  workoutItemName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  workoutItemSub: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.workout,
    marginTop: 2,
  },
  workoutBuilderBox: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  builderInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.ink,
  },
  builderRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-end',
  },
  setsStepperBox: {
    width: 112,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    marginBottom: 4,
  },
  miniStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 6,
    height: 40,
  },
  miniStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniStepVal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  restChipsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  restChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
  },
  restChipActive: {
    backgroundColor: COLORS.workout,
    borderColor: COLORS.workout,
  },
  restChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  restChipTextActive: {
    color: COLORS.white,
  },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.workout,
    paddingVertical: 11,
    borderRadius: 11,
  },
  addExerciseBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.white,
  },
});
