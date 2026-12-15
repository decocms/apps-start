const UNSAFE_CHARS = /[<>&\u2028\u2029]/g;

const toUnicodeEscape = (char: string) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`;

/**
 * Serialize a value for an inline `<script type="application/ld+json">` body.
 * Characters that could close the script element or start an HTML comment
 * are written as JSON unicode escapes, so the parsed JSON is unchanged.
 */
export function serializeJsonLd(value: unknown): string {
	return (JSON.stringify(value) ?? "null").replace(UNSAFE_CHARS, toUnicodeEscape);
}
