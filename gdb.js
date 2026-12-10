#!/usr/bin/env node

const { promisify, styleText } = require("util");
const execFile = promisify(require("child_process").execFile);
const inquirer = require("inquirer");

const CANCEL = "-cancel-";
const PROTECTED_BRANCHES = ["main", "master"];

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
  if (PROTECTED_BRANCHES.includes(branch.name)) return disabledChoice(branch.name, "protected");
  if (branch.worktree) return disabledChoice(branch.name, `worktree: ${branch.worktree}`);
  return { name: branch.name, value: branch.name };
}

async function askBranches(branches) {
  const { branches: selected } = await inquirer.prompt([
    {
      type: "checkbox",
      name: "branches",
      message: "which branches do you want to delete?",
      choices: [...branches.map(toChoice), CANCEL, new inquirer.Separator()],
    },
  ]);
  return selected;
}

async function confirmDelete(branches) {
  const message =
    branches.length === 1
      ? `Are you sure that you want to delete this branch? [${branches[0]}]`
      : `Are you sure that you want to delete these branches? [${branches.join(", ")}]`;
  const { accepted } = await inquirer.prompt([{ type: "confirm", name: "accepted", message }]);
  return accepted;
}

async function deleteBranch(branch) {
  try {
    const { stdout } = await execFile("git", ["branch", "-D", branch]);
    console.log("Successful:", stdout.trim());
  } catch (error) {
    console.error(error.stderr || error.message);
  }
}

async function main() {
  await assertGitRepository();
  const branches = await askBranches(await getBranches());
  if (branches.length === 0 || branches.includes(CANCEL)) return;
  if (!(await confirmDelete(branches))) return;
  for (const branch of branches) await deleteBranch(branch);
}

main().catch((error) => console.error(error.stderr || error.message));
