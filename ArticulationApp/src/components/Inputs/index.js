import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { LANGUAGES } from '../../data/translations';
import { colors, fonts, radius, spacing } from '../../theme';
import { Icon } from '../Icon';
import { QuizOption } from '../QuizOption';
import { T } from '../Text';

export function Field({ label, error, secure, icon, onFocus, onBlur, ...input }) {
  const [hidden, setHidden] = useState(!!secure);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      {label ? <T variant="subheading">{label}</T> : null}
      <View style={[styles.box, focused && styles.focused, error && styles.invalid]}>
        {icon ? <Icon name={icon} size={20} color={focused ? colors.primary : colors.textSecondary} /> : null}
        <TextInput
          accessibilityLabel={label ?? input.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={hidden}
          style={styles.input}
          {...input}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={12}
            onPress={() => setHidden(!hidden)}>
            <Icon name={hidden ? 'eyeOff' : 'eye'} size={22} color={hidden ? colors.textSecondary : colors.primary} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <T variant="small" color={colors.errorText} accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : null}
    </View>
  );
}

/** One-of-many choice. `options` is a list of `{ id, label, detail }`. */
export const ChoiceList = ({ options, value, onChange }) =>
  options.map(o => (
    <QuizOption key={String(o.id)} label={o.label} detail={o.detail} selected={value === o.id} onPress={() => onChange(o.id)} />
  ));

const LANGUAGE_OPTIONS = [...LANGUAGES, { id: 'en', label: 'Another language', detail: 'Meanings in English only' }];
export const LanguageChoice = props => <ChoiceList options={LANGUAGE_OPTIONS} {...props} />;

/** Two or three views of the same content. */
export const Segments = ({ options, value, onChange }) => (
  <View style={styles.segments} accessibilityRole="tablist">
    {options.map(o => (
      <Pressable
        key={o.id}
        accessibilityRole="tab"
        accessibilityLabel={o.label}
        accessibilityState={{ selected: value === o.id }}
        onPress={() => onChange(o.id)}
        style={[styles.segment, value === o.id && styles.segmentOn]}>
        <T variant="button" center numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.3} color={value === o.id ? colors.primary : colors.textSecondary}>
          {o.label}
        </T>
      </Pressable>
    ))}
  </View>
);

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  box: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  focused: { borderColor: colors.primary },
  invalid: { borderColor: colors.errorText },
  input: { flex: 1, minHeight: 50, padding: 0, fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  segments: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.md, backgroundColor: colors.disabled },
  segment: { flex: 1, minHeight: 46, justifyContent: 'center', paddingHorizontal: 2, borderRadius: radius.sm },
  segmentOn: { backgroundColor: colors.white },
});
