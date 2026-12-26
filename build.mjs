import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import postcss from 'postcss';
import nested from 'tailwindcss/nesting/index.js';
import tailwind from 'tailwindcss';

const mode = process.argv[2] || 'local';
if (!['local', 'staging', 'production'].includes(mode)) throw new Error('Invalid build target');
const out = 'source/assets/build';
const css = 'source/_assets/css';
const entries = ['main', 'turbolinks', 'extsb'];

async function buildSite() {
    await mkdir(out + '/css', { recursive: true });
    await build({
        entryPoints: entries.map(name => 'source/_assets/js/' + name + '.js'),
        outdir: out + '/js',
        bundle: true,
        minify: mode !== 'local',
        sourcemap: true,
        legalComments: 'inline',
    });
    let input = await readFile(css + '/main.css', 'utf8');
    for (const [directive, name] of input.matchAll(/^@import '([a-z]+)';/gm)) {
        const path = css + '/' + name + '.css';
        input = input.replace(directive, await readFile(existsSync(path) ? path : css + '/_' + name + '.css', 'utf8'));
    }
    const result = await postcss([nested(), tailwind('./tailwind.config.js')]).process(input, {
        from: css + '/main.css', to: out + '/css/main.css', map: { inline: false },
    });
    await writeFile(out + '/css/main.css', result.css);
    await writeFile(out + '/css/main.css.map', result.map.toString());

    const manifest = {};
    for (const file of ['/css/main.css', ...entries.map(name => '/js/' + name + '.js')]) {
        const version = createHash('sha256').update(await readFile(out + file)).digest('hex').slice(0, 20);
        manifest[file] = file + '?id=' + version;
    }
    await writeFile(out + '/mix-manifest.json', JSON.stringify(manifest, null, 2));
    execFileSync('php', ['vendor/bin/jigsaw', 'build', mode], { stdio: 'inherit' });
}

await buildSite();
if (process.argv.includes('--watch')) {
    const { watch } = await import('chokidar');
    const server = (await import('browser-sync')).default.create();
    server.init({ server: 'build_local', listen: '127.0.0.1', open: false, ui: false, online: false });
    let queue = Promise.resolve();
    watch(['source', 'config.php', 'navigation.php', 'tailwind.config.js'], {
        ignoreInitial: true,
        ignored: path => path.startsWith(out),
    }).on('all', () => {
        queue = queue.then(buildSite).then(() => server.reload()).catch(console.error);
    });
}
