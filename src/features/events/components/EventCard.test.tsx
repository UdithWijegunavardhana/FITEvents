import { fireEvent, screen } from '@testing-library/react-native';
import { BOOKMARK_LABELS } from '@/features/bookmarks/constants';
import { bookmarksSagaActions } from '@/features/bookmarks/saga/bookmarksSagaActions';
import { EventCard } from '@/features/events/components/EventCard';
import { fixtureEvents } from '../../../../__fixtures__/events';
import {
  createTestStore,
  renderWithProviders,
} from '../../../../test-utils/renderWithProviders';

const [event] = fixtureEvents;

describe('EventCard', () => {
  test('shows the title, category and venue', async () => {
    await renderWithProviders(<EventCard event={event} onPress={jest.fn()} />);

    expect(screen.getByText(event.title)).toBeOnTheScreen();
    expect(screen.getByText('Workshop')).toBeOnTheScreen();
    expect(screen.getByText(/Computer Lab 3/)).toBeOnTheScreen();
  });

  test('calls onPress when the card is pressed', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<EventCard event={event} onPress={onPress} />);

    await fireEvent.press(screen.getByTestId(`event-card-${event.id}`));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith(event.id);
  });

  test('dispatches a bookmark toggle when the bookmark is pressed', async () => {
    const onPress = jest.fn();
    const store = createTestStore();
    const dispatch = jest.spyOn(store, 'dispatch');
    await renderWithProviders(<EventCard event={event} onPress={onPress} />, {
      store,
    });

    await fireEvent.press(screen.getByTestId(`bookmark-toggle-${event.id}`));

    expect(dispatch).toHaveBeenCalledWith(bookmarksSagaActions.toggle(event));
    expect(onPress).not.toHaveBeenCalled();
  });

  test('offers to remove the bookmark when the event is already bookmarked', async () => {
    await renderWithProviders(<EventCard event={event} onPress={jest.fn()} />, {
      preloadedState: { bookmarks: { items: [event] } },
    });

    expect(
      screen.getByLabelText(BOOKMARK_LABELS.remove(event.title)),
    ).toBeOnTheScreen();
    expect(
      screen.queryByLabelText(BOOKMARK_LABELS.add(event.title)),
    ).not.toBeOnTheScreen();
  });
});
