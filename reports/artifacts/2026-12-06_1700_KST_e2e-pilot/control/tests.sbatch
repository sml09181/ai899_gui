#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct008-tests
#SBATCH --cpus-per-task=2
#SBATCH --mem=4G
#SBATCH --time=00:20:00
#SBATCH --output=ai899/control/ct008/tests-%j.log
# Free: CT-008 targeted tests + full existing suite + FV/embedder smoke. No model calls.
set -uo pipefail
test -n "${SLURM_JOB_ID:-}"
source ai899/control/runtime.sh
unset OPENROUTER_API_KEY
cd ai899/baselines
echo "host=$(hostname) node=$(node --version) head=$(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l)"
node --test test/ct008.test.mjs; echo "ct008_tests_exit=$?"
if [ "${1:-}" = all ]; then
  node --test test/*.test.mjs; echo "all_node_tests_exit=$?"
  python3 -I guard/test_fv.py; echo "fv_tests_exit=$?"
  node --input-type=module -e '
import { startEmbedder } from "./guard/embedder.mjs";
const e = await startEmbedder(); console.log(JSON.stringify(e.info)); e.close();'; echo "embed_exit=$?"
fi
