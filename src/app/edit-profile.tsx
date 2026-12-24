import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { router } from "expo-router";
import { Avatar, Button, FieldError, useToast } from "heroui-native";
import { View } from "react-native";

import { FormField } from "@/components/form-field";
import { FormScreen } from "@/components/form-screen";
import { Loading } from "@/components/states";
import { t } from "@/lib/i18n";
import { useChangeAvatar, useProfile, useSaveName } from "@/lib/profile";
import { ProfileSchema } from "@/lib/schemas";

export default function EditProfileScreen() {
  const profile = useProfile();
  // Wait, so the form starts with the saved name.
  if (profile.isPending) return <Loading />;
  return <ProfileForm profile={profile} />;
}

function ProfileForm({ profile }: { profile: ReturnType<typeof useProfile> }) {
  const saveName = useSaveName();
  const changeAvatar = useChangeAvatar();
  const { toast } = useToast();
  const form = useForm({ schema: ProfileSchema, initialInput: { name: profile.name ?? "" } });

  const submit = handleSubmit(form, async ({ name }) => {
    await saveName.mutateAsync(name);
    toast.show({ variant: "success", label: t.profile.saved });
    router.back();
  });

  return (
    <FormScreen>
      <View className="items-center gap-2">
        <Avatar alt="" size="lg">
          {profile.avatarUrl && <Avatar.Image source={{ uri: profile.avatarUrl }} />}
          <Avatar.Fallback />
        </Avatar>
        <Button
          variant="ghost"
          isDisabled={changeAvatar.isPending}
          onPress={() => changeAvatar.mutate(profile.data?.avatar_path ?? null)}
        >
          {t.profile.changePhoto}
        </Button>
        <FieldError isInvalid={!!changeAvatar.error}>{changeAvatar.error?.message}</FieldError>
      </View>
      <Field of={form} path={["name"]}>
        {(field) => (
          <FormField
            {...field.props}
            value={field.input}
            errors={field.errors}
            label={t.profile.name}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <Button isDisabled={form.isSubmitting} onPress={submit}>
        {t.common.save}
      </Button>
    </FormScreen>
  );
}
