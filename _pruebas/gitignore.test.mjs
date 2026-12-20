// Prueba: .gitignore impide subir por error archivos de claves (.env, .pem, .key),
// pero deja versionar el ejemplo sin valores (.env.example).
// Correr: node --test "_pruebas/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignorado = (f) => spawnSync("git", ["check-ignore", "-q", "--no-index", f], { cwd: repo }).status === 0;

test("los archivos de claves quedan ignorados", () => {
  for (const f of [".env", ".env.local", ".env.production", "sub/.env", "llave.pem", "cert/privada.key"]) assert.equal(ignorado(f), true, f);
});

test("el ejemplo y las paginas no se ignoran", () => {
  for (const f of [".env.example", "index.html"]) assert.equal(ignorado(f), false, f);
});
