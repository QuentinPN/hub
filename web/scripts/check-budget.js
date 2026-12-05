// Budget JS du build : un écran de dashboard doit rester rapide à charger sur le Pi et en 4G.
// Mesuré le 2026-12-05 : 129 Ko gzip au total, 26 Ko pour le plus gros fichier. Relever une
// limite est une décision (DECISIONS.md), pas une correction de test.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const TOTAL_KB = 160;
const FILE_KB = 40;
const dir = join(import.meta.dirname, '..', 'build', '_app', 'immutable');

const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
	.filter((f) => f.endsWith('.js'))
	.map((f) => ({ f, kb: gzipSync(readFileSync(join(dir, f))).length / 1024 }));
if (files.length === 0) throw new Error(`aucun JS dans ${dir} : lancer npm run build avant`);

const total = files.reduce((s, x) => s + x.kb, 0);
const fat = files.filter((x) => x.kb > FILE_KB);
console.log(
	`JS gzip : ${total.toFixed(1)} Ko au total (limite ${TOTAL_KB}), ${files.length} fichiers`
);
for (const x of fat) console.error(`${x.f} : ${x.kb.toFixed(1)} Ko gzip (limite ${FILE_KB})`);
if (total > TOTAL_KB || fat.length > 0) process.exit(1);
