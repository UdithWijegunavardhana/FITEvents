import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAppSelector } from '@/redux/hooks';
import { fixtureEvents } from '../__fixtures__/events';
import { renderWithProviders } from '../test-utils/renderWithProviders';

function Probe() {
  const { mode } = useTheme();
  const bookmarkCount = useAppSelector(state => state.bookmarks.items.length);
  return <Text testID="probe">{`${mode}:${bookmarkCount}`}</Text>;
}

test('provides the theme and a store with the preloaded state', async () => {
  await renderWithProviders(<Probe />, {
    preloadedState: { bookmarks: { items: fixtureEvents } },
  });

  expect(screen.getByTestId('probe')).toHaveTextContent('light:2');
});

test('gives every render its own empty store', async () => {
  const { store } = await renderWithProviders(<Probe />);

  expect(screen.getByTestId('probe')).toHaveTextContent('light:0');
  expect(store.getState().bookmarks.items).toEqual([]);
});
