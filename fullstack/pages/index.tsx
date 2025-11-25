import { useEffect, useState } from "react"

type Equipment = { id: string; name: string; category: string; location: string; pricePerDay: number; unit: string }

export default function Home() {
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("")
  const [location, setLocation] = useState("")
  useEffect(() => {
    fetch("/api/equipment").then(r => r.json()).then(setEquipment).catch(() => setEquipment([]))
  }, [])
  const items = equipment.filter(e => {
    const s = search.toLowerCase()
    const lc = location.toLowerCase()
    const matchSearch = !s || e.name.toLowerCase().includes(s)
    const matchCategory = !category || e.category === category
    const matchLocation = !lc || e.location.toLowerCase().includes(lc)
    return matchSearch && matchCategory && matchLocation
  })
  return (
    <main style={{ padding: 20 }}>
      <h1>AgriRent</h1>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(3, 1fr)" }}>
        <input placeholder="Search" value={search} onChange={e => setSearch(e.target.value)} />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All</option>
          <option value="Tractor">Tractor</option>
          <option value="Harvester">Harvester</option>
          <option value="Plough">Plough</option>
          <option value="Seeder">Seeder</option>
          <option value="Sprayer">Sprayer</option>
          <option value="Baler">Baler</option>
          <option value="Other">Other</option>
        </select>
        <input placeholder="Location" value={location} onChange={e => setLocation(e.target.value)} />
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(3, 1fr)", marginTop: 12 }}>
        {items.map(e => (
          <div key={e.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>{e.name}</div>
              <div>{e.category}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", color: "#666" }}>
              <div>{e.location}</div>
              <div>{e.pricePerDay} {e.unit}/day</div>
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}