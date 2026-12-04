import assert from "node:assert/strict";
import { test } from "node:test";
import { dispatch, on, off, request } from "../src/core.js";

function endpoint() {
	return { postMessage(message, ports = []) { dispatch(message, this, ports); } };
}

test("message requests correlate asynchronous handler results", async () => {
	const worker = endpoint();
	const handler = async value => ({ value: value.number + 1 });
	on("test.increment", handler);
	try {
		assert.deepEqual(await request(worker, { execute: "test.increment", object: { number: 4 } }), { value: 5 });
	} finally { off("test.increment", handler); }
});

test("handler errors reject requests and timeouts clean up", async () => {
	const worker = endpoint();
	const handler = () => { throw new Error("handler failed"); };
	on("test.failure", handler);
	try {
		await assert.rejects(request(worker, { execute: "test.failure" }), /handler failed/);
	} finally { off("test.failure", handler); }
	await assert.rejects(request({ postMessage() {} }, { execute: "test.never" }, { timeout: 5 }), /timed out/);
});
