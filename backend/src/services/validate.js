/**
 * Checks recursively for MongoDB operator keys ($... or keys containing dots)
 * to prevent NoSQL operator injection.
 */
export function hasUnsafeKeys(value) {
  if (Array.isArray(value)) {
    return value.some(hasUnsafeKeys);
  }
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        return true;
      }
      if (hasUnsafeKeys(value[key])) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Validates that a payload is a usable filings document.
 * Returns { valid: true } or { valid: false, error: string }.
 */
export function validateFilingsPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      error: 'Invalid input: expected a JSON object with company and filings.',
    };
  }

  if (hasUnsafeKeys(payload)) {
    return {
      valid: false,
      error: 'Invalid input: keys starting with "$" or containing "." are not allowed.',
    };
  }

  const companyName =
    typeof payload.company === 'string'
      ? payload.company.trim()
      : typeof payload.company?.name === 'string'
        ? payload.company.name.trim()
        : '';

  if (!companyName) {
    return {
      valid: false,
      error: 'Invalid input: "company" name is required and must be a non-empty string.',
    };
  }

  if (!Array.isArray(payload.filings) || payload.filings.length === 0) {
    return {
      valid: false,
      error: 'Invalid input: "filings" must be a non-empty array of filing records.',
    };
  }

  for (let i = 0; i < payload.filings.length; i += 1) {
    const filing = payload.filings[i];
    if (!filing || typeof filing !== 'object' || Array.isArray(filing)) {
      return {
        valid: false,
        error: `Invalid input: filing at index ${i} must be an object.`,
      };
    }
    if (typeof filing.form !== 'string' || !filing.form.trim()) {
      return {
        valid: false,
        error: `Invalid input: filing at index ${i} is missing a valid "form" name.`,
      };
    }
  }

  return { valid: true };
}
