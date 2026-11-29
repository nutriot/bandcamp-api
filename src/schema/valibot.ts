import * as v from 'valibot';

const int = v.pipe(v.number(), v.integer());
const currency = v.pipe(v.number(), v.minValue(0));
const format = v.optional(v.picklist(['csv', 'json']));
const dateString = v.union([v.date(), v.string()]);
const idType = v.picklist(['o', 'p']);
const nullOrString = v.nullable(v.string());

const sharedCredentialProps = {
	grant_type: v.literal('client_credentials'),
	client_id: v.string(),
	client_secret: v.string(),
};

const sharedSalesMerchProps = {
	band_id: int,
	member_band_id: v.optional(int),
	start_time: dateString,
	end_time: v.optional(dateString),
};

/**
 * Authorization API
 * @see {@link https://bandcamp.com/developer}
 */
export const clientCredentials = {
	requestBody: v.object(sharedCredentialProps),
	response: undefined,
};

export const refreshToken = {
	requestBody: v.object({
		...sharedCredentialProps,
		refresh_token: v.string(),
	}),
	response: undefined,
};

/**
 * Account API
 * @see {@link https://bandcamp.com/developer/account}
 */
export const getMyBands = {
	requestBody: undefined,
	response: v.object({
		bands: v.array(
			v.object({
				subdomain: v.string(),
				band_id: int,
				name: v.string(),
				member_bands: v.optional(
					v.array(
						v.object({
							subdomain: v.string(),
							band_id: int,
							name: v.string(),
						}),
					),
				),
			}),
		),
	}),
};

/**
 * Sales API
 * @see {@link https://bandcamp.com/developer/sales}
 */
export const salesReport = {
	requestBody: v.object({
		...sharedSalesMerchProps,
		format: format,
	}),
	response: v.object({
		report: v.array(
			v.object({
				bandcamp_transaction_id: int,
				bandcamp_transaction_item_id: int,
				bandcamp_related_transaction_id: v.nullable(int),
				date: v.pipe(
					v.unknown(),
					v.transform((date) => new Date(String(date))),
					v.date(),
				),
				paid_to: v.string(),
				item_type: v.picklist(['album', 'package', 'track']),
				item_name: v.string(),
				artist: v.string(),
				currency: v.picklist([
					'AUD',
					'CAD',
					'CHF',
					'CZK',
					'DKK',
					'EUR',
					'GBP',
					'HKD',
					'HUF',
					'ILS',
					'JPY',
					'MXN',
					'NOK',
					'NZD',
					'PLN',
					'SEK',
					'SGD',
					'USD',
				]),
				item_price: currency,
				quantity: v.pipe(v.number(), v.integer(), v.minValue(0)),
				discount_code: nullOrString,
				sub_total: currency,
				additional_fan_contribution: v.nullable(currency),
				seller_tax: v.nullable(v.number()),
				marketplace_tax: v.nullable(v.number()),
				tax_rate: v.nullable(v.number()),
				collection_society_share: v.nullable(v.number()),
				shipping: v.nullable(v.number()),
				ship_from_country_name: nullOrString, // TODO use literals?
				transaction_fee: currency,
				fee_type: v.nullable(v.picklist(['creditcard', 'paypal'])), // TODO is it really 'creaditcard'?
				item_total: currency,
				amount_you_received: currency,
				paypal_transaction_id: nullOrString,
				net_amount: currency,
				package: v.string(), // TODO can it be null?
				option: nullOrString, // TODO what values are there?
				item_url: v.pipe(v.string(), v.url()),
				catalog_number: nullOrString,
				upc: v.string(),
				isrc: v.string(),
				buyer_name: v.string(),
				buyer_email: v.pipe(v.string(), v.email()),
				buyer_phone: nullOrString,
				buyer_note: nullOrString,
				ship_to_name: nullOrString,
				ship_to_street: v.string(),
				ship_to_street_2: v.string(),
				ship_to_city: nullOrString,
				ship_to_state: nullOrString,
				ship_to_zip: nullOrString,
				ship_to_country: nullOrString,
				ship_to_country_code: nullOrString, // TODO use literals?
				ship_date: v.nullable(dateString),
				ship_notes: nullOrString,
				country: v.string(), // TODO literals?
				country_code: v.pipe(v.string(), v.length(2)), // TODO literals?
				region_or_state: v.string(),
				city: nullOrString,
				referer: v.string(),
				referer_url: nullOrString,
				sku: nullOrString,
			}),
		),
	}),
};

export const generateSalesReport = {
	requestBody: salesReport.requestBody,
	response: v.object({
		token: v.string(),
	}),
};

export const fetchSalesReport = {
	requestBody: v.object({
		token: v.string(),
	}),
	response: v.object({
		url: v.pipe(v.string(), v.url()),
	}),
};

/**
 * Merchant API
 * @see {@link https://bandcamp.com/developer/merch}
 */
export const getMerchDetails = {
	requestBody: v.object({
		...sharedSalesMerchProps,
		package_ids: v.optional(v.array(int)),
	}),
	response: undefined,
};

export const getShippingOrigin = {
	requestBody: v.object({
		band_id: v.optional(int),
		origin_id: v.optional(int),
	}),
	response: undefined,
};

export const getOrders = {
	requestBody: v.object({
		band_id: int,
		member_band_id: v.optional(int),
		start_time: v.optional(dateString),
		end_time: v.optional(dateString),
		unshipped_only: v.optional(v.boolean()),
		name: v.optional(v.string()),
		origin_id: v.optional(int),
		format: format,
	}),
	response: undefined,
};

export const updateShippedItems = {
	requestBody: v.array(
		v.object({
			id: int,
			id_type: v.picklist(['p', 's']),
			shipped: v.optional(v.boolean()),
			notification: v.optional(v.boolean()),
			notification_message: v.optional(v.string()),
			ship_date: v.optional(dateString),
			carrier: v.optional(v.string()),
			tracking_code: v.optional(v.union([int, v.string()])),
		}),
	),
	response: undefined,
};

export const markDateRangeAsShipped = {
	requestBody: v.object({
		band_id: int,
		member_band_id: v.optional(int),
		start_time: v.optional(dateString),
		end_time: dateString,
		origin_id: v.optional(int),
		email_notifications: v.optional(v.boolean()),
	}),
	response: undefined,
};

export const updateQuantities = {
	requestBody: v.array(
		v.object({
			id: int,
			id_type: idType,
			quantity_sold: int,
			quantity_available: int,
			origin_id: v.optional(int),
		}),
	),
	response: undefined,
};

export const updateSku = {
	requestBody: v.array(
		v.object({
			id: int,
			id_type: idType,
			sku: v.string(),
		}),
	),
	response: undefined,
};
