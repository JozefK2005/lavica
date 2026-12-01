// Obrazovka QR ŠTÍTKY: #/stitky/L9-P25 = štítok jednej učebne (odkaz z detailu učebne),
// #/stitky = štítky všetkých učební naraz (v appke nie je odkaz, adresu treba zadať ručne).
import { toDataURL } from '../../vendor/qrcode.js'
import { api } from '../data/api.js'
import { backButton, esc, icon, loadingHtml } from '../ui.js'

// odkaz v QR kóde – otvorí priamo detail učebne
export function roomUrl(id) {
  return `${location.origin}${location.pathname}#/u/${encodeURIComponent(id)}`
}

export default function labels(root, roomId) {
  const single = !!roomId
  let buildings = []
  let rooms = null
  let building = 'all'
  const codes = {}

  root.innerHTML = `
    <main class="screen no-nav">
      <div class="topbar no-print">${backButton()}</div>
      <div class="stack no-print" style="gap:8px">
        <h1 style="font-size:30px" id="labels-title">${single ? 'QR kód na dvere' : 'QR štítky na dvere'}</h1>
        <p class="muted" style="margin:0;line-height:1.5">
          ${single ? 'Vytlač ho a nalep k číslu na dverách.' : ''} Kód otvorí detail učebne, funguje aj obyčajným fotoaparátom v mobile bez nainštalovanej appky.
        </p>
        ${single ? '' : '<div class="row" role="group" aria-label="Budova" id="chips" style="flex-wrap:wrap;gap:8px"></div>'}
        <button type="button" class="btn primary block" data-action="print">${icon('print')} Vytlačiť</button>
      </div>
      <div class="labels" id="labels">${loadingHtml()}</div>
    </main>`

  function draw() {
    if (!single) {
      const chip = (code, label) => `<button type="button" class="chip" aria-pressed="${building === code}" data-action="building" data-code="${esc(code)}">${esc(label)}</button>`
      root.querySelector('#chips').innerHTML = chip('all', 'Všetky') + buildings.map((b) => chip(b.code, b.name)).join('')
    }
    if (!rooms) return
    const list = rooms.filter((r) => building === 'all' || r.building === building)
    if (single && !list.length) {
      root.querySelector('#labels').innerHTML = '<p class="muted">Túto učebňu v appke nemáme.</p>'
      return
    }
    root.querySelector('#labels').innerHTML = list
      .map(
        (r) => `
        <div class="label-card">
          ${codes[r.id] ? `<img src="${codes[r.id]}" alt="QR kód učebne ${esc(r.number)}, ${esc(r.buildingName)}">` : '<span style="width:96px;height:96px"></span>'}
          <div class="stack" style="gap:4px">
            <span class="small muted" style="font-weight:600;letter-spacing:0.04em">${esc(r.buildingName.toUpperCase())}</span>
            <b>${esc(r.number)}</b>
            <span class="small muted">Naskenuj: čo tu je a nahlás problém</span>
          </div>
        </div>`
      )
      .join('')
  }

  root.onclick = (e) => {
    const btn = e.target.closest('[data-action]')
    if (!btn) return
    if (btn.dataset.action === 'print') window.print()
    if (btn.dataset.action === 'building') {
      building = btn.dataset.code
      draw()
    }
  }

  Promise.all([api.listBuildings(), api.listRooms()]).then(async ([b, r]) => {
    buildings = b
    rooms = single ? r.filter((room) => room.id === roomId.toUpperCase()) : r
    if (single && rooms[0]) root.querySelector('#labels-title').textContent = `QR kód pre učebňu ${rooms[0].number}`
    draw()
    const urls = await Promise.all(rooms.map((room) => toDataURL(roomUrl(room.id), { margin: 1, width: 240, color: { dark: '#232528', light: '#FFFFFF' } })))
    rooms.forEach((room, i) => (codes[room.id] = urls[i]))
    draw()
  })
}
