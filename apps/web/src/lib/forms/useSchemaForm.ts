'use client';

import { useMemo, useState, type ChangeEvent } from 'react';
import type { z } from 'zod';

type FieldErrors<TField extends string> = Partial<Record<TField, string>>;

// First message per top-level field; refinements report on the field named in their `path`.
function collectFieldErrors<TField extends string>(
  schema: z.ZodType<unknown, Record<TField, string>>,
  values: Record<TField, string>,
): FieldErrors<TField> {
  const result = schema.safeParse(values);
  if (result.success) return {};

  const errors: FieldErrors<TField> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as TField | undefined;
    if (field !== undefined && errors[field] === undefined) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

/**
 * Form state validated with a shared zod schema, the same one the API uses. A field shows its
 * error once the user leaves it or submits the form, then updates live while they fix it.
 */
export function useSchemaForm<TField extends string, TOutput>(
  schema: z.ZodType<TOutput, Record<TField, string>>,
  initialValues: Record<TField, string>,
) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState<Partial<Record<TField, boolean>>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const errors = useMemo(() => collectFieldErrors(schema, values), [schema, values]);

  function fieldProps(field: TField) {
    return {
      name: field,
      value: values[field],
      error: isSubmitted || touched[field] ? errors[field] : undefined,
      // Same handler for single- and multi-line fields.
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { value } = event.target;
        setValues((current) => ({ ...current, [field]: value }));
      },
      onBlur: () => {
        setTouched((current) => ({ ...current, [field]: true }));
      },
    };
  }

  /** Marks the form as submitted; returns the parsed data, or null when a field is invalid. */
  function validate(): TOutput | null {
    setIsSubmitted(true);
    const result = schema.safeParse(values);
    return result.success ? result.data : null;
  }

  // `setValues` replaces what the form shows, e.g. with the values the server saved.
  return { values, setValues, fieldProps, validate };
}
