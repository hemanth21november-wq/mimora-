import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { ProgressProvider, useProgress } from '../context/ProgressContext';
import { Articulation } from '../screens/articulation/Articulation';
import { ForgotPassword } from '../screens/auth/ForgotPassword';
import { Login } from '../screens/auth/Login';
import { Register } from '../screens/auth/Register';
import { Splash } from '../screens/auth/Splash';
import { Flashcards } from '../screens/flashcards/Flashcards';
import { Onboarding } from '../screens/onboarding/Onboarding';
import { RolePlay } from '../screens/practice/RolePlay';
import { Sentences } from '../screens/practice/Sentences';
import { DeleteAccount } from '../screens/profile/DeleteAccount';
import { RetakeTest } from '../screens/profile/RetakeTest';
import { Settings } from '../screens/profile/Settings';
import { Quiz } from '../screens/quiz/Quiz';
import { Speaking } from '../screens/speaking/Speaking';
import { Dictionary } from '../screens/vocabulary/Dictionary';
import { WordDetail } from '../screens/vocabulary/WordDetail';
import { colors, fonts } from '../theme';
import { BottomTabNavigator } from './BottomTabNavigator';

const SPLASH_MS = 1900;
const AuthStack = createNativeStackNavigator();
const MainStack = createNativeStackNavigator();

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background, text: colors.text, card: colors.background },
};
// On iPhone the navigation library picks the status bar colour itself, and its default is dark text.
const lightStatusBar = Platform.OS === 'ios' ? { statusBarStyle: 'light' } : {};
const header = {
  ...lightStatusBar,
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.onHeader,
  headerTitleStyle: { fontFamily: fonts.extraBold, fontSize: 18 },
};

const AuthNavigator = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false, ...lightStatusBar }}>
    <AuthStack.Screen name="Login" component={Login} />
    <AuthStack.Screen name="Register" component={Register} />
    <AuthStack.Screen name="ForgotPassword" component={ForgotPassword} />
  </AuthStack.Navigator>
);

function MainNavigator() {
  const { state } = useProgress();
  if (!state.onboarded) {
    return <Onboarding />;
  }
  return (
    <MainStack.Navigator screenOptions={header}>
      <MainStack.Screen name="Tabs" component={BottomTabNavigator} options={{ headerShown: false }} />
      <MainStack.Screen name="WordDetail" component={WordDetail} options={{ title: '' }} />
      <MainStack.Screen name="Dictionary" component={Dictionary} />
      <MainStack.Screen name="Flashcards" component={Flashcards} />
      <MainStack.Screen name="Quiz" component={Quiz} options={{ title: 'Quiz' }} />
      <MainStack.Screen name="Articulation" component={Articulation} options={{ title: 'Articulation' }} />
      <MainStack.Screen name="Speaking" component={Speaking} options={{ title: 'Speaking challenge' }} />
      <MainStack.Screen name="Sentences" component={Sentences} options={{ title: 'Build a sentence' }} />
      <MainStack.Screen name="RolePlay" component={RolePlay} options={{ title: 'Role-play' }} />
      <MainStack.Screen name="Settings" component={Settings} />
      <MainStack.Screen name="LevelTest" component={RetakeTest} options={{ headerShown: false }} />
      <MainStack.Screen name="DeleteAccount" component={DeleteAccount} options={{ title: 'Delete account' }} />
    </MainStack.Navigator>
  );
}

export function RootNavigator() {
  const { status, user } = useAuth();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!shown || status === 'loading') {
    return <Splash />;
  }
  return (
    <NavigationContainer theme={theme}>
      {status === 'out' ? (
        <AuthNavigator />
      ) : (
        <ProgressProvider key={user?.uid ?? 'guest'} uid={user?.uid} loading={<Splash />}>
          <MainNavigator />
        </ProgressProvider>
      )}
    </NavigationContainer>
  );
}
