import type { NextApiRequest, NextApiResponse } from "next"
import { prisma } from "@/lib/prisma"
import { verify } from "@/lib/jwt"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const auth = req.headers.authorization || ""
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null
  const user = token ? verify(token) : null
  if (!user) return res.status(401).json({ error: "unauthorized" })
  const id = String(req.query.id)
  if (req.method === "GET") {
    const b = await prisma.booking.findFirst({ where: { id, userPhone: user.phone } })
    if (!b) return res.status(404).json({ error: "not_found" })
    return res.status(200).json(b)
  }
  if (req.method === "PUT") {
    const allowed = ["Requested","Confirmed","In Progress","Completed","Canceled"]
    const { status } = req.body || {}
    if (!allowed.includes(status)) return res.status(400).json({ error: "bad_status" })
    const b = await prisma.booking.findFirst({ where: { id, userPhone: user.phone } })
    if (!b) return res.status(404).json({ error: "not_found" })
    const updated = await prisma.booking.update({ where: { id }, data: { status } })
    return res.status(200).json(updated)
  }
  return res.status(405).end()
}