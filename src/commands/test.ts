// Commands only the integration tests (test/integration/) have: the update the view's page was last
// sent, and a message as if the page had sent it. They're registered only while VS Code runs the
// extension's tests, and aren't in package.json, so they're never in the Command Palette.
import * as vscode from 'vscode'
import type { ExtensionMessage, WebviewMessage } from '../types/shared.ts'
import type { ChangelistWebviewProvider } from '../view/provider.ts'

/** Registers `changelist.test.sentUpdate` and `changelist.test.receive`. */
export function registerTestCommands(provider: ChangelistWebviewProvider): vscode.Disposable[] {
	return [
		vscode.commands.registerCommand('changelist.test.sentUpdate', (): ExtensionMessage | undefined =>
			provider.sentUpdate(),
		),
		vscode.commands.registerCommand('changelist.test.receive', (message: WebviewMessage) =>
			provider.receive(message),
		),
	]
}
