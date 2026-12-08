import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  getAlarmToneOption,
  getVibrationOption,
} from '@/constants/alarmOptions';
import { CATEGORY_META, COLORS } from '@/constants/theme';
import { useTasks } from '@/context/TaskContext';
import { formatTime12h, getTodayKey } from '@/utils/date';

export function AlarmRingingModal() {
  const {
    ringingTask,
    dismissRingingAlarm,
    snoozeRingingAlarm,
    toggleTaskDone,
  } = useTasks();

  if (!ringingTask) return null;

  const meta = CATEGORY_META[ringingTask.category];

  return (
    <Modal
      visible={Boolean(ringingTask)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => dismissRingingAlarm(true)}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.pulseCircle}>
            <Ionicons name="alarm" size={44} color={COLORS.white} />
          </View>

          <Text style={styles.timeText}>
            {formatTime12h(ringingTask.time ?? '06:30')}
          </Text>

          <View style={[styles.catBadge, { backgroundColor: meta.bg }]}>
            <Ionicons
              name={meta.icon as keyof typeof Ionicons.glyphMap}
              size={14}
              color={meta.color}
            />
            <Text style={[styles.catText, { color: meta.color }]}>
              {meta.label} • {getAlarmToneOption(ringingTask.alarmTone).label} •{' '}
              {getVibrationOption(ringingTask.alarmVibration).label} vibe
            </Text>
          </View>

          <Text style={styles.title}>{ringingTask.title}</Text>

          {ringingTask.notes ? (
            <Text style={styles.notes}>{ringingTask.notes}</Text>
          ) : null}

          {ringingTask.checklist.length > 0 ? (
            <View style={styles.previewCard}>
              <Text style={styles.previewHeading}>Checklist Ready:</Text>
              {ringingTask.checklist.slice(0, 3).map((item) => (
                <View key={item.id} style={styles.previewRow}>
                  <Ionicons
                    name="ellipse"
                    size={6}
                    color={COLORS.primary}
                  />
                  <Text style={styles.previewItem} numberOfLines={1}>
                    {item.text}
                  </Text>
                </View>
              ))}
              {ringingTask.checklist.length > 3 ? (
                <Text style={styles.moreText}>
                  +{ringingTask.checklist.length - 3} more items
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.buttons}>
            <Pressable
              onPress={() => {
                const id = ringingTask.id;
                dismissRingingAlarm(true);
                router.push({ pathname: '/task/[id]', params: { id } });
              }}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { opacity: 0.9 },
              ]}
            >
              <Ionicons name="play-circle" size={20} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>Start & Open Task</Text>
            </Pressable>

            <View style={styles.secondaryRow}>
              <Pressable
                onPress={() => void snoozeRingingAlarm(5)}
                style={styles.snoozeBtn}
              >
                <Ionicons
                  name="time-outline"
                  size={18}
                  color={COLORS.ink}
                />
                <Text style={styles.snoozeBtnText}>Snooze 5 min</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  toggleTaskDone(ringingTask.id, getTodayKey());
                  dismissRingingAlarm(false);
                }}
                style={styles.doneBtn}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={COLORS.success}
                />
                <Text style={styles.doneBtnText}>Mark Done</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => dismissRingingAlarm(true)}
              style={styles.dismissLink}
            >
              <Text style={styles.dismissLinkText}>Dismiss & Highlight in List</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 24, 27, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  pulseCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.ink,
    textAlign: 'center',
  },
  notes: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  previewCard: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewItem: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    fontWeight: '500',
  },
  moreText: {
    fontSize: 12,
    color: COLORS.inkMuted,
    marginLeft: 14,
  },
  buttons: {
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 16,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.white,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  snoozeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 13,
    borderRadius: 14,
  },
  snoozeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  doneBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.successSoft,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.success,
  },
  dismissLink: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  dismissLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
});
