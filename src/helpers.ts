import type BandcampApi from '../types/index.d.ts';

/**
 * Serializes a request body, sending every `Date` in UTC as `YYYY-MM-DD HH:MM:SS`. Strings pass through.
 *
 * @param {unknown} body - request body
 */
export function stringifyBody(body: unknown): string {
	return JSON.stringify(body, function (this: Record<string, unknown>, key, value) {
		// Date.toJSON() has already run on `value`, so check the original
		const raw = this[key];
		return raw instanceof Date ? raw.toISOString().slice(0, 19).replace('T', ' ') : value;
	});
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
