import { FieldError, Input, Label, TextField } from "heroui-native";
import type { ComponentProps } from "react";

type FormFieldProps = ComponentProps<typeof Input> & {
  label: string;
  errors: [string, ...string[]] | null;
};

/** A HeroUI text field for a Formisch `<Field>`: spread `field.props` onto it. */
export function FormField({ label, errors, ...inputProps }: FormFieldProps) {
  return (
    <TextField isInvalid={!!errors}>
      <Label>{label}</Label>
      <Input autoCapitalize="none" autoCorrect={false} {...inputProps} />
      <FieldError>{errors?.[0]}</FieldError>
    </TextField>
  );
}
