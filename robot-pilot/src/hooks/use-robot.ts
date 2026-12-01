import { useCallback, useEffect, useState } from "react";
import {
    robotConnection,
    type ConnectionMode,
    type ConnectionStatus,
    type RobotCommand,
    type RobotInfo,
    type Telemetry,
} from "@/lib/robot-connection";

export type { ConnectionMode, ConnectionStatus, RobotCommand, RobotInfo, Telemetry };

export function useRobot() {
    const [status, setStatus] = useState<ConnectionStatus>(robotConnection.status);
    const [step, setStep] = useState<string | null>(null);
    const [lastError, setLastError] = useState<string | null>(null);
    const [lastData, setLastData] = useState<string | null>(null);
    const [robot, setRobot] = useState<RobotInfo | null>(robotConnection.robot);
    const [telemetry, setTelemetry] = useState<Telemetry>(robotConnection.telemetry);

    useEffect(() => {
        return robotConnection.subscribe((event) => {
            switch (event.type) {
                case "status":
                    setStatus(event.status);
                    setStep(event.step ?? null);
                    if (event.error) setLastError(event.error);
                    else if (event.status === "connected") setLastError(null);
                    break;
                case "robot": setRobot(event.robot); break;
                case "telemetry": setTelemetry(event.telemetry); break;
                case "data": setLastData(event.raw); break;
            }
        });
    }, []);

    /** Retourne les infos du robot détecté, ou null en cas d'échec / annulation. */
    const connect = useCallback(async (mode: ConnectionMode): Promise<RobotInfo | null> => {
        setLastError(null);
        try {
            return await robotConnection.connect(mode);
        } catch {
            return null; // l'erreur arrive via l'événement "status"
        }
    }, []);

    const disconnect = useCallback(() => robotConnection.disconnect(), []);

    const send = useCallback((command: RobotCommand) => {
        robotConnection.send(command).catch((err) => console.error("[useRobot] send:", err));
    }, []);

    const sendRaw = useCallback((raw: string) => {
        robotConnection.sendRaw(raw).catch((err) => console.error("[useRobot] sendRaw:", err));
    }, []);

    const rename = useCallback((name: string) => robotConnection.rename(name), []);

    const setBaud = useCallback((baud: number) => { robotConnection.baud = baud; }, []);
    const setWsUrl = useCallback((url: string) => { robotConnection.wsUrl = url; }, []);

    return {
        status,
        step,
        isConnected: status === "connected",
        isConnecting: status === "connecting",
        lastError,
        lastData,
        robot,
        telemetry,
        connect,
        disconnect,
        send,
        sendRaw,
        rename,
        setBaud,
        setWsUrl,
    };
}
