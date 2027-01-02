import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PILL_WIDTH = Dimensions.get('window').width * 0.7;
const BLUE_PILL_COLOR = '#1877F2';

const TAB_CONFIG: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: 'Dashboard', icon: 'home-outline' },
  calendar: { label: 'Calendar', icon: 'calendar-outline' },
  attendance: { label: 'Attendance', icon: 'checkmark-circle-outline' },
  courses: { label: 'Courses', icon: 'book-outline' },
};

function TabItem({
  routeName,
  isFocused,
  onPress,
}: {
  routeName: string;
  isFocused: boolean;
  onPress: () => void;
}) {
  const animatedValue = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(animatedValue, {
      toValue: isFocused ? 1 : 0,
      useNativeDriver: false,
      friction: 8,
      tension: 40,
    }).start();
  }, [isFocused, animatedValue]);

  const translateY = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });

  const iconBg = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['transparent', '#FFFFFF'],
  });

  const cfg = TAB_CONFIG[routeName] ?? {
    label: routeName,
    icon: 'ellipse-outline' as const,
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={styles.tabItem}
    >
      <Animated.View
        style={[
          styles.iconContainer,
          {
            backgroundColor: iconBg,
            transform: [{ translateY }],
            elevation: isFocused ? 5 : 0,
            shadowOpacity: isFocused ? 0.25 : 0,
          },
        ]}
      >
        <Ionicons
          name={cfg.icon}
          size={25}
          color={isFocused ? BLUE_PILL_COLOR : '#FFFFFF'}
        />
      </Animated.View>
      <Text
        style={[
          styles.label,
          { opacity: isFocused ? 1 : 0.85, fontWeight: isFocused ? '700' : '500' },
        ]}
        numberOfLines={1}
      >
        {cfg.label}
      </Text>
    </TouchableOpacity>
  );
}

export function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const visibleRoutes = state.routes.filter((r) => r.name in TAB_CONFIG);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { bottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <View style={styles.pill}>
        {visibleRoutes.map((route) => {
          const isFocused =
            state.routes[state.index]?.key === route.key;

          const onPress = () => {
            const event = navigation?.emit?.({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event?.defaultPrevented) {
              if (navigation?.navigate) {
                navigation.navigate(route.name);
              } else {
                const target =
                  route.name === 'index' ? '/(tabs)' : `/(tabs)/${route.name}`;
                router.navigate(target as never);
              }
            }
          };

          return (
            <TabItem
              key={route.key}
              routeName={route.name}
              isFocused={isFocused}
              onPress={onPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
  },
  pill: {
    width: PILL_WIDTH,
    height: 60,
    borderRadius: 32,
    backgroundColor: BLUE_PILL_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 4,
    margin: -10
  },
  label: {
    color: '#FFFFFF',
    fontSize: 11,
    marginTop: -6,
    marginBottom: 4,
  },
});
