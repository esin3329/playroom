# PLAYROOM

라스트엠버, 네온바스티온, 오르빗 아레나, 코어 포지(`idle-game-server`), 테라리움 데몬, 도깨비판, 둔갑, 폐장 후, 그리고 2027 AAA Lineup의 아이언 슈라우드·쿠로카게·레조넌스 프로토콜·발키리 벡터를 소개하는 정적 게임 전시관입니다. 카드를 선택하면 상세 모달에 프로젝트 요약, 게임 플레이 버튼, GitHub 저장소 링크가 표시됩니다. GitHub 저장소가 없는 외부 웹 전용 게임은 저장소 링크 없이 공개 페이지만 연결합니다. 공개 URL과 저장소 링크는 `games.js`에서 관리하고 전시 이미지는 로컬 파일로 보관합니다. 게임 소스나 빌드 산출물은 이 저장소에 복사하지 않습니다.

## Cloudflare Workers 배포

저장소 루트에서 공개 파일만 `.wrangler-assets/`에 모은 뒤 Cloudflare Workers Static Assets로 배포합니다. 스테이징 스크립트는 `.wrangler-assets/_headers`에 보안 헤더와 함께 문서 파일(`/`, `/index.html`, `/games.js`, `/style.css`, `/manifest.webmanifest`)의 `no-cache` 정책, 그리고 정적 이미지(`*.webp`, `*.png`, `*.svg`)의 1일 캐시와 7일 `stale-while-revalidate` 정책을 기록합니다.

```sh
node tools/cf-stage-assets.mjs
npx --yes wrangler@4.177.0 deploy
```

[Cloudflare Workers](https://playroom.qlqlf2226.workers.dev/)가 기본 주소이며 [GitHub Pages](https://esin3329.github.io/playroom/)도 미러로 계속 운영합니다.

## CI

`main`에 푸시하거나 Pull Request를 열면 GitHub Actions(`.github/workflows/ci.yml`)가 JavaScript 문법 검사, `check-game-updates.mjs --offline`, `cf-stage-assets.mjs` 스테이징을 실행합니다. 배포는 하지 않습니다.

## 게임 업데이트 반영 흐름

1. 각 게임 저장소의 기본 브랜치(`idle-game-server`는 `master`, 나머지는 `main`)에 변경을 반영합니다.
2. 게임 저장소에서 검증과 배포를 완료합니다.
   - **neon-bastion**: `CI`가 규칙·UI·효과·밸런스 검사를 실행하고, GitHub Pages의 `pages build and deployment`가 정적 파일을 게시합니다.
   - **last-ember**: `Deploy to GitHub Pages`가 `npm ci`, `npm test`, `npm run build`를 거쳐 `dist/`를 GitHub Pages 정적 미러로 게시합니다. playroom 카드가 여는 공식 프로덕션은 `https://last-ember-bib.pages.dev/`의 Cloudflare Pages이며, 저장소 README의 절차에 따라 `npm ci && npm run build` 후 `npx wrangler pages deploy dist --project-name last-ember --branch main`으로 별도 배포합니다. Cloudflare Pages Function은 같은 출처 `/api/*`를 VM의 Node 랭킹 서버로 전달하고, GitHub Pages는 랭킹 API 없는 정적 백업으로 유지합니다.
   - **orbit-arena-server**: `CI`의 `test`·`supabase`·`docker`·`cloudflare` 잡이 Node 서버와 Cloudflare Workers 경로를 검증합니다. 이어지는 `deploy` 잡은 Cloudflare 자격 증명이 있을 때 Workers에 배포하고 `/health`를 확인하며, 자격 증명이 없으면 배포와 프로덕션 헬스체크를 건너뜁니다. 브라우저 클라이언트와 WebSocket/REST 서버는 같은 Workers 주소를 사용합니다.
   - **idle-game-server**의 기본 브랜치는 `master`이며 `CI`가 `unit`·`postgres`·`worker` 잡을 실행합니다. `worker` 잡은 `wrangler deploy --dry-run`으로 번들만 검증합니다. 실제 배포는 `npm run deploy:cloudflare`로 진행합니다. 라이브 `/health`와 `/ready`가 모두 정상이어도 `check-game-updates.mjs`는 최신 커밋의 배포 여부를 확인할 수 없다는 경고를 출력합니다. Cloudflare Workers(`https://idle-game-server.qlqlf2226.workers.dev/`)는 Hono 게임 API(`/api/*`), 운영자용 Admin 페이지(`/`), `/health`, `/ready`를 제공합니다. 웹 게임 **코어 포지**는 `https://core-forge-web.qlqlf2226.workers.dev/`에서 바로 플레이하며, 전시관 카드는 이 주소를 열고 저장소 링크는 `https://github.com/esin3329/idle-game-server`로 연결합니다.
   - **terrarium-daemon**의 `main` 브랜치에서 `CI`(`server`·`engine-parity`·`cloudflare` dry-run)가 실행되며, Cloudflare Workers + Durable Objects(`https://terrarium-daemon.qlqlf2226.workers.dev/`)가 웹앱/PWA와 REST API를 함께 제공합니다. 실제 배포는 `npm run cf:deploy`로 수동 진행하므로 `check-game-updates.mjs`는 최신 커밋 자동 배포 여부를 확인할 수 없다는 경고를 출력합니다. 데스크톱용 Unity 오버레이 클라이언트도 저장소에서 함께 유지합니다.
   - **dokkaebi-hwatu**, **dungap**, **after-hours**의 `CI`는 문법 검사, 테스트, `wrangler deploy --dry-run`을 실행합니다. 실제 배포는 각 저장소에서 `npm run deploy`로 수동 진행합니다. 앞의 둘은 정적 파일만, `after-hours`는 함께하기용 방 서버(Durable Object)와 `/health`를 함께 제공합니다.
   - **2027 AAA Lineup**(`iron-shroud`, `kurokage`, `resonance`, `valkyrie`)은 이 저장소들과 달리 **별도 GitHub 저장소가 없습니다.** 네 게임 모두 로그인 없이 `https://aaa-lineup-2027.cloud.run/` 한 페이지에서 WebGL2로 바로 실행되며 개별 딥링크도 없습니다. 따라서 playroom 카드는 GitHub 저장소 버튼을 숨기고 이 공개 페이지만 연결합니다. 검사 목록에서도 `repo`를 비우고 `pageUrl`만 지정해 Actions 검사를 건너뛰고 공개 페이지 응답만 확인합니다.
3. 위 저장소들의 공개 URL이 그대로라면 게임이나 서버를 업데이트해도 playroom에 파일을 복사하거나 전시관을 다시 배포할 필요가 없습니다. 전시 정보나 링크가 바뀌면 `games.js`를 수정하고, 대표 이미지가 바뀌면 로컬 파일도 교체합니다. 라스트엠버는 Cloudflare Pages로, 오르빗 아레나와 코어 포지(`idle-game-server` 항목)는 Cloudflare Workers의 게임으로 연결합니다. 테라리움 데몬은 Cloudflare Workers의 웹앱/PWA로 연결합니다. 2027 AAA Lineup의 네 게임은 Antigravity Studios가 운영하는 공개 페이지 한 곳을 그대로 가리킵니다.
4. 아래 명령으로 저장소 기반 게임들의 최신 기본 브랜치 커밋, 해당 커밋의 필수 GitHub Actions 성공 기록, 공개 페이지 응답을 확인합니다. `check-game-updates.mjs`는 `games.js`의 전시 목록을 직접 읽고 검사 목록과 대조합니다. 양쪽에 중복 ID가 없고 모든 전시 항목과 검사 대상이 일대일로 대응하는지 확인합니다. 각 항목의 공개 URL(`url`)이 `pageUrl`(없으면 저장소 기반 GitHub Pages 주소)과 일치하는지, GitHub 저장소 링크(`repo`)가 있으면 `https://github.com/esin3329/<repo>`와 같은지·없으면 비어 있는지, 전시 이미지 경로(`art`)가 저장소 내부의 실제 일반 파일을 가리키는지도 검사합니다. 2027 AAA Lineup처럼 `repo`가 없는 항목은 Actions 검사를 건너뛰고 공개 페이지 응답만 확인하며, 네 항목이 같은 `pageUrl`을 공유하므로 페이지 문서는 한 번만 가져와 재사용합니다. Last Ember는 Cloudflare Pages 문서가 최신 GitHub Pages 미러와 일치하는지와 `/api/health`의 `ok`, `simVersion`을 추가로 검사합니다. Orbit Arena는 `deploy` 잡의 프로덕션 헬스체크 단계와 라이브 `/health`의 `status`, `dbOk`, `protocolVersion`을 검사합니다. `idle-game-server`는 `/health`의 `status`, `uptime`, `environment`와 `/ready`의 `status`, `checks.database`를 검사합니다. `terrarium-daemon`은 `/health`의 `ok=true`, `service=terrarium-daemon-server`, 정수형 `engineVersion`을 검사하고 `db` 값을 출력합니다. `manifest.webmanifest`에서는 `display=standalone`과 아이콘이 하나 이상 있는지 확인합니다.

```sh
node tools/check-game-updates.mjs
```

검사 하나가 실패해도 나머지를 계속 진행하고, 마지막에 실패 목록을 모아 출력한 뒤 종료 코드 1로 끝납니다. 앞 검사의 결과가 있어야 하는 검사(예: CI 실행이 없을 때의 `deploy` 잡)는 건너뜁니다.

네트워크 없이 `games.js`와 검사 목록의 정합성(ID, 공개 URL, 저장소 링크, 전시 이미지)만 확인하려면 `--offline`을 붙입니다.

```sh
node tools/check-game-updates.mjs --offline
```

Node.js 24 기준으로 작성했으며 패키지 설치는 필요 없습니다. 이 명령은 읽기 전용이며 커밋, 푸시, 배포 재실행을 하지 않습니다. 최신 커밋의 배포가 아직 진행 중이면 실패하므로, 해당 Actions 실행이 끝난 뒤 다시 실행합니다. GitHub의 익명 API 사용량 제한에 걸리면 환경 변수 `GITHUB_TOKEN`에 읽기 권한 토큰을 지정할 수 있습니다.

Orbit Arena에서 `Verify production health`가 `skipped`로 보고되면 최신 커밋의 자동 배포는 확인되지 않은 상태입니다. 명령은 현재 라이브 서비스의 `/health`를 별도로 검사하지만, 이 응답만으로 라이브 서버가 최신 커밋과 같다고 단정하지는 않습니다. 이 경고를 해소하려면 저장소의 Cloudflare 배포 설정과 실제 배포 기록을 확인해야 합니다.

`idle-game-server`의 CI에서 `worker` 잡은 `wrangler deploy --dry-run`으로 번들만 검증합니다. `/health`와 `/ready`가 정상이어도 현재 서비스 상태만 알 수 있어 `check-game-updates.mjs`는 최신 `master` 커밋의 배포 여부가 확인되지 않았다고 경고합니다. 실제 배포 여부는 `npm run deploy:cloudflare` 실행 기록과 배포된 커밋을 대조해 확인합니다.

last-ember는 서비스 워커를 사용하므로 이미 열린 탭이나 설치형 앱에는 새 배포가 즉시 섞여 적용되지 않습니다. 모든 창을 닫은 뒤 다시 열 때 새 버전이 적용됩니다. playroom 카드는 Cloudflare Pages 프로덕션을 사용하고, GitHub Pages는 정적 미러·백업으로만 유지합니다. Cloudflare Pages Function은 `/api/*` 요청에 `PAGES_API_ORIGIN`의 Tailscale Funnel을 통해 VM Node 서버로 연결하며, SQLite와 점수 검증은 VM에 남습니다. 이 랭킹 서버와 Cloudflare Pages 배포는 last-ember 저장소의 README 절차를 따릅니다.
