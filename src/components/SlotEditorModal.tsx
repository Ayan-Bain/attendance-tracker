import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { WheelTimePicker } from '@/components/WheelTimePicker';
import { SLOT_NAMES, type SlotSession } from '@/constants/timetableSlots';
import { useAcademicStore } from '@/store/useAcademicStore';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import { WEEKDAY_SHORT } from '@/utils/date';

interface SlotEditorModalProps {
  visible: boolean;
  onClose: () => void;
}

export function SlotEditorModal({ visible, onClose }: SlotEditorModalProps) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const { slotDefinitions, updateSlotSessions, resetSlotsToDefault } =
    useAcademicStore();

  const [selectedSlot, setSelectedSlot] = useState<string>(SLOT_NAMES[0]);
  const [sessions, setSessions] = useState<SlotSession[]>(() =>
    (slotDefinitions[SLOT_NAMES[0]] ?? []).map((s) => ({ ...s }))
  );

  const handleSelectSlot = (name: string) => {
    setSelectedSlot(name);
    setSessions((slotDefinitions[name] ?? []).map((s) => ({ ...s })));
  };

  const handleUpdateSession = (
    idx: number,
    patch: Partial<SlotSession>
  ) => {
    setSessions((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleAddSession = () => {
    setSessions((prev) => [
      ...prev,
      { weekday: 1, startTime: '08:00', endTime: '08:55' },
    ]);
  };

  const handleRemoveSession = (idx: number) => {
    setSessions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    for (const s of sessions) {
      if (s.startTime >= s.endTime) {
        Alert.alert(
          'Invalid Time',
          'Start time must be earlier than end time for all sessions.'
        );
        return;
      }
    }
    await updateSlotSessions(db, selectedSlot, sessions);
    Alert.alert('Saved', `Slot ${selectedSlot} timings updated.`);
  };

  const handleReset = () => {
    Alert.alert(
      'Reset to Default',
      'Restore all weekly slot timings (A, B, C...) to their default schedule?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetSlotsToDefault(db);
            const defaults = useAcademicStore.getState().slotDefinitions[selectedSlot] ?? [];
            setSessions(defaults.map((s) => ({ ...s })));
            Alert.alert('Reset Complete', 'All slot timings restored to default.');
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[typography.h2, { color: colors.text }]}>
              Edit Weekly Slots
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {SLOT_NAMES.map((name) => {
              const active = name === selectedSlot;
              return (
                <Pressable
                  key={name}
                  onPress={() => handleSelectSlot(name)}
                  style={[
                    styles.slotChip,
                    {
                      backgroundColor: active
                        ? colors.primaryLight
                        : colors.surfaceElevated,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? colors.primary : colors.textSecondary,
                      fontWeight: '600',
                      fontSize: 13,
                    }}
                  >
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView style={styles.sessionsList} contentContainerStyle={{ gap: spacing.sm }}>
            {sessions.map((session, idx) => (
              <View
                key={`${selectedSlot}-${idx}`}
                style={[
                  styles.sessionBox,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.sessionHeader}>
                  <Text style={[typography.label, { color: colors.text }]}>
                    Session {idx + 1}
                  </Text>
                  <Pressable onPress={() => handleRemoveSession(idx)}>
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={colors.danger}
                    />
                  </Pressable>
                </View>

                <View style={styles.weekdayRow}>
                  {[1, 2, 3, 4, 5].map((wd) => {
                    const selected = session.weekday === wd;
                    return (
                      <Pressable
                        key={wd}
                        onPress={() =>
                          handleUpdateSession(idx, { weekday: wd })
                        }
                        style={[
                          styles.wdChip,
                          {
                            backgroundColor: selected
                              ? colors.primary
                              : colors.surface,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: selected ? '#fff' : colors.textSecondary,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {WEEKDAY_SHORT[wd]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.timeRow}>
                  <View style={{ flex: 1 }}>
                    <WheelTimePicker
                      label="Start"
                      value={session.startTime}
                      onChange={(t) =>
                        handleUpdateSession(idx, { startTime: t })
                      }
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <WheelTimePicker
                      label="End"
                      value={session.endTime}
                      onChange={(t) =>
                        handleUpdateSession(idx, { endTime: t })
                      }
                    />
                  </View>
                </View>
              </View>
            ))}

            <Button
              title="+ Add Session to Slot"
              variant="outline"
              onPress={handleAddSession}
            />
          </ScrollView>

          <View style={styles.actions}>
            <Button
              title="Reset to Default"
              variant="outline"
              onPress={handleReset}
              style={{ flex: 1 }}
            />
            <Button
              title="Save Slot"
              onPress={() => void handleSave()}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    maxHeight: '85%',
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  sessionsList: {
    maxHeight: 340,
  },
  sessionBox: {
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  wdChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
