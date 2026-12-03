# CoCreate Service Worker

Service worker registration and lifecycle support for CoCreate. Importing the component registers the configured worker after the page loads. It does not require a DOM attribute or action.

## Install

```sh
yarn add @cocreate/service-worker
```

## Configure

The default worker path is `/service-worker.js`. Override it through `window.CoCreateConfig` before the CoCreate bundle loads:

```html
<script>
	window.CoCreateConfig = {
		serviceWorker: "/service-worker.js",
		cache: "false"
	};
</script>
```

Serve the built `dist/service-worker.js` at the configured path on the application's origin. The default worker composes CoCreate's notification handlers. To maintain an application-specific worker, start from [`src/service-worker.js`](src/service-worker.js) or import `installNotificationWorker` from `@cocreate/notification/service-worker` in your own worker build. The browser registration module registers the resulting worker script.

See [`demo/index.html`](demo/index.html) and [the documentation](docs/index.html).
