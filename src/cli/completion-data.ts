/**
 * Completion data derived from the registered command tree.
 *
 * The shell scripts used to carry hand-written per-command flag lists, which
 * drifted from the real commands in both directions: flags that no command
 * declared were still offered (`log-aggregation-point list --limit`, which the
 * command never registered), and flags that did exist were missing
 * (`log-config create --example`). Reading the tree back from Commander means
 * the generated scripts cannot disagree with what the CLI accepts.
 */
import { Command } from 'commander';

interface CompletionNode {
  /** Long flags declared on the command itself, in registration order. */
  flags: string[];
  children: Map<string, CompletionNode>;
}

function buildTree(root: Command): CompletionNode {
  const node: CompletionNode = { flags: [], children: new Map() };
  const walk = (parent: Command, target: CompletionNode): void => {
    for (const cmd of parent.commands) {
      const child: CompletionNode = {
        flags: cmd.options
          .map((option) => option.long)
          .filter((long): long is string => typeof long === 'string'),
        children: new Map(),
      };
      target.children.set(cmd.name(), child);
      walk(cmd, child);
    }
  };
  walk(root, node);
  return node;
}

/** Every command path (`cmd[/sub[/subsub]]`) that declares at least one long flag. */
export function flagCompletions(root: Command): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const walk = (node: CompletionNode, path: string): void => {
    for (const [name, child] of node.children) {
      const childPath = path ? `${path}/${name}` : name;
      if (child.flags.length > 0) found.set(childPath, child.flags);
      walk(child, childPath);
    }
  };
  walk(buildTree(root), '');
  return found;
}

/**
 * Commands whose flags remain valid after a positional argument
 * (`cdnpro schema <resource> <operation>`), so the case label must also match
 * anything under the command name.
 */
const POSITIONAL_ARGUMENT_COMMANDS = new Set(['schema']);

/** `case` branches for the bash flag block, indented for `case "$path" in`. */
export function renderBashFlagCases(root: Command): string {
  const lines: string[] = [];
  for (const [path, flags] of flagCompletions(root)) {
    const label = POSITIONAL_ARGUMENT_COMMANDS.has(path) ? `${path}|${path}/*` : path;
    lines.push(`      ${label}) flags="${flags.join(' ')}";;`);
  }
  return lines.join('\n');
}

/** `switch` branches for the PowerShell flag block. */
export function renderPowerShellFlagCases(root: Command): string {
  const lines: string[] = [];
  for (const [path, flags] of flagCompletions(root)) {
    const list = flags.map((flag) => `'${flag}'`).join(', ');
    if (POSITIONAL_ARGUMENT_COMMANDS.has(path)) {
      lines.push(`      { $path -like '${path}*' } { @(${list}); break }`);
    } else {
      lines.push(`      '${path}' { @(${list}) }`);
    }
  }
  return lines.join('\n');
}
