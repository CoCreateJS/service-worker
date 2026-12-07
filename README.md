# CoCreate Service Worker

Reusable service worker registration and message communication for CoCreate. The browser's native service worker registration list is the source of truth. Module names map to scopes deterministically: `notification` uses `/notification/`, while the existing `application` worker uses `/`.

## Register and discover in a browser

```js
import serviceWorker from "@cocreate/service-worker";

const registration = await serviceWorker.register({
  name: "notification",
  path: "/dist/notification-sw.js",
  scope: "/notification/",
  type: "module"
});

const sameRegistration = await serviceWorker.get("notification");
await serviceWorker.unregister("notification");
```

Names are application level identifiers. Paths must be same-origin HTTP(S), and a supplied scope must match the deterministic name-to-scope convention. Native service worker scope rules still apply, including the script's maximum allowed scope. Browser security and top-level browsing context checks are applied before registration. Concurrent calls for the same name share a temporary pending promise, which is removed on success or failure. `get(name)` searches `navigator.serviceWorker.getRegistrations()` on demand, so lookup works across reloads and tabs without module initialization or a parallel persistent registry. `unregister(name)` uses the same discovery path.

Existing registrations remain discoverable as long as their native scope follows the name convention. The component does not create or modify IndexedDB stores.

## Browser and worker messages

```js
// Browser: requests the named worker and awaits its result.
const result = await serviceWorker.send("notification", {
  execute: "notification.refresh",
  object: { force: true }
}, { timeout: 5000 });

serviceWorker.on("notification.changed", async data => {
  // Update the application UI.
});
```

In a worker bundle, import the worker-specific entry:

```js
import serviceWorker from "@cocreate/service-worker/service-worker";

serviceWorker.on("notification.refresh", async data => {
  return { success: true };
});

// Send to a browser client by its native Client.id.
await serviceWorker.send(clientId, {
  execute: "notification.changed",
  object: { unread: 3 }
});

// Broadcast a request to all connected window clients.
await serviceWorker.broadcast({ execute: "notification.changed", object: {} });

// Requests to another named worker are routed through an open browser client.
const cached = await serviceWorker.send("cache", {
  execute: "cache.read",
  object: { key: "home" }
});
```

The protocol uses `execute`, `object`, a unique request ID, and a correlated response. Handlers may be asynchronous; thrown errors reject the caller. Requests time out after 10 seconds by default; pass `{ timeout }` to change that. `on()` returns an unsubscribe function, and `off(name, handler)` removes a specific listener (`off(name)` removes all listeners for the event). Worker-to-worker messages route through an open browser client because service worker globals do not expose a service worker container for looking up other registrations. The client resolves the destination from the native registration list and relays the request and response.

## Application worker

The `@cocreate/service-worker/register` entry registers `/service-worker.js` after page load. Its script path is fixed; the existing `CoCreateConfig.serviceWorker` value is ignored. When an older application registration uses another script at `/`, the browser is asked to update that registration to `/service-worker.js`. The app worker's logical name is `application` and its scope remains `/`. Importing `@cocreate/service-worker` gives the reusable API without registering an application worker. Independently lazy-loaded modules call `register()` with their own name and script during initialization. The worker script itself remains independently built and owns its fetch, install, activate and other lifecycle events.
