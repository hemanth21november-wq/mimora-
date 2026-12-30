export const MIN_PASSWORD = 8;

export const checkEmail = v => (/^\S+@\S+\.\S+$/.test(v.trim()) ? undefined : 'Please enter a full email address, like name@example.com.');
export const checkName = v => (v.trim().length >= 2 ? undefined : 'Please tell us your name.');
export const checkNewPassword = v => (v.length >= MIN_PASSWORD ? undefined : `Please use at least ${MIN_PASSWORD} characters.`);
export const checkPassword = v => (v ? undefined : 'Please enter your password.');
export const checkMatch = (a, b) => (a === b ? undefined : 'The two passwords do not match yet.');
