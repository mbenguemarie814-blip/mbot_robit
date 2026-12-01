// Types minimaux pour WebSerial et Web Bluetooth (absents de lib.dom de TypeScript).

interface SerialPortInfo { usbVendorId?: number; usbProductId?: number }

interface SerialPort {
    readonly readable: ReadableStream<Uint8Array> | null;
    readonly writable: WritableStream<Uint8Array> | null;
    open(options: { baudRate: number; flowControl?: "none" | "hardware" }): Promise<void>;
    close(): Promise<void>;
    getInfo(): SerialPortInfo;
}

interface Serial {
    requestPort(options?: { filters?: { usbVendorId?: number; usbProductId?: number }[] }): Promise<SerialPort>;
}

type BluetoothServiceUUID = number | string;

interface BluetoothRemoteGATTCharacteristic extends EventTarget {
    readonly value?: DataView;
    writeValue(value: BufferSource): Promise<void>;
    writeValueWithResponse?(value: BufferSource): Promise<void>;
    writeValueWithoutResponse?(value: BufferSource): Promise<void>;
    startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTService {
    getCharacteristic(uuid: BluetoothServiceUUID): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTServer {
    connect(): Promise<BluetoothRemoteGATTServer>;
    disconnect(): void;
    getPrimaryService(uuid: BluetoothServiceUUID): Promise<BluetoothRemoteGATTService>;
}

interface BluetoothDevice extends EventTarget {
    readonly name?: string;
    readonly gatt?: BluetoothRemoteGATTServer;
}

interface Bluetooth {
    requestDevice(options: {
        filters?: { namePrefix?: string; name?: string; services?: BluetoothServiceUUID[] }[];
        optionalServices?: BluetoothServiceUUID[];
        acceptAllDevices?: boolean;
    }): Promise<BluetoothDevice>;
}

interface Navigator {
    readonly serial: Serial;
    readonly bluetooth?: Bluetooth;
}

// Imports CSS (main.tsx)
declare module "*.css";
