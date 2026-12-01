---
title: Connect your project to GitHub
description: Sync your project's code to a GitHub repository.
---

# Connect your project to GitHub

Connecting to GitHub keeps a copy of your project's code in a repository you own.

## Before you start

You need a GitHub account with permission to create repositories.

## Connect the repository

There are 4 steps:

1. Open your project settings.
2. Select **GitHub**.
3. Choose the account or organization to use.
4. Select **Create repository**.

Your code appears in the new repository within a minute.

## Check the connection

Run this command in a clone of the repository to see the latest commit:

```bash
git log -1 --oneline
```

![The GitHub settings panel with the Create repository button highlighted](github-settings.png)

## Next steps

Read [Branches and pull requests](https://example.com/branches) to learn how changes move between your project and GitHub.
