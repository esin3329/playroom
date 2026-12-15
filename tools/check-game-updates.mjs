// playroom이 연결한 게임의 최신 커밋, 배포/헬스체크, 공개 페이지를 검사한다.
// 네트워크 읽기만 수행하며 저장소나 배포를 변경하지 않는다.
import { readFile, realpath, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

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
    title: 'idle-game-server Admin',
    pageUrl: 'https://idle-game-server.qlqlf2226.workers.dev/',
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
];

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'playroom-game-update-check',
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

async function githubJson(path) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers,
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub API ${path}: HTTP ${response.status}`);
  return response.json();
}

const repoRoot = new URL('../', import.meta.url);
const gallerySource = await readFile(new URL('games.js', repoRoot), 'utf8');
const gamesDecl = gallerySource.match(/^\s*const\s+games\s*=\s*\[[\s\S]*?\]\s*;(?=\s*const\s+list\s*=)/m)?.[0];
if (!gamesDecl) throw new Error('games.js에서 games 배열 선언을 찾을 수 없습니다.');
const galleryGames = runInNewContext(`${gamesDecl}; games`, Object.create(null), { timeout: 1000 });
if (!Array.isArray(galleryGames)) throw new Error('games.js의 games가 배열이 아닙니다.');

const monitoredIds = new Set();
for (const game of games) {
  const id = game.id ?? game.repo;
  if (monitoredIds.has(id)) throw new Error(`검사 목록에 중복된 ID가 있습니다: ${id}`);
  monitoredIds.add(id);
}

const entries = new Map();
for (const entry of galleryGames) {
  const id = entry?.id;
  if (typeof id !== 'string' || !id.trim()) throw new Error('games.js에 ID가 없는 항목이 있습니다.');
  if (entries.has(id)) throw new Error(`games.js에 중복된 ID가 있습니다: ${id}`);
  if (!monitoredIds.has(id)) throw new Error(`games.js의 ${id} 항목이 검사 목록에 없습니다.`);
  entries.set(id, entry);
}

for (const game of games) {
  const id = game.id ?? game.repo;
  const pageUrl = game.pageUrl ?? `https://${owner}.github.io/${game.repo}/`;
  const entry = entries.get(id);
  if (!entry) throw new Error(`games.js에서 ${id} 항목을 찾을 수 없습니다.`);
  if (entry.url !== pageUrl) {
    throw new Error(`games.js에서 ${id}의 공개 URL이 일치하지 않습니다.`);
  }
  if (entry.repo !== `https://github.com/${owner}/${game.repo}`) {
    throw new Error(`games.js에서 ${id}의 GitHub 저장소 URL이 일치하지 않습니다.`);
  }
  const { art } = entry;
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

for (const game of games) {
  const pageUrl = entries.get(game.id ?? game.repo).url;
  const repository = await githubJson(`/repos/${owner}/${game.repo}`);
  const branch = repository.default_branch;
  const commit = await githubJson(`/repos/${owner}/${game.repo}/commits/${encodeURIComponent(branch)}`);
  const runs = await githubJson(`/repos/${owner}/${game.repo}/actions/runs?per_page=100`);
  const successfulRuns = new Map();

  console.log(`\n${game.repo}: ${branch} ${commit.sha}`);
  for (const workflow of game.workflows) {
    const run = runs.workflow_runs.find(candidate =>
      candidate.name === workflow &&
      candidate.head_branch === branch &&
      candidate.head_sha === commit.sha &&
      candidate.status === 'completed' &&
      candidate.conclusion === 'success'
    );
    if (!run) throw new Error(`${game.repo} 최신 커밋의 성공한 ${workflow} 실행을 찾을 수 없습니다.`);
    successfulRuns.set(workflow, run);
    console.log(`  ✓ ${workflow} #${run.run_number}: ${run.html_url}`);
  }

  if (game.manualDeployWarning) console.log(`  ⚠ ${game.manualDeployWarning}`);

  if (game.deploymentJob) {
    const run = successfulRuns.get('CI');
    const jobs = await githubJson(`/repos/${owner}/${game.repo}/actions/runs/${run.id}/jobs?per_page=100`);
    const deploy = jobs.jobs.find(job => job.name === game.deploymentJob && job.conclusion === 'success');
    if (!deploy) throw new Error(`${game.repo} 최신 CI의 성공한 ${game.deploymentJob} 잡을 찾을 수 없습니다.`);
    const verification = deploy.steps.find(step => step.name === game.deploymentHealthStep);
    if (verification?.conclusion === 'success') {
      console.log(`  ✓ ${game.deploymentJob} / ${game.deploymentHealthStep}`);
    } else {
      console.log(`  ⚠ ${game.deploymentJob} / ${game.deploymentHealthStep}: ${verification?.conclusion ?? '없음'} — 최신 커밋의 자동 배포는 확인되지 않았습니다.`);
    }
  }

  const page = await fetch(pageUrl, {
    headers: { 'Cache-Control': 'no-cache' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!page.ok) throw new Error(`${pageUrl}: HTTP ${page.status}`);
  const html = await page.text();
  if (!html.includes(`<title>${game.title}`)) throw new Error(`${pageUrl}에서 ${game.title} 제목을 확인할 수 없습니다.`);
  console.log(`  ✓ ${pageUrl} HTTP ${page.status}, ${game.title} 확인`);

  if (game.mirrorUrl) {
    const mirror = await fetch(game.mirrorUrl, {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!mirror.ok) throw new Error(`${game.mirrorUrl}: HTTP ${mirror.status}`);
    const mirrorHtml = await mirror.text();
    if (mirrorHtml !== html) throw new Error(`${pageUrl} 문서가 최신 정적 미러 ${game.mirrorUrl}와 다릅니다.`);
    console.log(`  ✓ Cloudflare Pages 문서가 최신 GitHub Pages 미러와 일치`);
  }

  if (game.healthUrl) {
    const response = await fetch(game.healthUrl, {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`${game.healthUrl}: HTTP ${response.status}`);
    const health = await response.json();
    if (game.healthKind === 'last-ember') {
      if (health.ok !== true || !Number.isInteger(health.simVersion)) {
        throw new Error(`${game.healthUrl}의 헬스체크 응답이 정상이 아닙니다: ${JSON.stringify(health)}`);
      }
      console.log(`  ✓ ${game.healthUrl} HTTP ${response.status}, ok=true, simVersion=${health.simVersion}`);
    } else if (game.healthKind === 'idle-game-server') {
      if (health?.status !== 'ok' || typeof health.uptime !== 'number' || health.environment !== 'production') {
        throw new Error(`${game.healthUrl}의 프로덕션 헬스체크 응답이 정상이 아닙니다: ${JSON.stringify(health)}`);
      }
      console.log(`  ✓ ${game.healthUrl} HTTP ${response.status}, status=ok, environment=${health.environment}`);
    } else if (game.healthKind === 'terrarium-daemon') {
      if (health?.ok !== true || health.service !== 'terrarium-daemon-server' || !Number.isInteger(health.engineVersion)) {
        throw new Error(`${game.healthUrl}의 ok, service 또는 engineVersion 값이 올바르지 않습니다: ${JSON.stringify(health)}`);
      }
      console.log(`  ✓ ${game.healthUrl} HTTP ${response.status}, ok=true, db=${health.db ?? 'unknown'}, engineVersion=${health.engineVersion}`);
    } else {
      if (health.status !== 'ok' || health.dbOk !== true || !Number.isInteger(health.protocolVersion)) {
        throw new Error(`${game.healthUrl}의 헬스체크 응답이 정상이 아닙니다: ${JSON.stringify(health)}`);
      }
      console.log(`  ✓ ${game.healthUrl} HTTP ${response.status}, status=ok, db=${health.db}, protocolVersion=${health.protocolVersion}`);
    }
  }

  if (game.manifestUrl) {
    const response = await fetch(game.manifestUrl, {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`${game.manifestUrl}: HTTP ${response.status}`);
    const manifest = await response.json();
    if (manifest?.display !== 'standalone' || !Array.isArray(manifest.icons) || manifest.icons.length === 0) {
      throw new Error(`${game.manifestUrl}의 PWA 매니페스트에는 standalone 표시 모드와 하나 이상의 아이콘이 필요합니다.`);
    }
    console.log(`  ✓ ${game.manifestUrl} HTTP ${response.status}, PWA standalone (${manifest.icons.length} icons)`);
  }

  if (game.readyUrl) {
    const response = await fetch(game.readyUrl, {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`${game.readyUrl}: HTTP ${response.status}`);
    const ready = await response.json();
    if (ready?.status !== 'ready' || ready.checks?.database !== 'connected') {
      throw new Error(`${game.readyUrl}의 서비스 준비 상태 또는 데이터베이스 연결이 정상이 아닙니다: ${JSON.stringify(ready)}`);
    }
    console.log(`  ✓ ${game.readyUrl} HTTP ${response.status}, status=ready, database=${ready.checks.database}`);
  }
}

console.log(`\n${games.length}개 게임의 최신 커밋 검증과 공개 서비스 상태를 확인했습니다.`);
