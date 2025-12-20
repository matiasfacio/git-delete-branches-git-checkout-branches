#!/usr/bin/env node

const { exec } = require("child_process");
const inquirer = require("inquirer");

process.on('sigint', function() {
    console.log('\nGracefully shutting down from SIGINT (Ctrl-C)');
    process.exit();
})

exec(`ls .git`, (error, stdout, stderr) => {
    if (error || stderr) {
        console.log('Is git installed and are you in a git repository?')
        console.log('^'.repeat(50))
        process.exit();
    }
})

exec("git branch", (error, stdout, stderr) => {
  if (error) {
    console.log('Is git installed and are you in a git repository?')
    console.log('^'.repeat(50))
    console.error(error);
    return;
  }

  if (stderr) {
    console.error("stderr:", stderr);
  }

  const replaceStars = stdout.replace("*", ""); // replace * with an empty string
  const branchesArray = replaceStars.split(" "); // this will finally display /n
  const newBranch = branchesArray.filter((t) => t !== "*" && t !== ""); // here we remove * and ""
  const filteredNewBranch = newBranch.map((value) => {
    return value.replace(/(\n$)/gm, "");
  });

  inquirer
    .prompt([
      {
        type: "list",
        name: "branches",
        message: "which branch do you want to checkout",
        choices: filteredNewBranch,
      },
    ])
    .then((answers) =>
      exec(`git checkout ${answers.branches}`, (error, stdout, stderr) => {
        if (error) {
          console.log("sorry, there was an error");
        }
        if (stderr) {
          console.error(stderr);
        }
        if (stdout.length > 0) {
          console.log("Successful - you are on ", answers.branches);
        }
      })
    );
});
