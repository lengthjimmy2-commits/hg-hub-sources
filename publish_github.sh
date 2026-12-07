#!/usr/bin/env bash
# 把 ~/hghub-plugin-repo 推上 GitHub 並（可選）加入 HGhub 訂閱。
# 兩種憑證路徑，有邊種行邊種：
#   1) PAT：~/.hermes/secrets/github_token（classic token，scope: repo）→ 自動開 public repo + push
#   2) SSH：如果目標 repo 已存在且 ~/.ssh/github_ogden 有寫入權 → 直接 push
set -u
REPO_NAME="${REPO_NAME:-hg-hub-sources}"
DIR="$HOME/hghub-plugin-repo"
TOKEN_FILE="$HOME/.hermes/secrets/github_token"
KEY="$HOME/.ssh/github_oden_placeholder"   # 由呼叫者用 GIT_SSH_COMMAND 指定，實際 key 見下面
cd "$DIR" || { echo "✗ 找唔到 $DIR"; exit 1; }

git config user.name >/dev/null 2>&1 || git config user.name "Hermes"
git config user.email >/dev/null 2>&1 || git config user.email "hermes@local"

if [ -s "$TOKEN_FILE" ]; then
  TOKEN="$(tr -d ' \r\n' < "$TOKEN_FILE")"
  LOGIN="$(curl -s -H "Authorization: Bearer $TOKEN" -H 'Accept: application/vnd.github+json' \
            https://api.github.com/user | python3 -c 'import json,sys; print(json.load(sys.stdin).get("login",""))')"
  if [ -z "$LOGIN" ]; then echo "✗ token 無效（/user 拿唔到 login）"; exit 2; fi
  echo "✓ 以 $LOGIN 身份發佈"
  code="$(curl -s -o /tmp/mk.json -w '%{http_code}' -X POST \
      -H "Authorization: Bearer $TOKEN" -H 'Accept: application/vnd.github+json' \
      https://api.github.com/user/repos \
      -d "{\"name\":\"$REPO_NAME\",\"private\":false,\"description\":\"HGhub Web HPP 1.0 自製播放源（粵語港劇為主）\",\"has_issues\":true,\"has_wiki\":false}")"
  echo "  建立 repo HTTP $code：$(python3 -c 'import json;d=json.load(open("/tmp/mk.json"));print(d.get("full_name") or d.get("message"))' 2>/dev/null)"
  [ "$code" = "201" ] || [ "$code" = "422" ] || { echo "✗ 建立 repo 失敗"; exit 3; }
  git remote remove origin 2>/dev/null
  git remote add origin "https://github.com/$LOGIN/$REPO_NAME.git"
  git -c "url.https://x-access-token:$TOKEN@github.com/.insteadOf=https://github.com/" push -u origin HEAD:main 2>&1 | tail -3
  git symbolic-ref refs/remotes/origin/HEAD >/dev/null 2>&1 || true
  echo "✓ raw manifest：https://raw.githubusercontent.com/$LOGIN/$REPO_NAME/main/manifest/manifest.json"
  echo "$LOGIN/$REPO_NAME" > /tmp/published_repo.txt
else
  REPO="${1:-}"
  if [ -z "$REPO" ]; then echo "✗ 冇 PAT（$TOKEN_FILE），亦冇指定已存在的 repo：$0 <owner/repo>"; exit 4; fi
  git remote remove origin 2>/dev/null
  git remote add origin "git@github.com:$REPO.git"
  echo "→ 用 SSH key 推去 $REPO"
  GIT_SSH_COMMAND="ssh -i $HOME/.ssh/github_ogden -o StrictHostKeyChecking=no" git push -u origin HEAD:main 2>&1 | tail -3 || {
    echo "✗ SSH 推送失敗（deploy key 可能只綁其他 repo）"; exit 5; }
  echo "✓ raw manifest：https://raw.githubusercontent.com/$REPO/main/manifest/manifest.json"
  echo "$REPO" > /tmp/published_repo.txt
fi
