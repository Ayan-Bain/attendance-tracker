import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import {
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  MONTH_NAMES,
  parseISODate,
  WEEKDAY_SHORT,
} from '@/utils/date';

interface DatePickerFieldProps {
  label: string;
  value: string | null;
  placeholder?: string;
  onChange: (date: string | null) => void;
}

export function DatePickerField({
  label,
  value,
  placeholder = 'Select date (optional)',
  onChange,
}: DatePickerFieldProps) {
  const { colors } = useTheme();
  const initial = value ? parseISODate(value) : new Date();
  const [visible, setVisible] = useState(false);
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth());

  const cells = useMemo(() => {
    const firstDay = getFirstWeekdayOfMonth(year, month);
    const total = getDaysInMonth(year, month);
    const list: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < firstDay; i++) list.push(null);
    for (let d = 1; d <= total; d++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      list.push({ day: d, iso: `${year}-${mStr}-${dStr}` });
    }
    return list;
  }, [year, month]);

  const goPrev = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.label, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Pressable
        onPress={() => setVisible(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <Text
          style={{
            color: value ? colors.text : colors.textMuted,
            fontSize: 15,
          }}
        >
          {value ?? placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={colors.primary} />
      </Pressable>

      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.overlay}>
          <Card style={styles.modalCard}>
            <View style={styles.monthHeader}>
              <Pressable onPress={goPrev} style={styles.navBtn}>
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Text style={[typography.h3, { color: colors.text }]}>
                {MONTH_NAMES[month]} {year}
              </Text>
              <Pressable onPress={goNext} style={styles.navBtn}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAY_SHORT.map((w) => (
                <Text
                  key={w}
                  style={[styles.weekLabel, { color: colors.textMuted }]}
                >
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`e_${idx}`} style={styles.cell} />;
                }
                const selected = cell.iso === value;
                return (
                  <Pressable
                    key={cell.iso}
                    onPress={() => {
                      onChange(cell.iso);
                      setVisible(false);
                    }}
                    style={[
                      styles.cell,
                      selected && {
                        backgroundColor: colors.primary,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected ? colors.primaryText : colors.text,
                        fontWeight: selected ? '700' : '500',
                        fontSize: 13,
                      }}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                title="Clear"
                variant="outline"
                onPress={() => {
                  onChange(null);
                  setVisible(false);
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setVisible(false)}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    gap: spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  navBtn: {
    padding: spacing.xs,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
});
