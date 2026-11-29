import { env } from 'node:process';
import isCI from 'is-in-ci';
import symbols from 'log-symbols';
import { test } from 'uvu';
import * as assert from 'uvu/assert';
import Bandcamp from '../src/index.ts';

const api = new Bandcamp({
	id: String(env.BANDCAMP_CLIENT_ID),
	secret: String(env.BANDCAMP_CLIENT_SECRET),
});

const date = new Date();
const start_time = new Date('2018-01-01');
const band_id = Number(env.BANDCAMP_BAND_ID);
const package_ids = String(env.BANDCAMP_PACKAGE_IDS).split('|');

let BANDCAMP_ACCESS_TOKEN: string;
let BANDCAMP_REFRESH_TOKEN: string;

test.before(() => {
	if (isCI) {
		return;
	}

	console.log(/* let it breathe */);
	console.group('Environment Variables:');
	console.info(symbols.info, 'BANDCAMP_CLIENT_ID:', env.BANDCAMP_CLIENT_ID);
	console.info(symbols.info, 'BANDCAMP_CLIENT_SECRET:', printSecret(String(env.BANDCAMP_CLIENT_SECRET)));
	console.info(symbols.info, 'BANDCAMP_BAND_ID:', env.BANDCAMP_BAND_ID);
	console.info(symbols.info, 'BANDCAMP_SALE_ID:', env.BANDCAMP_SALE_ID);
	console.info(symbols.info, 'BANDCAMP_PACKAGE_IDS:', package_ids);
	console.groupEnd();
	console.log(/* let it breathe */);
	console.log('Running tests:');
});

test('BANDCAMP_CLIENT_ID', () => {
	const actual = String(env.BANDCAMP_CLIENT_ID);

	assert.not.equal(actual, undefined);
});

test('BANDCAMP_CLIENT_SECRET', () => {
	const actual = String(env.BANDCAMP_CLIENT_SECRET);

	assert.is(actual.length > 0, true);
});

test('BANDCAMP_BAND_ID', () => {
	const actual = String(env.BANDCAMP_BAND_ID);

	assert.is(actual.length > 0, true);
});

test('BANDCAMP_SALE_ID', () => {
	const actual = String(env.BANDCAMP_SALE_ID);

	assert.is(actual.length > 0, true);
});

test('BANDCAMP_PACKAGE_IDS', () => {
	const actual = String(env.BANDCAMP_PACKAGE_IDS);

	assert.not.equal(actual, undefined);
});

test('client_credentials', async () => {
	const actual = await api.getClientCredentials();

	if ('error' in actual) {
		throw new Error(actual.message);
	}

	BANDCAMP_ACCESS_TOKEN = actual.access_token;
	BANDCAMP_REFRESH_TOKEN = actual.refresh_token;

	assert.is(actual.ok, true);
});

test('refresh_token', async () => {
	const actual = await api.refreshToken(BANDCAMP_REFRESH_TOKEN);

	if ('error' in actual) {
		throw new Error(actual.message);
	}

	BANDCAMP_ACCESS_TOKEN = actual.access_token;
	BANDCAMP_REFRESH_TOKEN = actual.refresh_token;

	assert.is(actual.ok, true);
});

test('my_bands', async () => {
	const actual = await api.getMyBands(BANDCAMP_ACCESS_TOKEN);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		throw new Error('Test failed');
	}

	assert.ok(Array.isArray(actual.bands) && actual.bands.length > 0);
});

test('sales_report', async () => {
	const body = {
		band_id: band_id,
		start_time: start_time,
	};

	const actual = await api.getSalesReport(BANDCAMP_ACCESS_TOKEN, body);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		throw new Error('Test failed');
	}

	assert.ok(Array.isArray(actual.report));
});

test('get_merch_details', async () => {
	const body = {
		band_id: band_id,
		start_time: start_time,
	};

	const actual = await api.getMerchDetails(BANDCAMP_ACCESS_TOKEN, body);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		throw new Error('Test failed');
	}

	assert.is(actual.success, true);
});

test('get_shipping_origin_details', async () => {
	const body = {
		band_id: band_id,
	};

	const actual = await api.getShippingOriginDetails(BANDCAMP_ACCESS_TOKEN, body);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		return;
	}

	assert.is(actual.success, true);
});

test('get_orders', async () => {
	const body = {
		band_id: band_id,
	};

	const actual = await api.getOrders(BANDCAMP_ACCESS_TOKEN, body);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		return;
	}

	assert.is(actual.success, true);
});

test('mark_date_range_as_shipped', async () => {
	const body = {
		band_id: band_id,
		end_time: date,
		email_notifications: false,
	};

	const actual = await api.markDateRangeAsShipped(BANDCAMP_ACCESS_TOKEN, body);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		throw new Error('Test failed');
	}

	assert.is(actual.success, true);
});

test('update_quantities', async () => {
	const items = [
		{
			id: Number(package_ids[0]),
			id_type: 'p' as const,
			quantity_available: 0,
			quantity_sold: 0,
		},
	];

	const actual = await api.updateQuantities(BANDCAMP_ACCESS_TOKEN, items);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		throw new Error('Test failed');
	}

	assert.is(actual.success, true);
});

test('update_sku', async () => {
	const items = [
		{
			id: Number(package_ids[0]),
			id_type: 'p' as const,
			sku: 'TEST_SKU',
		},
	];

	const actual = await api.updateSKU(BANDCAMP_ACCESS_TOKEN, items);

	if ('error' in actual) {
		if (!isCI) {
			console.log(actual);
		}

		throw new Error('Test failed');
	}

	assert.is(actual.success, true);
});

test.run();

const printSecret = (input: string) => {
	if (input.length <= 9) {
		return input;
	}

	return `${input.slice(0, 6)}...${input.slice(-6)}`;
};
