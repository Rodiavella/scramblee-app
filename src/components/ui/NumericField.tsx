import type { Control, FieldValues, Path } from "react-hook-form";
import { useController } from "react-hook-form";
import { TextField } from "@/components/ui/TextField";
import { sanitizeDecimalInput } from "@/lib/decimal-input";

type NumericFieldProps<
  TFieldValues extends FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
> = {
  control: Control<TFieldValues, TContext, TTransformedValues>;
  name: Path<TFieldValues>;
  label?: string;
};

/**
 * Trimmed port of fitmate-frontend's components/numeric-field.tsx — only
 * the plain decimal-sanitized text input, no +/- stepper (createFoodForm's
 * NumericField usages never pass step/min/max on the web either).
 */
export function NumericField<
  TFieldValues extends FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
>({
  control,
  name,
  label,
}: NumericFieldProps<TFieldValues, TContext, TTransformedValues>) {
  const { field, fieldState } = useController({ control, name });
  const value = typeof field.value === "string" ? field.value : "";

  return (
    <TextField
      label={label}
      keyboardType="decimal-pad"
      value={value}
      onChangeText={(text) => {
        const next = sanitizeDecimalInput(text);
        if (next !== null) field.onChange(next);
      }}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
}
