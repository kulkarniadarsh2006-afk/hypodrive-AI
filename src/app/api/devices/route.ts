import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { CGM_PROVIDERS } from "@/lib/cgm-provider";
import { createDeviceDisconnectAlert } from "@/lib/alert-engine";
import { BRAND, STRICT_MESSAGES } from "@/lib/constants";
import { newId, nowIso, readDb, recordProfileChange, writeDb } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = readDb();
  const devices = db.cgm_devices.filter((d) => d.user_id === user.id);
  const connections = db.cgm_device_connections.filter((c) => c.user_id === user.id);
  const virtualDevices = db.virtual_cgm_devices.filter((v) => v.user_id === user.id);
  const activeConnection =
    connections
      .filter((c) => c.status === "connected_virtual" || c.status === "connected_real")
      .sort((a, b) => new Date(b.paired_at).getTime() - new Date(a.paired_at).getTime())[0] ?? null;

  return NextResponse.json({
    devices,
    connections,
    virtualDevices,
    activeConnection,
    providers: CGM_PROVIDERS,
    readingCount: db.glucose_readings.filter((r) => r.user_id === user.id).length,
  });
}

const ActionSchema = z.object({
  action: z.enum(["pair_virtual", "disconnect", "update_site"]),
  attachment_site: z.string().max(80).optional(),
  device_id: z.string().optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid device action" }, { status: 400 });
  }

  const db = readDb();
  const ts = nowIso();

  if (parsed.data.action === "pair_virtual") {
    let device = db.cgm_devices.find(
      (d) => d.user_id === user.id && d.provider_type === "virtual_hd_cgm_01"
    );

    if (!device) {
      const shortCode = user.id.slice(0, 6).toUpperCase();
      device = {
        id: newId(),
        user_id: user.id,
        model_code: BRAND.virtualSensorModel,
        device_name: `${BRAND.virtualSensorModel} — ${BRAND.virtualSensorName}`,
        manufacturer: "HypoDrive AI Software Lab",
        serial_number: `HD01-VIR-${shortCode}`,
        is_virtual: true,
        provider_type: "virtual_hd_cgm_01",
        created_at: ts,
      };
      db.cgm_devices.push(device);
    }

    let virtualMeta = db.virtual_cgm_devices.find((v) => v.device_id === device!.id);
    if (!virtualMeta) {
      virtualMeta = {
        id: newId(),
        device_id: device.id,
        user_id: user.id,
        sensor_identifier: device.serial_number,
        firmware_version: "HD-SIM-1.0.0",
        simulated_battery_pct: 100,
        attachment_site: parsed.data.attachment_site || "Left Upper Arm",
        is_active: true,
        simulation_disclaimer: STRICT_MESSAGES.virtualDisclaimer,
        attached_at: ts,
      };
      db.virtual_cgm_devices.push(virtualMeta);
    } else {
      virtualMeta.is_active = true;
      virtualMeta.attached_at = ts;
      if (parsed.data.attachment_site) virtualMeta.attachment_site = parsed.data.attachment_site;
    }

    // Mark previous active connections disconnected cleanly
    db.cgm_device_connections
      .filter((c) => c.user_id === user.id && c.status === "connected_virtual")
      .forEach((c) => {
        c.status = "disconnected";
        c.disconnected_at = ts;
      });

    const connection = {
      id: newId(),
      user_id: user.id,
      device_id: device.id,
      status: "connected_virtual" as const,
      is_virtual: true,
      paired_at: ts,
      last_heartbeat_at: ts,
      notes: "Virtual software pairing completed. Not a physical Bluetooth sensor.",
    };
    db.cgm_device_connections.unshift(connection);

    recordProfileChange(db, user.id, "virtual_cgm_paired", null, device.serial_number);
    writeDb(db);
    return NextResponse.json({ device, virtualDevice: virtualMeta, connection }, { status: 201 });
  }

  if (parsed.data.action === "disconnect") {
    const active = db.cgm_device_connections.filter(
      (c) => c.user_id === user.id && (c.status === "connected_virtual" || c.status === "connected_real")
    );
    active.forEach((c) => {
      c.status = "disconnected";
      c.disconnected_at = ts;
    });
    db.virtual_cgm_devices
      .filter((v) => v.user_id === user.id)
      .forEach((v) => (v.is_active = false));

    if (active.length > 0) {
      createDeviceDisconnectAlert(db, user.id, BRAND.virtualSensorModel);
      recordProfileChange(db, user.id, "virtual_cgm_status", "connected_virtual", "disconnected");
    }
    writeDb(db);
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "update_site" && parsed.data.attachment_site) {
    const vm = db.virtual_cgm_devices.find((v) => v.user_id === user.id);
    if (vm) {
      vm.attachment_site = parsed.data.attachment_site;
      writeDb(db);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
