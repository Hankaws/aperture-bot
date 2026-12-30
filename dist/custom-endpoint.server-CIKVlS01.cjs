Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let node_dns_promises = require("node:dns/promises");
const require_pinned_fetch_server = require("./pinned-fetch.server-B5YhgH8T.cjs");
const require_run = require("./run-B2sXdTJy.cjs");
// src/lib/agent/custom-endpoint.server.ts
/**
* Resolves the host and refuses a public name that points at a private address.
* Loopback is refused too once deployed (see `localEndpointsAllowed`).
*/
async function assertFetchableBase(raw, env = process.env) {
	const base = require_run.normalizeCustomBase(raw);
	if (!base) throw new require_run.ProviderFailure("request", "Use http://127.0.0.1 for Ollama or LM Studio, or https for OpenRouter.");
	const host = new URL(base).hostname.toLowerCase();
	if (host === "localhost" || host === "127.0.0.1" || host === "::1") {
		if (!require_run.localEndpointsAllowed(env)) throw new require_run.ProviderFailure("request", require_run.LOCAL_ENDPOINTS_OFF);
		return base;
	}
	let records;
	try {
		records = await (0, node_dns_promises.lookup)(host, { all: true });
	} catch {
		throw new require_run.ProviderFailure("unreachable", "Could not resolve that endpoint.");
	}
	if (records.length === 0 || records.some((rec) => require_run.isPrivateAddress(rec.address))) throw new require_run.ProviderFailure("request", "That endpoint does not resolve to a public address.");
	return base;
}
/**
* Call a custom endpoint at `path` under its base. The base is checked as above,
* then the request connects only to the addresses that check resolved, so a
* name cannot answer the check with a public address and the call with a
* private one.
*/
async function customEndpointFetch(base, path, init, env = process.env, resolve) {
	const checked = await assertFetchableBase(base, env);
	const host = new URL(checked).hostname;
	return require_pinned_fetch_server.pinnedFetch(`${checked}${path}`, init, (address) => require_run.customAddressAllowed(host, address), resolve);
}
exports.customEndpointFetch = customEndpointFetch;
