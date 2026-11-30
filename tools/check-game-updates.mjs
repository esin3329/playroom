// playroom이 연결한 두 게임의 최신 main 커밋, Pages 배포, 공개 페이지를 검사한다.
// 네트워크 읽기만 수행하며 저장소나 배포를 변경하지 않는다.
import { readFile } from 'node:fs/promises';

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
    workflows: ['Deploy to GitHub Pages'],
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

const gallerySource = await readFile(new URL('../games.js', import.meta.url), 'utf8');

for (const game of games) {
  const pageUrl = `https://${owner}.github.io/${game.repo}/`;
  if (!gallerySource.includes(`{ id: '${game.repo}'`) || !gallerySource.includes(`url: '${pageUrl}'`)) {
    throw new Error(`games.js에서 ${game.repo}의 ID 또는 Pages URL이 일치하지 않습니다.`);
  }

  const repository = await githubJson(`/repos/${owner}/${game.repo}`);
  const branch = repository.default_branch;
  const commit = await githubJson(`/repos/${owner}/${game.repo}/commits/${encodeURIComponent(branch)}`);
  const runs = await githubJson(`/repos/${owner}/${game.repo}/actions/runs?per_page=100`);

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
    console.log(`  ✓ ${workflow} #${run.run_number}: ${run.html_url}`);
  }

  const page = await fetch(pageUrl, {
    headers: { 'Cache-Control': 'no-cache' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!page.ok) throw new Error(`${pageUrl}: HTTP ${page.status}`);
  const html = await page.text();
  if (!html.includes(`<title>${game.title}`)) throw new Error(`${pageUrl}에서 ${game.title} 제목을 확인할 수 없습니다.`);
  console.log(`  ✓ ${pageUrl} HTTP ${page.status}, ${game.title} 확인`);
}

console.log('\n두 게임 모두 최신 기본 브랜치의 배포와 playroom 링크가 확인됐습니다.');
