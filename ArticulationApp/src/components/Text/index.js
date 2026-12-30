import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { typography } from '../../theme';

const HEADINGS = ['display', 'heading', 'subheading'];

/** All text in the app. `variant` is a key of `typography`. */
export const T = ({ variant = 'body', center, color, style, children, ...rest }) => (
  <Text
    accessibilityRole={HEADINGS.includes(variant) ? 'header' : undefined}
    style={[typography[variant], center && styles.center, color && { color }, style]}
    {...rest}>
    {children}
  </Text>
);

const styles = StyleSheet.create({ center: { textAlign: 'center' } });
