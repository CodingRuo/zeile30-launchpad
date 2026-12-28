const landscape = document.getElementById('landscape')
const pause = document.getElementById('pause')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const ns = 'http://www.w3.org/2000/svg'
function shape(parent, tag, attributes) {
  const node = document.createElementNS(ns, tag)
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
  parent.append(node)
  return node
}

const scene = shape(landscape, 'svg', { viewBox: '0 0 1040 204', preserveAspectRatio: 'none' })
const mesh = shape(scene, 'g', { class: 'mesh' })
const peaks = [[695, 36], [465, 88], [890, 73], [600, 80], [1000, 115]]
const ridge = [[-50, 180], [190, 179], [265, 172], [340, 138], [365, 142], [410, 107], [435, 112],
  peaks[1], [527, 129], [554, 106], [570, 109], peaks[3], [624, 85], [665, 49], [680, 51], peaks[0],
  [744, 81], [760, 79], [816, 126], [865, 82], [877, 88], peaks[2], [964, 130], peaks[4], [1090, 165]]

// Project each row toward the viewer. Adjacent rows share vertices along the folds.
peaks.push(ridge[5], ridge[17], ridge[3])
const vertices = []
for (let i = 1; i < ridge.length; i++) {
  const [x, y] = ridge[i - 1]
  const [end, height] = ridge[i]
  const count = Math.ceil((end - x) / 13)
  for (let j = 0; j < count; j++) vertices.push([x + (end - x) * j / count, y + (height - y) * j / count])
}
vertices.push(ridge.at(-1))
const lines = []
for (let row = 0; row <= 27; row++) {
  const depth = row / 27
  const points = vertices.map(([x, y]) => {
    const spread = (x - 665) * .28 + Math.sin(x / 33) * 32
    const fold = 22 * Math.sin(x / 56 + depth * 4) + 10 * Math.cos(x / 31 - depth * 6)
    return [Math.round(x + spread * depth), Math.round(y + (247 - y + fold) * depth)]
  })
  lines.push(points)
  shape(mesh, 'polyline', { points: points.join(' '), opacity: .63 - depth * .34 })
}
shape(mesh, 'path', { class: 'grid', d: vertices.map((_, i) => 'M' + lines.map(row => row[i]).join('L')).join('') })
shape(mesh, 'polyline', { points: ridge.join(' '), class: 'ridge' })
for (const [x, y] of peaks) shape(mesh, 'circle', { cx: x, cy: y, r: 2.2, class: 'station' })

const marker = shape(mesh, 'g', { class: 'marker' })
shape(marker, 'circle', { r: 20, opacity: .24 })
shape(marker, 'circle', { r: 10 })
shape(marker, 'circle', { r: 4, class: 'lamp' })
shape(marker, 'path', { d: 'M-28 0h12m32 0h12M0-28v12' })
function highlight(index, signal) {
  const [x, y] = peaks[index % peaks.length]
  marker.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
  scene.dataset.signal = signal || ''
}

for (const [row, duration, offset] of [[0, 11, 0.62], [0, 11, 0.90], [6, 14, 0.46], [13, 17, 0.75]]) {
  const points = lines[row]
  const route = 'M' + points.join('L')
  const distance = points.reduce((length, [x, y], i) => i ? length + Math.hypot(x - points[i-1][0], y - points[i-1][1]) : 0, 0)
  const timing = { dur: duration + 's', begin: -duration * offset + 's', repeatCount: 'indefinite' }
  for (const length of [86, 38, 12]) {
    const tail = shape(mesh, 'path', { d: route, class: 'trail', opacity: 10 / length, 'stroke-dasharray': length + ' ' + distance })
    shape(tail, 'animate', { ...timing, attributeName: 'stroke-dashoffset', from: length, to: length - distance })
  }
  const lamp = shape(mesh, 'g', { class: 'lamp' })
  shape(lamp, 'circle', { r: 7, class: 'halo' })
  shape(lamp, 'circle', { r: 2.6 })
  shape(lamp, 'animateMotion', { ...timing, path: route })
}

let paused = false
let still
function motion() {
  still = paused || reduced.matches || document.body.classList.contains('vscode-reduce-motion') || document.hidden
  if (still) {
    scene.pauseAnimations()
    mesh.removeAttribute('transform')
  } else scene.unpauseAnimations()
  pause.setAttribute('aria-pressed', String(still))
  pause.disabled = still && !paused
  pause.title = pause.disabled ? 'Bewegung im System reduziert' : paused ? 'Animation fortsetzen' : 'Animation pausieren'
  pause.setAttribute('aria-label', pause.title)
  pause.textContent = still ? '▷' : 'Ⅱ'
}
function parallax(event) {
  if (still) return
  const rect = scene.getBoundingClientRect()
  const x = ((event.clientX - rect.x) / rect.width - .5) * 14
  const y = ((event.clientY - rect.y) / rect.height - .5) * 7
  mesh.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
}
scene.addEventListener('pointermove', parallax)
scene.addEventListener('pointerleave', () => mesh.removeAttribute('transform'))
pause.onclick = () => { paused = !paused; motion() }
document.addEventListener('visibilitychange', motion)
reduced.addEventListener('change', motion)
new MutationObserver(motion).observe(document.body, { attributes: true, attributeFilter: ['class'] })
highlight(0)
motion()
