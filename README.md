# PLAYROOM

라스트엠버와 네온바스티온을 소개하는 정적 게임 전시관입니다. `games.js`는 각 게임 저장소의 GitHub Pages 주소를 열 뿐이며, 게임 소스나 빌드 산출물을 이 저장소에 복사하지 않습니다.

## 게임 업데이트 반영 흐름

1. 각 게임 저장소의 기본 브랜치(`main`)에 변경을 반영합니다.
2. 게임 저장소에서 검증과 배포를 완료합니다.
   - **neon-bastion**: `CI`가 규칙·UI·효과·밸런스 검사를 실행하고, GitHub Pages의 `pages build and deployment`가 정적 파일을 게시합니다.
   - **last-ember**: `Deploy to GitHub Pages`가 `npm ci`, `npm test`, `npm run build`를 거쳐 `dist/`를 게시합니다.
3. playroom은 같은 Pages URL을 사용하므로 게임 코드가 바뀌었다는 이유만으로 playroom 파일을 복사하거나 다시 배포할 필요가 없습니다. 전시 이름, 대표 이미지, URL이 바뀌는 경우에만 `games.js`와 로컬 이미지를 별도로 수정합니다.
4. 아래 명령으로 두 저장소의 최신 기본 브랜치 커밋, 해당 커밋의 필수 GitHub Actions 성공 기록, 공개 Pages 응답, playroom 링크를 함께 확인합니다.

```sh
node tools/check-game-updates.mjs
```

Node.js 24 기준으로 작성했으며 패키지 설치는 필요 없습니다. 이 명령은 읽기 전용이며 커밋, 푸시, 배포 재실행을 하지 않습니다. 최신 커밋의 배포가 아직 진행 중이면 실패하므로, 해당 Actions 실행이 끝난 뒤 다시 실행합니다. GitHub의 익명 API 사용량 제한에 걸리면 환경 변수 `GITHUB_TOKEN`에 읽기 권한 토큰을 지정할 수 있습니다.

last-ember는 서비스 워커를 사용하므로 이미 열린 탭이나 설치형 앱에는 새 배포가 즉시 섞여 적용되지 않습니다. 모든 창을 닫은 뒤 다시 열 때 새 버전이 적용됩니다. playroom이 사용하는 GitHub Pages와 별도인 Cloudflare Pages 미러 및 랭킹 서버 배포는 각 게임 저장소의 README 절차를 따릅니다.
