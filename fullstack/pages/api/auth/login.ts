import type { NextApiRequest, NextApiResponse } from "next"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"
import { sign } from "@/lib/jwt"

function verify(pw: string, stored: string) {
  const [salt, hash] = stored.split(":")
  const test = crypto.scryptSync(pw, salt, 64).toString("hex")
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(test, "hex"))
}
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end()
  const { phone, password } = req.body || {}
  const user = await prisma.user.findUnique({ where: { phone } })
  if (!user || !verify(password, user.password)) return res.status(401).json({ error: "invalid" })
  const payload = { sub: user.id, name: user.name, phone: user.phone, role: user.role, iat: Date.now(), exp: Date.now() + 7*24*60*60*1000 }
  return res.status(200).json({ token: sign(payload), user: { id: user.id, name: user.name, phone: user.phone, role: user.role } })
}