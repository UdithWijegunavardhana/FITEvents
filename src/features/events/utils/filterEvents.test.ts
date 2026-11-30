import { filterEvents } from '@/features/events/utils/filterEvents';
import { fixtureEvents } from '../../../../__fixtures__/events';

const [workshop, talk] = fixtureEvents;

describe('filterEvents', () => {
  test('returns every event when there is no category and no query', () => {
    expect(filterEvents(fixtureEvents, null, '')).toEqual(fixtureEvents);
  });

  test('keeps only the selected category', () => {
    expect(filterEvents(fixtureEvents, 'talk', '')).toEqual([talk]);
    expect(filterEvents(fixtureEvents, 'hackathon', '')).toEqual([]);
  });

  test('matches the query against the title', () => {
    expect(filterEvents(fixtureEvents, null, 'payments')).toEqual([talk]);
  });

  test('matches the query against the venue', () => {
    expect(filterEvents(fixtureEvents, null, 'computer lab')).toEqual([
      workshop,
    ]);
  });

  test('matches the query against the organiser', () => {
    expect(filterEvents(fixtureEvents, null, 'faculty of it')).toEqual([talk]);
  });

  test('ignores case and surrounding spaces in the query', () => {
    expect(filterEvents(fixtureEvents, null, '  AUDITORIUM  ')).toEqual([talk]);
  });

  test('treats a query of only spaces as no query', () => {
    expect(filterEvents(fixtureEvents, null, '   ')).toEqual(fixtureEvents);
  });

  test('applies the category and the query together', () => {
    expect(filterEvents(fixtureEvents, 'workshop', 'society')).toEqual([
      workshop,
    ]);
    expect(filterEvents(fixtureEvents, 'workshop', 'auditorium')).toEqual([]);
  });

  test('returns an empty list when nothing matches', () => {
    expect(filterEvents(fixtureEvents, null, 'zzz')).toEqual([]);
  });

  test('does not change the list it was given', () => {
    const original = [...fixtureEvents];

    filterEvents(fixtureEvents, 'talk', 'payments');

    expect(fixtureEvents).toEqual(original);
  });
});
