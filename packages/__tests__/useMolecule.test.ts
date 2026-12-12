import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
	createApp,
	defineComponent,
	onBeforeUnmount,
	onWatcherCleanup,
	ref,
} from "vue";

import {
	type MoleculeInstance,
	computed,
	disposeTrackedMolecules,
	molecule,
	onDispose,
	onUnmount,
	signal,
} from "@sigrea/core";

import { useMolecule } from "../useMolecule";
import { flushEffects } from "./testUtils";

describe("useMolecule", () => {
	afterEach(() => {
		disposeTrackedMolecules();
	});

	it("throws when invoked without an active component instance", () => {
		const counterMolecule = molecule(() => ({}));

		expect(() => useMolecule(counterMolecule)).toThrow(
			"useMolecule can only be used within a Vue component setup().",
		);
	});

	it("mounts molecule and disposes it alongside the component", async () => {
		const cleanups = vi.fn();
		const counterMolecule = molecule((props: { value: number }) => {
			onUnmount(() => cleanups(props.value));
			return { value: props.value };
		});

		const observed: Array<MoleculeInstance<{ value: number }>> = [];

		const wrapper = mount(
			defineComponent(() => {
				const instance = useMolecule(counterMolecule, { value: 1 });
				observed.push(instance);
				return () => null;
			}),
		);

		expect(observed).toHaveLength(1);
		expect(observed[0].value).toBe(1);

		await wrapper.unmount();
		await flushEffects();

		expect(cleanups).toHaveBeenCalledTimes(1);
		expect(cleanups).toHaveBeenCalledWith(1);
	});

	it("disposes the molecule and stops its props watcher when unmount fails", async () => {
		const failure = new Error("mount cleanup failed");
		const disposed = vi.fn();
		const testMolecule = molecule((_props: { value: number }) => {
			onUnmount(() => {
				throw failure;
			});
			onDispose(disposed);
			return {};
		});
		const source = ref(1);
		const readProps = vi.fn(() => ({ value: source.value }));
		const app = createApp(
			defineComponent(() => {
				useMolecule(testMolecule, readProps);
				return () => null;
			}),
		);
		app.mount(document.createElement("div"));
		readProps.mockClear();

		expect(() => app.unmount()).toThrow(
			expect.objectContaining({ errors: [failure] }),
		);
		expect(disposed).toHaveBeenCalledTimes(1);

		source.value = 2;
		await flushEffects();

		expect(readProps).not.toHaveBeenCalled();
	});

	it("reports unmount, watcher cleanup, and molecule disposal failures", () => {
		const unmountFailure = new Error("mount cleanup failed");
		const watcherFailure = new Error("watcher cleanup failed");
		const disposeFailure = new Error("setup cleanup failed");
		const testMolecule = molecule((_props: { value: number }) => {
			onUnmount(() => {
				throw unmountFailure;
			});
			onDispose(() => {
				throw disposeFailure;
			});
			return {};
		});
		const stopWatcher = vi.fn(() => {
			throw watcherFailure;
		});
		const app = createApp(
			defineComponent(() => {
				useMolecule(testMolecule, () => {
					onWatcherCleanup(stopWatcher, true);
					return { value: 1 };
				});
				return () => null;
			}),
		);
		app.mount(document.createElement("div"));

		expect(() => app.unmount()).toThrow(
			expect.objectContaining({
				errors: [
					expect.objectContaining({ errors: [unmountFailure] }),
					watcherFailure,
					expect.objectContaining({ errors: [disposeFailure] }),
				],
			}),
		);
		expect(stopWatcher).toHaveBeenCalledTimes(1);
	});

	it("releases the failing molecule before Vue handles the error and continues unmounting", () => {
		const failure = new Error("mount cleanup failed");
		const target = new EventTarget();
		const events: string[] = [];
		const testMolecule = molecule((props: { fail: boolean }) => {
			const listener = () => events.push(props.fail ? "failing" : "sibling");
			target.addEventListener("check", listener);
			onDispose(() => target.removeEventListener("check", listener));
			onUnmount(() => {
				if (props.fail) {
					throw failure;
				}
			});
			return {};
		});
		const app = createApp(
			defineComponent(() => {
				useMolecule(testMolecule, { fail: true });
				onBeforeUnmount(() => {
					events.push("next hook");
					target.dispatchEvent(new Event("check"));
				});
				useMolecule(testMolecule, { fail: false });
				return () => null;
			}),
		);
		const handleError = vi.fn(() => {
			events.push("error handler");
			target.dispatchEvent(new Event("check"));
		});
		app.config.errorHandler = handleError;
		app.mount(document.createElement("div"));

		app.unmount();
		target.dispatchEvent(new Event("check"));

		expect(handleError).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ errors: [failure] }),
			expect.anything(),
			"beforeUnmount hook",
		);
		expect(events).toEqual([
			"error handler",
			"sibling",
			"next hook",
			"sibling",
		]);
	});

	it("passes a snapshot of object props and does not react to prop updates", async () => {
		const counterMolecule = molecule((props: { value: number }) => {
			const count = signal(props.value);

			const reset = () => {
				count.value = props.value;
			};

			return { count, reset };
		});

		let instance:
			| MoleculeInstance<{ count: { value: number }; reset: () => void }>
			| undefined;

		const wrapper = mount(
			defineComponent({
				props: {
					value: { type: Number, required: true },
				},
				setup(props) {
					instance = useMolecule(counterMolecule, props as { value: number });
					return () => null;
				},
			}),
			{
				props: {
					value: 1,
				},
			},
		);

		await flushEffects();

		if (instance === undefined) {
			throw new Error("Failed to capture molecule instance.");
		}

		instance.count.value = 0;
		instance.reset();
		expect(instance.count.value).toBe(1);

		await wrapper.setProps({ value: 2 });
		await flushEffects();

		instance.count.value = 0;
		instance.reset();
		expect(instance.count.value).toBe(1);

		await wrapper.unmount();
	});

	it("tracks a props getter for derived molecule props", async () => {
		const counterMolecule = molecule((props: { value: number }) => {
			const count = signal(props.value);
			const reset = () => {
				count.value = props.value;
			};

			return { count, reset };
		});

		let instance:
			| MoleculeInstance<{ count: { value: number }; reset: () => void }>
			| undefined;

		const wrapper = mount(
			defineComponent({
				props: {
					value: { type: Number, required: true },
				},
				setup(props) {
					instance = useMolecule(counterMolecule, () => ({
						value: props.value * 2,
					}));
					return () => null;
				},
			}),
			{
				props: {
					value: 1,
				},
			},
		);

		await flushEffects();

		if (instance === undefined) {
			throw new Error("Failed to capture molecule instance.");
		}

		instance.count.value = 0;
		instance.reset();
		expect(instance.count.value).toBe(2);

		await wrapper.setProps({ value: 3 });
		await flushEffects();

		instance.count.value = 0;
		instance.reset();
		expect(instance.count.value).toBe(6);

		await wrapper.unmount();
	});

	it("syncs top-level key removal from props getters", async () => {
		const dialogMolecule = molecule(
			(props: { disabled?: boolean; open: boolean }) => {
				return {
					disabled: computed(() => props.disabled),
					hasDisabled: computed(() => "disabled" in props),
				};
			},
		);

		const disabled = ref<boolean | undefined>(true);
		let instance:
			| MoleculeInstance<{
					disabled: { value: boolean | undefined };
					hasDisabled: { value: boolean };
			  }>
			| undefined;

		const wrapper = mount(
			defineComponent(() => {
				instance = useMolecule(dialogMolecule, () =>
					disabled.value === undefined
						? { open: true }
						: { disabled: disabled.value, open: true },
				);
				return () => null;
			}),
		);

		await flushEffects();

		if (instance === undefined) {
			throw new Error("Failed to capture molecule instance.");
		}

		expect(instance.hasDisabled.value).toBe(true);
		expect(instance.disabled.value).toBe(true);

		disabled.value = undefined;
		await flushEffects();

		expect(instance.hasDisabled.value).toBe(false);
		expect(instance.disabled.value).toBeUndefined();

		await wrapper.unmount();
	});

	it("stops props getter sync after scope disposal", async () => {
		const counterMolecule = molecule((props: { value: number }) => {
			const count = signal(props.value);
			const reset = () => {
				count.value = props.value;
			};

			return { count, reset };
		});

		const source = ref(1);
		let instance:
			| MoleculeInstance<{ count: { value: number }; reset: () => void }>
			| undefined;

		const wrapper = mount(
			defineComponent(() => {
				instance = useMolecule(counterMolecule, () => ({
					value: source.value,
				}));
				return () => null;
			}),
		);

		await flushEffects();

		if (instance === undefined) {
			throw new Error("Failed to capture molecule instance.");
		}

		source.value = 2;
		await flushEffects();
		instance.count.value = 0;
		instance.reset();
		expect(instance.count.value).toBe(2);

		await wrapper.unmount();

		source.value = 3;
		await flushEffects();
		instance.count.value = 0;
		instance.reset();
		expect(instance.count.value).toBe(2);
	});
});
