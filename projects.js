const path = require('node:path')
const { readFile, lstat, readdir } = require('node:fs/promises')
const { DiagnosticSeverity, env, extensions, languages, window, workspace } = require('vscode')

function currentProject() {
  const uri = workspace.workspaceFile || workspace.workspaceFolders?.[0]?.uri
  if (!env.remoteName && uri?.scheme === 'file') return uri.fsPath
}

function localFile(uri) {
  return uri?.scheme === 'file' && !env.remoteName && workspace.isTrusted && workspace.getWorkspaceFolder(uri)
}

function protectedEntry(project) {
  return Boolean(project.pin || project.note || project.presets?.length)
}

function projects(storage) {
  const entries = storage.get('localProjects', [])
  if (!Array.isArray(entries)) throw new Error('Ungültiger Projektverlauf')
  // Version 1 stored only paths. Keep the existing order until a project is used.
  return entries.map(item => typeof item === 'string' ? { path: item } : { ...item })
    .filter(item => typeof item?.path === 'string' && path.isAbsolute(item.path))
}

function save(storage, entries) {
  let ordinary = 0
  const kept = entries.sort((a, b) => (b.last || 0) - (a.last || 0))
    .filter(item => protectedEntry(item) || ++ordinary <= 8)
  return storage.update('localProjects', kept)
}

async function technologies() {
  const result = new Set()
  for (const { uri } of workspace.workspaceFolders || []) {
    if (!localFile(uri)) continue
    try {
      const names = await readdir(uri.fsPath)
      if (names.some(name => /^(Dockerfile|(?:docker-)?compose\.ya?ml)$/i.test(name))) result.add('Docker')
      if (names.includes('composer.json') || names.includes('index.php')) result.add('PHP')
      if (names.includes('angular.json')) result.add('Angular')
      if (names.includes('tsconfig.json')) result.add('TypeScript')
      if (names.includes('pyproject.toml') || names.includes('requirements.txt')) result.add('Python')
      if (!names.includes('package.json')) continue
      const file = path.join(uri.fsPath, 'package.json')
      const stat = await lstat(file)
      if (!stat.isFile() || stat.size > 1024 * 1024) continue
      const pkg = JSON.parse(await readFile(file, 'utf8'))
      const deps = { ...pkg?.dependencies, ...pkg?.devDependencies }
      if (deps.vue || deps.nuxt) result.add('Vue')
      if (deps['@angular/core']) result.add('Angular')
      if (deps.react || deps.next) result.add('React')
      if (deps.typescript) result.add('TypeScript')
      else if (!names.includes('tsconfig.json')) result.add('JavaScript')
    } catch (error) {
      console.warn('Launchpad · Projekttyp nicht vollständig erkannt', error.code || error.name)
    }
  }
  return [...result]
}

function repositories(git) {
  if (!git) return []
  const roots = (workspace.workspaceFolders || []).filter(folder => localFile(folder.uri))
  return [...new Set(roots.map(folder => git.getRepository(folder.uri)).filter(Boolean))]
}

function snapshot(git) {
  let errors = 0
  let radar = 0
  for (const [uri, items] of languages.getDiagnostics()) {
    if (!localFile(uri)) continue
    for (const item of items) {
      if (item.severity === DiagnosticSeverity.Error) errors++
      if (item.source === 'Language Radar') radar++
    }
  }
  const repos = repositories(git)
  const files = new Set()
  const branches = []
  for (const { state } of repos) {
    branches.push(state.HEAD?.name || state.HEAD?.commit?.slice(0, 8) || 'Neues Repository')
    for (const changes of [state.indexChanges, state.workingTreeChanges, state.mergeChanges, state.untrackedChanges || []]) {
      for (const change of changes) files.add(change.uri.toString())
    }
  }
  return { errors, radar, git: repos.length ? { branch: branches.join(' · '), changes: files.size } : null }
}

// Only observe the current trusted workspace. Closed projects keep their last snapshot.
async function observe(context, record, report) {
  const subscriptions = context.subscriptions
  let git, timer
  function refresh() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        record(snapshot(git))
      } catch (error) {
        report(error)
      }
    }, 350)
  }
  function detect() {
    technologies().then(tech => record({ tech })).catch(report)
  }
  function cursor(editor) {
    if (!localFile(editor?.document.uri)) return
    const { line, character } = editor.selection.active
    record({ last: Date.now(), file: { path: editor.document.uri.fsPath, line, character } })
  }
  function check(result) {
    if (!result || !['Build', 'Test', 'Prüfung', 'Skript'].includes(result.kind)) return
    const { kind, signal, time } = result
    if (['failure', 'success', 'stopped'].includes(signal) && Number.isFinite(time)) record({ check: { kind, signal, time } })
  }
  function inspect(item) {
    if (!localFile(item?.uri) || typeof item.name !== 'string' || !/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(item.name)) return
    const { line, character } = item.position || {}
    if (!Number.isInteger(line) || !Number.isInteger(character)) return
    record({ symbol: { path: item.uri.fsPath, name: item.name, line, character } })
  }

  subscriptions.push(
    window.onDidChangeActiveTextEditor(cursor),
    window.onDidChangeTextEditorSelection(event => {
      if (event.textEditor === window.activeTextEditor) cursor(event.textEditor)
    }),
    workspace.onDidChangeWorkspaceFolders(() => { detect(); refresh() }),
    workspace.onDidSaveTextDocument(doc => {
      if (localFile(doc.uri) && /^(package|composer|angular|tsconfig)\.json$/.test(path.basename(doc.uri.fsPath))) detect()
    }),
    languages.onDidChangeDiagnostics(refresh),
    { dispose: () => clearTimeout(timer) }
  )
  detect()
  cursor(window.activeTextEditor)

  for (const name of ['pulse', 'circuit']) {
    try {
      const api = await extensions.getExtension('zeile30.zeile30-' + name)?.activate()
      if (api?.onDidChangeCheck) {
        subscriptions.push(api.onDidChangeCheck(check))
        check(api.getLastCheck())
      }
      if (api?.onDidInspect) {
        subscriptions.push(api.onDidInspect(inspect))
        inspect(api.getLastFunction())
      }
    } catch (error) {
      console.warn('Launchpad · Integration nicht verfügbar', name, error.name)
    }
  }

  refresh()
  const builtin = await extensions.getExtension('vscode.git')?.activate()
  if (builtin?.enabled) {
    git = builtin.getAPI(1)
    const listeners = new Map()
    function add(repo) {
      listeners.set(repo, repo.state.onDidChange(refresh))
      refresh()
    }
    for (const repo of git.repositories) add(repo)
    subscriptions.push(git.onDidOpenRepository(add), git.onDidCloseRepository(repo => {
      listeners.get(repo)?.dispose()
      listeners.delete(repo)
      refresh()
    }), { dispose() { for (const listener of listeners.values()) listener.dispose() } })
  }
  refresh()
  return git
}

module.exports = { currentProject, localFile, protectedEntry, projects, save, observe, repositories }
