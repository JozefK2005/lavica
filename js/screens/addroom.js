import { api } from '../data/api.js'
import { roomBuilding, roomNumber } from '../data/rooms.js'
import { buildingCodeFromName, findBuilding, normalizeRoomNumber, ROOM_NUMBER_RE, ROOM_VERIFY_AFTER } from '../data/view.js'
import { readJSON, writeJSON } from '../lib/storage.js'
import { backButton, esc, go, toast } from '../ui.js'

const LAST_BUILDING = 'ucebne:lastBuilding'
const NEW = '__new__' // „Iná budova“
const FLOORS = ['suterén', 'prízemie', '1. poschodie', '2. poschodie', '3. poschodie', '4. poschodie', '5. poschodie', '6. poschodie']

export default function addRoom(root, prefillId) {
  let buildings = []
  let saving = false
  const form = {
    building: prefillId ? roomBuilding(prefillId) : readJSON(LAST_BUILDING, ''),
    number: prefillId ? roomNumber(prefillId) : '',
    newBuilding: '',
    name: '',
    floor: ''
  }

  function sync() {
    for (const key of ['number', 'newBuilding', 'name', 'floor']) {
      const el = root.querySelector(`[name="${key}"]`)
      if (el) form[key] = el.value
    }
  }

  function draw() {
    sync()
    if (form.building !== NEW && !buildings.some((b) => b.code === form.building)) form.building = buildings[0]?.code || form.building
    root.innerHTML = `
      <main class="screen no-nav">
        <div class="topbar">${backButton()}</div>
        <div class="stack" style="gap:8px">
          <h1 style="font-size:30px">Pridať učebňu</h1>
          <p class="muted" style="margin:0;line-height:1.5">
            Chýba ti v appke učebňa? Pridaj ju. Používať sa dá hneď, overená bude, keď jej existenciu potvrdia ďalší ${ROOM_VERIFY_AFTER - 1} študenti.
          </p>
        </div>

        <form class="stack" id="room-form" novalidate>
          <div class="field">
            <span id="b-label" style="font-size:13px;font-weight:600;color:#33363D">Budova</span>
            <div class="row" role="group" aria-labelledby="b-label" style="flex-wrap:wrap;gap:8px">
              ${buildings.map((b) => `<button type="button" class="chip" aria-pressed="${form.building === b.code}" data-action="building" data-code="${esc(b.code)}">${esc(b.name)}</button>`).join('')}
              <button type="button" class="chip" aria-pressed="${form.building === NEW}" data-action="building" data-code="${NEW}">+ Iná budova</button>
            </div>
          </div>
          ${form.building === NEW ? `
          <div class="field">
            <label for="add-building">Názov budovy</label>
            <input id="add-building" name="newBuilding" class="input" value="${esc(form.newBuilding)}" placeholder="napr. Vazovova 5" maxlength="60">
          </div>` : ''}

          <div class="field">
            <label for="add-number">Číslo učebne</label>
            <input id="add-number" name="number" class="input" value="${esc(form.number)}" placeholder="napr. 147 alebo A534" autocapitalize="characters" maxlength="12">
            <span class="small muted">Tak, ako je napísané na dverách.</span>
          </div>

          <div class="field">
            <label for="add-name">Názov (nepovinné)</label>
            <input id="add-name" name="name" class="input" value="${esc(form.name)}" placeholder="napr. Počítačová učebňa" maxlength="60">
          </div>

          <div class="field">
            <label for="add-floor">Poschodie</label>
            <select id="add-floor" name="floor" class="input">
              <option value="">Neviem</option>
              ${FLOORS.map((f) => `<option value="${f}" ${form.floor === f ? 'selected' : ''}>${f}</option>`).join('')}
            </select>
          </div>

          <button type="submit" class="btn primary block" ${saving || !buildings.length ? 'disabled' : ''}>${saving ? 'Pridávam…' : 'Pridať učebňu'}</button>
        </form>
      </main>`
  }

  async function submit() {
    sync()
    const number = normalizeRoomNumber(form.number)
    const newName = form.newBuilding.trim().replace(/\s+/g, ' ')
    if (!form.building) return toast('Vyber budovu', 'error')
    if (form.building === NEW && (newName.length < 2 || !buildingCodeFromName(newName))) return toast('Napíš názov budovy', 'error')
    if (!number) return toast('Napíš číslo učebne', 'error')
    if (!ROOM_NUMBER_RE.test(number)) return toast('Číslo môže obsahovať len písmená a číslice (najviac 8)', 'error')
    saving = true
    draw()
    try {
      let building = form.building
      if (building === NEW) {
        // ak už taká budova je, použijeme ju; inak ju založíme
        building = findBuilding(buildings, newName)?.code || (await api.addBuilding({ code: buildingCodeFromName(newName), name: newName }))
      }
      const res = await api.addRoom({ building, number, name: form.name.trim(), floor: form.floor })
      writeJSON(LAST_BUILDING, building)
      toast(res.existed ? 'Táto učebňa už v appke je' : 'Učebňa pridaná. Doplň, čo v nej je.')
      go(`/u/${encodeURIComponent(res.id)}`)
    } catch (e) {
      saving = false
      draw()
      toast(e.message || 'Učebňu sa nepodarilo pridať', 'error')
    }
  }

  root.onclick = (e) => {
    const btn = e.target.closest('[data-action="building"]')
    if (!btn) return
    sync()
    form.building = btn.dataset.code
    draw()
  }

  root.onsubmit = (e) => {
    e.preventDefault()
    submit()
  }

  draw()
  api
    .listBuildings()
    .then((b) => {
      buildings = b
      draw()
    })
    .catch((e) => toast(e.message || 'Nepodarilo sa načítať budovy', 'error'))
}
