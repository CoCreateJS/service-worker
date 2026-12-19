import { listen, on, off, request } from "./core.js";

const pendingRegistrations = new Map();

function scopeFor(name) {
	if (name === "application") return "/";
	if (typeof name !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) throw new TypeError("Service worker name must be a logical identifier");
	return `/${name}/`;
}

function normalize(config) {
	if (!config || typeof config !== "object" || Array.isArray(config)) throw new TypeError("register() expects a configuration object");
	const unsupported = Object.keys(config).filter(key => !["name", "path", "scope", "type", "updateViaCache"].includes(key));
	if (unsupported.length) throw new TypeError(`Unsupported service worker option: ${unsupported.join(", ")}`);
	const { name, path, scope, type, updateViaCache } = config;
	const expectedScope = scopeFor(name);
	if (typeof path !== "string" || !path.trim()) throw new TypeError("Service worker path is required");
	const url = new URL(path, window.location.href);
	if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) throw new TypeError("Service worker path must be same-origin HTTP(S)");
	if (scope !== undefined && scope !== expectedScope) throw new TypeError(`Service worker "${name}" must use scope "${expectedScope}"`);
	if (type !== undefined && type !== "classic" && type !== "module") throw new TypeError("Service worker type must be classic or module");
	if (updateViaCache !== undefined && !["all", "imports", "none"].includes(updateViaCache)) throw new TypeError("updateViaCache must be all, imports, or none");
	const options = { scope: expectedScope, ...(type ? { type } : {}), ...(updateViaCache ? { updateViaCache } : {}) };
	return { name, path: url.href, scope: expectedScope, options };
}

function validateContext() {
	const loc = window.location;
	return Boolean("serviceWorker" in navigator && loc && (loc.protocol === "https:" || (loc.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(loc.hostname))));
}

async function get(name) {
	if (!validateContext()) return null;
	const scope = new URL(scopeFor(name), window.location.origin).href;
	const registrations = await navigator.serviceWorker.getRegistrations();
	return registrations.find(registration => registration.scope === scope) || null;
}

async function register(config) {
	if (!validateContext() || window.top !== window.self) return null;
	const descriptor = normalize(config);
	if (pendingRegistrations.has(descriptor.name)) return pendingRegistrations.get(descriptor.name);
	const task = (async () => {
		const existing = await get(descriptor.name);
		if (existing) {
			const workers = [existing.active, existing.waiting, existing.installing].filter(Boolean);
			if (workers.some(worker => worker.scriptURL === descriptor.path)) return existing;
			if (workers.length && descriptor.name !== "application") {
				throw new Error(`A different service worker already owns scope ${descriptor.scope}`);
			}
		}
		return navigator.serviceWorker.register(descriptor.path, descriptor.options);
	})().finally(() => pendingRegistrations.delete(descriptor.name));
	pendingRegistrations.set(descriptor.name, task);
	return task;
}

async function unregister(name) {
	const registration = await get(name);
	return registration ? registration.unregister() : false;
}

async function send(name, message, options) {
	listen(navigator.serviceWorker);
	const registration = await get(name);
	const worker = registration?.active;
	if (!worker) throw new Error(`No active service worker registered as "${name}"`);
	return request(worker, message, options);
}

async function init(config) {
	if (!validateContext()) return null;
	if (document.readyState !== "complete") await new Promise(resolve => window.addEventListener("load", resolve, { once: true }));
	if (!config) throw new TypeError("init() requires a service worker configuration");
	return register(config);
}

const serviceWorker = { init, register, get, unregister, send, on, off };
if (typeof window !== "undefined" && "serviceWorker" in navigator) {
	listen(navigator.serviceWorker);
	navigator.serviceWorker.addEventListener?.("message", event => {
		const message = event.data;
		if ((!message?._serviceWorkerTarget && !message?._serviceWorkerGet && !message?._serviceWorkerUnregister) || !event.ports?.[0]) return;
		void (async () => {
			try {
				if (message._serviceWorkerGet || message._serviceWorkerUnregister) {
					const name = message._serviceWorkerGet || message._serviceWorkerUnregister;
					const registration = await get(name);
					if (message._serviceWorkerUnregister) {
						event.ports[0].postMessage({ responseTo: message.requestId, result: registration ? await registration.unregister() : false });
						return;
					}
					const worker = registration?.active || registration?.waiting || registration?.installing;
					event.ports[0].postMessage({ responseTo: message.requestId, result: registration ? { scope: registration.scope, active: registration.active ? { scriptURL: registration.active.scriptURL, state: registration.active.state } : null, worker: worker ? { scriptURL: worker.scriptURL, state: worker.state } : null } : null });
					return;
				}
				const registration = await get(message._serviceWorkerTarget);
				const worker = registration?.active;
				if (!worker) throw new Error(`No active worker for "${message._serviceWorkerTarget}"`);
				const { _serviceWorkerTarget, ...forwarded } = message;
				const result = await request(worker, forwarded);
				event.ports[0].postMessage({ responseTo: message.requestId, result });
			} catch (error) { event.ports[0].postMessage({ responseTo: message.requestId, error: { message: error.message } }); }
		})();
	});
}

async function initialize() {
	if (typeof window === "undefined" || typeof document === "undefined" || !("serviceWorker" in navigator) || window.top !== window.self) return;
	if (document.readyState !== "complete") await new Promise(resolve => window.addEventListener("load", resolve, { once: true }));

	const workers = Object.create(null);
	let config = window.CoCreateConfig?.serviceWorker;

	if (config) {
		if (!Array.isArray(config)) config = [config];
		for (const worker of config) {
			if (!worker || typeof worker !== "object" || Array.isArray(worker) || typeof worker.name !== "string" || !worker.name) {
				console.error("Invalid service worker configuration", worker);
				continue;
			}
			workers[worker.name] = worker;
		}
	}

	for (const element of document.querySelectorAll("script[service-worker]")) {
		const name = element.getAttribute("service-worker");
		const worker = { name, path: element.getAttribute("src") };
		for (const [attribute, key] of [["service-worker-scope", "scope"], ["service-worker-type", "type"], ["service-worker-update-via-cache", "updateViaCache"]]) {
			if (element.hasAttribute(attribute)) worker[key] = element.getAttribute(attribute);
		}
		workers[name] = worker;
	}

	// Explicit activation enables the built-in worker only without custom declarations.
	if (!Object.keys(workers).length && document.querySelector('[service-worker]:not(script):not([service-worker="false"])')) {
		const path = new URL("/service-worker.js", window.location.href);
		path.searchParams.set("cache", window.CoCreateConfig?.cache || "false");
		workers.application = { name: "application", path: path.href, scope: "/", type: "classic" };
	}

	for (const name in workers) {
		try {
			await serviceWorker.register(workers[name]);
		} catch (error) {
			console.error("Service worker registration failed:", name, error);
		}
	}
}

initialize().catch(error => console.error("Service worker initialization failed", error));

export { init, register, get, unregister, send, on, off };
export default serviceWorker;
