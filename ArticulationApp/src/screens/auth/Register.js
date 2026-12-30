import React from 'react';
import { View } from 'react-native';
import { AuthPage, GuestLink, Or, useVoxyManners } from '../../components/AuthPage';
import { Notice } from '../../components/FeedbackCard';
import { GoogleButton } from '../../components/GoogleButton';
import { Field } from '../../components/Inputs';
import { PrimaryButton, TextLink } from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import { useForm } from '../../hooks/useForm';
import { hasGoogle } from '../../services/googleService';
import { checkEmail, checkMatch, checkName, checkNewPassword } from '../../utils/validation';

export function Register({ navigation }) {
  const { register } = useAuth();
  const form = useForm(
    { name: '', email: '', password: '', confirm: '' },
    { name: checkName, email: checkEmail, password: checkNewPassword, confirm: (v, all) => checkMatch(v, all.password) },
    v => register(v.name, v.email, v.password),
  );
  const manners = useVoxyManners('welcome');
  return (
    <AuthPage title="Hi, I'm Voxy!" detail="Nice to meet you. What should I call you?" mood={manners.mood} onBack={() => navigation.goBack()}>
      <Field label="Full name" icon="profile" autoCapitalize="words" autoComplete="name" {...form.field('name')} />
      <Field label="Email" icon="mail" keyboardType="email-address" autoComplete="email" placeholder="name@example.com" {...form.field('email')} />
      <Field label="Password" icon="lock" {...manners.private} secure autoComplete="new-password" placeholder="At least 8 characters" {...form.field('password')} />
      <Field label="Confirm password" icon="lock" {...manners.private} secure autoComplete="new-password" onSubmitEditing={form.submit} {...form.field('confirm')} />
      {form.problem ? <Notice>{form.problem}</Notice> : null}
      <PrimaryButton label="Register" loading={form.busy} onPress={form.submit} />
      {hasGoogle ? <Or /> : null}
      <GoogleButton />
      <View>
        <TextLink label="I already have an account" onPress={() => navigation.goBack()} />
        <GuestLink />
      </View>
    </AuthPage>
  );
}
