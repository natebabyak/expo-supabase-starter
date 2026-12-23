import { Input, Label, TextField } from "heroui-native";
import type { ComponentProps } from "react";

type FormFieldProps = ComponentProps<typeof Input> & { label: string };

export function FormField({ label, ...inputProps }: FormFieldProps) {
  return (
    <TextField>
      <Label>{label}</Label>
      <Input autoCapitalize="none" autoCorrect={false} {...inputProps} />
    </TextField>
  );
}
