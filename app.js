const state = {
  equipment: [
    { id: "t-1", name: "65HP Tractor", category: "Tractor", location: "Punjab", pricePerDay: 65, unit: "USD", available: true },
    { id: "h-1", name: "Combine Harvester", category: "Harvester", location: "Haryana", pricePerDay: 240, unit: "USD", available: true },
    { id: "p-1", name: "Disc Plough", category: "Plough", location: "Uttar Pradesh", pricePerDay: 45, unit: "USD", available: true },
    { id: "s-1", name: "Seed Drill", category: "Seeder", location: "Madhya Pradesh", pricePerDay: 55, unit: "USD", available: true },
    { id: "sp-1", name: "Boom Sprayer", category: "Sprayer", location: "Gujarat", pricePerDay: 50, unit: "USD", available: true },
    { id: "b-1", name: "Round Baler", category: "Baler", location: "Rajasthan", pricePerDay: 90, unit: "USD", available: true },
    { id: "t-2", name: "90HP Tractor", category: "Tractor", location: "Telangana", pricePerDay: 85, unit: "USD", available: true },
    { id: "o-1", name: "Rotavator", category: "Other", location: "Bihar", pricePerDay: 40, unit: "USD", available: true }
  ],
  filters: { search: "", category: "", location: "" },
  bookings: [],
  user: null,
  pendingEquipId: null,
  token: null
}

function formatCurrency(n, unit) { return new Intl.NumberFormat(undefined, { style: "currency", currency: unit === "USD" ? "USD" : unit }).format(n) }
function daysBetween(a, b) { const ms = 24*60*60*1000; const d1 = new Date(a); const d2 = new Date(b); const diff = Math.round((d2 - d1) / ms) + 1; return diff > 0 ? diff : 0 }

function loadBookings() {
  try { const raw = localStorage.getItem("agrirent_bookings"); state.bookings = raw ? JSON.parse(raw) : [] } catch { state.bookings = [] }
}
function saveBookings() { localStorage.setItem("agrirent_bookings", JSON.stringify(state.bookings)) }

function loadUser() {
  try { const raw = localStorage.getItem("agrirent_user"); state.user = raw ? JSON.parse(raw) : null } catch { state.user = null }
  try { const tok = localStorage.getItem("agrirent_token"); state.token = tok || null } catch { state.token = null }
}
function saveUser() { localStorage.setItem("agrirent_user", JSON.stringify(state.user)); if (state.token) localStorage.setItem("agrirent_token", state.token) }
function logout() { state.user = null; saveUser(); updateAuthUI(); setView("home") }

function updateAuthUI() {
  const btn = document.getElementById("authBtn")
  if (!btn) return
  if (state.user) { btn.textContent = "Logout"; btn.className = "ghost"; btn.onclick = () => logout() }
  else { btn.textContent = "Login"; btn.className = "primary"; btn.onclick = () => setView("login") }
}

function renderList() {
  const list = document.getElementById("equipment-list")
  list.innerHTML = ""
  const items = state.equipment.filter(e => {
    const s = state.filters.search.toLowerCase()
    const lc = state.filters.location.toLowerCase()
    const matchSearch = !s || e.name.toLowerCase().includes(s)
    const matchCategory = !state.filters.category || e.category === state.filters.category
    const matchLocation = !lc || e.location.toLowerCase().includes(lc)
    return matchSearch && matchCategory && matchLocation
  })
  items.forEach(e => {
    const card = document.createElement("div")
    card.className = "card"
    const head = document.createElement("div")
    head.className = "card-head"
    const title = document.createElement("div")
    title.className = "card-title"
    title.textContent = e.name
    const badge = document.createElement("div")
    badge.className = "badge"
    badge.textContent = e.category
    head.appendChild(title)
    head.appendChild(badge)
    const meta = document.createElement("div")
    meta.className = "card-meta"
    const loc = document.createElement("div")
    loc.textContent = e.location
    const price = document.createElement("div")
    price.textContent = formatCurrency(e.pricePerDay, e.unit) + "/day"
    meta.appendChild(loc)
    meta.appendChild(price)
    const actions = document.createElement("div")
    actions.className = "card-actions"
    const book = document.createElement("button")
    book.className = "primary"
    book.textContent = "Book"
    book.onclick = () => {
      if (!state.user) { state.pendingEquipId = e.id; setView("login"); return }
      openModal(e)
    }
    actions.appendChild(book)
    card.appendChild(head)
    card.appendChild(meta)
    card.appendChild(actions)
    list.appendChild(card)
  })
}

function attachFilters() {
  const search = document.getElementById("search")
  const category = document.getElementById("category")
  const location = document.getElementById("location")
  search.addEventListener("input", e => { state.filters.search = e.target.value; renderList() })
  category.addEventListener("change", e => { state.filters.category = e.target.value; renderList() })
  location.addEventListener("input", e => { state.filters.location = e.target.value; renderList() })
}

function openModal(equip) {
  const modal = document.getElementById("modal")
  const title = document.getElementById("modalTitle")
  const equipId = document.getElementById("equipmentId")
  const rateValue = document.getElementById("rateValue")
  const daysValue = document.getElementById("daysValue")
  const totalValue = document.getElementById("totalValue")
  title.textContent = equip.name
  equipId.value = equip.id
  rateValue.textContent = formatCurrency(equip.pricePerDay, equip.unit) + "/day"
  daysValue.textContent = "—"
  totalValue.textContent = "—"
  modal.setAttribute("aria-hidden", "false")
}
function closeModal() {
  document.getElementById("modal").setAttribute("aria-hidden", "true")
}

function recomputePrice() {
  const id = document.getElementById("equipmentId").value
  const equip = state.equipment.find(e => e.id === id)
  const s = document.getElementById("startDate").value
  const e = document.getElementById("endDate").value
  const d = s && e ? daysBetween(s, e) : 0
  document.getElementById("daysValue").textContent = String(d)
  const total = d * (equip ? equip.pricePerDay : 0)
  document.getElementById("totalValue").textContent = equip ? formatCurrency(total, equip.unit) : "—"
}

function submitBooking(evt) {
  evt.preventDefault()
  const id = document.getElementById("equipmentId").value
  const equip = state.equipment.find(e => e.id === id)
  const start = document.getElementById("startDate").value
  const end = document.getElementById("endDate").value
  const name = document.getElementById("renterName").value.trim()
  const phone = document.getElementById("renterPhone").value.trim()
  const notes = document.getElementById("notes").value.trim()
  const days = daysBetween(start, end)
  if (!equip || !start || !end || !name || !phone || days <= 0) return
  const total = days * equip.pricePerDay
  const localBooking = { id: String(Date.now()), equipmentId: equip.id, equipmentName: equip.name, start, end, name, phone, notes, days, rate: equip.pricePerDay, unit: equip.unit, total, status: "Requested", userPhone: state.user ? state.user.phone : phone }
  ;(async () => {
    let created = null
    if (isOnline()) {
      created = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ equipmentId: equip.id, start, end, name, phone, notes }) })
    }
    const booking = created || localBooking
    state.bookings.unshift(booking)
    saveBookings()
    renderBookings()
    closeModal()
  })()
}

function renderBookings() {
  const list = document.getElementById("bookingsList")
  list.innerHTML = ""
  ;(async () => {
    if (state.user && isOnline()) {
      const remote = await apiFetch("/api/bookings")
      if (remote) { state.bookings = remote; saveBookings() }
    }
    if (!state.bookings.length) { list.innerHTML = "<div class=muted>No requests yet</div>"; return }
    state.bookings.forEach(b => {
      const card = document.createElement("div")
      card.className = "booking-card"
      const title = document.createElement("div")
      title.textContent = b.equipmentName
      const r1 = document.createElement("div")
      r1.className = "booking-row"
      r1.innerHTML = `<div>${b.start} → ${b.end}</div><div>${b.days} days</div>`
      const r2 = document.createElement("div")
      r2.className = "booking-row"
      r2.innerHTML = `<div>${b.name}</div><div>${formatCurrency(b.total, b.unit)}</div>`
      const r3 = document.createElement("div")
      r3.className = "booking-row"
      const statusSel = document.createElement("select")
      ;["Requested","Confirmed","In Progress","Completed","Canceled"].forEach(s => { const o = document.createElement("option"); o.value = s; o.textContent = s; if (b.status === s) o.selected = true; statusSel.appendChild(o) })
      statusSel.onchange = async () => {
        b.status = statusSel.value
        saveBookings()
        if (state.user && isOnline()) await apiFetch(`/api/bookings/${b.id}/status`, { method: "PUT", body: JSON.stringify({ status: b.status }) })
        renderBookings()
      }
      const statusWrap = document.createElement("div")
      statusWrap.appendChild(statusSel)
      const statusLbl = document.createElement("div")
      statusLbl.textContent = "Status"
      statusLbl.className = "muted"
      r3.appendChild(statusLbl)
      r3.appendChild(statusWrap)
      const del = document.createElement("button")
      del.className = "ghost"
      del.textContent = "Remove"
      del.onclick = () => { state.bookings = state.bookings.filter(x => x.id !== b.id); saveBookings(); renderBookings() }
      card.appendChild(title)
      card.appendChild(r1)
      card.appendChild(r2)
      card.appendChild(r3)
      card.appendChild(del)
      list.appendChild(card)
    })
  })()
}

function toggleBookings(open) {
  const panel = document.getElementById("bookingsPanel")
  panel.setAttribute("aria-hidden", open ? "false" : "true")
}

function setView(v) {
  const views = document.querySelectorAll('[data-view]')
  views.forEach(el => el.hidden = true)
  const home = document.getElementById("view-home")
  const login = document.getElementById("view-login")
  const track = document.getElementById("view-track")
  if (v === "home") { home.hidden = false }
  if (v === "login") { login.hidden = false }
  if (v === "track") { track.hidden = false }
}

function handleLoginSubmit(e) {
  e.preventDefault()
  const phone = document.getElementById("loginPhone").value.trim()
  const password = document.getElementById("loginPassword").value
  if (!phone || !password) return
  ;(async () => {
    let u = null
    let resp = null
    if (isOnline()) resp = await apiFetch("/api/login", { method: "POST", body: JSON.stringify({ phone, password }) })
    if (resp && resp.user && resp.token) { u = resp.user; state.token = resp.token }
    else {
      const users = JSON.parse(localStorage.getItem("agrirent_users") || "[]")
      const user = users.find(u => u.phone === phone && u.password === password)
      if (!user) return
      u = user
    }
    state.user = u
    saveUser()
    updateAuthUI()
    setView("home")
    if (state.pendingEquipId) {
      const eq = state.equipment.find(x => x.id === state.pendingEquipId)
      state.pendingEquipId = null
      if (eq) openModal(eq)
    }
  })()
}

function handleRegisterSubmit(e) {
  e.preventDefault()
  const name = document.getElementById("regName").value.trim()
  const phone = document.getElementById("regPhone").value.trim()
  const password = document.getElementById("regPassword").value
  if (!name || !phone || !password) return
  ;(async () => {
    let u = null
    let resp = null
    if (isOnline()) resp = await apiFetch("/api/register", { method: "POST", body: JSON.stringify({ name, phone, password }) })
    if (resp && resp.user && resp.token) { u = resp.user; state.token = resp.token }
    else {
      const users = JSON.parse(localStorage.getItem("agrirent_users") || "[]")
      if (users.some(x => x.phone === phone)) return
      const user = { name, phone, password }
      users.push(user)
      localStorage.setItem("agrirent_users", JSON.stringify(users))
      u = user
    }
    state.user = u
    saveUser()
    updateAuthUI()
    setView("home")
  })()
}

function trackSearch() {
  const id = document.getElementById("trackId").value.trim()
  const phone = document.getElementById("trackPhone").value.trim().toLowerCase()
  const res = state.bookings.find(b => (id && b.id === id) || (phone && b.userPhone.toLowerCase() === phone))
  const box = document.getElementById("trackResult")
  box.innerHTML = ""
  if (!res) { box.innerHTML = "<div class=muted>No matching request</div>"; return }
  const card = document.createElement("div")
  card.className = "booking-card"
  const t = document.createElement("div")
  t.textContent = res.equipmentName
  const r = document.createElement("div")
  r.className = "booking-row"
  r.innerHTML = `<div>ID: ${res.id}</div><div>${res.status}</div>`
  const d = document.createElement("div")
  d.className = "booking-row"
  d.innerHTML = `<div>${res.start} → ${res.end}</div><div>${formatCurrency(res.total, res.unit)}</div>`
  card.appendChild(t)
  card.appendChild(r)
  card.appendChild(d)
  box.appendChild(card)
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = String(new Date().getFullYear())
  loadBookings()
  loadUser()
  renderBookings()
  attachFilters()
  renderList()
  document.getElementById("openBookings").onclick = () => toggleBookings(true)
  document.getElementById("closeBookings").onclick = () => toggleBookings(false)
  document.getElementById("closeModal").onclick = closeModal
  document.getElementById("modalBackdrop").onclick = closeModal
  document.getElementById("bookingForm").addEventListener("submit", submitBooking)
  document.getElementById("startDate").addEventListener("change", recomputePrice)
  document.getElementById("endDate").addEventListener("change", recomputePrice)
  document.getElementById("authBtn").onclick = () => setView("login")
  document.getElementById("trackBtn").onclick = () => setView("track")
  const showReg = document.getElementById("showRegister")
  const regCard = document.getElementById("registerCard")
  if (showReg && regCard) showReg.onclick = () => { regCard.hidden = !regCard.hidden }
  const lf = document.getElementById("loginForm")
  const rf = document.getElementById("registerForm")
  if (lf) lf.addEventListener("submit", handleLoginSubmit)
  if (rf) rf.addEventListener("submit", handleRegisterSubmit)
  const ts = document.getElementById("trackSearch")
  if (ts) ts.onclick = trackSearch
  updateAuthUI()
  setView("home")
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {})
})
function isOnline() { return typeof navigator !== "undefined" ? navigator.onLine : true }
async function apiFetch(path, opts = {}) {
  try {
    const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {})
    if (state.token) headers["Authorization"] = `Bearer ${state.token}`
    const res = await fetch(path, Object.assign({}, opts, { headers }))
    if (!res.ok) return null
    return await res.json()
  } catch { return null }
}