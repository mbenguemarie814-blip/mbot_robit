// Règles d'emboîtement des blocs (applyDrop) — lancer : bun test
import { describe, expect, test } from "bun:test";
import { applyDrop } from "../src/coder/useBlockDrag";
import { B, S, uid, type Block, type Script } from "../src/coder/model";

const ops = (list: Block[] = []) => list.map((b) => b.op);
let n = 0;
const newId = () => `script-${++n}`;

describe("emboîtement des blocs", () => {
    test("un bloc lâché dans le vide reste là où on l'a posé", () => {
        const scripts: Script[] = [];
        applyDrop(scripts, { source: { kind: "new", block: B("move", { n: "10" }) }, target: "workspace", pos: { x: 120, y: 340 } }, newId);
        expect(scripts).toHaveLength(1);
        expect(scripts[0]).toMatchObject({ x: 120, y: 340 });
    });

    test("un bloc se colle juste sous un autre", () => {
        const hat = B("whenFlag");
        const scripts = [S(hat)];
        applyDrop(scripts, { source: { kind: "new", block: B("move") }, target: `after:${hat.id}` }, newId);
        expect(scripts).toHaveLength(1);
        expect(ops(scripts[0].blocks)).toEqual(["whenFlag", "move"]);
    });

    test("un bloc s'insère au milieu d'une pile", () => {
        const a = B("whenFlag"), c = B("say");
        const scripts = [S(a, c)];
        applyDrop(scripts, { source: { kind: "new", block: B("move") }, target: `after:${a.id}` }, newId);
        expect(ops(scripts[0].blocks)).toEqual(["whenFlag", "move", "say"]);
    });

    test("un bloc entre dans la bouche d'un C, et un C dans un C", () => {
        const forever = B("forever", {}, []);
        const scripts = [S(B("whenFlag"), forever)];
        const si = B("if", { cond: "" }, []);
        applyDrop(scripts, { source: { kind: "new", block: si }, target: `inside:${forever.id}:body` }, newId);
        const placedIf = forever.body![0];
        expect(placedIf.op).toBe("if");
        applyDrop(scripts, { source: { kind: "new", block: B("move") }, target: `inside:${placedIf.id}:body` }, newId);
        expect(ops(placedIf.body)).toEqual(["move"]);
    });

    test("le « sinon » a sa propre bouche", () => {
        const ifElse = B("ifElse", { cond: "" }, [], []);
        const scripts = [S(B("whenFlag"), ifElse)];
        applyDrop(scripts, { source: { kind: "new", block: B("say") }, target: `inside:${ifElse.id}:body2` }, newId);
        expect(ops(ifElse.body)).toEqual([]);
        expect(ops(ifElse.body2)).toEqual(["say"]);
    });

    test("prendre un bloc emporte tous ceux du dessous", () => {
        const hat = B("whenFlag"), m = B("move"), t = B("turnRight"), w = B("wait");
        const scripts = [S(hat, m, t, w)];
        applyDrop(scripts, { source: { kind: "move", id: t.id }, target: "workspace", pos: { x: 300, y: 50 } }, newId);
        expect(ops(scripts[0].blocks)).toEqual(["whenFlag", "move"]);
        expect(ops(scripts[1].blocks)).toEqual(["turnRight", "wait"]);
        expect(scripts[1]).toMatchObject({ x: 300, y: 50 });
    });

    test("un chapeau se pose au-dessus d'une pile sans chapeau", () => {
        const m = B("move");
        const scripts: Script[] = [{ id: uid(), blocks: [m], x: 40, y: 200 }];
        applyDrop(scripts, { source: { kind: "new", block: B("whenFlag") }, target: `before:${m.id}`, pos: { x: 40, y: 150 } }, newId);
        expect(scripts).toHaveLength(1);
        expect(ops(scripts[0].blocks)).toEqual(["whenFlag", "move"]);
        expect(scripts[0]).toMatchObject({ x: 40, y: 150 });
    });

    test("un bloc pointu va dans le trou pointu d'un « si »", () => {
        const si = B("if", { cond: "" }, []);
        const scripts = [S(B("whenFlag"), si)];
        applyDrop(scripts, { source: { kind: "new", block: B("lt", { a: "", b: "80" }) }, target: `slot:${si.id}:cond:bool` }, newId);
        expect((si.args.cond as Block).op).toBe("lt");
    });

    test("un bloc rond va dans une case ronde, et ressort quand on le reprend", () => {
        const m = B("move", { n: "10" });
        const scripts = [S(B("whenFlag"), m)];
        applyDrop(scripts, { source: { kind: "new", block: B("xPos") }, target: `slot:${m.id}:n:value` }, newId);
        const rep = m.args.n as Block;
        expect(rep.op).toBe("xPos");
        applyDrop(scripts, { source: { kind: "move", id: rep.id }, target: "workspace", pos: { x: 10, y: 10 } }, newId);
        expect(m.args.n).toBe("");
        expect(ops(scripts[1].blocks)).toEqual(["xPos"]);
    });

    test("lâché sur la palette, le bloc est supprimé", () => {
        const hat = B("whenFlag"), m = B("move");
        const scripts = [S(hat, m)];
        applyDrop(scripts, { source: { kind: "move", id: m.id }, target: "palette" }, newId);
        expect(ops(scripts[0].blocks)).toEqual(["whenFlag"]);
    });
});
