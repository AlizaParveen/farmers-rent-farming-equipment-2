import crypto from "crypto"

function getSecret() {
  return process.env.AGRIRENT_SECRET || "dev-secret"
}

function toBase64Url(buf: Buffer) {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "")
}
function fromBase64Url(str: string) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4))
  const s = str.replace(/-/g, "+").replace(/_/g, "/") + pad
  return Buffer.from(s, "base64")
}

export function sign(payload: Record<string, any>) {
  const header = toBase64Url(Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })))
  const body = toBase64Url(Buffer.from(JSON.stringify(payload)))
  const sig = crypto.createHmac("sha256", getSecret()).update(`${header}.${body}`).digest()
  const signature = toBase64Url(sig)
  return `${header}.${body}.${signature}`
}

export function verify(token: string) {
  try {
    const [h, b, s] = token.split(".")
    const expected = toBase64Url(crypto.createHmac("sha256", getSecret()).update(`${h}.${b}`).digest())
    if (s !== expected) return null
    const payload = JSON.parse(fromBase64Url(b).toString("utf8"))
    if (payload.exp && Date.now() > payload.exp) return null
    return payload
  } catch { return null }
}