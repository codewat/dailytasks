import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_META, COLORS, SHADOW } from '@/constants/theme';
import type { DailyTask } from '@/types/task';
import { formatTime12h, getScheduleSummary } from '@/utils/date';

interface TaskCardProps {
  task: DailyTask;
  isHighlighted: boolean;
  isCompleted: boolean;
  completedChecklistIds: string[];
  completedWorkoutSets: Record<string, number[]>;
  onHighlight: () => void;
  onToggleDone: () => void;
  onToggleChecklistItem: (itemId: string) => void;
  onOpenDetails: () => void;
  onEdit: () => void;
}

export function TaskCard({
  task,
  isHighlighted,
  isCompleted,
  completedChecklistIds,
  completedWorkoutSets,
  onHighlight,
  onToggleDone,
  onToggleChecklistItem,
  onOpenDetails,
  onEdit,
}: TaskCardProps) {
  const meta = CATEGORY_META[task.category];
  const totalChecklist = task.checklist.length;
  const doneChecklist = completedChecklistIds.length;

  const totalSets = task.workoutExercises.reduce((acc, ex) => acc + ex.sets, 0);
  const doneSets = task.workoutExercises.reduce(
    (acc, ex) => acc + (completedWorkoutSets[ex.id]?.length ?? 0),
    0
  );

  const hasDetails =
    totalChecklist > 0 ||
    task.workoutExercises.length > 0 ||
    task.notes.trim().length > 0;

  return (
    <Pressable
      onPress={onHighlight}
      style={({ pressed }) => [
        styles.card,
        isHighlighted && styles.cardHighlighted,
        isCompleted && !isHighlighted && styles.cardCompleted,
        pressed && styles.cardPressed,
      ]}
    >
      {/* Top Row: Quick Check + Time/Title + Chevron */}
      <View style={styles.topRow}>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onToggleDone();
          }}
          hitSlop={10}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isCompleted }}
          style={[
            styles.checkbox,
            isCompleted && styles.checkboxDone,
            isHighlighted && !isCompleted && styles.checkboxHighlighted,
          ]}
        >
          {isCompleted && (
            <Ionicons name="checkmark" size={16} color={COLORS.white} />
          )}
        </Pressable>

        <View style={styles.mainContent}>
          {/* Meta line: time, alarm icon, category, repeat */}
          <View style={styles.metaRow}>
            {task.time ? (
              <View
                style={[
                  styles.timeBadge,
                  task.alarmEnabled && styles.timeBadgeAlarm,
                ]}
              >
                <Ionicons
                  name={task.alarmEnabled ? 'alarm' : 'time-outline'}
                  size={12}
                  color={task.alarmEnabled ? COLORS.primary : COLORS.inkSecondary}
                />
                <Text
                  style={[
                    styles.timeText,
                    task.alarmEnabled && styles.timeTextAlarm,
                  ]}
                >
                  {formatTime12h(task.time)}
                </Text>
              </View>
            ) : null}

            <View style={[styles.categoryChip, { backgroundColor: meta.bg }]}>
              <Ionicons
                name={meta.icon as keyof typeof Ionicons.glyphMap}
                size={11}
                color={meta.color}
              />
              <Text style={[styles.categoryText, { color: meta.color }]}>
                {meta.label}
              </Text>
            </View>

            {isHighlighted && !isCompleted ? (
              <View style={styles.focusedBadge}>
                <Text style={styles.focusedBadgeText}>ACTIVE</Text>
              </View>
            ) : null}
          </View>

          {/* Title */}
          <Text
            style={[styles.title, isCompleted && styles.titleCompleted]}
            numberOfLines={2}
          >
            {task.title}
          </Text>

          {/* Sub-info pills */}
          <View style={styles.subInfoRow}>
            <Text style={styles.scheduleText}>{getScheduleSummary(task)}</Text>

            {totalChecklist > 0 ? (
              <View style={styles.countPill}>
                <Ionicons
                  name="list-outline"
                  size={12}
                  color={COLORS.inkSecondary}
                />
                <Text style={styles.countPillText}>
                  {doneChecklist}/{totalChecklist} items
                </Text>
              </View>
            ) : null}

            {totalSets > 0 ? (
              <View style={[styles.countPill, styles.workoutPill]}>
                <Ionicons
                  name="barbell-outline"
                  size={12}
                  color={COLORS.workout}
                />
                <Text style={[styles.countPillText, { color: COLORS.workout }]}>
                  {doneSets}/{totalSets} sets
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onOpenDetails();
          }}
          hitSlop={10}
          style={styles.detailIconBtn}
        >
          <Ionicons
            name="chevron-forward"
            size={20}
            color={isHighlighted ? COLORS.primary : COLORS.inkMuted}
          />
        </Pressable>
      </View>

      {/* Expanded Highlight Area: Inline checklist preview + Done & Details buttons */}
      {isHighlighted ? (
        <View style={styles.expandedSection}>
          {task.notes.trim().length > 0 ? (
            <Text style={styles.notesPreview} numberOfLines={2}>
              {task.notes}
            </Text>
          ) : null}

          {task.checklist.length > 0 ? (
            <View style={styles.inlineChecklist}>
              {task.checklist.slice(0, 4).map((item) => {
                const checked = completedChecklistIds.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    onPress={(e) => {
                      e.stopPropagation();
                      onToggleChecklistItem(item.id);
                    }}
                    style={styles.inlineChecklistRow}
                  >
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={18}
                      color={checked ? COLORS.success : COLORS.primary}
                    />
                    <Text
                      style={[
                        styles.inlineChecklistText,
                        checked && styles.inlineChecklistTextDone,
                      ]}
                      numberOfLines={1}
                    >
                      {item.text}
                    </Text>
                  </Pressable>
                );
              })}
              {task.checklist.length > 4 ? (
                <Text style={styles.moreItemsText}>
                  +{task.checklist.length - 4} more in details…
                </Text>
              ) : null}
            </View>
          ) : null}

          {task.workoutExercises.length > 0 ? (
            <View style={styles.workoutPreviewBox}>
              <Ionicons name="fitness-outline" size={16} color={COLORS.workout} />
              <Text style={styles.workoutPreviewText} numberOfLines={1}>
                {task.workoutExercises
                  .map((ex) => `${ex.name} (${ex.sets}×${ex.reps})`)
                  .join(' • ')}
              </Text>
            </View>
          ) : null}

          <View style={styles.actionRow}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onToggleDone();
              }}
              style={({ pressed }) => [
                styles.doneButton,
                isCompleted && styles.undoButton,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name={isCompleted ? 'refresh' : 'checkmark-circle'}
                size={18}
                color={isCompleted ? COLORS.inkSecondary : COLORS.white}
              />
              <Text
                style={[
                  styles.doneButtonText,
                  isCompleted && styles.undoButtonText,
                ]}
              >
                {isCompleted ? 'Mark Undone' : 'Done'}
              </Text>
            </Pressable>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onOpenDetails();
              }}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Ionicons
                name={
                  task.workoutExercises.length > 0
                    ? 'timer-outline'
                    : 'document-text-outline'
                }
                size={16}
                color={COLORS.ink}
              />
              <Text style={styles.secondaryBtnText}>
                {task.workoutExercises.length > 0
                  ? 'Workout & Timer'
                  : hasDetails
                    ? 'View Details'
                    : 'Add Details'}
              </Text>
            </Pressable>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              hitSlop={6}
              style={({ pressed }) => [
                styles.editIconBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Ionicons name="create-outline" size={18} color={COLORS.inkSecondary} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  cardHighlighted: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
    ...SHADOW.elevated,
  },
  cardCompleted: {
    backgroundColor: '#FAF9F6',
    borderColor: '#ECE9E1',
    opacity: 0.86,
  },
  cardPressed: {
    transform: [{ scale: 0.992 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: COLORS.surface,
  },
  checkboxHighlighted: {
    borderColor: COLORS.primary,
  },
  checkboxDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  mainContent: {
    flex: 1,
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  timeBadgeAlarm: {
    backgroundColor: '#FFE5DA',
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  timeTextAlarm: {
    color: COLORS.primaryDark,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  focusedBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  focusedBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 22,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  subInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  scheduleText: {
    fontSize: 12,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  workoutPill: {
    backgroundColor: COLORS.workoutSoft,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  detailIconBtn: {
    padding: 4,
    marginTop: 2,
  },
  expandedSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.primaryBorder,
    gap: 10,
  },
  notesPreview: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 19,
  },
  inlineChecklist: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inlineChecklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineChecklistText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    fontWeight: '500',
  },
  inlineChecklistTextDone: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  moreItemsText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '600',
    marginLeft: 26,
  },
  workoutPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.workoutSoft,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.workoutBorder,
  },
  workoutPreviewText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.workout,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  doneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.success,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    flex: 1,
  },
  undoButton: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  doneButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  undoButtonText: {
    color: COLORS.inkSecondary,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  secondaryBtnText: {
    color: COLORS.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  editIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
