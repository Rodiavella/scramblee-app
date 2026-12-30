import { useRef } from "react";
import type { RefObject } from "react";
import type { FocusableInput } from "@/hooks/useCenterFocusedInput";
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
  onFocusInput?: (input: FocusableInput | null) => void;
  inputRef?: RefObject<FocusableInput | null>;
};

export function NumericField<
  TFieldValues extends FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
>({
  control,
  name,
  label,
  onFocusInput,
  inputRef: externalInputRef,
}: NumericFieldProps<TFieldValues, TContext, TTransformedValues>) {
  const { field, fieldState } = useController({ control, name });
  const value = typeof field.value === "string" ? field.value : "";
  const inputRef = useRef<FocusableInput>(null);

  return (
    <TextField
      ref={(node) => {
        inputRef.current = node;
        if (externalInputRef) externalInputRef.current = node;
      }}
      label={label}
      keyboardType="decimal-pad"
      value={value}
      onChangeText={(text) => {
        const next = sanitizeDecimalInput(text);
        if (next !== null) field.onChange(next);
      }}
      onFocus={onFocusInput ? () => onFocusInput(inputRef.current) : undefined}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
}
