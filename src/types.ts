export type Credentials = {
	id: number | string;
	secret: string;
};

export type Options = Credentials & {
	/** Makes every request, instead of the global `fetch`. */
	fetch?: typeof globalThis.fetch;
};

export type ErrorResponse = {
	error: true;
	message: string;
};

export type Result<T = Record<string, unknown>> = T | ErrorResponse;

export type ClientCredentialsResponse = {
	access_token: string;
	expires_in: number;
	ok: boolean;
	refresh_token: string;
	token_type: string;
};

export interface ClientCredentialsRequestBody {
	grant_type: 'client_credentials';
	client_id: string;
	client_secret: string;
}

export interface RefreshTokenRequestBody extends Omit<ClientCredentialsRequestBody, 'grant_type'> {
	grant_type: 'refresh_token';
	refresh_token: string;
}

/** Response of endpoints that only report whether the call succeeded. */
export type SuccessResponse = {
	success: boolean;
};

type Band = {
	subdomain: string;
	band_id: number;
	name: string;
};

export type GetMyBandsResponse = {
	bands: (Band & {
		/** Only present on label accounts. */
		member_bands?: Band[];
	})[];
};

export type SalesReportRequestBody = {
	band_id: number;
	member_band_id?: number;
	start_time: Date | string;
	end_time?: Date | string;
	/** @deprecated v4 only returns JSON, and a CSV body resolves to an error. Use `generateSalesReport()` for CSV. */
	format?: string;
};

/** One line item of a v4 sales report. */
type SalesReportLineItem = {
	bandcamp_transaction_id: number;
	bandcamp_transaction_item_id: number;
	bandcamp_related_transaction_id: number | null;
	date: string;
	paid_to: string;
	item_type: string;
	item_name: string;
	artist: string;
	currency: string;
	item_price: number;
	quantity: number;
	discount_code: string | null;
	sub_total: number;
	additional_fan_contribution: number | null;
	seller_tax: number | null;
	marketplace_tax: number | null;
	tax_rate: number | null;
	collection_society_share: number | null;
	shipping: number | null;
	ship_from_country_name: string | null;
	transaction_fee: number;
	fee_type: string | null;
	item_total: number;
	amount_you_received: number;
	paypal_transaction_id: string | null;
	net_amount: number;
	package: string;
	option: string | null;
	item_url: string;
	catalog_number: string | null;
	upc: string;
	isrc: string;
	buyer_name: string;
	buyer_email: string;
	buyer_phone: string | null;
	buyer_note: string | null;
	ship_to_name: string | null;
	ship_to_street: string;
	ship_to_street_2: string;
	ship_to_city: string | null;
	ship_to_state: string | null;
	ship_to_zip: string | null;
	ship_to_country: string | null;
	ship_to_country_code: string | null;
	ship_date: string | null;
	ship_notes: string | null;
	country: string;
	country_code: string;
	region_or_state: string;
	city: string | null;
	referer: string;
	referer_url: string | null;
	sku: string | null;
};

export type SalesReportResponse = {
	report: SalesReportLineItem[];
};

export type GenerateSalesReportRequestBody = Omit<SalesReportRequestBody, 'format'> & {
	format?: 'csv' | 'json';
};

export type GenerateSalesReportResponse = {
	token: string;
};

export type FetchSalesReportRequestBody = {
	token: string;
};

export type FetchSalesReportResponse = {
	url: string;
};

export type GetMerchDetailsRequestBody = {
	band_id: number;
	member_band_id?: number;
	start_time: Date | string;
	end_time?: Date | string;
	package_ids?: number[];
};

type MerchQuantities = {
	quantity_available: number;
	quantity_sold: number;
};

/** One merch item (package) returned by `get_merch_details`. */
type MerchItem = {
	package_id: number;
	album_title: string | null;
	title: string;
	image_url: string;
	/** Across all origins. `null` means unlimited. */
	quantity_available: number | null;
	/** Across all origins. */
	quantity_sold: number;
	price: number;
	currency: string;
	subdomain: string;
	is_set_price: number | null;
	begins_shipping_on: string;
	sku: string;
	/** `null` when the item has no options. */
	options:
		| (MerchQuantities & {
				option_id: number;
				title: string;
				sku: string;
		  })[]
		| null;
	origin_quantities: (MerchQuantities & {
		origin_id: number;
		/** `null` when the item has no options. */
		option_quantities: (MerchQuantities & { option_id: number })[] | null;
	})[];
};

export type GetMerchDetailsResponse = SuccessResponse & {
	items: MerchItem[];
};

export type GetShippingOriginRequestBody = {
	band_id?: number;
	origin_id?: number;
};

export type GetShippingOriginResponse = SuccessResponse & {
	shipping_origins: {
		origin_id: number;
		band_id: number;
		country_name: string;
		state_name: string | null;
		/** Empty string when not available. */
		state_code: string;
	}[];
};

export interface GetOrdersRequestBody {
	band_id: number;
	member_band_id?: number;
	start_time?: Date | string;
	end_time?: Date | string;
	unshipped_only?: boolean;
	name?: string;
	origin_id?: number;
	/** CSV isn't supported: a CSV body resolves to an error. */
	format?: 'csv' | 'json';
}

/** One purchased item returned by `get_orders` v4. There's one entry per item, not per order. */
type OrderItem = {
	order_date: string;
	sale_item_id: number;
	payment_id: number;
	paypal_id: string;
	payment_state: 'pending' | 'paid' | 'failed' | 'refunded';
	sku: string;
	item_name: string;
	item_url: string;
	artist: string;
	option: string | null;
	quantity: number;
	discount_code: string | null;
	sub_total: number;
	tax: number;
	shipping: number;
	order_total: number;
	currency: string;
	ship_from_country_name: string;
	buyer_name: string;
	buyer_email: string;
	buyer_phone: string | null;
	buyer_note: string;
	ship_notes: string;
	ship_to_name: string;
	ship_to_street: string;
	ship_to_street_2: string | null;
	ship_to_city: string;
	ship_to_state: string;
	ship_to_zip: string;
	ship_to_country: string;
	ship_to_country_code: string;
	ship_to_phone: string;
	/** `null` while unshipped. */
	ship_date: string | null;
	begins_shipping_on: string;
};

export type GetOrdersResponse = SuccessResponse & {
	items: OrderItem[];
};

export interface UpdateShippedItems {
	id: number;
	id_type: 'p' | 's';
	shipped?: boolean;
	notification?: boolean;
	notification_message?: string;
	ship_date?: Date | string;
	carrier?: string;
	tracking_code?: string;
}

export interface MarkDateRangeAsShippedRequestBody {
	band_id: number;
	member_band_id?: number;
	start_time?: Date | string;
	end_time: Date | string;
	origin_id?: number;
	email_notifications?: boolean;
}

export type MarkDateRangeAsShippedResponse = SuccessResponse & {
	items: {
		sale_item_id: number;
		title: string;
		buyer_name: string;
	}[];
};

export interface UpdateQuantitiesRequestBody {
	id: number;
	id_type: 'p' | 'o';
	quantity_sold: number;
	quantity_available: number;
	origin_id?: number;
}

export interface UpdateSKURequestBody {
	id: number;
	id_type: 'p' | 'o';
	sku: string;
}
