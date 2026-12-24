import { useMutation } from "@tanstack/react-query";
import Constants from "expo-constants";
import { Button, Card, Dialog, FieldError, Typography } from "heroui-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { deleteAccount, signOut } from "@/lib/auth";
import { useAuth } from "@/providers/auth-provider";

export default function SettingsScreen() {
  const { session } = useAuth();
  const logOut = useMutation({ mutationFn: signOut, networkMode: "always" });
  const remove = useMutation({ mutationFn: deleteAccount, networkMode: "always" });
  const [isConfirming, setIsConfirming] = useState(false);
  const isBusy = logOut.isPending || remove.isPending;
  const error = logOut.error ?? remove.error;

  return (
    <>
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-4 p-4"
      >
        <Card>
          <Card.Body className="gap-1">
            <Card.Description>Signed in as</Card.Description>
            <Card.Title>{session?.user.email}</Card.Title>
          </Card.Body>
        </Card>
        <FieldError isInvalid={!!error}>{error?.message}</FieldError>
        <Button variant="secondary" isDisabled={isBusy} onPress={() => logOut.mutate()}>
          Log out
        </Button>
        <Button
          testID="delete-account"
          variant="danger-soft"
          isDisabled={isBusy}
          onPress={() => setIsConfirming(true)}
        >
          Delete account
        </Button>
        <Typography className="text-muted text-center">
          Version {Constants.expoConfig?.version}
        </Typography>
      </ScrollView>

      <Dialog isOpen={isConfirming} onOpenChange={setIsConfirming}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <View className="gap-3">
              <Dialog.Title>Delete your account?</Dialog.Title>
              <Dialog.Description>
                This can't be undone. Lists that only you are on are deleted too.
              </Dialog.Description>
              <Button
                testID="confirm-delete-account"
                variant="danger"
                onPress={() => {
                  setIsConfirming(false);
                  remove.mutate();
                }}
              >
                Delete account
              </Button>
              <Button variant="ghost" onPress={() => setIsConfirming(false)}>
                Cancel
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </>
  );
}
