// ─── Robot Jeunesse — ESP32-C3 SuperMini ────────────────────────────────────
// Même protocole texte par USB (série) et par WiFi (WebSocket port 81)
// — voir robot-pilot/src/lib/robot/drivers/jeunesse.ts
//
// WiFi, deux façons d'y accéder (en même temps) :
//   1. Box / routeur de la maison ou de l'école (si include/secrets.h existe) :
//      l'ESP32 affiche son adresse sur l'USB (« WIFI: … IP: … ») et répond
//      aussi au nom robotik-esp32.local. Le PC garde internet.
//   2. Son propre réseau « Robotik-ESP32 » (mdp robot1234), ws://192.168.4.1:81,
//      toujours disponible (utile sans box).
//
//   App → robot : HELLO? · PING · JOY:x,y · DIR:F|B|L|R|S · SPD:0-100
//                 LED:1,RRGGBB · LED:0 · STOP · DANCE · DIST? · IP?
//   Robot → app : HELLO:{json} · OK · DIST:cm (toutes les 200 ms) · OK:CONNECTED (WiFi)
//
// Sécurité : l'app envoie PING toutes les 250 ms. Sans aucun message pendant
// 1 s (WiFi coupé, câble débranché, onglet fermé), les moteurs s'arrêtent.

#include <Arduino.h>
#include <WiFi.h>
#include <ESPmDNS.h>
#include <WebSocketsServer.h>
#include <ESP32Servo.h>

#if __has_include("secrets.h")
#include "secrets.h"            // WIFI_SSID / WIFI_PASS (non versionné)
#endif
#ifndef WIFI_SSID
#define WIFI_SSID ""
#define WIFI_PASS ""
#endif

#define FW_VERSION   "1.2"
#define MDNS_NAME    "robotik-esp32"
#define LED_EXT_PIN  8
#define LED_INT_PIN  10
#define MOTOR_L_PIN  1
#define MOTOR_R_PIN  2
#define TRIG_PIN     21
#define ECHO_PIN     0
#define BAUD_RATE    115200
#define AP_SSID      "Robotik-ESP32"
#define AP_PASS      "robot1234"
#define WS_PORT      81
#define STOP_US      1500
#define FULL_FWD_US  1000
#define FULL_BWD_US  2000
#define WATCHDOG_MS  1000   // plus de message depuis 1 s → moteurs coupés
#define SERIAL_ACTIVE_MS 2000

WebSocketsServer webSocket(WS_PORT);
Servo motorL;
Servo motorR;

bool clientConnected = false;
bool moving = false;
int speedPct = 80;
unsigned long lastMsg = 0;        // dernier message reçu (USB ou WiFi) → chien de garde
unsigned long lastSerialRx = 0;   // dernière ligne reçue par USB
unsigned long lastBlink = 0;
unsigned long lastSonar = 0;
bool blinkState = false;
String serialLine;
bool staReported = false;         // adresse sur la box déjà annoncée ?

String wifiInfo() {
  String s = "AP " AP_SSID " 192.168.4.1";
  if (WiFi.status() == WL_CONNECTED)
    s += " | WIFI " + WiFi.SSID() + " " + WiFi.localIP().toString() + " (" MDNS_NAME ".local)";
  else if (strlen(WIFI_SSID))
    s += " | WIFI " WIFI_SSID " : pas connecte";
  return s;
}

// Où répondre : -1 = USB (série), sinon numéro du client WebSocket
int replyTo = -1;

void reply(String s) {
  if (replyTo < 0) Serial.println(s);
  else webSocket.sendTXT((uint8_t)replyTo, s);
}

/** Envoie à tous ceux qui écoutent : clients WiFi et USB (si l'app y est connectée). */
void broadcast(String s) {
  if (clientConnected) webSocket.broadcastTXT(s);
  if (lastSerialRx && millis() - lastSerialRx < SERIAL_ACTIVE_MS) Serial.println(s);
}

void setLedExt(bool on) { digitalWrite(LED_EXT_PIN, on ? HIGH : LOW); }
void setLedInt(bool on) { digitalWrite(LED_INT_PIN, on ? LOW : HIGH); }

void setMotors(int l, int r) {
  motorL.writeMicroseconds(l);
  motorR.writeMicroseconds(r);
  moving = (l != STOP_US || r != STOP_US);
}
int scaled(int s) { return constrain(s, 0, 100) * speedPct / 100; }
void motorsStop()          { setMotors(STOP_US, STOP_US); }
void motorsForward(int s)  { s = scaled(s); setMotors(map(s,0,100,STOP_US,FULL_FWD_US), map(s,0,100,STOP_US,FULL_BWD_US)); }
void motorsBackward(int s) { s = scaled(s); setMotors(map(s,0,100,STOP_US,FULL_BWD_US), map(s,0,100,STOP_US,FULL_FWD_US)); }
void motorsLeft(int s)     { s = scaled(s); setMotors(map(s,0,100,STOP_US,FULL_BWD_US), map(s,0,100,STOP_US,FULL_BWD_US)); }
void motorsRight(int s)    { s = scaled(s); setMotors(map(s,0,100,STOP_US,FULL_FWD_US), map(s,0,100,STOP_US,FULL_FWD_US)); }

// ── Ultrason ─────────────────────────────────────────────────
long readDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000); // timeout 30 ms
  if (duration == 0) return -1;                   // pas d'écho (ou capteur absent)
  return duration * 0.034 / 2;                    // cm
}

void handleCommand(String msg) {
  msg.trim();
  if (msg.length() == 0) return;
  lastMsg = millis();

  if (msg == "PING") { reply("OK"); return; }      // signe de vie (pas de log : 4 par seconde)
  if (msg == "HELLO?") {
    reply("HELLO:{\"name\":\"Robotik-ESP32\",\"board\":\"esp32c3\",\"fw\":\"" FW_VERSION "\","
          "\"caps\":[\"drive\",\"led\",\"distance\",\"dance\"]}");
    return;
  }
  if (replyTo >= 0) Serial.println("CMD: " + msg); // trace des commandes WiFi sur l'USB

  if (msg.startsWith("JOY:")) {
    int c = msg.indexOf(',', 4);
    if (c < 0) return;
    int x = msg.substring(4, c).toInt();
    int y = msg.substring(c+1).toInt();
    int dx = x-128, dy = y-128;
    if (abs(dy) >= abs(dx)) {
      if (dy < -20)     motorsForward(map(abs(dy),20,128,20,100));
      else if (dy > 20) motorsBackward(map(abs(dy),20,128,20,100));
      else              motorsStop();
    } else {
      if (dx > 20)       motorsRight(map(abs(dx),20,128,20,100));
      else if (dx < -20) motorsLeft(map(abs(dx),20,128,20,100));
      else               motorsStop();
    }
  } else if (msg.startsWith("DIR:")) {
    char d = msg.charAt(4);
    if (d=='F')      motorsForward(100);
    else if (d=='B') motorsBackward(100);
    else if (d=='L') motorsLeft(100);
    else if (d=='R') motorsRight(100);
    else             motorsStop();
  } else if (msg.startsWith("SPD:")) {
    speedPct = constrain(msg.substring(4).toInt(), 0, 100);
  } else if (msg.startsWith("LED:")) {
    bool on = msg.charAt(4) == '1';
    setLedExt(on);
  } else if (msg == "STOP") {
    motorsStop();
  } else if (msg == "IP?") {
    reply("IP:" + wifiInfo());
  } else if (msg == "DIST?") {
    reply("DIST:" + String(readDistance()));
  } else if (msg == "DANCE") {
    motorsForward(60); delay(400);
    motorsLeft(80);    delay(300);
    motorsBackward(60);delay(400);
    motorsRight(80);   delay(300);
    motorsStop();
  }
  reply("OK");
}

void onWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    clientConnected = true;
    lastMsg = millis();
    webSocket.sendTXT(num, "OK:CONNECTED");
    Serial.printf("[WS] Client %u connecte\n", num);
  } else if (type == WStype_DISCONNECTED) {
    clientConnected = webSocket.connectedClients() > 0;
    motorsStop();
    Serial.printf("[WS] Client %u deconnecte\n", num);
  } else if (type == WStype_TEXT) {
    replyTo = num;
    handleCommand(String((char*)payload, length));
  }
}

/** Lit les lignes arrivées par USB. */
void pollSerial() {
  while (Serial.available()) {
    char ch = (char)Serial.read();
    if (ch == '\n' || ch == '\r') {
      if (serialLine.length()) {
        lastSerialRx = millis();
        replyTo = -1;
        handleCommand(serialLine);
        serialLine = "";
      }
    } else if (serialLine.length() < 128) {
      serialLine += ch;
    }
  }
}

void setup() {
  Serial.begin(BAUD_RATE);
  pinMode(LED_EXT_PIN, OUTPUT);
  pinMode(LED_INT_PIN, OUTPUT);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  setLedExt(true);
  setLedInt(false);
  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);
  motorL.setPeriodHertz(50);
  motorR.setPeriodHertz(50);
  motorL.attach(MOTOR_L_PIN, 500, 2500);
  motorR.attach(MOTOR_R_PIN, 500, 2500);
  motorsStop();
  // Point d'accès toujours actif + connexion à la box si configurée
  WiFi.mode(strlen(WIFI_SSID) ? WIFI_AP_STA : WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASS);
  WiFi.setSleep(false);   // pas d'économie d'énergie WiFi : sinon réponses groupées avec ~1 s de retard
  if (strlen(WIFI_SSID)) WiFi.begin(WIFI_SSID, WIFI_PASS);
  webSocket.begin();
  webSocket.onEvent(onWebSocketEvent);
  Serial.println("Robotik-ESP32 fw " FW_VERSION);
  Serial.println("AP: " + String(AP_SSID) + " IP: " + WiFi.softAPIP().toString() + " WebSocket port " + String(WS_PORT));
  if (strlen(WIFI_SSID)) Serial.println("WIFI: connexion a " WIFI_SSID "...");
}

void loop() {
  webSocket.loop();
  pollSerial();
  unsigned long now = millis();

  // Connecté à la box : on annonce l'adresse (USB) et le nom robotik-esp32.local
  bool sta = WiFi.status() == WL_CONNECTED;
  if (sta && !staReported) {
    staReported = true;
    MDNS.begin(MDNS_NAME);
    MDNS.addService("ws", "tcp", WS_PORT);
    Serial.println("WIFI: connecte a " + WiFi.SSID() + " IP: " + WiFi.localIP().toString() + " -> ws://" + WiFi.localIP().toString() + ":81 (" MDNS_NAME ".local)");
  } else if (!sta && staReported) {
    staReported = false;
    Serial.println("WIFI: box perdue, reconnexion...");
  }

  // Chien de garde : l'app ne donne plus signe de vie → stop
  if (moving && now - lastMsg > WATCHDOG_MS) {
    motorsStop();
    broadcast("WARN:watchdog stop");
  }

  bool appLinked = clientConnected || (lastSerialRx && now - lastSerialRx < SERIAL_ACTIVE_MS);
  if (appLinked) {
    // LED intégrée qui clignote = une app est connectée
    if (now - lastBlink > 500) {
      lastBlink = now;
      blinkState = !blinkState;
      setLedInt(blinkState);
    }
    // Distance toutes les 200 ms
    if (now - lastSonar > 200) {
      lastSonar = now;
      broadcast("DIST:" + String(readDistance()));
    }
  } else if (blinkState) {
    blinkState = false;
    setLedInt(false);
  }
}
