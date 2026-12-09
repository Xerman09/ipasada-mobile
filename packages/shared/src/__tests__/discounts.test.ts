/// <reference types="jest" />
// The discounts shown on the fare sheet must match what the server charges.
import { pointsDiscount, type RewardVoucher, voucherDiscount } from '../api';

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('../services/apiClient', () => ({ apiClient: {}, newIdempotencyKey: () => 'key' }));

const voucher = (v: Partial<RewardVoucher>): RewardVoucher => ({
  id: 'v1',
  source: 'PROMO',
  label: 'Promo',
  amount_off: null,
  percent_off: null,
  max_off: null,
  min_fare: null,
  toda_id: null,
  description: '',
  expires_at: '2027-01-01',
  ...v,
});

describe('voucherDiscount', () => {
  it('takes a fixed amount off', () => {
    expect(voucherDiscount(voucher({ amount_off: 10 }), 50)).toBe(10);
  });

  it('never takes off more than the fare', () => {
    expect(voucherDiscount(voucher({ amount_off: 80 }), 50)).toBe(50);
  });

  it('takes a percent off, rounded to the centavo', () => {
    expect(voucherDiscount(voucher({ percent_off: 15 }), 47)).toBe(7.05);
    expect(voucherDiscount(voucher({ percent_off: 10 }), 33.33)).toBe(3.33);
  });

  it('stops at the most it may take off', () => {
    expect(voucherDiscount(voucher({ percent_off: 50, max_off: 20 }), 100)).toBe(20);
  });

  it('gives nothing (null) below the minimum fare', () => {
    expect(voucherDiscount(voucher({ amount_off: 10, min_fare: 60 }), 59.99)).toBeNull();
    expect(voucherDiscount(voucher({ amount_off: 10, min_fare: 60 }), 60)).toBe(10);
  });
});

describe('pointsDiscount', () => {
  const points = { balance: 250, per_ride: 10, per_block: 100, block_pesos: 5, worth: 10, history: [] };

  it('spends whole blocks only', () => {
    expect(pointsDiscount(points, 50)).toBe(10);
  });

  it('never goes over the fare', () => {
    expect(pointsDiscount({ ...points, balance: 10_000 }, 12)).toBe(10);
  });

  it('gives nothing with too few points or a broken setup', () => {
    expect(pointsDiscount({ ...points, balance: 99 }, 50)).toBe(0);
    expect(pointsDiscount({ ...points, per_block: 0 }, 50)).toBe(0);
    expect(pointsDiscount({ ...points, block_pesos: 0 }, 50)).toBe(0);
  });
});
