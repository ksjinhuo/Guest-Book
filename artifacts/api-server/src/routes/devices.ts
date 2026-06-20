import { Router } from "express";

const router = Router();

interface DeviceEntry {
  name: string;
  lastSeen: number;
}

const onlineDevices = new Map<string, DeviceEntry>();

// Expire devices that haven't checked in for 35 seconds
setInterval(() => {
  const cutoff = Date.now() - 35_000;
  for (const [id, d] of onlineDevices) {
    if (d.lastSeen < cutoff) onlineDevices.delete(id);
  }
}, 10_000);

router.post("/devices/hello", (req, res) => {
  const { deviceId, name } = req.body ?? {};
  if (!deviceId || !name) {
    res.status(400).json({ error: "deviceId and name required" });
    return;
  }
  onlineDevices.set(String(deviceId), { name: String(name), lastSeen: Date.now() });
  res.json({ status: "ok" });
});

router.get("/devices", (_req, res) => {
  const list = Array.from(onlineDevices.values()).map((d) => ({
    name: d.name,
    lastSeen: new Date(d.lastSeen).toISOString(),
  }));
  res.json(list);
});

export default router;
