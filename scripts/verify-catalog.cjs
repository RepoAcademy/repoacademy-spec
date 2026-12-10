const assert = require("node:assert/strict");
const { readFileSync, statSync } = require("node:fs");
const { catalog } = require("../dist/catalog-validator.cjs");
const { manifest } = require("../dist/validators.cjs");

const limit = 256 * 1024;
const projectedFields = [
  "schemaVersion", "contentVersion", "title", "description", "language",
  "authors", "license", "difficulty", "tags", "cover", "objectives", "prerequisites",
];

function parseJson(text, label) {
  const scopes = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{" || text[i] === "[") {
      scopes.push(text[i] === "{" ? new Set() : null);
      assert(scopes.length <= 32, label + ": JSON excede 32 níveis.");
    } else if (text[i] === "}" || text[i] === "]") {
      scopes.pop();
    } else if (text[i] === '"') {
      const start = i++;
      while (i < text.length && text[i] !== '"') i += text[i] === "\\" ? 2 : 1;
      let end = i + 1;
      while (end < text.length && " \r\t\n".includes(text[end])) end++;
      const keys = scopes.at(-1);
      if (keys && text[end] === ":") {
        const key = JSON.parse(text.slice(start, i + 1));
        assert(!keys.has(key), label + ": chave JSON duplicada.");
        keys.add(key);
      }
    }
  }
  return JSON.parse(text);
}

function check(validator, value, label) {
  assert(validator(value), label + ": " + JSON.stringify(validator.errors));
}

async function readPublicJson(url) {
  const response = await fetch(url, {
    credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15_000),
  });
  assert(response.ok, new URL(url).hostname + ": HTTP " + response.status);
  let bytes = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    assert(bytes <= limit, "Resposta pública excede 256 KiB.");
    chunks.push(chunk);
  }
  return parseJson(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)), url);
}

async function verify(file) {
  assert(file, "Informe o caminho do catalog.json.");
  assert(statSync(file).size <= limit, "O catálogo excede o limite operacional de 256 KiB.");
  const candidate = parseJson(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file)), file);
  check(catalog, candidate, "Catálogo");
  const identities = new Set();
  for (const entry of candidate.entries) {
    const { provider, repositoryId, owner, repository, commitSha } = entry.source;
    const identity = JSON.stringify([provider, repositoryId, entry.contentId]);
    assert(!identities.has(identity), "Identidade repetida no catálogo.");
    identities.add(identity);
    assert(Date.parse(entry.reviewedAt) <= Date.parse(candidate.updatedAt), "A revisão é posterior à atualização do catálogo.");
    const slug = owner + "/" + repository;
    const origin = await readPublicJson("https://api.github.com/repos/" + slug);
    assert.equal(origin.private, false);
    assert.equal(origin.full_name.toLowerCase(), slug.toLowerCase());
    assert(Number.isSafeInteger(origin.id) && String(origin.id) === repositoryId, slug + ": identidade GitHub divergente.");
    const source = await readPublicJson("https://raw.githubusercontent.com/" + slug + "/" + commitSha + "/repoacademy.json");
    check(manifest, source, "Manifesto " + slug);
    assert.equal(entry.contentId, source.id, slug + ": ID lógico divergente.");
    for (const field of projectedFields) {
      assert.deepEqual(entry[field], source[field], slug + ": projeção divergente em " + field + ".");
    }
    console.log("Metadados conferidos:", slug, repositoryId, commitSha, source.id);
  }
}

if (require.main === module) {
  verify(process.argv[2]).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
module.exports = { parseJson, verify };
