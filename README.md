# git-delete-branches / git-checkout-branches

Small interactive git helpers for the terminal. Instead of typing or copying branch names, you pick them from a list.

| Command | What it does |
| --- | --- |
| `gcb` | Pick a local branch and check it out. |
| `go` | Same as `gcb`. `go <branch>` checks out that branch directly. |
| `gdb` | Pick one or more local branches and delete them. |
| `tag` | Create a deploy tag for the current branch and push it. |

`gcb` and `go` know about git worktrees: a branch that is checked out in another worktree can't be checked out here, so picking it takes you to that worktree's folder instead.

## Requirements

- zsh (`git-tools.zsh` does not work in bash)
- Node 20.12 or newer (`util.styleText`)
- git 2.23 or newer (`%(worktreepath)`)
- macOS or Linux

## Install

```zsh
git clone https://github.com/matiasfacio/git-delete-branches-git-checkout-branches.git
cd git-delete-branches-git-checkout-branches
yarn install
```

Add this line to `~/.zshrc`, with the path where you cloned the repo:

```zsh
source ~/path/to/git-delete-branches-git-checkout-branches/git-tools.zsh
```

Run `source ~/.zshrc` (or open a new terminal) and check with `type gcb`: it should say "shell function from .../git-tools.zsh".

The commands are shell functions, not aliases to the scripts, because a script runs in its own process and can't change the directory of your shell. `gcb.js` writes the worktree path to a temporary file, and the `gcb` function reads it and runs `cd`.

### Updating from the old aliases

Older setups had aliases in `~/.zshrc` instead, for example:

```zsh
alias gcb="node ~/path/to/gcb.js"
alias gdb="node ~/path/to/gdb.js"
alias go="~/path/to/go.sh"
alias tag="node ~/path/to/tag.js"
```

After `git pull`:

1. Run `yarn install`.
2. Remove those aliases from `~/.zshrc` (and delete `go.sh` if you have one).
3. Add the `source .../git-tools.zsh` line from [Install](#install), with the path of the repo on that computer.
4. Run `source ~/.zshrc` in every open terminal, or open new ones.
5. Check with `type gcb`: it should say "shell function from .../git-tools.zsh".

Until you do this, the old aliases keep working, but picking a branch that is checked out in another worktree only prints `cd <path>` instead of going there.

## Commands

### gcb: checkout a branch

Shows all local branches. Move with the arrow keys and press Enter to check one out. Esc or Ctrl-C exits without changes.

- The current branch is grayed out and can't be picked.
- A branch checked out in another worktree shows its path, for example `master (worktree: ~/projects/app)`. Picking it takes you to that folder.

### go: checkout a branch, with or without the list

- `go` opens the same list as `gcb`.
- `go <branch>` goes to the branch's worktree if it has one, otherwise runs `git checkout <branch>`.

### gdb: delete branches

Shows all local branches with checkboxes. Select with Space, confirm with Enter, then answer the "Are you sure" question.

- `main` and `master`, the current branch and branches checked out in a worktree are grayed out and can't be selected.
- Branches are deleted with `git branch -D`, so **unmerged work is deleted too**. Only local branches are deleted, never the remote ones.
- Select `-cancel-` (or nothing) to exit without deleting.

### tag: create a deploy tag

1. Choose the environment: `dev` or `stage`.
2. It lists the existing tags for the current branch and suggests the next number.
3. Accept or change the number. The tag is `<environment>_<branch>_<number>`, for example `stage_feature-login_3`.
4. Confirm, and the tag is created and pushed to `origin`. If you don't confirm, you can type a custom tag name instead (leave it empty to cancel).
