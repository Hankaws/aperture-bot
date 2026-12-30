Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let node_async_hooks = require("node:async_hooks");
const require_run = require("./run-B2sXdTJy.cjs");
// src/lib/security/privacy-mode.server.ts
/**
* The privacy mode of the model calls made while a server turn runs.
* Server-only: `AsyncLocalStorage` must not reach the browser bundle.
*/
const scope = new node_async_hooks.AsyncLocalStorage();
var PrivacyScope = class PrivacyScope {
	static deployment() {
		return typeof process !== "undefined" ? process.env[require_run.PrivacyModePolicy.ENV] : void 0;
	}
	static modeFor(requested) {
		return require_run.PrivacyModePolicy.resolve(requested, PrivacyScope.deployment());
	}
	/**
	* Set the scope for the rest of this call chain. For a helper whose body a
	* check reads from its declaration (`runPrivateChat`), where wrapping it
	* would hide that body. Prefer `run` elsewhere.
	*/
	static enter(state) {
		scope.enterWith(state);
	}
	/** Run `fn` with this turn's mode and company text visible to every model call inside it. */
	static run(state, fn) {
		return scope.run(state, fn);
	}
	static runForAgent(input, fn) {
		return scope.run({
			mode: PrivacyScope.modeFor(input.privacyMode),
			company: require_run.PrivacyModePolicy.companyFromAgent(input)
		}, fn);
	}
	/** Outside any turn, the deployment lock still applies. */
	static current() {
		return scope.getStore() ?? {
			mode: PrivacyScope.modeFor(void 0),
			company: []
		};
	}
	static enterpriseNow(requested) {
		const stored = scope.getStore();
		const mode = stored ? stored.mode : PrivacyScope.modeFor(requested);
		return require_run.PrivacyModePolicy.isEnterprise(mode) || PrivacyScope.modeFor(requested) === "enterprise_spec_only";
	}
};
/** One turn asks many times about the same files: they are cut up once. */
const indexes = /* @__PURE__ */ new WeakMap();
function indexFor(company) {
	let index = indexes.get(company);
	if (!index) indexes.set(company, index = require_run.PrivacyModePolicy.indexOf(company));
	return index;
}
var EnterpriseBoundary = class EnterpriseBoundary {
	/**
	* The conversation as an external provider may receive it in Enterprise
	* spec-only mode: of each message what its `spec` allows, and else the notice.
	* Standard returns it unchanged.
	*/
	static outbound(messages, state) {
		if (!require_run.PrivacyModePolicy.isEnterprise(state.mode)) return messages;
		return messages.map((message) => EnterpriseBoundary.one(message, state.company));
	}
	static one(message, company) {
		const { role, spec } = message;
		const next = {
			role,
			...message.cache ? { cache: true } : {},
			...message.tool_call_id ? { tool_call_id: message.tool_call_id } : {}
		};
		if (role === "assistant") {
			if (spec === true) return {
				...next,
				...pick(message)
			};
			if (message.tool_calls?.length) next.tool_calls = message.tool_calls.map(({ id, type, function: { name } }) => ({
				id,
				type,
				function: {
					name,
					arguments: "{}"
				}
			}));
		}
		const words = role === "tool" || spec === void 0 ? null : spec === true ? message.content : spec;
		if (!words) next.content = require_run.PrivacyModePolicy.NOTICE;
		else if (role === "user") next.content = require_run.PrivacyModePolicy.redactText(words, indexFor(company)).text;
		else next.content = words;
		if (words && message.images?.length) next.content = `${next.content}\n\n${require_run.PrivacyModePolicy.NOTICE}`;
		return next;
	}
};
/** What a reply of the model's is made of. */
const pick = ({ content, tool_calls, blocks }) => ({
	content,
	...tool_calls ? { tool_calls } : {},
	...blocks ? { blocks } : {}
});
exports.EnterpriseBoundary = EnterpriseBoundary;
exports.PrivacyScope = PrivacyScope;
