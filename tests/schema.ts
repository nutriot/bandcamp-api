import { test } from 'uvu';
import * as assert from 'uvu/assert';
import * as v from 'valibot';
import type { z } from 'zod';
import * as vb from '../src/schema/valibot.ts';
import * as zd from '../src/schema/zod.ts';

const accepts = (name: keyof typeof zd, key: 'requestBody' | 'response', input: unknown) => {
	const zodResult = (zd[name][key] as z.ZodTypeAny).safeParse(input);
	const valibotResult = v.safeParse(vb[name][key] as v.GenericSchema, input);

	assert.ok(zodResult.success, `zod rejected: ${JSON.stringify(zodResult.error?.issues)}`);
	assert.ok(valibotResult.success, `valibot rejected: ${JSON.stringify(valibotResult.issues)}`);
};

test('zod and valibot expose the same schemas', () => {
	const shape = (mod: object) =>
		Object.entries(mod).map(([name, s]) => [
			name,
			Object.keys(s),
			Object.keys(s.requestBody?.shape ?? s.requestBody?.entries ?? {}),
		]);

	assert.equal(shape(vb), shape(zd));
});

test('my_bands response with label member_bands array', () => {
	accepts('getMyBands', 'response', {
		bands: [
			{ subdomain: 'artist', band_id: 1, name: 'Artist' },
			{
				subdomain: 'label',
				band_id: 2,
				name: 'Label',
				member_bands: [
					{ subdomain: 'a', band_id: 3, name: 'A' },
					{ subdomain: 'b', band_id: 4, name: 'B' },
				],
			},
		],
	});
});

test('date field accepts a Date or a string', () => {
	accepts('getOrders', 'requestBody', { band_id: 1, start_time: new Date('2016-01-31T23:00:00Z') });
	accepts('getOrders', 'requestBody', { band_id: 1, start_time: '2016-01-31 23:00:00' });
});

const sale = {
	date: '17 Jan 2019 18:06:31 GMT',
	paid_to: 'seller@example.com',
	item_type: 'package',
	item_name: 'T-Shirt',
	artist: 'Artist',
	currency: 'EUR',
	item_price: 20,
	quantity: 1,
	discount_code: null,
	sub_total: 20,
	seller_tax: 0,
	marketplace_tax: 0,
	shipping: null,
	ship_from_country_name: 'Germany',
	transaction_fee: 1,
	fee_type: null,
	item_total: 20,
	amount_you_received: 17,
	bandcamp_transaction_id: 123,
	paypal_transaction_id: null,
	net_amount: 17,
	package: 'T-Shirt',
	option: null,
	item_url: 'https://artist.bandcamp.com/merch/t-shirt',
	catalog_number: null,
	upc: '',
	isrc: '',
	buyer_name: 'Buyer',
	buyer_email: 'buyer@example.com',
	buyer_phone: null,
	buyer_note: null,
	ship_to_name: null,
	ship_to_street: '',
	ship_to_street_2: '',
	ship_to_city: null,
	ship_to_state: null,
	ship_to_zip: null,
	ship_to_country: null,
	ship_to_country_code: null,
	ship_date: '2019-01-18 10:00:00',
	ship_notes: null,
	country: 'Germany',
	country_code: 'DE',
	region_or_state: '',
	city: null,
	referer: 'bandcamp',
	referer_url: null,
	sku: null,
};

test('sales report accepts nullable strings as null', () => {
	accepts('salesReport', 'response', { '1': sale });
});

test('sales report accepts nullable strings as strings', () => {
	accepts('salesReport', 'response', {
		'1': {
			...sale,
			discount_code: 'SUMMER',
			shipping: 5,
			fee_type: 'paypal',
			referer_url: 'artist.bandcamp.com/merch',
			sku: 'TS-01',
		},
	});
});

test('sales report accepts a CSV body', () => {
	accepts('salesReport', 'response', { csv: 'date,paid_to\n' });
});

test.run();
