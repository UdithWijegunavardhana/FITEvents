import { act, screen } from '@testing-library/react-native';
import { AppState, PixelRatio } from 'react-native';
import {
  LIVE_UPDATES_LABELS,
  MAX_CACHED_UPDATES,
  PHOTO_SIZE,
  UPDATE_INTERVAL_MS,
} from '@/features/liveUpdates/constants';
import { LiveUpdatesScreen } from '@/features/liveUpdates/screens/LiveUpdatesScreen';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

function readCount(testID: string) {
  const text = screen.getByTestId(testID).props.children as string;
  return Number(text.replace(/\D+/g, ''));
}

async function tick(seconds: number) {
  await act(async () => {
    jest.advanceTimersByTime(seconds * UPDATE_INTERVAL_MS);
  });
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('LiveUpdatesScreen', () => {
  test('receives one update per interval', async () => {
    await renderWithProviders(<LiveUpdatesScreen />);
    const before = readCount('live-updates-received');

    await tick(3);

    expect(readCount('live-updates-received')).toBe(before + 3);
  });

  test('stops receiving updates after the screen is left', async () => {
    const first = await renderWithProviders(<LiveUpdatesScreen />);
    await tick(3);
    const received = readCount('live-updates-received');
    await first.unmount();

    await tick(10);
    await renderWithProviders(<LiveUpdatesScreen />);
    await tick(1);

    expect(readCount('live-updates-received')).toBe(received + 1);
  });

  test('removes the app state listener when the screen is left', async () => {
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove });
    const { unmount } = await renderWithProviders(<LiveUpdatesScreen />);

    expect(remove).not.toHaveBeenCalled();

    await unmount();

    expect(remove).toHaveBeenCalledTimes(1);
  });

  test('keeps only the most recent updates in memory', async () => {
    await renderWithProviders(<LiveUpdatesScreen />);

    await tick(MAX_CACHED_UPDATES * 3);

    expect(screen.getByTestId('live-updates-cached')).toHaveTextContent(
      LIVE_UPDATES_LABELS.cached(MAX_CACHED_UPDATES),
    );
    expect(readCount('live-updates-received')).toBeGreaterThan(
      MAX_CACHED_UPDATES,
    );
  });

  test('loads photos at the size they are shown, not at full resolution', async () => {
    await renderWithProviders(<LiveUpdatesScreen />);
    const photo = screen.getByTestId('live-updates-photo-0');
    const pixels = PixelRatio.getPixelSizeForLayoutSize(PHOTO_SIZE);

    expect(photo.props.source.uri).toMatch(new RegExp(`/${pixels}/${pixels}$`));
    expect(photo.props.resizeMethod).toBe('resize');
  });
});
