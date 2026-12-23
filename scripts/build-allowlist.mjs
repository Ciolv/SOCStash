// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { readFile, writeFile } from "node:fs/promises";
import Ajv from "ajv";
import standalone from "ajv/dist/standalone/index.js";

const root = "src/SOCStash.Browser.Firefox";
const schema = JSON.parse(await readFile(`${root}/wwwroot/allowlist-v1.schema.json`, "utf8"));
const ajv = new Ajv({ code: { source: true, esm: true, lines: true } });
const source = standalone(ajv, ajv.compile(schema));
const license = await readFile("node_modules/ajv/LICENSE", "utf8");
await writeFile(`${root}/scripts/activation/validate-allowlist.js`, `/*!\n${license}\n*/\n${source}`);
