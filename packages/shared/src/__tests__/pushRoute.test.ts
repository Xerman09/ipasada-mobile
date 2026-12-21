import { inboxRoute, readPush, resumeKeys, showWhileOpen, staleKeys, tapRoute } from '../push/route';

const id = '0198c0de-1111-7222-8333-444455556666';

test('only our own messages are read, and only a real ride id is kept', () => {
  expect(readPush({ type: 'RIDE_UPDATE', booking_id: id, 'google.message_id': 'x' })).toEqual({ type: 'RIDE_UPDATE', booking_id: id });
  expect(readPush({ type: 'RIDE_UPDATE', booking_id: '../me/delete' })).toEqual({ type: 'RIDE_UPDATE', booking_id: null });
  expect([readPush(null), readPush('x'), readPush({}), readPush({ type: 7 })]).toEqual([null, null, null, null]);
});

test('a passenger tap opens the ride, or the screen it is about', () => {
  const ride = { pathname: '/booking/[id]', params: { id } };
  for (const type of ['RIDE_UPDATE', 'TRIP_MESSAGE', 'RIDE_CHECK', 'ERRAND', 'SCHEDULED_RIDE']) expect(tapRoute('customer', { type, booking_id: id })).toEqual(ride);
  expect(tapRoute('customer', { type: 'SCHEDULED_RIDE' })).toBe('/me/booked-rides');
  expect(tapRoute('customer', { type: 'ACHIEVEMENT' })).toBe('/me/rewards');
  expect(tapRoute('customer', { type: 'ANNOUNCEMENT' })).toBe('/');
  expect(tapRoute('customer', { type: 'PITAKA' })).toBe('/me/pitaka');
  expect(tapRoute('customer', { type: 'SOMETHING_NEW' })).toBe('/me/notifications');
});

test('a driver tap goes to the trip, and an offer stays with its pop-up', () => {
  expect(tapRoute('rider', { type: 'RIDE_OFFER' })).toBeNull();
  for (const type of ['TRIP_MESSAGE', 'TRIP_JOINED', 'RIDE_CHECK']) expect(tapRoute('rider', { type, booking_id: id })).toBe('/trip');
  expect(tapRoute('rider', { type: 'SELFIE_CHECK' })).toBe('/queue');
  expect(tapRoute('rider', { type: 'PAYOUT' })).toBe('/me/payouts');
  expect(tapRoute('rider', { type: 'CONDUCT_NOTICE' })).toBe('/me/conduct');
  expect(tapRoute('rider', { type: 'DOCUMENT_EXPIRING' })).toBe('/me/documents');
});

test('an inbox item without a screen of its own is not tappable', () => {
  expect(inboxRoute('customer', { type: 'TOWN_OPENED' })).toBeNull();
  expect(inboxRoute('rider', { type: 'DRIVER_APPROVED' })).toBeNull();
});

test('nothing shows twice while the app is open', () => {
  const update = { type: 'RIDE_UPDATE', booking_id: id };
  expect(showWhileOpen({ type: 'RIDE_OFFER' }, '/')).toBe(false);
  expect(showWhileOpen(update, `/booking/${id}`)).toBe(false);
  expect(showWhileOpen(update, '/')).toBe(true);
  expect(showWhileOpen({ type: 'TRIP_JOINED' }, '/trip')).toBe(false);
  expect(showWhileOpen({ type: 'TRIP_MESSAGE', booking_id: id }, `/booking/${id}`)).toBe(true);
  expect(showWhileOpen(null, '/')).toBe(true);
});

test('a message refreshes what it is about', () => {
  expect(staleKeys('rider', 'RIDE_OFFER')).toContain('current-offer');
  expect(staleKeys('customer', 'RIDE_UPDATE')).toContain('booking');
  expect(staleKeys('rider', 'DRIVER_APPROVED')).toContain('me');
  expect(staleKeys('rider', 'PAYOUT')).toContain('payouts');
  expect(staleKeys('customer', 'PITAKA')).toContain('pitaka');
  expect(resumeKeys('rider')).toContain('current-offer');
});
