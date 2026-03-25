import * as esbuild from 'esbuild';

const isWatch = process.argv.includes('--watch');

async function build() {
  const ctx = await esbuild.context({
    entryPoints: ['src/widget.ts'],
    bundle: true,
    minify: true,
    sourcemap: false,
    target: ['es2018'],
    format: 'iife',
    outfile: '../server/public/widget.js',
  });

  if (isWatch) {
    await ctx.watch();
    console.log('Watching for changes...');
  } else {
    await ctx.rebuild();
    await ctx.dispose();
    const fs = await import('fs');
    const stat = fs.statSync('../server/public/widget.js');
    console.log(`Built widget.js (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
