// The Repositories panel with a fake page: how repositories nest under the one they're listed under,
// what folding one says, and where Alt+Up and Alt+Down move one.
import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, test } from 'node:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { ROOT_ELEMENT_ID } from '../src/constants/shared.ts'
import { rowElements } from '../src/webview/dom.ts'
import { onKeydown } from '../src/webview/keyboard.ts'
import { selection } from '../src/webview/selection.ts'
import { tree } from '../src/webview/tree.ts'
import type { SyncRepositoryItem, WebviewMessage } from '#types/shared.ts'

// What the view sent the extension, newest last.
const messages: WebviewMessage[] = []

/** A synced repository's row in the panel, for the repository at `path`. */
function item(path: string, more: Partial<SyncRepositoryItem> = {}): SyncRepositoryItem {
	return {
		id: `file://${path}`,
		name: path.slice(path.lastIndexOf('/') + 1),
		path,
		kind: 'repository',
		branch: 'main',
		state: 'synced',
		ahead: 0,
		behind: 0,
		needsSync: false,
		hasChanges: false,
		...more,
	}
}

// A multi-repo as the extension sends it with changelist.nestRepositories on: eco with a worktree and
// two repositories inside it, one of them with a worktree of its own, and web next to it.
const eco = item('/eco')
const ecoFix = item('/eco/.claude/worktrees/eco-fix', { kind: 'worktree', worktreeOf: 'eco', parentId: eco.id })
const api = item('/eco/ada-api', { insideOf: 'eco', parentId: eco.id })
const apiFix = item('/eco/.claude/worktrees/api-fix', { kind: 'worktree', worktreeOf: 'ada-api', parentId: api.id })
const ui = item('/eco/ada-ui', { insideOf: 'eco', parentId: eco.id })
const web = item('/code/web')

describe('the Repositories panel', () => {
	before(() => {
		GlobalRegistrator.register()
		Object.assign(globalThis, {
			acquireVsCodeApi: () => ({
				postMessage: (message: WebviewMessage) => messages.push(message),
				getState: () => undefined,
				setState: () => {},
			}),
		})
		document.body.innerHTML = `<div id="${ROOT_ELEMENT_ID}"></div>`
		tree.init()
	})
	after(() => GlobalRegistrator.unregister())
	beforeEach(() => {
		tree.update([], [eco, ecoFix, api, apiFix, ui, web], true)
		messages.length = 0
	})

	test('puts each row one level in from the one it is listed under', () => {
		assert.deepEqual(
			rowElements().map(row => [row.dataset.id?.replace('#sync', ''), row.getAttribute('aria-level')]),
			[
				[eco.id, '1'],
				[ecoFix.id, '2'],
				[api.id, '2'],
				[apiFix.id, '3'],
				[ui.id, '2'],
				[web.id, '1'],
			],
		)
	})
	test('says in the tooltip which repository a repository is inside, or a worktree belongs to', () => {
		assert.equal(row(api).dataset.tooltip, '/eco/ada-api • Inside eco')
		assert.equal(row(apiFix).dataset.tooltip, '/eco/.claude/worktrees/api-fix • Worktree of ada-api')
	})
	test('moves a worktree with its repository, and a repository among the ones under the same one', () => {
		assert.deepEqual(
			rowElements()
				.filter(r => r.draggable)
				.map(r => [r.dataset.repository, r.dataset.parent]),
			[
				[eco.id, ''],
				[api.id, eco.id],
				[ui.id, eco.id],
				[web.id, ''],
			],
		)
		assert.equal(row(apiFix).dataset.repository, api.id)
	})
	test('Alt+Down moves a repository below the next one under the same repository', () => {
		selection.set(row(api))
		press('ArrowDown', { altKey: true })
		assert.deepEqual(messages.at(-1), { type: 'moveRepository', repository: api.id, target: ui.id, after: true })
	})
	test('Alt+Down moves a repository at the top below the next one at the top', () => {
		selection.set(row(eco))
		press('ArrowDown', { altKey: true })
		assert.deepEqual(messages.at(-1), { type: 'moveRepository', repository: eco.id, target: web.id, after: true })
	})
	test('Alt+Down does nothing on the last repository under its repository', () => {
		selection.set(row(ui))
		press('ArrowDown', { altKey: true })
		assert.equal(
			messages.some(message => message.type === 'moveRepository'),
			false,
		)
	})
	test('folding a repository hides the rows under it, and counts its worktrees and repositories', () => {
		tree.toggle(`${eco.id}#sync`)
		assert.deepEqual(
			rowElements().map(r => r.dataset.id),
			[`${eco.id}#sync`, `${web.id}#sync`],
		)
		assert.equal(row(eco).querySelector('.description')?.textContent, '1 worktree, 2 repositories')
		tree.toggle(`${eco.id}#sync`)
	})
})

/** A repository's row in the panel. */
function row(repository: SyncRepositoryItem): HTMLElement {
	return document.querySelector<HTMLElement>(`[data-id="${repository.id}#sync"]`)!
}

/** Presses a key in the view. */
function press(key: string, keys: KeyboardEventInit = {}): void {
	onKeydown(new KeyboardEvent('keydown', { key, ...keys }))
}
