import { defineConfig } from 'tsdown';

export default defineConfig({
	target: 'esnext',
	clean: true,
	dts: true,
	entry: ['src/index.ts', 'src/schema/valibot.ts', 'src/schema/zod.ts'],
	// keep .js/.d.ts names so the paths in package.json stay valid
	fixedExtension: false,
	format: ['esm', 'cjs'],
	outDir: 'lib',
	platform: 'node',
});
