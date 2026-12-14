// @vitest-environment node

import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { type App, createSSRApp, h, onServerPrefetch } from "vue";
import {
	renderToNodeStream,
	renderToString as renderVueToString,
} from "vue/server-renderer";

import {
	computed as createComputed,
	disposeTrackedMolecules,
	molecule,
	onDispose,
	onMount,
	signal,
	watch,
	watchEffect,
} from "@sigrea/core";

import { withSsrScope } from "../ssrCleanup";
import { useComputed } from "../useComputed";
import { useMolecule } from "../useMolecule";
import { useSignal } from "../useSignal";
import { useSnapshot } from "../useSnapshot";

function renderToString(app: App): Promise<string> {
	return withSsrScope((context) => renderVueToString(app, context));
}

async function flushMicrotasks(times = 1): Promise<void> {
	for (let index = 0; index < times; index += 1) {
		await Promise.resolve();
	}
}

function createGate() {
	let open!: () => void;
	const promise = new Promise<void>((resolve) => {
		open = resolve;
	});
	return { promise, open };
}

describe("SSR support", () => {
	afterEach(() => {
		disposeTrackedMolecules();
	});

	it("disposes molecules after server rendering without running mount jobs", async () => {
		let mounted = 0;
		let disposed = 0;
		let watched = 0;
		let effected = 0;

		const source = signal(1);
		const testMolecule = molecule(() => {
			onMount(() => {
				mounted += 1;
			});
			onDispose(() => {
				disposed += 1;
			});
			watch(source, () => {
				watched += 1;
			});
			watchEffect(() => {
				source.value;
				effected += 1;
			});
			return { source };
		});

		const html = await renderToString(
			createSSRApp({
				setup() {
					const instance = useMolecule(testMolecule);
					return () => h("span", String(instance.source.value));
				},
			}),
		);

		expect(html).toBe("<span>1</span>");
		expect(mounted).toBe(0);
		expect(watched).toBe(0);
		expect(effected).toBe(0);

		await flushMicrotasks(2);

		expect(disposed).toBe(1);

		await flushMicrotasks(2);

		expect(disposed).toBe(1);
	});

	it("keeps molecules alive through onServerPrefetch and disposes once after async server rendering", async () => {
		let mounted = 0;
		let disposed = 0;
		let disposedDuringPrefetch = 0;
		let watched = 0;
		let effected = 0;

		const testMolecule = molecule(() => {
			const source = signal(1);
			onMount(() => {
				mounted += 1;
			});
			onDispose(() => {
				disposed += 1;
			});
			watch(source, () => {
				watched += 1;
			});
			watchEffect(() => {
				source.value;
				effected += 1;
			});
			return { source };
		});

		const html = await renderToString(
			createSSRApp({
				setup() {
					const instance = useMolecule(testMolecule);
					onServerPrefetch(async () => {
						await Promise.resolve();
						disposedDuringPrefetch = disposed;
						instance.source.value = 2;
					});
					return () => h("span", String(instance.source.value));
				},
			}),
		);

		expect(html).toBe("<span>2</span>");
		expect(mounted).toBe(0);
		expect(watched).toBe(0);
		expect(effected).toBe(0);
		expect(disposedDuringPrefetch).toBe(0);

		await flushMicrotasks(2);

		expect(disposed).toBe(1);

		await flushMicrotasks(2);

		expect(disposed).toBe(1);
	});

	it("cleans up useSignal subscriptions after server rendering", async () => {
		const count = signal(1);
		const trackedCount = count as typeof count & { subs?: unknown };

		const html = await renderToString(
			createSSRApp({
				setup() {
					const value = useSignal(count);
					return () => h("span", String(value.value));
				},
			}),
		);

		expect(html).toBe("<span>1</span>");

		await flushMicrotasks(2);

		expect(trackedCount.subs).toBeUndefined();

		count.value = 2;
		await flushMicrotasks(2);

		expect(trackedCount.subs).toBeUndefined();
	});

	it("keeps useSignal subscriptions through onServerPrefetch", async () => {
		const count = signal(1);
		const trackedCount = count as typeof count & { subs?: unknown };
		let subscribedDuringPrefetch = false;

		const html = await renderToString(
			createSSRApp({
				setup() {
					const value = useSignal(count);
					onServerPrefetch(async () => {
						await Promise.resolve();
						subscribedDuringPrefetch = trackedCount.subs !== undefined;
						count.value = 2;
					});
					return () => h("span", String(value.value));
				},
			}),
		);

		expect(html).toBe("<span>2</span>");
		expect(subscribedDuringPrefetch).toBe(true);

		await flushMicrotasks(2);

		expect(trackedCount.subs).toBeUndefined();

		count.value = 3;
		await flushMicrotasks(2);

		expect(trackedCount.subs).toBeUndefined();
	});

	it("cleans up useComputed subscriptions after server rendering", async () => {
		let reads = 0;
		const base = signal(2);
		const doubled = createComputed(() => {
			reads += 1;
			return base.value * 2;
		});
		const trackedComputed = doubled as typeof doubled & { subs?: unknown };

		const html = await renderToString(
			createSSRApp({
				setup() {
					const value = useComputed(doubled);
					return () => h("span", String(value.value));
				},
			}),
		);

		expect(html).toBe("<span>4</span>");
		expect(reads).toBe(1);

		await flushMicrotasks(2);

		expect(trackedComputed.subs).toBeUndefined();

		base.value = 4;
		await flushMicrotasks(2);

		expect(reads).toBe(1);
		expect(trackedComputed.subs).toBeUndefined();
	});

	it("keeps useComputed subscriptions through onServerPrefetch", async () => {
		let reads = 0;
		const base = signal(2);
		const tripled = createComputed(() => {
			reads += 1;
			return base.value * 3;
		});
		const trackedComputed = tripled as typeof tripled & { subs?: unknown };
		let subscribedDuringPrefetch = false;

		const html = await renderToString(
			createSSRApp({
				setup() {
					const value = useComputed(tripled);
					onServerPrefetch(async () => {
						await Promise.resolve();
						subscribedDuringPrefetch = trackedComputed.subs !== undefined;
						base.value = 4;
					});
					return () => h("span", String(value.value));
				},
			}),
		);

		expect(html).toBe("<span>12</span>");
		expect(reads).toBe(2);
		expect(subscribedDuringPrefetch).toBe(true);

		await flushMicrotasks(2);

		expect(trackedComputed.subs).toBeUndefined();

		base.value = 5;
		await flushMicrotasks(2);

		expect(reads).toBe(2);
		expect(trackedComputed.subs).toBeUndefined();
	});

	it("disposes molecules after ssrRender server rendering", async () => {
		let disposed = 0;

		const testMolecule = molecule(() => {
			const count = signal(1);
			onDispose(() => {
				disposed += 1;
			});
			return { count };
		});

		const html = await renderToString(
			createSSRApp({
				setup() {
					const instance = useMolecule(testMolecule);
					return { instance };
				},
				ssrRender(
					_ctx: { instance: { count: { value: number } } },
					_push: (chunk: string) => void,
				) {
					_push(`<span>${_ctx.instance.count.value}</span>`);
				},
			}),
		);

		expect(html).toBe("<span>1</span>");

		await flushMicrotasks(2);

		expect(disposed).toBe(1);
	});

	it("keeps molecules alive through onServerPrefetch in ssrRender components", async () => {
		let disposed = 0;
		let disposedDuringPrefetch = 0;

		const testMolecule = molecule(() => {
			const count = signal(1);
			onDispose(() => {
				disposed += 1;
			});
			return { count };
		});

		const html = await renderToString(
			createSSRApp({
				setup() {
					const instance = useMolecule(testMolecule);
					onServerPrefetch(async () => {
						await Promise.resolve();
						disposedDuringPrefetch = disposed;
						instance.count.value = 2;
					});
					return { instance };
				},
				ssrRender(
					_ctx: { instance: { count: { value: number } } },
					_push: (chunk: string) => void,
				) {
					_push(`<span>${_ctx.instance.count.value}</span>`);
				},
			}),
		);

		expect(html).toBe("<span>2</span>");
		expect(disposedDuringPrefetch).toBe(0);

		await flushMicrotasks(2);

		expect(disposed).toBe(1);
	});

	it("cleans up useSignal subscriptions after ssrRender server rendering", async () => {
		const count = signal(1);
		const trackedCount = count as typeof count & { subs?: unknown };

		const html = await renderToString(
			createSSRApp({
				setup() {
					const value = useSignal(count);
					return { value };
				},
				ssrRender(_ctx: { value: string }, _push: (chunk: string) => void) {
					_push(`<span>${_ctx.value}</span>`);
				},
			}),
		);

		expect(html).toBe("<span>1</span>");

		await flushMicrotasks(2);

		expect(trackedCount.subs).toBeUndefined();

		count.value = 2;
		await flushMicrotasks(2);

		expect(trackedCount.subs).toBeUndefined();
	});

	it("cleans up useComputed subscriptions after ssrRender server rendering", async () => {
		let reads = 0;
		const base = signal(2);
		const tripled = createComputed(() => {
			reads += 1;
			return base.value * 3;
		});

		const html = await renderToString(
			createSSRApp({
				setup() {
					const value = useComputed(tripled);
					return { value };
				},
				ssrRender(_ctx: { value: string }, _push: (chunk: string) => void) {
					_push(`<span>${_ctx.value}</span>`);
				},
			}),
		);

		expect(html).toBe("<span>6</span>");
		expect(reads).toBe(1);

		base.value = 4;
		await flushMicrotasks(2);

		expect(reads).toBe(1);
	});

	it("flushes multiple registered SSR cleanups once per ssrRender component", async () => {
		const firstUnsubscribe = vi.fn();
		const secondUnsubscribe = vi.fn();

		const firstHandler = {
			getSnapshot: () => ({ value: "first", version: 0 }),
			subscribe: () => firstUnsubscribe,
		};
		const secondHandler = {
			getSnapshot: () => ({ value: "second", version: 0 }),
			subscribe: () => secondUnsubscribe,
		};

		const html = await renderToString(
			createSSRApp({
				setup() {
					const first = useSnapshot(firstHandler);
					const second = useSnapshot(secondHandler);
					return { first, second };
				},
				ssrRender(
					_ctx: { first: string; second: string },
					_push: (chunk: string) => void,
				) {
					_push(`<span>${_ctx.first}:${_ctx.second}</span>`);
				},
			}),
		);

		expect(html).toBe("<span>first:second</span>");

		await flushMicrotasks(2);

		expect(firstUnsubscribe).toHaveBeenCalledTimes(1);
		expect(secondUnsubscribe).toHaveBeenCalledTimes(1);

		await flushMicrotasks(2);

		expect(firstUnsubscribe).toHaveBeenCalledTimes(1);
		expect(secondUnsubscribe).toHaveBeenCalledTimes(1);
	});

	it("leaves requests independent and keeps parent resources through child prefetch", async () => {
		const childStarted = createGate();
		const finishChild = createGate();
		const disposed = vi.fn<(name: string) => void>();
		const testMolecule = molecule((props: { name: string }) => {
			const status = signal(props.name);
			onDispose(() => {
				disposed(props.name);
				status.value = "disposed";
			});
			return { status };
		});

		const Child = {
			props: {
				read: { type: Function, required: true as const },
			},
			setup(props: { read: () => string }) {
				onServerPrefetch(async () => {
					childStarted.open();
					await finishChild.promise;
				});
				return () => h("span", props.read());
			},
		};
		const slowRequest = renderToString(
			createSSRApp({
				setup() {
					const { status } = useMolecule(testMolecule, { name: "slow" });
					return () => h(Child, { read: () => status.value });
				},
			}),
		);

		try {
			await childStarted.promise;
			expect(
				await renderToString(
					createSSRApp({
						setup() {
							const { status } = useMolecule(testMolecule, { name: "fast" });
							return () => h("span", status.value);
						},
					}),
				),
			).toBe("<span>fast</span>");
			expect(disposed.mock.calls).toEqual([["fast"]]);
		} finally {
			finishChild.open();
		}

		expect(await slowRequest).toBe("<span>slow</span>");
		expect(disposed.mock.calls).toEqual([["fast"], ["slow"]]);
	});

	it("disposes acquired resources and preserves cleanup errors after setup fails", async () => {
		const renderError = new Error("setup failed");
		const cleanupError = new Error("unsubscribe failed");
		const dispose = vi.fn();
		const testMolecule = molecule(() => {
			onDispose(dispose);
			return {};
		});
		const handler = {
			getSnapshot: () => ({ value: 1, version: 0 }),
			subscribe: () => () => {
				throw cleanupError;
			},
		};
		const app = createSSRApp({
			setup() {
				useMolecule(testMolecule);
				useSnapshot(handler);
				throw renderError;
			},
		});

		const rendering = renderToString(app);
		await expect(rendering).rejects.toBeInstanceOf(AggregateError);
		await expect(rendering).rejects.toMatchObject({
			errors: [
				renderError,
				expect.objectContaining({ errors: [cleanupError] }),
			],
		});
		expect(dispose).toHaveBeenCalledTimes(1);
	});

	it("requires an active request scope before acquiring SSR resources", async () => {
		const setup = vi.fn(() => ({}));
		const testMolecule = molecule(setup);

		await expect(
			renderVueToString(
				createSSRApp({
					setup() {
						useMolecule(testMolecule);
						return () => null;
					},
				}),
			),
		).rejects.toThrow("within an active withSsrScope()");
		expect(setup).not.toHaveBeenCalled();
	});

	it("disposes the request when its pipeline is aborted with descendants pending", async () => {
		const childStarted = createGate();
		const finishChild = createGate();
		const done = createGate();
		const controller = new AbortController();
		const dispose = vi.fn();
		const lateSetup = vi.fn(() => ({}));
		const parent = molecule(() => {
			onDispose(dispose);
			return {};
		});
		const child = molecule(lateSetup);
		const Late = {
			setup() {
				try {
					useMolecule(child);
				} finally {
					done.open();
				}
				return () => null;
			},
		};
		const Child = {
			setup() {
				onServerPrefetch(async () => {
					childStarted.open();
					await finishChild.promise;
				});
				return () => h(Late);
			},
		};
		const app = createSSRApp({
			setup() {
				useMolecule(parent);
				return () => h(Child);
			},
		});
		const target = new Writable({
			write(_chunk, _encoding, callback) {
				callback();
			},
		});
		const streamError = vi.fn();
		const rendering = withSsrScope((context) => {
			const stream = renderToNodeStream(app, context);
			stream.on("error", streamError);
			return pipeline(stream, target, {
				signal: controller.signal,
			});
		});

		try {
			await childStarted.promise;
			expect(dispose).not.toHaveBeenCalled();
			controller.abort();
			await expect(rendering).rejects.toMatchObject({ name: "AbortError" });
			expect(dispose).toHaveBeenCalledTimes(1);
		} finally {
			finishChild.open();
		}

		await done.promise;
		await new Promise<void>((resolve) => setImmediate(resolve));
		expect(lateSetup).not.toHaveBeenCalled();
		expect(streamError).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ name: "AbortError" }),
		);
	});
});
