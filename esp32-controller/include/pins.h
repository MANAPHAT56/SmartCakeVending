#pragma once

#include <cstdint>

// GPIO for 12 slot relays (ESP32 DevKit — adjust to your PCB)
constexpr uint8_t SLOT_COUNT = 12;

// Avoid boot-strapping pins: 0, 2, 15, 12 (if flash issues)
constexpr uint8_t RELAY_PINS[SLOT_COUNT] = {
    13,  // slot 1
    12,  // slot 2
    14,  // slot 3
    27,  // slot 4
    26,  // slot 5
    25,  // slot 6
    33,  // slot 7
    32,  // slot 8
    23,  // slot 9
    22,  // slot 10
    21,  // slot 11
    19,  // slot 12
};

constexpr uint8_t STATUS_LED_PIN = 2;  // onboard LED on many DevKits
