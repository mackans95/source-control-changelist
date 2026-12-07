// Repositories' names, the repository a worktree belongs to, the one a repository is listed under,
// and the order the view lists them in.
import { realpathSync } from 'fs'
import * as path from 'path'
import type { Repository } from '../types/git.ts'

/**
 * Repositories in the order the user dragged them into, or else in the workspace's folder order and
 * by name. Each repository is followed by its worktrees, and with `nest` by the repositories inside
 * its folder after those, each with its own worktrees and repositories.
 */
export function sortRepositories(
	repositories: readonly Repository[],
	folders: readonly string[] = [],
	order: readonly string[] = [],
	nest = false,
): Repository[] {
	const parents = new Map(repositories.map(r => [r, parentRepository(r, repositories, nest)] as const))
	const byFolder = (a: Repository, b: Repository) => folderIndex(a, folders) - folderIndex(b, folders) || byName(a, b)
	const under = (parent: Repository | undefined) => repositories.filter(r => parents.get(r) === parent)

	// Its worktrees come first, since they're the same repository, and then the repositories inside it.
	const withRowsUnder = (repository: Repository): Repository[] => {
		const below = under(repository)
		const worktrees = below.filter(r => r.kind === 'worktree').sort(byName)
		const nested = applyOrder(below.filter(r => r.kind !== 'worktree').sort(byFolder), order)

		return [repository, ...worktrees, ...nested.flatMap(withRowsUnder)]
	}

	// A worktree whose repository isn't open is sorted like any other repository.
	return applyOrder(under(undefined).sort(byFolder), order).flatMap(withRowsUnder)
}

/** An order of root URIs with `uri` moved right before or after `target`. */
export function moveInOrder(order: readonly string[], uri: string, target: string, after: boolean): string[] {
	const rest = order.filter(o => o !== uri)
	const index = rest.indexOf(target)

	if (uri === target || index === -1) return [...order]

	rest.splice(after ? index + 1 : index, 0, uri)

	return rest
}

/** The repository's folder name, which the view shows as its name. */
export function repositoryName(repository: Repository): string {
	return path.basename(repository.rootUri.fsPath)
}

/** Sorts repositories by their name. */
export function byName(a: Repository, b: Repository): number {
	return repositoryName(a).localeCompare(repositoryName(b))
}

/**
 * The repository a repository is listed under. For a worktree, it's the repository the worktree
 * belongs to, wherever its folder is. With `nest`, for any other repository, it's the closest one
 * whose folder it's inside. Only an open one, and never a worktree.
 */
export function parentRepository(
	repository: Repository,
	repositories: readonly Repository[],
	nest: boolean,
): Repository | undefined {
	// A worktree in another repository's folder, like .claude/worktrees/, is still its own repository's.
	if (repository.kind === 'worktree') return mainRepository(repository, repositories)

	return nest ? enclosingRepository(repository, repositories) : undefined
}

/** For a worktree, the repository it belongs to, when that one is open too. */
export function mainRepository(repository: Repository, repositories: readonly Repository[]): Repository | undefined {
	const mainPath = mainRepositoryPath(repository)

	if (mainPath === undefined) return undefined

	// Git lists worktrees by their real path, but the Git extension keeps a repository's path as it was
	// opened, which can go through a link, like macOS's /var to /private/var.
	const exact = repositories.find(r => r.rootUri.fsPath === mainPath)
	const real = realPath(mainPath)

	return exact ?? repositories.find(r => realPath(r.rootUri.fsPath) === real)
}

/** For a worktree, the folder of the repository it belongs to. */
export function mainRepositoryPath(repository: Repository): string | undefined {
	if (repository.kind !== 'worktree') return undefined

	// Older versions of the Git extension don't list worktrees.
	return repository.state.worktrees?.find(w => w.main)?.path
}

/**
 * The index of the workspace folder the repository is listed by: the folder that is the repository,
 * or else the first folder inside it, or else the closest folder around it. Without any, it's after
 * them all.
 */
export function folderIndex(repository: Repository, folders: readonly string[]): number {
	const root = repository.rootUri.fsPath
	const own = folders.indexOf(root)

	if (own !== -1) return own

	// A folder that's part of the repository, like its src/.
	const inside = folders.findIndex(folder => isInside(folder, root))

	if (inside !== -1) return inside

	// The closest folder around it, which is the longest, since they're all around the same folder. A
	// multi-repo's parts are inside its own folder too, and are listed by their own folders above.
	const around = folders.reduce(
		(closest, folder, index) =>
			isInside(root, folder) && (closest === -1 || folder.length > folders[closest].length) ? index : closest,
		-1,
	)

	return around === -1 ? folders.length : around
}

/** Sorted repositories put in a saved order of root URIs. */
export function applyOrder(sorted: readonly Repository[], order: readonly string[]): Repository[] {
	const ordered = order.flatMap(uri => sorted.filter(r => r.rootUri.toString() === uri))

	// One that isn't in the saved order, like a repository opened since, goes after the one before it in `sorted`.
	sorted.forEach((repo, i) => {
		if (ordered.includes(repo)) return
		const previous = sorted[i - 1]
		ordered.splice(previous ? ordered.indexOf(previous) + 1 : 0, 0, repo)
	})

	return ordered
}

/** The open repository closest around a repository's folder, other than a worktree. */
function enclosingRepository(repository: Repository, repositories: readonly Repository[]): Repository | undefined {
	const root = repository.rootUri.fsPath
	const around = repositories.filter(
		r => r.kind !== 'worktree' && r.rootUri.fsPath !== root && isInside(root, r.rootUri.fsPath),
	)

	// The one with the longest path is the closest, since they're all around the same folder.
	return around.sort((a, b) => b.rootUri.fsPath.length - a.rootUri.fsPath.length)[0]
}

/** A path with its links resolved, or the path itself when it isn't there. */
function realPath(folder: string): string {
	try {
		return realpathSync.native(folder)
	} catch {
		return folder
	}
}

/** Whether a path is a folder or inside it. */
function isInside(child: string, folder: string): boolean {
	return child === folder || child.startsWith(folder.endsWith(path.sep) ? folder : folder + path.sep)
}
