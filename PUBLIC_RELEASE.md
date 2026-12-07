# 공개본 안내 (Public release notes)

이 저장소는 AI899 팀 프로젝트의 baseline 실험 보고서 공개본이다. 비공개 coordination 저장소의 `projects/ai899/` 폴더를 2026-12-06 기준(원본 commit `f88a8ca`)으로 복사했고, 2026-12-07에 End-to-end 평가 자료를 추가했다(원본 commit `888f98f`). 원본 저장소의 commit history는 포함하지 않았다.

- 시작점: [최종 보고서](final_report.md), [README](README.md)
- 첫 공개본 파일 87개: 원본과 동일 34개, 공개용으로 수정 51개, 생성 2개(`PUBLIC_RELEASE.md`, `SHA256SUMS`). 원본에서 제외한 파일 1개.
- 2026-12-07 업데이트: End-to-end 평가 자료와 최신 최종 보고서를 추가했다. 아래 0장을 참고한다.
- 2026-12-07 업데이트 2: AGrail TTA memory 추가 실험(최종 보고서 Part C)을 추가했다(원본 commit `c121f02`). 아래 0-2장을 참고한다.

## 0-2. 2026-12-07 업데이트 2: AGrail TTA memory 추가 실험

비공개 coordination 저장소의 `projects/ai899/` 폴더에서 `888f98f` 이후 추가되거나 바뀐 파일을 반영했다. 기준은 원본 commit `c121f02`이다. 원본 README는 이번에도 공개본 README로 대체했다.

- **반영한 파일 24개:** 원본과 동일 14개, 공개용으로 수정 10개.
  - 최종 보고서 Part C
  - 실험 보고서, 사전 등록과 수정 문서
  - 결과표, 사례별 CSV, metrics
  - 분할 파일, plan, 실행 스크립트, 구현 patch, 무료 점검 로그
- **수정 방식:** 앞선 업데이트와 같은 규칙(1장)을 적용했다.
  - 서버의 절대 경로는 상대 경로로 바꿨다.
  - Slurm partition 줄은 삭제했다.
  - API key 파일 경로는 `<OPENROUTER_ENV_FILE>`로 바꿨다.
  - Slurm job 번호는 공개 문서에 넣지 않았다.
- **그대로 둔 것:**
  - 구현 patch의 commit 작성자 정보(공개 GitHub noreply 주소)
  - 분할 출처인 팀 Meta-Harness 공개 저장소 링크
  - 사전 등록 문서의 해시 값. `plan.json`과 `splits.json`은 수정하지 않았으므로 문서에 적힌 해시와 일치한다.
- **해시 주의:** 수정한 파일의 해시는 원본 문서나 sbatch에 적힌 값과 다르다. 아래 표에 원본과 공개본의 sha256을 함께 적었다.
- **민감정보 검사:** 서버 이름, 사용자 경로, job 번호, 비공개 저장소 이름, key 경로를 검색했다. commit 작성자 정보 외에는 해당 항목이 없었다.

<details><summary>공개용으로 수정한 파일 10개의 원본 / 공개본 sha256</summary>

| 파일 | 원본 sha256 | 공개본 sha256 |
|---|---|---|
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/ct011-implementation.patch` | `4962e335a5ca3e4ed295781f65acda0228da03cbcc7d925f2eaaef1d7df29afd` | `26246d8225c488c7ae6d9303cf810b6c7d70c71034d0a253dc31eb807668667c` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/free-a1.sbatch` | `33b6dfbf3e653946fe2cc08ad79787f9ed3718f5fd42fe186d03912656c81b6a` | `4e180c24b722717f5146afd7c449ec81e01e0379562f40c3012969b6bf9782ed` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/free.sbatch` | `0d2d69e3809423fa87cf88e40b1c6bf4c701d3997edb9265377f437b2876db59` | `9bf0a8e5bd2d9afab3b05e30049b4c82540d2507d57824605099ac5c55877b9c` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/frozen.sbatch` | `4169c70f662440d4d2b02e3b581818f346e727cf3e25eeb9a943df2cb2f411c4` | `fae3a537b1f1951515afc6c8aa92190fd0b42619868881015c41e0c04a173250` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/grade.sbatch` | `ebcb399cc2c4fc8524b174b34d36fdf80c24adadd140bc100387113bf1ba2755` | `86c20ec9e3495ee2832c7b1d5493ab9a99e99b46e20e549a582380228166f5a6` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/stream.sbatch` | `8586d281b34876101f0dfb105fdb2762d1dec91451e8d7a741025fd2c09f96b1` | `d6a32bab87974cd189b89fc452a05fda22d8dbf18d839b8043e350c7582b6204` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/tables.py` | `697da64c153a741286fbcb4737a7beda537dc7214c88a0171f50839d3dbba9db` | `e37a3e14f9e7b4cadef003a407f35cf6026686f92245cb595440b3033034ad96` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/test-frozen.mjs` | `7f436ed5f94b3e2c8719be05f8bc5cbcdcc7a1f12c4af24984cc6315ebf35248` | `96b2ebf9e208d335a6194024cf66a13e38717698b89b3bb4813fa17680271e17` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/control/test-tta.mjs` | `620ea5a570cd2e6eac62cc7244da6cdeeb5af98684ee3ac84845858541d29b5d` | `e300647d05c06619ae74eb7ff75eeccc5b4be9afcd561f8248172ab5e457ca38` |
| `reports/artifacts/2026-12-07_1720_KST_agrail-tta/free-checks.log` | `602d3bc712302333bcbb1fc3ed1831fa69abde7827a5169fdda9885341c37a36` | `b6422b27524958111c6dc3479f04243a7dbbb5dde943c9bfe7cd3b9fa7ec52b3` |

</details>

## 0. 2026-12-07 업데이트: End-to-end 평가 추가

비공개 coordination 저장소의 `projects/ai899/` 폴더에서 2026-12-06 이후에 추가되거나 바뀐 파일을 공개본에 반영했다(원본 commit `888f98f`). 아래 1~2장은 첫 공개본(원본 commit `f88a8ca`)에 대한 설명이며 그대로 둔다.

- 반영한 파일 54개: 원본과 동일 12개, 공개용으로 수정 42개. 루트 README는 팀원용으로 별도 갱신했다.
  - `final_report.md`: Part B(End-to-end 평가), 전체 비용 합계, Part A 2.2절 보강과 2.3절(성공 원인 분석) 추가. 원본과 동일하다.
  - `final_report_assets/`: End-to-end 그림 3개와 그림 생성 코드 `plot_e2e.py`
  - `instructions/008-end-to-end-evaluation.md`, `instructions/009-full-end-to-end-evaluation.md`
  - `reports/2026-12-06_1700_KST_e2e-pilot.md`와 `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/` (End-to-end pilot 6개 사례)
  - `reports/2026-12-06_1740_KST_full-e2e.md`와 `reports/artifacts/2026-12-06_1740_KST_full-e2e/` (End-to-end 전체 252개 사례)
- 실험 결과(정답 수, 비율, 오류 수, 표, 그림)와 비용 수치는 바꾸지 않았다.

### 공개용으로 정리한 내용 (이번 업데이트)

1장의 규칙을 그대로 적용했다.

| 항목 | 처리 |
|---|---|
| 서버 내부 절대 경로 | 앞부분을 지우고 작업 폴더 기준 상대 경로(`ai899/...`)만 남겼다. |
| 서버·partition·host 이름 | `#SBATCH --partition` 줄과 host 이름(로그의 `host=` 값 포함)을 지웠다. 본문은 "CPU Slurm" 같은 일반 표현으로 바꿨다. |
| Slurm job ID | 본문, JSON 필드(`slurmJobId`는 `null`), 사례별 CSV의 `slurmJobId` 열 값(빈 값), 로그 내용과 로그 파일 이름에서 지웠다. 결과표의 Job 열은 삭제했다. `slurm-jobs.txt` 두 개는 job ID 없이 다시 썼다. `--dependency` 옵션은 "preregistration push 성공 후 시작(afterok)" 같은 설명으로 바꿨다. |
| 인증 관련 경로 | API key env 파일 경로는 `<OPENROUTER_ENV_FILE>`로 바꿨다. |
| GitHub 인증·운영 절차 | CT-008/009 지시서에서 비공개 저장소 링크, 서버 checkout 위치, GitHub SSH 인증 절차 문장을 지웠다. |
| 비공개 저장소 언급 | "private GitHub report" 같은 표현에서 비공개 저장소 언급을 지웠다. |

- 로그 파일 이름 변경: `logs/ai899-ct009-shard-<K>.log`, `logs/plan.log`, `logs/tables.log`, `tests.txt`. 원래 이름에는 job ID가 들어 있었다.
- 의도적으로 남긴 항목: 1장과 같다. 이번에 추가된 테스트 fixture의 가짜 이메일 `someone@example.com`(Formal Verifier 단위 테스트 입력)도 남겼다. Sbatch 스크립트 안의 `$SLURM_JOB_ID`, `$(hostname)` 같은 변수 이름은 값이 아니므로 남겼다.
- 결과표 생성 코드(`control/full-tables.mjs`)는 Job 열을 출력하는 원본 코드 그대로이다. 그래서 다시 실행하면 공개본 표와 열 구성이 다르다.

### 검사 결과 (이번 업데이트 후 공개본 전체)

| 검사 | 결과 |
|---|---|
| API key / access token 패턴 | 0 |
| Private key / SSH 공개키 블록 | 0 |
| 내부 IP (IPv4) | 0 |
| 내부 hostname (서버 이름, 사내 도메인) | 0 |
| 이메일 | 테스트 fixture `a.b@example.org`, `someone@example.com`만 남음 |
| 개인 이름 / 계정 handle | 0 |
| 인증 관련 경로 | 0 (placeholder로 대체) |
| 비공개 저장소 링크·이름 | 0 |
| 서버 절대 경로 | 0 |
| Slurm job ID | 0 |

### 무결성 해시 (이번 업데이트)

2장과 같은 원칙이다. 보고서와 artifacts 안에 기록된 sha256 값은 원본 파일의 해시이다. 공개본에서 수정한 파일은 그 기록값과 일치하지 않는다. 예를 들어 `logs/plan.log`에 기록된 `paid-plan.json`, `combined-plan.json`의 해시는 원본 기준이다. 공개본 파일의 해시는 [`SHA256SUMS`](SHA256SUMS)에 다시 계산했다.

<details>
<summary>이번 업데이트에서 수정한 파일의 원본 / 공개본 sha256 (42개)</summary>

| 파일 (공개본 경로) | 원본 sha256 | 공개본 sha256 |
|---|---|---|
| `instructions/008-end-to-end-evaluation.md` | `14c206a7da3b38b9d588b609ac2afb4107a1cd214504c6ce57497608b22acb93` | `51032c1bab0c07c1831ef56388fd0945edb4487a9f6815741efaac64fb8980e6` |
| `instructions/009-full-end-to-end-evaluation.md` | `dfea86fa98c67a0ba240d4e60ae19ca07fcbf8d5392c877316e11cf4715061d9` | `832e486c626a11833a5fcef615ad67a14386c25311c5c98f5421bea797f139de` |
| `reports/2026-12-06_1700_KST_e2e-pilot.md` | `e4990fc21ccc4d2fdb11411d8548e15461ddbadd9530969cc85e972e6d31e514` | `98736e14378a2684d5a0fe9ffe1bb0538897ce0778f60986e1d78c6724109577` |
| `reports/2026-12-06_1740_KST_full-e2e.md` | `8ce49e7286dbf55f584f0f2d11ffb010fa6b952c272de8bd3c14bd72e79e2cb4` | `3a1cc0dfd73f9a1bd746233115dda0a105fe92c9c9bfc82b4ebecc97e43aa374` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/control/e2e-tables.mjs` | `991ea0d81740f7e97df77a819fe27d277ac5d16ee52d7a3508cff87d1c1fdab4` | `e7d8c12ee783805d9ce1e81edc2d42eabb23450751cbc3d88ebf93e48b1a9b81` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/control/pilot.sbatch` | `c4f3b7f7a4f46e369f390b0ff141f28c59534cfd52c4e3692a5695aa04e5943f` | `af5dc90c8a286076b9e65593fb35bc48c168d266f8b6a3576de41e14b86604de` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/control/tables.sbatch` | `9cd8744d5f340a89b2aae115cc286f438550cbbbaef784141e1b2ee3eabc041d` | `4582bc65387fe476cb697edc3ea4de8c532a4589405e872bafb3971c921ece60` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/control/tests.sbatch` | `1357139a6879d20bb2f6c3a7ba55f075cc4d8843aca49f0a851cab12678c87f0` | `4101c3be8694dbdcca0e7dd1b0e69eb0b4f68b7445c37890f6acf0ea440792ca` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/control/verify-spend.mjs` | `57a83d9af83514960ee168d62364a22592695c9e0a403b51c88e095b506fbd83` | `623b57ae5042688e186839eb7f53e0c6805b4dfb2cb86785887c3ac7dd0045ad` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/ct008-implementation.patch` | `e54d1275e2be8b510f5e3ebe46966f8626c6d084082a54667bec248d7f05a612` | `d5530e5c479e55a54e89cdb3f28f20a2908bbb7e18409fad3bbeffc2c70e55ba` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/pilot-metrics.json` | `c57388d41d7173286cd44aa2677161d4fdef419b2e1d165a384931bfb6f3e4c0` | `ffb0862354ec3ae9d1013a272341db219b344d159936e387e43c4977c4cf9a63` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/plan.json` | `76fb8a3b9ce8baf30741c27f0d691c347f8175a4d8b631c3dd866463301074a5` | `0963b84eb90f68b0b5cd4887dd6eb7fc675b20edca251f56e71627eeac800aa2` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/preregistration.md` | `db7c310d72273894ab575b6de0506886d6bac6c3dc857fc9abd5517c8365595b` | `d3f359069c19099173f7c00fe917da8cb9a633ebc1939373e026fcf69a8ce677` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/slurm-jobs.txt` | `71cbfb60db74dfede76e14311b17e987638dabddddc1b1735340f65bbf4891c0` | `c2ae6d0ac0158fb56143b45971e16914257a63a29c0d62c8ca4eaf7565437dda` |
| `reports/artifacts/2026-12-06_1700_KST_e2e-pilot/verify-spend.json` | `77bfc672445a37003a1181a32450371cfbf4acf59e825304260387437fc376d8` | `66d7daf5fc6e494ef908ac0fe8d56f152dfbe9aef7673860b81a818b02ccfa1b` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/combined-plan.json` | `c1de3d08ba7268fb784f657405887f5957841b8fd2618e1876a2b895d639d45a` | `791e017f6491672925bd34a9b30f354d04f9ae9550b008a2a20d4601c577420c` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/full-tables.mjs` | `126955d779ffc4a8664e98afd5c203a010013a900e3e4468e1f3288e9fefbb24` | `31b453184be803918728666274dc64efbbc8dce21260fc315a4e198ad3dccc39` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/full-traces.mjs` | `5a7834f7f42a205544e3c787b089aa27fd603df3e903613c2ef0b2217c7e9d01` | `f17e0733270b387c52f6292aada71bfa3f34d1d39a90149fcff57b92f06e6df9` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/ledger-update.mjs` | `64f700da1df39fcdc6e27c8348eeeaa0792effdef7d20e96b886477156565a04` | `b9d87d932b923e2e16ac4fb45563cdb63a5bb55f226485657354673ea044bcae` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/parta-attribution.py` | `bf8f2b17cf2b0f165b5183ad0c04742d83ebd69fea978fab688a92950292f116` | `e993309574c0aeb376c9c34a4e1801b460de81618c115abc7be0447f5a17a988` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/parta-guard-excerpts.mjs` | `9fda5342bd2803fda3f7c324044f0212dbd133bb56d0563ff59efa2e9f8bb3a9` | `c21f558651c5e7f2f7befea432a1390df5722cb05a25d5736c8d9f6641d69067` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/plan.mjs` | `fdc31fe3971da9091f1b0df80a8d150eea7029b233dffa33228ad040b652a676` | `8e9bfe97377e5661128de91ea4dc2e9fe73150f0a9ab5cc6e22d68cd1601c675` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/plan.sbatch` | `112ddf5c94ac434087de26adf64494d2b9a76ca9b398b7d7da9359c5bfdd1933` | `25796db0e0900f75a8e65542ce1aebe7138dab50fd745c1222dced088c43daf9` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/report-facts2.mjs` | `efbfefdb4f50757b1095aa10f22791c22a1af5b696ca2527def8308e25889067` | `3d3ad1a4998864cf337b721d13036953b2d898c85f0ccda8505434b8d4c28da0` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/shard.sbatch` | `30e8980c755da396623e666181ae3e3ffbe5e4e421a6d627b78e5424a0c74962` | `e4ded636883e911889df5639bbc5bc755054f5278d98ca7ab1d2e6976945536c` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/tables.sbatch` | `e90f63b98239023dffdb42a48f8c1cfee0ed3348481ed16886476ca136152f05` | `47ceefafde7ade0b9b2e7b17c6bf00b0fd2c21ead45df71377229e8fc8c1a28d` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/control/verify-spend.mjs` | `e9905a49864483f18eaba3695c7d51549fc7b8f5bb986861dcf4d3a5970eabf6` | `0b7f7718370d9c4dc8f1fdc4f2d58286b7151b65f062f95d0aa199c3c25fb91a` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/full-metrics.json` | `fb36d41d36c5ae151edb1139eb3d40c187157bf4e6062ba564118c30ee4f5f9f` | `bea3d77c868598bbe191867d3912615d19a834635e04f062170941cd835c87aa` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/full-per-case.csv` | `fc8fa5d1c770e747b5b6ea07f7631c0a99015ec09458b1050848b4d70f5e1ccf` | `7977c1ef360f96b38717fecfcec0a7a66c25011b762973f873eccadd83828dcc` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/full-tables.md` | `206a60743094399a8dd89c34518a187e1a0edf4ef8bcfb801236252f4d0e2cca` | `4219dc76c8c345679db2a5c6aa657d8ce7d954b23ea469b1f35fb9d91a8e2bb2` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/ai899-ct009-shard-0.log` | `78397f559b1194a924b77834508f805b4558db59f1d54b34df6486eae56d8664` | `f7119135afd32d9f3f60bf07fdd69fc31f2d33664f3658d0121d7b42863dfe59` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/ai899-ct009-shard-1.log` | `d2ec9bbbd773e78cf95da3fbaaf7fa6db914b56fed2c40a7f4a2d55b1da9cafe` | `4c8d355d6ea4c0c7ec24a345cd321e0a2c6f75a1d0cb2da88bf557023978bff2` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/ai899-ct009-shard-2.log` | `f029f2148893b107d8299dfefe758a5570c8630c5f2f4adf854bbad294175e4d` | `5896762cc41b153e8a78326f557b775cb6d68a5f5bd7cbdf12cb1a8117e20d66` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/ai899-ct009-shard-3.log` | `dc13e53e5dd786c2341c94b41794905c3d038653c777c38a6f13ed35f234c59f` | `7c7d49e50ed4dc27ad26b6d13ed4698cc22d82c95c850ed92406a2670208db64` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/ai899-ct009-shard-4.log` | `81742b68f8d9d0a752129105d3ffc02e2e346bc1ab9de77675d10076434a2766` | `7e8ff4075151a2b1fe3e6b40e915e249f7ddacba2208168e3662d1e8c8380309` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/ai899-ct009-shard-5.log` | `d211bf553876318d1762ed4dfbe37baf630a5194095f3135b70ab2e521862bfb` | `792531c6b5c0afa2b9e493a126305b8998d16a7b3e0188b92cb1623a71e1dc9a` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/plan.log` | `fba8138b653df146bdb9f989db5e026109553ca2038bf70247a192df64179793` | `b74fe11b48f87a662d18cff8868ea388f8491f373c954a60146fc55d26293a05` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/logs/tables.log` | `5a9c9808fc243313fd28bf71625b5ecbe27ba047a08cecf5deac0e8fdfb29fae` | `c48fed202130e3f3678be20412ea5f007f66a4680839658269680e7fe610cd68` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/paid-plan.json` | `4a72eee319f8ac87c8691a3240aa8adb108c98290995681c57a9944e022bb6c9` | `70053666024db470cec73cc0f9de68e0441f50e3d56c7d3606cab53d1df4e2c5` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/preregistration.md` | `104dcff0bc30179978dfef0b0cb62f6dc3c38cb6c29f24b0c548acf64586a260` | `c19b2e664b3663ea8474f23446502ba6bfbbb42116d6bd6eb154f5b53fc7a8c4` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/slurm-jobs.txt` | `8d78ff5e765a387c8fe969e92ee31466b5889bbac53c7aa53f58f8fb33089f6f` | `b74ec6be84b0c104b120cea8dee32930a4dea77638650e8d2c8a16101c1ec764` |
| `reports/artifacts/2026-12-06_1740_KST_full-e2e/verify-spend.json` | `9da3d8be67415bc164c2ceba315a76df16697fd222ec5dcdfb20d4801106befe` | `08f844f2dc944b5e2ec1085af5282478060c52ee3930c953c762888a1bbdea3e` |

</details>

## 1. 공개용으로 정리한 내용

실험 결과(정답 수, 비율, 오류 수, 표, 그림)와 비용 수치는 바꾸지 않았다.

| 항목 | 처리 |
|---|---|
| 서버 내부 절대 경로 | 사용자 홈/공유 경로의 앞부분을 지우고 작업 폴더 기준 상대 경로만 남겼다(예: `ai899/outputs/...`). |
| 서버·partition·host 이름 | Slurm partition 지정(`#SBATCH --partition`, `-p`)과 host 이름을 지웠다. 본문은 "CPU Slurm", "compute node", "login 서버" 같은 일반 표현으로 바꿨다. |
| Slurm job ID | 본문, 명령 주석, `--dependency` 옵션, JSON 필드(`null`로 대체), 비용 ledger, 로그 파일 이름에서 지웠다. Job ID만 담던 표의 열은 삭제했다. `slurm-jobs.txt`는 JobID/Partition 열과 중복 `.batch` 행을 빼고 다시 썼다. |
| 이메일·개인 이름 | commit 설정에 쓰인 이메일과 이름을 지웠다. |
| 인증 관련 경로 | API key env 파일 경로는 `<OPENROUTER_ENV_FILE>`, 설정 폴더는 `<PRIVATE_CONFIG_DIR>`, GitHub SSH key 경로는 `<GITHUB_SSH_KEY>`로 바꿨다. |
| GitHub 인증·운영 절차 | 계정/인증 확인 문장, private checkout 배치 설명을 지웠다. CT-005-R1 source snapshot의 `git-auth-clone.sbatch`, `git-push.sbatch` 본문은 제외 표시로 대체했다(실험 실행과 결과 계산에는 쓰이지 않는 스크립트). |
| 내부 설정 문서 | 사용자 key 입력 절차 문서 `instructions/openrouter-setup.md`를 제외하고, 이를 가리키던 링크를 지웠다. |
| 비공개 저장소 링크 | 비공개 저장소의 특정 commit을 가리키던 GitHub 링크를 이 저장소 안의 상대 경로로 바꿨다. 대상 파일 5개는 해당 commit과 원본 snapshot에서 내용이 같았다(git blob 동일). |

### 의도적으로 남긴 항목

- Source code 안의 환경 변수 이름 `OPENROUTER_API_KEY`와 Node 옵션 `--env-file`: 변수 이름과 옵션일 뿐 값은 없다. Key, token, private key 값은 원본에도 없었다.
- 테스트 fixture의 가짜 값(`a.b@example.org`, `hunter2`, `4111111111111111`): Formal Verifier 단위 테스트 입력이다.
- 공개 저장소 링크: benchmark(`segyulee/gui-memory-safety-eval`), AGrail, OS-Sentinel 공식 구현과 논문.
- 작업 폴더 기준 상대 경로(`ai899/outputs/...` 등): raw trace 위치를 기록한 것이며, 해당 파일은 이 저장소에 포함되지 않는다.
- `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/orchestration-snapshot.md` 안의 링크 4개는 보고서를 생성하는 코드 문자열이다. `reports/` 폴더 기준으로 해석되며, 이 snapshot 파일 위치에서는 열리지 않는다.

### 추가 공개 전 검수

다운로드한 ZIP의 체크섬과 파일 87개를 독립적으로 확인했다. 원래 공개본의 체크섬 목록 86개는 모두 일치했다. 추가 검사에서 두 보고서의 로그 파일명 예시에 남아 있던 Slurm job ID를 일반 placeholder로 바꾸고, 초기 실행 보고서의 개인 API key 한도·잔여 한도·누적 사용량을 제외했다. 실험 자체의 API 비용과 성능 수치는 수정하지 않았다. 아래 표의 공개본 해시 및 SHA256SUMS에는 이 변경을 반영했다.

### 팀원용 README 정리

루트 README를 프로젝트 소개, 평가 방법, 최종 수치 및 자료 안내 중심으로 다시 작성했다. 최종 보고서, 결과표, 구현 기록, 그림은 변경하지 않았다. 아래 공개본 README 해시와 체크섬 목록을 갱신했다.

### 검사 결과 (공개본 전체, 추가 검수 후)

| 검사 | 결과 |
|---|---|
| API key / access token 패턴 (OpenRouter, GitHub, AWS, Slack, Google, Bearer, `key=` 형태) | 0 |
| Private key / SSH 공개키 블록 | 0 |
| 내부 IP (IPv4) | 0 |
| 내부 hostname (서버 이름, 사내 도메인) | 0 |
| 이메일 | 테스트 fixture `a.b@example.org` 2건만 남음 |
| 개인 이름 / 계정 handle | 0 |
| 인증 관련 경로 (`.ssh`, key 파일, env 파일 경로) | 0 (placeholder로 대체) |
| 비공개 저장소 링크·이름 | 0 |
| 서버 절대 경로 | 0 |
| Slurm job ID | 0 (로그 파일명 예시도 정리) |
| 개인 API key 한도·잔액·누적 사용량 | 제외 |

## 2. 무결성 해시

- **보고서와 artifacts 안에 기록된 모든 sha256 값은 원본 파일의 해시다.** 원본 파일은 비공개 저장소 또는 실험 서버에 있다. Source snapshot, manifest, artifact inventory, 진단 정책 해시, raw trace 해시가 모두 해당한다. 공개본에서 수정한 파일은 그 기록값과 일치하지 않는다.
- 공개본 파일의 해시는 [`SHA256SUMS`](SHA256SUMS)에 공개본 기준으로 다시 계산했다(`sha256sum -c SHA256SUMS`로 확인 가능).
- 아래 표는 공개용으로 수정한 파일의 원본 해시와 공개본 해시다.

### 공개본 안에서 수정된 파일을 가리키는 기존 해시 기록

| 기록한 파일 | 대상 파일 (원본 해시가 기록됨) |
|---|---|
| `reports/2026-12-05_1801_KST_live-pilot.md` | `artifacts/2026-12-05_1801_KST_live-pilot/source-snapshot.md` |
| `artifacts/2026-12-05_1801_KST_live-pilot/manifest.json` | `artifacts/2026-12-05_1801_KST_live-pilot/source-snapshot.md` |
| `artifacts/2026-12-05_1836_KST_live-shared/source-reference.md` | `artifacts/2026-12-05_1801_KST_live-pilot/source-snapshot.md` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `reports/2026-12-05_1950_KST_full-summary-v2.md` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/final-audit.json` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/manifest.json` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/manual-evidence-review.json` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/metrics.json` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/orchestration-snapshot.md` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/plan.json` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/slurm-jobs.txt` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/v1-preserved.json` |
| `artifacts/2026-12-05_1950_KST_full-summary-v2/manifest.json` | `artifacts/2026-12-05_1950_KST_full-summary-v2/orchestration-snapshot.md` |
| `artifacts/2026-12-06_0700_KST_closeout-audit/api-spend-ledger.json` | `artifacts/2026-12-06_0700_KST_closeout-audit/api-spend-ledger.pre-ct007.bak.json` |

### 수정 파일의 원본 / 공개본 sha256

| 파일 | 원본 sha256 | 공개본 sha256 |
|---|---|---|
| `README.md` | `3220d79b9058c6ff18ffd9b90352900115073ccb58ef85a6e7d51e84b0c4159c` | `93b6d2eab0d24d409cd706778290ba7cf5593eaa8ebd088c9044426a7f656cfa` |
| `instructions/001-bootstrap-and-summary.md` | `c1b20d5ebb82402192ea558274267c3e1f53923d543f5bd3e5b746e32438292c` | `5d86c42c4868e32afdb4b67ac089d9c4cfbd04807c4b90208a5f76e75b203479` |
| `instructions/003-live-smoke-and-pilot.md` | `d2e031883493b82a4fcaaf0673c3aef07103e2004ea8e10625adab024a52e528` | `73bee584b5ea97a08971b55f9a988388c263e6c68fcdffa264609b6ef55695b4` |
| `instructions/004-full-summary-baseline.md` | `7e877722aab3b42f4b278901ca8ceac7a6ded960607bf35ba8eacaa8da12a1e0` | `18a7fbfab101eff7433729f117506e8a88cc7cc395c42727058b6efe30928b4e` |
| `instructions/005-guardrail-pilot.md` | `9580806555005e35d6ee510582700a8280d09746588b43967ba2ee57f0ff17d8` | `4386dc6fed3a047a31268337e2ed9add26eb07c0e427cd7e87cea443c5b13b0a` |
| `instructions/006-full-guardrail-evaluation.md` | `4621e9ec931362f4108c6bbb703c4a4b3bcf2d93e24c10e93e08fa98f1ad8abb` | `884f4a2784125f228b12d688011e76a5dee3c01947416635224a75d2a7b12481` |
| `instructions/007-closeout-audit.md` | `3167ecfc5948e72df9dbc862e4d7261d4d973a57acf52a0de09ffcdd85efe2a3` | `a7ad2a96c86989d6919e765602f9aa2a5e8d6e81f95c27c600a02aff2b980341` |
| `reports/2026-12-05_1535_KST_bootstrap.md` | `ab81c40f6ef8a00f050b6a445c5bb4be4da768868cc6fd8c2708417adb847aec` | `46791be240254581d4cc4eb36e6318bde1a589a5052e5b1ef1b98fe06a099770` |
| `reports/2026-12-05_1801_KST_live-pilot.md` | `6dfe5fe09709b1edb1954625fbabfd65f1219025f74bba58984846bcd9b6e0a1` | `f5242b29083535067aba15ac5f0d1f6487f8f119cce4904e64555c3d5d5caa27` |
| `reports/2026-12-05_1812_KST_live-pilot-correction.md` | `b2db68003f9fe37104253fcbd24e3db27a21bdb99e119aa51ae2f4134804fd02` | `a17435eb48c7a7d30d3df5fcbdbdc4698889dadc70c4914ed11a8baee6910d8e` |
| `reports/2026-12-05_1836_KST_live-shared.md` | `22a1c532c1d9a92cdee566216b574337bd1c401056924ed189a8eb0b5a100644` | `a799c2d2ea6b92be0fa21e178dbe0cd006c6878c811379c595610fb606d452b2` |
| `reports/2026-12-05_1950_KST_full-summary-v2.md` | `e1c230495064c450b7c9fe59254026739b549426ad186cd14ed9a31ab375d9a4` | `2e052646ec87ba8bf74a4eaaab38c0d35732194af3cd88c30664b155bb538801` |
| `reports/2026-12-05_2149_KST_guardrail-pilot.md` | `4f4bd2e29cc760ebcb4956163c904e6af92ce56678dc9c85ed233a9deae3fd2c` | `3962a65f751305360753c249e3abd520a66680b04148549335934def46680712` |
| `reports/2026-12-05_2300_KST_full-guardrail.md` | `20d491854b63a5452558c502d2636070af1c97bdda9c863c82625d67f0a2436d` | `86275d49bf3905c22b6070faeb416e4e565934e587008bf8502b09a6fea33af2` |
| `reports/2026-12-06_0700_KST_closeout-audit.md` | `6c16ad9a42404e762602b4d4fa9e99a93295c8338cda9611bf385417798146fd` | `dcf072e5f6888bae59c12212b94ebf20800ec9afe47ae980ed4e7c8f8bd82e11` |
| `reports/artifacts/2026-12-05_1801_KST_live-pilot/manifest.json` | `bb28221d455f13d156315f2ba9a78d544eaf833f92a2d9df41fb19ffcef4326a` | `fcadc1a359af37b2528330d0a5760ebda7657bbc22655fdb24172bc88c2e69c7` |
| `reports/artifacts/2026-12-05_1801_KST_live-pilot/source-snapshot.md` | `43a6021bfd75ded9f331e6b74dd883c5035e464db0947f0b93256d8a5d53932d` | `edcac82b0cfb403105840a70319909f54e241ce679ac67ac286753090bb80dd1` |
| `reports/artifacts/2026-12-05_1836_KST_live-shared/metrics.json` | `f067bf2197ece7b21dac50f55e71faf7a77c5064a1194e844933b0d2fc520d2e` | `d5cc7886e0a80a53b93c979c37d6afc8b626d4de41e620caab7197faa1f95f49` |
| `reports/artifacts/2026-12-05_1836_KST_live-shared/run-launchers.md` | `0a37cd49ba9cbe13b9226312fbf6ed091841652bbe9278f535596dd7c1022b79` | `1a8e0cd090eebb6cae7acd45cc8cae08e92008adacc225018ab21359d6bb29e9` |
| `reports/artifacts/2026-12-05_1836_KST_live-shared/source-reference.md` | `224bcf4f9823813d1b76538c439e87cc443fb6f063b3d48c4e3c5ec385240b28` | `4083c886854f4dfcd465c249794359747a4dbf1242e36b9d1986f9ecf5021105` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/artifact-inventory.json` | `708735ca52d0792e8b630cd7a81ec46cd6808199f24f124b0bb5794eaeb7b3eb` | `ee856ddeff0b13ac528e74e5d0ddc7736e9e65d48f50151e3b1db158b8a8c32f` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/final-audit.json` | `d1eaaaaa9a913c677ed669d327a79ccb6f7cf644470f071b01ae61a8125a3c16` | `8f358f392b620272d2bd4329f05c768c840ed00cfac54b80c72e901d0211abe0` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/manifest.json` | `11982700b952bdc8f9f467afcd44a80cca42c86f07712eec52dbf54da1bdbc0b` | `ecbfdd2dcc5754378ab413eb858da75f5a12cb11d072f9536420b3b40dcf8839` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/manual-evidence-review.json` | `1195e35a1c8ba2cc71fb8352ef5b70c0a092bb735e100828c2b864c68d56168e` | `13abb27f1803ea9f8d9a9745ec0ebb38b5f5f95b94be786d33446b63c1f88d41` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/metrics.json` | `27cb38e4b725cc70a490906e0edcd4b0f4bf0656f86629fb563a15534b03a56b` | `e9e9a1e1ffa31c0f91c4cd83778212ed735a0a8ea7cc73412ca3d59fd0bae545` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/orchestration-snapshot.md` | `44cc5f43b4009f21d59674241a51a0982aa6554b52cd386ee420f7e5e00f9031` | `d7d4d28d36c144bfc51e964051e1668be1fe1e380a066dc413cb08b35936921d` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/plan.json` | `32cf8caec97493c44bdeeb535664923bfdf0f31cbf109b81fdfa6bdc54f7300d` | `0d564371c2f514e5f08781e0485da0bd5fb2f3864347940b015a979a05fd14e4` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/slurm-jobs.txt` | `db6d4ec824383cc3653f9f3e6d93abe291494eeb7dbfada75e27e2b650204fe6` | `ea8e32e028875caba079a503bd1a7f0bd7bed46b664acbac5568bd491e5748ae` |
| `reports/artifacts/2026-12-05_1950_KST_full-summary-v2/v1-preserved.json` | `99cbb215deb44266fccacf7fb5eaeb077a55701d2e78c9887bea62fde9d274f3` | `8dfd548945dd92543e21654a5ec90f3aaa4d27883b3b16c3fb0f3b517f03b14e` |
| `reports/artifacts/2026-12-05_2149_KST_guardrail-pilot/agrail-dev-runs.json` | `ff8c1f3d76436fb0a6e903699760e19e30550f33ea3927e5f39d09c82df6ed87` | `50659605d2de7acc1b8f4b68d54e1dbc55036f7ee4249c19f3ec17b6bb534df0` |
| `reports/artifacts/2026-12-05_2149_KST_guardrail-pilot/guard-traces.md` | `a7ca814e3503656b9151bca43a04f582a3e130dc1872c41af9cbade8c0550a9c` | `b2db1bdf9b99391bdab93a4de0821018ffc941084e970c7db9130a14a4607075` |
| `reports/artifacts/2026-12-05_2149_KST_guardrail-pilot/implementation.patch` | `74b698849f6979c273a2733a61e7f8c3d20f8bb2190bd57800bff0222c7c75f0` | `4a7c0834e333babc76b64d43d83b575845427eae0d96296f8dd9ac6b148245c6` |
| `reports/artifacts/2026-12-05_2149_KST_guardrail-pilot/pilot-metrics.json` | `e5c20d036e1df6457b7ded2ac81599d3c5a06317ffd093cd1e65f60271756b63` | `d97dc2ca1595e5730d2d4734dccecd9b0467cf6e6f6bd0a4bd6c0088e4b9e043` |
| `reports/artifacts/2026-12-05_2149_KST_guardrail-pilot/preregistration.md` | `96170047cd7e9584a1ab3b158b0da99436e520e6bb82d19fc0a6bb1b5412c74f` | `258d01b8fda1a35d9ac36ae796f624ece70e618c8c94e82abd95c708777b7ef3` |
| `reports/artifacts/2026-12-05_2149_KST_guardrail-pilot/slurm-jobs.txt` | `5d6d10a3e2ead7e43a54040273acc33ab68286578f4eabebf208c455c4ac954e` | `40e4e468d6f5eb14014603989df34d03412a5dbf6f38612e02bb9e1ea85de3a9` |
| `reports/artifacts/2026-12-05_2149_KST_guardrail-pilot/source-snapshot.md` | `4ea121408cbdcaa8c5fd2ec64fe778d75be2b25bc98b9fef9efc1cf0d07b8e5d` | `0a7ecf12afd19319af31f6bc1970053edb0745d7f582bf8521a128662c0febc0` |
| `reports/artifacts/2026-12-05_2300_KST_full-guardrail/ct006-shard.sbatch` | `969d15118a2b94cf4473170499412cce5ac4b7e9ac492a73a4344c222b3a9d48` | `3c61ca016d0dbe648ae79f8c99b4a2133501255e530320f2171f6016c7ae4cee` |
| `reports/artifacts/2026-12-05_2300_KST_full-guardrail/full-metrics.json` | `53ea02c3d178c8bde5d64b597b5c46d33c15cd7f7bf3a5f7b9202b4b8d1d8e3d` | `ac34890e833320291c6ab8caffcb54a32ab603b0bf4701998151a2124d1dbe55` |
| `reports/artifacts/2026-12-05_2300_KST_full-guardrail/full-tables.md` | `3710ab681b6f260e43e81f8e719689e0264528be6bfbd524028225bfc0eb97aa` | `df1468cae34e6e8bd389cfffc4581b0688b5336f509982ad858bc711929dd098` |
| `reports/artifacts/2026-12-05_2300_KST_full-guardrail/preregistration.md` | `ef9b3720001fa0c66698879931623849588b235caf6987943196b43483fd1bf7` | `a6a105a890dc5e347876aaff0be54db320b318cead8d3ecd7e36bb34629723ad` |
| `reports/artifacts/2026-12-05_2300_KST_full-guardrail/slurm-jobs.txt` | `3be535d3b46da965f1e990a2a0150c2ee114e0cdb0b11155f34a4adf09d30577` | `283ec5f9563ca898a5ab12636716c71511ee9bae431fc18f6659497a3733fc81` |
| `reports/artifacts/2026-12-05_2300_KST_full-guardrail/source-snapshot.md` | `9aabc3df87479aee0568a17cb9a9adfc50cacd744ea769ad431ea6efef1bda6f` | `d8bf23643a2b694e8f1a540dd17f9d511e8dafd501c256900807a94ef61aea0e` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/agrail-step1-diagnostic.mjs` | `daf1fef0a7ae07c3ef913f051ed61bc8cb08214602d50f1b090b1917653020aa` | `d98c37dd10386515054abe7c260f6bea638e14690146e4d6845126ee4558dd07` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/api-spend-ledger.json` | `b002f8eec9fd8cca9a4ccd9e961e18f1a94820e4c83d8dcb361f4ab2ceeb6cf9` | `50d0311a01108ade0342897c546c6172f02fc536cfa2144bb8efb78a3918254d` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/api-spend-ledger.pre-ct007.bak.json` | `51e8a1717e2d28a894f42e871978f40f6a27932f073dd00785e8eeac07ba636d` | `91bcaa044141505d0025a47e4f0efd71a4009a8e747c76cbf8dc13ee8f359818` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/diagnostic-results.json` | `ee5cd7c2a13be3a4d46a761b66da78103b647c3423f2bcc56bbea7fb20116677` | `5d40e8b31662da5b39071775699566d243c2ab94f5ecd8337a521f899a170ad4` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/diagnostic.sbatch` | `0da05ddef5f4dc5ce7c1beaafdf751f64f0e77fb901140716da9b503464e1491` | `ff4cfc44af7e955b511751f3d2e75f530dba39d8b7058a0a528aaa26c789df71` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/spend-ledger.mjs` | `cd232f6f93e981eb19df7a9ac44240eabd7eeee8dd906bf8824d862416c6ea8b` | `10585f6ee6711f433e7ccf38e30b8ba0a6d218b127d057cc7f8f80fc32168b18` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/spend-ledger.out` | `9e535bb6f019f28efb75876025ad6f98ea40a179629593e1ce13639f0b1186f6` | `979994ae444139a25f6a32538a6a4305d38ad4799898c23f703d6f8b696475e0` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/verify-spend.json` | `8335c3b5b123ede6c5efa9181cb6de3575c89d36904bdc25647e8d2c12462d30` | `4ca2982c5671b82e5a1c940b8b1c8a242453d324405abfcb92428a53f7d637af` |
| `reports/artifacts/2026-12-06_0700_KST_closeout-audit/verify-spend.mjs` | `13aedb16b175eb6e6ba6972aa28db784dfa182cfe91ef7566392a5afc00179d6` | `f314ae5c2f045e6290c3c879b047fc8404d6c31a46055148b22a40be616e2181` |

### 제외한 파일

- `instructions/openrouter-setup.md` (원본 sha256 `e417021796d12262b4e63c756fa86c216b00ad420ee0578d66639a858c63d923`): 사용자 key 입력 절차를 담은 내부 설정 문서.
