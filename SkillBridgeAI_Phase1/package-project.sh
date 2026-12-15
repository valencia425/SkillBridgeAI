#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
zip -r SkillBridgeAI_Phase1_Deployable.zip . \
  -x "*/node_modules/*" "*/.venv/*" "*/venv/*" "*/__pycache__/*" "*/.git/*" "*/dist/*" \
     "SkillBridgeAI_Phase1_Deployable.zip" "*.pyc"
echo "Created: $ROOT/SkillBridgeAI_Phase1_Deployable.zip"
