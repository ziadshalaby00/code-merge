import * as vscode from 'vscode';
import { MergeStore } from '../core/MergeStore';
import { estimateTokens, formatTokens } from '../core/tokens';
import { renderMerged } from '../renderers';

/**
 * Status bar item showing the estimated token count of the merged output
 * for the active workspace. Clicking it opens the merged preview.
 */
export class TokenStatusBar implements vscode.Disposable {
  /** Recounting tokenizes the whole output, so wait for edits to settle. */
  private static readonly DEBOUNCE_MS = 500;

  private item = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  private timer?: NodeJS.Timeout;
  private storeSub: vscode.Disposable;

  constructor(private store: MergeStore) {
    this.item.name = 'Code Merge Tokens';
    this.item.command = 'code-merge.openPreview';

    this.storeSub = store.onDidChange(change => {
      // Edits in a non-active workspace don't change what we display.
      if (
        change.kind !== 'active-workspace-changed' &&
        change.workspaceKey !== store.getActiveWorkspace()?.uri.toString()
      ) {
        return;
      }
      this.scheduleUpdate();
    });

    this.update();
  }

  scheduleUpdate(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.update(), TokenStatusBar.DEBOUNCE_MS);
  }

  private update(): void {
    this.timer = undefined;

    const enabled = vscode.workspace
      .getConfiguration('code-merge')
      .get<boolean>('showTokenCount', true);
    const folder = this.store.getActiveWorkspace();
    const items = this.store.all;

    if (!enabled || !folder || !items.length) {
      this.item.hide();
      return;
    }

    const text = renderMerged(items, folder.name);
    const tokens = estimateTokens(text);

    this.item.text = `$(symbol-numeric) ~${formatTokens(tokens)} tokens`;
    this.item.tooltip =
      `Code Merge — "${folder.name}"\n` +
      `~${tokens.toLocaleString()} tokens · ${text.length.toLocaleString()} chars\n` +
      `Estimate (o200k_base); the exact count depends on the model.\n` +
      `Click to open the merged preview.`;
    this.item.show();
  }

  dispose(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.storeSub.dispose();
    this.item.dispose();
  }
}
