import moreVert from "@expo/material-symbols/more_vert.xml";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import {
  Button,
  Card,
  Dialog,
  FieldError,
  PressableFeedback,
  Spinner,
  Typography,
} from "heroui-native";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { AddButton } from "@/components/add-button";
import { SwipeableRow } from "@/components/swipeable-row";
import { signOut } from "@/lib/auth";
import type { Tables } from "@/lib/database.types";
import { leaveList, listsQuery } from "@/lib/lists";
import { useRefreshOnFocus } from "@/lib/use-refresh-on-focus";
import { useAuth } from "@/providers/auth-provider";

type List = Tables<"lists"> & { items: { count: number }[] };

export default function ListsScreen() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const lists = useQuery(listsQuery);
  useRefreshOnFocus(listsQuery.queryKey);
  const logOut = useMutation({ mutationFn: signOut, networkMode: "always" });
  const leave = useMutation({
    mutationFn: (listId: string) => leaveList(listId, session!.user.id),
    networkMode: "always",
    onSuccess: () => queryClient.invalidateQueries({ queryKey: listsQuery.queryKey }),
  });
  /** The list waiting for you to confirm that you want to leave it. */
  const [leaving, setLeaving] = useState<List | null>(null);

  const renderList = useCallback<ListRenderItem<List>>(
    ({ item }) => (
      <SwipeableRow rowKey={item.id} isCard actionLabel="Leave" onAction={() => setLeaving(item)}>
        <PressableFeedback
          testID="list-row"
          accessibilityRole="button"
          accessibilityActions={[{ name: "leave", label: "Leave" }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === "leave") setLeaving(item);
          }}
          onPress={() => router.push({ pathname: "/lists/[id]", params: { id: item.id } })}
        >
          <Card>
            <Card.Body className="gap-1">
              <Card.Title>{item.name}</Card.Title>
              <Card.Description>{describe(item)}</Card.Description>
            </Card.Body>
          </Card>
        </PressableFeedback>
      </SwipeableRow>
    ),
    [],
  );

  const error = lists.error ?? leave.error ?? logOut.error;

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          icon={process.env.EXPO_OS === "ios" ? "ellipsis" : moreVert}
          accessibilityLabel="Options"
        >
          <Stack.Toolbar.MenuAction onPress={() => router.push("/join-list")}>
            Join a list
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction onPress={() => logOut.mutate()}>
            Log out
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>

      <FlashList
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        data={lists.data}
        keyExtractor={keyExtractor}
        onRefresh={() => void lists.refetch()}
        refreshing={lists.isRefetching}
        ItemSeparatorComponent={CardGap}
        contentContainerStyle={contentStyle}
        renderItem={renderList}
        ListHeaderComponent={
          error ? (
            <FieldError className="pb-3" isInvalid>
              {error.message}
            </FieldError>
          ) : undefined
        }
        ListEmptyComponent={
          lists.isLoading ? (
            <Spinner className="self-center p-6" />
          ) : lists.data ? (
            <Typography className="text-muted p-6 text-center">
              No lists yet. Tap + to create one.
            </Typography>
          ) : undefined
        }
      />

      <AddButton label="New list" onPress={() => router.push("/new-list")} />

      <Dialog isOpen={!!leaving} onOpenChange={(isOpen) => !isOpen && setLeaving(null)}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <View className="gap-3">
              <Dialog.Title>Leave {leaving?.name}?</Dialog.Title>
              <Dialog.Description>
                You will need the invite code to rejoin. If you are the last member, the list is
                deleted.
              </Dialog.Description>
              <Button
                testID="confirm-leave"
                variant="danger"
                onPress={() => {
                  if (leaving) leave.mutate(leaving.id);
                  setLeaving(null);
                }}
              >
                Leave
              </Button>
              <Button variant="ghost" onPress={() => setLeaving(null)}>
                Cancel
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </>
  );
}

// Defined outside the screen so FlashList gets the same props on every render.
const contentStyle = { padding: 16 };

const keyExtractor = (list: List) => list.id;

function CardGap() {
  return <View className="h-3" />;
}

function describe(list: List) {
  const count = list.items[0]?.count ?? 0;
  if (count === 0) return "Nothing to buy";
  return count === 1 ? "1 item to buy" : `${count} items to buy`;
}
