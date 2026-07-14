/**
 * ESP32 RFID Access Control & Attendance System Firmware
 * 
 * Hardware Requirements:
 * - ESP32 Development Board
 * - MFRC522 RFID Reader (SPI Interface)
 * - I2C LiquidCrystal 16x2 or 20x4 LCD Display
 * - Green LED, Red LED, Active Buzzer
 * 
 * Required Libraries (Install via Arduino Library Manager):
 * - MFRC522 by githubyves (or standard MFRC522 library)
 * - LiquidCrystal_I2C by Frank de Brabander
 * - ArduinoJson by Benoit Blanchon
 * 
 * SPI Pin Connections (ESP32):
 * - MFRC522 SDA (SS)  --> GPIO 5
 * - MFRC522 SCK       --> GPIO 18
 * - MFRC522 MOSI      --> GPIO 23
 * - MFRC522 MISO      --> GPIO 19
 * - MFRC522 RST       --> GPIO 22
 * - MFRC522 GND       --> GND
 * - MFRC522 3.3V      --> 3.3V
 * 
 * I2C Pin Connections (ESP32):
 * - LCD SDA           --> GPIO 21
 * - LCD SCL           --> GPIO 22 (Note: RST and SCL can share RST if needed, or map differently)
 * 
 * GPIO Control Pins:
 * - Green LED         --> GPIO 27
 * - Red LED           --> GPIO 26
 * - Buzzer            --> GPIO 15
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <LiquidCrystal_I2C.h>
#include <ArduinoJson.h>

// --- Configuration ---
// If you have a config.h file, copy it to this directory and it will override the values below.
#if __has_include("config.h")
  #include "config.h"
#else
  // Fallbacks if config.h is not found
  const char* ssid = "Noob";
  const char* password = "12345678";
  const char* serverUrl = "http://10.73.190.111:3000";
  const char* deviceId = "DEV-ESP32-LOBBY";
  const char* apiKey = "apex_rfid_secure_key_2026_demo";
  const char* location = "Building A Entrance";
  const char* lcdType = "20x4"; // "16x2" or "20x4"
  const int heartbeatInterval = 30;
  const bool offlineCacheEnabled = true;
  const bool autoReconnectEnabled = true;
#endif

// Construct URL endpoints dynamically using serverUrl
String scanApiUrl = String(serverUrl) + "/api/devices/scan";
String heartbeatApiUrl = String(serverUrl) + "/api/devices/heartbeat";
String registerApiUrl = String(serverUrl) + "/api/devices/register";

// Device Properties
const char* deviceName = "ESP32 RFID Reader";
const char* deviceLocation = location;
const char* apiAuthToken = apiKey;
const char* firmwareVersion = "v1.4.2";

// Hardware Pins
#define SS_PIN  5
#define RST_PIN 4
#define RED_LED 26
#define GRN_LED 27
#define BUZZER  15

// --- Object Instances ---
MFRC522 mfrc522(SS_PIN, RST_PIN);
// Adjust parameters (0x27 or 0x3F) and dimensions (16x2 or 20x4) for your I2C module
LiquidCrystal_I2C lcd(0x27, 20, 4);

// Timer variables
unsigned long idleTimer = 0;
unsigned long heartbeatTimer = 0;
bool showingMessage = false;
unsigned long messageRevertMs = 4000;

void setup() {
  Serial.begin(115200);
  SPI.begin();
  mfrc522.PCD_Init();

  // Setup GPIO PinModes
  pinMode(RED_LED, OUTPUT);
  pinMode(GRN_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);

  // Initialize outputs as LOW
  digitalWrite(RED_LED, LOW);
  digitalWrite(GRN_LED, LOW);
  digitalWrite(BUZZER, LOW);

  // Initialize LCD Screen
  lcd.init();
  lcd.backlight();
  displayWelcome();

  // Connect to Wi-Fi
  connectWiFi();
  
  // Register Device on Boot
  registerDevice();
}

void loop() {
  // Check Wi-Fi state
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  // Heartbeat ping (based on heartbeatInterval setting)
  if (millis() - heartbeatTimer >= ((unsigned long)heartbeatInterval * 1000)) {
    sendHeartbeat();
    heartbeatTimer = millis();
  }

  // Revert back to Welcome idle screen after timeout expires
  if (showingMessage && (millis() - idleTimer >= messageRevertMs)) {
    displayWelcome();
  }

  // Look for new RFID Cards
  if (!mfrc522.PICC_IsNewCardPresent()) {
    return;
  }
  if (!mfrc522.PICC_ReadCardSerial()) {
    return;
  }

  // Found card! Read UID Hex string
  String cardUid = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    cardUid += String(mfrc522.uid.uidByte[i] < 0x10 ? "0" : "");
    cardUid += String(mfrc522.uid.uidByte[i], HEX);
    if (i < mfrc522.uid.size - 1) {
      cardUid += ":";
    }
  }
  cardUid.toUpperCase();
  
  Serial.print("RFID Scan UID: ");
  Serial.println(cardUid);

  // Stop card read and buzz short alert feedback that card was read
  mfrc522.PICC_HaltA();
  digitalWrite(BUZZER, HIGH);
  delay(80);
  digitalWrite(BUZZER, LOW);

  // Send RFID scan to Server API
  validateScan(cardUid);
}

// --- Display Helpers ---
void displayWelcome() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(" RFID Access System ");
  lcd.setCursor(0, 1);
  lcd.print("   Ready to Scan   ");
  
  digitalWrite(RED_LED, LOW);
  digitalWrite(GRN_LED, LOW);
  showingMessage = false;
}

void displayOffline() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("  Network Offline   ");
  lcd.setCursor(0, 1);
  lcd.print(" Working in Offline ");
  
  digitalWrite(RED_LED, HIGH);
  digitalWrite(GRN_LED, LOW);
  
  showingMessage = true;
  idleTimer = millis();
  messageRevertMs = 4000;
}

void displayServerError() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(" Server Unavailable ");
  lcd.setCursor(0, 1);
  lcd.print("  Please Try Again  ");
  
  digitalWrite(RED_LED, HIGH);
  digitalWrite(GRN_LED, LOW);
  
  showingMessage = true;
  idleTimer = millis();
  messageRevertMs = 4000;
}

// --- Wi-Fi Connections ---
void connectWiFi() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Connecting WiFi...");
  
  WiFi.begin(ssid, password);
  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 15) {
    delay(500);
    Serial.print(".");
    retry++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi Connected!");
    lcd.setCursor(0, 1);
    lcd.print("IP: " + WiFi.localIP().toString());
    delay(1500);
    displayWelcome();
  } else {
    Serial.println("\nWiFi Connection Failed!");
    displayOffline();
  }
}

// --- API Transactions ---
void registerDevice() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(registerApiUrl);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", apiAuthToken);

  StaticJsonDocument<256> doc;
  doc["deviceId"] = deviceId;
  doc["name"] = deviceName;
  doc["location"] = deviceLocation;
  doc["ip"] = WiFi.localIP().toString();
  doc["mac"] = WiFi.macAddress();
  doc["firmwareVersion"] = firmwareVersion;

  String requestBody;
  serializeJson(doc, requestBody);

  int httpCode = http.POST(requestBody);
  if (httpCode > 0) {
    Serial.printf("[Register] Server response: %d\n", httpCode);
  } else {
    Serial.printf("[Register] Failed: %s\n", http.errorToString(httpCode).c_str());
  }
  http.end();
}

void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(heartbeatApiUrl);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", apiAuthToken);

  StaticJsonDocument<128> doc;
  doc["deviceId"] = deviceId;
  doc["wifiSignal"] = WiFi.RSSI();
  doc["ip"] = WiFi.localIP().toString();

  String requestBody;
  serializeJson(doc, requestBody);

  int httpCode = http.POST(requestBody);
  http.end();
}

void validateScan(String uid) {
  if (WiFi.status() != WL_CONNECTED) {
    displayOffline();
    // Local offline alarm trigger
    triggerLocalAlarm(3); // 3 long warning beeps
    return;
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("  Validating Card.. ");
  
  HTTPClient http;
  http.begin(scanApiUrl);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", apiAuthToken);

  StaticJsonDocument<128> reqDoc;
  reqDoc["deviceId"] = deviceId;
  reqDoc["rfidUid"] = uid;
  reqDoc["type"] = "entry"; // or "exit" based on direction switch

  String requestBody;
  serializeJson(reqDoc, requestBody);

  int httpCode = http.POST(requestBody);

  if (httpCode == HTTP_CODE_OK) {
    String response = http.getString();
    Serial.println(response);

    StaticJsonDocument<512> resDoc;
    DeserializationError error = deserializeJson(resDoc, response);

    if (!error) {
      bool access = resDoc["access"];
      const char* led = resDoc["ledPattern"];
      const char* buzzer = resDoc["buzzerPattern"];
      messageRevertMs = resDoc["revertMs"];
      JsonArray lines = resDoc["lcdLines"];

      // Update screen with returned lines
      lcd.clear();
      for (int i = 0; i < lines.size() && i < 4; i++) {
        lcd.setCursor(0, i);
        lcd.print(lines[i].as<String>());
      }

      // Output hardware signaling
      if (access) {
        digitalWrite(GRN_LED, HIGH);
        digitalWrite(RED_LED, LOW);
      } else {
        digitalWrite(RED_LED, HIGH);
        digitalWrite(GRN_LED, LOW);
      }

      // Buzz pattern
      if (strcmp(buzzer, "short") == 0) {
        digitalWrite(BUZZER, HIGH);
        delay(150);
        digitalWrite(BUZZER, LOW);
      } else if (strcmp(buzzer, "long") == 0) {
        digitalWrite(BUZZER, HIGH);
        delay(800);
        digitalWrite(BUZZER, LOW);
      } else if (strcmp(buzzer, "critical") == 0) {
        digitalWrite(RED_LED, HIGH);
        digitalWrite(BUZZER, HIGH);
        delay(5000);
        digitalWrite(BUZZER, LOW);
      }

      showingMessage = true;
      idleTimer = millis();

    } else {
      Serial.println("JSON Deserialization failed!");
      displayServerError();
    }
  } else {
    Serial.printf("HTTP request failed: %d\n", httpCode);
    displayServerError();
  }
  
  http.end();
}

void triggerLocalAlarm(int count) {
  for (int i = 0; i < count; i++) {
    digitalWrite(BUZZER, HIGH);
    delay(400);
    digitalWrite(BUZZER, LOW);
    delay(200);
  }
}
