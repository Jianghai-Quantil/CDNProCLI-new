import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Command } from 'commander';
import { registerAllCommands } from '../cli/register-commands';
import {
  flagCompletions,
  renderBashFlagCases,
  renderPowerShellFlagCases,
} from '../cli/completion-data';

function buildRoot(): Command {
  const program = new Command();
  registerAllCommands(program);
  return program;
}

function findCommand(root: Command, path: string): Command | undefined {
  let cmd: Command | undefined = root;
  for (const name of path.split('/')) {
    cmd = cmd?.commands.find((child) => child.name() === name);
    if (!cmd) return undefined;
  }
  return cmd;
}

const root = buildRoot();
const flags = flagCompletions(root);

test('every completion flag is declared by the command it belongs to', () => {
  const problems: string[] = [];
  for (const [path, list] of flags) {
    const cmd = findCommand(root, path);
    if (!cmd) {
      problems.push(`${path}: no such command`);
      continue;
    }
    const declared = new Set(cmd.options.map((option) => option.long));
    for (const flag of list) {
      if (!declared.has(flag)) problems.push(`${path}: ${flag} is not declared`);
    }
    if (list.includes('--help')) problems.push(`${path}: --help should not be offered`);
  }
  assert.deepEqual(problems, []);
});

test('flag lists follow the commands instead of a hand-maintained copy', () => {
  assert.ok(flags.get('log-config/create')?.includes('--example'), 'a flag the old list was missing');
  assert.deepEqual(
    flags.get('log-aggregation-point/list'),
    ['--search'],
    'pagination flags the command never declared',
  );
  assert.ok(flags.get('admin/apicall/list')?.includes('--before'), 'third-level command');
  assert.ok(flags.get('schema')?.includes('--direction'), 'command with positional arguments');
  assert.ok(flags.get('property/delete')?.includes('--confirm'), 'delete confirmation');
});

test('the generated scripts offer every command that has flags', () => {
  const bash = renderBashFlagCases(root);
  const powershell = renderPowerShellFlagCases(root);

  for (const path of flags.keys()) {
    if (path === 'schema') {
      // Flags stay valid after the <resource> positional.
      assert.match(bash, /schema\|schema\/\*/);
      assert.match(powershell, /\$path -like 'schema\*'/);
      continue;
    }
    assert.ok(bash.includes(`${path}) flags="`), `${path} missing from bash completion`);
    assert.ok(powershell.includes(`'${path}'`), `${path} missing from PowerShell completion`);
  }
});
