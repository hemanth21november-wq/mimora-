// Runs firebase with the portable Java in .java, if it is there: the emulators need Java 25.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const java = path.join(__dirname, '.java', 'jre');
const env = { ...process.env };
if (fs.existsSync(java)) {
  const key = Object.keys(env).find(k => k.toUpperCase() === 'PATH') || 'PATH';
  env[key] = path.join(java, 'bin') + path.delimiter + env[key];
  env.JAVA_HOME = java;
}
const cli = path.join(__dirname, 'node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js');
process.exit(spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { stdio: 'inherit', env }).status ?? 1);
