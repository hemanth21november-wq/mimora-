import React, { useState } from 'react';
import { AuthPage } from '../../components/AuthPage';
import { EmptyState, Notice } from '../../components/FeedbackCard';
import { Field } from '../../components/Inputs';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { useAuth } from '../../context/AuthContext';
import { useForm } from '../../hooks/useForm';
import { checkEmail } from '../../utils/validation';

export function ForgotPassword({ navigation }) {
  const { resetPassword } = useAuth();
  const [sent, setSent] = useState(false);
  const form = useForm({ email: '' }, { email: checkEmail }, async v => {
    await resetPassword(v.email);
    setSent(true);
  });
  if (sent) {
    return (
      <Screen still>
        <EmptyState
          mood="happy"
          title="Check your email"
          detail="If that address has an account, a link to choose a new password is on its way."
          action="Back to login"
          onPress={() => navigation.goBack()}
        />
      </Screen>
    );
  }
  return (
    <AuthPage title="It happens!" detail="Tell me your email and I'll send a reset link." mood="encouraging" onBack={() => navigation.goBack()}>
      <Field label="Email" icon="mail" placeholder="name@example.com" keyboardType="email-address" autoComplete="email" onSubmitEditing={form.submit} {...form.field('email')} />
      {form.problem ? <Notice>{form.problem}</Notice> : null}
      <PrimaryButton label="Send reset link" loading={form.busy} onPress={form.submit} />
    </AuthPage>
  );
}
