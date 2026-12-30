import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';

const GUEST = 'articulation/guest';
const Context = createContext(null);

/** `status` is 'loading', 'out', 'guest' or 'in'. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState();
  const [guest, setGuest] = useState();

  useEffect(() => {
    AsyncStorage.getItem(GUEST)
      .then(v => setGuest(v === 'yes'))
      .catch(() => setGuest(false));
    return authService.watchUser(setUser);
  }, []);

  const chooseGuest = useCallback(on => {
    setGuest(on);
    AsyncStorage.setItem(GUEST, on ? 'yes' : 'no').catch(e => console.warn('Could not save the choice', e));
  }, []);

  const value = useMemo(() => {
    const status = user === undefined || guest === undefined ? 'loading' : user ? 'in' : guest ? 'guest' : 'out';
    return {
      status,
      user: user ?? null,
      login: authService.login,
      loginWithGoogle: authService.loginWithGoogle,
      resetPassword: authService.resetPassword,
      register: async (...details) => {
        setUser(await authService.register(...details));
      },
      resendVerification: authService.resendVerification,
      refreshUser: async () => {
        const latest = await authService.refreshUser();
        setUser(latest);
        return latest;
      },
      deleteAccount: async password => {
        if (await authService.deleteAccount(password)) {
          chooseGuest(false);
        }
      },
      continueAsGuest: () => chooseGuest(true),
      logout: async () => {
        if (user) {
          await authService.logout();
        }
        chooseGuest(false);
      },
    };
  }, [chooseGuest, guest, user]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useAuth = () => {
  const value = useContext(Context);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
};
