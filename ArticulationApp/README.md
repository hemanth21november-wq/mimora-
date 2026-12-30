# Mimora

English vocabulary and speaking practice. React Native CLI, JavaScript, Android first.

## Run

```
npm install
npm start
npm run android
```

Checks: `npm test` and `npm run lint`.

## Where things are

- `src/theme` colours (royal blues from navy to pale sky), gradients, type, spacing, radius and shadows, one file each
- `src/components` shared pieces such as `LearningCard` and `RecordingButton`
- `src/components/VoxyMascot` Voxy, the live 3D face: `Voxy` follows the learner, `VoxyMascot` shows one given expression, and `VoxyController` decides which expression fits what is happening
- `src/assets/voxy` Voxy's head, rendered by `design/voxy.py`
- `design/logo.svg` the Mimora logo, Voxy saying a letter; the Android and iOS app icons are made from it
- `src/constants/messages.js` the app's supportive messages
- `src/data` words, translations, sentences, topics and role-plays
- `src/utils` learning rules as plain functions (review dates, quiz, speech comparison)
- `src/context` signed-in user and learner progress
- `src/services` Firebase, speech, words and optional AI feedback
- `src/screens` one folder per feature

## Accounts (Firebase)

The app works without accounts: progress is saved on the phone. To switch accounts on, follow `../mimora-backend/README.md`. That folder also holds the database rules and tests the account code against a local Firebase.

Never add service account files or AI provider keys to this app.

## Notes

- Speech to text compares words only. It does not judge sounds, stress or accent.
- Android allows one microphone user at a time, so a talk is either turned into text or recorded.
- Translations need checking by fluent speakers before release.
- Nunito is used under the SIL Open Font License (`src/assets/fonts/OFL.txt`).
