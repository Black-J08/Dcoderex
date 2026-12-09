const esbuild = require('esbuild');

const production = process.argv.includes('--production');
const watch = process.argv.includes('--watch');

async function main() {
    const ctx = await esbuild.context({
        entryPoints: ['src/extension.ts'],
        bundle: true,
        format: 'cjs',
        platform: 'node',
        outfile: 'dist/extension.js',
        external: ['vscode'],
        sourcemap: !production,
        sourcesContent: false,
        minify: production,
        target: 'esnext',
        logLevel: 'warning',
    });

    if (watch) {
        await ctx.watch();
        console.log('[watch] Build started, watching for changes...');
    } else {
        await ctx.rebuild();
        await ctx.dispose();
        console.log(production ? '[package] Production build complete' : '[compile] Development build complete');
    }
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});