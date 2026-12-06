import bookmarksReducer, {
  setBookmarks,
  toggleBookmark,
} from '@/features/bookmarks/redux/bookmarksSlice';
import { fixtureEvents } from '../../../../__fixtures__/events';

const [first, second] = fixtureEvents;
const initial = bookmarksReducer(undefined, { type: '@@INIT' });

describe('bookmarksSlice', () => {
  test('starts with no bookmarks', () => {
    expect(initial).toEqual({ items: [] });
  });

  test('setBookmarks replaces the list', () => {
    const state = bookmarksReducer(initial, setBookmarks([first, second]));

    expect(state.items).toEqual([first, second]);
    expect(bookmarksReducer(state, setBookmarks([])).items).toEqual([]);
  });

  test('toggleBookmark adds an event that is not bookmarked', () => {
    const state = bookmarksReducer(initial, toggleBookmark(first));

    expect(state.items).toEqual([first]);
  });

  test('toggleBookmark puts the newest bookmark first', () => {
    const afterFirst = bookmarksReducer(initial, toggleBookmark(first));
    const afterSecond = bookmarksReducer(afterFirst, toggleBookmark(second));

    expect(afterSecond.items.map(item => item.id)).toEqual([
      second.id,
      first.id,
    ]);
  });

  test('toggleBookmark removes an event that is already bookmarked', () => {
    const bookmarked = bookmarksReducer(initial, setBookmarks([second, first]));
    const state = bookmarksReducer(bookmarked, toggleBookmark(second));

    expect(state.items).toEqual([first]);
  });

  test('toggleBookmark does not change the previous state', () => {
    const before = bookmarksReducer(initial, toggleBookmark(first));

    bookmarksReducer(before, toggleBookmark(second));

    expect(before.items).toEqual([first]);
  });
});
