const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

/** Validates a caller-supplied value before it is interpolated into a VTEX API path. */
export function pathSegment(value: string | number, label: string): string {
	const segment = String(value);
	if (!SAFE_SEGMENT.test(segment)) {
		throw new Error(`Invalid ${label}`);
	}
	return segment;
}
