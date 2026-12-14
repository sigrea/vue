import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { molecule, signal } from "@sigrea/core";
import * as api from "@sigrea/vue";
import { createSSRApp, h, onServerPrefetch } from "vue";
import { renderToString } from "vue/server-renderer";

const require = createRequire(import.meta.url);
assert.equal(
	require("@sigrea/vue"),
	api,
	"import and require must share one instance",
);

const count = signal(1);
const counter = molecule(() => ({ count }));
let value;
const app = createSSRApp({
	setup() {
		const model = api.useMolecule(counter);
		value = api.useSignal(model.count);
		onServerPrefetch(async () => {
			await Promise.resolve();
			count.value = 2;
		});
		return () => h("span", String(value.value));
	},
});

assert.equal(await renderToString(app), "<span>2</span>");
count.value = 3;
assert.equal(value.value, 2, "SSR must release the signal subscription");
