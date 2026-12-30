const games = [
  { id: 'last-ember', title: '라스트엠버', tag: 'WEB GAME', art: 'afterglow.webp', url: 'https://last-ember-bib.pages.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/last-ember', summary: '3분을 버티고 보스를 잡는 탑다운 로그라이크 액션입니다. 브라우저에서 바로 플레이할 수 있으며 서버 리플레이 검증으로 랭킹을 기록합니다.' },
  { id: 'neon-bastion', title: '네온바스티온', tag: 'WEB GAME', art: 'neon-bastion.webp', url: 'https://esin3329.github.io/neon-bastion/', cta: '게임 플레이', repo: 'https://github.com/esin3329/neon-bastion', summary: '타워로 미로를 직접 설계하는 전략 타워 디펜스입니다. 일일 챌린지와 8종 타워 특화 트리를 브라우저에서 바로 즐길 수 있습니다.' },
  { id: 'orbit-arena', title: '오르빗 아레나', tag: 'MULTIPLAYER · WEB', art: 'orbit-arena.webp', url: 'https://orbit-arena-server.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/orbit-arena-server', summary: '30Hz 서버 권위형 실시간 멀티플레이 아레나 슈터입니다. 클라이언트 예측·보간, 지연 보상, v5 바이너리 델타 스냅샷을 Cloudflare Workers에서 바로 체험할 수 있습니다.' },
  { id: 'idle-game-server', title: '코어 포지', tag: 'IDLE · WEB', art: 'idle-game-server.webp', url: 'https://core-forge-web.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/idle-game-server', summary: '전력을 모아 메카를 강화하고 탄막을 피해 보스를 격파하세요. 게스트는 이 브라우저에 진행 상황이 저장되며, 기존 게임 계정으로도 접속할 수 있습니다.' },
  { id: 'terrarium-daemon', title: '테라리움 데몬', tag: 'WEB APP · PWA', art: 'terrarium-daemon.webp', url: 'https://terrarium-daemon.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/terrarium-daemon', summary: '6×4 테라리움을 배치해 방치 자원을 모으고 비동기 스냅샷 PvP 침공과 30초 리플레이를 즐기는 게임입니다. 브라우저·설치형 웹앱(PWA)과 Unity 데스크톱 오버레이를 지원합니다.' },
  { id: 'dokkaebi-hwatu', title: '도깨비판', tag: 'WEB GAME', art: 'dokkaebi-hwatu.webp', url: 'https://dokkaebi-hwatu.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/dokkaebi-hwatu', summary: '화투로 족보를 만들어 도깨비의 판돈을 넘기는 로그라이크 덱빌더입니다. 고를 외칠수록 배수가 커지지만 실패하면 판을 통째로 잃습니다. 탈 28종, 주술 14종, 도깨비 12종과 매일 바뀌는 오늘의 판이 있습니다.' },
  { id: 'dungap', title: '둔갑', tag: 'WEB GAME', art: 'dungap.webp', url: 'https://dungap.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/dungap', summary: '흰 인형에 주변 색을 칠해 배경 속으로 사라지는 3D 숨바꼭질입니다. 고양이의 눈에 띄지 않게 버티거나, 거꾸로 숨은 인형을 찾아냅니다. 방 4곳, 12단계와 끝없는 모드가 있습니다.' },
  { id: 'after-hours', title: '폐장 후', tag: 'MULTIPLAYER · WEB', art: 'after-hours.webp', url: 'https://after-hours.qlqlf2226.workers.dev/', cta: '게임 플레이', repo: 'https://github.com/esin3329/after-hours', summary: '문 닫은 백화점에서 다섯 밤 동안 물건을 빼내는 1인칭 탈출 호러입니다. 혼자 또는 최대 네 명이 함께 하고, 가까운 동료와는 음성으로 이야기합니다. 갑자기 놀라게 하는 장면이 있습니다.' },
  { id: 'iron-shroud', title: '아이언 슈라우드: 제로 익스트랙션', tag: '3D WEB · AAA LINEUP', art: 'iron-shroud.webp', url: 'https://aaa-lineup-2027.cloud.run/', cta: '게임 플레이', summary: '궤도 수송선 강하 전 25초의 극한 방어전을 펼치는 3D 택티컬 익스트랙션 슈터입니다. 자율 전투 메카와 라이벌 레이더를 제압해 유물을 회수하고 궤도 격납고에서 무기와 슈트를 업그레이드할 수 있으며, 2027 AAA Lineup 페이지에서 바로 실행합니다.' },
  { id: 'kurokage', title: '쿠로카게: 잿빛의 검', tag: '3D WEB · AAA LINEUP', art: 'kurokage.webp', url: 'https://aaa-lineup-2027.cloud.run/', cta: '게임 플레이', summary: '빗방울과 재가 흩날리는 달빛 사당에서 220ms 퍼펙트 패링과 체간 파괴 인살로 다중 페이즈 보스를 제압하는 3D 다크 무협 액션입니다. 3종 검술 자세와 8종 부적, 보스 러시를 2027 AAA Lineup 페이지에서 바로 실행합니다.' },
  { id: 'resonance', title: '레조넌스 프로토콜', tag: '3D WEB · AAA LINEUP', art: 'resonance.webp', url: 'https://aaa-lineup-2027.cloud.run/', cta: '게임 플레이', summary: '거대한 생콘크리트 관제국 내부에서 공중부양하며 콘크리트 잔해와 폭발성 캐니스터를 염동력으로 투척하는 3D 초자연 액션 슈터입니다. 4단 변형 서비스 웨폰으로 THE OCTAVE를 정화하며, 2027 AAA Lineup 페이지에서 바로 실행합니다.' },
  { id: 'valkyrie', title: '발키리 벡터: 스카이브레이크', tag: '3D WEB · AAA LINEUP', art: 'valkyrie.webp', url: 'https://aaa-lineup-2027.cloud.run/', cta: '게임 플레이', summary: '황금빛 구름 바다 위를 가르며 멀티 록온 미사일 스웜을 펼치는 3D 에어리얼 액션 로그라이트입니다. 3종 기체와 24종 시너지 카드를 조합해 거대 보스 AETHERIA와 LEVIATHAN을 격침하며, 2027 AAA Lineup 페이지에서 바로 실행합니다.' }
];
const list = document.querySelector('#games');
const dialog = document.querySelector('dialog');
const filters = document.querySelector('#filters');
const collectionCount = document.querySelector('#collection-count');
// 필터는 games.js의 tag를 그대로 읽어 분류한다. 4개 카테고리 합이 전체 12개와 일치한다.
const categories = [
  { id: 'all', label: '전체', matches: () => true },
  { id: 'web', label: '웹 게임', matches: game => game.tag === 'WEB GAME' },
  { id: 'aaa', label: '3D · AAA 라인업', matches: game => game.tag.includes('AAA LINEUP') },
  { id: 'multi', label: '멀티플레이', matches: game => game.tag.includes('MULTIPLAYER') },
  { id: 'idle', label: '방치 · PWA', matches: game => game.tag.includes('IDLE') || game.tag.includes('PWA') },
];
let lastTrigger = null;
for (const [index, game] of games.entries()) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.game = game.id;
  const image = new Image();
  image.src = game.art;
  image.alt = '';
  image.decoding = 'async';
  if (index >= 2) image.loading = 'lazy';
  const tag = document.createElement('small');
  tag.className = 'tag';
  tag.textContent = game.tag;
  const title = document.createElement('strong');
  title.textContent = game.title;
  card.append(image, tag, title);
  list.append(card);
}
for (const category of categories) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'filter-btn';
  button.dataset.filter = category.id;
  button.setAttribute('aria-pressed', String(category.id === 'all'));
  button.append(category.label);
  const badge = document.createElement('span');
  badge.className = 'filter-count';
  badge.textContent = String(games.filter(category.matches).length);
  button.append(badge);
  filters.append(button);
}
// 이미 로드된 카드를 숨기기만 해서 이미지가 다시 요청되며 깜빡이지 않게 한다.
const applyFilter = id => {
  const category = categories.find(item => item.id === id) ?? categories[0];
  let visible = 0;
  for (const card of list.children) {
    const game = games.find(item => item.id === card.dataset.game);
    const matches = Boolean(game && category.matches(game));
    card.hidden = !matches;
    if (matches) visible += 1;
  }
  for (const button of filters.children) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === category.id));
  }
  collectionCount.textContent = category.id === 'all'
    ? String(games.length)
    : `${visible} / ${games.length}`;
};
filters.addEventListener('click', event => {
  const button = event.target.closest('.filter-btn');
  if (button) applyFilter(button.dataset.filter);
});
applyFilter('all');
document.addEventListener('click', event => {
  const card = event.target.closest('[data-game]');
  if (!card) return;
  const game = games.find(item => item.id === card.dataset.game);
  if (!game) return;
  lastTrigger = card;
  const art = document.querySelector('#detail-art');
  art.src = game.art;
  art.alt = `${game.title} 대표 이미지`;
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
dialog.addEventListener('close', () => {
  if (lastTrigger?.isConnected && !lastTrigger.hidden) lastTrigger.focus();
});
