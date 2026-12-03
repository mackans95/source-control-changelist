// Dragging a repository with the rows under it in the Repositories panel, or moving it with Alt+Up and
// Alt+Down, among the repositories listed under the same one. The extension saves the order, which the
// changes follow too.
import { Drag } from './drag.ts'
import { post } from '#webview/api.ts'
import { rowElements, rowOf } from '#webview/dom.ts'
import type { DragStart, DropTarget } from '#types/webview.ts'

/** A repository being dragged, with a line where it would land. */
class RepositoryDrag extends Drag<string> {
	protected readonly dragType = 'application/vnd.changelist.repository'
	// Where it lands when it's dropped now, if anywhere.
	private target: DropTarget | undefined

	/** Moves a repository above the one before it, or below the one after it, under the same repository. */
	moveByKeyboard(repository: string, down: boolean): void {
		const order = siblings(repository)
		const target = order[order.indexOf(repository) + (down ? 1 : -1)]

		if (target !== undefined) {
			post({ type: 'moveRepository', repository, target, after: down })
		}
	}

	/** Drags a repository with the rows under it. */
	protected start(row: HTMLElement): DragStart<string> | undefined {
		const repository = row.dataset.repository
		return repository ? { source: repository, data: repository, rows: blockRows(repository) } : undefined
	}

	/** Shows the line where the repository would land, unless it would stay where it is. */
	protected show(event: DragEvent, dragged: string): boolean {
		const target = dropTarget(event, dragged)
		this.target = target && !staysPut(dragged, target) ? target : undefined
		showLine(this.target)
		return this.target !== undefined
	}

	/** Asks the extension to move the repository where the line is. */
	protected drop(dragged: string): void {
		if (this.target) {
			post({
				type: 'moveRepository',
				repository: dragged,
				target: this.target.repository,
				after: this.target.after,
			})
		}
	}

	/** Hides the line. */
	protected clear(): void {
		this.target = undefined
		showLine(undefined)
	}
}

export const repositoryDrag = new RepositoryDrag()

/** A repository's own row, which can be dragged, and not one of its worktrees'. */
function ownRow(repository: string): HTMLElement | undefined {
	return rowElements().find(row => row.draggable && row.dataset.repository === repository)
}

/** The repositories listed under the same repository as this one, itself too, in their order on screen. */
function siblings(repository: string): string[] {
	const parent = ownRow(repository)?.dataset.parent

	return rowElements()
		.filter(row => row.draggable && row.dataset.parent === parent)
		.map(row => row.dataset.repository ?? '')
}

/** A repository's row and the rows under it, from top to bottom: the rows after it that are further in. */
function blockRows(repository: string): HTMLElement[] {
	const rows = rowElements()
	const start = rows.findIndex(row => row.draggable && row.dataset.repository === repository)

	if (start === -1) return []

	const level = levelOf(rows[start])
	const end = rows.findIndex((row, i) => i > start && levelOf(row) <= level)

	return rows.slice(start, end === -1 ? undefined : end)
}

/** A row's level in the tree, 1 at the top. */
function levelOf(row: HTMLElement): number {
	return Number(row.getAttribute('aria-level'))
}

/**
 * Where a drop at the mouse lands: before or after the repository under it, or after the last one.
 * That's the repository listed under the same one as the dragged repository that the row under the
 * mouse is, or is somewhere under.
 */
function dropTarget(event: DragEvent, dragged: string): DropTarget | undefined {
	const last = rowElements().at(-1)
	const below = last !== undefined && event.clientY > last.getBoundingClientRect().bottom
	const hovered = (rowOf(event.target) ?? (below ? last : undefined))?.dataset.repository
	const repository = hovered && siblingAround(hovered, ownRow(dragged)?.dataset.parent)

	if (!repository) return undefined

	// Whichever half of the repository and the rows under it the mouse is in.
	const block = blockRows(repository)
	const top = block[0].getBoundingClientRect().top
	const bottom = block[block.length - 1].getBoundingClientRect().bottom

	return { repository, after: event.clientY > (top + bottom) / 2 }
}

/** The repository listed under `parent` that `repository` is, or is somewhere under, if any. */
function siblingAround(repository: string, parent: string | undefined): string | undefined {
	let current: string | undefined = repository

	while (current) {
		const own: string | undefined = ownRow(current)?.dataset.parent

		if (own === parent) return current

		// Empty at the top, where there's nothing further up.
		current = own
	}

	return undefined
}

/** Whether a drop would leave the repository where it is: on itself, or right next to it. */
function staysPut(dragged: string, target: DropTarget): boolean {
	const order = siblings(dragged)
	const from = order.indexOf(dragged)
	const to = order.indexOf(target.repository)

	return to === from || (to === from + 1 && !target.after) || (to === from - 1 && target.after)
}

/** Shows the line above or below where the repository would land, or hides it. */
function showLine(target: DropTarget | undefined): void {
	rowElements().forEach(row => row.classList.remove('drop-before', 'drop-after'))

	if (!target) return

	const block = blockRows(target.repository)

	if (target.after) {
		block[block.length - 1].classList.add('drop-after')
	} else {
		block[0].classList.add('drop-before')
	}
}
