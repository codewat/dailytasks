import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { formatTime12h, pad2, parseTime24 } from '@/utils/date';

const QUICK_TIMES = ['06:00', '06:30', '07:00', '08:00', '12:00', '17:30', '21:30'];

interface TimePickerRowProps {
  value: string | undefined;
  onChange: (next: string | undefined) => void;
}

export function TimePickerRow({ value, onChange }: TimePickerRowProps) {
  const parsed = parseTime24(value) ?? { hour: 6, minute: 30 };
  const isPm = parsed.hour >= 12;
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;

  const updateParts = (nextHour24: number, nextMinute: number) => {
    const h = ((nextHour24 % 24) + 24) % 24;
    const m = ((nextMinute % 60) + 60) % 60;
    onChange(`${pad2(h)}:${pad2(m)}`);
  };

  const stepHour = (delta: number) => {
    updateParts(parsed.hour + delta, parsed.minute);
  };

  const stepMinute = (delta: number) => {
    updateParts(parsed.hour, parsed.minute + delta);
  };

  const toggleAmPm = () => {
    updateParts(isPm ? parsed.hour - 12 : parsed.hour + 12, parsed.minute);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Time</Text>
        {value ? (
          <Pressable onPress={() => onChange(undefined)}>
            <Text style={styles.clearLink}>Clear time</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => onChange('06:30')}>
            <Text style={styles.addLink}>+ Set specific time</Text>
          </Pressable>
        )}
      </View>

      {value ? (
        <>
          <View style={styles.stepperCard}>
            {/* Hour */}
            <View style={styles.spinnerCol}>
              <Pressable onPress={() => stepHour(1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-up" size={20} color={COLORS.ink} />
              </Pressable>
              <Text style={styles.bigDigit}>{pad2(hour12)}</Text>
              <Pressable onPress={() => stepHour(-1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-down" size={20} color={COLORS.ink} />
              </Pressable>
            </View>

            <Text style={styles.colon}>:</Text>

            {/* Minute */}
            <View style={styles.spinnerCol}>
              <Pressable onPress={() => stepMinute(5)} style={styles.arrowBtn}>
                <Ionicons name="chevron-up" size={20} color={COLORS.ink} />
              </Pressable>
              <Text style={styles.bigDigit}>{pad2(parsed.minute)}</Text>
              <Pressable onPress={() => stepMinute(-5)} style={styles.arrowBtn}>
                <Ionicons name="chevron-down" size={20} color={COLORS.ink} />
              </Pressable>
            </View>

            {/* AM / PM */}
            <Pressable onPress={toggleAmPm} style={styles.ampmBtn}>
              <Text style={styles.ampmText}>{isPm ? 'PM' : 'AM'}</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetsRow}
          >
            {QUICK_TIMES.map((t) => {
              const active = value === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => onChange(t)}
                  style={[styles.presetChip, active && styles.presetChipActive]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      active && styles.presetTextActive,
                    ]}
                  >
                    {formatTime12h(t)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      ) : (
        <View style={styles.anytimeBox}>
          <Ionicons name="time-outline" size={16} color={COLORS.inkMuted} />
          <Text style={styles.anytimeText}>
            Anytime (no specific clock time set)
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  clearLink: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
  },
  addLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  stepperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  spinnerCol: {
    alignItems: 'center',
    gap: 4,
  },
  arrowBtn: {
    width: 44,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigDigit: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
    minWidth: 48,
    textAlign: 'center',
  },
  colon: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.inkMuted,
  },
  ampmBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    marginLeft: 6,
  },
  ampmText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  presetsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  presetTextActive: {
    color: COLORS.white,
  },
  anytimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  anytimeText: {
    fontSize: 14,
    color: COLORS.inkMuted,
  },
});
