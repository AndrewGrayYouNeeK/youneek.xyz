import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LIVE_DEMOS, REPOS } from '../src/data/repos.js';
import { applyChallengePolicy, classifyResponse, isFirstPartyHost } from './verify-url.mjs';
import { selectRecordsToReplace } from './repair-apex-dns.mjs';
import config from '../sites.config.json' with { type: 'json' };

assert.equal(
  classifyResponse({
    status: 403,
    finalUrl: 'https://lillysapp.com/',
    body: '<title>DNS points to prohibited IP | lillysapp.com | Cloudflare</title> error code: 1000',
    contentType: 'text/html',
    challenged: false,
  }),
  'dead'
);
assert.equal(
  classifyResponse({
    status: 402,
    finalUrl: 'https://youneekxyz.vercel.app/',
    body: 'Payment required DEPLOYMENT_DISABLED',
    contentType: 'text/plain',
    challenged: false,
  }),
  'dead'
);
assert.equal(
  classifyResponse({
    status: 200,
    finalUrl: 'https://youneekartifacts.cloudflareaccess.com/cdn-cgi/access/login/youneek.dev',
    body: '<title>Sign in ・ Cloudflare Access</title>',
    contentType: 'text/html',
    challenged: false,
  }),
  'dead'
);
assert.equal(
  classifyResponse({
    status: 403,
    finalUrl: 'https://roll10000.com/',
    body: '<title>Just a moment...</title>',
    contentType: 'text/html',
    challenged: true,
  }),
  'live'
);
assert.equal(
  classifyResponse({
    status: 200,
    finalUrl: 'https://3iatlasgame.xyz/',
    body: '<title>3i-Atlas — The Game</title>',
    contentType: 'text/html',
    challenged: false,
  }),
  'live'
);

assert.equal(isFirstPartyHost('youneek.xyz'), true);
assert.equal(isFirstPartyHost('henad.youneek.dev'), true);
assert.equal(isFirstPartyHost('henad.youneek.xyz'), true);
assert.equal(isFirstPartyHost('example.com'), false);

const challenged = { challenged: true, verdict: 'live', hasPreviousRecord: true };
assert.equal(
  applyChallengePolicy({
    ...challenged,
    candidate: 'https://example.com/new',
    previouslyLinked: false,
  }),
  'dead'
);
assert.equal(
  applyChallengePolicy({
    ...challenged,
    candidate: 'https://example.com/old',
    previouslyLinked: true,
  }),
  'live'
);
assert.equal(
  applyChallengePolicy({
    ...challenged,
    candidate: 'https://youneek.xyz/air-traffic',
    previouslyLinked: false,
  }),
  'live'
);
assert.equal(
  applyChallengePolicy({
    ...challenged,
    candidate: 'https://www.youneek.xyz/air-traffic/privacy',
    previouslyLinked: false,
  }),
  'live'
);
assert.equal(
  applyChallengePolicy({
    ...challenged,
    candidate: 'https://henad.youneek.dev/',
    previouslyLinked: false,
  }),
  'live'
);
assert.equal(
  applyChallengePolicy({
    candidate: 'https://youneek.xyz/air-traffic',
    challenged: true,
    verdict: 'live',
    hasPreviousRecord: false,
    previouslyLinked: false,
  }),
  'live'
);

const records = [
  { id: '1', type: 'A', name: 'youneek.xyz', content: '203.0.113.10' },
  { id: '2', type: 'AAAA', name: 'youneek.xyz', content: '2001:db8::1' },
  { id: '3', type: 'MX', name: 'youneek.xyz', content: 'mail.protonmail.ch' },
  { id: '4', type: 'TXT', name: 'youneek.xyz', content: 'v=spf1 include:_spf.protonmail.ch ~all' },
  { id: '5', type: 'CNAME', name: 'relay.youneek.xyz', content: 'youneek-share-relay.workers.dev' },
  { id: '6', type: 'CNAME', name: 'www.youneek.xyz', content: 'example.com' },
  { id: '7', type: 'A', name: 'calendar.youneek.dev', content: '192.0.2.1' },
];
assert.deepEqual(
  selectRecordsToReplace(records).map((record) => record.id),
  ['1', '2', '6']
);

const names = new Set(REPOS.map((repo) => repo.repoName));
for (const skipped of [
  'Projectpaperclip',
  'workflows-starter-template',
  'containers-template',
  'nextjs-with-supabase',
  'fastapi',
  'Original-YouNeeK-Time',
  'We-hook-slayer',
  'apex-controlYNK222',
  'atc222trainer',
]) {
  assert.equal(names.has(skipped), false, `${skipped} should be omitted`);
}

const byName = Object.fromEntries(REPOS.map((repo) => [repo.repoName, repo]));

function siteUrls(name) {
  return (byName[name]?.sites || []).map((site) => site.url);
}

assert.ok(
  siteUrls('10000TheFinalBoss').includes('https://www.roll10000.com'),
  '10,000 card must link www.roll10000.com'
);
assert.deepEqual(siteUrls('Cloudripper'), ['https://cloudripper.youneek.dev']);
assert.deepEqual(siteUrls('youneek-pro-radarYNK222'), [
  'https://youneek-pro-radarynk222.youneekartifacts.workers.dev',
]);
assert.deepEqual(siteUrls('youneek-calendar'), ['https://calendar.youneek.dev']);
assert.deepEqual(siteUrls('the-architects'), [
  'https://the-architects.youneekartifacts.workers.dev',
]);
assert.equal(byName['youneek-calendar'].extra, true);
assert.equal(byName['the-architects'].extra, true);
assert.equal(byName['youneek-369'].extra, true);
assert.equal(byName['youneek-369'].title, 'YouNeeK™ 369™');
assert.deepEqual(siteUrls('youneek-369'), [
  'https://apps.apple.com/us/app/youneek-369/id6758226028',
]);
assert.equal(byName['youneek-369'].sites[0].label, 'App Store');
assert.equal(byName['youneek-369'].image, '/projects/youneek-369-front.jpg');
assert.equal(byName['youneek-369'].backImage, '/projects/youneek-369-back.jpg');
assert.equal(byName['youneek-369'].imageContain, true);
assert.deepEqual(siteUrls('3i-atlas-the-gameYNK'), ['https://3iatlasgame.xyz']);
assert.deepEqual(siteUrls('YouNeeKTimeTheFinalBoss'), [
  'https://youneektime.com',
  'https://apps.apple.com/us/app/youneek-time/id6758902769',
]);
assert.equal(byName['YouNeeKTimeTheFinalBoss'].sites[1].label, 'App Store');
assert.deepEqual(siteUrls('youneekproradarBABY'), ['https://youneekproradar.com']);
assert.deepEqual(siteUrls('Henad'), [
  'https://henad.youneek.dev',
  'https://henad.youneek.xyz',
]);
assert.equal(byName['Henad'].title, 'Henad™');
assert.match(byName['Henad'].description, /The architecture of understanding/);
assert.equal(byName['Nous'], undefined, 'GitHub repo Nous was renamed to Henad');
assert.equal(byName['Real-Neural-Forge'], undefined, 'Real-Neural-Forge was renamed to Henad');
assert.deepEqual(siteUrls('lilly-s-appYNK222'), []);
assert.deepEqual(siteUrls('youneek'), []);
assert.deepEqual(siteUrls('youneek-time'), [
  'https://apps.apple.com/us/app/youneek-time/id6758902769',
]);
assert.equal(byName['youneek-time'].sites[0].label, 'App Store');
assert.deepEqual(siteUrls('youneek-pro-radar'), []);
assert.deepEqual(siteUrls('Death-terminal-'), ['https://terminal.youneek.dev']);
assert.equal(byName['Death-terminal-'].sites[0].label, 'terminal.youneek.dev');
assert.equal(byName['Death-terminal-'].title, 'YouNeeK Death Terminal™');
assert.match(byName['Death-terminal-'].description, /Vulkan/);

const blob = JSON.stringify({ REPOS, LIVE_DEMOS });
for (const forbidden of [
  'vercel.app',
  'base44.app',
  'lillysapp.com',
  'youneekcare.com',
  'forge.youneek.xyz',
  'forge.youneek.dev',
  'nous.youneek.xyz',
  'nous.youneek.dev',
  'real-neural-forge-api.youneekartifacts.workers.dev',
  'Real-Neural-Forge',
  'Real Neural Forge',
  'neural-forge',
  'Neural Forge',
  'death-terminal-green.vercel.app',
  'relay.youneek.xyz',
]) {
  assert.equal(blob.includes(forbidden), false, forbidden);
}

for (const repo of REPOS) {
  assert.ok(repo.title, repo.repoName);
  assert.ok(repo.description, repo.repoName);
  assert.ok(repo.description.length > 40 && repo.description.length <= 220, `${repo.repoName} description length`);
  if (repo.extra) {
    assert.equal(repo.link, '', `${repo.repoName} has no public repo`);
  } else {
    assert.equal(repo.link, `https://github.com/${config.owner}/${repo.repoName}`);
  }
  const specs = repo.extra
    ? (config.extras || []).find((extra) => extra.repoName === repo.repoName)?.sites
    : config.repos?.[repo.repoName]?.sites;
  const allowed = new Set((specs || []).map((spec) => (typeof spec === 'string' ? spec : spec.url)));
  if (repo.image) {
    assert.ok(fs.existsSync(new URL(`../public${repo.image}`, import.meta.url)), `${repo.repoName} image file is missing`);
  }
  if (repo.sites.length > 0) {
    assert.ok(repo.image, `${repo.repoName} has a live site so it needs a front image`);
    assert.ok(repo.backImage, `${repo.repoName} has a live site so it needs a back image`);
    for (const key of ['image', 'backImage']) {
      assert.ok(
        fs.existsSync(new URL(`../public${repo[key]}`, import.meta.url)),
        `${repo.repoName} ${key} file is missing`
      );
    }
  }
  for (const site of repo.sites) {
    assert.ok(allowed.has(site.url), `${repo.repoName} site ${site.url} is not in sites.config.json`);
    assert.ok(site.url.startsWith('https://'));
  }
}

assert.ok(LIVE_DEMOS.length >= 6);
assert.ok(REPOS.some((repo) => repo.repoName === 'youneek-calendar'), 'calendar card exists');
assert.ok(LIVE_DEMOS.every((repo) => repo.sites.length > 0));

const wrangler = fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
assert.equal(wrangler.includes('"pattern": "relay.youneek.xyz"'), false);
assert.equal(wrangler.includes('"pattern": "youneek.xyz"'), true);
assert.equal(wrangler.includes('"pattern": "www.youneek.xyz"'), true);
assert.equal(wrangler.includes('"account_id": "d74b0de637f4d9d9eb3efb9e13142784"'), true);

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const card = read('../src/components/landing/ProjectCard.jsx');
const tv = read('../src/components/landing/TvStatic.jsx');
const css = read('../src/index.css');
const landing = read('../src/pages/Landing.jsx');
assert.match(card, /<TvStatic/, 'cards without a site must render TvStatic');
assert.match(card, /data-card-back-image/, 'card backs render a picture');
assert.match(card, /data-card-front-image/, 'card fronts render their own picture');
assert.match(card, /is-flipped/, 'cards flip with an is-flipped class for tap and keyboard');
assert.match(card, /aria-pressed/, 'flipped state is exposed to assistive tech');
assert.match(card, /onKeyDown/, 'cards flip with Enter or Space');
assert.match(card, /LIVE SITE/, 'back face has a Live site button label');
assert.match(card, /GITHUB/, 'back face has a GitHub button');
assert.equal(/● LIVE/.test(card), false, 'front face has no LIVE badge');
assert.equal(/padStart\(3, '0'\)/.test(card), false, 'front face has no numbered tag');
for (const [name, file] of [
  ['Project-Alpha', 'project-alpha'],
  ['CryptoVault', 'cryptovault'],
  ['Death-terminal-', 'death-terminal'],
  ['youneek', 'youneek-care'],
]) {
  assert.equal(byName[name].image, `/projects/original/${file}.jpg`, `${name} keeps its original picture`);
}
assert.equal(byName['3i-atlas-the-gameYNK'].image, '/projects/original/3i-atlas-logo-transparent.png', '3i-Atlas card uses the site logo with a transparent background');
assert.equal(byName['3i-atlas-the-gameYNK'].imageTransparent, true, '3i-Atlas card renders with no fill behind the logo');
assert.equal(byName['3i-atlas-the-gameYNK'].backImage, '/projects/original/3i-atlas-logo-card.jpg');
assert.equal(byName['10000TheFinalBoss'].image, '/projects/original/roll10000-logo-card.jpg', '10,000 card uses the roll10000.com logo');
assert.equal(byName['10000TheFinalBoss'].backImage, '/projects/original/roll10000-logo-card.jpg');
assert.equal(byName['used-artifacts'].image, '/projects/original/used-artifacts-logo.png', 'Used Artifacts uses the official transparent logo');
assert.equal(byName['used-artifacts'].imageTransparent, true);
assert.equal(byName['Henad'].image, '/projects/original/henad-fire-hn.webp');
assert.equal(byName['Henad'].imageTransparent, true, 'Henad card renders the Fire HN logo with no fill behind it');
assert.equal(byName['Henad'].backImage, '/projects/original/henad-fire-hn-card.webp');
assert.equal(byName['used-artifacts'].backImage, '/projects/original/used-artifacts-logo-card.jpg');
assert.deepEqual(siteUrls('used-artifacts'), ['https://usedartifacts.com']);
assert.match(byName['used-artifacts'].description, /coming soon/i);
assert.equal(byName['vibesdk-production2'], undefined, 'VibeSDK Production card is removed');
assert.equal(byName['vibesdk-production'], undefined, 'earlier VibeSDK Production card is removed');
assert.equal(byName['apex-controlYNK222'], undefined, 'Apex Control card is removed');
assert.equal(byName['atc222trainer'], undefined, 'ATC222 Trainer card is removed');
assert.equal(config.repos['apex-controlYNK222'], undefined);
assert.equal(config.repos.atc222trainer, undefined);
assert.ok(config.skipRepos.includes('apex-controlYNK222'));
assert.ok(config.skipRepos.includes('atc222trainer'));
assert.equal(byName.YNKAIRTRAFFICGAME.title, 'Air Traffic Controller™');
assert.deepEqual(siteUrls('YNKAIRTRAFFICGAME'), ['https://youneek.xyz/air-traffic']);
assert.equal(byName.YNKAIRTRAFFICGAME.sites[0].label, 'YNK Air Traffic™');
assert.equal(byName.YNKAIRTRAFFICGAME.image, '/projects/ynk-air-traffic-icon.png');
assert.equal(byName.YNKAIRTRAFFICGAME.backImage, '/projects/ynk-air-traffic-back.jpg');
assert.equal(byName.YNKAIRTRAFFICGAME.imageTransparent, true);
assert.match(byName.YNKAIRTRAFFICGAME.description, /offline play/);
assert.equal(byName['unique-sky'].title, 'Unique Sky™');
assert.match(byName['unique-sky'].description, /YouneeK Stars/);
assert.ok(config.repos.YNKAIRTRAFFICGAME);
assert.ok(config.repos['unique-sky']);
for (const name of ['YouNeeKTimeTheFinalBoss', 'youneek-time']) {
  assert.equal(byName[name].image, '/projects/original/youneek-time-watch.jpg', `${name} uses the watch logo`);
  assert.equal(byName[name].backImage, '/projects/original/youneek-time-watch.jpg');
  assert.equal(byName[name].imageContain, true, `${name} contains the watch logo so the full YouNeeK wordmark stays visible`);
}
assert.match(card, /imageContain/, 'ProjectCard must honor imageContain for full wordmark visibility');
assert.equal(byName.Cloudripper.title, 'YouNeeK CloudRipper™');
assert.equal(byName.Cloudripper.image, '/projects/cloudripper-front.jpg', 'CloudRipper card uses the YouNeeK CloudRipper logo');
assert.equal(byName.Cloudripper.backImage, '/projects/cloudripper-back.jpg');
for (const name of ['youneekproradarBABY', 'youneek-pro-radar']) {
  assert.equal(byName[name].image, '/projects/original/pro-radar-neon.webp', `${name} uses the landing page neon sign`);
  assert.equal(byName[name].backImage, '/projects/original/pro-radar-neon.webp');
}
assert.match(tv, /prefers-reduced-motion/, 'TvStatic must respect prefers-reduced-motion');
assert.match(tv, /requestAnimationFrame/, 'TvStatic must animate with rAF');
assert.match(tv, /REDUCED_FRAME_MS/, 'reduced motion must be a slower animation, not a frozen frame');
assert.equal(/data-tv-static=\{reduced \? 'still'/.test(tv), false, 'TvStatic must never freeze');
assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
for (const piece of ['GlitchHero', 'MatrixRain', 'ReactiveGrid']) {
  assert.match(landing, new RegExp(piece), `${piece} belongs to the cyberpunk landing page`);
}
assert.match(css, /Orbitron/);
const airTraffic = [
  'store.js',
  'AirTraffic.jsx',
  'AirTrafficPrivacy.jsx',
  'AirTrafficSupport.jsx',
  'AirTrafficFrame.jsx',
  'StoreButton.jsx',
].map((name) => read(`../src/pages/air-traffic/${name}`)).join('\n');
assert.match(read('../src/App.jsx'), /path="\/air-traffic"/);
assert.match(read('../src/App.jsx'), /path="\/air-traffic\/privacy"/);
assert.match(read('../src/App.jsx'), /path="\/air-traffic\/support"/);
assert.match(airTraffic, /Coming soon/);
assert.match(airTraffic, /export const AIR_TRAFFIC_STORE_URL = ''/);
assert.match(airTraffic, /Data Not Collected/);
assert.match(airTraffic, /on-device/);
assert.match(airTraffic, /https:\/\/github\.com\/AndrewGrayYouNeeK\/YNKAIRTRAFFICGAME\/issues/);
assert.equal(/mailto:/i.test(airTraffic), false);
assert.equal(/base44/i.test(card + tv + landing + airTraffic), false);

console.log(`portfolio tests passed (${REPOS.length} slots, ${LIVE_DEMOS.length} live)`);
