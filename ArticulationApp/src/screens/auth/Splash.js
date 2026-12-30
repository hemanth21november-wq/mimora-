import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Voxy } from '../../components/VoxyMascot';
import { T } from '../../components/Text';
import { colors, gradients, spacing } from '../../theme';

export function Splash() {
  const words = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const show = Animated.timing(words, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true });
    show.start();
    return () => show.stop();
  }, [words]);
  const rise = words.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  return (
    <View style={styles.screen} accessibilityLabel="Mimora is starting">
      <Voxy mood="welcome" size={250} />
      <Animated.View style={[styles.words, { opacity: words, transform: [{ translateY: rise }] }]}>
        <T variant="display" center color={colors.onHeader} style={styles.name}>Mimora</T>
        <T variant="subheading" center color={colors.onHeaderSecondary}>Find your voice, one word at a time</T>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl, backgroundColor: colors.primary, ...gradients.header },
  words: { gap: spacing.xs },
  name: { fontSize: 40, lineHeight: 50 },
});
