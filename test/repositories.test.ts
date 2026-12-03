import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { onBranch, repository, submodule, worktree } from './fakes.ts'
import {
	applyOrder,
	byName,
	folderIndex,
	mainRepository,
	mainRepositoryPath,
	moveInOrder,
	parentRepository,
	repositoryName,
	sortRepositories,
} from '#model/repositories.ts'
import type { Repository } from '#types/git.ts'

describe('repositoryName and byName', () => {
	test('names a repository after its folder', () => {
		assert.equal(repositoryName(repository({})), 'repo')
	})
	test('sorts repositories by their name', () => {
		const sorted = [onBranch(undefined, '/b/web'), onBranch(undefined, '/a/api')].sort(byName)
		assert.deepEqual(sorted.map(repositoryName), ['api', 'web'])
	})
})

describe('mainRepositoryPath, folderIndex and sortRepositories', () => {
	test('knows the repository a worktree belongs to', () => {
		assert.equal(mainRepositoryPath(worktree('/code/feature-x', '/code/api')), '/code/api')
		assert.equal(mainRepositoryPath(onBranch(undefined, '/code/api')), undefined)
	})
	test('finds the repository a worktree belongs to when its folder was opened through a link', () => {
		// Git lists the worktree's repository by its real path, like /private/var for macOS's /var.
		const folder = realpathSync(mkdtempSync(join(tmpdir(), 'main-')))
		const link = `${folder}-link`

		try {
			mkdirSync(join(folder, 'api'))
			symlinkSync(folder, link)
			const api = onBranch(undefined, join(link, 'api'))
			const featureX = worktree(join(link, 'feature-x'), join(folder, 'api'))

			assert.equal(mainRepository(featureX, [api, featureX]), api)
		} finally {
			rmSync(link, { force: true })
			rmSync(folder, { recursive: true, force: true })
		}
	})
	test('puts each worktree right after its repository', () => {
		const sorted = sortRepositories([
			onBranch(undefined, '/code/web'),
			worktree('/code/zz-fix', '/code/api'),
			onBranch(undefined, '/code/api'),
			worktree('/code/feature-x', '/code/api'),
		])
		assert.deepEqual(sorted.map(repositoryName), ['api', 'feature-x', 'zz-fix', 'web'])
	})
	test("sorts a worktree by its own name when its repository isn't open", () => {
		const sorted = sortRepositories([onBranch(undefined, '/code/web'), worktree('/code/feature-x', '/code/api')])
		assert.deepEqual(sorted.map(repositoryName), ['feature-x', 'web'])
	})
	test("finds a repository's folder, also when the folder is part of the repository", () => {
		const folders = ['/code/web', '/code/api/src', '/other']
		assert.equal(folderIndex(onBranch(undefined, '/code/web'), folders), 0)
		assert.equal(folderIndex(onBranch(undefined, '/code/api'), folders), 1)
		assert.equal(folderIndex(onBranch(undefined, '/other/tools'), folders), 2)
		assert.equal(folderIndex(onBranch(undefined, '/code/webapp'), folders), 3)
	})
	test("sorts repositories in the workspace's folder order, and by name within a folder", () => {
		const sorted = sortRepositories(
			[
				onBranch(undefined, '/elsewhere/a'),
				onBranch(undefined, '/code/web'),
				onBranch(undefined, '/libs/zod'),
				onBranch(undefined, '/libs/axios'),
				onBranch(undefined, '/code/api'),
			],
			['/code/web', '/libs', '/code/api'],
		)
		assert.deepEqual(sorted.map(repositoryName), ['web', 'axios', 'zod', 'api', 'a'])
	})
	test('keeps a worktree after its repository, wherever its own folder is', () => {
		const sorted = sortRepositories(
			[
				onBranch(undefined, '/code/web'),
				onBranch(undefined, '/code/api'),
				worktree('/code/feature-x', '/code/api'),
			],
			['/code/feature-x', '/code/web', '/code/api'],
		)
		assert.deepEqual(sorted.map(repositoryName), ['web', 'api', 'feature-x'])
	})
	test('takes the folder that is the repository, or else one inside it, or else the closest one around it', () => {
		const folders = ['/eco', '/eco/ada-ui', '/eco/ada-api', '/eco/ada-api/src/gen']
		assert.equal(folderIndex(onBranch(undefined, '/eco'), folders), 0)
		assert.equal(folderIndex(onBranch(undefined, '/eco/ada-api'), folders), 2)
		assert.equal(folderIndex(onBranch(undefined, '/eco/ada-dev'), folders), 0)
		assert.equal(folderIndex(onBranch(undefined, '/eco/ada-ui/libs/x'), folders), 1)
	})
	test("sorts the repositories in a repository's folder in the workspace's folder order", () => {
		const sorted = sortRepositories(
			[onBranch(undefined, '/eco/ada-api'), onBranch(undefined, '/eco/ada-ui'), onBranch(undefined, '/eco')],
			['/eco', '/eco/ada-ui', '/eco/ada-api'],
		)
		assert.deepEqual(sorted.map(repositoryName), ['eco', 'ada-ui', 'ada-api'])
	})
})

describe('applyOrder and moveInOrder', () => {
	const [api, web, docs, tools] = ['/code/api', '/code/web', '/code/docs', '/code/tools'].map(p =>
		onBranch(undefined, p),
	)
	const uriOf = (repository: Repository) => repository.rootUri.toString()

	test('puts repositories in the saved order', () => {
		const ordered = applyOrder([api, docs, web], [web, api, docs].map(uriOf))
		assert.deepEqual(ordered.map(repositoryName), ['web', 'api', 'docs'])
	})
	test("puts a repository that isn't in the saved order after the one it comes after", () => {
		const ordered = applyOrder([api, docs, tools, web], [web, api, tools].map(uriOf))
		assert.deepEqual(ordered.map(repositoryName), ['web', 'api', 'docs', 'tools'])
	})
	test('puts one that comes first first, and leaves out saved ones that are closed', () => {
		const ordered = applyOrder([api, web], ['file:///code/gone', uriOf(web)])
		assert.deepEqual(ordered.map(repositoryName), ['api', 'web'])
	})
	test('keeps the sorted order without a saved one', () => {
		assert.deepEqual(applyOrder([api, web], []).map(repositoryName), ['api', 'web'])
	})
	test('moves a repository before or after another', () => {
		const order = ['a', 'b', 'c', 'd']
		assert.deepEqual(moveInOrder(order, 'd', 'b', false), ['a', 'd', 'b', 'c'])
		assert.deepEqual(moveInOrder(order, 'a', 'c', true), ['b', 'c', 'a', 'd'])
		assert.deepEqual(moveInOrder(order, 'b', 'd', true), ['a', 'c', 'd', 'b'])
	})
	test('leaves the order alone when the target is itself or not in it', () => {
		assert.deepEqual(moveInOrder(['a', 'b'], 'a', 'a', true), ['a', 'b'])
		assert.deepEqual(moveInOrder(['a', 'b'], 'a', 'x', true), ['a', 'b'])
	})
	test('keeps worktrees after their repository in the saved order', () => {
		const featureX = worktree('/code/feature-x', '/code/api')
		const sorted = sortRepositories([api, web, featureX], [], [web, api].map(uriOf))
		assert.deepEqual(sorted.map(repositoryName), ['web', 'api', 'feature-x'])
	})
})

describe('parentRepository and sortRepositories with nesting', () => {
	const eco = onBranch(undefined, '/eco')
	const api = onBranch(undefined, '/eco/ada-api')
	const ui = onBranch(undefined, '/eco/ada-ui')
	const dev = onBranch(undefined, '/eco/ada-dev')
	const tools = onBranch(undefined, '/eco/ada-dev/tools')
	// Both in eco's folder, like Claude Code's worktrees, but only ecoFix is eco's.
	const ecoFix = worktree('/eco/.claude/worktrees/eco-fix', '/eco')
	const apiFix = worktree('/eco/.claude/worktrees/api-fix', '/eco/ada-api')
	const all = [tools, apiFix, ui, eco, dev, ecoFix, api]
	const folders = ['/eco', '/eco/ada-ui', '/eco/ada-api']
	const uriOf = (repository: Repository) => repository.rootUri.toString()

	test('nests a repository under the closest open repository around its folder', () => {
		assert.equal(parentRepository(api, all, true), eco)
		assert.equal(parentRepository(tools, all, true), dev)
		assert.equal(parentRepository(eco, all, true), undefined)
	})
	test('nests a submodule under its superproject', () => {
		const lib = submodule('/eco/vendor/lib')
		assert.equal(parentRepository(lib, [eco, lib], true), eco)
	})
	test('puts a worktree under its own repository, also when its folder is inside another one', () => {
		assert.equal(parentRepository(apiFix, all, true), api)
		assert.equal(parentRepository(ecoFix, all, true), eco)
	})
	test("leaves a worktree whose repository isn't open at the top, wherever its folder is", () => {
		const webFix = worktree('/eco/.claude/worktrees/web-fix', '/code/web')
		assert.equal(parentRepository(webFix, [...all, webFix], true), undefined)
	})
	test('never nests a repository under a worktree', () => {
		const inside = onBranch(undefined, '/eco/.claude/worktrees/eco-fix/lib')
		assert.equal(parentRepository(inside, [...all, inside], true), eco)
	})
	test("doesn't take a folder whose name only starts the same for one around it", () => {
		const ecoTwo = onBranch(undefined, '/eco-2')
		assert.equal(parentRepository(ecoTwo, [eco, ecoTwo], true), undefined)
	})
	test('nests only worktrees without the setting', () => {
		assert.equal(parentRepository(api, all, false), undefined)
		assert.equal(parentRepository(apiFix, all, false), api)
	})
	test('lists the worktrees first, then the repositories inside, each with its own', () => {
		assert.deepEqual(sortRepositories(all, folders, [], true).map(repositoryName), [
			'eco',
			'eco-fix',
			'ada-dev',
			'tools',
			'ada-ui',
			'ada-api',
			'api-fix',
		])
	})
	test('keeps a flat list without the setting', () => {
		assert.deepEqual(sortRepositories(all, folders, [], false).map(repositoryName), [
			'ada-dev',
			'eco',
			'eco-fix',
			'tools',
			'ada-ui',
			'ada-api',
			'api-fix',
		])
	})
	test('puts the repositories under each one in the saved order, and moves them with it', () => {
		const web = onBranch(undefined, '/code/web')
		const order = [web, ui, eco, api].map(uriOf)
		assert.deepEqual(sortRepositories([eco, api, ui, web], [], order, true).map(repositoryName), [
			'web',
			'eco',
			'ada-ui',
			'ada-api',
		])
	})
})
