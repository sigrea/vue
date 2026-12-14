# @sigrea/vue

## v0.8.0

[compare changes](https://github.com/sigrea/vue/compare/v0.7.3...v0.8.0)

Ship a single ESM build with signal declarations that resolve against Vue 3.4. Requires Node.js 26 or later and Sigrea core 0.8. ([#47](https://github.com/sigrea/vue/pull/47))

For TypeScript projects using CommonJS, use `module: NodeNext` with TypeScript 5.8 or later.

## v0.7.3

[compare changes](https://github.com/sigrea/vue/compare/v0.7.2...v0.7.3)

Stop the props watcher and dispose the molecule if an unmount callback throws. Preserve any cleanup errors alongside the original error. ([#42](https://github.com/sigrea/vue/pull/42))

## v0.7.2

[compare changes](https://github.com/sigrea/vue/compare/v0.7.1...v0.7.2)

### 🩹 Fixes

- Resolve CommonJS types when requiring `@sigrea/vue` from TypeScript with `module: node16`.

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))

## v0.7.1

[compare changes](https://github.com/sigrea/vue/compare/v0.7.0...v0.7.1)

### 📖 Documentation

- Clarify event-driven action examples ([#23](https://github.com/sigrea/vue/pull/23))
- Improve Vue adapter package docs ([#24](https://github.com/sigrea/vue/pull/24))
- Link use references in Vue README ([#25](https://github.com/sigrea/vue/pull/25))

### 🏡 Chore

- Harden Vue adapter contract and release checks ([#20](https://github.com/sigrea/vue/pull/20))
- Refresh browser compatibility data ([#21](https://github.com/sigrea/vue/pull/21))
- Verify core 0.7.1 dependency ([#22](https://github.com/sigrea/vue/pull/22))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))

## v0.7.0

[compare changes](https://github.com/sigrea/vue/compare/v0.6.1...v0.7.0)

### 🚀 Enhancements

- Support Vue live molecule props ([#19](https://github.com/sigrea/vue/pull/19))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))

## v0.6.1

[compare changes](https://github.com/sigrea/vue/compare/v0.6.0...v0.6.1)

### 🏡 Chore

- Add Vue package support files ([#18](https://github.com/sigrea/vue/pull/18))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))

## v0.6.0

[compare changes](https://github.com/sigrea/vue/compare/v0.5.0...v0.6.0)

### 🩹 Fixes

- Auto-format package.json after changelogen in release tasks ([862e8ac](https://github.com/sigrea/vue/commit/862e8ac))
- Tighten Vue SSR cleanup behavior ([#16](https://github.com/sigrea/vue/pull/16))

### 🏡 Chore

- Fix package.json formatting ([050b2d2](https://github.com/sigrea/vue/commit/050b2d2))
- Require core 0.6 and Node 24 for Vue ([#17](https://github.com/sigrea/vue/pull/17))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))
- Aose-yuu <aose.developer@gmail.com>

## v0.5.0

[compare changes](https://github.com/sigrea/vue/compare/v0.4.0...v0.5.0)

### 🚀 Enhancements

- Integrate @sigrea/core v0.5.0 mount lifecycle ([#15](https://github.com/sigrea/vue/pull/15))

### 🏡 Chore

- Add release_major task to mise.toml ([2992ff6](https://github.com/sigrea/vue/commit/2992ff6))

### ❤️ Contributors

- Aose-yuu <aose.developer@gmail.com>
- Aose ([@aose-yuu](https://github.com/aose-yuu))

## v0.4.0

[compare changes](https://github.com/sigrea/vue/compare/v0.3.1...v0.4.0)

### 🩹 Fixes

- Correct useMolecule spelling in Vue adapter ([c40a81a](https://github.com/sigrea/vue/commit/c40a81a))
- Correct useMolecule spelling in Vue adapter ([#14](https://github.com/sigrea/vue/pull/14))

### 🎨 Styles

- Format package.json ([3b1b360](https://github.com/sigrea/vue/commit/3b1b360))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))
- Aose-yuu <aose.developer@gmail.com>

## v0.3.1

[compare changes](https://github.com/sigrea/vue/compare/v0.3.0...v0.3.1)

### 📖 Documentation

- Enhance documentation and project setup ([#12](https://github.com/sigrea/vue/pull/12))

### 🏡 Chore

- Add mise tasks ([#11](https://github.com/sigrea/vue/pull/11))
- Bump core peer dependency to 0.4.3 ([d7c8d06](https://github.com/sigrea/vue/commit/d7c8d06))
- Bump core to 0.4.3 ([#13](https://github.com/sigrea/vue/pull/13))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))
- Aose-yuu <aose.developer@gmail.com>

## v0.3.0

[compare changes](https://github.com/sigrea/vue/compare/v0.2.1...v0.3.0)

### 🚀 Enhancements

- ⚠️  Migrate adapter to Molecule API ([#10](https://github.com/sigrea/vue/pull/10))

### 🤖 CI

- Migrate to OIDC trusted publishing ([#9](https://github.com/sigrea/vue/pull/9))
- Fix publish workflow to use OIDC ([78d6609](https://github.com/sigrea/vue/commit/78d6609))

#### ⚠️ Breaking Changes

- ⚠️  Migrate adapter to Molecule API ([#10](https://github.com/sigrea/vue/pull/10))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))
- Aose-yuu <aose.developer@gmail.com>

## v0.2.1

[compare changes](https://github.com/sigrea/vue/compare/v0.2.0...v0.2.1)

### 🎨 Styles

- Inline package manifest arrays ([0a0f765](https://github.com/sigrea/vue/commit/0a0f765))

### ❤️ Contributors

- Aose-yuu <aose.developer@gmail.com>

## v0.2.0

[compare changes](https://github.com/sigrea/vue/compare/v0.1.0...v0.2.0)

### 📖 Documentation

- Expand vue adapter README guidance ([2d3fde5](https://github.com/sigrea/vue/commit/2d3fde5))
- Expand vue adapter README guidance ([#6](https://github.com/sigrea/vue/pull/6))

### 🏡 Chore

- Add release automation workflows ([#4](https://github.com/sigrea/vue/pull/4))
- Update sigrea/core v0.3.1 ([711c750](https://github.com/sigrea/vue/commit/711c750))
- Update sigrea/core v0.3.1 ([#5](https://github.com/sigrea/vue/pull/5))
- Switch to changelogen release flow ([ae29e64](https://github.com/sigrea/vue/commit/ae29e64))
- Switch to changelogen release flow ([#7](https://github.com/sigrea/vue/pull/7))
- Add semantic PR check and concise template ([a24fbb9](https://github.com/sigrea/vue/commit/a24fbb9))
- Add semantic PR check and concise template ([#8](https://github.com/sigrea/vue/pull/8))

### ❤️ Contributors

- Aose ([@aose-yuu](https://github.com/aose-yuu))
- Aose-yuu <aose.developer@gmail.com>

## 0.1.0

### Minor Changes

- 0f68ad6: Deliver the first set of Vue composables for Sigrea signals, including writable signal support and a playground counter demo.
