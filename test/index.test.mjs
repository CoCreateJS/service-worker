import assert from "node:assert/strict";
import { test } from "node:test";

test("only registers from the top-level HTTP(S) page", async () => {
	const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
	const originalNavigator = Object.getOwnPropertyDescriptor(
		globalThis,
		"navigator"
	);
	const originalDocument = Object.getOwnPropertyDescriptor(
		globalThis,
		"document"
	);
	let registerCalls = 0;
	const nativeRegistrations = [];
	const iframeWindow = {
		location: {
			href: "about:srcdoc",
			protocol: "about:",
			origin: "null",
			hostname: ""
		}
	};
	iframeWindow.self = iframeWindow;
	iframeWindow.top = {
		location: {
			href: "https://app.example/",
			protocol: "https:",
			origin: "https://app.example",
			hostname: "app.example"
		}
	};

	Object.defineProperties(globalThis, {
		window: {
			configurable: true,
			value: iframeWindow
		},
		navigator: {
			configurable: true,
			value: {
				serviceWorker: {
					register(scriptURL, options) {
						registerCalls += 1;
						const registration = {
							scope: new URL(options.scope, iframeWindow.location.origin).href,
							active: { scriptURL, state: "activated" },
							unregister: async () => { nativeRegistrations.splice(nativeRegistrations.indexOf(registration), 1); return true; }
						};
						nativeRegistrations.push(registration);
						return Promise.resolve(registration);
				},
				getRegistrations() {
						return Promise.resolve(nativeRegistrations);
					}
				}
			}
		},
		document: {
			configurable: true,
			value: { readyState: "complete" }
		}
	});

	try {
		const { default: serviceWorker } = await import(
			`../src/client.js?test=${Date.now()}`
		);

		assert.equal(await serviceWorker.init({ name: "application", path: "/service-worker.js", scope: "/" }), null);
		assert.equal(registerCalls, 0);

		iframeWindow.location = {
			href: "https://app.example/builder/",
			protocol: "https:",
			origin: "https://app.example",
			hostname: "app.example"
		};
		assert.equal(await serviceWorker.init({ name: "application", path: "/service-worker.js", scope: "/" }), null);
		assert.equal(registerCalls, 0);

		iframeWindow.top = iframeWindow.self;
		assert.notEqual(await serviceWorker.init({ name: "application", path: "/service-worker.js", scope: "/" }), null);
		assert.equal(registerCalls, 1);
		assert.equal(await serviceWorker.get("application"), nativeRegistrations[0]);
		assert.equal(await serviceWorker.unregister("application"), true);
		assert.equal(nativeRegistrations.length, 0);
	} finally {
		for (const [key, descriptor] of [
			["window", originalWindow],
			["navigator", originalNavigator],
			["document", originalDocument]
		]) {
			if (descriptor) Object.defineProperty(globalThis, key, descriptor);
			else delete globalThis[key];
		}
	}
});
