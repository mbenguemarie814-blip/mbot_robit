// ─── Liaisons physiques : USB (WebSerial), WiFi (WebSocket), Bluetooth (BLE) ──
// Une liaison ne connaît rien du robot : elle transporte des octets.
// Le pilote (drivers/) et la détection (detect.ts) décident quoi en faire.

export type TransportKind = "usb" | "wifi" | "bluetooth";

/** Indices matériels connus AVANT de parler au robot. */
export interface TransportHint {
    kind: TransportKind;
    usbVendorId?: number;
    usbProductId?: number;
    /** Profil BLE trouvé à la connexion ("makeblock" = service FFE1, "nus" = Nordic UART). */
    bleProfile?: "makeblock" | "nus";
    bleName?: string;
}

export interface Transport {
    readonly hint: TransportHint;
    open(): Promise<void>;
    close(): Promise<void>;
    write(data: Uint8Array): Promise<void>;
    onBytes(cb: (data: Uint8Array) => void): void;
    /** Appelé quand la liaison tombe sans qu'on l'ait demandé (câble, WiFi, BLE). */
    onLost(cb: (reason: string) => void): void;
    /** Optionnel : la liaison tente de se rétablir seule ("trying"), puis y arrive ("ok"). */
    onReconnect?(cb: (phase: "trying" | "ok") => void): void;
}

/** Ce que CE navigateur permet (affiché sur la page Connexion, utile pour les tests multi-appareils). */
export function browserSupport() {
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    const ua = nav?.userAgent ?? "";
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (nav?.maxTouchPoints ?? 0) > 1);
    return {
        usb: !!nav && "serial" in nav,
        bluetooth: !!nav?.bluetooth,
        secure: typeof window !== "undefined" && window.isSecureContext,
        ios,
        firefox: /Firefox\//.test(ua),
        linux: /Linux/.test(ua) && !/Android/.test(ua),
        android: /Android/.test(ua),
    };
}

const encoder = new TextEncoder();
export const textBytes = (s: string) => encoder.encode(s);

// ─── USB : WebSerial ─────────────────────────────────────────────────────────

export class SerialTransport implements Transport {
    hint: TransportHint = { kind: "usb" };
    private port: SerialPort | null = null;
    private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
    private bytesCb: (d: Uint8Array) => void = () => {};
    private lostCb: (r: string) => void = () => {};
    private closing = false;
    private baud: number;

    constructor(baud = 115200) {
        this.baud = baud;
    }

    async open() {
        if (!("serial" in navigator)) {
            throw new Error("WebSerial non supporté. Utilise Chrome ou Edge (pas Firefox).");
        }
        this.port = await navigator.serial.requestPort();
        const info = this.port.getInfo();
        this.hint = { kind: "usb", usbVendorId: info.usbVendorId, usbProductId: info.usbProductId };
        await this.port.open({ baudRate: this.baud, flowControl: "none" });
        this.writer = this.port.writable!.getWriter();
        void this.readLoop();
    }

    private async readLoop() {
        const port = this.port;
        if (!port?.readable) return;
        this.reader = port.readable.getReader();
        try {
            for (;;) {
                const { value, done } = await this.reader.read();
                if (done) break;
                if (value?.length) this.bytesCb(value);
            }
        } catch {
            /* câble débranché ou port fermé */
        } finally {
            this.reader.releaseLock();
            if (!this.closing) this.lostCb("Câble USB débranché ou port fermé");
        }
    }

    async close() {
        this.closing = true;
        try { await this.reader?.cancel(); } catch { /* ignore */ }
        try { this.writer?.releaseLock(); } catch { /* ignore */ }
        try { await this.port?.close(); } catch { /* ignore */ }
        this.port = null; this.reader = null; this.writer = null;
    }

    async write(data: Uint8Array) {
        if (!this.writer) throw new Error("Port USB non ouvert");
        await this.writer.write(data);
    }

    onBytes(cb: (d: Uint8Array) => void) { this.bytesCb = cb; }
    onLost(cb: (r: string) => void) { this.lostCb = cb; }
}

// ─── WiFi : WebSocket ────────────────────────────────────────────────────────

export class WebSocketTransport implements Transport {
    readonly hint: TransportHint = { kind: "wifi" };
    private ws: WebSocket | null = null;
    private bytesCb: (d: Uint8Array) => void = () => {};
    private lostCb: (r: string) => void = () => {};
    private closing = false;
    private url: string;

    constructor(url: string) {
        this.url = url;
    }

    open(): Promise<void> {
        // Page HTTPS (Vercel) → ws:// vers une IP locale : Chrome récent l'autorise
        // après la demande « Accès au réseau local ». Les autres navigateurs le bloquent.
        const httpsToWs = typeof location !== "undefined" && location.protocol === "https:" && this.url.startsWith("ws://");
        const hint = httpsToWs
            ? " Page en HTTPS : accepte la demande « réseau local » de Chrome, ou ouvre l'app en http://localhost."
            : " (es-tu sur le WiFi du robot ?)";
        return new Promise((resolve, reject) => {
            const ws = new WebSocket(this.url);
            ws.binaryType = "arraybuffer";
            let opened = false;
            const timer = setTimeout(() => { ws.close(); reject(new Error(`Pas de réponse de ${this.url}.${hint}`)); }, 8000);
            ws.onopen = () => { opened = true; clearTimeout(timer); resolve(); };
            ws.onerror = () => { if (!opened) { clearTimeout(timer); reject(new Error(`WebSocket impossible : ${this.url}.${hint}`)); } };
            ws.onclose = () => { if (opened && !this.closing) this.lostCb("Connexion WiFi perdue"); };
            ws.onmessage = (e) => {
                if (typeof e.data === "string") {
                    // Les messages texte sont remis en lignes pour un traitement uniforme
                    this.bytesCb(textBytes(e.data.endsWith("\n") ? e.data : e.data + "\n"));
                } else {
                    this.bytesCb(new Uint8Array(e.data as ArrayBuffer));
                }
            };
            this.ws = ws;
        });
    }

    async close() {
        this.closing = true;
        this.ws?.close();
        this.ws = null;
    }

    async write(data: Uint8Array) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) throw new Error("WebSocket non connecté");
        // Protocole texte → frame texte (attendu par le firmware), sinon frame binaire
        const isText = data.every((b) => b === 10 || b === 13 || (b >= 32 && b < 127));
        this.ws.send(isText ? new TextDecoder().decode(data) : new Uint8Array(data));
    }

    onBytes(cb: (d: Uint8Array) => void) { this.bytesCb = cb; }
    onLost(cb: (r: string) => void) { this.lostCb = cb; }
}

// ─── Bluetooth : Web Bluetooth (BLE) ─────────────────────────────────────────

/** Module Bluetooth Makeblock (mBot) : écriture FFE3, notifications FFE2. */
const MAKEBLOCK = { service: 0xffe1, write: 0xffe3, notify: 0xffe2 };
/** Nordic UART Service : standard « port série BLE » (ESP32, nRF, HM-10 like…). */
const NUS = {
    service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
    write: "6e400002-b5a3-f393-e0a9-e50e24dcca9e",
    notify: "6e400003-b5a3-f393-e0a9-e50e24dcca9e",
};

export class BleTransport implements Transport {
    hint: TransportHint = { kind: "bluetooth" };
    private device: BluetoothDevice | null = null;
    private writeChar: BluetoothRemoteGATTCharacteristic | null = null;
    private notifyChar: BluetoothRemoteGATTCharacteristic | null = null;
    private bytesCb: (d: Uint8Array) => void = () => {};
    private lostCb: (r: string) => void = () => {};
    private reconnectCb: (phase: "trying" | "ok") => void = () => {};
    private closing = false;
    private reconnecting = false;
    private queue: Promise<void> = Promise.resolve();

    private onNotify = (e: Event) => {
        const v = (e.target as BluetoothRemoteGATTCharacteristic).value!;
        this.bytesCb(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    };

    async open() {
        if (!navigator.bluetooth) {
            if (typeof window !== "undefined" && !window.isSecureContext) {
                throw new Error(`Bluetooth bloqué : la page doit être ouverte en http://localhost (ou en https), pas par une adresse IP (${location.host}).`);
            }
            const linux = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
            throw new Error(linux
                ? "Web Bluetooth désactivé dans Chrome (Linux). Ouvre chrome://flags/#enable-web-bluetooth, mets « Enabled », puis clique « Relaunch » en bas de la page."
                : "Web Bluetooth non supporté. Utilise Chrome ou Edge (ordinateur ou Android).");
        }
        this.device = await navigator.bluetooth.requestDevice({
            filters: [
                { namePrefix: "Makeblock" },
                { namePrefix: "Robotik" },
                { services: [NUS.service] },
            ],
            optionalServices: [MAKEBLOCK.service, NUS.service],
        });
        this.device.addEventListener("gattserverdisconnected", () => void this.disconnected());
        await this.setup();
    }

    /** Connexion GATT + caractéristiques + notifications (aussi utilisé pour se reconnecter). */
    private async setup() {
        const device = this.device!;
        const server = await device.gatt!.connect();
        let writeChar: BluetoothRemoteGATTCharacteristic;
        let notifyChar: BluetoothRemoteGATTCharacteristic;
        try {
            const svc = await server.getPrimaryService(MAKEBLOCK.service);
            writeChar = await svc.getCharacteristic(MAKEBLOCK.write);
            notifyChar = await svc.getCharacteristic(MAKEBLOCK.notify);
            this.hint = { kind: "bluetooth", bleProfile: "makeblock", bleName: device.name };
        } catch {
            const svc = await server.getPrimaryService(NUS.service);
            writeChar = await svc.getCharacteristic(NUS.write);
            notifyChar = await svc.getCharacteristic(NUS.notify);
            this.hint = { kind: "bluetooth", bleProfile: "nus", bleName: device.name };
        }
        // Chrome peut rendre le même objet après reconnexion : pas d'écouteur en double
        this.notifyChar?.removeEventListener("characteristicvaluechanged", this.onNotify);
        notifyChar.addEventListener("characteristicvaluechanged", this.onNotify);
        await notifyChar.startNotifications();
        this.notifyChar = notifyChar;
        this.writeChar = writeChar;
    }

    /**
     * Le module Bluetooth a décroché. Le firmware d'usine du mBot garde la
     * dernière consigne moteurs : s'il roulait, il continue ! On tente donc
     * de se reconnecter tout de suite (sans nouvelle fenêtre de choix) pour
     * pouvoir lui envoyer STOP.
     */
    private async disconnected() {
        if (this.closing || this.reconnecting) return;
        this.reconnecting = true;
        this.writeChar = null;
        this.reconnectCb("trying");
        try {
            for (const delay of [200, 800, 1500, 2500]) {
                await new Promise((r) => setTimeout(r, delay));
                if (this.closing || !this.device) return;
                try {
                    await this.setup();
                    if (this.closing) return;
                    this.reconnectCb("ok");
                    return;
                } catch { /* nouvel essai */ }
            }
            if (!this.closing) this.lostCb("Bluetooth déconnecté (reconnexion impossible : le robot est-il éteint ou trop loin ?)");
        } finally {
            this.reconnecting = false;
        }
    }

    async close() {
        this.closing = true;
        try { this.device?.gatt?.disconnect(); } catch { /* ignore */ }
        this.notifyChar?.removeEventListener("characteristicvaluechanged", this.onNotify);
        this.device = null; this.writeChar = null; this.notifyChar = null;
    }

    write(data: Uint8Array): Promise<void> {
        // BLE : 20 octets max par paquet, et une seule écriture GATT à la fois.
        // Écriture AVEC accusé : vérifié sur le module Makeblock BLE V1.0,
        // l'écriture sans accusé est mal supportée (déconnexion du module).
        const run = async () => {
            const ch = this.writeChar;
            if (!ch) throw new Error("Bluetooth non connecté");
            for (let i = 0; i < data.length; i += 20) {
                const chunk = data.slice(i, i + 20);
                if (ch.writeValueWithResponse) await ch.writeValueWithResponse(chunk);
                else await ch.writeValue(chunk);
            }
        };
        this.queue = this.queue.then(run, run);
        return this.queue;
    }

    onBytes(cb: (d: Uint8Array) => void) { this.bytesCb = cb; }
    onLost(cb: (r: string) => void) { this.lostCb = cb; }
    onReconnect(cb: (phase: "trying" | "ok") => void) { this.reconnectCb = cb; }
}
