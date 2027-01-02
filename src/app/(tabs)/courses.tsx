import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import {
  CustomAlertModal,
  type CustomAlertButton,
} from '@/components/CustomAlertModal';
import { DatePickerField } from '@/components/DatePickerField';
import { EmptyState } from '@/components/EmptyState';
import { LoadingModal } from '@/components/LoadingModal';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SlotEditorModal } from '@/components/SlotEditorModal';
import { WeeklyTimetableGrid } from '@/components/WeeklyTimetableGrid';
import { WheelTimePicker } from '@/components/WheelTimePicker';
import { SLOT_NAMES } from '@/constants/timetableSlots';
import { useAcademicStore } from '@/store/useAcademicStore';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import { toISODate, WEEKDAY_SHORT } from '@/utils/date';
import { getSubjectSlotNames } from '@/utils/schedule';

export default function CoursesScreen() {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const {
    courseSets,
    activeCourseSet,
    subjects,
    timetableRules,
    addCourseSet,
    switchCourseSet,
    updateCourseSetDuration,
    addSubject,
    updateSubject,
    removeSubject,
    addTimetableRule,
    slotDefinitions,
  } = useAcademicStore();

  const [csModalVisible, setCsModalVisible] = useState(false);
  const [csName, setCsName] = useState('');
  const [csYear, setCsYear] = useState('2026-2027');
  const [csStart, setCsStart] = useState(toISODate(new Date()));
  const [csEnd, setCsEnd] = useState('2027-05-31');

  const [editDurModalVisible, setEditDurModalVisible] = useState(false);
  const [editDurStart, setEditDurStart] = useState('');
  const [editDurEnd, setEditDurEnd] = useState('');
  const [slotEditorVisible, setSlotEditorVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    buttons?: CustomAlertButton[];
  }>({ visible: false, title: '', message: '' });

  const showAlert = (
    title: string,
    message: string,
    buttons?: CustomAlertButton[]
  ) => {
    setAlertState({ visible: true, title, message, buttons });
  };

  const [subjModalVisible, setSubjModalVisible] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjReq, setSubjReq] = useState('75');
  const [subjSlot, setSubjSlot] = useState<string>('');
  const [subjLocation, setSubjLocation] = useState('');
  const [subjEndDate, setSubjEndDate] = useState<string | null>(null);

  const [ttModalVisible, setTtModalVisible] = useState(false);
  const [ttSubjectId, setTtSubjectId] = useState('');
  const [ttWeekday, setTtWeekday] = useState(1);
  const [ttStart, setTtStart] = useState('09:00');
  const [ttEnd, setTtEnd] = useState('10:00');
  const [ttLocation, setTtLocation] = useState('');

  const todayIso = toISODate(new Date());
  const isExpired = activeCourseSet ? todayIso > activeCourseSet.endDate : false;

  const handleCreateCourseSet = async () => {
    if (!csName.trim() || !csYear.trim() || !csStart.trim() || !csEnd.trim()) {
      showAlert('Missing Fields', 'Please fill in all semester fields.');
      return;
    }
    setIsProcessing(true);
    try {
      await addCourseSet(db, {
        name: csName,
        academicYear: csYear,
        startDate: csStart,
        endDate: csEnd,
        setActive: true,
      });
      setCsName('');
      setCsModalVisible(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const openEditDuration = () => {
    if (!activeCourseSet) return;
    setEditDurStart(activeCourseSet.startDate);
    setEditDurEnd(activeCourseSet.endDate);
    setEditDurModalVisible(true);
  };

  const handleSaveDuration = async () => {
    if (!activeCourseSet) return;
    if (!editDurStart.trim() || !editDurEnd.trim()) {
      showAlert('Missing Dates', 'Please select both start and end dates.');
      return;
    }
    if (editDurStart > editDurEnd) {
      showAlert('Invalid Range', 'Start date must be before end date.');
      return;
    }
    setIsProcessing(true);
    try {
      await updateCourseSetDuration(db, activeCourseSet.id, editDurStart, editDurEnd);
      setEditDurModalVisible(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const openEditSubject = (subj: (typeof subjects)[number], currentSlot: string) => {
    setEditingSubjectId(subj.id);
    setSubjName(subj.name);
    setSubjCode(subj.code);
    setSubjReq(String(subj.requiredAttendancePct));
    setSubjSlot(currentSlot);
    setSubjLocation('');
    setSubjEndDate(subj.endDate);
    setSubjModalVisible(true);
  };

  const handleCreateSubject = async () => {
    if (!subjName.trim() || !subjCode.trim()) {
      showAlert('Missing Fields', 'Please enter subject name and code.');
      return;
    }
    const req = Number(subjReq);
    if (Number.isNaN(req) || req < 0 || req > 100) {
      showAlert('Invalid Requirement', 'Enter a percentage between 0 and 100.');
      return;
    }
    setIsProcessing(true);
    try {
      if (editingSubjectId) {
        await updateSubject(db, editingSubjectId, {
          name: subjName,
          code: subjCode,
          requiredAttendancePct: req,
          slotName: subjSlot,
          endDate: subjEndDate,
        });
      } else {
        await addSubject(db, {
          name: subjName,
          code: subjCode,
          requiredAttendancePct: req,
          slotName: subjSlot || undefined,
          location: subjLocation || undefined,
          endDate: subjEndDate,
        });
      }
      setEditingSubjectId(null);
      setSubjName('');
      setSubjCode('');
      setSubjReq('75');
      setSubjSlot('');
      setSubjLocation('');
      setSubjEndDate(null);
      setSubjModalVisible(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateTimetable = async () => {
    const targetSubj = ttSubjectId || subjects[0]?.id;
    if (!targetSubj) {
      showAlert('No Subject', 'Add a subject first.');
      return;
    }
    if (!ttStart.trim() || !ttEnd.trim()) {
      showAlert('Missing Time', 'Enter start and end times (e.g. 09:00).');
      return;
    }
    await addTimetableRule(db, {
      subjectId: targetSubj,
      weekday: ttWeekday,
      startTime: ttStart,
      endTime: ttEnd,
      location: ttLocation,
    });
    setTtLocation('');
    setTtModalVisible(false);
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      color: colors.text,
    },
  ];

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <Text style={[typography.h1, { color: colors.text }]}>Courses</Text>
        <Button
          title="+ Semester"
          variant="secondary"
          onPress={() => setCsModalVisible(true)}
          style={styles.smallBtn}
        />
      </View>

      {!activeCourseSet ? (
        <EmptyState
          icon="book-outline"
          title="No Course Set Yet"
          description="Create your first semester course set to add subjects and your weekly timetable."
          actionLabel="Create Course Set"
          onAction={() => setCsModalVisible(true)}
        />
      ) : (
        <>
          <Card>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  Active Semester
                </Text>
                <Text style={[typography.h2, { color: colors.text }]}>
                  {activeCourseSet.name}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {activeCourseSet.academicYear} · {activeCourseSet.startDate} to{' '}
                  {activeCourseSet.endDate}
                </Text>
              </View>
              <View style={{ alignItems: 'center', gap: spacing.xs }}>
                <Badge
                  label={isExpired ? 'Expired' : 'Active'}
                  variant={isExpired ? 'warning' : 'success'}
                />
                <Pressable onPress={openEditDuration}>
                  <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '600' }}>
                    Edit
                  </Text>
                </Pressable>
              </View>
            </View>

            {courseSets.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: spacing.md }}
                contentContainerStyle={{ gap: spacing.sm }}
              >
                {courseSets.map((cs) => (
                  <Pressable
                    key={cs.id}
                    onPress={() => void switchCourseSet(db, cs.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          cs.id === activeCourseSet.id
                            ? colors.primaryLight
                            : colors.surfaceElevated,
                        borderColor:
                          cs.id === activeCourseSet.id
                            ? colors.primary
                            : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          cs.id === activeCourseSet.id
                            ? colors.primary
                            : colors.textSecondary,
                        fontWeight: '600',
                        fontSize: 13,
                      }}
                    >
                      {cs.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
          </Card>

          <View style={styles.sectionHeader}>
            <Text style={[typography.h3, { color: colors.text }]}>
              Subjects ({subjects.length})
            </Text>
            <Button
              title="+ Add Subject"
              variant="secondary"
              onPress={() => setSubjModalVisible(true)}
              style={styles.smallBtn}
            />
          </View>

          {subjects.length === 0 ? (
            <Card>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                No subjects added yet. Tap &ldquo;+ Add Subject&rdquo; to begin.
              </Text>
            </Card>
          ) : (
            subjects.map((subj) => {
              const slotNames = getSubjectSlotNames(
                subj.id,
                timetableRules,
                slotDefinitions
              );
              return (
                <Card key={subj.id}>
                  <View style={styles.rowBetween}>
                    <Pressable
                      style={({ pressed }) => ({
                        flex: 1,
                        opacity: pressed ? 0.6 : 1,
                      })}
                      onPress={() => openEditSubject(subj, slotNames[0] ?? '')}
                    >
                      <Text style={[typography.h3, { color: colors.text }]}>
                        {subj.name}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        {subj.code} · Min {subj.requiredAttendancePct}%
                        {slotNames.length > 0 ? ` · Slot ${slotNames.join(', ')}` : ''}
                        {subj.endDate ? ` · Until ${subj.endDate}` : ''}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        showAlert('Delete Subject', `Remove ${subj.name}?`, [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: () => void removeSubject(db, subj.id),
                          },
                        ])
                      }
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color={colors.danger}
                      />
                    </Pressable>
                  </View>
                </Card>
              );
            })
          )}

          <View style={styles.sectionHeader}>
            <Text style={[typography.h3, { color: colors.text }]}>
              Weekly Timetable ({timetableRules.length})
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              <Button
                title="Edit Slots"
                variant="outline"
                onPress={() => setSlotEditorVisible(true)}
                style={styles.smallBtn}
              />
              <Button
                title="+ Add Class"
                variant="secondary"
                onPress={() => {
                  if (subjects.length === 0) {
                    showAlert('Add Subject First', 'Create a subject before adding timetable classes.');
                    return;
                  }
                  setTtSubjectId(subjects[0].id);
                  setTtModalVisible(true);
                }}
                style={styles.smallBtn}
              />
            </View>
          </View>

          <WeeklyTimetableGrid
            timetableRules={timetableRules}
            subjects={subjects}
          />

          {timetableRules.length === 0 ? (
            <Card>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                No weekly classes configured yet.
              </Text>
            </Card>
          ) : null}
        </>
      )}

      {/* Create Course Set Modal */}
      <Modal visible={csModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard}>
            <Text style={[typography.h2, { color: colors.text }]}>
              New Course Set
            </Text>
            <TextInput
              placeholder="Semester Name (e.g. Spring 2027)"
              placeholderTextColor={colors.textMuted}
              value={csName}
              onChangeText={setCsName}
              style={inputStyle}
            />
            <TextInput
              placeholder="Academic Year (e.g. 2026-2027)"
              placeholderTextColor={colors.textMuted}
              value={csYear}
              onChangeText={setCsYear}
              style={inputStyle}
            />
            <TextInput
              placeholder="Start Date (YYYY-MM-DD)"
              placeholderTextColor={colors.textMuted}
              value={csStart}
              onChangeText={setCsStart}
              style={inputStyle}
            />
            <TextInput
              placeholder="End Date (YYYY-MM-DD)"
              placeholderTextColor={colors.textMuted}
              value={csEnd}
              onChangeText={setCsEnd}
              style={inputStyle}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setCsModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save"
                onPress={() => void handleCreateCourseSet()}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Add Subject Modal */}
      <Modal
        visible={editDurModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditDurModalVisible(false)}
      >
        <View style={[styles.modalOverlay, { paddingHorizontal: spacing.sm }]}>
          <Card style={[styles.modalCard, { width: '100%', borderRadius: radius.lg }]}>
            <Text style={[typography.h2, { color: colors.text }]}>
              Edit Semester Duration
            </Text>
            <DatePickerField
              label="Start Date"
              value={editDurStart}
              onChange={(d) => setEditDurStart(d ?? '')}
            />
            <DatePickerField
              label="End Date"
              value={editDurEnd}
              onChange={(d) => setEditDurEnd(d ?? '')}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setEditDurModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save"
                onPress={() => void handleSaveDuration()}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      <SlotEditorModal
        visible={slotEditorVisible}
        onClose={() => setSlotEditorVisible(false)}
      />

      <Modal visible={subjModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard}>
            <Text style={[typography.h2, { color: colors.text }]}>
              Add Subject
            </Text>
            <TextInput
              placeholder="Subject Name (e.g. Data Structures)"
              placeholderTextColor={colors.textMuted}
              value={subjName}
              onChangeText={setSubjName}
              style={inputStyle}
            />
            <TextInput
              placeholder="Subject Code (e.g. CS201)"
              placeholderTextColor={colors.textMuted}
              value={subjCode}
              onChangeText={setSubjCode}
              style={inputStyle}
            />
            <TextInput
              placeholder="Required Attendance % (e.g. 75)"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={subjReq}
              onChangeText={setSubjReq}
              style={inputStyle}
            />
            <Text style={[typography.label, { color: colors.textSecondary }]}>
              Class Slot (Auto-adds Weekly Timetable)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                <Pressable
                  onPress={() => setSubjSlot('')}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        subjSlot === ''
                          ? colors.primaryLight
                          : colors.surfaceElevated,
                      borderColor:
                        subjSlot === '' ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: subjSlot === '' ? colors.primary : colors.text,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    None
                  </Text>
                </Pressable>
                {SLOT_NAMES.map((slot) => (
                  <Pressable
                    key={slot}
                    onPress={() => setSubjSlot(slot)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          subjSlot === slot
                            ? colors.primaryLight
                            : colors.surfaceElevated,
                        borderColor:
                          subjSlot === slot ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: subjSlot === slot ? colors.primary : colors.text,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {slot}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            {subjSlot ? (
              <TextInput
                placeholder="Classroom / Location (optional)"
                placeholderTextColor={colors.textMuted}
                value={subjLocation}
                onChangeText={setSubjLocation}
                style={inputStyle}
              />
            ) : null}
            <DatePickerField
              label="Course Up To Date (Optional, for half courses)"
              value={subjEndDate}
              placeholder="Full semester (tap to pick date)"
              onChange={setSubjEndDate}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setSubjModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={editingSubjectId ? 'Save Changes' : 'Add'}
                onPress={() => void handleCreateSubject()}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Add Timetable Rule Modal */}
      <Modal visible={ttModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard}>
            <Text style={[typography.h2, { color: colors.text }]}>
              Add Weekly Class
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                {subjects.map((s) => (
                  <Pressable
                    key={s.id}
                    onPress={() => setTtSubjectId(s.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          ttSubjectId === s.id
                            ? colors.primaryLight
                            : colors.surfaceElevated,
                        borderColor:
                          ttSubjectId === s.id ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          ttSubjectId === s.id ? colors.primary : colors.text,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {s.code}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                {WEEKDAY_SHORT.map((day, idx) => (
                  <Pressable
                    key={day}
                    onPress={() => setTtWeekday(idx)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          ttWeekday === idx
                            ? colors.primaryLight
                            : colors.surfaceElevated,
                        borderColor:
                          ttWeekday === idx ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: ttWeekday === idx ? colors.primary : colors.text,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {day}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <WheelTimePicker
                  label="Start"
                  value={ttStart}
                  onChange={setTtStart}
                />
              </View>
              <View style={{ flex: 1 }}>
                <WheelTimePicker
                  label="End"
                  value={ttEnd}
                  onChange={setTtEnd}
                />
              </View>
            </View>
            <TextInput
              placeholder="Location (optional, e.g. Room 302)"
              placeholderTextColor={colors.textMuted}
              value={ttLocation}
              onChangeText={setTtLocation}
              style={inputStyle}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setTtModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save"
                onPress={() => void handleCreateTimetable()}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
      <LoadingModal visible={isProcessing} />
      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        buttons={alertState.buttons}
        onDismiss={() => setAlertState((prev) => ({ ...prev, visible: false }))}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  smallBtn: {
    minHeight: 36,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    gap: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
