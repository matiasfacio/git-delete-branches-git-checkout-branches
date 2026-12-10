# Shell commands for the scripts in this repo. Load it from ~/.zshrc:
#   source ~/path/to/git-delete-branches-git-checkout-branches/git-tools.zsh
#
# gcb and go are functions, not scripts: a script runs in a child process and
# can't change the shell's directory, so it can't take you to another worktree.

# Folder of this file, so the repo can live anywhere.
GIT_TOOLS_DIR=${${(%):-%x}:A:h}

# The oh-my-zsh git plugin defines a gcb alias, and an alias wins over a function.
unalias gcb gdb go tag 2>/dev/null

# Pick a branch to checkout. Picking one checked out in another worktree takes
# you to that worktree: gcb.js writes its path to GCB_CD_FILE and this runs cd.
gcb() {
  local cd_file
  # A template with XXXXXX: GNU mktemp (Linux) rejects "mktemp -t gcb".
  cd_file=$(mktemp "${TMPDIR:-/tmp}/gcb.XXXXXX") || return
  GCB_CD_FILE=$cd_file node "$GIT_TOOLS_DIR/gcb.js" "$@"
  local target=$(<"$cd_file")
  rm -f "$cd_file"
  [[ -n $target ]] && cd "$target"
}

# go: same as gcb. go <branch>: cd to the branch's worktree if it has one, else checkout.
go() {
  [[ -z $1 ]] && { gcb; return; }
  local worktree
  worktree=$(git worktree list --porcelain | awk -v ref="branch refs/heads/$1" '
    /^worktree / { path = substr($0, 10) }
    $0 == ref { print path }')
  if [[ -n $worktree && $worktree != $(git rev-parse --show-toplevel) ]]; then
    cd "$worktree"
  else
    git checkout "$1"
  fi
}

gdb() { node "$GIT_TOOLS_DIR/gdb.js" "$@"; }
tag() { node "$GIT_TOOLS_DIR/tag.js" "$@"; }
