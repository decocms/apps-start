import { beforeEach, describe, expect, it } from "vitest";
import { configureVtex, setVtexFetch } from "../../client";
import { proxyToVtex } from "../proxy";

let lastInit: RequestInit | undefined;

function okResponse(): Response {
	return new Response("{}", { status: 200 });
}

describe("proxyToVtex credentials", () => {
	beforeEach(() => {
		lastInit = undefined;
		configureVtex({ account: "testaccount", appKey: "key", appToken: "token" });
		setVtexFetch(((_url: string, init?: RequestInit) => {
			lastInit = init;
			return Promise.resolve(okResponse());
		}) as typeof fetch);
	});

	it("does not attach the store appKey/appToken by default", async () => {
		await proxyToVtex(new Request("https://store.example/api/oms/pvt/orders"));
		const headers = new Headers(lastInit?.headers);
		expect(headers.get("x-vtex-api-appkey")).toBeNull();
		expect(headers.get("x-vtex-api-apptoken")).toBeNull();
	});

	it("attaches credentials only when forwardAppCredentials is true", async () => {
		await proxyToVtex(new Request("https://store.example/api/x"), { forwardAppCredentials: true });
		const headers = new Headers(lastInit?.headers);
		expect(headers.get("x-vtex-api-appkey")).toBe("key");
		expect(headers.get("x-vtex-api-apptoken")).toBe("token");
	});
});
