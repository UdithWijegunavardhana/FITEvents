import { fireEvent, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { API_ERRORS } from '@/api/constants';
import { useGetEventsQuery } from '@/features/events/api/events.api';
import { EVENTS_EMPTY, EVENTS_NO_MATCH } from '@/features/events/constants';
import { HomeScreen } from '@/features/events/screens/HomeScreen';
import { ROUTES } from '@/navigation/routes';
import { fixtureEvents } from '../../../../__fixtures__/events';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

jest.mock('@/features/events/api/events.api', () => ({
  useGetEventsQuery: jest.fn(),
}));

type HomeScreenProps = ComponentProps<typeof HomeScreen>;
type EventsQuery = ReturnType<typeof useGetEventsQuery>;

const [workshop, talk] = fixtureEvents;
const navigate = jest.fn();
const refetch = jest.fn();
const screenProps = {
  navigation: { navigate },
  route: { key: 'home', name: ROUTES.HOME },
} as unknown as HomeScreenProps;

function mockEventsQuery(state: Partial<EventsQuery>) {
  jest.mocked(useGetEventsQuery).mockReturnValue({
    data: undefined,
    error: undefined,
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch,
    ...state,
  } as unknown as EventsQuery);
}

function renderHome() {
  return renderWithProviders(<HomeScreen {...screenProps} />);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('HomeScreen', () => {
  test('shows a loading indicator while the events load', async () => {
    mockEventsQuery({ isLoading: true, isFetching: true });

    await renderHome();

    expect(screen.getByTestId('events-loading')).toBeOnTheScreen();
    expect(screen.queryByTestId('event-list')).not.toBeOnTheScreen();
  });

  test('shows the error and retries when "Try again" is pressed', async () => {
    mockEventsQuery({
      isError: true,
      error: { status: 'FETCH_ERROR', error: 'Network request failed' },
    });

    await renderHome();

    expect(screen.getByTestId('events-error')).toBeOnTheScreen();
    expect(screen.getByText(API_ERRORS.network)).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('retry-button'));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  test('keeps showing the events when a refresh fails', async () => {
    mockEventsQuery({
      data: fixtureEvents,
      isError: true,
      error: { status: 'FETCH_ERROR', error: 'Network request failed' },
    });

    await renderHome();

    expect(screen.queryByTestId('events-error')).not.toBeOnTheScreen();
    expect(screen.getByTestId(`event-card-${workshop.id}`)).toBeOnTheScreen();
  });

  test('shows the empty state when there are no events', async () => {
    mockEventsQuery({ data: [] });

    await renderHome();

    expect(screen.getByTestId('events-empty')).toBeOnTheScreen();
    expect(screen.getByText(EVENTS_EMPTY.title)).toBeOnTheScreen();
  });

  test('lists the events and opens the one that is pressed', async () => {
    mockEventsQuery({ data: fixtureEvents });

    await renderHome();

    expect(screen.getByTestId(`event-card-${workshop.id}`)).toBeOnTheScreen();
    expect(screen.getByTestId(`event-card-${talk.id}`)).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(`event-card-${talk.id}`));

    expect(navigate).toHaveBeenCalledWith(ROUTES.EVENT_DETAIL, {
      eventId: talk.id,
    });
  });

  test('filters the list by category', async () => {
    mockEventsQuery({ data: fixtureEvents });

    await renderHome();
    await fireEvent.press(screen.getByTestId('filter-talk'));

    expect(screen.getByTestId(`event-card-${talk.id}`)).toBeOnTheScreen();
    expect(
      screen.queryByTestId(`event-card-${workshop.id}`),
    ).not.toBeOnTheScreen();
  });

  test('shows the no-match message when the search finds nothing', async () => {
    mockEventsQuery({ data: fixtureEvents });

    await renderHome();
    await fireEvent.changeText(screen.getByTestId('search-input'), 'zzz');

    expect(screen.getByText(EVENTS_NO_MATCH.title)).toBeOnTheScreen();
    expect(
      screen.queryByTestId(`event-card-${workshop.id}`),
    ).not.toBeOnTheScreen();
  });
});
