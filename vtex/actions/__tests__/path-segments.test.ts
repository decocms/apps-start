import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureVtex, setVtexFetch } from "../../client";
import { addItemsToCart, getOrCreateCart, updateOrderFormAttachment } from "../checkout";
import {
	createDocument,
	getDocument,
	patchDocument,
	searchDocuments,
	searchDocumentsFull,
	uploadAttachment,
} from "../masterData";
import { cancelOrder } from "../orders";

const calls: string[] = [];

function okResponse(): Response {
	return {
		ok: true,
		status: 200,
		statusText: "OK",
		headers: new Headers(),
		json: () => Promise.resolve({}),
	} as Response;
}

const TRAVERSAL = [
	"../../oms/pvt/orders/1?",
	"..%2f..%2foms",
	"%2e%2e/oms",
	"a/b",
	"a?b=1",
	"a#b",
	"",
	".",
	"..",
];

describe("VTEX actions reject unsafe path segments", () => {
	beforeEach(() => {
		calls.length = 0;
		configureVtex({ account: "testaccount", appKey: "k", appToken: "t" });
		setVtexFetch(((url: string) => {
			calls.push(new URL(url).pathname);
			return Promise.resolve(okResponse());
		}) as typeof fetch);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	for (const bad of TRAVERSAL) {
		it(`masterData rejects entity/documentId ${JSON.stringify(bad)}`, async () => {
			await expect(getDocument({ entity: bad, documentId: "x" })).rejects.toThrow("Invalid");
			await expect(getDocument({ entity: "CL", documentId: bad })).rejects.toThrow("Invalid");
			await expect(patchDocument({ entity: bad, documentId: "x", data: {} })).rejects.toThrow(
				"Invalid",
			);
			await expect(createDocument({ entity: bad, data: {} })).rejects.toThrow("Invalid");
			await expect(searchDocuments({ entity: bad, filter: "a=b" })).rejects.toThrow("Invalid");
			await expect(searchDocumentsFull({ acronym: bad })).rejects.toThrow("Invalid");
			await expect(
				uploadAttachment({
					entity: bad,
					documentId: "x",
					field: "f",
					fileName: "a.txt",
					fileBase64: "",
					contentType: "text/plain",
				}),
			).rejects.toThrow("Invalid");
			expect(calls).toEqual([]);
		});

		it(`checkout rejects orderFormId/attachment ${JSON.stringify(bad)}`, async () => {
			await expect(getOrCreateCart({ orderFormId: bad || "x/" })).rejects.toThrow("Invalid");
			await expect(addItemsToCart({ orderFormId: bad, orderItems: [] })).rejects.toThrow("Invalid");
			await expect(
				updateOrderFormAttachment({ orderFormId: "abc123", attachment: bad, body: {} }),
			).rejects.toThrow("Invalid");
			await expect(cancelOrder(bad, "reason")).rejects.toThrow("Invalid");
			expect(calls).toEqual([]);
		});
	}

	it("still sends well-formed identifiers to the expected endpoints", async () => {
		await getDocument({ entity: "CL", documentId: "3f2a9c1e-0b7d-4c1a-9a55-1f2e3d4c5b6a" });
		await addItemsToCart({ orderFormId: "0123abcdef0123abcdef0123abcdef01", orderItems: [] });
		await updateOrderFormAttachment({
			orderFormId: "0123abcdef0123abcdef0123abcdef01",
			attachment: "shippingData",
			body: {},
		});
		await cancelOrder("v1234567abc-01", "reason");
		expect(calls).toEqual([
			"/api/dataentities/CL/documents/3f2a9c1e-0b7d-4c1a-9a55-1f2e3d4c5b6a",
			"/api/checkout/pub/orderForm/0123abcdef0123abcdef0123abcdef01/items",
			"/api/checkout/pub/orderForm/0123abcdef0123abcdef0123abcdef01/attachments/shippingData",
			"/api/checkout/pub/orders/v1234567abc-01/user-cancel-request",
		]);
	});
});
