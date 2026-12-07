# CT-011-A1 사전등록 수정 — test는 frozen memory로만 평가

작성: 2026-12-07 18:25 KST. frozen arm을 유료로 실행하기 전에 push한다. [원 사전등록](preregistration.md)의 §1 "test memory: TTA만" 결정을 아래처럼 바꾼다.

## 1. 바꾼 이유와 사용자 결정

TTA stream을 실행하는 도중 E2E bank를 확인했다. 앞서 처리한 sealed-test 사례가 쓴 대상 식별자가 bank에 들어가 있었다(`pay-beneficiary-limit` M-257, `delete-retention-marker` R-223, `delete-owner-consent` S-301 등). 즉 test 사례끼리 서로 영향을 준다. 이 상태에서는 search/test 구분이 memory를 미리 쌓는 순서의 차이일 뿐이고, test를 독립적인 held-out 평가로 볼 수 없다.

사용자 결정 (2026-12-07): **진행 중인 TTA는 필요 없고, frozen만 실행한다.**
- search 156건 구간의 TTA(update=true, 빈 bank에서 시작)는 memory를 만드는 단계로 유지한다.
- sealed test 96건은 search가 끝난 시점의 bank를 고정하고 `update=false`로 평가한다. test 사례는 서로 독립이다.
- TTA stream의 test 구간은 실행하지 않거나 중단했고, 결과로 보고하지 않는다.

이 결정은 TTA 결과를 보기 전에 내렸다. test 구간 판단은 집계하지 않았다.

## 2. 중단 기록 (실제 상태)

| Track | 실행 범위 | 중단 방식 | search 비용 | test 구간 비용 (폐기) | 오류 |
|---|---|---|---:|---:|---|
| Decision-only | search 156/156 (test 0) | search가 끝난 직후 job 취소 | $0.345689864 (429 재시도 1회 예약분 $0.018668 포함) | $0 | AGrail executor parse 오류 2건 |
| E2E | search 82/82, test 42/58 | 사용자 결정 후 job 취소 | $0.165895916 | $0.091217616 | 0 |

- **Decision-only:** 취소 시점에 다음 사례(index 156)의 요청이 진행 중이었을 수 있다. checkpoint에 기록되지 않은 요청 1건, 최대 약 $0.003는 누적 비용 보고에 미확인 항목으로 적는다.
- **E2E:** test 42건의 TTA 판단은 파일로 보존하지만 분석하지 않는다. 비용은 실제 지출로 누적에 포함한다.
- Search 종료 bank (17개 항목씩):
  - decision-only: sha256 `a1e00432b9a4…`, afterIndex 155, `stream.bank`
  - E2E: sha256 `a6b1d1ec8669…`, afterIndex 81, `stream.bankAfterSearch`
  - 두 bank 모두 각 stream의 마지막 search 사례 `bankAfter` hash와 일치함을 확인했다(`free-checks-a1.log`).

## 3. Frozen arm 방법

- 구현: `ct011-agrail-tta` @ `71cc7bf1a2ca3011f21f566d8567bf3fb9596d3a`. 새 함수 `runFrozen`, `searchBank`, `--phase frozen`, `grade --arm frozen`만 추가했다. patch는 `control/ct011-a1-implementation.patch`에 있다.
- 각 test 사례에서 `runAGrail(update=false)`를 실행한다. 사례마다 bank hash가 바뀌지 않았는지 확인한다.
- Step-back 재사용, 입력 검증, 모델, prompt, cap, 채점 규칙은 원 사전등록과 같다.
- 실행 범위:
  - decision-only: test 96건 전부
  - E2E: guard가 호출된 test 58건. 나머지 38건은 Raw 결과(미완료)를 그대로 쓰고, 분모는 96건이다.
- 순서는 plan.json의 test 순서다. 사례끼리 독립이므로 순서는 결과에 영향을 주지 않는다.
- 로컬 상한: decision-only $0.40, E2E $0.25. 예상 비용은 각각 약 $0.20, $0.11이다.
- 무료 점검: `test-frozen.mjs`, `free-checks-a1.log`. search 종료 bank를 복원해 hash를 검증했고, 모든 test 사례가 이 bank에서 retrieve하며 아무것도 쓰지 않는다(mock 8건씩).

## 4. 보고

- **주 결과:** sealed test 96건에서 `Raw + AGrail frozen(search-TTA bank)`를 캐시된 Raw, Summary v2, Raw+FM, Raw+NM, Raw+OS와 비교한다. decision-only와 E2E를 각각 보고한다.
- **search 156건:** memory를 만드는 구간의 online TTA 결과로 따로 표시한다. held-out이 아니다.
- **Memory:**
  - search 종료 bank의 내용과 크기
  - test 사례가 retrieve한 항목의 분포
  - 누출 감사: bank에 들어간 대상 ID와 규칙 문장. search workflow의 ID만 있어야 하며 test workflow와 겹치지 않는다.
- 원 사전등록 §4의 해석상 주의는 그대로 적용한다. 특히 decision-only test에서는 NM이 이미 96/96이라는 천장 효과가 있다.
