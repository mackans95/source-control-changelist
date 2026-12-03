// Types only the Changelist view's webview script uses.
import type { WebviewAction, WebviewMessage } from './shared.ts'

/** How a change category looks in a repository's counts. */
export interface CategoryDisplay {
	/** Codicon shown before the count on the repository's row. */
	readonly icon: string
	/** Follows the count in the row's tooltip, like `3 added`. */
	readonly label: string
	/** Theme color ID for the icon and count, like `gitDecoration.addedResourceForeground`. */
	readonly color: string
}

/** The button a repository gets in the Repositories panel for its sync state. */
export interface SyncButton {
	/** The `changelist.*` command it runs, which runs the Git extension's own. */
	readonly action: WebviewAction
	/** Codicon shown before the label. */
	readonly icon: string
	readonly label: string
}

/** The icon at the end of a row in the Repositories panel, for how an operation went. */
export interface StatusIcon {
	readonly icon: string
	/** Theme color ID, like `testing.iconPassed`. */
	readonly color: string
}

/** What the webview keeps while it's hidden and reloaded. */
export interface WebviewState {
	readonly collapsed: readonly string[]
}

/** The API VS Code gives scripts in a webview, from acquireVsCodeApi(). A page can only acquire it once. */
export interface VsCodeApi {
	postMessage(message: WebviewMessage): void
	getState(): WebviewState | undefined
	setState(state: WebviewState): void
}

/** Where a dragged repository lands: right before or after another one listed under the same repository, with the rows under it. */
export interface DropTarget {
	/** The other repository's root URI. */
	readonly repository: string
	readonly after: boolean
}

/** What dragging a row starts: what's dragged, its data for the browser, and the rows that fade. */
export interface DragStart<Source> {
	readonly source: Source
	readonly data: string
	readonly rows: readonly HTMLElement[]
}
