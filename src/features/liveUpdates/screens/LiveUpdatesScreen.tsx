import { useEffect, useState } from 'react';
import {
  AppState,
  FlatList,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  LIVE_UPDATES_LABELS,
  PHOTO_COUNT,
  PHOTO_SIZE,
  UPDATE_INTERVAL_MS,
  UPDATE_PAYLOAD_SIZE,
  VISIBLE_UPDATES,
} from '@/features/liveUpdates/constants';
import type { LiveUpdate } from '@/features/liveUpdates/types';
import { radius, spacing, typography, useColors } from '@/theme';

// LEAK: module-level array that only ever grows. It outlives the screen, so every update ever received stays in memory.
const updateCache: LiveUpdate[] = [];
let nextUpdateId = 1;

function createUpdate(): LiveUpdate {
  const id = nextUpdateId++;
  return {
    id,
    receivedAt: Date.now(),
    payload: Array.from({ length: UPDATE_PAYLOAD_SIZE }, (_, index) => ({
      index,
      label: `update-${id}-item-${index}`,
    })),
  };
}

// LEAK: full-resolution photos (2400 x 1600) that are only shown as 96 x 96 thumbnails. Each one is decoded at its full size.
const photoUri = (index: number) =>
  `https://picsum.photos/seed/live-update-${index}/2400/1600`;

const photos = Array.from({ length: PHOTO_COUNT }, (_, index) => index);

export function LiveUpdatesScreen() {
  const colors = useColors();
  const [latest, setLatest] = useState<LiveUpdate[]>([]);
  const [receivedCount, setReceivedCount] = useState(0);
  const [cachedCount, setCachedCount] = useState(0);
  const [appState, setAppState] = useState<string>(
    AppState.currentState ?? 'unknown',
  );

  useEffect(() => {
    // LEAK: the interval is never cleared. After you leave the screen it keeps running, and every visit starts one more.
    setInterval(() => {
      updateCache.push(createUpdate());
      setLatest(updateCache.slice(-VISIBLE_UPDATES));
      setReceivedCount(nextUpdateId - 1);
      setCachedCount(updateCache.length);
    }, UPDATE_INTERVAL_MS);

    // LEAK: the subscription is thrown away, so the listener is never removed. It keeps setAppState, and with it this whole screen, alive.
    AppState.addEventListener('change', setAppState);
  }, []);

  return (
    <View
      testID="live-updates-screen"
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <FlatList
        testID="live-updates-photos"
        data={photos}
        keyExtractor={index => String(index)}
        initialNumToRender={PHOTO_COUNT}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text testID="live-updates-received" style={{ color: colors.text }}>
              {LIVE_UPDATES_LABELS.received(receivedCount)}
            </Text>
            <Text testID="live-updates-cached" style={{ color: colors.text }}>
              {LIVE_UPDATES_LABELS.cached(cachedCount)}
            </Text>
            <Text style={{ color: colors.textSecondary }}>
              {LIVE_UPDATES_LABELS.appState(appState)}
            </Text>
            <Text
              accessibilityRole="header"
              style={[styles.sectionTitle, { color: colors.text }]}
            >
              {LIVE_UPDATES_LABELS.latest}
            </Text>
            {latest.map(update => (
              <Text key={update.id} style={{ color: colors.textSecondary }}>
                {LIVE_UPDATES_LABELS.update(update.id)}
              </Text>
            ))}
            <Text
              accessibilityRole="header"
              style={[styles.sectionTitle, { color: colors.text }]}
            >
              {LIVE_UPDATES_LABELS.photos}
            </Text>
          </View>
        }
        renderItem={({ item: index }) => (
          <View style={styles.photoRow}>
            <Image
              testID={`live-updates-photo-${index}`}
              source={{ uri: photoUri(index) }}
              accessibilityLabel={LIVE_UPDATES_LABELS.photo(index)}
              style={[styles.photo, { backgroundColor: colors.border }]}
            />
            <Text style={{ color: colors.text }}>
              {LIVE_UPDATES_LABELS.photo(index)}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  header: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.heading,
    marginTop: spacing.md,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  photo: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: radius.md,
  },
});
