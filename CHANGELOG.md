# Changelog

## Unreleased

- **Repositories inside another one, nested.** Turn on `changelist.nestRepositories` to list each repository under the open repository whose folder it's in, in the Repositories panel, like the parts of a multi-repo or a submodule. A repository's worktrees come first, then the repositories inside it, each with its own worktrees. A worktree stays under its own repository, also when its folder is inside another one's. Drag a repository with the rows under it, or among the ones under the same repository. The changes follow the same order without nesting.
- **Fixed:** repositories in workspace folders inside another workspace folder, like a multi-repo's parts, were sorted by name instead of in the `.code-workspace` file's folder order.
- **Fixed:** a worktree wasn't listed under its repository when the repository's folder was opened through a symbolic link, like macOS's `/var`, which links to `/private/var`.

## 0.4.0

- **Select several rows** with `Ctrl`+click (`Cmd`+click on macOS), `Shift`+click, or `Shift` with the arrow keys, `Home` and `End`. A right-click menu or a hover button on a selected row stages, unstages, discards or moves all of them, and dragging one drags them all. _Discard_ asks once for all of them, _Move to Changelist..._ once per repository, and opening several files opens each in its own tab. `Escape` keeps only the focused row selected. The Repositories panel still selects one row at a time.
- **The active changelist in the status bar,** for the repository you're editing in. Click it to pick another list, Changes for none, or a new one. It's hidden in repositories without lists. Changes now turns bold when no list is active, like an active list.
- **Commit (Amend) and Commit & Push** in the right-click menus of repositories and lists. A list's versions commit only the list's files, like its _Commit_. _Commit (Amend)_ suggests the last commit's message and asks first when that commit is pushed already. _Commit & Push_ offers to publish a branch that has no upstream.
- **Add to .gitignore** on untracked files and folders, also several at once.
- **Conflicts open in the merge editor.** Clicking a file in Merge Changes opens the merge editor when `git.mergeEditor` is on, like in the built-in view, instead of the file with its conflict markers.

## 0.3.0

- **Changelists, like in PyCharm.** Named lists of changes in each repository. Move files, folders and groups to a list from the right-click menu, and commit a list on its own with its _Commit_ button. The repository's own _Commit_ and _Stage All Changes_ leave the lists alone, so a list like _Don't commit_ stays out of your commits.
- **An active changelist**, where the files you change from then on go, and a **description** for each list, which its _Commit_ suggests as the message. `changelist.deleteChangelistsAfterCommit` deletes a list once its _Commit_ has emptied it.
- **Partial changelists, like in PyCharm.** A file's changes can be in different lists, one block of changed lines each. _Move Change to Changelist..._ in the editor's right-click menu and the gutter's change peek moves the change at the cursor or in the selection. New changes go to the active list, or to Changes when none is active. A split file shows in each of its lists, with only that list's changes in its diff, and a list's _Commit_, _Stage_, _Discard_ and _Unstage_ act on its part only. Lists keep their staged files. `changelist.partialChangelists` turns it off.
- **Drag files and folders** onto a changelist, out of one onto Changes or Untracked Changes, or onto Staged Changes to stage them and back to unstage them.
- **Pull All and Checkout Default Branch** in the Repositories panel, next to _Fetch All_. _Pull All_ pulls every repository with commits to pull. _Checkout Default Branch_ asks first, then switches every repository to its default branch, and skips worktrees and repositories with uncommitted changes. The branch's tooltip says which branch is the default.
- **Progress on every row.** _Fetch All_, _Pull All_, _Checkout Default Branch_ and the buttons on the Repositories panel's rows show a progress bar, and a spinner on each repository's row. Then the row gets a check mark, an error with Git's message, or the reason it was skipped. The title bar button says what's running.
- **Worktrees fold** under their repository in the Repositories panel when you click the repository's row, and their names start with `wt:`.
- **Sorted like your workspace.** Repositories follow your `.code-workspace` file's folder order, and are sorted by name within the same folder.
- **Drag repositories into your own order** in the Repositories panel, or move one with `Alt+Up` and `Alt+Down`. The changes follow it, and _Reset Repository Order_ in the panel's `...` menu goes back to the workspace's order.
- The Repositories panel offers to turn on `git.autofetch`, so it knows what there is to pull.

## 0.2.0

- **Every repository's sync status.** The _Repositories_ button in the view's title bar shows every repository, also the ones without changes, with its branch and how many commits it has to pull and push, and a button to push, pull, sync or publish it. The button gets a dot when a repository has commits to push or pull, and the repository gets its name in bold. A `*` after the name means uncommitted changes, and the right-click menu fetches a repository, opens it in a new window, reveals it or copies its path.
- **Worktrees** get their own icon and are listed right below the repository they belong to, indented in the Repositories panel, with its name in the tooltip. Submodules get their own icon too.
- **Staged Changes in green**, so it's easier to tell from Changes.

## 0.1.0

First release.

- A **Changelist** section in the Source Control view that lists only the repositories with changes, with their files grouped into Merge Changes, Staged Changes, Changes and Untracked Changes.
- Each repository's row shows its name, how many files were added, modified, deleted or have conflicts, and a button with its branch that switches to another one. Hover over it to commit or stage all changes.
- Files show your file icon theme's icons, their Git color and status letter. Click one to see its changes, or hover over it to open, stage, unstage or discard it.
- _Discard All Changes_ on the Changes and Untracked Changes groups and their folders.
- Files as a flat list or as a folder tree (`changelist.viewMode`), and Collapse All and Expand All in the title bar.
- Right-click menus on every row, also with `Shift+F10`, and keyboard navigation with the arrow keys, `Home`, `End`, `Enter` and `Space`.
- Follows `scm.alwaysShowActions` and `workbench.hover.delay`.
