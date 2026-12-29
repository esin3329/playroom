const games = [
  { id: 'last-ember', title: '라스트엠버', tag: 'WEB GAME', art: 'afterglow.webp', url: 'https://last-ember-bib.pages.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/last-ember', summary: '3분을 버티고 보스를 잡는 탑다운 로그라이크 액션입니다. 브라우저에서 바로 플레이할 수 있으며 서버 리플레이 검증으로 랭킹을 기록합니다.' },
  { id: 'neon-bastion', title: '네온바스티온', tag: 'WEB GAME', art: 'neon-bastion.webp', url: 'https://esin3329.github.io/neon-bastion/', cta: '게임 플레이', repo: 'https://github.com/esin3329/neon-bastion', summary: '타워로 미로를 직접 설계하는 전략 타워 디펜스입니다. 일일 챌린지와 8종 타워 특화 트리를 브라우저에서 바로 즐길 수 있습니다.' },
  { id: 'orbit-arena', title: '오르빗 아레나', tag: 'MULTIPLAYER · WEB', art: 'orbit-arena.webp', url: 'https://orbit-arena-server.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/orbit-arena-server', summary: '30Hz 서버 권위형 실시간 멀티플레이 아레나 슈터입니다. 클라이언트 예측·보간, 지연 보상, v5 바이너리 델타 스냅샷을 Cloudflare Workers에서 바로 체험할 수 있습니다.' },
  { id: 'idle-game-server', title: '아이들 게임 서버', tag: 'GAME SERVER · ADMIN', art: 'idle-game-server.webp', url: 'https://idle-game-server.qlqlf2226.workers.dev/', cta: '관리자 페이지 열기', repo: 'https://github.com/esin3329/idle-game-server', summary: '방치형 메카 게임 Core Forge의 백엔드 서버와 운영자 콘솔입니다. 실제 게임은 Unity Android 클라이언트이며, 라이브 Workers 주소에서는 로그인 후 관리자 페이지를 확인할 수 있습니다.' },
  { id: 'terrarium-daemon', title: '테라리움 데몬', tag: 'WEB APP · PWA', art: 'terrarium-daemon.webp', url: 'https://terrarium-daemon.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/terrarium-daemon', summary: '6×4 테라리움을 배치해 방치 자원을 모으고 비동기 스냅샷 PvP 침공과 30초 리플레이를 즐기는 게임입니다. 브라우저·설치형 웹앱(PWA)과 Unity 데스크톱 오버레이를 지원합니다.' },
  { id: 'dokkaebi-hwatu', title: '도깨비판', tag: 'WEB GAME', art: 'dokkaebi-hwatu.webp', url: 'https://dokkaebi-hwatu.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/dokkaebi-hwatu', summary: '화투로 족보를 만들어 도깨비의 판돈을 넘기는 로그라이크 덱빌더입니다. 고를 외칠수록 배수가 커지지만 실패하면 판을 통째로 잃습니다. 탈 28종, 주술 14종, 도깨비 12종과 매일 바뀌는 오늘의 판이 있습니다.' },
  { id: 'dungap', title: '둔갑', tag: 'WEB GAME', art: 'dungap.webp', url: 'https://dungap.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/dungap', summary: '흰 인형에 주변 색을 칠해 배경 속으로 사라지는 3D 숨바꼭질입니다. 고양이의 눈에 띄지 않게 버티거나, 거꾸로 숨은 인형을 찾아냅니다. 방 4곳, 12단계와 끝없는 모드가 있습니다.' },
  { id: 'after-hours', title: '폐장 후', tag: 'MULTIPLAYER · WEB', art: 'after-hours.webp', url: 'https://after-hours.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/after-hours', summary: '문 닫은 백화점에서 다섯 밤 동안 물건을 빼내는 1인칭 탈출 호러입니다. 혼자 또는 최대 네 명이 함께 하고, 가까운 동료와는 음성으로 이야기합니다. 갑자기 놀라게 하는 장면이 있습니다.' }
];
const list = document.querySelector('#games');
const dialog = document.querySelector('dialog');
for (const game of games) {
  const card = document.createElement('button');
  card.className = 'card';
  card.dataset.game = game.id;
  const image = new Image();
  image.src = game.art;
  image.alt = '';
  const tag = document.createElement('small');
  tag.className = 'tag';
  tag.textContent = game.tag;
  const title = document.createElement('strong');
  title.textContent = game.title;
  card.append(image, tag, title);
  list.append(card);
}
document.addEventListener('click', event => {
  const card = event.target.closest('[data-game]');
  if (!card) return;
  const game = games.find(item => item.id === card.dataset.game);
  if (!game) return;
  document.querySelector('#detail-art').src = game.art;
  document.querySelector('#detail-tag').textContent = game.tag ?? '';
  document.querySelector('#detail-title').textContent = game.title;
  document.querySelector('#detail-summary').textContent = game.summary ?? '';
  document.querySelector('#play').href = game.url;
  document.querySelector('#play-label').textContent = game.cta ?? '게임 플레이';
  const repo = document.querySelector('#repo');
  if (game.repo) {
    repo.href = game.repo;
    repo.hidden = false;
  } else {
    repo.hidden = true;
    repo.removeAttribute('href');
  }
  dialog.showModal();
});
document.querySelector('.close').onclick = () => dialog.close();
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
