import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/constants/theme';
import { formatTime12h, pad2, parseTime24 } from '@/utils/date';
import { triggerLightHaptic } from '@/utils/haptics';

const QUICK_TIMES = ['06:00:00', '06:30:00', '07:00:00', '08:00:00', '12:00:00', '17:30:00', '21:30:00'];

interface TimePickerRowProps {
  value: string | undefined;
  onChange: (next: string | undefined) => void;
}

export function TimePickerRow({ value, onChange }: TimePickerRowProps) {
  const parsed = parseTime24(value) ?? { hour: 6, minute: 30, second: 0 };
  const isPm = parsed.hour >= 12;
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;

  const updateParts = (
    nextHour24: number,
    nextMinute: number,
    nextSecond: number
  ) => {
    triggerLightHaptic();
    const h = ((nextHour24 % 24) + 24) % 24;
    const m = ((nextMinute % 60) + 60) % 60;
    const s = ((nextSecond % 60) + 60) % 60;
    onChange(`${pad2(h)}:${pad2(m)}:${pad2(s)}`);
  };

  const stepHour = (delta: number) => {
    updateParts(parsed.hour + delta, parsed.minute, parsed.second);
  };

  const stepMinute = (delta: number) => {
    updateParts(parsed.hour, parsed.minute + delta, parsed.second);
  };

  const stepSecond = (delta: number) => {
    updateParts(parsed.hour, parsed.minute, parsed.second + delta);
  };

  const toggleAmPm = () => {
    updateParts(
      isPm ? parsed.hour - 12 : parsed.hour + 12,
      parsed.minute,
      parsed.second
    );
  };

  const setOffsetFromNow = (offsetSeconds: number) => {
    const target = new Date(Date.now() + offsetSeconds * 1000);
    updateParts(target.getHours(), target.getMinutes(), target.getSeconds());
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Time (Hr : Min : Sec)</Text>
        {value ? (
          <Pressable onPress={() => onChange(undefined)}>
            <Text style={styles.clearLink}>Clear time</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => onChange('06:30:00')}>
            <Text style={styles.addLink}>+ Set specific time</Text>
          </Pressable>
        )}
      </View>

      {value ? (
        <>
          <View style={styles.stepperCard}>
            {/* Hour */}
            <View style={styles.spinnerCol}>
              <Text style={styles.colCaption}>HR</Text>
              <Pressable onPress={() => stepHour(1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-up" size={18} color={COLORS.ink} />
              </Pressable>
              <Text style={styles.bigDigit}>{pad2(hour12)}</Text>
              <Pressable onPress={() => stepHour(-1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-down" size={18} color={COLORS.ink} />
              </Pressable>
            </View>

            <Text style={styles.colon}>:</Text>

            {/* Minute */}
            <View style={styles.spinnerCol}>
              <Text style={styles.colCaption}>MIN</Text>
              <Pressable onPress={() => stepMinute(1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-up" size={18} color={COLORS.ink} />
              </Pressable>
              <Text style={styles.bigDigit}>{pad2(parsed.minute)}</Text>
              <Pressable onPress={() => stepMinute(-1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-down" size={18} color={COLORS.ink} />
              </Pressable>
            </View>

            <Text style={styles.colon}>:</Text>

            {/* Second */}
            <View style={styles.spinnerCol}>
              <Text style={styles.colCaption}>SEC</Text>
              <Pressable onPress={() => stepSecond(1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-up" size={18} color={COLORS.ink} />
              </Pressable>
              <Text style={[styles.bigDigit, styles.secDigit]}>
                {pad2(parsed.second)}
              </Text>
              <Pressable onPress={() => stepSecond(-1)} style={styles.arrowBtn}>
                <Ionicons name="chevron-down" size={18} color={COLORS.ink} />
              </Pressable>
            </View>

            {/* AM / PM */}
            <Pressable onPress={toggleAmPm} style={styles.ampmBtn}>
              <Text style={styles.ampmText}>{isPm ? 'PM' : 'AM'}</Text>
            </Pressable>
          </View>

          {/* Quick seconds & quick-test shortcuts */}
          <View style={styles.quickSecRow}>
            <Pressable
              onPress={() => updateParts(parsed.hour, parsed.minute, 0)}
              style={styles.quickSecChip}
            >
              <Text style={styles.quickSecText}>:00 sec</Text>
            </Pressable>
            <Pressable
              onPress={() => stepSecond(10)}
              style={styles.quickSecChip}
            >
              <Text style={styles.quickSecText}>+10s</Text>
            </Pressable>
            <Pressable
              onPress={() => setOffsetFromNow(20)}
              style={[styles.quickSecChip, styles.quickNowChip]}
            >
              <Ionicons name="flash-outline" size={12} color={COLORS.primary} />
              <Text style={[styles.quickSecText, { color: COLORS.primary }]}>
                In 20s
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setOffsetFromNow(60)}
              style={[styles.quickSecChip, styles.quickNowChip]}
            >
              <Ionicons name="flash-outline" size={12} color={COLORS.primary} />
              <Text style={[styles.quickSecText, { color: COLORS.primary }]}>
                In 1m
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetsRow}
          >
            {QUICK_TIMES.map((t) => {
              const active =
                value === t ||
                (value.length === 5 && `${value}:00` === t);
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
    backgroundColor: COLORS.background,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  spinnerCol: {
    alignItems: 'center',
    gap: 4,
  },
  colCaption: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.inkMuted,
    letterSpacing: 0.6,
  },
  arrowBtn: {
    width: 42,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigDigit: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
    minWidth: 42,
    textAlign: 'center',
  },
  secDigit: {
    color: COLORS.primary,
  },
  colon: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.inkMuted,
    marginTop: 14,
  },
  ampmBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    marginLeft: 4,
    marginTop: 14,
  },
  ampmText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  quickSecRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  quickSecChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceMuted,
  },
  quickNowChip: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  quickSecText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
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
