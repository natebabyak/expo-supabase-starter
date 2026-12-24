import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Card, PressableFeedback } from "heroui-native";
import { FlatList, View } from "react-native";

import { AddButton } from "@/components/add-button";
import { OfflineBanner } from "@/components/offline-banner";
import { Empty, ErrorMessage, Loading } from "@/components/states";
import { t } from "@/lib/i18n";
import { useMarkInteractive } from "@/lib/monitoring";
import { type Note, notesQuery } from "@/lib/notes";
import { useRefreshOnFocus } from "@/lib/use-refresh-on-focus";

const openNote = (id: string) => router.push({ pathname: "/notes/[id]", params: { id } });

export default function NotesScreen() {
  const notes = useQuery(notesQuery);
  useRefreshOnFocus(notesQuery.queryKey);
  useMarkInteractive();

  return (
    <>
      <FlatList
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-3 p-4"
        data={notes.data}
        keyExtractor={(note) => note.id}
        renderItem={({ item }) => <NoteCard note={item} />}
        onRefresh={() => void notes.refetch()}
        refreshing={notes.isRefetching}
        ListHeaderComponent={
          <View>
            <OfflineBanner />
            {notes.error && (
              <ErrorMessage error={notes.error} onRetry={() => void notes.refetch()} />
            )}
          </View>
        }
        ListEmptyComponent={
          notes.isLoading ? (
            <Loading />
          ) : notes.data ? (
            <Empty title={t.notes.empty} hint={t.notes.emptyHint} />
          ) : undefined
        }
      />
      <AddButton label={t.notes.new} onPress={() => openNote("new")} />
    </>
  );
}

function NoteCard({ note }: { note: Note }) {
  return (
    <PressableFeedback accessibilityRole="button" onPress={() => openNote(note.id)}>
      <Card>
        <Card.Body className="gap-1">
          <Card.Title numberOfLines={1}>{note.title}</Card.Title>
          {!!note.body && <Card.Description numberOfLines={2}>{note.body}</Card.Description>}
        </Card.Body>
      </Card>
    </PressableFeedback>
  );
}
