#!/usr/bin/env node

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

// The current branch also has a worktree path (its own folder), so check it first.
function toChoice(branch) {
  if (branch.isCurrent) return disabledChoice(branch.name, "current");
  if (branch.worktree) return disabledChoice(branch.name, `worktree: ${branch.worktree}`);
  return { name: branch.name, value: branch.name };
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
    },
  ]);
  exitOnEscape(prompt);
  const { branch } = await prompt;
  return branch;
}

async function main() {
  await assertGitRepository();
  const branch = await askBranch(await getBranches());
  await execFile("git", ["checkout", branch]);
  console.log("Successful - you are on", branch);
}

main().catch((error) => console.error(error.stderr || error.message));
