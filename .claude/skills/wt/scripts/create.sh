#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ] || [ $# -gt 2 ]; then
  echo "usage: $0 <branch> [<base>]" >&2
  exit 2
fi

branch=$1
root=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")
dir="$root/.claude/worktrees/${branch//\//-}"

if [ -e "$dir" ]; then
  echo "$dir already exists; another branch may map to the same directory name" >&2
  exit 1
fi

if git show-ref --verify -q "refs/heads/$branch"; then
  if [ $# -eq 2 ]; then
    echo "branch $branch already exists; <base> is only for a new branch" >&2
    exit 1
  fi
  git worktree add -q "$dir" "$branch"
elif [ $# -eq 1 ] && git ls-remote --exit-code -q origin "refs/heads/$branch" >/dev/null; then
  git fetch -q origin "$branch"
  git worktree add -q --no-track -b "$branch" "$dir" "origin/$branch"
else
  base=${2:-origin/master}
  if [[ $base == origin/* ]]; then
    git fetch -q origin "${base#origin/}"
  fi
  git worktree add -q --no-track -b "$branch" "$dir" "$base"
fi

(cd "$dir" && npm ci --no-audit --no-fund >&2)

echo "$dir"
