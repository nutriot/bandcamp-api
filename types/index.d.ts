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
		format?: string;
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
		format?: string;
	}

	interface UpdateShippedItems {
		id: number;
		id_type: string;
		shipped?: boolean;
		notification?: boolean;
		notification_message?: string;
		ship_date?: Date | string;
		carrier?: string;
		tracking_code?: string;
	}

	interface MarkDateRangeAsShippedRequestBody {
		id: number;
		member_band_id: number;
		start_time?: Date | string;
		end_time: Date | string;
		origin_id: number;
		email_notifications: boolean;
	}

	interface UpdateQuantitiesRequestBody {
		id: number;
		id_type: string;
		quantity_sold: number;
		quantity_available: number;
		origin_id?: number;
	}

	interface UpdateSKURequestBody {
		id: number;
		id_type: string;
		sku: string;
	}
}

export default BandcampApi;
