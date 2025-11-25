const http = require("http")
const fs = require("fs")
const path = require("path")
const crypto = require("crypto")
const { URL } = require("url")

const PORT = process.env.PORT || 8080
const DATA_PATH = path.join(process.cwd(), "data.json")
const SECRET = process.env.AGRIRENT_SECRET || crypto.randomBytes(32).toString("hex")

function readData() {
  if (!fs.existsSync(DATA_PATH)) {
    const seed = {
      users: [],
      bookings: [],
      equipment: [
        { id: "t-1", name: "65HP Tractor", category: "Tractor", location: "Punjab", pricePerDay: 65, unit: "USD", available: true },
        { id: "h-1", name: "Combine Harvester", category: "Harvester", location: "Haryana", pricePerDay: 240, unit: "USD", available: true },
        { id: "p-1", name: "Disc Plough", category: "Plough", location: "Uttar Pradesh", pricePerDay: 45, unit: "USD", available: true },
        { id: "s-1", name: "Seed Drill", category: "Seeder", location: "Madhya Pradesh", pricePerDay: 55, unit: "USD", available: true },
        { id: "sp-1", name: "Boom Sprayer", category: "Sprayer", location: "Gujarat", pricePerDay: 50, unit: "USD", available: true },
        { id: "b-1", name: "Round Baler", category: "Baler", location: "Rajasthan", pricePerDay: 90, unit: "USD", available: true },
        { id: "t-2", name: "90HP Tractor", category: "Tractor", location: "Telangana", pricePerDay: 85, unit: "USD", available: true },
        { id: "o-1", name: "Rotavator", category: "Other", location: "Bihar", pricePerDay: 40, unit: "USD", available: true }
      ]
    }
    fs.writeFileSync(DATA_PATH, JSON.stringify(seed, null, 2))
  }
  return JSON.parse(fs.readFileSync(DATA_PATH, "utf8"))
}
function writeData(d) { fs.writeFileSync(DATA_PATH, JSON.stringify(d, null, 2)) }

function hashPassword(pw, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex")
  return `${salt}:${hash}`
}
function verifyPassword(pw, stored) {
  const [salt, hash] = stored.split(":")
  const test = crypto.scryptSync(pw, salt, 64).toString("hex")
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(test, "hex"))
}
function sign(payload) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url")
  const sig = crypto.createHmac("sha256", SECRET).update(`${header}.${body}`).digest("base64url")
  return `${header}.${body}.${sig}`
}
function verify(token) {
  try {
    const [h, b, s] = token.split(".")
    const expSig = crypto.createHmac("sha256", SECRET).update(`${h}.${b}`).digest("base64url")
    if (s !== expSig) return null
    const payload = JSON.parse(Buffer.from(b, "base64url"))
    if (payload.exp && Date.now() > payload.exp) return null
    return payload
  } catch { return null }
}
function json(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json" })
  res.end(JSON.stringify(obj))
}
function notFound(res) { res.writeHead(404); res.end("Not Found") }

function requireAuth(req) {
  const auth = req.headers["authorization"] || ""
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null
  const payload = token ? verify(token) : null
  return payload
}

function serveStatic(req, res, urlObj) {
  let p = urlObj.pathname
  if (p === "/") p = "/index.html"
  const filePath = path.join(process.cwd(), p)
  if (!filePath.startsWith(process.cwd())) return notFound(res)
  fs.readFile(filePath, (err, data) => {
    if (err) return notFound(res)
    const ext = path.extname(filePath).toLowerCase()
    const types = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".json": "application/json" }
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" })
    res.end(data)
  })
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`)
  if (urlObj.pathname.startsWith("/api/")) {
    const chunks = []
    req.on("data", c => chunks.push(c))
    req.on("end", () => {
      const bodyStr = Buffer.concat(chunks).toString("utf8")
      const body = bodyStr ? JSON.parse(bodyStr) : {}
      if (req.method === "GET" && urlObj.pathname === "/api/equipment") {
        const data = readData()
        return json(res, 200, data.equipment)
      }
      if (req.method === "POST" && urlObj.pathname === "/api/register") {
        const { name, phone, password } = body || {}
        if (!name || !phone || !password) return json(res, 400, { error: "missing" })
        const data = readData()
        if (data.users.some(u => u.phone === phone)) return json(res, 409, { error: "exists" })
        const user = { id: crypto.randomUUID(), name, phone, password: hashPassword(password) }
        data.users.push(user)
        writeData(data)
        const payload = { sub: user.id, name: user.name, phone: user.phone, iat: Date.now(), exp: Date.now() + 7*24*60*60*1000 }
        return json(res, 200, { token: sign(payload), user: { id: user.id, name: user.name, phone: user.phone } })
      }
      if (req.method === "POST" && urlObj.pathname === "/api/login") {
        const { phone, password } = body || {}
        const data = readData()
        const user = data.users.find(u => u.phone === phone)
        if (!user || !verifyPassword(password, user.password)) return json(res, 401, { error: "invalid" })
        const payload = { sub: user.id, name: user.name, phone: user.phone, iat: Date.now(), exp: Date.now() + 7*24*60*60*1000 }
        return json(res, 200, { token: sign(payload), user: { id: user.id, name: user.name, phone: user.phone } })
      }
      if (req.method === "GET" && urlObj.pathname === "/api/bookings") {
        const payload = requireAuth(req)
        if (!payload) return json(res, 401, { error: "unauthorized" })
        const data = readData()
        const me = payload.phone
        return json(res, 200, data.bookings.filter(b => b.userPhone === me))
      }
      if (req.method === "POST" && urlObj.pathname === "/api/bookings") {
        const payload = requireAuth(req)
        if (!payload) return json(res, 401, { error: "unauthorized" })
        const { equipmentId, start, end, name, phone, notes } = body || {}
        const data = readData()
        const equip = data.equipment.find(e => e.id === equipmentId)
        if (!equip) return json(res, 404, { error: "no_equipment" })
        const ms = 24*60*60*1000
        const d1 = new Date(start)
        const d2 = new Date(end)
        const days = Math.round((d2 - d1) / ms) + 1
        if (!start || !end || !name || !phone || days <= 0) return json(res, 400, { error: "invalid" })
        const total = days * equip.pricePerDay
        const booking = { id: String(Date.now()), equipmentId: equip.id, equipmentName: equip.name, start, end, name, phone, notes: (notes || ""), days, rate: equip.pricePerDay, unit: equip.unit, total, status: "Requested", userPhone: payload.phone }
        data.bookings.unshift(booking)
        writeData(data)
        return json(res, 200, booking)
      }
      if (req.method === "GET" && urlObj.pathname.startsWith("/api/bookings/") && urlObj.pathname.endsWith("/status") === false) {
        const id = urlObj.pathname.split("/").pop()
        const payload = requireAuth(req)
        if (!payload) return json(res, 401, { error: "unauthorized" })
        const data = readData()
        const b = data.bookings.find(x => x.id === id && x.userPhone === payload.phone)
        if (!b) return json(res, 404, { error: "not_found" })
        return json(res, 200, b)
      }
      if (req.method === "PUT" && urlObj.pathname.startsWith("/api/bookings/") && urlObj.pathname.endsWith("/status")) {
        const parts = urlObj.pathname.split("/")
        const id = parts[3]
        const payload = requireAuth(req)
        if (!payload) return json(res, 401, { error: "unauthorized" })
        const allowed = ["Requested","Confirmed","In Progress","Completed","Canceled"]
        const { status } = body || {}
        if (!allowed.includes(status)) return json(res, 400, { error: "bad_status" })
        const data = readData()
        const b = data.bookings.find(x => x.id === id && x.userPhone === payload.phone)
        if (!b) return json(res, 404, { error: "not_found" })
        b.status = status
        writeData(data)
        return json(res, 200, b)
      }
      return notFound(res)
    })
  } else {
    serveStatic(req, res, urlObj)
  }
})

server.listen(PORT, () => {
  console.log(`AgriRent server listening on http://localhost:${PORT}`)
})