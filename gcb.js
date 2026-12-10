#!/usr/bin/env node

const { writeFileSync } = require("fs");
const { homedir } = require("os");
const { promisify, styleText } = require("util");
const execFile = promisify(require("child_process").execFile);
const inquirer = require("inquirer");

process.on("SIGINT", () => {
  console.log("\nGracefully shutting down from SIGINT (Ctrl-C)");
  process.exit();
});

async function assertGitRepository() {
  try {
    await execFile("git", ["rev-parse", "--is-inside-work-tree"]);
  } catch {
    throw new Error("Is git installed and are you in a git repository?\n" + "^".repeat(50));
  }
}

async function getBranches() {
  const { stdout } = await execFile("git", [
    "branch",
    "--format=%(refname:short)\t%(HEAD)\t%(worktreepath)",
  ]);
  return stdout.trim().split("\n").map((line) => {
    const [name, head, worktree] = line.split("\t");
    return { name, isCurrent: head === "*", worktree };
  });
}

// inquirer 8 skips disabled choices but does not gray them out, so dim them here.
function disabledChoice(name, reason) {
  return { name: styleText("dim", name), disabled: styleText("dim", reason) };
}

function shortPath(path) {
  const home = homedir();
  return path.startsWith(home) ? "~" + path.slice(home.length) : path;
}

// The current branch also has a worktree path (its own folder), so check it first.
// A branch checked out in another worktree can't be checked out here, so picking it
// goes to that worktree instead.
function toChoice(branch) {
  if (branch.isCurrent) return disabledChoice(branch.name, "current");
  if (branch.worktree) {
    return {
      name: `${branch.name} ${styleText("dim", `(worktree: ${shortPath(branch.worktree)})`)}`,
      value: { worktree: branch.worktree },
    };
  }
  return { name: branch.name, value: { branch: branch.name } };
}

// Readline waits about 500 ms after ESC to tell it apart from arrow keys,
// so the exit comes with a short delay.
function exitOnEscape(prompt) {
  prompt.ui.rl.input.on("keypress", (_, key) => {
    if (key?.name !== "escape") return;
    prompt.ui.close();
    console.log("");
    process.exit();
  });
}

async function askBranch(branches) {
  const prompt = inquirer.prompt([
    {
      type: "list",
      name: "branch",
      message: "which branch do you want to checkout",
      choices: branches.map(toChoice),
      // The paginator counts wrapped lines, and the default 7 cuts long worktree
      // paths in half. Use the terminal height instead.
      pageSize: Math.max(7, (process.stdout.rows || 24) - 2),
    },
  ]);
  exitOnEscape(prompt);
  const { branch } = await prompt;
  return branch;
}

// A child process can't change the shell's directory. The gcb shell function
// passes a file in GCB_CD_FILE, reads the path written there and runs cd.
function goToWorktree(path) {
  if (process.env.GCB_CD_FILE) {
    writeFileSync(process.env.GCB_CD_FILE, path);
    console.log("Going to worktree", shortPath(path));
  } else {
    console.log(`Branch is in another worktree: cd ${path}`);
  }
}

async function main() {
  await assertGitRepository();
  const choice = await askBranch(await getBranches());
  if (choice.worktree) return goToWorktree(choice.worktree);
  await execFile("git", ["checkout", choice.branch]);
  console.log("Successful - you are on", choice.branch);
}

main().catch((error) => console.error(error.stderr || error.message));
