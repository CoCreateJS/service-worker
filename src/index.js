import serviceWorker from "./client.js";

async function initialize() {
	if (!("serviceWorker" in navigator) || window.top !== window.self) return;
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
export default serviceWorker;
