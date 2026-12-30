import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AuthPage, GuestLink, Or, useVoxyManners } from '../../components/AuthPage';
import { Notice } from '../../components/FeedbackCard';
import { GoogleButton } from '../../components/GoogleButton';
import { Field } from '../../components/Inputs';
import { PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { T } from '../../components/Text';
import { useAuth } from '../../context/AuthContext';
import { useForm } from '../../hooks/useForm';
import { hasGoogle } from '../../services/googleService';
import { spacing } from '../../theme';
import { checkEmail, checkPassword } from '../../utils/validation';

export function Login({ navigation }) {
  const { login } = useAuth();
  const form = useForm({ email: '', password: '' }, { email: checkEmail, password: checkPassword }, v => login(v.email, v.password));
  const manners = useVoxyManners('welcome');
  return (
    <AuthPage title="Welcome!" detail="Log in to keep your words and your streak." mood={manners.mood}>
      <Field label="Email" icon="mail" keyboardType="email-address" autoComplete="email" placeholder="name@example.com" {...form.field('email')} />
      <View>
        <Field
          label="Password"
          icon="lock"
          secure
          autoComplete="current-password"
          placeholder="Your password"
          onSubmitEditing={form.submit}
          {...manners.private}
          {...form.field('password')}
        />
        <View style={styles.forgot}>
          <TextLink label="Forgot password?" onPress={() => navigation.navigate('ForgotPassword')} />
        </View>
      </View>
      {form.problem ? <Notice>{form.problem}</Notice> : null}
      <PrimaryButton label="Log in" loading={form.busy} onPress={form.submit} />
      {hasGoogle ? <Or /> : null}
      <GoogleButton />
      <View>
        <View style={styles.join}>
          <T variant="secondary">New here?</T>
          <TextLink label="Create an account" onPress={() => navigation.navigate('Register')} />
        </View>
        <GuestLink />
      </View>
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end', marginRight: -spacing.sm, marginBottom: -spacing.sm },
  join: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' },
});
