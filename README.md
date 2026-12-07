# Changelist

A PyCharm-style changes view for VS Code's Source Control. It lists only the repositories that have changes, each with its branch, a count of what changed and its files, so a workspace with many repositories stays short.

![The Changelist view with two repositories: api on branch feature/auth with staged changes and changes, and web-app on main with changes](images/changelist.png)

## Features

- **Only what changed.** Repositories without changes are left out, and a repository shows up as soon as you change something in it. When nothing has changed anywhere, the view says so.
- **Grouped like the built-in view.** Each repository's files are grouped into Merge Changes, Staged Changes, Changes and Untracked Changes, with the number of files in each group. Staged Changes is green, so it's clear which one you're looking at.
- **Changelists, like in PyCharm.** Split a repository's changes into named lists, like _Feature X_ or _Don't commit_. Right-click a repository or a group for _New Changelist..._, and a file, folder or group for _Move to Changelist..._. Untracked files can go in a list too. Each list has its own _Commit_ button, which commits its files and nothing else, and offers to unstage the files from other lists first. The repository's own _Commit_ and _Stage All Changes_ leave the lists alone, so a _Don't commit_ list stays out of your commits. The lists are saved for the workspace on your machine. Git and the built-in Source Control view don't know about them, so a commit from there takes whatever is staged.
- **Active list, descriptions and dragging.** Right-click a list for _Set as Active Changelist_, and the files you change from then on go to it, new untracked files too. Its name turns bold, and so does the name of Changes when no list is active. Right-click Changes for the same, to go back to no active list. The status bar shows the active list of the repository you're editing in, and clicking it picks another one, or makes a new one. _Edit Description..._ gives a list a description, which shows after its name and is the message its _Commit_ suggests. Drag files and folders onto a list to move them there, onto Changes or Untracked Changes to take it out of its list, or onto Staged Changes to stage it, and back again to unstage it. Turn on `changelist.deleteChangelistsAfterCommit` to delete a list once its _Commit_ has committed all its files.
- **Parts of a file in different lists.** Like PyCharm's partial changelists, a file's changes can be in different lists, one block of changed lines each. Right-click a changed line, or select several, for _Move Change to Changelist..._, which is also in the toolbar of the gutter's change peek. Changes you make go to the active list, or to Changes when no list is active, also in a file that's in another list, and an edit inside or right next to a change stays with it. A split file shows in each of its lists with a split mark, and clicking it there shows only that list's changes. Stage, discard, move, drag and commit from a list act on its part of the file only, so a list's _Commit_ commits its changes and leaves the rest of the file uncommitted. A list keeps its staged files and parts, with a green check, and offers _Unstage_ for them. Turn it off with `changelist.partialChangelists`.
- **The repository at a glance.** Each repository's row has its name in bold, how many files were added, modified, deleted or have conflicts, in Git's colors, and its branch. Click the branch to switch to another one.
- **Worktrees and submodules.** A worktree gets the worktree icon and is listed right below the repository it belongs to, and its tooltip says which one. In the Repositories panel, it's indented, with `wt:` before its name, and a click on the repository's row folds its worktrees away. A submodule gets the submodule icon, like in the built-in view.
- **Repositories inside another one.** For a multi-repo, with its parts cloned into the main repository's folder, turn on `changelist.nestRepositories`. The Repositories panel then lists each repository under the open repository whose folder it's in, and a submodule under its superproject, with that one's name in its tooltip. A repository's worktrees come first, with `wt:` before their names, and then the repositories inside it, each with its own worktrees one level further in. A worktree is always under the repository it belongs to, also when its folder is inside another repository's, like in `.claude/worktrees/`. A folded repository says how many worktrees and repositories are under it. The changes stay a flat list, in the same order.
- **In the order you want.** Repositories are listed in the order of your `.code-workspace` file's folders, and by name within the same folder. A repository that is a workspace folder of its own goes by that folder, also when it's inside another folder. Reorder the folders, and the view follows. Or drag repositories into any order in the Repositories panel, with their worktrees, and with `changelist.nestRepositories` with the repositories under them, among the ones under the same repository, or move the selected one with `Alt+Up` and `Alt+Down`. The changes follow that order too, and it's saved for the workspace. _Reset Repository Order_ in the panel's `...` menu goes back to the folders' order.
- **Commit and stage from the row.** Hover over a repository for _Commit_ and _Stage All Changes_. _Commit_ asks for a message, shared with the built-in message box, and offers to stage everything that isn't in a changelist first when nothing is staged. Right-click a repository or a list for _Commit (Amend)_, which adds what's staged, or the list's files, to the last commit and suggests its message, and asks first when that commit is pushed already. With nothing staged, it changes only the message. _Commit & Push_ pushes after the commit, and offers to publish a branch that isn't on a remote yet.
- **Every repository's sync status.** The _Repositories_ button in the view's title bar swaps the changes for every repository, also the ones without changes, with its branch and how many commits it has to pull and push. Push, pull, sync or publish a branch with its button, or click the branch to switch to another one. The arrow in the title bar, or `Escape`, takes you back to the changes. Repositories with commits to push or pull have their name in bold, and the button gets a dot and the view says how many. A `*` after the name means uncommitted changes. Right-click a repository to fetch it, open it in a new window, reveal it or copy its path.
- **Fetch, pull or switch them all.** The Repositories panel's title bar has _Fetch All_, _Pull All_ and _Checkout Default Branch_. _Pull All_ pulls every repository with commits to pull. _Checkout Default Branch_ asks first, then switches every repository to its default branch: the one its remote's `HEAD` points to, or else `main` or `master`. It skips worktrees and repositories with uncommitted changes. The branch's tooltip says which branch is the default.
- **Progress on every row.** While _Fetch All_, _Pull All_, _Checkout Default Branch_ or a row's own button runs, a progress bar shows at the top of the view, and each repository's row gets a spinner. It then gets a check mark, an error with Git's message in its tooltip, or the reason it was skipped. How far behind a branch is comes from Git's last fetch, so the panel offers to turn on `git.autofetch` until it's on.
- **Files like in the Explorer.** Files get your file icon theme's icons, their name in their Git color, the status letter, and a line through deleted files. Click a file to see its changes, or a file with conflicts to open it in the merge editor when `git.mergeEditor` is on, like the built-in view. Hover over it to open the file, stage or unstage it, or discard its changes. In the diff, VS Code's own _Stage Block_ and _Stage Selection_ in the gutter between the two sides stage parts of a file.
- **Discard what you don't want.** _Discard All Changes_ on the Changes and Untracked Changes groups, and on their folders, asks before it discards anything. Untracked files are deleted, and the question says so. Or right-click untracked files and folders for _Add to .gitignore_, which adds them to the end of the repository's `.gitignore`, each on a line that matches only itself, and shows it.
- **List or tree.** Show each group as a flat list with the folder next to each file, or as a folder tree where folders with a single folder inside are joined, like `src/app`. Switch with the button in the view's title bar.
- **Right-click menus.** Every row has its actions in a right-click menu too, also from the keyboard with `Shift+F10`.
- **Several rows at once.** `Ctrl`+click (`Cmd`+click on macOS) adds a row to the selection or takes it out, and `Shift`+click selects the rows in between. A right-click menu or a hover button on a selected row acts on all of them: stage, unstage or discard them, with one question for all of them, or move them to a list. Drag one of them to drag them all. Opening several files opens each in its own tab.
- **Keyboard friendly.** The view is a single Tab stop. Move with the arrow keys, `Home` and `End`; `Left` and `Right` also collapse and expand; `Shift` with the arrow keys, `Home` and `End` selects the rows in between, and `Escape` keeps only the focused row selected; `Enter` or `Space` opens a file, or every selected file, toggles a group, or runs a repository's button in the Repositories panel, and `Alt+Up` and `Alt+Down` move a repository there.
- **Fits in.** Collapse or expand everything from the title bar, and collapsed rows are remembered while the view is hidden. The view uses your color theme, follows `scm.alwaysShowActions` to always show the row buttons, and shows tooltips after `workbench.hover.delay`, like the rest of VS Code.

## Install

- **VS Code:** search for **Changelist** in the Extensions view, or install it from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=mackans95.source-control-changelist).
- **VSCodium, Cursor, Windsurf and other editors that use Open VSX:** search for **Changelist** in the Extensions view, or install it from [Open VSX](https://open-vsx.org/extension/mackans95/source-control-changelist).
- **From a file:** download the `.vsix` from a [GitHub release](https://github.com/mackans95/source-control-changelist/releases) and run `code --install-extension source-control-changelist-<version>.vsix`.

## Usage

Open a folder or workspace with one or more Git repositories, and open the **Source Control** view. **Changelist** is a section there, below the built-in **Changes**. You can drag it elsewhere, or collapse the built-in section if you only want this one.

## Settings

| Setting                                   | Default | Description                                                                                                                                                |
| ----------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `changelist.viewMode`                     | `list`  | How each group shows its files: `list` as a flat list, with the folder next to each file, or `tree` as a folder tree.                                      |
| `changelist.deleteChangelistsAfterCommit` | `false` | Deletes a changelist once its _Commit_ has committed all of its files. Lists that are emptied any other way stay.                                          |
| `changelist.partialChangelists`           | `true`  | Lets a file's changes be in different changelists. Turning it off puts each file's changes back in the file's own list.                                    |
| `changelist.nestRepositories`             | `false` | Lists a repository that's inside another open repository's folder under that one in the Repositories panel, like the parts of a multi-repo or a submodule. |

These VS Code settings change the view too:

| Setting                 | What it does here                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `git.autofetch`         | Fetches every repository in the background, so the Repositories panel knows what there is to pull. The panel has a link that turns it on. |
| `scm.alwaysShowActions` | Shows the buttons on every row all the time, instead of only on the row under the mouse.                                                  |
| `workbench.hover.delay` | How long the mouse rests on a row or button before its tooltip shows.                                                                     |
| `workbench.iconTheme`   | The icons of files and folders.                                                                                                           |

## Requirements

VS Code 1.82 or later, with the built-in Git extension turned on (`git.enabled`). Like Git, the view doesn't run in Restricted Mode or in virtual workspaces.

## Known limitations

- VS Code doesn't share file icon themes with extensions, so the view reads the theme itself and matches files by name. A file whose language VS Code only recognizes from its contents, like a script with a `#!` line, gets the theme's default file icon, and only `*.ext` and plain file names in `files.associations` are used.
- Typing to filter, like in VS Code's own trees, isn't there yet.
- Tooltips stay inside the view, so long paths wrap onto several lines.
- A change is a block of changed lines as Git's diff has it, so lines next to each other move together. Only modified files can be split; new, deleted and renamed files move whole.
- The diff editor's gutter menu isn't open to extensions yet, so a change moves from the editor's right-click menu or the gutter's change peek.
- After turning `git.enabled` on, reload the window to see your changes.

## Development

```sh
npm install
npm run watch
```

Press `F5` in VS Code to start an Extension Development Host, and open a folder that contains several Git repositories in that window. `npm run build` builds once; `npm test` runs the tests, `npm run test:integration` runs the integration tests in a VS Code window, and `npm run typecheck`, `npm run lint` and `npm run format:check` run the checks.
