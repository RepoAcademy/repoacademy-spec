const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { Ajv2020, _ } = require("ajv/dist/2020");
const standalone = require("ajv/dist/standalone").default;
const formats = require("./formats.cjs");

const source = join(__dirname, "../schemas/v1.0.0");
const output = join(__dirname, "../dist");
const names = ["common", "manifest", "trail", "course", "module", "lesson", "video-resource"];
const ajv = new Ajv2020({
  strict: true,
  coerceTypes: false,
  removeAdditional: false,
  useDefaults: false,
  formats,
  code: { source: true, formats: _`require("../scripts/formats.cjs")` },
});

const exportsByName = {};
for (const name of names) {
  const schema = JSON.parse(readFileSync(join(source, name + ".schema.json"), "utf8"));
  ajv.addSchema(schema);
  if (name !== "common") {
    exportsByName[name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = schema.$id;
  }
}
mkdirSync(output, { recursive: true });
writeFileSync(join(output, "validators.cjs"), standalone(ajv, exportsByName));

const catalog = JSON.parse(readFileSync(join(__dirname, "../schemas/catalog/v1.0.0/catalog.schema.json"), "utf8"));
ajv.addSchema(catalog);
writeFileSync(join(output, "catalog-validator.cjs"), standalone(ajv, { catalog: catalog.$id }));
