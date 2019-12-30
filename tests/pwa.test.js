import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

function pngSize(rel) {
    const bytes = readFileSync(join(ROOT, rel));
    assert.equal(bytes.subarray(1, 4).toString('ascii'), 'PNG', `${rel} should be a PNG`);
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test('index.html links every local stylesheet, script and icon that exists on disk', () => {
    const html = read('index.html');
    const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
        .map((match) => match[1])
        .filter((ref) => !/^(https?:|data:|#|mailto:)/.test(ref));
    assert.ok(refs.length >= 10);
    for (const ref of refs) {
        assert.ok(existsSync(join(ROOT, ref)), `missing asset referenced by index.html: ${ref}`);
    }
    for (const sheet of ['base', 'components', 'shell', 'views', 'travel', 'map', 'profile']) {
        assert.ok(refs.includes(`css/${sheet}.css`), `index.html should link css/${sheet}.css`);
    }
    assert.ok(html.includes('<script type="module" src="js/app.js"></script>'));
    assert.ok(html.includes('rel="manifest"'));
    assert.ok(html.includes('rel="apple-touch-icon"'));
});

test('web app manifest declares installable metadata and valid icons', () => {
    const manifest = JSON.parse(read('manifest.webmanifest'));
    assert.equal(manifest.name, 'ImmuneCheck');
    assert.equal(manifest.short_name, 'ImmuneCheck');
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.theme_color, '#5eb5df');
    assert.equal(manifest.start_url, './index.html');
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
    for (const icon of manifest.icons) {
        assert.ok(existsSync(join(ROOT, icon.src)), `missing manifest icon: ${icon.src}`);
        const size = pngSize(icon.src);
        assert.deepEqual(size, { width: Number(icon.sizes.split('x')[0]), height: Number(icon.sizes.split('x')[1]) });
    }
});

test('apple touch icon and maskable PNG icons have expected dimensions', () => {
    assert.deepEqual(pngSize('assets/icons/icon-192.png'), { width: 192, height: 192 });
    assert.deepEqual(pngSize('assets/icons/icon-512.png'), { width: 512, height: 512 });
    assert.deepEqual(pngSize('assets/icons/apple-touch-icon.png'), { width: 180, height: 180 });
    assert.ok(read('Logos/IC.svg').includes('<svg'));
});

test('service worker precaches unique, existing app-shell files and every module', () => {
    const sw = read('sw.js');
    assert.match(sw, /const CACHE_NAME = '[^']+';/);
    assert.match(sw, /addEventListener\('install'/);
    assert.match(sw, /addEventListener\('activate'/);
    assert.match(sw, /addEventListener\('fetch'/);
    const shellBlock = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
    assert.ok(shellBlock, 'APP_SHELL list should be present');
    const entries = [...shellBlock[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
    assert.equal(new Set(entries).size, entries.length, 'APP_SHELL should not contain duplicates');
    for (const entry of entries) {
        if (entry === './') {
            continue;
        }
        assert.ok(existsSync(join(ROOT, entry)), `missing precached file: ${entry}`);
    }
    assert.ok(entries.includes('index.html'));
    assert.ok(entries.includes('Logos/IC.svg'));
    for (const icon of ['assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/apple-touch-icon.png']) {
        assert.ok(entries.includes(icon), `APP_SHELL should include ${icon}`);
    }
    for (const sheet of ['base', 'components', 'shell', 'views', 'travel', 'map', 'profile']) {
        assert.ok(entries.includes(`css/${sheet}.css`), `APP_SHELL should include css/${sheet}.css`);
    }
    for (const file of [
        'js/app.js',
        'js/ui/dom.js', 'js/ui/icons.js', 'js/ui/components.js',
        'js/views/login.js', 'js/views/signup.js', 'js/views/family.js', 'js/views/records.js',
        'js/views/addVaccination.js', 'js/views/addMember.js', 'js/views/travel.js',
        'js/views/destination.js', 'js/views/map.js', 'js/views/alerts.js',
        'js/views/profile.js', 'js/views/schedule.js',
        'js/data/vaccines.js', 'js/data/destinations.js', 'js/data/outbreaks.js', 'js/data/schedules.js',
        'js/core/dates.js', 'js/core/status.js', 'js/core/records.js', 'js/core/travel.js',
        'js/core/outbreaks.js', 'js/core/validation.js', 'js/core/auth.js', 'js/core/store.js',
    ]) {
        assert.ok(entries.includes(file), `APP_SHELL should include ${file}`);
    }
});

test('repository metadata files are present and well-formed', () => {
    const pkg = JSON.parse(read('package.json'));
    assert.equal(pkg.type, 'module');
    assert.equal(pkg.private, true);
    assert.ok(pkg.scripts && pkg.scripts.test);
    assert.ok(pkg.scripts.check);
    assert.ok(existsSync(join(ROOT, 'scripts/check.sh')));
    assert.ok(existsSync(join(ROOT, 'scripts/serve.sh')));
    assert.ok(existsSync(join(ROOT, '.editorconfig')));
    assert.ok(existsSync(join(ROOT, '.gitignore')));
    assert.ok(read('README.md').includes('ImmuneCheck'));
    assert.ok(read('docs/DISCLAIMER.md').length > 100);
});
