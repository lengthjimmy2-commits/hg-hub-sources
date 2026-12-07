#!/usr/bin/env bash
# 等 ~/.hermes/secrets/github_token 出現真 token，一有就自動發佈；最多等 60 分鐘。
TOKEN_FILE="$HOME/.hermes/secrets/github_token"
LOG=/tmp/publish_watch.log
: > "$LOG"
echo "[$(date '+%H:%M:%S')] 開始監看 $TOKEN_FILE（每 20 秒檢查一次，最多 60 分鐘）" >> "$LOG"
for i in $(seq 1 180); do
  if [ -s "$TOKEN_FILE" ]; then
    tok="$(tr -d ' \r\n' < "$TOKEN_FILE")"
    case "$tok" in
      ghp_xxx|ghp_xxx*|REAL*|YOUR*|"")
        : ;;   # 仍然係佔位符，繼續等
      ghp_*|github_pat_*)
        login="$(curl -s -m 15 -H "Authorization: Bearer $tok" -H 'Accept: application/vnd.github+json' \
                  https://api.github.com/user | python3 -c 'import json,sys
try: print(json.load(sys.stdin).get("login",""))
except Exception: print("")' 2>/dev/null)"
        if [ -n "$login" ]; then
          echo "[$(date '+%H:%M:%S')] ✓ token 有效（$login），開始發佈" >> "$LOG"
          bash "$HOME/hghub-plugin-repo/publish_github.sh" >> "$LOG" 2>&1
          echo "[$(date '+%H:%M:%S')] 發佈腳本結束，結果見上" >> "$LOG"
          exit 0
        else
          echo "[$(date '+%H:%M:%S')] token 無效（API 拒絕），繼續等" >> "$LOG"
        fi
        ;;
      else)
        echo "[$(date '+%H:%M:%S')] 檔案內容唔似 GitHub token（長度 ${#tok}）" >> "$LOG"
        ;;
    esac
  fi
  sleep 20
done
echo "[$(date '+%H:%M:%S')] 等足 60 分鐘都未見到有效 token，放棄" >> "$LOG"
exit 1
