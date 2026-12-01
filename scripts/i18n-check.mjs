import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const NAMESPACES = [
  "common", "meta", "header", "nav", "search", "catalog", "product", "cart",
  "checkout", "auth", "account", "order", "footer", "errors", "video", "language",
  // home — тексты главной страницы (дополнение к AD-4).
  "home",
];
const FILES = ["ru.json", "kk.json", "en.json"];
const dir = process.argv[2]
  ? resolve(process.argv[2])
  : join(dirname(fileURLToPath(import.meta.url)), "..", "messages");

function leafKeys(node, prefix = "", out = new Set()) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) leafKeys(value, path, out);
    else out.add(path);
  }
  return out;
}

let failed = false;
const keysByFile = new Map();

for (const file of FILES) {
  let data;
  try {
    data = JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (err) {
    console.error(`${file}: cannot read (${err.message})`);
    failed = true;
    continue;
  }
  const top = Object.keys(data);
  for (const ns of NAMESPACES) {
    if (!top.includes(ns)) {
      console.error(`${file}: missing namespace ${ns}`);
      failed = true;
    }
  }
  for (const ns of top) {
    if (!NAMESPACES.includes(ns)) {
      console.error(`${file}: unknown namespace ${ns}`);
      failed = true;
    }
  }
  keysByFile.set(file, leafKeys(data));
}

const allKeys = new Set([...keysByFile.values()].flatMap((s) => [...s]));
for (const [file, keys] of keysByFile) {
  for (const key of [...allKeys].sort()) {
    if (!keys.has(key)) {
      console.error(`${file}: missing ${key}`);
      failed = true;
    }
  }
}

if (failed) process.exit(1);
console.log(`i18n:check OK (${allKeys.size} keys in ${FILES.length} files)`);
