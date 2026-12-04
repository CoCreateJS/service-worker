import { listen, on, off, request } from "./core.js";

function scopeFor(name) {
	if (name === "application") return "/";
	if (typeof name !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) throw new TypeError("Service worker name must be a logical identifier");
	return `/${name}/`;
}

async function get(name) {
	const expectedScope = new URL(scopeFor(name), self.location.origin).href;
	if (self.registration.scope === expectedScope) return self.registration;
	const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
	if (!clients.length) return null;
	return request(clients[0], { _serviceWorkerGet: name });
}

async function unregister(name) {
	const registration = await get(name);
	if (!registration) return false;
	if (registration === self.registration) return registration.unregister();
	const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
	if (!clients.length) return false;
	return request(clients[0], { _serviceWorkerUnregister: name });
}

async function sendToClient(clientId, message, options) {
	const client = await self.clients.get(clientId);
	if (!client) throw new Error(`Unknown browser client: ${clientId}`);
	return request(client, message, options);
}

async function sendToWorker(name, message, options) {
	const scope = scopeFor(name);
	const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
	if (!clients.length) throw new Error("No browser client is available to route a service worker request");
	return request(clients[0], { ...message, _serviceWorkerTarget: name, _serviceWorkerScope: scope }, options);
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

if (!self.__cocreateWorkerProtocol) {
	self.__cocreateWorkerProtocol = true;
	listen(self);
}

const serviceWorker = { on, off, get, unregister, send, sendToClient, broadcast };
export { on, off, get, unregister, send, sendToClient, broadcast };
export default serviceWorker;
