import { townNotOpen } from '../api/townNotOpen';

describe('townNotOpen', () => {
  const town = { name: 'Calauan', status: 'SETUP', hotline_phone: '0917 555 0100', waiting: false };

  it('reads the town from a TOWN_NOT_OPEN fare check', () => {
    expect(townNotOpen({ response: { data: { reason: 'TOWN_NOT_OPEN', message: 'x', town } } })).toEqual(town);
  });

  it('is null for other errors and for replies without a town', () => {
    expect(townNotOpen({ response: { data: { reason: 'OUTSIDE_SERVICE_AREA', message: 'x' } } })).toBeNull();
    expect(townNotOpen({ response: { data: { reason: 'TOWN_NOT_OPEN', message: 'x' } } })).toBeNull();
    expect(townNotOpen(new Error('offline'))).toBeNull();
    expect(townNotOpen(null)).toBeNull();
  });
});
