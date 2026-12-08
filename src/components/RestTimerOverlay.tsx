import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, SHADOW } from '@/constants/theme';
import { useTasks } from '@/context/TaskContext';
import { formatSeconds } from '@/utils/date';

export function RestTimerOverlay() {
  const {
    restTimer,
    pauseRestTimer,
    resumeRestTimer,
    adjustRestTimer,
    stopRestTimer,
  } = useTasks();

  if (!restTimer.isActive) return null;

  const isDone = restTimer.remainingSeconds <= 0;
  const progress =
    restTimer.totalSeconds > 0
      ? Math.max(
          0,
          Math.min(1, restTimer.remainingSeconds / restTimer.totalSeconds)
        )
      : 0;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={[styles.banner, isDone && styles.bannerDone]}>
        <View style={styles.topRow}>
          <View style={styles.labelGroup}>
            <View
              style={[
                styles.iconBadge,
                isDone ? styles.iconBadgeDone : styles.iconBadgeActive,
              ]}
            >
              <Ionicons
                name={isDone ? 'checkmark-done' : 'timer'}
                size={18}
                color={COLORS.white}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>
                {isDone
                  ? 'REST COMPLETE!'
                  : restTimer.isPaused
                    ? 'REST PAUSED'
                    : 'REST TIMER'}
              </Text>
              <Text style={styles.label} numberOfLines={1}>
                {restTimer.label}
              </Text>
            </View>
          </View>

          <Text style={[styles.countdown, isDone && styles.countdownDone]}>
            {formatSeconds(restTimer.remainingSeconds)}
          </Text>
        </View>

        {/* Progress track */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${(isDone ? 1 : progress) * 100}%`,
                backgroundColor: isDone ? COLORS.success : COLORS.workout,
              },
            ]}
          />
        </View>

        {/* Controls */}
        <View style={styles.controlsRow}>
          {!isDone ? (
            <>
              <Pressable
                onPress={() => adjustRestTimer(-15)}
                style={styles.pillBtn}
              >
                <Text style={styles.pillBtnText}>-15s</Text>
              </Pressable>

              <Pressable
                onPress={restTimer.isPaused ? resumeRestTimer : pauseRestTimer}
                style={[styles.pillBtn, styles.primaryPillBtn]}
              >
                <Ionicons
                  name={restTimer.isPaused ? 'play' : 'pause'}
                  size={14}
                  color={COLORS.white}
                />
                <Text style={styles.primaryPillBtnText}>
                  {restTimer.isPaused ? 'Resume' : 'Pause'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => adjustRestTimer(15)}
                style={styles.pillBtn}
              >
                <Text style={styles.pillBtnText}>+15s</Text>
              </Pressable>
            </>
          ) : null}

          <Pressable
            onPress={stopRestTimer}
            style={[styles.pillBtn, isDone && styles.doneDismissBtn]}
          >
            <Text
              style={[
                styles.pillBtnText,
                isDone && { color: COLORS.white, fontWeight: '800' },
              ]}
            >
              {isDone ? 'Start Next Set' : 'Skip'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 92,
    zIndex: 50,
  },
  banner: {
    backgroundColor: '#1E1B4B',
    borderRadius: 18,
    padding: 14,
    gap: 10,
    ...SHADOW.elevated,
    shadowColor: '#1E1B4B',
  },
  bannerDone: {
    backgroundColor: '#14532D',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeActive: {
    backgroundColor: COLORS.workout,
  },
  iconBadgeDone: {
    backgroundColor: COLORS.success,
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#C7D2FE',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
    marginTop: 1,
  },
  countdown: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.white,
    fontVariant: ['tabular-nums'],
  },
  countdownDone: {
    color: '#86EFAC',
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  primaryPillBtn: {
    backgroundColor: COLORS.workout,
  },
  doneDismissBtn: {
    backgroundColor: COLORS.success,
    flex: 1,
    justifyContent: 'center',
  },
  pillBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  primaryPillBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
});
