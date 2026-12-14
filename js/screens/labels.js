// Obrazovka QR ŠTÍTKY: #/stitky/L9-P25 = štítok jednej učebne (odkaz z detailu učebne),
// #/stitky = štítky všetkých učební naraz (v appke nie je odkaz, adresu treba zadať ručne).
import { toDataURL } from '../../vendor/qrcode.js'
import { api } from '../data/api.js'
import { backButton, esc, icon, loadingHtml } from '../ui.js'

const MARK = `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFBE3D"/><stop offset="1" stop-color="#FF9500"/></linearGradient></defs><path d="M50 0C77 0 88 0 94 6C100 12 100 23 100 50C100 77 100 88 94 94C88 100 77 100 50 100C23 100 12 100 6 94C0 88 0 77 0 50C0 23 0 12 6 6C12 0 23 0 50 0Z" fill="url(#lg)"/><path d="M35 22V78M35 56H67V78" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`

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
      <div class="labels${single ? ' single' : ''}" id="labels">${loadingHtml()}</div>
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
          ${codes[r.id] ? `<img src="${codes[r.id]}" alt="QR kód učebne ${esc(r.number)}, ${esc(r.buildingName)}">` : '<span class="qr-wait"></span>'}
          <span class="label-bld">${esc(r.buildingName)}</span>
          <b>${esc(r.number)}</b>
          <span class="small muted">Naskenuj: čo tu je a nahlás problém</span>
          <span class="label-brand">${MARK} Lavica</span>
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
