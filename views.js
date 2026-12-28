const { randomUUID } = require('node:crypto')
const { commands, extensions, Position, Range, TabInputText, Uri, window, workspace } = require('vscode')
const { localFile, repositories } = require('./projects')

const types = {
  Frontend: 'Komponenten und Styles · Terminal',
  Backend: 'Routen und Services · Mission Control',
  Debugging: 'Fehlersuche · Circuit und Pulse',
  Review: 'Git-Änderungen · Diff und Probleme'
}

async function capture(project, kind) {
  if (!Object.hasOwn(types, kind)) {
    const choice = await window.showQuickPick(Object.entries(types).map(([label, description]) => ({ label, description })),
      { title: 'Arbeitsansicht speichern', placeHolder: 'Welche Werkzeuge brauchst du?' })
    if (!choice) return
    kind = choice.label
  }
  const tabs = []
  for (const group of window.tabGroups.all) {
    for (const tab of group.tabs) {
      if (!(tab.input instanceof TabInputText) || !localFile(tab.input.uri)) continue
      const uri = tab.input.uri
      const visible = window.visibleTextEditors.find(editor =>
        editor.document.uri.fsPath === uri.fsPath && editor.viewColumn === group.viewColumn)
      const position = visible?.selection.active || (project.file?.path === uri.fsPath ? project.file : undefined)
      const file = { path: uri.fsPath, column: group.viewColumn, line: position?.line, character: position?.character }
      tabs.push({ label: workspace.asRelativePath(uri), description: 'Gruppe ' + group.viewColumn, file, picked: true })
    }
  }
  const selected = tabs.length ? await window.showQuickPick(tabs, {
    canPickMany: true, title: kind + ' · Offene Dateien übernehmen', placeHolder: 'Ohne Auswahl werden nur die Werkzeuge geöffnet.'
  }) : []
  if (!selected) return
  const name = await window.showInputBox({
    title: 'Arbeitsansicht benennen', value: kind, prompt: types[kind],
    validateInput(value) {
      if (!value.trim() || value.trim().length > 60) return 'Bitte 1 bis 60 Zeichen eingeben.'
      if (project.presets?.some(item => item.name === value.trim())) return 'Dieser Name ist schon vergeben.'
    }
  })
  if (!name?.trim()) return
  const files = selected.map(item => item.file)
  files.sort((a, b) => Number(a.path === project.file?.path) - Number(b.path === project.file?.path))
  return { id: randomUUID(), name: name.trim(), kind, files }
}

async function reveal(file) {
  if (typeof file?.path !== 'string') return false
  const uri = Uri.file(file.path)
  if (!localFile(uri)) return false
  try {
    const document = await workspace.openTextDocument(uri)
    const options = { preview: false }
    if (Number.isInteger(file.column) && file.column >= 1 && file.column <= 9) options.viewColumn = file.column
    if (Number.isInteger(file.line) && Number.isInteger(file.character)) {
      const cursor = document.validatePosition(new Position(Math.max(0, file.line), Math.max(0, file.character)))
      options.selection = new Range(cursor, cursor)
    }
    await window.showTextDocument(document, options)
    return true
  } catch (error) {
    console.warn('Launchpad · Datei konnte nicht geöffnet werden', error.code || error.name)
    return false
  }
}

async function restore(preset, git) {
  if (!workspace.isTrusted || !Object.hasOwn(types, preset.kind)) return
  let skipped = 0
  for (const file of preset.files) {
    if (!await reveal(file)) skipped++
  }
  if (skipped) window.showWarningMessage('Launchpad · Nicht verfügbare Dateien übersprungen (' + skipped + ').')
  const run = commands.executeCommand
  const has = name => extensions.getExtension('zeile30.zeile30-' + name)
  switch (preset.kind) {
    case 'Frontend': return run('workbench.action.terminal.focus')
    case 'Backend':
      if (has('mission-control')) return run('zeile30.mission.open')
      return window.showInformationMessage('Für diese Ansicht fehlt Mission Control.')
    case 'Debugging':
      if (has('circuit')) await run('zeile30.circuit.sidebar')
      if (has('pulse')) await run('zeile30.pulse.panel')
      if (!has('circuit') || !has('pulse')) window.showInformationMessage('Vollständiges Debugging benötigt Pulse und Circuit.')
      return
    case 'Review': {
      await run('workbench.view.scm')
      const changes = repositories(git).flatMap(({ state }) => [...state.workingTreeChanges, ...state.indexChanges])
      const diff = changes.find(change => change.status !== 7 && localFile(change.uri))
      if (diff) await run('git.openChange', diff.uri)
      return run('workbench.actions.view.problems')
    }
  }
}

module.exports = { capture, restore, reveal }
