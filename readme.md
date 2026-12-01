cd ~/jeunesse_robot/esp32c3_supermini/test_esp32c3_supermini && pio run --target upload --upload-port /dev/ttyACM0 2>&1 | tail -5
cd /home/alphonse/jeunesse_robot/robot-pilot && bun dev
pio device monitor --port /dev/ttyACM0 --baud 115200 -d ~/jeunesse_robot/esp32c3_supermini/test_esp32c3_supermini
# Pont WiFi <-> USB (piloter en WiFi un robot branche en USB : mBot, Arduino...)
cd /home/alphonse/jeunesse_robot/robot-pilot && bun run bridge /dev/ttyUSB0 --port 8181
# puis dans l'app : mode WiFi, IP localhost (ou l'IP du PC depuis une tablette), port 8181
