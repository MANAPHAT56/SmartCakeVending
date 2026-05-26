import mqtt from "mqtt";

const MACHINE_ID = "1";
const CMD_TOPIC = `vending/${MACHINE_ID}/command`;
const STATUS_TOPIC = `vending/${MACHINE_ID}/status`;

// LWT: broker จะ publish อัตโนมัติถ้า client หลุดกระทันหัน
const client = mqtt.connect("mqtt://10.229.243.142:1883", {
  reconnectPeriod: 1000,
  clean: true,
  will: {
    topic: STATUS_TOPIC,
    payload: JSON.stringify({ status: "offline", machine_id: MACHINE_ID }),
    qos: 1,
    retain: true,
  },
});

// ---- helpers ----

function publishStatus(payload) {
  client.publish(STATUS_TOPIC, JSON.stringify({ ...payload, ts: Date.now() }), { qos: 1 });
}

function goOnline() {
  console.log("📶 Machine ONLINE");
  publishStatus({ status: "online", machine_id: MACHINE_ID });
}

function goOffline() {
  console.log("📴 Machine OFFLINE (simulated)");
  // ส่ง offline เองก่อน disconnect
  publishStatus({ status: "offline", machine_id: MACHINE_ID });

  // รอให้ publish ส่งออกก่อนค่อย end connection
  setTimeout(() => {
    client.end(false, {}, () => {
      console.log("🔌 Disconnected — reconnecting in 10s...");
      // reconnect กลับมาหลัง 10 วิ (จำลอง downtime)
      setTimeout(() => client.reconnect(), 10_000);
    });
  }, 200);
}

// ---- simulate offline ทุก 5 นาที ----

let offlineTimer = null;

function startOfflineCycle() {
  offlineTimer = setInterval(goOffline, 5 * 60 * 1000);
}

// ---- event handlers ----

client.on("connect", () => {
  console.log("✅ Mock ESP32 connected");

  client.subscribe(CMD_TOPIC, { qos: 1 }, (err) => {
    if (err) {
      console.error("❌ Subscribe error:", err);
      return;
    }
    console.log("📡 Subscribed to:", CMD_TOPIC);
  });

  goOnline();

  // เริ่ม cycle ครั้งแรกที่ connect (ไม่เริ่มซ้ำถ้า reconnect)
  if (!offlineTimer) {
    startOfflineCycle();
  }
});

client.on("message", (topic, message) => {
  const raw = message.toString();
  console.log("📩 RAW MESSAGE:", topic, raw);

  if (topic !== CMD_TOPIC) return;

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.error("❌ Invalid JSON:", raw);
    return;
  }

  if (!data || typeof data !== "object") {
    console.log("⚠️ Invalid payload format");
    return;
  }

  console.log("🤖 ESP32 MOCK RECEIVED:", data);

  if (data.action !== "open_door") {
    console.log("ℹ️ Ignored action:", data.action);
    return;
  }

  const slot = Number(data.slot);
  if (!slot || slot < 1 || slot > 12) {
    console.log("❌ Invalid slot:", data.slot);
    return;
  }

  console.log(`⚙️ Opening slot ${slot}`);

  publishStatus({ status: "door_opening", slot });

  setTimeout(() => {
    publishStatus({ status: "door_opened", slot });
  }, 1500);
});

client.on("error", (err) => {
  console.error("❌ MQTT error:", err.message);
});

client.on("reconnect", () => {
  console.log("🔄 reconnecting...");
});

client.on("close", () => {
  console.log("🔌 connection closed");
});