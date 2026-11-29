import { test } from 'uvu';
import * as assert from 'uvu/assert';
import Bandcamp from '../src/index.ts';
import { restoreFetch, stubFetch } from './_fetch.ts';

const api = new Bandcamp({ id: 1, secret: 's' });

test.after.each(restoreFetch);

test('authorized JSON call sends bearer token with JSON headers', async () => {
	const calls = stubFetch(200, { bands: [] });

	await api.getMyBands('tok');

	assert.equal(calls[0][1].headers, {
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

	assert.is(calls[0][0], 'https://bandcamp.com/oauth_token');
	assert.equal(calls[0][1].headers, {
		Accept: 'application/json',
		'Content-Type': 'application/x-www-form-urlencoded',
	});
	assert.is(calls[0][1].body, 'grant_type=refresh_token&client_id=1&client_secret=s&refresh_token=r%2F1');
});

test.run();
