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

// sales_report v4 example line item from https://bandcamp.com/developer/sales
const lineItem = {
	bandcamp_transaction_id: 2095918850,
	bandcamp_transaction_item_id: 142901548,
	bandcamp_related_transaction_id: null,
	date: '04 Jan 2021 23:22:11 GMT',
	paid_to: 'Bandcamp',
	item_type: 'album',
	item_name: 'Very Cool Band Greatest Hits',
	artist: 'Very Cool Band',
	currency: 'USD',
	item_price: 9.99,
	quantity: 1,
	discount_code: null,
	sub_total: 9.99,
	additional_fan_contribution: 1.0,
	seller_tax: null,
	marketplace_tax: null,
	tax_rate: null,
	collection_society_share: null,
	shipping: null,
	ship_from_country_name: null,
	transaction_fee: 0.49,
	fee_type: 'paypal',
	item_total: 10.99,
	amount_you_received: 10.5,
	paypal_transaction_id: null,
	net_amount: 9.5,
	package: 'digital download',
	option: null,
	item_url: 'https://verycoolband.bandcamp.com/album/very-cool-band-greatest-hits',
	catalog_number: null,
	upc: '',
	isrc: '',
	buyer_name: 'Chris Jones',
	buyer_email: 'cjones@email.com',
	buyer_phone: null,
	buyer_note: null,
	ship_to_name: '',
	ship_to_street: '',
	ship_to_street_2: '',
	ship_to_city: null,
	ship_to_state: null,
	ship_to_zip: null,
	ship_to_country: null,
	ship_to_country_code: null,
	ship_date: null,
	ship_notes: null,
	country: 'United States',
	country_code: 'US',
	region_or_state: 'IL',
	city: 'Townsville',
	referer: 'Bandcamp search',
	referer_url: 'bandcamp.com/app/android/search',
	sku: null,
};

test('sales report accepts the documented v4 response', () => {
	accepts('salesReport', 'response', { report: [lineItem] });
});

test('sales report accepts filled-in nullable fields', () => {
	accepts('salesReport', 'response', {
		report: [
			{
				...lineItem,
				bandcamp_related_transaction_id: 2095918849,
				discount_code: 'SUMMER',
				seller_tax: 1.5,
				marketplace_tax: 0,
				tax_rate: 19,
				collection_society_share: 0.2,
				shipping: 5,
				ship_from_country_name: 'Germany',
				ship_date: '2021-01-05 10:00:00',
				sku: 'TS-01',
			},
		],
	});
});

// generate_sales_report / fetch_sales_report examples from https://bandcamp.com/developer/sales
test('async sales report schemas accept the documented examples', () => {
	accepts('generateSalesReport', 'requestBody', {
		band_id: 1633770804,
		member_band_id: 1925197437,
		start_time: '2021-01-01 00:00:00',
		end_time: '2021-02-01 00:00:00',
		format: 'json',
	});
	accepts('generateSalesReport', 'response', { token: '1633770804-c3e3910398c0009a2e43a01b286c9a60' });
	accepts('fetchSalesReport', 'requestBody', { token: '1633770804-c3e3910398c0009a2e43a01b286c9a60' });
	accepts('fetchSalesReport', 'response', { url: 'https://bandcamp.com/report.csv' });
});

test.run();
