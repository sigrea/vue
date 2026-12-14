import { createScope, disposeScope } from "@sigrea/core";
import type { Scope } from "@sigrea/core";
import { inject, ssrContextKey } from "vue";

type SSRContext = Record<string, unknown> & {
	teleports?: Record<string, string>;
};

const requestScopes = new WeakMap<SSRContext, Scope>();

export async function withSsrScope<T>(
	render: (context: SSRContext) => Promise<T>,
): Promise<T> {
	const context: SSRContext = {};
	const scope = createScope();
	requestScopes.set(context, scope);

	let result: T;
	try {
		result = await render(context);
	} catch (renderError) {
		try {
			disposeScope(scope);
		} catch (cleanupError) {
			throw new AggregateError(
				[renderError, cleanupError],
				"Vue SSR rendering and cleanup failed.",
			);
		}
		throw renderError;
	}

	disposeScope(scope);
	return result;
}

export function getSsrScope(): Scope | undefined {
	const context = inject<SSRContext | undefined>(ssrContextKey, undefined);
	if (context === undefined) {
		return undefined;
	}
	const scope = requestScopes.get(context);
	if (scope === undefined || scope.isDisposed) {
		throw new Error(
			"Render Sigrea Vue components within an active withSsrScope().",
		);
	}
	return scope;
}
