import { env } from 'node:process';
import { test } from 'uvu';
import * as assert from 'uvu/assert';
import Bandcamp from '../src/index.ts';
import { restoreFetch, stubFetch } from './_fetch.ts';

const api = new Bandcamp({ id: 1, secret: 's' });

test.after.each(restoreFetch);

test('authorized JSON call sends bearer token with JSON headers', async () => {
	const calls = stubFetch(200, { bands: [] });

	await api.getMyBands('tok');

	assert.equal(calls[0]?.[1].headers, {
		Accept: 'application/json',
		'Content-Type': 'application/json',
		Authorization: 'Bearer tok',
	});
});

test('non-JSON 500 resolves to normalized error', async () => {
	stubFetch(500, '<html><body>Internal Server Error</body></html>', { 'Content-Type': 'text/html' });

	const actual = await api.getMyBands('tok');

	assert.equal(actual, { error: true, message: 'HTTP 500' });
});

test('in-body Bandcamp error resolves to normalized error', async () => {
	stubFetch(200, { error: true, error_message: 'band_id is required' });

	const actual = await api.getOrders('tok', { band_id: 1 });

	assert.equal(actual, { error: true, message: 'band_id is required' });
});

test('OAuth HTTP error resolves to normalized error', async () => {
	stubFetch(401, { error: 'invalid_client', error_description: 'Client authentication failed' });

	const actual = await api.getClientCredentials();

	assert.equal(actual, { error: true, message: 'Client authentication failed' });
});

test('OAuth error without description keeps the error code', async () => {
	stubFetch(400, { error: 'invalid_grant' });

	const actual = await api.refreshToken('r');

	assert.equal(actual, { error: true, message: 'invalid_grant' });
});

test('refreshToken sends the refresh_token grant, form-encoded', async () => {
	const calls = stubFetch(200, { ok: true });

	await api.refreshToken('r/1');

	assert.is(calls[0]?.[0], 'https://bandcamp.com/oauth_token');
	assert.equal(calls[0]?.[1].headers, {
		Accept: 'application/json',
		'Content-Type': 'application/x-www-form-urlencoded',
	});
	assert.is(calls[0]?.[1].body, 'grant_type=refresh_token&client_id=1&client_secret=s&refresh_token=r%2F1');
});

test('Date is sent in UTC as YYYY-MM-DD HH:MM:SS, regardless of TZ', async () => {
	const tz = env.TZ;
	env.TZ = 'America/New_York';
	const calls = stubFetch(200, {});

	try {
		await api.getOrders('tok', { band_id: 1, start_time: new Date('2016-01-31T23:00:00Z') });
	} finally {
		if (tz === undefined) Reflect.deleteProperty(env, 'TZ');
		else env.TZ = tz;
	}

	assert.equal(JSON.parse(String(calls[0]?.[1].body)).start_time, '2016-01-31 23:00:00');
});

test('every dated endpoint formats Dates, passes strings through and leaves the caller object alone', async () => {
	const body = { band_id: 1, start_time: new Date('2016-01-31T23:00:00Z'), end_time: '2016-02-01 00:00:00' };
	const items = [{ id: 1, id_type: 'p' as const, ship_date: new Date('2016-02-29T12:59:59Z') }];
	const calls = stubFetch(200, {});

	await api.getSalesReport('tok', body);
	await api.getMerchDetails('tok', body);
	await api.getOrders('tok', body);
	await api.markDateRangeAsShipped('tok', body);
	await api.updateShipped('tok', items);

	for (const [, init] of calls.slice(0, 4)) {
		assert.equal(JSON.parse(String(init.body)), {
			band_id: 1,
			start_time: '2016-01-31 23:00:00',
			end_time: '2016-02-01 00:00:00',
		});
	}
	assert.is(JSON.parse(String(calls[4]?.[1].body)).items[0].ship_date, '2016-02-29 12:59:59');
	assert.instance(body.start_time, Date);
	assert.instance(items[0]?.ship_date, Date);
});

test('sales report defaults to v4 and still honors a pinned version', async () => {
	const calls = stubFetch(200, { report: [] });
	const body = { band_id: 1, start_time: '2016-01-01 00:00:00' };

	await api.getSalesReport('tok', body);
	await api.getSalesReport('tok', body, 2);

	assert.is(calls[0]?.[0], 'https://bandcamp.com/api/sales/4/sales_report');
	assert.is(calls[1]?.[0], 'https://bandcamp.com/api/sales/2/sales_report');
});

test('generateSalesReport posts to v4 and returns the token', async () => {
	const calls = stubFetch(200, { token: '1633770804-c3e3910398c0009a2e43a01b286c9a60' });

	const actual = await api.generateSalesReport('tok', {
		band_id: 1633770804,
		start_time: new Date('2021-01-01T00:00:00Z'),
		format: 'csv',
	});

	assert.equal(actual, { token: '1633770804-c3e3910398c0009a2e43a01b286c9a60' });
	assert.is(calls[0]?.[0], 'https://bandcamp.com/api/sales/4/generate_sales_report');
	assert.equal(JSON.parse(String(calls[0]?.[1].body)), {
		band_id: 1633770804,
		start_time: '2021-01-01 00:00:00',
		format: 'csv',
	});
});

test('fetchSalesReport posts the token to v4 and returns the download url', async () => {
	const calls = stubFetch(200, { url: 'https://bandcamp.com/report.csv' });

	const actual = await api.fetchSalesReport('tok', { token: 't-1' });

	assert.equal(actual, { url: 'https://bandcamp.com/report.csv' });
	assert.is(calls[0]?.[0], 'https://bandcamp.com/api/sales/4/fetch_sales_report');
	assert.equal(JSON.parse(String(calls[0]?.[1].body)), { token: 't-1' });
});

test('fetchSalesReport resolves a report that is not ready yet to a normalized error', async () => {
	stubFetch(200, { error: true, error_message: "Report hasn't generated yet" });

	const actual = await api.fetchSalesReport('tok', { token: 't-1' });

	assert.equal(actual, { error: true, message: "Report hasn't generated yet" });
});

test('async sales report methods accept v2', async () => {
	const calls = stubFetch(200, {});

	await api.generateSalesReport('tok', { band_id: 1, start_time: '2021-01-01 00:00:00' }, 2);
	await api.fetchSalesReport('tok', { token: 't-1' }, 2);

	assert.is(calls[0]?.[0], 'https://bandcamp.com/api/sales/2/generate_sales_report');
	assert.is(calls[1]?.[0], 'https://bandcamp.com/api/sales/2/fetch_sales_report');
});

test('getOrders defaults to v4', async () => {
	const calls = stubFetch(200, {});

	await api.getOrders('tok', { band_id: 1 });

	assert.is(calls[0]?.[0], 'https://bandcamp.com/api/merchorders/4/get_orders');
});

test('markDateRangeAsShipped sends only band_id and end_time when that is all it gets', async () => {
	const calls = stubFetch(200, {});

	await api.markDateRangeAsShipped('tok', { band_id: 1, end_time: '2016-01-31 00:00:00' });

	assert.equal(JSON.parse(String(calls[0]?.[1].body)), { band_id: 1, end_time: '2016-01-31 00:00:00' });
});

test('id_type only accepts the documented literals', async () => {
	stubFetch(200, {});

	// @ts-expect-error update_shipped takes 'p' or 's'
	await api.updateShipped('tok', [{ id: 1, id_type: 'x' }]);
	// @ts-expect-error update_shipped takes 'p' or 's', not 'o'
	await api.updateShipped('tok', [{ id: 1, id_type: 'o' }]);
	// @ts-expect-error update_quantities takes 'p' or 'o'
	await api.updateQuantities('tok', [{ id: 1, id_type: 'x', quantity_sold: 0, quantity_available: 1 }]);
	// @ts-expect-error update_sku takes 'p' or 'o'
	await api.updateSKU('tok', [{ id: 1, id_type: 'x', sku: 'A' }]);
	// @ts-expect-error get_orders format is 'csv' or 'json'
	await api.getOrders('tok', { band_id: 1, format: 'xml' });
});

/** A `fetch` that records its calls and answers each with `{}`. */
function recordingFetch() {
	const calls: [string, RequestInit][] = [];

	const fetch = ((url: string, init: RequestInit) => {
		calls.push([url, init]);

		return Promise.resolve(new Response('{}', { status: 200 }));
	}) as typeof globalThis.fetch;

	return { calls, fetch };
}

test('an injected fetch receives the request', async () => {
	// Stubbed so a client that ignores the injected fetch can't reach the network
	stubFetch(200, {});

	const injected = recordingFetch();
	const client = new Bandcamp({ id: 1, secret: 's' }, { fetch: injected.fetch });

	await client.getMyBands('tok');

	const [url, init] = injected.calls[0] ?? ['', {}];

	assert.is(url, 'https://bandcamp.com/api/account/1/my_bands');
	assert.is((init.headers as Record<string, string>).Authorization, 'Bearer tok');
});

test.run();
