import { useState } from 'react';
import { validatePredictionPayload } from '../utils/validators';

export function usePrediction(module, predictFn) {
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [apiError, setApiError] = useState(null);

  const submit = async (payload) => {
    const check = validatePredictionPayload(module, payload);
    if (!check.isValid) {
      setValidationErrors(check.errors);
      return null;
    }
    setValidationErrors({});
    setApiError(null);
    setSubmitting(true);
    try {
      const response = await predictFn(payload);
      setResult(response);
      return response;
    } catch (err) {
      setApiError(err?.message || 'Prediction request failed.');
      return null;
    } finally {
      setSubmitting(false);
    }
  };

  return {
    result,
    submitting,
    validationErrors,
    apiError,
    submit,
    reset: () => {
      setResult(null);
      setValidationErrors({});
      setApiError(null);
    },
  };
}

