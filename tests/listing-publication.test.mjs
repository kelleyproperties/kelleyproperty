import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const project = resolve(import.meta.dirname, '..');

function listing(title, publication, location = '') {
  return `---
title: ${title}
publication: ${publication}
city: Cedar Rapids
type: Apartment
beds: 1
baths: 1
summary: Test listing.
address: 123 Example Street, Cedar Rapids, IA
${location}images:
  - "../../assets/properties/test-visible/photo.jpg"
---

Test description.
`;
}

test('publication controls routes, public content and optional map pins', { timeout: 240000 }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'kelley-listing-test-'));
  try {
    for (const name of ['src', 'public', 'astro.config.mjs', 'tsconfig.json', 'package.json']) {
      await cp(join(project, name), join(root, name), { recursive: true });
    }
    await symlink(join(project, 'node_modules'), join(root, 'node_modules'), 'junction');
    const content = join(root, 'src', 'content', 'properties');
    const photos = join(root, 'src', 'assets', 'properties', 'test-visible');
    await mkdir(photos);
    await cp(join(project, 'src', 'assets', 'properties', 'lancer', '01.jpg'), join(photos, 'photo.jpg'));
    const lamplight = join(content, 'lamplight-terrace.md');
    await writeFile(lamplight, (await readFile(lamplight, 'utf8')).replace('---', '---\npublication: archived'));
    await writeFile(join(content, 'test-visible.md'), listing('Visible Example Property', 'published'));
    await writeFile(join(content, 'test-draft.md'), listing('Draft Example Property', 'draft'));
    await writeFile(join(content, 'test-archived.md'), listing('Archived Example Property', 'archived'));

    const build = () => execFileSync(process.execPath, [join(project, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build'], {
      cwd: root,
      env: { ...process.env, BASE_PATH: '/preview', SITE_URL: 'https://example.test' },
      stdio: 'pipe',
    });
    build();
    const dist = join(root, 'dist');
    const listingPage = await readFile(join(dist, 'properties', 'index.html'), 'utf8');
    const home = await readFile(join(dist, 'index.html'), 'utf8');
    const apply = await readFile(join(dist, 'apply', 'index.html'), 'utf8');
    const detail = await readFile(join(dist, 'properties', 'test-visible', 'index.html'), 'utf8');
    const mapData = listingPage.match(/<script[^>]*id="map-data"[^>]*>(.*?)<\/script>/s);
    assert.ok(mapData, 'listing map data exists');
    assert.ok(listingPage.includes('Visible Example Property'));
    assert.ok(apply.includes('Visible Example Property'));
    assert.ok(listingPage.includes('/preview/properties/test-visible/'));
    assert.ok(JSON.parse(mapData[1]).some((point) => point.id === 'lancer'));
    assert.ok(!JSON.parse(mapData[1]).some((point) => point.id === 'test-visible'));
    assert.ok(!detail.includes('id="detail-map"'));
    for (const name of ['Draft Example Property', 'Archived Example Property', 'Lamplight Terrace']) {
      for (const page of [listingPage, home, apply]) assert.ok(!page.includes(name));
    }
    for (const id of ['test-draft', 'test-archived', 'lamplight-terrace']) {
      await assert.rejects(readFile(join(dist, 'properties', id, 'index.html')), { code: 'ENOENT' });
      await assert.rejects(readFile(join(dist, 'property', id, 'index.html')), { code: 'ENOENT' });
    }

    const invalid = join(content, 'test-invalid.md');
    await writeFile(invalid, listing('Invalid Example Property', 'published', 'location:\n  lat: 91\n  lng: -91\n'));
    assert.throws(build, (error) => {
      const output = `${error.stdout}${error.stderr}`;
      assert.match(output, /lat/);
      assert.match(output, /90/);
      return true;
    });
    await rm(invalid);

    for (const name of await readdir(content)) await rm(join(content, name));
    build();
    const emptyHome = await readFile(join(dist, 'index.html'), 'utf8');
    const emptyListings = await readFile(join(dist, 'properties', 'index.html'), 'utf8');
    assert.ok(emptyHome.includes('View all 0 listings'));
    assert.ok(emptyListings.includes('0</strong> results'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
