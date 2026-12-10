const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const validators = require("../dist/validators.cjs");

const read = (path) => JSON.parse(readFileSync(join(__dirname, path), "utf8"));
const root = "valid/curso-minimo";
const example = (path) => read(root + "/" + path);
const lesson = () => example("lessons/rede-local.json");

function expectDocument(kind, value, expected) {
  const original = structuredClone(value);
  const validate = validators[kind];
  assert.equal(validate(value), expected, JSON.stringify(validate.errors));
  assert.deepEqual(value, original, "A validação deve preservar a entrada.");
}

test("CONF001 e CONF004 — estrutura do curso mínimo e da aula teórica", () => {
  for (const [kind, path] of [
    ["manifest", "repoacademy.json"],
    ["course", "courses/fundamentos/course.json"],
    ["module", "modules/primeiros-passos.json"],
    ["lesson", "lessons/rede-local.json"],
  ]) expectDocument(kind, example(path), true);
});

for (const [title, kind, fixture] of [
  ["CONF008 — aula sem recursos", "lesson", "aula-sem-recursos"],
  ["CONF011 — caminho fora da raiz", "lesson", "caminho-fora-da-raiz"],
  ["CONF014 — campo desconhecido", "manifest", "campo-desconhecido"],
  ["SPDX não reconhecida", "manifest", "licenca-desconhecida"],
]) {
  test(title, () => expectDocument(kind, read("invalid/" + fixture + ".json"), false));
}

test("uma aula aceita mais de um recurso declarado", () => {
  expectDocument("lesson", { ...lesson(), flashcards: "lessons/cartoes.json" }, true);
});

test("uma aula exclusivamente de vídeo aceita uma referência YouTube", () => {
  const { content, ...base } = lesson();
  const video = { id: "introducao", title: "Introdução", provider: "youtube", url: "https://youtu.be/abcdefghijk" };
  expectDocument("lesson", { ...base, videos: [video] }, true);
  expectDocument("lesson", { ...base, videos: [{ ...video, url: "https://youtube.com.example/watch?v=abcdefghijk" }] }, false);
  expectDocument("lesson", { ...base, videos: [] }, false);
  expectDocument("lesson", { ...base, activities: [] }, false);
});

test("tipos, caminhos e campos declarados são estritos", () => {
  for (const content of ["/a.md", "a//b.md", "a/%2e%2e/b.md", "a\\b.md", "a.md\n", "a.md#x", "../a.md"]) {
    expectDocument("lesson", { ...lesson(), content }, false);
  }
  expectDocument("lesson", { ...lesson(), revision: "1" }, false);
  expectDocument("lesson", { ...lesson(), estimatedMinutes: null }, false);
  expectDocument("lesson", { ...lesson(), content: "Aula_1/teoria.01.md" }, true);
});

test("seleção de estrutura e formatos do manifesto", () => {
  const manifest = example("repoacademy.json");
  expectDocument("manifest", { ...manifest, schemaVersion: "1.1.0" }, false);
  expectDocument("manifest", { ...manifest, language: "pt_BR" }, false);
  expectDocument("manifest", { ...manifest, homepage: "ftp://example.org" }, false);
  expectDocument("manifest", { ...manifest, ...{ $schema: "./manifest.schema.json" } }, true);
});

test("schema do catálogo seleciona versão própria e exige fonte imutável e UTC", () => {
  const { catalog } = require("../dist/catalog-validator.cjs");
  const manifest = example("repoacademy.json");
  const { id, schemaVersion, contentVersion, title, description, language, authors, license } = manifest;
  const reviewedAt = "2026-12-10T14:40:39Z";
  const source = { provider: "github", repositoryId: "99", owner: "RepoAcademy", repository: "curso-exemplo", commitSha: "a".repeat(40) };
  const entry = { source, contentId: id, schemaVersion, contentVersion, title, description, language, authors, license, reviewedAt };
  const value = { catalogSchemaVersion: "1.0.0", updatedAt: reviewedAt, entries: [entry] };
  assert.equal(catalog(value), true, JSON.stringify(catalog.errors));
  assert.equal(catalog({ ...value, catalogSchemaVersion: "1.1.0" }), false);
  assert.equal(catalog({ ...value, entries: [{ ...entry, source: { ...source, commitSha: "main" } }] }), false);
  assert.equal(catalog({ ...value, updatedAt: "2026-02-30T14:00:00Z" }), false);
  assert.equal(catalog({ ...value, updatedAt: "2026-12-10T14:40:39+00:00" }), false);
});

test("a verificação do catálogo detecta chaves JSON duplicadas", () => {
  const { parseJson } = require("../scripts/verify-catalog.cjs");
  assert.throws(() => parseJson('{"id":1,"i\\u0064":2}', "manifesto"), /chave JSON duplicada/);
});
