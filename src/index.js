import serviceWorker from "./client.js";

async function registerApplicationWorker() {
	if (!("serviceWorker" in navigator)) return null;
	if (document.readyState !== "complete") await new Promise(resolve => window.addEventListener("load", resolve, { once: true }));
	const config = window.CoCreateConfig || {};
	const path = new URL(config.serviceWorker || "/service-worker.js", window.location.href);
	path.searchParams.set("cache", config.cache || "false");
	return serviceWorker.register({ name: "application", path: path.href, scope: "/", type: "classic" });
}

registerApplicationWorker().catch(error => console.error("Service worker registration failed", error));
export default serviceWorker;
