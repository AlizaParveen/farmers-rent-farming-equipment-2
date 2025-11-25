import type { NextApiRequest, NextApiResponse } from "next"
import { prisma } from "@/lib/prisma"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    let eq = await prisma.equipment.findMany()
    if (!eq.length) {
      await prisma.equipment.createMany({ data: [
        { id: "t-1", name: "65HP Tractor", category: "Tractor", location: "Punjab", pricePerDay: 65, unit: "USD", available: true },
        { id: "h-1", name: "Combine Harvester", category: "Harvester", location: "Haryana", pricePerDay: 240, unit: "USD", available: true },
        { id: "p-1", name: "Disc Plough", category: "Plough", location: "Uttar Pradesh", pricePerDay: 45, unit: "USD", available: true },
        { id: "s-1", name: "Seed Drill", category: "Seeder", location: "Madhya Pradesh", pricePerDay: 55, unit: "USD", available: true },
        { id: "sp-1", name: "Boom Sprayer", category: "Sprayer", location: "Gujarat", pricePerDay: 50, unit: "USD", available: true },
        { id: "b-1", name: "Round Baler", category: "Baler", location: "Rajasthan", pricePerDay: 90, unit: "USD", available: true },
        { id: "t-2", name: "90HP Tractor", category: "Tractor", location: "Telangana", pricePerDay: 85, unit: "USD", available: true },
        { id: "o-1", name: "Rotavator", category: "Other", location: "Bihar", pricePerDay: 40, unit: "USD", available: true }
      ] })
      eq = await prisma.equipment.findMany()
    }
    return res.status(200).json(eq)
  }
  return res.status(405).end()
}