/**
 * Smart Vending — ESP32 MQTT door controller
 *
 * Subscribes: vending/{MACHINE_ID}/command
 * Payload:    {"action":"open_door","slot":<1-12>}
 *
 * Matches backend-api/src/services/mqttService.js
 */

#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

#include "config.h"
#include "pins.h"

#ifndef FIRMWARE_VERSION
#define FIRMWARE_VERSION "esp32-controller-dev"
#endif

#ifndef CARRIER
#define CARRIER "WiFi"
#endif

#ifndef SIGNAL_TYPE
#define SIGNAL_TYPE "WiFi"
#endif

namespace {

WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);

char commandTopic[48];
unsigned long lastMqttReconnectAttempt = 0;
constexpr unsigned long MQTT_RECONNECT_INTERVAL_MS = 5000;
RTC_DATA_ATTR int restartCount = 0;

bool relayOnState() {
#if RELAY_ACTIVE_LOW
  return false;
#else
  return true;
#endif
}

bool relayOffState() {
#if RELAY_ACTIVE_LOW
  return true;
#else
  return false;
#endif
}

void setRelay(uint8_t slotIndex, bool energized) {
  if (slotIndex >= SLOT_COUNT) {
    return;
  }
  digitalWrite(RELAY_PINS[slotIndex], energized ? relayOnState() : relayOffState());
}

void initRelays() {
  for (uint8_t i = 0; i < SLOT_COUNT; i++) {
    pinMode(RELAY_PINS[i], OUTPUT);
    setRelay(i, false);
  }
}

void blinkStatusLed(int times, int delayMs) {
  for (int i = 0; i < times; i++) {
    digitalWrite(STATUS_LED_PIN, HIGH);
    delay(delayMs);
    digitalWrite(STATUS_LED_PIN, LOW);
    delay(delayMs);
  }
}

void addTelemetry(JsonDocument& doc) {
  doc["firmwareVersion"] = FIRMWARE_VERSION;
  doc["restartCount"] = restartCount;
  doc["freeHeap"] = ESP.getFreeHeap();
  doc["uptimeSeconds"] = millis() / 1000;
  doc["rssi"] = WiFi.status() == WL_CONNECTED ? WiFi.RSSI() : 0;
  doc["carrier"] = CARRIER;
  doc["signalType"] = SIGNAL_TYPE;
}

void publishStatus(const char* event, int slot, const char* detail = nullptr) {
  StaticJsonDocument<512> doc;
  doc["machine_id"] = MACHINE_ID;
  doc["event"] = event;
  if (slot > 0) {
    doc["slot"] = slot;
  }
  if (detail != nullptr) {
    doc["detail"] = detail;
  }
  addTelemetry(doc);

  char buffer[512];
  const size_t len = serializeJson(doc, buffer, sizeof(buffer));
  mqtt.publish(MQTT_STATUS_TOPIC, buffer, len);
}

bool connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) {
    return true;
  }

  Serial.printf("[WiFi] Connecting to %s\n", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  const unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) {
    delay(250);
    Serial.print('.');
  }
  Serial.println();

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Connection failed");
    return false;
  }

  Serial.print("[WiFi] Connected, IP: ");
  Serial.println(WiFi.localIP());
  return true;
}

void openDoorSlot(uint8_t slotNumber) {
  if (slotNumber < 1 || slotNumber > SLOT_COUNT) {
    Serial.printf("[Door] Invalid slot %u\n", slotNumber);
    publishStatus("door_rejected", slotNumber, "invalid_slot");
    return;
  }

  const uint8_t index = slotNumber - 1;
  Serial.printf("[Door] Opening slot %u (GPIO %u) for %u ms\n",
                slotNumber, RELAY_PINS[index], DOOR_OPEN_MS);

  publishStatus("door_opening", slotNumber);
  setRelay(index, true);
  delay(DOOR_OPEN_MS);
  setRelay(index, false);

  Serial.printf("[Door] Slot %u done\n", slotNumber);
  publishStatus("door_opened", slotNumber);
  blinkStatusLed(2, 80);
}

void handleCommand(const char* payload, unsigned int length) {
  StaticJsonDocument<256> doc;
  const DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("[MQTT] JSON parse error: %s\n", err.c_str());
    publishStatus("command_error", 0, "json_parse");
    return;
  }

  const char* action = doc["action"] | "";
  const int slot = doc["slot"] | 0;

  Serial.printf("[MQTT] Command action=%s slot=%d\n", action, slot);

  if (strcmp(action, "open_door") == 0) {
    openDoorSlot(static_cast<uint8_t>(slot));
    return;
  }

  Serial.printf("[MQTT] Unknown action: %s\n", action);
  publishStatus("command_ignored", slot, action);
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  Serial.printf("[MQTT] Message on %s (%u bytes)\n", topic, length);

  // Print payload for debugging (truncate)
  char preview[128];
  const unsigned int copyLen = min(length, sizeof(preview) - 1);
  memcpy(preview, payload, copyLen);
  preview[copyLen] = '\0';
  Serial.println(preview);

  handleCommand(reinterpret_cast<const char*>(payload), length);
}

bool connectMqtt() {
  if (mqtt.connected()) {
    return true;
  }

  mqtt.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(512);

  Serial.printf("[MQTT] Connecting to %s:%d as %s\n", MQTT_BROKER, MQTT_PORT, MQTT_CLIENT_ID);

  bool connected = false;
#if defined(MQTT_USERNAME) && defined(MQTT_PASSWORD)
  if (strlen(MQTT_USERNAME) > 0) {
    connected = mqtt.connect(MQTT_CLIENT_ID, MQTT_USERNAME, MQTT_PASSWORD);
  } else
#endif
  {
    connected = mqtt.connect(MQTT_CLIENT_ID);
  }

  if (!connected) {
    Serial.printf("[MQTT] Connect failed, rc=%d\n", mqtt.state());
    return false;
  }

  Serial.println("[MQTT] Connected");
  if (mqtt.subscribe(commandTopic, 1)) {
    Serial.printf("[MQTT] Subscribed to %s (QoS 1)\n", commandTopic);
  } else {
    Serial.println("[MQTT] Subscribe failed");
  }

  publishStatus("online", 0);
  return true;
}

void ensureMqtt() {
  if (mqtt.connected()) {
    return;
  }

  const unsigned long now = millis();
  if (now - lastMqttReconnectAttempt < MQTT_RECONNECT_INTERVAL_MS) {
    return;
  }
  lastMqttReconnectAttempt = now;

  if (!connectWiFi()) {
    return;
  }
  connectMqtt();
}

}  // namespace

void setup() {
  Serial.begin(115200);
  restartCount += 1;
  delay(500);
  Serial.println();
  Serial.println("=== Smart Vending ESP32 Controller ===");

  pinMode(STATUS_LED_PIN, OUTPUT);
  digitalWrite(STATUS_LED_PIN, LOW);
  initRelays();

  snprintf(commandTopic, sizeof(commandTopic), "vending/%d/command", MACHINE_ID);
  Serial.printf("Machine ID: %d\n", MACHINE_ID);
  Serial.printf("Command topic: %s\n", commandTopic);

  connectWiFi();
  connectMqtt();
  blinkStatusLed(3, 100);
}

void loop() {
  ensureMqtt();

  if (mqtt.connected()) {
    mqtt.loop();
  }

  delay(10);
}
