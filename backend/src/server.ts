import express from "express";
import cors from "cors";
import http from "http";
import { WebSocketServer } from "ws";

type Kind = "drone" | "ground";
interface Vehicle {
  id: number; kind: Kind; lat: number; lng: number; battery: number;
  status: "idle" | "moving"; target?: { lat: number; lng: number; name: string };
}

const BASE = { lat: 35.7796, lng: -78.6382 };
const vehicles: Vehicle[] = [1, 2, 3, 4].map((id) => ({
  id, kind: id <= 2 ? "drone" : "ground",
  lat: BASE.lat + id * 0.002, lng: BASE.lng, battery: 100, status: "idle",
}));
const log: string[] = [];

const app = express();
app.use(cors(), express.json());
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

const snapshot = () => JSON.stringify({ vehicles, log: log.slice(-20) });

app.get("/api/fleet", (_req, res) => res.json(vehicles));

app.post("/api/command", async (req, res) => {
  const text: string = req.body?.text ?? "";
  try {
    const r = await fetch(`${process.env.NLP_URL ?? "http://localhost:8000"}/parse`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, vehicle_ids: vehicles.map((v) => v.id), kinds: Object.fromEntries(vehicles.map((v) => [v.id, v.kind])) }),
    });
    const cmd = await r.json();
    if (cmd.error) { log.push(`! ${cmd.error}`); return res.status(400).json(cmd); }
    for (const v of vehicles.filter((v) => cmd.ids.includes(v.id))) {
      if (cmd.action === "goto") { v.target = cmd.target; v.status = "moving"; }
      else if (cmd.action === "hold") { v.target = undefined; v.status = "idle"; }
      else if (cmd.action === "return") { v.target = { ...BASE, name: "base" }; v.status = "moving"; }
    }
    log.push(`> ${text} -> ${cmd.action} [${cmd.ids.join(",")}]`);
    res.json(cmd);
  } catch {
    log.push("! NLP service unreachable");
    res.status(502).json({ error: "NLP service unreachable" });
  }
});

setInterval(() => {
  for (const v of vehicles) {
    if (v.target) {
      const speed = v.kind === "drone" ? 0.0006 : 0.0003;
      const dLat = v.target.lat - v.lat, dLng = v.target.lng - v.lng;
      const dist = Math.hypot(dLat, dLng);
      if (dist < speed) { v.lat = v.target.lat; v.lng = v.target.lng; v.target = undefined; v.status = "idle"; }
      else { v.lat += (dLat / dist) * speed; v.lng += (dLng / dist) * speed; v.battery = Math.max(0, v.battery - 0.05); }
    }
  }
  const msg = snapshot();
  wss.clients.forEach((c) => c.readyState === 1 && c.send(msg));
}, 1000);

server.listen(4000, () => console.log("backend on :4000"));
