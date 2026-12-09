import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";

interface Vehicle { id: number; kind: "drone" | "ground"; lat: number; lng: number; battery: number; status: string }

export default function App() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const ws = new WebSocket(`ws://${location.host}/ws`);
    ws.onmessage = (e) => { const d = JSON.parse(e.data); setVehicles(d.vehicles); setLog(d.log); };
    return () => ws.close();
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const r = await fetch("/api/command", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    if (!r.ok) setError((await r.json()).error ?? "Command failed");
    else setText("");
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", height: "100vh" }}>
      <MapContainer center={[35.7796, -78.6382]} zoom={12} style={{ height: "100%" }}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
        {vehicles.map((v) => (
          <CircleMarker key={v.id} center={[v.lat, v.lng]} radius={9} pathOptions={{ color: v.kind === "drone" ? "#38bdf8" : "#f59e0b" }}>
            <Tooltip permanent>{v.kind} {v.id}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
      <aside style={{ padding: 12, overflow: "auto" }}>
        <h2>FleetCommand</h2>
        <form onSubmit={send}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="send drones 1 and 2 to north ridge" style={{ width: "100%", padding: 8, boxSizing: "border-box" }} />
        </form>
        {error && <p style={{ color: "#f87171" }}>{error}</p>}
        <h3>Telemetry</h3>
        {vehicles.map((v) => (
          <div key={v.id}>{v.kind} {v.id}: {v.status}, battery {v.battery.toFixed(0)}%</div>
        ))}
        <h3>Mission log</h3>
        {log.map((l, i) => <div key={i} style={{ fontSize: 12 }}>{l}</div>)}
      </aside>
    </div>
  );
}
