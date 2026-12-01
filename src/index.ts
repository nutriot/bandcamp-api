import { normalizeErrors, queryStringify, stringifyBody } from './helpers.ts';
import type * as BandcampApi from './types.ts';

/**
 * TypeScript library for interacting with the Bandcamp API.
 */
export default class Bandcamp {
	CLIENT_ID: string;
	CLIENT_SECRET: string;
	BANDCAMP_BASE_URL = 'https://bandcamp.com';
	#fetch: typeof globalThis.fetch | undefined;

	/**
	 * Constructs a new instance of the Bandcamp API class.
	 * @param {BandcampApi.Credentials} credentials - The credentials object containing the client ID and secret.
	 * @param {BandcampApi.Options} [options] - (optional) `fetch` to make requests with, instead of the global one
	 * @throws {Error} If the credentials object does not contain both the client ID and secret.
	 */
	constructor(credentials: BandcampApi.Credentials, options: BandcampApi.Options = {}) {
		if (!credentials?.id || !credentials?.secret) {
			throw new Error('You need to provide both, your Bandcamp client ID and secret');
		}

		this.CLIENT_ID = String(credentials.id);
		this.CLIENT_SECRET = credentials.secret;
		this.#fetch = options.fetch;
	}

	async #post<T = Record<string, unknown>>(
		url: string,
		{ headers = {}, body }: { headers?: Record<string, string>; body?: string } = {},
	): Promise<BandcampApi.Result<T>> {
		// Looked up per call, so a global fetch replaced later is used. Called unbound, as `window.fetch` requires.
		const request = this.#fetch ?? globalThis.fetch;
		const response = await request(url, {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
				...headers,
			},
			body,
		});

		const fallback = `HTTP ${response.status} ${response.statusText}`.trim();

		let json: T & Record<string, unknown>;

		try {
			json = (await response.json()) as T & Record<string, unknown>;
		} catch {
			// ponytail: non-JSON 2xx bodies (e.g. CSV) also land here; CSV is documented as unsupported
			return normalizeErrors(null, fallback);
		}

		return !response.ok || json?.error ? normalizeErrors(json, fallback) : json;
	}

	/**
	 * Get access and refresh token.
	 *
	 * @returns {Promise<BandcampApi.Result<BandcampApi.ClientCredentialsResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.getClientCredentials();
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer#initial_access}
	 */
	public async getClientCredentials(): Promise<BandcampApi.Result<BandcampApi.ClientCredentialsResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/oauth_token`;

		const body: BandcampApi.ClientCredentialsRequestBody = {
			grant_type: 'client_credentials',
			client_id: this.CLIENT_ID,
			client_secret: this.CLIENT_SECRET,
		};

		const payload = {
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: queryStringify(body),
		};

		return await this.#post<BandcampApi.ClientCredentialsResponse>(requestUrl, payload);
	}

	/**
	 * Access tokens expire in one hour. When this happens you can use the refresh token to get a new access token.
	 *
	 * @param {string} refreshToken
	 * @returns {Promise<BandcampApi.Result<BandcampApi.ClientCredentialsResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.refreshToken(credentials.refresh_token);
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer#refresh_tokens}
	 */
	async refreshToken(refreshToken: string): Promise<BandcampApi.Result<BandcampApi.ClientCredentialsResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/oauth_token`;

		const body: BandcampApi.RefreshTokenRequestBody = {
			grant_type: 'refresh_token',
			client_id: this.CLIENT_ID,
			client_secret: this.CLIENT_SECRET,
			refresh_token: refreshToken,
		};

		const payload = {
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: queryStringify(body),
		};

		return await this.#post<BandcampApi.ClientCredentialsResponse>(requestUrl, payload);
	}

	/**
	 * List of the bands you have access to (either through artist accounts, label accounts, or partnerships).
	 *
	 * @param {string} accessToken
	 * @param {number} [version] - (optional) version of the API
	 * @returns {Promise<BandcampApi.Result<BandcampApi.GetMyBandsResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.getMyBands(credentials.access_token);
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/account}
	 */
	public async getMyBands(
		accessToken: string,
		version: 1 | number = 1,
	): Promise<BandcampApi.Result<BandcampApi.GetMyBandsResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/account/${version}/my_bands`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
		};

		return await this.#post<BandcampApi.GetMyBandsResponse>(requestUrl, payload);
	}

	/**
	 * Returns sales report for a label, band, or artist.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.SalesReportRequestBody} body
	 * @param {number} body.band_id - the unique id of the band or label you are calling as or on behalf of
	 * @param {number} [body.member_band_id] - (optional) the unique id of a band you wish to filter your results on, if you're calling as or on behalf of a label
	 * @param {Date | string} body.start_time -  the earliest UTC sale time an item could have and still be included in the results
	 * @param {Date | string} [body.end_time] - (optional) the latest UTC sale time an item could have and still be included in the results (default is the time of the call)
	 * @param {string} [body.format] - (deprecated) v4 only returns JSON; CSV responses on older versions resolve to an error
	 * @param {number} [version] - (optional) version of the API, defaults to 4
	 * @returns {Promise<BandcampApi.Result<BandcampApi.SalesReportResponse>>} v4 line items; older versions return their own shape
	 *
	 * @example
	 * ```ts
	 * await api.getSalesReport(credentials.access_token, {
	 * 	band_id: 1633770804,
	 * 	member_band_id: 1925197437,
	 * 	start_time: "2015-12-31 23:59:59",
	 * 	end_time: "2016-01-31 00:00:00",
	 * });
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/sales}
	 */
	public async getSalesReport(
		accessToken: string,
		body: BandcampApi.SalesReportRequestBody,
		version?: 4,
	): Promise<BandcampApi.Result<BandcampApi.SalesReportResponse>>;
	public async getSalesReport(
		accessToken: string,
		body: BandcampApi.SalesReportRequestBody,
		version: number,
	): Promise<BandcampApi.Result>;
	public async getSalesReport(
		accessToken: string,
		body: BandcampApi.SalesReportRequestBody,
		version = 4,
	): Promise<BandcampApi.Result<BandcampApi.SalesReportResponse | Record<string, unknown>>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/sales/${version}/sales_report`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: stringifyBody(body),
		};

		return await this.#post(requestUrl, payload);
	}

	/**
	 * Triggers generation of a sales report. Returns a token to fetch the report with later.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.GenerateSalesReportRequestBody} body - same parameters as `getSalesReport()`
	 * @param {'csv' | 'json'} [body.format] - (optional) format of the generated report, defaults to 'json'
	 * @param {2 | 4} [version] - (optional) version of the API, defaults to 4
	 * @returns {Promise<BandcampApi.Result<BandcampApi.GenerateSalesReportResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.generateSalesReport(credentials.access_token, {
	 * 	band_id: 1633770804,
	 * 	start_time: "2021-01-01 00:00:00",
	 * 	format: "csv",
	 * });
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/sales}
	 */
	public async generateSalesReport(
		accessToken: string,
		body: BandcampApi.GenerateSalesReportRequestBody,
		version: 2 | 4 = 4,
	): Promise<BandcampApi.Result<BandcampApi.GenerateSalesReportResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/sales/${version}/generate_sales_report`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: stringifyBody(body),
		};

		return await this.#post<BandcampApi.GenerateSalesReportResponse>(requestUrl, payload);
	}

	/**
	 * Returns a URL to download a sales report generated by `generateSalesReport()`.
	 * Resolves to `{ error: true, message }` when the token is invalid or the report hasn't been generated yet.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.FetchSalesReportRequestBody} body
	 * @param {string} body.token - the token returned by `generateSalesReport()`
	 * @param {2 | 4} [version] - (optional) version of the API, defaults to 4
	 * @returns {Promise<BandcampApi.Result<BandcampApi.FetchSalesReportResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.fetchSalesReport(credentials.access_token, {
	 * 	token: "1633770804-c3e3910398c0009a2e43a01b286c9a60",
	 * });
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/sales}
	 */
	public async fetchSalesReport(
		accessToken: string,
		body: BandcampApi.FetchSalesReportRequestBody,
		version: 2 | 4 = 4,
	): Promise<BandcampApi.Result<BandcampApi.FetchSalesReportResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/sales/${version}/fetch_sales_report`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: JSON.stringify(body),
		};

		return await this.#post<BandcampApi.FetchSalesReportResponse>(requestUrl, payload);
	}

	/**
	 * Lists merchandise a label, band, or artist has available for purchase on Bandcamp.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.GetMerchDetailsRequestBody} body
	 * @param {number} body.band_id - Bandcamp ID of your label or the (usually) label on whose behalf you are querying (get this ID from my_bands in the Account API)
	 * @param {number} [body.member_band_id] - (optional) Bandcamp ID of the band on which you wish to filter results (get this ID from my_bands in the Account API)
	 * @param {string} body.start_time - earliest date the items you are interested in would have been added to Bandcamp
	 * @param {string} [body.end_time] - (optional) latest date items you are in interested in would have been added to Bandcamp; defaults to the time of the call
	 * @param {array} [body.package_ids] - (optional) an array of package IDs that you wish to filter your results on
	 * @param {number} [version] - (optional) version of the API
	 * @returns {Promise<BandcampApi.Result<BandcampApi.GetMerchDetailsResponse>>}
	 *
	 * @example
	 * await api.getMerchDetails(credentials.access_token, {
	 * 	band_id: 1633770804,
	 * 	start_time: "2015-12-31",
	 * 	end_time: "2016-01-01",
	 * 	member_band_id: 1925197437,
	 * 	package_ids: [175167691, 1154611570],
	 * });
	 *
	 * @see {@link https://bandcamp.com/developer/merch#get_merch_details}
	 */
	public async getMerchDetails(
		accessToken: string,
		body: BandcampApi.GetMerchDetailsRequestBody,
		version: 1 | number = 1,
	): Promise<BandcampApi.Result<BandcampApi.GetMerchDetailsResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/merchorders/${version}/get_merch_details`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: stringifyBody(body),
		};

		return await this.#post<BandcampApi.GetMerchDetailsResponse>(requestUrl, payload);
	}

	/**
	 * Lists the shipping origins for artists and labels linked to your account on Bandcamp.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.GetShippingOriginRequestBody} [body]
	 * @param {number} [body.band_id] - (optional) Bandcamp ID of your label or the (usually) label on whose behalf you are querying (get this ID from my_bands in the Account API)
	 * @param {number} [body.origin_id] - (optional) Bandcamp ID of a specific shipping origin you want to retrieve details for
	 * @param {number} [version] - (optional) version of the API
	 * @returns {Promise<BandcampApi.Result<BandcampApi.GetShippingOriginResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.getShippingOriginDetails(credentials.access_token);
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/merch#get_shipping_origin_details}
	 */
	public async getShippingOriginDetails(
		accessToken: string,
		body: BandcampApi.GetShippingOriginRequestBody = {},
		version: 1 | number = 1,
	): Promise<BandcampApi.Result<BandcampApi.GetShippingOriginResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/merchorders/${version}/get_shipping_origin_details`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: JSON.stringify(body),
		};

		return await this.#post<BandcampApi.GetShippingOriginResponse>(requestUrl, payload);
	}

	/**
	 * Lists merchandise orders placed with a band or label.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.GetOrdersRequestBody} body
	 * @param {number} body.band_id - Bandcamp ID of your label or the (usually) label on whose behalf you are querying (get this ID from my_bands in the Account API)
	 * @param {number} [body.member_band_id] - (optional) Bandcamp ID of band to filter on; defaults to all
	 * @param {string} [body.start_time] - (optional) earliest sale dates you're interested in
	 * @param {string} [body.end_time] - (optional) latest sale dates you're interested in
	 * @param {boolean} [body.unshipped_only] - (optional) query for unshipped orders only - true or false, default is false
	 * @param {string} [body.name] - (optional) filter orders on this item name (or title)
	 * @param {number} [body.origin_id] - (optional) filter orders on a particular shipping origin
	 * @param {'csv' | 'json'} [body.format] - (optional) results format, default is 'json'; CSV isn't supported and resolves to an error
	 * @param {number} [version] - (optional) version of the API, defaults to 4
	 * @returns {Promise<BandcampApi.Result<BandcampApi.GetOrdersResponse>>} v4 items; older versions return their own shape
	 *
	 * @example
	 * await api.getOrders(credentials.access_token, {
	 * 	band_id: 1633770804,
	 * });
	 *
	 * @see {@link https://bandcamp.com/developer/merch#get_orders}
	 */
	public async getOrders(
		accessToken: string,
		body: BandcampApi.GetOrdersRequestBody,
		version?: 4,
	): Promise<BandcampApi.Result<BandcampApi.GetOrdersResponse>>;
	public async getOrders(
		accessToken: string,
		body: BandcampApi.GetOrdersRequestBody,
		version: 1 | 2 | 3 | number,
	): Promise<BandcampApi.Result>;
	public async getOrders(
		accessToken: string,
		body: BandcampApi.GetOrdersRequestBody,
		version = 4,
	): Promise<BandcampApi.Result<BandcampApi.GetOrdersResponse | Record<string, unknown>>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/merchorders/${version}/get_orders`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: stringifyBody(body),
		};

		return await this.#post(requestUrl, payload);
	}

	/**
	 * Updates shipped/unshipped status of merchandise orders.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.UpdateShippedItems[]} items - array of payments or sale items to update
	 * @param {number} items[].id - unique Bandcamp ID of the payment or sale item to update
	 * @param {'p' | 's'} items[].id_type - 'p' when id parameter refers to a payment, 's' for sale item
	 * @param {boolean} [items[].shipped] - (optional), true to mark as shipped, false to mark as unshipped, missing or null (defaults to true)
	 * @param {boolean} [items[].notification] - (optional) true to send notification, false don't, null or missing to honor seller (band or label) default setting
	 * @param {string} [items[].notification_message] - (optional) custom message to send with shipping notificaton to buyer
	 * @param {Date | string} [items[].ship_date] - (optional) date of shipment; defaults to current date
	 * @param {string} [items[].carrier] - (optional) name of the shipping carrier (displayed to buyer)
	 * @param {number | string} [items[].tracking_code] - (optional) tracking code or number (displayed to buyer)
	 * @param {number} [version] - (optional) version of the API
	 * @returns {Promise<BandcampApi.Result<BandcampApi.SuccessResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.updateShipped(credentials.access_token, [
	 * 	{
	 *		id: 1925197437,
	 *		id_type: "p",
	 *		shipped: true,
	 *		notification_message: "Your items have shipped!",
	 *		ship_date: "2016-02-29 12:59:59",
	 *		carrier: "UPS",
	 *		tracking_code: "VM13243546US",
	 *	},
	 *	{
	 *		id: 4261657553,
	 *		id_type: "s",
	 *		shipped: false,
	 *	}
	 * ]);
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/merch#update_shipped}
	 */
	public async updateShipped(
		accessToken: string,
		items: BandcampApi.UpdateShippedItems[],
		version: 1 | 2 | number = 2,
	): Promise<BandcampApi.Result<BandcampApi.SuccessResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/merchorders/${version}/update_shipped`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: stringifyBody({ items }),
		};

		return await this.#post<BandcampApi.SuccessResponse>(requestUrl, payload);
	}

	/**
	 * Updates shipped/unshipped status of merchandise orders within given date range.
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.MarkDateRangeAsShippedRequestBody} body - array of payments or sale items to update
	 * @param {number} body.band_id - identifies the label you're calling on behalf of
	 * @param {number} [body.member_band_id] - (optional) identifies the band or artist to filter on
	 * @param {Date | string} [body.start_time] - (optional) earliest date in range of orders
	 * @param {Date | string} body.end_time - most recent date in range of orders (must be in past)
	 * @param {number} [body.origin_id] - (optional) Bandcamp ID of a specific origin which the items you want to update were shipped from
	 * @param {boolean} [body.email_notifications] - (optional) true to send notifications, false to suppress, leave out (or send null) to honor selling band preferences
	 * @param {number} [version] - (optional) version of the API
	 * @returns {Promise<BandcampApi.Result<BandcampApi.MarkDateRangeAsShippedResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.markDateRangeAsShipped(credentials.access_token, {
	 * 	band_id: 2293737955,
	 * 	member_band_id: 4261657553,
	 * 	start_time: "2015-12-31 23:59:59",
	 * 	end_time: "2016-01-31 00:00:00",
	 * 	email_notifications: true,
	 * });
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/merch#mark_date_range_as_shipped}
	 */
	public async markDateRangeAsShipped(
		accessToken: string,
		body: BandcampApi.MarkDateRangeAsShippedRequestBody,
		version: 1 | number = 1,
	): Promise<BandcampApi.Result<BandcampApi.MarkDateRangeAsShippedResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/merchorders/${version}/mark_date_range_as_shipped`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: stringifyBody(body),
		};

		return await this.#post<BandcampApi.MarkDateRangeAsShippedResponse>(requestUrl, payload);
	}

	/**
	 * Updates merch items' stock quantities (inventory levels).
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.UpdateQuantitiesRequestBody[]} items - array of items or item-options to update, where each array item is structured
	 * @param {number} items[].id - package (merch item) or option (merch item-option) ID
	 * @param {'p' | 'o'} items[].id_type - "p" if id is for an item (or package), or "o" for an item-option
	 * @param {number} items[].quantity_sold - the number of items that Bandcamp has sold, as reported by get_merch_details
	 * @param {number} items[].quantity_available - the new inventory level you want to set
	 * @param {number} [items[].origin_id] - (optional) Bandcamp ID of a specific origin which the items you want to update were shipped from
	 * @param {number} [version] - version of the API
	 * @returns {Promise<BandcampApi.Result<BandcampApi.SuccessResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.updateQuantities(credentials.access_token, [
	 * 	{
	 * 		id_type: "p",
	 * 		id: 3387163565,
	 * 		quantity_available: 365,
	 * 		quantity_sold: 57,
	 * 		origin_id: 12345698,
	 * 	},
	 * 	{
	 * 		id_type: "o",
	 * 		id: 6789054322,
	 * 		quantity_available: 45,
	 * 		quantity_sold: 12,
	 * 		origin_id: 12345678,
	 * 	}
	 * ]);
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/merch#update_quantities}
	 */
	public async updateQuantities(
		accessToken: string,
		items: BandcampApi.UpdateQuantitiesRequestBody[],
		version: 1 | number = 1,
	): Promise<BandcampApi.Result<BandcampApi.SuccessResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/merchorders/${version}/update_quantities`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: JSON.stringify({ items }),
		};

		return await this.#post<BandcampApi.SuccessResponse>(requestUrl, payload);
	}

	/**
	 * Updates merch item stock-keeping units (SKU).
	 *
	 * @param {string} accessToken
	 * @param {BandcampApi.UpdateSKURequestBody[]} items - array of items or item-options to update, where each array item is structured
	 * @param {number} items[].id - merch item (package) and option ID
	 * @param {'p' | 'o'} items[].id_type - "p" if id refers to a merch item (package), or "o" an item-option
	 * @param {string} items[].sku - the new SKU for the merch item (package) or item-option
	 * @param {number} [version] - version of the API
	 * @returns {Promise<BandcampApi.Result<BandcampApi.SuccessResponse>>}
	 *
	 * @example
	 * ```ts
	 * await api.updateSKU(credentials.access_token, [
	 * 	{
	 * 		id: 175167691,
	 * 		id_type: "p",
	 * 		sku: "AFIB",
	 * 	},
	 * 	{
	 * 		id: 1154611570,
	 * 		id_type: "o",
	 * 		sku: "AFIB-XL",
	 * 	}
	 * ]);
	 * ```
	 *
	 * @see {@link https://bandcamp.com/developer/merch#update_sku}
	 */
	public async updateSKU(
		accessToken: string,
		items: BandcampApi.UpdateSKURequestBody[],
		version: 1 | number = 1,
	): Promise<BandcampApi.Result<BandcampApi.SuccessResponse>> {
		const requestUrl = `${this.BANDCAMP_BASE_URL}/api/merchorders/${version}/update_sku`;

		const payload = {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
			body: JSON.stringify({ items }),
		};

		return await this.#post<BandcampApi.SuccessResponse>(requestUrl, payload);
	}
}
