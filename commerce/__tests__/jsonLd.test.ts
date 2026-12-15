import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Seo from "../../website/components/Seo";
import { ProductJsonLd } from "../components/JsonLd";
import type { Product } from "../types/commerce";
import { serializeJsonLd } from "../utils/jsonLd";

const PAYLOAD = '</script><img src=x onerror="alert(1)"><!--';

function scriptBodies(html: string): string[] {
	return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
		(m) => m[1],
	);
}

describe("serializeJsonLd", () => {
	it("round-trips to the same value", () => {
		const value = { a: PAYLOAD, b: [1, "x&y", String.fromCharCode(0x2028, 0x2029)], c: null };
		expect(JSON.parse(serializeJsonLd(value))).toEqual(value);
	});

	it("never emits characters that can end the script element", () => {
		const out = serializeJsonLd({ a: PAYLOAD });
		expect(out).not.toMatch(/[<>&]/);
	});

	it("keeps plain values unchanged", () => {
		expect(serializeJsonLd({ price: 10, name: "Shirt" })).toBe('{"price":10,"name":"Shirt"}');
	});
});

describe("JSON-LD script rendering", () => {
	it("Seo keeps jsonLDs content inside a single script element", () => {
		const html = renderToStaticMarkup(
			createElement(Seo, { jsonLDs: [{ "@type": "Thing", name: PAYLOAD }] }),
		);
		expect(html).not.toContain("<img");
		const bodies = scriptBodies(html);
		expect(bodies).toHaveLength(1);
		expect(JSON.parse(bodies[0]).name).toBe(PAYLOAD);
	});

	it("ProductJsonLd keeps catalog text inside a single script element", () => {
		const product = { "@type": "Product", name: "x", description: PAYLOAD } as unknown as Product;
		const html = renderToStaticMarkup(createElement(ProductJsonLd, { product }));
		expect(html).not.toContain("<img");
		const bodies = scriptBodies(html);
		expect(bodies).toHaveLength(1);
		expect(JSON.parse(bodies[0]).description).toBe(PAYLOAD);
	});
});
