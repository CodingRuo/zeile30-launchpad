const vscode = acquireVsCodeApi()
const byId = id => document.getElementById(id)
const search = document.querySelector('input')
const group = byId('group')
const paths = {
  search: 'M15 15l5 5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  project: 'M2 5Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18ZM6 16L10 11 12 14 15 10 18 16',
  folder: 'M2 19V5h7l3 3h9v11zM2 12h19',
  new: 'M5 21V3h9l5 5v13zM14 3v6h5M9 14h6m-3-3v6',
  recent: 'M4 10a8.6 8.6 0 1 1 1 7M3 5v6h6m3-4v6l4 2',
  play: 'M6 4l13 8-13 8z',
  here: 'M4 12h15m-6-6 6 6-6 6',
  window: 'M18 14v6H4V6h6m4-2h6v6m0-6L10 14',
  pin: 'M9 4h6m-5 0-1 7-3 3v1h12v-1l-3-3-1-7m-2 11v6',
  note: 'M17 3l4 4-12 12-6 2 2-6zM14 6l4 4',
  group: 'M3 4v8l9 9 9-9-9-9H3zM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  close: 'M6 6l12 12M6 18 18 6',
  git: 'M6 8v8m0-2c0-5 12 0 12-7M9 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  errors: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9l6 6m-6 0 6-6',
  file: 'M4 21V3h10l6 6v12zM14 3v6h6M8 13h8m-8 4h5',
  mission: 'M2 16.5 7.5 7.5 12 13.5 16.5 6 22 16.5M7 20H17M18 6a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  pulse: 'M1.5 12H6L9 3.5 14.2 20.5 18 9 19.5 12H22.5',
  circuit: 'M7 5H12L17.5 12 12 19H7M7 5a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0M7 19a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0M22 12a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0',
  assist: 'M10 2Q10 12 2 12Q10 12 10 22Q10 12 18 12Q10 12 10 2M19 2V8M16 5H22',
  radar: 'M14.4 2.3A10 10 0 1 0 21.8 10M12 12 21 3M12 6A6 6 0 1 0 18 12M13.3 12a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0',
  preflight: 'M4 11l5 5L20 5M4 21h16',
  theme: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18m0-14 3-2m-3 7 6-6m-6 11 8-8m-6 11 6-6',
  motion: 'M3 19H6Q8 19 8 17V7Q8 5 10 5H20M13 11H21M13 16H18M5 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0M22 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  icons: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  plus: 'M4 12h16M12 4v16',
  view: 'M3 4h18v16H3zM3 9h18m-12 0v11'
}
let data, selected
const stored = vscode.getState()
if (stored?.paused) pause.click()

function el(tag, text, cls) {
  const item = document.createElement(tag)
  if (text) item.textContent = text
  if (cls) item.className = cls
  return item
}

function icon(name) {
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  shape(svg, 'path', { d: paths[name] || paths.here })
  return svg
}

function button(action, title, symbol, label, project, extra = {}) {
  const item = el('button')
  item.title = title
  item.setAttribute('aria-label', title)
  item.dataset.action = action
  if (symbol) item.append(icon(symbol))
  if (label) item.append(el('span', label))
  item.onclick = () => vscode.postMessage({ action, key: project?.key, ...extra })
  return item
}

function heading(title, action) {
  const row = el('div', null, 'heading')
  row.append(el('h2', title))
  if (action) row.append(action)
  return row
}

function time(stamp) {
  if (!stamp) return 'Aus Verlauf'
  const minutes = Math.max(0, Math.floor((Date.now() - stamp) / 60000))
  if (!minutes) return 'gerade eben'
  if (minutes < 60) return 'vor ' + minutes + ' Min.'
  if (minutes < 1440) return 'vor ' + Math.floor(minutes / 60) + ' Std.'
  return new Date(stamp).toLocaleDateString('de-AT', { day: 'numeric', month: 'short' })
}

function tech(project) {
  const wrap = el('span', null, 'tech')
  const labels = { TypeScript: 'TS', JavaScript: 'JS', Docker: 'DK', Angular: 'A', React: 'R', Python: 'Py' }
  for (const name of project.tech || []) {
    const src = data.icons[name]
    const chip = src ? el('img') : el('b', labels[name] || name)
    if (src) {
      chip.src = src
      chip.alt = name
    }
    chip.title = name
    chip.className = name
    wrap.append(chip)
  }
  return wrap
}

function status(check) {
  if (!check) return 'Noch kein Lauf'
  return check.kind + ' ' + ({ success: 'bestanden', failure: 'fehlgeschlagen', stopped: 'gestoppt' })[check.signal]
}

function has(id) {
  return data.actions.some(item => item.id === id)
}

function summary(project) {
  const box = byId('resume')
  const title = heading('Smart Resume')
  box.replaceChildren(title)
  if (!project) {
    box.append(el('h3', 'Projekt öffnen'), el('p', data.trusted ? 'Öffne einen lokalen Ordner oder Arbeitsbereich, um hier weiterzuarbeiten.' :
      'Im eingeschränkten Modus speichert Launchpad keine neuen Projektdaten.'),
      button('folder', 'Ordner öffnen', 'folder', 'Ordner öffnen'))
    return
  }
  const stamp = el('small', project.current ? 'Hier geöffnet · ' + time(project.last) :
    project.last ? 'Zuletzt · ' + time(project.last) : 'Aus Verlauf')
  if (project.last) stamp.title = new Date(project.last).toLocaleString('de-AT')
  title.append(stamp)
  if (!project.current && project.updated) stamp.title += ' · Letzter Stand ' + new Date(project.updated).toLocaleString('de-AT')
  const name = el('div', null, 'name')
  name.append(icon('project'), el('h3', project.name), tech(project))
  const meta = el('div', null, 'meta')
  if (project.current && data.color) {
    const color = button('color', 'Projektfarbe für diesen Arbeitsbereich wählen', 'theme', data.color.name || 'Projektfarbe')
    color.className = 'project-color tone-' + data.color.index
    meta.append(color)
  }
  if (project.git) {
    const git = el('span', project.git.branch + ' · ' + project.git.changes + (project.git.changes === 1 ? ' Änderung' : ' Änderungen'))
    git.prepend(icon('git'))
    git.title = git.textContent
    meta.append(git)
  }
  if (project.errors !== undefined) {
    const errors = el('span', project.errors + ' Fehler', project.errors ? 'failure' : '')
    errors.prepend(icon('errors'))
    meta.append(errors)
  }
  if (project.check) {
    const check = el('span', status(project.check), project.check.signal)
    check.prepend(icon('pulse'))
    check.title = new Date(project.check.time).toLocaleString('de-AT')
    meta.append(check)
  }
  const file = project.file
  const destination = file ? file.name + ' · Z. ' + file.line + ', Sp. ' + file.column : project.parent + ' / ' + project.name
  const target = el('div', destination, 'destination')
  target.prepend(icon(file ? 'file' : 'folder'))
  const note = button('note', project.note ? 'Notiz bearbeiten' : 'Notiz hinzufügen', 'note', project.note || 'Notiz hinzufügen', project)
  if (project.current && !data.trusted) {
    box.append(name, el('p', 'Weiterarbeiten ist im eingeschränkten Modus deaktiviert.'))
    return
  }
  const buttons = el('div', null, 'buttons')
  const resume = button('resume', 'Weiterarbeiten in ' + project.name, 'play', 'Weiterarbeiten', project)
  resume.className = 'primary'
  buttons.append(resume)
  if (has('mission')) buttons.append(button('mission', 'Mission Control öffnen', 'mission', 'Mission Control', project))
  box.append(name, meta, target, note, buttons)
}

function projectList() {
  const list = byId('projects')
  list.replaceChildren()
  const entries = data.projects.filter(item => !group.value || (group.value === '*' ? item.pin : group.value === ':' + item.group))
  entries.sort((a, b) => Number(Boolean(b.pin)) - Number(Boolean(a.pin)))
  for (const item of entries) {
    const row = el('div', null, 'project')
    const pin = button('pin', item.pin ? 'Lösen' : 'Anpinnen', 'pin', '', item)
    pin.setAttribute('aria-pressed', String(Boolean(item.pin)))
    const select = button('select', item.name + ' auswählen', 'project')
    select.setAttribute('aria-pressed', String(item.key === selected))
    const label = el('div')
    label.append(el('strong', item.name), el('small', [item.group, item.parent].filter(Boolean).join(' · ')))
    select.append(label, tech(item))
    select.onclick = () => {
      selected = item.key
      detail()
      for (const b of list.querySelectorAll('[data-action=select]')) b.setAttribute('aria-pressed', String(b === select))
    }
    row.append(pin, select, button('group', 'Gruppe festlegen', 'group', '', item))
    if (!item.current) row.append(button('here', 'In diesem Fenster öffnen', 'here', '', item))
    row.append(button('window', 'In neuem Fenster öffnen', 'window', '', item), button('remove', 'Aus Launchpad entfernen', 'close', '', item))
    list.append(row)
  }
  if (!entries.length) list.append(el('p', 'Keine Projekte in dieser Auswahl.'))
}
const kinds = { Frontend: 'Terminal', Backend: 'Mission Control', Debugging: 'Pulse + Circuit', Review: 'Git + Probleme' }

function presets(project) {
  const box = byId('presets')
  const canSave = project?.current && data.trusted
  box.replaceChildren(heading('Arbeitsansichten', canSave && button('save', 'Ansicht speichern', 'plus', 'Speichern', project)))
  if (!project?.presets?.length) {
    if (!canSave) return box.append(el('p', 'Öffne das Projekt, um seine Tabs als Ansicht zu speichern.'))
    box.append(el('p', 'Tabs mit passenden Werkzeugen speichern'))
    const grid = el('div', null, 'templates')
    for (const [kind, tool] of Object.entries(kinds)) {
      const item = button('save', kind + ' speichern · ' + tool, null, kind, project, { kind })
      item.append(el('small', tool))
      grid.append(item)
    }
    box.append(grid)
    return
  }
  for (const view of project.presets) {
    const row = el('div', null, 'saved')
    const item = button('preset', view.name + ' wiederherstellen', 'view', view.name, project, { preset: view.id })
    item.append(el('small', view.count + (view.count === 1 ? ' Tab' : ' Tabs') + ' · ' + kinds[view.kind]))
    row.append(item, button('forget', 'Ansicht entfernen', 'close', '', project, { preset: view.id }))
    box.append(row)
  }
}

function tools(active) {
  const box = byId('tools')
  const hints = {
    mission: 'Dienste & Ports', pulse: status(active?.check), preflight: 'Aufgaben wählen',
    circuit: active?.symbol ? active.symbol + '()' : 'Graph öffnen',
    assist: active?.current && data.translationTasks ? data.translationTasks.missing + ' Lücken · ' + data.translationTasks.proposals + ' Vorschläge' : 'Übersetzungsaufgaben',
    radar: active?.radar ? active.radar + ' Hinweise' : 'Übersetzungen prüfen',
    theme: 'Farbdesign', motion: 'Lichtspuren', icons: 'Dateisymbole'
  }
  box.replaceChildren()
  const names = { preflight: 'Preflight', theme: 'Theme', icons: 'Icons' }
  const utilities = el('div', null, 'utilities')
  for (const { id, title, project } of data.actions) {
    if (!hints[id]) continue
    const tool = button(id, title, id, names[id] || title, project ? active : undefined)
    if (['theme', 'motion', 'icons'].includes(id)) {
      tool.lastChild.textContent = names[id] || hints[id]
      utilities.append(tool)
      continue
    }
    tool.append(el('small', hints[id], id === 'pulse' ? active?.check?.signal : ''), icon('window'))
    box.append(tool)
  }
  if (!box.childElementCount) box.append(el('p', 'Projektwerkzeuge sind in einem lokalen, vertrauenswürdigen Projekt mit den passenden Erweiterungen verfügbar.'))
  box.append(utilities)
}

function detail() {
  const project = data.projects.find(item => item.key === selected)
  summary(project)
  presets(project)
  tools(project)
  highlight(Math.max(0, data.projects.indexOf(project)), project?.check?.signal)
  vscode.setState({ selected, paused })
}

function filter() {
  const results = byId('results')
  const term = search.value.trim().toLocaleLowerCase()
  if (!data) return
  byId('home').hidden = !!term
  results.hidden = !term
  results.replaceChildren()
  if (!term) return
  for (const item of data.projects) {
    if ([item.name, item.group, item.parent, item.git?.branch, item.file?.name, ...(item.tech || [])].some(value => value?.toLocaleLowerCase().includes(term))) {
      results.append(button('resume', item.name, 'folder', item.name, item))
      results.lastChild.append(el('small', [item.group, item.parent].filter(Boolean).join(' · ')))
    }
    for (const preset of item.presets || []) {
      if (preset.name.toLocaleLowerCase().includes(term)) results.append(button('preset', preset.name, 'view', preset.name + ' · ' + item.name, item, { preset: preset.id }))
    }
  }
  for (const { id, title, project } of data.actions) {
    if ((title + ' ' + id).toLocaleLowerCase().includes(term)) results.append(button(id, title, id, title, project ? data.projects.find(p => p.key === selected) : undefined))
  }
  if (!results.childElementCount) results.append(el('p', 'Keine Treffer.'))
}

byId('find').prepend(icon('search'))
byId('quick').onclick = () => vscode.postMessage({ action: 'search' })
group.onchange = projectList
search.oninput = filter
search.onkeydown = event => {
  if (event.key === 'Enter') byId('results').querySelector('button')?.click()
}
pause.addEventListener('click', () => vscode.setState({ selected, paused }))
window.addEventListener('message', event => {
  data = event.data
  selected ??= stored?.selected
  if (!data.projects.some(item => item.key === selected)) selected = (data.projects.find(item => item.current) || data.projects[0])?.key
  const value = group.value
  group.replaceChildren(new Option('Alle Projekte', ''), new Option('Favoriten', '*'))
  for (const name of new Set(data.projects.map(item => item.group).filter(Boolean))) group.add(new Option(name, ':' + name))
  group.value = [...group.options].some(option => option.value === value) ? value : ''
  const shortcuts = byId('shortcuts')
  shortcuts.replaceChildren()
  for (const { id, title } of data.actions.slice(0, 3)) shortcuts.append(button(id, title, id, title))
  detail()
  projectList()
  filter()
  byId('history').replaceChildren()
  if (data.projects.length) byId('history').append(button('clear', 'Verlauf leeren', null, 'Verlauf leeren'))
})
vscode.postMessage({ action: 'ready' })
