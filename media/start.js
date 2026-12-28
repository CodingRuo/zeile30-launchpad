const vscode = acquireVsCodeApi()
const terrain = document.getElementById('terrain')
for (let i = 1; i <= 28; i++) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const y = i * 5
  line.setAttribute('d', `M${251 - i * 3} 226 L${326 + i * 2} ${150 + y} L${372 + i} ${196 + y} L${483 + i} ${85 + y} L${527 + i * 2} ${129 + y} L${619 + i * 3} ${37 + y} L${725 + i} ${143 + y} L${790 + i} ${78 + y} L900 250`)
  terrain.append(line)
}

for (const button of document.querySelectorAll('[data-action]')) {
  button.onclick = () => vscode.postMessage({ action: button.dataset.action })
}

window.addEventListener('message', ({ data }) => {
  const projects = document.getElementById('projects')
  projects.replaceChildren()
  document.querySelector('[data-action=mission]').hidden = !data.mission
  document.querySelector('[data-action=clear]').hidden = !data.projects.length
  if (!data.projects.length) {
    projects.textContent = 'Öffne einen lokalen Ordner. Hier erscheinen deine letzten acht Projekte ab der Installation.'
  }
  data.projects.forEach(({ name, parent }, index) => {
    const button = document.createElement('button')
    const label = document.createElement('strong')
    const location = document.createElement('small')
    button.title = name + ' in neuem Fenster öffnen · ' + parent
    label.textContent = name
    location.textContent = parent
    button.append(label, location)
    button.onclick = () => vscode.postMessage({ action: 'project', index })
    projects.append(button)
  })
})
vscode.postMessage({ action: 'ready' })
