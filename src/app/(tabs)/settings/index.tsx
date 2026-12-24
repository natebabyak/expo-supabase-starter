import { useMutation, useQuery } from "@tanstack/react-query";
import * as Application from "expo-application";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import {
  Avatar,
  Button,
  Card,
  FieldError,
  PressableFeedback,
  TagGroup,
  Typography,
} from "heroui-native";
import { type PropsWithChildren, useState } from "react";
import { Linking, ScrollView, View } from "react-native";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteAccount, signOut } from "@/lib/auth";
import { env } from "@/lib/env";
import { t } from "@/lib/i18n";
import { contactSupport, getStoreUrl, openPage, rateApp } from "@/lib/links";
import { setTheme, type Theme, useTheme } from "@/lib/preferences";
import { useProfile } from "@/lib/profile";
import { enablePush, isPushAvailable } from "@/lib/push";

const THEMES: Theme[] = ["system", "light", "dark"];

export default function SettingsScreen() {
  const profile = useProfile();
  const logOut = useMutation({ mutationFn: signOut });
  const remove = useMutation({ mutationFn: deleteAccount });
  const [isConfirming, setIsConfirming] = useState(false);
  const isBusy = logOut.isPending || remove.isPending;
  const error = logOut.error ?? remove.error;

  // Rows for things that aren't configured are left out.
  const links = [
    env.supportEmail && { label: t.settings.contact, onPress: contactSupport },
    getStoreUrl() && { label: t.settings.rate, onPress: rateApp },
    env.privacyUrl && { label: t.settings.privacy, onPress: () => openPage(env.privacyUrl!) },
    env.termsUrl && { label: t.settings.terms, onPress: () => openPage(env.termsUrl!) },
  ].filter((link) => !!link);

  return (
    <>
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-6 p-4"
      >
        <PressableFeedback
          testID="edit-profile"
          accessibilityRole="button"
          accessibilityHint={t.profile.edit}
          onPress={() => router.push("/edit-profile")}
        >
          <Card>
            <Card.Body className="flex-row items-center gap-3">
              <Avatar alt="">
                {profile.avatarUrl && <Avatar.Image source={{ uri: profile.avatarUrl }} />}
                <Avatar.Fallback />
              </Avatar>
              <View className="flex-1">
                <Card.Title>{profile.name ?? t.profile.noName}</Card.Title>
                <Card.Description>{profile.email}</Card.Description>
              </View>
            </Card.Body>
          </Card>
        </PressableFeedback>

        <Appearance />

        <Section title={t.settings.notifications}>
          <NotificationSettings />
        </Section>

        {links.length > 0 && (
          <Section title={t.settings.support}>
            {links.map((link) => (
              <Button key={link.label} variant="tertiary" onPress={link.onPress}>
                {link.label}
              </Button>
            ))}
          </Section>
        )}

        <View className="gap-3">
          <FieldError isInvalid={!!error}>{error?.message}</FieldError>
          <Button variant="secondary" isDisabled={isBusy} onPress={() => logOut.mutate()}>
            {t.settings.logOut}
          </Button>
          <Button
            testID="delete-account"
            variant="danger-soft"
            isDisabled={isBusy}
            onPress={() => setIsConfirming(true)}
          >
            {t.settings.deleteAccount}
          </Button>
        </View>
        <Typography className="text-muted text-center">
          {t.settings.version(Application.nativeApplicationVersion ?? "")}
        </Typography>
      </ScrollView>

      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title={t.settings.deleteTitle}
        description={t.settings.deleteBody}
        confirmLabel={t.settings.deleteAccount}
        onConfirm={() => remove.mutate()}
      />
    </>
  );
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="gap-2">
      <Typography accessibilityRole="header" className="text-muted text-sm font-semibold">
        {title}
      </Typography>
      {children}
    </View>
  );
}

function Appearance() {
  const theme = useTheme();
  return (
    <Section title={t.settings.appearance}>
      <TagGroup
        selectionMode="single"
        selectedKeys={[theme]}
        onSelectionChange={(keys) => {
          // Pressing the selected tag would clear it, so ignore that.
          const [next] = keys;
          if (next) setTheme(next as Theme);
        }}
      >
        <TagGroup.List>
          {THEMES.map((option) => (
            <TagGroup.Item key={option} id={option} testID={`theme-${option}`}>
              {t.settings[option]}
            </TagGroup.Item>
          ))}
        </TagGroup.List>
      </TagGroup>
    </Section>
  );
}

function NotificationSettings() {
  // Refetched when the app returns, in case it changed in the system settings.
  const permission = useQuery({
    queryKey: ["push-permission"],
    queryFn: () => Notifications.getPermissionsAsync(),
    enabled: isPushAvailable(),
    networkMode: "always",
  });
  const enable = useMutation({ mutationFn: enablePush, onSuccess: () => permission.refetch() });

  if (!isPushAvailable()) {
    return <Typography className="text-muted">{t.settings.notificationsUnavailable}</Typography>;
  }

  const { granted, canAskAgain } = permission.data ?? {};
  return (
    <>
      {granted && <Typography>{t.settings.notificationsOn}</Typography>}
      <Button
        variant="tertiary"
        isDisabled={permission.isPending || enable.isPending}
        onPress={() => {
          if (!granted && canAskAgain) enable.mutate();
          else void Linking.openSettings();
        }}
      >
        {!granted && canAskAgain ? t.settings.enableNotifications : t.settings.openSystemSettings}
      </Button>
      <FieldError isInvalid={!!enable.error}>{enable.error?.message}</FieldError>
    </>
  );
}
