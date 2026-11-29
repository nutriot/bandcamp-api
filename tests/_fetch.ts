const originalFetch = globalThis.fetch;

/**
 * Replaces the global `fetch` with a stub that answers every call with the given response.
 * Returns the list of recorded `[url, init]` calls.
 */
export function stubFetch(status: number, body: string | object, headers: Record<string, string> = {}) {
	const calls: [string, RequestInit][] = [];
	const text = typeof body === 'string' ? body : JSON.stringify(body);

	globalThis.fetch = ((url: string, init: RequestInit) => {
		calls.push([url, init]);
		return Promise.resolve(new Response(text, { status, headers }));
	}) as typeof fetch;

	return calls;
}

export function restoreFetch() {
	globalThis.fetch = originalFetch;
}
