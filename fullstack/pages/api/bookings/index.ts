import type { NextApiRequest, NextApiResponse } from "next"
import { prisma } from "@/lib/prisma"
import { verify } from "@/lib/jwt"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const auth = req.headers.authorization || ""
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null
  const user = token ? verify(token) : null
  if (!user) return res.status(401).json({ error: "unauthorized" })
  if (req.method === "GET") {
    const list = await prisma.booking.findMany({ where: { userPhone: user.phone } })
    return res.status(200).json(list)
  }
  if (req.method === "POST") {
    const { equipmentId, start, end, name, phone, notes } = req.body || {}
    const eq = await prisma.equipment.findUnique({ where: { id: equipmentId } })
    if (!eq) return res.status(404).json({ error: "no_equipment" })
    const ms = 24*60*60*1000
    const d1 = new Date(start)
    const d2 = new Date(end)
    const days = Math.round((d2.getTime() - d1.getTime()) / ms) + 1
    if (!start || !end || !name || !phone || days <= 0) return res.status(400).json({ error: "invalid" })
    const total = days * eq.pricePerDay
    const booking = await prisma.booking.create({ data: { equipmentId: eq.id, equipmentName: eq.name, start, end, name, phone, notes: notes || "", days, rate: eq.pricePerDay, unit: eq.unit, total, status: "Requested", userPhone: user.phone } })
    return res.status(200).json(booking)
  }
  return res.status(405).end()
}