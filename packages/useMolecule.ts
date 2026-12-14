import {
	getCurrentInstance,
	onActivated,
	onBeforeUnmount,
	onDeactivated,
	onMounted,
	onScopeDispose,
	watchEffect,
} from "vue";

import type {
	MoleculeArgs,
	MoleculeFactory,
	MoleculeGetArgs,
	MoleculeInstance,
	MoleculePropsGetter,
	ResolvedMoleculeProps,
} from "@sigrea/core";
import {
	disposeMolecule,
	mountMolecule,
	onDispose,
	unmountMolecule,
	updateMoleculeProps,
} from "@sigrea/core";
import { getSsrScope } from "./ssrCleanup";

export function useMolecule<
	TReturn extends object,
	TProps extends object | void = void,
>(
	molecule: MoleculeFactory<TReturn, TProps>,
	...args: MoleculeGetArgs<TProps>
): MoleculeInstance<TReturn, TProps> {
	if (getCurrentInstance() === null) {
		throw new Error(
			"useMolecule can only be used within a Vue component setup().",
		);
	}

	const ssrScope = getSsrScope();
	const propsSource = args[0];
	const initialProps = resolveProps(propsSource);

	const moleculeArgs =
		initialProps === undefined
			? ([] as MoleculeArgs<TProps>)
			: ([initialProps as TProps] as MoleculeArgs<TProps>);

	const instance = molecule(...moleculeArgs);
	const disposeState = { disposed: false };
	let stopPropsSync: (() => void) | undefined;

	const dispose = (...errors: unknown[]) => {
		if (!disposeState.disposed) {
			disposeState.disposed = true;
			const stop = stopPropsSync;
			stopPropsSync = undefined;
			try {
				stop?.();
			} catch (error) {
				errors.push(error);
			}
			try {
				disposeMolecule(instance);
			} catch (error) {
				errors.push(error);
			}
		}

		if (errors.length === 1) {
			throw errors[0];
		}
		if (errors.length > 1) {
			throw new AggregateError(errors, "Failed to dispose molecule.");
		}
	};

	try {
		if (isPropsGetter<TProps>(propsSource)) {
			const propsGetter = propsSource as MoleculePropsGetter<TProps>;
			let syncedInitialProps = false;
			stopPropsSync = watchEffect(() => {
				const nextProps = resolvePropsForUpdate<TProps>(propsGetter);
				if (!syncedInitialProps) {
					syncedInitialProps = true;
					return;
				}
				updateMoleculeProps(instance, nextProps);
			});
		}
	} catch (error) {
		dispose();
		throw error;
	}

	if (ssrScope !== undefined) {
		onDispose(dispose, ssrScope);
		return instance;
	}

	onMounted(() => {
		mountMolecule(instance);
	});

	onActivated(() => {
		mountMolecule(instance);
	});

	onDeactivated(() => {
		unmountMolecule(instance);
	});

	onBeforeUnmount(() => {
		try {
			unmountMolecule(instance);
		} catch (error) {
			dispose(error);
		}
	});

	onScopeDispose(() => {
		dispose();
	});

	return instance;
}

function resolveProps<TProps extends object | void>(
	source: MoleculeGetArgs<TProps>[0],
): Exclude<TProps, void> | undefined {
	const props = isPropsGetter<TProps>(source) ? source() : source;
	if (props !== undefined && (typeof props !== "object" || props === null)) {
		throw new TypeError("useMolecule props must be an object.");
	}
	return props as Exclude<TProps, void> | undefined;
}

function resolvePropsForUpdate<TProps extends object | void>(
	source: MoleculeGetArgs<TProps>[0],
): ResolvedMoleculeProps<TProps> {
	return (resolveProps(source) ?? {}) as ResolvedMoleculeProps<TProps>;
}

function isPropsGetter<TProps extends object | void>(
	source: MoleculeGetArgs<TProps>[0],
): source is Extract<MoleculeGetArgs<TProps>[0], () => object> {
	return typeof source === "function";
}
