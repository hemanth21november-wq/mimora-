import React from 'react';
import { Notice } from '../../components/FeedbackCard';
import { GoogleFace } from '../../components/GoogleButton';
import { Field } from '../../components/Inputs';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { T } from '../../components/Text';
import { useAuth } from '../../context/AuthContext';
import { useForm } from '../../hooks/useForm';
import { checkPassword } from '../../utils/validation';

export function DeleteAccount({ navigation }) {
  const { user, deleteAccount } = useAuth();
  // Once the account is gone the app returns to the login page by itself.
  const form = useForm({ password: '' }, user?.hasPassword === false ? {} : { password: checkPassword }, v => deleteAccount(v.password));
  return (
    <Screen>
      <T>This permanently deletes the account {user?.email}, with your learned words, streak and settings. It cannot be undone.</T>
      {user?.hasPassword === false ? (
        <T variant="secondary">Google will ask you to choose your account, to confirm it's you.</T>
      ) : (
        <Field label="Password" secure autoComplete="current-password" placeholder="To confirm it's you" {...form.field('password')} />
      )}
      {form.problem ? <Notice>{form.problem}</Notice> : null}
      {user?.hasPassword === false ? (
        <GoogleFace label="Confirm with Google and delete" busy={form.busy} onPress={form.submit} />
      ) : (
        <PrimaryButton kind="danger" label="Delete my account" loading={form.busy} onPress={form.submit} />
      )}
      <PrimaryButton kind="quiet" label="Keep my account" disabled={form.busy} onPress={() => navigation.goBack()} />
    </Screen>
  );
}
