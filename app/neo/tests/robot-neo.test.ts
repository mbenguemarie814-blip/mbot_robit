// Le sprite Néo pilote le vrai robot quand il est relié — lancer : bun test
import { describe, expect, mock, test } from "bun:test";

// Hors navigateur : pas de requestAnimationFrame
(globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame ??= (f: () => void) => setTimeout(f, 16);

// Fausse liaison : on note les ordres envoyés au robot
const sent: { cmd: string; dir?: string; t: number }[] = [];
const fake = { isConnected: true, telemetry: {}, send: async (c: { cmd: string; dir?: string }) => { sent.push({ ...c, t: Date.now() }); } };
mock.module("@/lib/robot-connection", () => ({ robotConnection: fake }));

const { Runtime } = await import("../src/coder/runtime");
const { B, S } = await import("../src/coder/model");
const { blankProject } = await import("../src/data/projects");

const run = async (spriteName: string, blocks: ReturnType<typeof B>[]) => {
    sent.length = 0;
    const p = blankProject("t", "Test");
    p.sprites[0].name = spriteName;
    p.sprites[0].scripts = [S(B("whenFlag"), ...blocks)];
    const rt = new Runtime(p);
    const t0 = Date.now();
    rt.greenFlag();
    await new Promise((r) => setTimeout(r, 1500));
    return { rt, t0, dirs: sent.filter((c) => c.cmd === "DIR").map((c) => ({ dir: c.dir, at: c.t - t0 })) };
};

describe("le sprite Néo fait bouger le vrai robot", () => {
    test("avancer de 10 pas puis tourner ↻ de 90 degrés", async () => {
        const { dirs, rt } = await run("Néo", [B("move", { n: "10" }), B("turnRight", { deg: "90" })]);
        expect(dirs.map((d) => d.dir)).toEqual(["F", "S", "R", "S"]);
        expect(dirs[1].at).toBeGreaterThanOrEqual(480);  // 10 pas ≈ 0,5 s
        expect(dirs[3].at - dirs[2].at).toBeGreaterThanOrEqual(520); // 90° ≈ 0,54 s
        const neo = rt.sprites.find((s) => s.name === "Néo")!;
        expect(neo.direction).toBe(180);
    });

    test("reculer (pas négatifs) et tourner ↺", async () => {
        const { dirs } = await run("Néo", [B("move", { n: "-4" }), B("turnLeft", { deg: "15" })]);
        expect(dirs.map((d) => d.dir)).toEqual(["B", "S", "L", "S"]);
    });

    test("un autre sprite ne bouge que sur la scène", async () => {
        const { dirs } = await run("Plante", [B("move", { n: "10" }), B("turnRight", { deg: "90" })]);
        expect(dirs).toEqual([]);
    });
});
