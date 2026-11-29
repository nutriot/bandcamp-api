import type BandcampApi from '../types/index.d.ts';

/**
 * Normalizes the date strings in the request body.
 *
 * @param {BandcampApi.GetOrdersRequestBody} body - request body
 */
export function normalizeDate(
	body: BandcampApi.GetOrdersRequestBody | BandcampApi.MarkDateRangeAsShippedRequestBody,
): unknown {
	if (body.start_time) {
		body.start_time = new Date(body.start_time).toISOString().slice(0, 10);
	}

	if (body.end_time) {
		body.end_time = new Date(body.end_time).toISOString().slice(0, 10);
	}

	return body;
}

/**
 * Normalizes the error responses from different API calls.
 *
 * @param {Record<string, unknown>} body - response body
 * @param {string} fallback - message to use when the body carries none, e.g. the HTTP status
 */
export function normalizeErrors(body: Record<string, unknown> | null, fallback: string): BandcampApi.ErrorResponse {
	const code = typeof body?.error === 'string' ? body.error : undefined;

	return {
		error: true,
		message: String(body?.error_description || body?.error_message || body?.message || code || fallback),
	};
}

/**
 * Simply stringifier for query strings.
 *
 * @param {object} object
 */
export function queryStringify(
	object: BandcampApi.ClientCredentialsRequestBody | BandcampApi.RefreshTokenRequestBody,
): string {
	return Object.entries(object)
		.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
		.join('&');
}
