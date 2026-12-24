import share from "@expo/material-symbols/share.xml";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Button, FieldError, Separator, Spinner, Typography } from "heroui-native";
import { useCallback, useMemo } from "react";
import { Share, View } from "react-native";

import { AddButton } from "@/components/add-button";
import { ItemRow } from "@/components/item-row";
import { groupItems, type Row } from "@/lib/group-items";
import { itemsQuery, listQuery, useDeleteItems, useListUpdates, useToggleItem } from "@/lib/lists";

export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const list = useQuery(listQuery(id));
  const items = useQuery(itemsQuery(id));
  useListUpdates(id);
  const { mutate: toggleItem, error: toggleError } = useToggleItem(id);
  const { mutate: deleteItems, error: deleteError } = useDeleteItems(id);

  const rows = useMemo(() => items.data && groupItems(items.data), [items.data]);

  const renderRow = useCallback<ListRenderItem<Row>>(
    ({ item: row }) =>
      row.type === "header" ? (
        <Typography
          accessibilityRole="header"
          className="text-muted px-4 pt-5 pb-1 text-sm font-semibold"
        >
          {row.title}
        </Typography>
      ) : (
        <ItemRow
          item={row.item}
          onToggle={() => toggleItem({ item: row.item })}
          onDelete={() => deleteItems({ ids: [row.item.id] })}
        />
      ),
    [toggleItem, deleteItems],
  );

  if (list.data === null) {
    return (
      <View className="bg-background flex-1 items-center justify-center p-6">
        <Typography>This list is no longer available.</Typography>
      </View>
    );
  }

  const checkedIds = items.data?.filter((item) => item.is_checked).map((item) => item.id) ?? [];
  const members = list.data?.list_members[0]?.count;
  const error = items.error ?? list.error ?? toggleError ?? deleteError;

  function shareList() {
    if (!list.data) return;
    void Share.share({
      message: `Join my grocery list "${list.data.name}" with the code ${list.data.invite_code}`,
    });
  }

  return (
    <>
      <Stack.Screen options={{ title: list.data?.name ?? "List" }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon={process.env.EXPO_OS === "ios" ? "square.and.arrow.up" : share}
          accessibilityLabel="Share invite code"
          onPress={shareList}
        />
      </Stack.Toolbar>

      <FlashList
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        // Checked items move to the bottom; don't scroll along with them.
        maintainVisibleContentPosition={{ disabled: true }}
        data={rows}
        keyExtractor={keyExtractor}
        onRefresh={() => void items.refetch()}
        refreshing={items.isRefetching}
        ItemSeparatorComponent={RowSeparator}
        renderItem={renderRow}
        getItemType={getItemType}
        ListHeaderComponent={
          error ? (
            <FieldError className="p-4" isInvalid>
              {error.message}
            </FieldError>
          ) : undefined
        }
        ListEmptyComponent={
          items.isLoading ? (
            <Spinner className="self-center p-6" />
          ) : items.data ? (
            <Typography className="text-muted p-6 text-center">
              Nothing to buy yet. Tap + to add an item.
            </Typography>
          ) : undefined
        }
        ListFooterComponent={
          list.data ? (
            <View className="gap-2 p-4">
              {checkedIds.length > 0 && (
                <Button
                  testID="clear-checked"
                  variant="ghost"
                  onPress={() => deleteItems({ ids: checkedIds })}
                >
                  Clear checked items
                </Button>
              )}
              <Typography className="text-muted text-center">
                {members === 1 ? "Only you so far" : `${members} people`} · Invite code{" "}
                {list.data.invite_code}
              </Typography>
            </View>
          ) : undefined
        }
      />

      <AddButton
        label="Add item"
        onPress={() => router.push({ pathname: "/add-item", params: { listId: id } })}
      />
    </>
  );
}

const keyExtractor = (row: Row) => row.id;

// Headers and items are recycled separately.
const getItemType = (row: Row) => row.type;

// Lines go between items, not around the category headers.
function RowSeparator({ leadingItem, trailingItem }: { leadingItem: Row; trailingItem: Row }) {
  if (leadingItem.type !== "item" || trailingItem.type !== "item") return null;
  return <Separator className="ml-4" />;
}
