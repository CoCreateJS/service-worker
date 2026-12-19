const listeners = new Map();
const pending = new Map();
let sequence = 0;

function dispatch(message, source, ports = [], event) {
	if (!message || typeof message !== "object") return false;
	if (message._serviceWorkerTarget || message._serviceWorkerGet || message._serviceWorkerUnregister || message._serviceWorkerProbe) return false;
	if (message.responseTo && pending.has(message.responseTo)) {
		const request = pending.get(message.responseTo);
		pending.delete(message.responseTo);
		clearTimeout(request.timer);
		ports[0]?.close?.();
		if (message.error) request.reject(Object.assign(new Error(message.error.message || String(message.error)), message.error));
		else request.resolve(message.result);
		return true;
	}
	if (message.requestId && message.execute) {
		const handlers = listeners.get(message.execute) || [];
		const run = async () => {
			try {
				let result;
				for (const handler of handlers) result = await handler(message.object, message);
				const response = { responseTo: message.requestId, result };
				if (ports[0]) ports[0].postMessage(response);
				else source?.postMessage?.(response);
				ports[0]?.close?.();
			} catch (error) {
				const response = { responseTo: message.requestId, error: { name: error?.name, message: error?.message || String(error) } };
				if (ports[0]) ports[0].postMessage(response);
				else source?.postMessage?.(response);
				ports[0]?.close?.();
			}
		};
		const task = run();
		event?.waitUntil?.(task);
		return true;
	}
	const handlers = listeners.get(message.execute || message.action) || [];
	if (handlers.length) {
		const task = Promise.all(handlers.map(handler => Promise.resolve().then(() => handler(message.object ?? message)).catch(() => {})));
		event?.waitUntil?.(task);
	}
	return false;
}

function listen(target) {
	if (!target || typeof target.addEventListener !== "function" || target.__cocreateServiceWorkerListener) return;
	target.__cocreateServiceWorkerListener = true;
	target.addEventListener("message", event => dispatch(event.data, event.source, event.ports, event));
}

function on(name, handler) {
	if (typeof name !== "string" || !name || typeof handler !== "function") throw new TypeError("A non-empty event name and handler are required");
	const handlers = listeners.get(name) || [];
	handlers.push(handler);
	listeners.set(name, handlers);
	return () => off(name, handler);
}

function off(name, handler) {
	if (!handler) { listeners.delete(name); return; }
	const handlers = (listeners.get(name) || []).filter(item => item !== handler);
	if (handlers.length) listeners.set(name, handlers);
	else listeners.delete(name);
}

function request(target, message, { timeout = 10000, transfer = true } = {}) {
	const requestId = `sw-${Date.now().toString(36)}-${(++sequence).toString(36)}-${Math.random().toString(36).slice(2)}`;
	const payload = { ...message, requestId };
	return new Promise((resolve, reject) => {
		let channel;
		const timer = setTimeout(() => { pending.delete(requestId); channel?.port1.close(); channel?.port2.close(); reject(new Error(`Service worker request timed out after ${timeout}ms`)); }, timeout);
		pending.set(requestId, { resolve, reject, timer });
		try {
			if (transfer && typeof MessageChannel !== "undefined") {
				channel = new MessageChannel();
				channel.port1.onmessage = event => dispatch(event.data, null, [channel.port1]);
				target.postMessage(payload, [channel.port2]);
			} else target.postMessage(payload);
		} catch (error) { clearTimeout(timer); pending.delete(requestId); channel?.port1.close(); channel?.port2.close(); reject(error); }
	});
}

function scopeFor(name) {
	if (name === "application") return "/";
	if (typeof name !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) throw new TypeError("Service worker name must be a logical identifier");
	return `/${name}/`;
}

export { dispatch, listen, on, off, request, scopeFor };
