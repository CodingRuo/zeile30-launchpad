const { randomBytes } = require('node:crypto')
const path = require('node:path')
const { isDeepStrictEqual } = require('node:util')
const { ColorThemeKind, commands, extensions, FileType, Uri, ViewColumn, window, workspace } = require('vscode')

const { currentProject, projects, save, protectedEntry, observe } = require('./projects')
const { capture, reveal, restore } = require('./views')

function page(webview, media) {
  const nonce = randomBytes(18).toString('base64')
  const url = file => webview.asWebviewUri(Uri.joinPath(media, file))
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource}; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="${url('start.css')}">
</head>
<body>
  <main>
    <header>
      <div id="landscape" aria-hidden="true"></div>
      <div class="brand"><img src="${url('wordmark.svg')}" alt="Zeile 30"><h1>Launchpad</h1></div>
      <button id="pause" aria-pressed="false"></button>
    </header>
    <nav aria-label="Schnellzugriff">
      <label id="find"><input type="search" placeholder="Projekte und Aktionen suchen" aria-label="Projekte und Aktionen suchen"></label>
      <button id="quick" title="Schnellsuche öffnen">${process.platform === 'darwin' ? '⌘K  ⇧L' : 'Ctrl K  Shift L'}</button>
      <div id="shortcuts"></div>
    </nav>
    <div id="results" hidden></div>
    <div id="home">
      <div>
        <section id="resume"></section>
        <section id="hub"><div class="heading"><h2>Projekt-Hub</h2><select id="group" aria-label="Projekte filtern"></select></div>
          <div id="projects"></div>
          <div id="history"></div>
        </section>
      </div>
      <div>
        <section><div class="heading"><h2>Command Center</h2></div><div id="tools"></div></section>
        <section id="presets"></section>
      </div>
    </div>
  </main>
  <script nonce="${nonce}" src="${url('terrain.js')}"></script>
  <script nonce="${nonce}" src="${url('start.js')}"></script>
</body>
</html>`
}

const installed = name => extensions.getExtension('zeile30.zeile30-' + name)
const label = project => path.basename(project.path, '.code-workspace') || project.path
const controls = [
  ['folder', 'Ordner öffnen', 'vscode.openFolder'],
  ['new', 'Neue Datei', 'workbench.action.files.newUntitledFile'],
  ['recent', 'Zuletzt geöffnet', 'workbench.action.openRecent'],
  ['mission', 'Mission Control', 'zeile30.mission.open', 'mission-control'],
  ['pulse', 'Pulse', 'zeile30.pulse.panel', 'pulse'],
  ['preflight', 'Preflight auswählen', 'zeile30.pulse.preflight', 'pulse'],
  ['circuit', 'Circuit', 'zeile30.circuit.sidebar', 'circuit'],
  ['radar', 'Language Radar', 'zeile30.radar.check', 'language-radar'],
  ['assist', 'AI Assist', 'zeile30.radar.assist', 'language-radar'],
  ['theme', 'Farbdesign auswählen', 'workbench.action.selectTheme'],
  ['motion', 'Lichtspuren umschalten', 'zeile30.toggleMotion', 'theme'],
  ['icons', 'Dateisymbole auswählen', 'workbench.action.selectIconTheme'],
  ['problems', 'Probleme anzeigen', 'workbench.actions.view.problems']
]

const projectTools = ['mission', 'pulse', 'preflight', 'circuit', 'radar', 'assist']

function available(hasProject = Boolean(currentProject())) {
  return controls.filter(([id, , , extension]) => {
    if (!extension) return true
    if (!installed(extension)) return false
    if (id === 'assist') {
      const [major, minor] = installed(extension).packageJSON.version.split('.').map(Number)
      if (!(major > 2 || major === 2 && minor >= 1)) return false
    }
    if (id === 'motion') return workspace.getConfiguration('workbench').get('reduceMotion') !== 'on'
    return workspace.isTrusted && hasProject
  })
}

function report(error) {
  console.error('Launchpad', error.name, error.code)
  window.showErrorMessage('Launchpad · Aktion fehlgeschlagen. Prüfe, ob Projekt, Datei und Erweiterung verfügbar sind.')
}

exports.activate = async context => {
  const media = Uri.joinPath(context.extensionUri, 'media')
  const iconsExtension = installed('icons')
  const iconRoot = iconsExtension && Uri.joinPath(iconsExtension.extensionUri, 'icons')
  const storage = context.globalState
  const recent = () => projects(storage)
  const current = currentProject()
  const keys = new Map()
  let panel, timer, observer
  let pending = {}
  let translationTasks
  let colors
  const theme = installed('theme')
  if (theme && parseInt(theme.packageJSON.version, 10) >= 2) {
    theme.activate().then(api => {
      colors = api
      context.subscriptions.push(api.onDidChangeProject(render))
      render()
    }).catch(error => console.warn('Launchpad · Projektfarben nicht verfügbar', error.name))
  }

  function describe(project) {
    if (!keys.has(project.path)) keys.set(project.path, keys.size + 1)
    const { pin, group, last, note, errors, git, radar, tech, check, file, symbol, presets } = project
    return {
      key: keys.get(project.path), name: label(project), parent: path.basename(path.dirname(project.path)) || path.parse(project.path).root,
      current: project.path === current, updated: project.updated, pin, group, last, note, errors, git, radar, tech, check,
      file: file && { name: path.basename(file.path), line: file.line + 1, column: file.character + 1 },
      symbol: symbol?.name, presets: presets?.map(({ id, name, kind, files }) => ({ id, name, kind, count: files.length }))
    }
  }

  function render() {
    if (!panel?.visible) return
    const icons = {}
    if (iconRoot) {
      const files = { TypeScript: 'ts', JavaScript: 'js', Docker: 'docker', Vue: 'vue', Python: 'py' }
      const modern = parseInt(iconsExtension.packageJSON.version, 10) >= 2
      if (modern) Object.assign(files, { Angular: 'angular', React: 'react', PHP: 'php' })
      const light = [ColorThemeKind.Light, ColorThemeKind.HighContrastLight].includes(window.activeColorTheme.kind)
      const folder = modern && light ? Uri.joinPath(iconRoot, 'light') : iconRoot
      for (const [name, id] of Object.entries(files)) {
        icons[name] = panel.webview.asWebviewUri(Uri.joinPath(folder, id + '.svg')).toString()
      }
    }
    const entries = recent()
    panel.webview.postMessage({
      projects: entries.map(describe), icons, trusted: workspace.isTrusted, translationTasks,
      color: colors && current && workspace.isTrusted ? colors.getProject() || {} : undefined,
      actions: available(Boolean(current || entries.length)).map(([id, title]) => ({ id, title, project: projectTools.includes(id) }))
    })
  }

  async function change(file, fields) {
    const entries = recent()
    const item = entries.find(entry => entry.path === file)
    if (!item) return
    if (Object.entries(fields).every(([key, value]) => isDeepStrictEqual(item[key], value))) return
    Object.assign(item, fields)
    if (file === current && ('errors' in fields || fields.file || fields.check)) item.updated = Date.now()
    await save(storage, entries)
    render()
  }

  async function flush() {
    clearTimeout(timer)
    const fields = pending
    pending = {}
    if (Object.keys(fields).length) await change(current, fields)
  }

  function record(fields) {
    Object.assign(pending, fields)
    clearTimeout(timer)
    timer = setTimeout(() => flush().catch(report), 480)
  }

  async function clear() {
    const choice = await window.showWarningMessage('Lokalen Launchpad-Verlauf leeren?', {
      modal: true, detail: 'Favoriten und Projekte mit Notiz oder Arbeitsansicht bleiben erhalten. Dateien und VS-Code-Verlauf bleiben unverändert.'
    }, 'Leeren')
    if (choice !== 'Leeren') return
    await save(storage, recent().filter(protectedEntry))
    render()
  }

  async function remove(project, preset) {
    const question = preset ? 'Ansicht „' + preset.name + '“ entfernen?' : '„' + label(project) + '“ aus Launchpad entfernen?'
    const detail = preset ? 'Deine Tabs und Dateien bleiben erhalten.' : 'Auch lokale Notizen und Ansichten dieses Projekts werden entfernt. Die Dateien bleiben erhalten.'
    if (await window.showWarningMessage(question, { modal: true, detail }, 'Entfernen') !== 'Entfernen') return
    const entries = recent()
    const item = entries.find(entry => entry.path === project.path)
    if (!item) return
    if (preset) item.presets = item.presets.filter(entry => entry.id !== preset.id)
    else entries.splice(entries.indexOf(item), 1)
    await save(storage, entries)
    render()
  }

  async function edit(project, field) {
    const note = field === 'note'
    const max = note ? 280 : 48
    const value = await window.showInputBox({
      title: label(project) + (note ? ' · Notiz' : ' · Gruppe'), value: project[field] || '',
      prompt: (note ? 'Wo geht es weiter?' : 'Gruppenname') + ' Leer lassen zum Entfernen.',
      validateInput: input => input.trim().length > max ? 'Maximal ' + max + ' Zeichen.' : undefined
    })
    if (value !== undefined) await change(project.path, { [field]: value.trim() })
  }

  async function resume(project, action, presetId) {
    if (project.path !== current) return
    if (!workspace.isTrusted) return window.showInformationMessage('Weiterarbeiten ist im eingeschränkten Modus deaktiviert.')
    if (action === 'preset') {
      const preset = project.presets?.find(item => item.id === presetId)
      if (preset) await restore(preset, await observer)
      return
    }
    if (projectTools.includes(action) && action !== 'circuit') {
      const tool = available().find(([id]) => id === action)
      if (tool) return commands.executeCommand(tool[2])
      return window.showInformationMessage('Dieses Werkzeug ist im Zielfenster nicht verfügbar.')
    }
    const circuit = action === 'circuit' && installed('circuit')
    const file = circuit && project.symbol ? project.symbol : project.file
    if (file && !await reveal(file)) {
      window.showWarningMessage('Launchpad · Die gespeicherte Datei ist nicht mehr im Projekt verfügbar.')
      return commands.executeCommand('workbench.action.quickOpen')
    }
    if (circuit) {
      const api = await circuit.activate()
      if (api?.showCurrentFunction) return api.showCurrentFunction(project.symbol?.name)
      return commands.executeCommand('zeile30.circuit.sidebar')
    }
    if (!file) return commands.executeCommand('workbench.action.quickOpen')
  }

  async function launch(project, action, presetId) {
    if (action !== 'window' && project.path === current) return resume(project, action, presetId)
    await flush()
    const uri = Uri.file(project.path)
    try {
      const stat = await workspace.fs.stat(uri)
      if (!(stat.type & FileType.Directory) && !((stat.type & FileType.File) && project.path.endsWith('.code-workspace'))) {
        return window.showWarningMessage('Dieser Eintrag ist kein Ordner oder Arbeitsbereich mehr.')
      }
    } catch (error) {
      if (error.code !== 'FileNotFound') throw error
      return window.showWarningMessage('Launchpad · Projekt nicht gefunden. Prüfe den Speicherort oder entferne den Eintrag.')
    }
    // A window switch starts a different extension host. The destination consumes this request once.
    if (action !== 'window' && action !== 'here') {
      await storage.update('resume', { path: project.path, action, presetId, until: Date.now() + 60000 })
    }
    const options = action === 'here' ? { forceReuseWindow: true } : { forceNewWindow: true }
    try {
      return await commands.executeCommand('vscode.openFolder', uri, options)
    } catch (error) {
      if (storage.get('resume')?.path === project.path) await storage.update('resume', undefined)
      throw error
    }
  }

  async function search() {
    await flush()
    const options = []
    for (const entry of recent()) {
      const project = describe(entry)
      const description = [project.group, project.parent, ...(project.tech || []), project.git?.branch, project.file?.name].filter(Boolean).join(' · ')
      options.push({ label: label(entry), description, key: project.key, action: 'resume' })
      for (const view of entry.presets || []) {
        options.push({ label: view.name, description: label(entry), key: project.key, action: 'preset', preset: view.id })
      }
    }
    for (const [action, title] of available()) options.push({ label: title, action })
    const picked = await window.showQuickPick(options, {
      title: 'Zeile 30 · Launchpad', placeHolder: 'Projekt, Gruppe, Technologie, Ansicht oder Aktion', matchOnDescription: true
    })
    if (picked) return receive(picked)
  }

  async function receive(message) {
    const action = message?.action
    if (action === 'ready') return render()
    if (action === 'color' && colors && current && workspace.isTrusted) return commands.executeCommand('zeile30.theme.project')
    if (action === 'clear') return clear()
    if (action === 'search') return search()
    const control = available(Boolean(current || message?.key)).find(([id]) => id === action)
    if (control && message.key === undefined) {
      if (action === 'circuit') {
        const entry = recent().find(item => item.path === current)
        if (entry) return resume(entry, action)
      }
      if (action === 'motion') await installed('theme').activate()
      return commands.executeCommand(control[2])
    }
    if (!Number.isInteger(message?.key)) return
    const project = recent().find(item => keys.get(item.path) === message.key)
    if (!project) return render()
    if (control && projectTools.includes(action)) return launch(project, action)
    const preset = project.presets?.find(item => item.id === message.preset)
    switch (action) {
      case 'window':
      case 'here':
      case 'resume': return launch(project, action)
      case 'pin': return change(project.path, { pin: !project.pin })
      case 'remove': return remove(project)
      case 'note':
      case 'group': return edit(project, action)
      case 'save': {
        if (project.path !== current) return
    if (!workspace.isTrusted) return window.showInformationMessage('Weiterarbeiten ist im eingeschränkten Modus deaktiviert.')
        const view = await capture(project, message.kind)
        const latest = recent().find(entry => entry.path === current)
        if (view && latest) await change(current, { presets: [...(latest.presets || []), view] })
        return
      }
      case 'preset':
        if (preset) return launch(project, action, preset.id)
        return
      case 'forget':
        if (preset) return remove(project, preset)
    }
  }

  async function tasks() {
    if (!panel?.visible || !current || !available().some(([id]) => id === 'assist')) return
    const result = await commands.executeCommand('zeile30.radar.summary')
    if (result?.ai && panel?.visible) {
      translationTasks = result.ai
      render()
    }
  }

  async function open() {
    await flush()
    if (panel) return panel.reveal()
    panel = window.createWebviewPanel('zeile30.launchpad', 'Zeile 30 · Launchpad', ViewColumn.Active,
      { enableScripts: true, localResourceRoots: iconRoot ? [media, iconRoot] : [media] })
    panel.iconPath = { light: Uri.joinPath(media, 'launchpad-light.svg'), dark: Uri.joinPath(media, 'launchpad.svg') }
    panel.onDidDispose(() => { panel = undefined })
    panel.onDidChangeViewState(() => { render(); tasks().catch(report) })
    panel.webview.onDidReceiveMessage(message => receive(message).catch(report))
    panel.webview.html = page(panel.webview, media)
    tasks().catch(report)
  }

  context.subscriptions.push(
    commands.registerCommand('zeile30.launchpad.open', open),
    commands.registerCommand('zeile30.launchpad.clear', clear),
    commands.registerCommand('zeile30.launchpad.search', search),
    workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration('workbench.reduceMotion')) render()
    }),
    window.onDidChangeActiveColorTheme(render),
    window.onDidChangeWindowState(state => state.focused ? render() : flush().catch(report)),
    { dispose: () => { clearTimeout(timer); panel?.dispose() } }
  )
  exports.deactivate = flush

  async function start() {
    if (!current || !workspace.isTrusted) return
    const entries = recent()
    let item = entries.find(entry => entry.path === current)
    if (!item) {
      item = { path: current }
      entries.push(item)
    }
    item.last = Date.now()
    const request = storage.get('resume')
    const requested = request?.path === current && request.until > Date.now()
      && ['resume', 'preset', ...projectTools].includes(request.action)
    if (request && (requested || request.until <= Date.now())) await storage.update('resume', undefined)
    await save(storage, entries)
    observer = observe(context, record, report).catch(report)
    render()
    if (requested) {
      await resume(item, request.action, request.presetId)
      return true
    }
  }

  context.subscriptions.push(workspace.onDidGrantWorkspaceTrust(() => start().catch(report)))
  const resumed = await start()
  if (!resumed && window.tabGroups.all.every(group => !group.tabs.length)) await open()
}
