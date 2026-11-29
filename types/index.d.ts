declare namespace BandcampApi {
	type Credentials = {
		id: number | string;
		secret: string;
	};

	type ErrorResponse = {
		error: true;
		message: string;
	};

	type Result<T = Record<string, unknown>> = T | ErrorResponse;

	type ClientCredentialsResponse = {
		access_token: string;
		expires_in: number;
		ok: boolean;
		refresh_token: string;
		token_type: string;
	};

	interface ClientCredentialsRequestBody {
		grant_type: 'client_credentials';
		client_id: string;
		client_secret: string;
	}

	interface RefreshTokenRequestBody extends Omit<ClientCredentialsRequestBody, 'grant_type'> {
		grant_type: 'refresh_token';
		refresh_token: string;
	}

	type BandsRequestBody = {
		grant_type: string;
		client_id: string;
		client_secret: string;
	};

	type SalesReportRequestBody = {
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

	type SalesReportResponse = {
		report: SalesReportLineItem[];
	};

	type GenerateSalesReportRequestBody = Omit<SalesReportRequestBody, 'format'> & {
		format?: 'csv' | 'json';
	};

	type GenerateSalesReportResponse = {
		token: string;
	};

	type FetchSalesReportRequestBody = {
		token: string;
	};

	type FetchSalesReportResponse = {
		url: string;
	};

	type GetMerchDetailsRequestBody = {
		band_id: number;
		member_band_id?: number;
		start_time: Date | string;
		end_time?: Date | string;
		package_ids?: number[];
	};

	type GetShippingOriginRequestBody = {
		band_id?: number;
		origin_id?: number;
	};

	interface GetOrdersRequestBody {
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

	interface UpdateShippedItems {
		id: number;
		id_type: 'p' | 's';
		shipped?: boolean;
		notification?: boolean;
		notification_message?: string;
		ship_date?: Date | string;
		carrier?: string;
		tracking_code?: string;
	}

	interface MarkDateRangeAsShippedRequestBody {
		band_id: number;
		member_band_id?: number;
		start_time?: Date | string;
		end_time: Date | string;
		origin_id?: number;
		email_notifications?: boolean;
	}

	interface UpdateQuantitiesRequestBody {
		id: number;
		id_type: 'p' | 'o';
		quantity_sold: number;
		quantity_available: number;
		origin_id?: number;
	}

	interface UpdateSKURequestBody {
		id: number;
		id_type: 'p' | 'o';
		sku: string;
	}
}

export default BandcampApi;
