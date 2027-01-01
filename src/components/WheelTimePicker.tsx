import React from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

const ITEM_HEIGHT = 36;
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, '0')
);

interface WheelTimePickerProps {
  label: string;
  value: string; // HH:MM
  onChange: (next: string) => void;
}

export function WheelTimePicker({
  label,
  value,
  onChange,
}: WheelTimePickerProps) {
  const { colors } = useTheme();
  const [hStr = '09', mStr = '00'] = value.split(':');

  const handleHourScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.max(
      0,
      Math.min(
        HOURS.length - 1,
        Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT)
      )
    );
    onChange(`${HOURS[idx]}:${mStr}`);
  };

  const handleMinuteScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.max(
      0,
      Math.min(
        MINUTES.length - 1,
        Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT)
      )
    );
    onChange(`${hStr}:${MINUTES[idx]}`);
  };

  const hIdx = Math.max(0, HOURS.indexOf(hStr));
  const mIdx = Math.max(0, MINUTES.indexOf(mStr));

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.label, { color: colors.textSecondary }]}>
        {label}: {value}
      </Text>
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          contentOffset={{ x: 0, y: hIdx * ITEM_HEIGHT }}
          onMomentumScrollEnd={handleHourScroll}
          style={styles.wheel}
          contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
        >
          {HOURS.map((h) => (
            <View key={h} style={styles.item}>
              <Text
                style={[
                  styles.itemText,
                  {
                    color: h === hStr ? colors.primary : colors.textSecondary,
                    fontWeight: h === hStr ? '700' : '400',
                  },
                ]}
              >
                {h}
              </Text>
            </View>
          ))}
        </ScrollView>

        <Text style={[styles.colon, { color: colors.text }]}>:</Text>

        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          contentOffset={{ x: 0, y: mIdx * ITEM_HEIGHT }}
          onMomentumScrollEnd={handleMinuteScroll}
          style={styles.wheel}
          contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
        >
          {MINUTES.map((m) => (
            <View key={m} style={styles.item}>
              <Text
                style={[
                  styles.itemText,
                  {
                    color: m === mStr ? colors.primary : colors.textSecondary,
                    fontWeight: m === mStr ? '700' : '400',
                  },
                ]}
              >
                {m}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: ITEM_HEIGHT * 3,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  wheel: {
    flex: 1,
    height: ITEM_HEIGHT * 3,
  },
  item: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    fontSize: 18,
  },
  colon: {
    fontSize: 20,
    fontWeight: '700',
  },
});
