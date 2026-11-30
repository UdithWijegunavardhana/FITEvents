export const LIVE_UPDATES_TITLE = 'Live updates';

export const LIVE_UPDATES_LABELS = {
  received: (count: number) => `Updates received: ${count}`,
  cached: (count: number) => `Updates in memory: ${count}`,
  appState: (state: string) => `App state: ${state}`,
  latest: 'Latest updates',
  photos: 'Photos',
  update: (id: number) => `Update #${id}`,
  photo: (index: number) => `Photo ${index}`,
};

export const UPDATE_INTERVAL_MS = 1000;
export const UPDATE_PAYLOAD_SIZE = 1000;
export const MAX_CACHED_UPDATES = 50;
export const VISIBLE_UPDATES = 3;
export const PHOTO_COUNT = 10;
export const PHOTO_SIZE = 96;
