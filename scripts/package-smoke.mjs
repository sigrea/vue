import assert from "node:assert/strict";

export const peers = ["@sigrea/core@0.7.0", "vue@3.4.0"];

export async function smoke(load) {
	const { molecule, signal } = await load("@sigrea/core");
	const { useMolecule, useSignal, withSsrScope } = await load("@sigrea/vue");
	const { createSSRApp, h } = await load("vue");
	const { renderToString } = await load("vue/server-renderer");

	const counter = molecule(() => ({ count: signal(1) }));
	const app = createSSRApp({
		setup() {
			const { count } = useMolecule(counter);
			const value = useSignal(count);
			return () => h("span", String(value.value));
		},
	});

	assert.equal(
		await withSsrScope((context) => renderToString(app, context)),
		"<span>1</span>",
	);
}
