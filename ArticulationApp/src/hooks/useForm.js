import { useState } from 'react';

/** Holds a form's values. `checks` maps a field to a function returning its error, if any. */
export function useForm(initial, checks, send) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState();
  const [busy, setBusy] = useState(false);

  const field = name => ({
    value: values[name],
    error: errors[name],
    onChangeText: v => {
      setValues(old => ({ ...old, [name]: v }));
      setErrors(old => ({ ...old, [name]: undefined }));
    },
  });

  const submit = async () => {
    const found = {};
    Object.keys(checks).forEach(k => {
      found[k] = checks[k](values[k], values);
    });
    setErrors(found);
    setProblem(undefined);
    if (busy || Object.values(found).some(Boolean)) {
      return;
    }
    setBusy(true);
    try {
      await send(values);
    } catch (e) {
      setProblem(e.message);
    } finally {
      setBusy(false);
    }
  };

  return { field, submit, busy, problem };
}
