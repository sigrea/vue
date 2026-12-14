import type { Computed } from "@sigrea/core";
import { createComputedHandler } from "@sigrea/core";
import type { DeepReadonly, ShallowRef } from "vue";

import { useSnapshot } from "./useSnapshot";

export function useComputed<T>(
	source: Computed<T>,
): DeepReadonly<ShallowRef<T>> {
	const handler = createComputedHandler(source);
	return useSnapshot(handler);
}
