// The Repositories panel with changelist.nestRepositories, and the order of the panel and the changes,
// with the Git extension's own repositories. The tests read the update the view's page was last sent,
// and drag a repository with a message as if the page had sent it.
import * as assert from 'node:assert/strict'
import * as path from 'node:path'
import * as vscode from 'vscode'
import { addWorkspaceFolders, repository, run, scenario, waitForAsync } from './harness.ts'
import type { TestRepository } from './harness.ts'
import type { ExtensionMessage, SyncRepositoryItem, WebviewMessage } from '#types/shared.ts'

// An update the view's page is sent, with every row it draws.
type Update = Extract<ExtensionMessage, { type: 'update' }>

export const repositoryScenarios = [
	scenario(
		"With nestRepositories on, a repository is listed under the one whose folder it's in, after its worktrees",
		() =>
			withNesting(true, async () => {
				const { eco, ecoFix, alpha, alphaFix, tools, zeta } = await multiRepo()

				const rows = await panelRows([eco, ecoFix, alpha, alphaFix, tools, zeta])

				// alphaFix's folder is in eco's, but it's alpha's worktree.
				assert.deepEqual(tree(rows), [
					[id(eco), undefined],
					[id(ecoFix), id(eco)],
					[id(alpha), id(eco)],
					[id(alphaFix), id(alpha)],
					[id(tools), id(alpha)],
					[id(zeta), id(eco)],
				])
				assert.equal(row(rows, alpha).insideOf, path.basename(eco.root))
				assert.equal(row(rows, tools).insideOf, 'alpha')
				assert.equal(row(rows, alphaFix).insideOf, undefined)
			}),
	),
	scenario('With nestRepositories on, the changes follow the same order', () =>
		withNesting(true, async () => {
			const { eco, alpha, zeta } = await multiRepo()

			assert.deepEqual(await changesOrder([eco, alpha, zeta]), [eco, alpha, zeta].map(id))
		}),
	),
	scenario('With nestRepositories off, only worktrees are listed under their repository', () =>
		withNesting(false, async () => {
			const { eco, ecoFix, alpha, alphaFix, tools, zeta } = await multiRepo()

			// They're all in the workspace's one folder, so they're sorted by name, and eco's is `repo…`.
			assert.deepEqual(tree(await panelRows([eco, ecoFix, alpha, alphaFix, tools, zeta])), [
				[id(alpha), undefined],
				[id(alphaFix), id(alpha)],
				[id(eco), undefined],
				[id(ecoFix), id(eco)],
				[id(tools), undefined],
				[id(zeta), undefined],
			])
			assert.deepEqual(await changesOrder([eco, alpha, zeta]), [alpha, eco, zeta].map(id))
		}),
	),
	scenario('With nestRepositories on, a submodule is listed under its superproject', () =>
		withNesting(true, async () => {
			const lib = await repository({ 'lib.ts': 'lib\n' })
			const app = await repository({ 'app.ts': 'app\n' })
			const vendored = await app.addSubmodule(lib, path.join('vendor', 'lib'))

			assert.deepEqual(tree(await panelRows([app, vendored])), [
				[id(app), undefined],
				[id(vendored), id(app)],
			])
		}),
	),
	scenario('Moving a repository keeps it under its repository, with the rows under it', () =>
		withNesting(true, async () => {
			const { eco, ecoFix, alpha, alphaFix, tools, zeta } = await multiRepo()
			const other = await repository({ 'o.ts': 'o\n' })

			await receive({ type: 'moveRepository', repository: id(zeta), target: id(alpha), after: false })
			await receive({ type: 'moveRepository', repository: id(eco), target: id(other), after: true })

			const rows = await panelRows([eco, ecoFix, alpha, alphaFix, tools, zeta, other])
			assert.deepEqual(
				rows.map(r => r.id),
				[other, eco, ecoFix, zeta, alpha, alphaFix, tools].map(id),
			)
		}),
	),
	scenario("Repositories that are workspace folders inside another one's folder follow the folders' order", () =>
		withNesting(false, async () => {
			const eco = await repository({ 'README.md': 'eco\n' })
			const alpha = await repository({ 'a.ts': 'a\n' }, path.join(eco.root, 'alpha'))
			const zeta = await repository({ 'z.ts': 'z\n' }, path.join(eco.root, 'zeta'))
			// Not in their names' order, so the panel shows which one it follows.
			const removeFolders = await addWorkspaceFolders([eco.root, zeta.root, alpha.root])

			try {
				const rows = await panelRows([eco, alpha, zeta])
				assert.deepEqual(
					rows.map(r => r.id),
					[eco, zeta, alpha].map(id),
				)
			} finally {
				await removeFolders()
			}
		}),
	),
]

/**
 * A multi-repo: eco, with alpha and zeta in its folder and tools in alpha's, and a worktree of eco
 * and one of alpha, both in eco's .claude/worktrees/ like Claude Code makes them. eco, alpha and zeta
 * have changes.
 */
async function multiRepo() {
	const eco = await repository({ 'README.md': 'eco\n' })
	const alpha = await repository({ 'a.ts': 'a\n' }, path.join(eco.root, 'alpha'))
	const zeta = await repository({ 'z.ts': 'z\n' }, path.join(eco.root, 'zeta'))
	const tools = await repository({ 't.ts': 't\n' }, path.join(alpha.root, 'tools'))
	const worktrees = path.join(eco.root, '.claude', 'worktrees')
	const ecoFix = await eco.addWorktree(path.join(worktrees, 'eco-fix'))
	const alphaFix = await alpha.addWorktree(path.join(worktrees, 'alpha-fix'))

	eco.write('README.md', 'eco2\n')
	alpha.write('a.ts', 'a2\n')
	zeta.write('z.ts', 'z2\n')
	await Promise.all([eco, alpha, zeta].map(repo => repo.settle()))

	return { eco, ecoFix, alpha, alphaFix, tools, zeta }
}

/** Runs a test with changelist.nestRepositories set, and puts the setting, the panel and the order back after it. */
async function withNesting(value: boolean, test: () => Promise<void>): Promise<void> {
	await setNesting(value)

	try {
		await test()
	} finally {
		await run('hideRepositories')
		await run('resetRepositoryOrder')
		await setNesting(undefined)
	}
}

/** Sets changelist.nestRepositories in the user's settings, or takes it out with undefined. */
function setNesting(value: boolean | undefined): Thenable<void> {
	return vscode.workspace
		.getConfiguration('changelist')
		.update('nestRepositories', value, vscode.ConfigurationTarget.Global)
}

/** These repositories' rows in the Repositories panel, in its order, once it has them all. Other tests' are left out. */
async function panelRows(repositories: readonly TestRepository[]): Promise<SyncRepositoryItem[]> {
	await run('showRepositories')
	const ids = new Set(repositories.map(id))
	const shown = (update: Update) => (update.syncRepositories ?? []).filter(r => ids.has(r.id))
	const update = await sentUpdate(
		`the Repositories panel's rows of ${repositories.length} repositories`,
		u => shown(u).length === ids.size,
	)

	return shown(update)
}

/** The order of these repositories' rows in the changes, once they're all there. Other tests' are left out. */
async function changesOrder(repositories: readonly TestRepository[]): Promise<string[]> {
	await vscode.commands.executeCommand('changelist.view.focus')
	const ids = new Set(repositories.map(id))
	const shown = (update: Update) => update.repositories.map(r => r.id).filter(r => ids.has(r))
	const update = await sentUpdate(
		`the changes of ${repositories.length} repositories`,
		u => shown(u).length === ids.size,
	)

	return shown(update)
}

/** The last update the view's page was sent, once it has what `ready` looks for. */
function sentUpdate(what: string, ready: (update: Update) => boolean): Promise<Update> {
	return waitForAsync(what, async () => {
		const update = await vscode.commands.executeCommand<ExtensionMessage | undefined>('changelist.test.sentUpdate')
		return update?.type === 'update' && ready(update) ? update : undefined
	})
}

/** Handles a message as if the view's page had sent it. */
function receive(message: WebviewMessage): Thenable<unknown> {
	return vscode.commands.executeCommand('changelist.test.receive', message)
}

/** A repository's id in the rows: its root URI. */
function id(repo: TestRepository): string {
	return repo.repository.rootUri.toString()
}

/** Each row's repository, with the one it's listed under. */
function tree(rows: readonly SyncRepositoryItem[]): (string | undefined)[][] {
	return rows.map(r => [r.id, r.parentId])
}

/** A repository's row. */
function row(rows: readonly SyncRepositoryItem[], repo: TestRepository): SyncRepositoryItem {
	const found = rows.find(r => r.id === id(repo))

	if (!found) throw new Error(`No row for ${repo.root}`)

	return found
}
