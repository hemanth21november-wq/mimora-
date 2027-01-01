import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { LiquidGlassView } from '@sbaiahmed1/react-native-blur';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon } from '../components/Icon';
import { TAB_BAR_HEIGHT, useTabGap } from '../components/Screen';
import { T } from '../components/Text';
import { useLayout } from '../hooks/useLayout';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { Home } from '../screens/home/Home';
import { Practice } from '../screens/practice/Practice';
import { Profile } from '../screens/profile/Profile';
import { Progress } from '../screens/progress/Progress';
import { Vocabulary } from '../screens/vocabulary/Vocabulary';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, shadows, spacing } from '../theme';

const TABS = [
  { name: 'Home', icon: 'home', component: Home },
  { name: 'Words', icon: 'words', component: Vocabulary },
  { name: 'Progress', icon: 'progress', component: Progress },
  { name: 'Profile', icon: 'profile', component: Profile },
  { name: 'Practice', icon: 'mic', component: Practice },
];
const RADIUS = TAB_BAR_HEIGHT / 2;
/** Stands beside the bar as the round button. */
const MAIN = 'Practice';
const Tab = createBottomTabNavigator();

/**
 * Springs a little when its tab is chosen. Give it a `key` that changes with `on`: a fresh view gets a
 * fresh animation, and Android would drop the rounded corners if a background only appeared later.
 */
function Pop({ on, style, children }) {
  const pop = useRef(new Animated.Value(on ? 0.88 : 1)).current;
  useEffect(() => {
    if (on) {
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }).start();
    }
  }, [on, pop]);
  return <Animated.View style={[style, { transform: [{ scale: pop }] }]}>{children}</Animated.View>;
}

/** Only the open tab shows its name; the others are icons, with names for screen readers. */
function TabItem({ name, icon, on, rail, onPress }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={name}
      testID={`tab-${name}`}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={on && !rail ? styles.itemOn : styles.item}>
      <Pop on={on} style={[styles.face, on && styles.faceOn, rail && styles.faceRail]}>
        <Icon name={icon} size={22} color={on ? colors.primary : colors.textSecondary} />
        {on && !rail ? <T maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.label}>{name}</T> : null}
      </Pop>
    </Pressable>
  );
}

/** The round button beside the bar. */
function MainButton({ name, icon, on, onPress }) {
  return (
    <Pressable testID={`tab-${name}`} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: on }} onPress={onPress}>
      <Pop key={String(on)} on={on} style={[styles.main, on && styles.mainOn]}>
        <Icon name={icon} size={24} color={colors.white} />
      </Pop>
    </Pressable>
  );
}

/** A slim floating pill of light glass with the main button beside it. It stands on the left when the phone is sideways. */
function TabBar({ state, navigation }) {
  const gap = useTabGap();
  const insets = useSafeAreaInsets();
  const { sideways: rail } = useLayout();
  const tabs = state.routes.map((route, i) => ({
    key: route.key,
    name: route.name,
    icon: TABS[i].icon,
    on: state.index === i,
    onPress: () => {
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (state.index !== i && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    },
  }));
  const main = tabs.find(t => t.name === MAIN);
  return (
    <View style={rail ? [styles.wrapRail, { left: insets.left + spacing.md, paddingTop: insets.top, paddingBottom: insets.bottom }] : [styles.wrap, { paddingBottom: gap }]}>
      <View style={[rail ? styles.rail : styles.bar, Platform.OS !== 'ios' && styles.sheet]}>
        {/* On Android the blur redraws the whole page whenever Voxy moves, which made it stutter. */}
        {Platform.OS === 'ios' ? (
          <LiquidGlassView glassType="regular" glassTintColor={colors.background} glassOpacity={0.95} isInteractive={false} style={styles.glass} />
        ) : null}
        <View style={styles.rim} />
        {tabs.filter(t => t !== main).map(({ key, ...tab }) => (
          // Keyed by state too: Android keeps the closed tab's zero starting width when only the style changes.
          <TabItem key={`${key}${tab.on}${rail}`} rail={rail} {...tab} />
        ))}
      </View>
      <MainButton name={main.name} icon={main.icon} on={main.on} onPress={main.onPress} />
    </View>
  );
}

const renderTabBar = props => <TabBar {...props} />;

/**
 * Pages slide past each other towards the side their tab is on, so the tabs are kept in the bar's order.
 * They do not fade: fading two whole pages at once made more than half the frames late on a budget phone.
 */
export function BottomTabNavigator() {
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const slide = {
    animation: 'shift',
    transitionSpec: { animation: 'timing', config: { duration: 220, easing: Easing.out(Easing.cubic) } },
    sceneStyleInterpolator: ({ current }) => ({
      sceneStyle: { transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) }] },
    }),
  };
  return (
    <Tab.Navigator tabBar={renderTabBar} screenOptions={{ headerShown: false, ...(reduced ? { animation: 'none' } : slide) }}>
      {TABS.map(t => (
        <Tab.Screen key={t.name} name={t.name} component={t.component} />
      ))}
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    pointerEvents: 'box-none',
  },
  bar: { flex: 1, maxWidth: 320, height: TAB_BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', padding: 5, borderRadius: RADIUS, ...shadows.bar },
  wrapRail: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', gap: spacing.sm, pointerEvents: 'box-none' },
  rail: { width: TAB_BAR_HEIGHT, height: 190, padding: 5, borderRadius: RADIUS, ...shadows.bar },
  glass: { ...StyleSheet.absoluteFill, borderRadius: RADIUS, overflow: 'hidden' },
  sheet: { backgroundColor: '#EAF0FE' },
  rim: { ...StyleSheet.absoluteFill, borderRadius: RADIUS, borderWidth: 1.5, borderColor: colors.white, pointerEvents: 'none' },
  item: { flexGrow: 1, flexShrink: 1, flexBasis: 0, alignSelf: 'stretch' },
  itemOn: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', alignSelf: 'stretch' },
  face: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: RADIUS },
  faceOn: { paddingHorizontal: spacing.lg, backgroundColor: colors.white },
  faceRail: { paddingHorizontal: 0 },
  label: { fontFamily: fonts.extraBold, fontSize: 14, lineHeight: 20, color: colors.primary },
  main: {
    width: TAB_BAR_HEIGHT,
    height: TAB_BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS,
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.primary,
    ...shadows.bar,
  },
  mainOn: { backgroundColor: colors.navy },
});
