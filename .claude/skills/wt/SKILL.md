---
name: wt
description: Create a git worktree under .claude/worktrees/ with dependencies installed, and remove it when the work is done. Use before starting any task that changes code or other files in this repository.
---

コードやファイルを変更する作業は、リポジトリのルート (main worktree) ではなく、作業ごとに作った worktree の中で行う。複数の作業を並行しても、互いのブランチや未コミットの変更を壊さないようにするため。

カレントディレクトリが既に `.claude/worktrees/` 配下の、この作業のために作った worktree なら、新しく作らずにそのまま使う。

## 作成

ブランチ名を決めて、main worktree か既存の worktree のルートで次を実行する。どちらで実行しても、作成先は main worktree の下になる。

```console
$ .claude/skills/wt/scripts/create.sh <branch> [<base>]
```

起点は次の順で決まる。

1. `<branch>` がローカルにあれば、そのブランチを checkout する。このとき `<base>` を渡すとエラーで止まる
2. `<base>` を渡さず、`<branch>` が origin にだけあれば、fetch してその先端から同名のローカルブランチを作る。作成済みの PR に続けて push するときはこの経路になる
3. それ以外は `<base>` (省略時は `origin/master`) から `<branch>` を作る。`<base>` が `origin/<name>` なら先に `<name>` を fetch する。`<base>` にはローカルブランチ名か `origin/<name>` を渡す。`origin/master~1` のような式は fetch に失敗する

作成先は `.claude/worktrees/<branch の / を - に置き換えた名前>`。既に存在するとエラーで止まる (`feat/x` と `feat-x` は同じディレクトリになる)。作成後に worktree の中で `npm ci` を実行し、標準出力の最後の行に worktree の絶対パスを出す。`npm ci` が失敗したときは worktree が残るので、原因を直してから worktree の中で `npm ci` をやり直す。

## 作業中

- Bash のカレントディレクトリは呼び出しをまたいで残るとは限らない。コマンドは `cd <worktree> && ...` の形で実行し、ファイルは worktree 内の絶対パスで読み書きする。main worktree のファイルは編集しない
- CLAUDE.md の format・lint・typecheck・test も worktree の中で実行する
- `npm run dev` は使用中のポートを避けて起動するので、複数の worktree で同時に起動できる。どのポートで起動したかは出力で確かめる
- worktree には git の管理下にあるファイルと `npm ci` が入れる依存しか無い。`tmp/` のように gitignore されたファイルが要る作業では、main worktree から必要なものをコピーする
- 作成時に upstream を設定していないので、push は `git push origin <branch>` のようにブランチ名を明示する

## 削除

PR がマージされた、または作業を取りやめたら、main worktree から worktree とブランチを消す。

```console
$ git worktree remove .claude/worktrees/<name>
$ git branch -D <branch>
```

`git worktree remove` は未コミットの変更があると止まる。その変更が要らないことを確かめてから `--force` を付ける。
