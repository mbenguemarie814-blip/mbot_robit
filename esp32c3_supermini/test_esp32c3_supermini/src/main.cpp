#include <Arduino.h>
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ESP32Servo.h>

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

WebSocketsServer webSocket(WS_PORT);
Servo motorL;
Servo motorR;
bool clientConnected = false;
unsigned long lastBlink = 0;
unsigned long lastSonar = 0;
bool blinkState = false;

void setLedExt(bool on) { digitalWrite(LED_EXT_PIN, on ? HIGH : LOW); }
void setLedInt(bool on)  { digitalWrite(LED_INT_PIN, on ? LOW : HIGH); }

void setMotors(int l, int r) {
  motorL.writeMicroseconds(l);
  motorR.writeMicroseconds(r);
}
void motorsStop()          { setMotors(STOP_US, STOP_US); }
void motorsForward(int s)  { setMotors(map(s,0,100,STOP_US,FULL_FWD_US), map(s,0,100,STOP_US,FULL_BWD_US)); }
void motorsBackward(int s) { setMotors(map(s,0,100,STOP_US,FULL_BWD_US), map(s,0,100,STOP_US,FULL_FWD_US)); }
void motorsLeft(int s)     { setMotors(map(s,0,100,STOP_US,FULL_BWD_US), map(s,0,100,STOP_US,FULL_BWD_US)); }
void motorsRight(int s)    { setMotors(map(s,0,100,STOP_US,FULL_FWD_US), map(s,0,100,STOP_US,FULL_FWD_US)); }

// ── Ultrason ─────────────────────────────────────────────────
long readDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 30000); // timeout 30ms
  if (duration == 0) return -1; // pas de réponse
  return duration * 0.034 / 2; // cm
}

void handleCommand(String msg) {
  msg.trim();
  Serial.println("CMD: " + msg);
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
    if (d=='F')      motorsForward(80);
    else if (d=='B') motorsBackward(80);
    else if (d=='L') motorsLeft(80);
    else if (d=='R') motorsRight(80);
    else             motorsStop();
  } else if (msg.startsWith("LED:")) {
    bool on = msg.charAt(4) == '1';
    setLedExt(on);
    setLedInt(!on);
  } else if (msg == "STOP") {
    motorsStop();
  } else if (msg == "DIST?") {
    long d = readDistance();
    String resp = "DIST:" + String(d);
    Serial.println(resp);
    for (int i = 0; i < webSocket.connectedClients(); i++) {
      webSocket.sendTXT(i, resp);
    }
  } else if (msg == "DANCE") {
    motorsForward(60); delay(400);
    motorsLeft(80);    delay(300);
    motorsBackward(60);delay(400);
    motorsRight(80);   delay(300);
    motorsStop();
  }
}

void onWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    clientConnected = true;
    webSocket.sendTXT(num, "OK:CONNECTED");
    Serial.printf("[WS] Client %u connecte\n", num);
  } else if (type == WStype_DISCONNECTED) {
    clientConnected = false;
    motorsStop();
    setLedInt(false);
    Serial.printf("[WS] Client %u deconnecte\n", num);
  } else if (type == WStype_TEXT) {
    handleCommand(String((char*)payload));
    webSocket.sendTXT(num, "OK");
  }
}

void setup() {
  delay(1000);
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
  WiFi.softAP(AP_SSID, AP_PASS);
  Serial.println("AP: " + String(AP_SSID) + " IP: " + WiFi.softAPIP().toString());
  webSocket.begin();
  webSocket.onEvent(onWebSocketEvent);
  Serial.println("WebSocket port " + String(WS_PORT));
  Serial.println("Ultrason: TRIG=GPIO21 ECHO=GPIO0");
}

void loop() {
  webSocket.loop();

  // Clignotement LED intégrée quand connecté
  if (clientConnected) {
    unsigned long now = millis();
    if (now - lastBlink > 500) {
      lastBlink = now;
      blinkState = !blinkState;
      setLedInt(blinkState);
    }
    // Envoyer distance toutes les 200ms automatiquement
    if (now - lastSonar > 200) {
      lastSonar = now;
      long d = readDistance();
      String resp = "DIST:" + String(d);
      Serial.println(resp);
      webSocket.broadcastTXT(resp);
    }
  }
}
