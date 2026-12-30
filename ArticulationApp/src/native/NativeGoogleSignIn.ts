import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/** React Native writes the Android side of this from its types, so it has to be TypeScript. */
export interface Spec extends TurboModule {
  /** Shows Google's account window and resolves to an ID token. Rejects with 'cancelled', 'unavailable' or 'failed'. */
  signIn(webClientId: string): Promise<string>;
  /** Forgets the chosen account, so the next sign-in asks again. */
  signOut(): Promise<void>;
}

export default TurboModuleRegistry.get<Spec>('GoogleSignIn');
