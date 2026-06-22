#pragma once

// Copy this file to config.h and fill in your values.

#define WIFI_SSID "your-wifi-ssid"
#define WIFI_PASSWORD "your-wifi-password"

// Mosquitto from docker-compose (use host LAN IP, not localhost from ESP32 view)
#define MQTT_BROKER "10.229.243.142"
#define MQTT_PORT 1883
#define MQTT_USERNAME ""
#define MQTT_PASSWORD ""

// Must match machine id in backend / admin
#define MACHINE_ID 1

// Telemetry metadata
#define FIRMWARE_VERSION "esp32-controller-dev"
#define CARRIER "WiFi"
#define SIGNAL_TYPE "WiFi"

// Unique client id on the broker
#define MQTT_CLIENT_ID "vending-esp32-machine-1"

// Backend publishes to: vending/{MACHINE_ID}/command
// Optional status topic (ESP32 → cloud)
#define MQTT_STATUS_TOPIC "vending/1/status"

// How long to energize the relay (ms)
#define DOOR_OPEN_MS 3000

// Most relay modules are active-LOW (LOW = ON)
#define RELAY_ACTIVE_LOW 1
