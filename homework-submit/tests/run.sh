#!/usr/bin/env bash
# 作業繳交：一鍵自動測試（資料全部是假的，不會連到 Google 或 LINE）
#   1. 後端：在 Node 裡用模擬的 Google 服務，把同一個 Apps Script 專案的三個檔案一起執行
#      （exam-papers/apps-script/Code.gs、Notify.gs 與 apps-script/Homework.gs）
#   2. 網頁：用 Playwright 開瀏覽器實際操作（本機 8811、8812、8813 三個連接埠，跑完自動關閉）
# 需要：Node 18 以上、Playwright（含 Chromium）。無障礙檢查用 exam-papers/tests 裡的 axe-core（cd exam-papers/tests && npm i axe-core --no-save）。
set -euo pipefail
cd "$(dirname "$0")/.."
for port in 8811 8812 8813; do
  if (exec 3<>/dev/tcp/127.0.0.1/$port) 2>/dev/null; then echo "連接埠 $port 已被使用，請先關閉佔用的程式再測試"; exit 1; fi
done
if [ -z "${NODE_PATH:-}" ] && command -v npm >/dev/null 2>&1; then export NODE_PATH="$(npm root -g)"; fi
node tests/backend.test.js
node tests/test.js
