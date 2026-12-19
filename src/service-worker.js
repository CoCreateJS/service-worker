import { listen, on, off, request, scopeFor } from "./core.js";

async function getRoutingClient() {
	const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
	if (!clients.length) return null;
	try {
		return await Promise.any(clients.map(async client => {
			if (await request(client, { _serviceWorkerProbe: true }, { timeout: 1000 }) !== true) throw new Error("Client cannot route service worker requests");
			return client;
		}));
	} catch {
		return null;
	}
}

async function get(name) {
	const expectedScope = new URL(scopeFor(name), self.location.origin).href;
	if (self.registration.scope === expectedScope) return self.registration;
	const client = await getRoutingClient();
	return client ? request(client, { _serviceWorkerGet: name }) : null;
}

async function unregister(name) {
	const expectedScope = new URL(scopeFor(name), self.location.origin).href;
	if (self.registration.scope === expectedScope) return self.registration.unregister();
	const client = await getRoutingClient();
	return client ? request(client, { _serviceWorkerUnregister: name }) : false;
}

async function sendToClient(clientId, message, options) {
	const client = await self.clients.get(clientId);
	if (!client) throw new Error(`Unknown browser client: ${clientId}`);
	return request(client, message, options);
}

async function sendToWorker(name, message, options) {
	const scope = scopeFor(name);
	const client = await getRoutingClient();
	if (!client) throw new Error("No browser client is available to route a service worker request");
	return request(client, { ...message, _serviceWorkerTarget: name, _serviceWorkerScope: scope }, { ...options, transfer: true });
}

async function send(target, message, options) {
	const client = await self.clients.get(target);
	if (client) return sendToClient(target, message, options);
	return sendToWorker(target, message, options);
}

async function broadcast(message) {
	const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
	for (const client of clients) client.postMessage(message);
	return clients.length;
}

listen(self);

const serviceWorker = { on, off, get, unregister, send, sendToClient, broadcast };
export { on, off, get, unregister, send, sendToClient, broadcast };
export default serviceWorker;
