import { scrubBreadcrumb, scrubEvent, scrubText, scrubUrl } from '../services/errorScrub';

describe('error report scrubbing', () => {
  it('hides phone numbers in every common form', () => {
    expect(scrubText('No account for +639171234567')).toBe('No account for [phone]');
    expect(scrubText('call 09171234567 or 0917-123-4567')).toBe('call [phone] or [phone]');
    expect(scrubText('639171234567')).toBe('[phone]');
  });

  it('hides coordinates but keeps ordinary numbers', () => {
    expect(scrubText('at 14.59951,120.98422')).toBe('at [coord],[coord]');
    expect(scrubText('fare 45.50 for 2.3 km, code 404')).toBe('fare 45.50 for 2.3 km, code 404');
  });

  it('drops query strings from URLs', () => {
    expect(scrubUrl('https://api.example.ph/api/v1/estimate?lat=14.5995&lng=120.9842')).toBe('https://api.example.ph/api/v1/estimate');
  });

  it('removes the user, extra data, request body and device name', () => {
    const event = scrubEvent({
      message: 'Failed for 09171234567',
      user: { id: 'u1', username: 'Juan Dela Cruz' },
      extra: { body: { phone_number: '+639171234567' } },
      request: { url: 'https://x/api?phone=0917', data: '{"lat":14.5}', headers: { Authorization: 'Bearer t' } },
      contexts: { device: { name: "Juan's phone", model: 'Redmi 9' }, os: { name: 'Android' } },
      exception: { values: [{ value: 'Bad point 14.59951' }] },
    });
    expect(event.user).toBeUndefined();
    expect(event.extra).toBeUndefined();
    expect(event.request).toEqual({ url: 'https://x/api' });
    expect(event.contexts).toEqual({ device: { model: 'Redmi 9' }, os: { name: 'Android' } });
    expect(event.message).toBe('Failed for [phone]');
    expect(event.exception?.values?.[0].value).toBe('Bad point [coord]');
  });

  it('keeps only the URL, method and status of request breadcrumbs', () => {
    const crumb = scrubBreadcrumb({
      category: 'xhr',
      data: { url: 'https://x/api/v1/driver/location?lat=14.12345', method: 'POST', status_code: 500, body: '{"lat":14.12345}' },
    });
    expect(crumb.data).toEqual({ url: 'https://x/api/v1/driver/location', method: 'POST', status_code: 500 });
  });
});
