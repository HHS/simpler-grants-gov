import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, NodeHost } from "@typespec/compiler";
import { describe, expect, it } from "vitest";

const MAIN = fileURLToPath(new URL("../../../specs/main.tsp", import.meta.url));

/** The diagnostic codes from compiling every form with `augment` added. */
const codesWith = async (augment: string) => {
  const dir = await mkdtemp(path.join(tmpdir(), "simpler-forms-sgg-"));
  const entry = path.join(dir, "main.tsp");
  await writeFile(entry, `import "${MAIN}";\n${augment}\n`);
  const program = await compile(NodeHost, entry, { noEmit: true });
  return program.diagnostics.map((d) => d.code);
};

const REMOVED = "simpler-forms-sgg/sync-xml-transform-removed";

describe("@Sgg.sync's XML format", () => {
  it.each([
    "@@SimplerForms.Sgg.sync(Forms.RRKeyPerson.RRKeyPerson);",
    `@@SimplerForms.Sgg.sync(Forms.RRKeyPerson.RRKeyPerson, #{ xml: "transform" });`,
  ])("rejects transform rules: %s", async (augment) => {
    expect(await codesWith(augment)).toContain(REMOVED);
  });

  it("accepts the XML mapping", async () => {
    expect(
      await codesWith(
        `@@SimplerForms.Sgg.sync(Forms.RRKeyPerson.RRKeyPerson, #{ xml: "mapping" });`,
      ),
    ).toEqual([]);
  });
});
