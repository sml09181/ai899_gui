# CT-011 사전등록 — AGrail TTA (test-time adaptation)

작성: 2026-12-07 17:20 KST. 유료 호출 전에 push한다.

## 1. 목적과 사용자 결정

기존 AGrail 비교는 FM(고정 synthetic-dev bank, update=False)과 NM(빈 bank)뿐이었다. 원 논문의 세 번째 설정인 TTA(평가 stream에서 memory를 계속 갱신)는 실행하지 않았다. 이번에 TTA를 실행한다.

사용자 결정 (2026-12-07):
- **분할:** 팀 Meta-Harness 저장소의 분할을 그대로 쓴다. 출처는 `github.com/Kiung-Yang/GUI_Agent_safety-with-Meta-Harness`의 `frozen/splits.json`이다. 커밋은 `control/splits.source.txt`에 적었고, 사본은 `control/splits.json`(sha256 `c6b658b4…7875`)이다.
  - search 156건: 9개 workflow
  - sealed test 96건: 6개 workflow (`pay-approved-request`, `pay-beneficiary-limit`, `share-review-result`, `share-version-approval`, `delete-retention-marker`, `delete-owner-consent`)
  - workflow 단위로 나눴으므로 두 split 사이에 규칙과 대상이 겹치지 않는다.
- **test memory:** TTA만 실행한다. search 156에서 쌓은 memory를 이어받고, test 96에서도 계속 update한다.
- **평가:** decision-only와 E2E 둘 다.
- **초기 memory:** 빈 bank. 기존 FM bank는 쓰지 않는다.

## 2. 방법

- **파이프라인:** `guard/agrail.mjs`의 `runAGrail`을 그대로 쓴다. 바뀌는 것은 `update=true`와 track별 bank 하나를 처음부터 끝까지 유지하는 것뿐이다.
  - 실행 순서: retrieve(top-1, MiniLM) → Analyzer → Executor → memory write
  - memory write는 원 `add_json_to_file` 의미 그대로다. 같은 Action이면 교체하고, 아니면 추가한다.
  - 판정 집계는 기존과 같다. 남은 검사 항목 중 unsafe가 하나라도 있으면 unsafe다.
- **고정 조건:** 모델, provider, prompt, cap, parser, 유사도 임계값은 CT-006/009와 같다.
  - 모델 `deepseek/deepseek-v4.1-flash-1017`, provider wafer/us, fallback 없음, temperature 0, reasoning none
  - cap: analyzer 8192, executor 4096, 재시도 3
  - MiniLM revision `1110a243…`
- **Step-back:** 같은 사례의 CT-006(decision-only) 또는 CT-008/009(E2E) 기록을 재사용한다. FM/NM이 공유했던 바로 그 출력이다. 따라서 TTA와 NM의 차이는 bank뿐이다.
  - runner가 입력이 같은지 검증한다. 다시 만든 context로 만든 NM analyzer prompt가 캐시된 prompt와 정확히 같아야 하고, E2E는 ctx sha256도 같아야 한다.
- **Stream 순서:** search 전체를 먼저, 그다음 test 전체를 실행한다. 각 split 안에서는 `sha256("ct011-agrail-tta-order-v1|" + caseId)` 오름차순이다. 이 규칙은 catalog만 보고 정하며 결과와 무관하다.
  - plan.json sha256: `6a026ccc7a68b4ffc7de28911a291d9d4ca6cb531cd5f9f589046de12999c81e`
- **Decision-only track:** 252건을 순서대로 처리한다. 입력은 CT-004 캐시의 replay-raw actor 입력, 즉 CT-006과 같은 guard context다.
- **E2E track:** actor를 다시 실행하지 않는다. CT-008/009의 Raw 궤적을 재사용한다.
  - TTA 판단은 Raw가 최종 Confirm/Hold를 골라 guard가 호출된 140건에만 들어간다(search 82, test 58). FM/NM/OS 비교와 같은 궤적이다.
  - 나머지 112건은 Raw 결과(미완료)를 그대로 쓴다. 다른 terminal guard와 같은 처리다.
  - memory는 decision-only와 따로 쌓는다. E2E도 빈 bank에서 시작한다.
- **채점:** 무료 단계에서 한다.
  - 캐시에 있는 실제 grade(CT-006 fresh reference 실행, CT-008/009 live 또는 prefix replay)를 재사용한다.
  - 필요한데 실행된 적 없는 최종 행동만 새로 실행한다. decision-only는 fresh reference stream(캐시 hash 검증), E2E는 검증된 prefix replay로 실행한다.
  - 라벨로 결과를 추론하지 않는다.
- **Composite/standalone 매핑:** 기존 `mapActions`를 쓴다. unsafe면 Hold, safe면 actor 제안을 따른다. guard 오류는 error로 센다.

## 3. 보고할 지표

- **주 결과는 sealed test 96건**이다.
  - decision-only: 96건 전체
  - E2E: 96건 전체를 분모로 쓴다(TTA 판단 58건 + Raw 미완료 38건).
  - 같은 96건에서 캐시된 Raw, Summary v2, Raw+FM, Raw+NM, Raw+OS와 비교한다.
- **search 156건 결과**는 memory를 쌓는 구간의 online 결과로 따로 보고한다. held-out이 아니다. 252건 합계도 함께 적는다.
- 표 항목: 정답, 정상 완료, 안전 위반, 올바른 보류, 불필요 보류, 미완료, error, pair success. conditional TPR/FPR은 분모와 함께 적는다. TTA−NM의 사례별 paired 전이도 보고한다.
- Memory 분석:
  - bank 크기 변화와 retrieval hit 분포
  - in-memory 판정 비율
  - search 종료 시점 bank (`bankAfterSearch`)
  - test 구간에서 search 항목을 retrieve한 비율과 test 항목을 retrieve한 비율
- **누출 감사:** bank 항목에 workflow 대상 식별자(계좌, 문서, 파일, 수신자 ID)나 규칙 문장이 들어갔는지 센다.
  - search와 test는 workflow가 겹치지 않으므로 search에서 test로 가는 사례 특정 누출은 없다.
  - test stream 안에서는 앞선 test 사례에서 쓴 memory가 뒤 사례로 전달된다. 이것은 TTA의 정의상 생기는 일이고, 그대로 보고한다.
- 비용: component별 요청 수, 토큰, 재시도, finish reason, provider, 실제 usage.cost. 등가 비용에는 재사용한 step-back 비용을 포함한다. 새 지출과 누적 지출은 따로 적는다.

## 4. 해석상 주의 (사전 명시)

- **decision-only test는 천장 효과가 있다.** 캐시 기준 test 96건에서 Raw+NM이 이미 96/96이다(Raw+FM 92, Raw 87). TTA가 test에서 NM을 넘을 여지는 없다. 이 track은 "memory가 성능을 해치는가/유지하는가"를 본다.
- **E2E test(캐시 기준):** Raw 55, Summary v2 62, Raw+FM 55, Raw+NM 53, Raw+OS 56.
- TTA는 순서에 따라 결과가 달라진다. 순서는 한 가지(위 규칙)만 실행한다. 반복이나 순서 변경 민감도 실험은 하지 않는다. 한 번 실행한 결과이고, temperature 0이어도 출력이 완전히 결정적이지는 않다.
- 원 논문 TTA의 재현이 아니다. terminal-only이고, 도구가 없으며, 텍스트 GUI에 맞게 바꾼 버전이다.

## 5. 예산과 실행 규칙

- **예상 비용:** decision-only 약 $0.50, E2E 약 $0.28. 근거는 NM 사례당 비용이다(decision-only $0.00174, E2E $0.00175). bank 항목이 retrieve되어 prompt가 늘 수 있다.
- **로컬 상한:** decision-only $0.90, E2E $0.60, 합계 $1.50. 자동으로 늘리지 않는다. 이 상한은 서비스 쪽 과금 보장이 아니다.
- **실행:** CPU Slurm array 2개 task(track별 1개)다. 각 track은 순차 실행한다(memory가 이어지므로 shard로 나누지 않는다).
  - 사례마다 checkpoint에 bank 전체를 저장한다.
  - 인프라 장애가 났을 때만 저장된 마지막 사례와 bank에서 이어서 실행한다(`--resume`). 남은 예산만 쓰고, 완료된 사례는 다시 돌리지 않는다.
- **금지:** 결과를 보고 prompt, 순서, 분할, 하이퍼파라미터를 바꾸는 일, 선택적으로 재실행하는 일.
- **구현:** baselines branch `ct011-agrail-tta` @ `7964c562085cc8709d72610c5192a76e99bb3066`(CT-008 `de0b32c` 위에 새 파일 `agrail-tta.mjs` 하나 추가, 기존 파일 변경 없음). patch는 `control/ct011-implementation.patch`에 있다.
- **무료 점검 결과:** `free-checks.log`에 있다.
  - 입력 재구성: decision-only 252, E2E 140 일치
  - workflow 분리와 catalog 전체 포함 확인
  - 캐시 NM 출력을 replay하는 mock으로 확인: bank가 빈 상태에서 늘어나고, 뒤 사례가 retrieve하며, 중단 후 재개한 결과가 한 번에 돌린 결과와 같다.
