// playroom이 연결한 게임의 최신 커밋, 배포/헬스체크, 공개 페이지를 검사한다.
// 네트워크 읽기만 수행하며 저장소나 배포를 변경하지 않는다.
// 검사가 실패해도 끝까지 진행하고, 마지막에 실패 목록을 모아 알린 뒤 종료 코드 1로 끝난다.
// --offline: 네트워크 없이 games.js와 검사 목록의 정합성만 확인한다.
import { readFile, realpath, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const args = process.argv.slice(2);
const unknownArg = args.find(arg => arg !== '--offline');
if (unknownArg) throw new Error(`알 수 없는 옵션입니다: ${unknownArg}`);
const offline = args.includes('--offline');

const owner = 'esin3329';
const games = [
  {
    repo: 'neon-bastion',
    title: 'NEON BASTION',
    workflows: ['CI', 'pages build and deployment'],
  },
  {
    repo: 'last-ember',
    title: 'LAST EMBER',
    pageUrl: 'https://last-ember-bib.pages.dev/',
    mirrorUrl: 'https://esin3329.github.io/last-ember/',
    healthUrl: 'https://last-ember-bib.pages.dev/api/health',
    healthKind: 'last-ember',
    workflows: ['Deploy to GitHub Pages'],
  },
  {
    repo: 'orbit-arena-server',
    id: 'orbit-arena',
    title: 'Orbit Arena',
    pageUrl: 'https://orbit-arena-server.qlqlf2226.workers.dev/',
    healthUrl: 'https://orbit-arena-server.qlqlf2226.workers.dev/health',
    workflows: ['CI'],
    deploymentJob: 'deploy',
    deploymentHealthStep: 'Verify production health',
  },
  {
    repo: 'idle-game-server',
    id: 'idle-game-server',
    title: 'CORE FORGE',
    pageUrl: 'https://core-forge-web.qlqlf2226.workers.dev/',
    healthUrl: 'https://idle-game-server.qlqlf2226.workers.dev/health',
    readyUrl: 'https://idle-game-server.qlqlf2226.workers.dev/ready',
    healthKind: 'idle-game-server',
    workflows: ['CI'],
    manualDeployWarning: 'worker / wrangler deploy --dry-run: CI는 번들만 검증하며 최신 커밋의 자동 배포는 확인하지 않습니다.',
  },
  {
    repo: 'terrarium-daemon',
    id: 'terrarium-daemon',
    title: '테라리움 데몬',
    pageUrl: 'https://terrarium-daemon.qlqlf2226.workers.dev/',
    healthUrl: 'https://terrarium-daemon.qlqlf2226.workers.dev/health',
    manifestUrl: 'https://terrarium-daemon.qlqlf2226.workers.dev/manifest.webmanifest',
    healthKind: 'terrarium-daemon',
    workflows: ['CI'],
    manualDeployWarning: 'cloudflare / wrangler deploy --dry-run: CI는 번들만 검증하며 최신 커밋의 자동 배포는 확인하지 않습니다.',
  },
  {
    repo: 'dokkaebi-hwatu',
    title: '도깨비판',
    pageUrl: 'https://dokkaebi-hwatu.qlqlf2226.workers.dev/',
    workflows: ['CI'],
    manualDeployWarning: 'verify / wrangler deploy --dry-run: CI는 번들만 검증하며 최신 커밋의 자동 배포는 확인하지 않습니다.',
  },
  {
    repo: 'dungap',
    title: '둔갑',
    pageUrl: 'https://dungap.qlqlf2226.workers.dev/',
    workflows: ['CI'],
    manualDeployWarning: 'verify / wrangler deploy --dry-run: CI는 번들만 검증하며 최신 커밋의 자동 배포는 확인하지 않습니다.',
  },
  {
    repo: 'after-hours',
    title: '폐장 후',
    pageUrl: 'https://after-hours.qlqlf2226.workers.dev/',
    healthUrl: 'https://after-hours.qlqlf2226.workers.dev/health',
    healthKind: 'after-hours',
    workflows: ['CI'],
    manualDeployWarning: 'verify / wrangler deploy --dry-run: CI는 번들만 검증하며 최신 커밋의 자동 배포는 확인하지 않습니다.',
  },
  // 2027 AAA Lineup은 별도 GitHub 저장소 없이 하나의 공개 페이지에서 네 게임을 실행한다.
  // 저장소가 없어 Actions 검사는 건너뛰고 공개 페이지 응답만 확인한다.
  {
    id: 'iron-shroud',
    title: 'Antigravity Studios — 2027 AAA Lineup',
    pageUrl: 'https://aaa-lineup-2027.cloud.run/',
  },
  {
    id: 'kurokage',
    title: 'Antigravity Studios — 2027 AAA Lineup',
    pageUrl: 'https://aaa-lineup-2027.cloud.run/',
  },
  {
    id: 'resonance',
    title: 'Antigravity Studios — 2027 AAA Lineup',
    pageUrl: 'https://aaa-lineup-2027.cloud.run/',
  },
  {
    id: 'valkyrie',
    title: 'Antigravity Studios — 2027 AAA Lineup',
    pageUrl: 'https://aaa-lineup-2027.cloud.run/',
  },
];

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'playroom-game-update-check',
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

async function read(url, format, requestHeaders = { 'Cache-Control': 'no-cache' }) {
  try {
    const response = await fetch(url, { headers: requestHeaders, signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { status: response.status, body: await response[format]() };
  } catch (cause) {
    throw new Error(`${url}: ${cause.cause?.message ?? cause.message}`, { cause });
  }
}

async function githubJson(path) {
  return (await read(`https://api.github.com${path}`, 'json', headers)).body;
}

// 같은 pageUrl을 공유하는 항목이 여러 개면 fetch는 한 번만 수행한다.
const pageCache = new Map();
function readPage(pageUrl) {
  if (!pageCache.has(pageUrl)) pageCache.set(pageUrl, read(pageUrl, 'text'));
  return pageCache.get(pageUrl);
}

const failures = [];

// 검사 하나를 실행한다. 실패는 기록만 하고 다음 검사를 계속한다.
async function check(scope, run) {
  try {
    return await run();
  } catch (error) {
    failures.push(`${scope}: ${error.message}`);
    console.log(`  ✗ ${error.message}`);
    return undefined;
  }
}

const repoRoot = new URL('../', import.meta.url);

async function loadGallery() {
  const gallerySource = await readFile(new URL('games.js', repoRoot), 'utf8');
  const gamesDecl = gallerySource.match(/^\s*const\s+games\s*=\s*\[[\s\S]*?\]\s*;(?=\s*const\s+list\s*=)/m)?.[0];
  if (!gamesDecl) throw new Error('games.js에서 games 배열 선언을 찾을 수 없습니다.');
  const galleryGames = runInNewContext(`${gamesDecl}; games`, Object.create(null), { timeout: 1000 });
  if (!Array.isArray(galleryGames)) throw new Error('games.js의 games가 배열이 아닙니다.');
  return galleryGames;
}

async function checkArt(id, art) {
  if (typeof art !== 'string' || !art.trim() || art !== art.trim() ||
      art.startsWith('/') || /[:\\?#\x00-\x1f]/.test(art) ||
      art.replace(/%2e/gi, '.').split('/').includes('..')) {
    throw new Error(`${id}의 전시 이미지는 저장소 내부의 상대 경로여야 합니다: ${art}`);
  }
  const artUrl = new URL(art, repoRoot);
  if (!artUrl.href.startsWith(repoRoot.href)) {
    throw new Error(`${id}의 전시 이미지 경로가 저장소를 벗어납니다: ${art}`);
  }
  try {
    if (!pathToFileURL(await realpath(artUrl)).href.startsWith(repoRoot.href) ||
        !(await stat(artUrl)).isFile()) {
      throw new Error('저장소 내부의 일반 파일이 아닙니다.');
    }
  } catch (cause) {
    throw new Error(`${id}의 전시 이미지가 없거나 저장소 내부의 일반 파일이 아닙니다: ${art}`, { cause });
  }
}

// 공개 페이지 주소. 저장소 기반 게임은 GitHub Pages를, 외부 웹 전용 게임은 pageUrl을 그대로 쓴다.
const expectedPageUrl = game => {
  if (game.pageUrl) return game.pageUrl;
  if (game.repo) return `https://${owner}.github.io/${game.repo}/`;
  throw new Error(`${game.id ?? game.repo} 항목에 pageUrl도 repo도 없습니다. 공개 페이지 주소를 알 수 없습니다.`);
};

async function checkGallery() {
  console.log('games.js');
  const monitoredIds = new Set();
  for (const game of games) {
    const id = game.id ?? game.repo;
    await check('games.js', () => {
      if (monitoredIds.has(id)) throw new Error(`검사 목록에 중복된 ID가 있습니다: ${id}`);
    });
    monitoredIds.add(id);
  }

  const galleryGames = await check('games.js', loadGallery);
  if (!galleryGames) return;

  const entries = new Map();
  for (const entry of galleryGames) {
    await check('games.js', () => {
      const id = entry?.id;
      if (typeof id !== 'string' || !id.trim()) throw new Error('games.js에 ID가 없는 항목이 있습니다.');
      if (entries.has(id)) throw new Error(`games.js에 중복된 ID가 있습니다: ${id}`);
      entries.set(id, entry);
      if (!monitoredIds.has(id)) throw new Error(`games.js의 ${id} 항목이 검사 목록에 없습니다.`);
    });
  }

  for (const game of games) {
    const id = game.id ?? game.repo;
    const entry = entries.get(id);
    await check('games.js', () => {
      if (!entry) throw new Error(`games.js에서 ${id} 항목을 찾을 수 없습니다.`);
    });
    if (!entry) continue;
    await check('games.js', () => {
      if (entry.url !== expectedPageUrl(game)) {
        throw new Error(`games.js에서 ${id}의 공개 URL이 일치하지 않습니다.`);
      }
    });
    await check('games.js', () => {
      if (game.repo) {
        if (entry.repo !== `https://github.com/${owner}/${game.repo}`) {
          throw new Error(`games.js에서 ${id}의 GitHub 저장소 URL이 일치하지 않습니다.`);
        }
      } else if (entry.repo) {
        throw new Error(`games.js에서 ${id}는 GitHub 저장소가 없는 외부 웹 전용 게임이므로 repo를 비워야 합니다: ${entry.repo}`);
      }
    });
    await check('games.js', () => checkArt(id, entry.art));
  }
}

async function checkActions(game) {
  const latest = await check(game.repo, async () => {
    const repository = await githubJson(`/repos/${owner}/${game.repo}`);
    const branch = repository.default_branch;
    const commit = await githubJson(`/repos/${owner}/${game.repo}/commits/${encodeURIComponent(branch)}`);
    const runs = await githubJson(`/repos/${owner}/${game.repo}/actions/runs?per_page=100`);
    return { branch, sha: commit.sha, runs: runs.workflow_runs };
  });
  if (!latest) return;

  const { branch, sha, runs } = latest;
  const successfulRuns = new Map();
  console.log(`  ${branch} ${sha}`);
  for (const workflow of game.workflows) {
    await check(game.repo, () => {
      const run = runs.find(candidate =>
        candidate.name === workflow &&
        candidate.head_branch === branch &&
        candidate.head_sha === sha &&
        candidate.status === 'completed' &&
        candidate.conclusion === 'success'
      );
      if (!run) throw new Error(`${game.repo} 최신 커밋의 성공한 ${workflow} 실행을 찾을 수 없습니다.`);
      successfulRuns.set(workflow, run);
      console.log(`  ✓ ${workflow} #${run.run_number}: ${run.html_url}`);
    });
  }

  if (game.manualDeployWarning) console.log(`  ⚠ ${game.manualDeployWarning}`);

  // CI 실행이 없으면 위에서 이미 실패로 기록했으므로 잡 검사는 건너뛴다.
  const ciRun = successfulRuns.get('CI');
  if (game.deploymentJob && ciRun) {
    await check(game.repo, async () => {
      const jobs = await githubJson(`/repos/${owner}/${game.repo}/actions/runs/${ciRun.id}/jobs?per_page=100`);
      const deploy = jobs.jobs.find(job => job.name === game.deploymentJob && job.conclusion === 'success');
      if (!deploy) throw new Error(`${game.repo} 최신 CI의 성공한 ${game.deploymentJob} 잡을 찾을 수 없습니다.`);
      const verification = deploy.steps.find(step => step.name === game.deploymentHealthStep);
      if (verification?.conclusion === 'success') {
        console.log(`  ✓ ${game.deploymentJob} / ${game.deploymentHealthStep}`);
      } else {
        console.log(`  ⚠ ${game.deploymentJob} / ${game.deploymentHealthStep}: ${verification?.conclusion ?? '없음'} — 최신 커밋의 자동 배포는 확인되지 않았습니다.`);
      }
    });
  }
}

async function checkPage(game) {
  const scope = game.repo ?? game.id;
  const pageUrl = expectedPageUrl(game);
  const page = await check(scope, () => readPage(pageUrl));
  if (page) {
    await check(scope, () => {
      if (!page.body.includes(`<title>${game.title}`)) throw new Error(`${pageUrl}에서 ${game.title} 제목을 확인할 수 없습니다.`);
      console.log(`  ✓ ${pageUrl} HTTP ${page.status}, ${game.title} 확인`);
    });
  }

  if (game.mirrorUrl) {
    await check(scope, async () => {
      const mirror = await read(game.mirrorUrl, 'text');
      if (!page) return;
      if (mirror.body !== page.body) throw new Error(`${pageUrl} 문서가 최신 정적 미러 ${game.mirrorUrl}와 다릅니다.`);
      console.log(`  ✓ Cloudflare Pages 문서가 최신 GitHub Pages 미러와 일치`);
    });
  }
}

async function checkHealth(game) {
  const { status, body: health } = await read(game.healthUrl, 'json');
  if (game.healthKind === 'last-ember') {
    if (health?.ok !== true || !Number.isInteger(health.simVersion)) {
      throw new Error(`${game.healthUrl}의 헬스체크 응답이 정상이 아닙니다: ${JSON.stringify(health)}`);
    }
    console.log(`  ✓ ${game.healthUrl} HTTP ${status}, ok=true, simVersion=${health.simVersion}`);
  } else if (game.healthKind === 'idle-game-server') {
    if (health?.status !== 'ok' || typeof health.uptime !== 'number' || health.environment !== 'production') {
      throw new Error(`${game.healthUrl}의 프로덕션 헬스체크 응답이 정상이 아닙니다: ${JSON.stringify(health)}`);
    }
    console.log(`  ✓ ${game.healthUrl} HTTP ${status}, status=ok, environment=${health.environment}`);
  } else if (game.healthKind === 'terrarium-daemon') {
    if (health?.ok !== true || health.service !== 'terrarium-daemon-server' || !Number.isInteger(health.engineVersion)) {
      throw new Error(`${game.healthUrl}의 ok, service 또는 engineVersion 값이 올바르지 않습니다: ${JSON.stringify(health)}`);
    }
    console.log(`  ✓ ${game.healthUrl} HTTP ${status}, ok=true, db=${health.db ?? 'unknown'}, engineVersion=${health.engineVersion}`);
  } else if (game.healthKind === 'after-hours') {
    if (health?.ok !== true || health.service !== 'after-hours' || !Number.isInteger(health.version)) {
      throw new Error(`${game.healthUrl}의 헬스체크 응답이 정상이 아닙니다: ${JSON.stringify(health)}`);
    }
    console.log(`  ✓ ${game.healthUrl} HTTP ${status}, ok=true, version=${health.version}`);
  } else {
    if (health?.status !== 'ok' || health.dbOk !== true || !Number.isInteger(health.protocolVersion)) {
      throw new Error(`${game.healthUrl}의 헬스체크 응답이 정상이 아닙니다: ${JSON.stringify(health)}`);
    }
    console.log(`  ✓ ${game.healthUrl} HTTP ${status}, status=ok, db=${health.db}, protocolVersion=${health.protocolVersion}`);
  }
}

async function checkManifest(game) {
  const { status, body: manifest } = await read(game.manifestUrl, 'json');
  if (manifest?.display !== 'standalone' || !Array.isArray(manifest.icons) || manifest.icons.length === 0) {
    throw new Error(`${game.manifestUrl}의 PWA 매니페스트에는 standalone 표시 모드와 하나 이상의 아이콘이 필요합니다.`);
  }
  console.log(`  ✓ ${game.manifestUrl} HTTP ${status}, PWA standalone (${manifest.icons.length} icons)`);
}

async function checkReady(game) {
  const { status, body: ready } = await read(game.readyUrl, 'json');
  if (ready?.status !== 'ready' || ready.checks?.database !== 'connected') {
    throw new Error(`${game.readyUrl}의 서비스 준비 상태 또는 데이터베이스 연결이 정상이 아닙니다: ${JSON.stringify(ready)}`);
  }
  console.log(`  ✓ ${game.readyUrl} HTTP ${status}, status=ready, database=${ready.checks.database}`);
}

await checkGallery();

if (!offline) {
  for (const game of games) {
    const scope = game.repo ?? game.id;
    console.log(`\n${scope}`);
    // 외부 웹 전용 게임은 GitHub 저장소가 없어 Actions 검사를 건너뛴다.
    if (game.repo) await checkActions(game);
    await checkPage(game);
    if (game.healthUrl) await check(scope, () => checkHealth(game));
    if (game.manifestUrl) await check(scope, () => checkManifest(game));
    if (game.readyUrl) await check(scope, () => checkReady(game));
  }
}

if (failures.length) {
  console.error(`\n${failures.length}건의 검사가 실패했습니다.`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exitCode = 1;
} else if (offline) {
  console.log(`  ✓ 전시 항목 ${games.length}개가 검사 목록과 일치합니다.`);
} else {
  console.log(`\n${games.length}개 게임의 최신 커밋 검증과 공개 서비스 상태를 확인했습니다.`);
}
