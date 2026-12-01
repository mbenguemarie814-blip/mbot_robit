# mbot_robit

Application web pour piloter un robot éducatif (Makeblock **mBot**, **ESP32-C3**, Arduino…)
par **USB**, **WiFi** ou **Bluetooth**. L'app reconnaît automatiquement la carte branchée.

| Dossier | Rôle |
|---|---|
| `robot-pilot/` | App React + Vite (pages Connexion et Pilote) — déployée sur Vercel |
| `robot-pilot/bridge/` | Pont WiFi ↔ USB : rend accessible en WiFi un robot branché en USB |
| `esp32c3_supermini/` | Firmware PlatformIO de l'ESP32-C3 SuperMini |
| `MakeblockmBot/` | Photos du mBot analysé |

## Navigateurs compatibles

| Appareil | Bluetooth | USB |
|---|---|---|
| Chrome / Edge — Windows, macOS, ChromeOS | ✅ | ✅ |
| Chrome — Linux | ✅ avec `chrome://flags/#enable-web-bluetooth` | ✅ |
| Chrome — Android | ✅ | ⚠️ |
| iPhone / iPad | ❌ (✅ avec l'app Bluefy) | ❌ |
| Firefox, Safari | ❌ | ❌ |

## Commandes

```bash
# Lancer l'app en local (http://localhost:5173)
cd robot-pilot && bun install && bun dev

# Pont WiFi <-> USB (piloter en WiFi un robot branché en USB : mBot, Arduino...)
cd robot-pilot && bun run bridge /dev/ttyUSB0 --port 8181
# puis dans l'app : mode WiFi, IP localhost (ou l'IP du PC depuis une tablette), port 8181

# Flasher l'ESP32-C3
cd esp32c3_supermini/test_esp32c3_supermini && pio run --target upload --upload-port /dev/ttyACM0

# Lire les messages de l'ESP32
pio device monitor --port /dev/ttyACM0 --baud 115200 -d esp32c3_supermini/test_esp32c3_supermini
```

## Déploiement Vercel

Importer ce dépôt dans Vercel avec **Root Directory = `robot-pilot`** (le reste est dans `robot-pilot/vercel.json`).
