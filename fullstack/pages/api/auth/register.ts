import type { NextApiRequest, NextApiResponse } from "next"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"
import { sign } from "@/lib/jwt"

function hash(pw: string, salt = crypto.randomBytes(16).toString("hex")) {
  const h = crypto.scryptSync(pw, salt, 64).toString("hex")
  return `${salt}:${h}`
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end()
  const { name, phone, password, role } = req.body || {}
  if (!name || !phone || !password) return res.status(400).json({ error: "missing" })
  const exists = await prisma.user.findUnique({ where: { phone } })
  if (exists) return res.status(409).json({ error: "exists" })
  const user = await prisma.user.create({ data: { name, phone, password: hash(password), role: role || "renter" } })
  const payload = { sub: user.id, name: user.name, phone: user.phone, role: user.role, iat: Date.now(), exp: Date.now() + 7*24*60*60*1000 }
  return res.status(200).json({ token: sign(payload), user: { id: user.id, name: user.name, phone: user.phone, role: user.role } })
}