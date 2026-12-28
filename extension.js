const { randomBytes } = require('node:crypto')
const path = require('node:path')
const { commands, env, extensions, FileType, Uri, ViewColumn, window, workspace } = require('vscode')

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
      <svg viewBox="0 0 840 226" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
        <g id="terrain"></g>
        <path id="ridge" d="M0 204H272L326 150L372 196L483 85L527 129L619 37L725 143L790 78L870 158"/>
        <use href="#ridge" class="light"/>
        <circle cx="619" cy="37" r="13"/><circle cx="619" cy="37" r="4" class="peak"/>
      </svg>
      <div class="brand"><img src="${url('wordmark.svg')}" alt="Zeile 30"><h1>Launchpad</h1></div>
    </header>
    <div class="columns">
      <section>
        <h2>Start</h2>
        <nav>
          <button data-action="folder"><svg viewBox="0 0 20 20"><path d="M2 5h6l2 2h8v9H2zM2 10h16"/></svg>Ordner öffnen</button>
          <button data-action="new"><svg viewBox="0 0 20 20"><path d="M4 17V2h8l4 4v11zM12 2v5h4M7 11h6m-3-3v6"/></svg>Neue Datei</button>
          <button data-action="recent"><svg viewBox="0 0 20 20"><path d="M3 9a7 7 0 1 1 2 6M2 5v5h5m3-4v5l3 2"/></svg>Zuletzt geöffnet</button>
          <button data-action="mission" hidden><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M3 13l4-4 3 3 4-5 3 4"/></svg>Mission Control</button>
        </nav>
      </section>
      <section>
        <div class="heading"><h2>Projekte</h2><button data-action="clear" hidden>Verlauf leeren</button></div>
        <div id="projects" aria-live="polite"></div>
      </section>
    </div>
  </main>
  <script nonce="${nonce}" src="${url('start.js')}"></script>
</body>
</html>`
}

exports.activate = async context => {
  const media = Uri.joinPath(context.extensionUri, 'media')
  const history = context.globalState
  const key = 'localProjects'
  let panel
  let entries = []
  function recent() {
    const saved = history.get(key, [])
    return Array.isArray(saved) ? saved.filter(p => typeof p === 'string' && path.isAbsolute(p)).slice(0, 8) : []
  }

  function render() {
    if (!panel) return
    entries = recent()
    panel.webview.postMessage({
      projects: entries.map(file => ({ name: path.basename(file, '.code-workspace') || file, parent: path.basename(path.dirname(file)) || path.parse(file).root })),
      mission: !!extensions.getExtension('zeile30.zeile30-mission-control')
    })
  }

  async function clear() {
    const choice = await window.showWarningMessage('Lokalen Launchpad-Verlauf leeren?', {
      modal: true, detail: 'Deine Dateien und der Verlauf von VS Code bleiben erhalten.'
    }, 'Leeren')
    if (choice !== 'Leeren') return
    await history.update(key, undefined)
    render()
  }

  async function receive(message) {
    switch (message?.action) {
      case 'ready': return render()
      case 'folder': return commands.executeCommand('vscode.openFolder')
      case 'new': return commands.executeCommand('workbench.action.files.newUntitledFile')
      case 'recent': return commands.executeCommand('workbench.action.openRecent')
      case 'mission': return commands.executeCommand('zeile30.mission.open')
      case 'clear': return clear()
      case 'project': {
        if (!Number.isInteger(message.index)) return
        const file = entries[message.index]
        if (!file || !recent().includes(file)) return render()
        const uri = Uri.file(file)
        const stat = await workspace.fs.stat(uri)
        if (!(stat.type & FileType.Directory) && !file.endsWith('.code-workspace')) {
          return window.showWarningMessage('Dieser Eintrag ist kein Ordner oder Arbeitsbereich mehr.')
        }
        return commands.executeCommand('vscode.openFolder', uri, { forceNewWindow: true })
      }
    }
  }

  function open() {
    if (panel) return panel.reveal()
    panel = window.createWebviewPanel('zeile30.launchpad', 'Zeile 30 · Launchpad', ViewColumn.Active,
      { enableScripts: true, localResourceRoots: [media] })
    panel.onDidDispose(() => { panel = undefined })
    panel.webview.onDidReceiveMessage(message => receive(message).catch(error =>
      window.showErrorMessage('Launchpad · ' + error.message)))
    panel.webview.html = page(panel.webview, media)
  }

  context.subscriptions.push(
    commands.registerCommand('zeile30.launchpad.open', open),
    commands.registerCommand('zeile30.launchpad.clear', clear),
    { dispose: () => panel?.dispose() }
  )

  const uri = workspace.workspaceFile || workspace.workspaceFolders?.[0]?.uri
  if (uri?.scheme === 'file' && !env.remoteName) {
    const next = [uri.fsPath, ...recent().filter(p => p !== uri.fsPath)].slice(0, 8)
    await history.update(key, next)
  }
  // Leave restored editors and explicitly opened files in the foreground.
  if (window.tabGroups.all.every(group => !group.tabs.length)) open()
}
