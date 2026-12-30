# Mimora backend

Accounts and synced progress, on Firebase, and an AI server that runs on this computer or on Cloudflare.

## AI feedback and role-plays

The AI server runs on this computer and gives Mimora its AI talk feedback and AI role-plays. It uses Groq's free plan (`openai/gpt-oss-120b`) and needs no packages.

## Checking sounds and stress

The same server also checks pronunciation, on this computer, with no key and no cost. Recordings are deleted straight after being read and are never sent anywhere. It needs `npm install` and these files in `ai/pronunciation/files/`, which git ignores:

| File | From | Licence |
|---|---|---|
| `model_int8.onnx`, `vocab.json` | huggingface.co/onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX | Apache 2.0 |
| `cmudict.dict` | github.com/cmusphinx/cmudict | BSD |
| `ffmpeg.exe` | github.com/eugeneware/ffmpeg-static, release b6.1.1 | GPL 3.0 |

It was tuned on two American computer voices, not on people. There it flagged about 4% of correct single words, caught a little over half of deliberate mistakes, and called correct stress wrong about 2% of the time. Treat its tips as hints.

## Setting up the AI

1. Make a free key at https://console.groq.com/keys.
2. `npm run ai:key`, then paste the key. It is saved in `.env` here, which git ignores. Never put it in the app or in a chat.
3. Connect the phone by USB with USB debugging on, then `npm run ai`. Keep that window open.

If the server is off, the phone is unplugged or the free limit is used up, Mimora uses its built-in tips and ready-made role-plays.

What the learner said is sent to Groq as text. This server does not save or print it. It has no sign-in check because it listens only to this computer (`127.0.0.1`); add one before putting it online.

`npm run test:ai` tests it with a pretend Groq. `GROQ_MODEL` in `.env` changes the model.

## Putting the AI online

`online/` holds the same talk feedback and role-plays for Cloudflare's free plan, so the phone needs no cable. Only signed-in Mimora learners can use it, each 6 times a minute and 40 times a day (`PER_MINUTE` and `PER_DAY` in `online/wrangler.jsonc`). Everyone shares the Groq limit. Sounds are still checked by the server on this computer, because the model is too big for free hosting.

1. Make a free account at https://dash.cloudflare.com/sign-up.
2. `npm run online:login` and allow access in the browser.
3. `npm run online` puts it online and prints its address, `https://mimora-ai.NAME.workers.dev`. The AI stays off until it has its key.
4. `npm run online:key`, then paste the Groq key into that window. Cloudflare keeps it. Never put it in a file here or in a chat.
5. Copy the address into `AI_URL` in `../ArticulationApp/src/constants/config.js` and build the app again.

What the learner said passes through Cloudflare to Groq as text. The server saves only the times of a learner's last requests, under their account id, and deletes them after a day without use.

`npm run test:online` tests it on this computer with a pretend Groq and pretend learners. To take it offline: `npx wrangler delete --config online/wrangler.jsonc`.

## Switch accounts on

1. Open https://console.firebase.google.com and choose **Create a project**. Name it Mimora. Google Analytics is not needed.
2. **Authentication > Get started > Email/Password**: turn on the first switch and save.
3. **Firestore Database > Create database**: choose the standard edition, a location near your learners (`asia-south1` is Mumbai) and **production mode**. The location can never be changed.
4. **Firestore Database > Rules**: replace everything with the contents of `firestore.rules` and press **Publish**.
5. **Project settings > Your apps > Web (`</>`)**: register an app named Mimora. Copy the values of `firebaseConfig` into `../ArticulationApp/src/constants/config.js`.
6. **Authentication > Templates**: check the sender name and wording of the confirmation and password emails.

The web settings identify the project and are not secret. Passwords, service account files and AI keys are: never put them in the app, in this folder or in a chat.

If `firestore.rules` changes later, publish it again. The app cannot save anything the published rules refuse.

## Test on this computer

```
npm install
npm test
```

This starts a local Firebase, runs the app's own account code against it with made-up accounts, and stops it. It uses the project name `demo-mimora`, which cannot reach a real project. It needs Java 25 or newer, either installed or unzipped into `.java/jre`.

## What is stored

One record per learner, `users/{uid}`: their progress and when it was saved. Name, email and password are kept by Firebase Authentication. Recordings and talk transcripts are not stored.
