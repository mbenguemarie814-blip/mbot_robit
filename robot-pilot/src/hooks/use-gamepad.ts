import { useEffect, useRef } from "react";
import { useRobot, type RobotCommand } from "./use-robot";

// Boutons (disposition standard) : 0 = Croix/A, 1 = Rond/B, 2 = Carré/X, 3 = Triangle/Y
const BUTTONS: Record<number, RobotCommand> = {
    0: { cmd: "STOP" },
    1: { cmd: "DANCE" },
    2: { cmd: "LED", on: true, color: "#FF0000" },
    3: { cmd: "LED", on: false },
};
const DEADZONE = 0.12;

export function useGamepad() {
    const { send, isConnected } = useRobot();
    const lastJoy = useRef({ x: 127, y: 127 });
    const wasPressed = useRef<boolean[]>([]);

    useEffect(() => {
        if (!isConnected) return;
        let frame = 0;
        const loop = () => {
            const gp = navigator.getGamepads().find((g) => g);
            if (gp) {
                const ax = (v: number) => (Math.abs(v) < DEADZONE ? 0 : v);
                const x = Math.round((ax(gp.axes[0]) + 1) * 127.5);
                const y = Math.round((ax(gp.axes[1]) + 1) * 127.5);
                const centered = x === 128 && y === 128;
                const prev = lastJoy.current;
                // N'envoie que si le stick a vraiment bougé (ou vient de revenir au centre)
                if (Math.abs(x - prev.x) > 4 || Math.abs(y - prev.y) > 4 || (centered && (prev.x !== 128 || prev.y !== 128))) {
                    lastJoy.current = { x, y };
                    send({ cmd: "JOY", x, y });
                }
                // Boutons : une seule commande par appui (front montant)
                for (const [i, command] of Object.entries(BUTTONS)) {
                    const pressed = gp.buttons[+i]?.pressed ?? false;
                    if (pressed && !wasPressed.current[+i]) send(command);
                    wasPressed.current[+i] = pressed;
                }
            }
            frame = requestAnimationFrame(loop);
        };
        frame = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(frame);
    }, [send, isConnected]);
}
