// Minifies tracker/footfall.js into public/script.js and reports its size.
import fs from "node:fs";
import zlib from "node:zlib";
import { build } from "esbuild";

const outfile = "public/script.js";

await build({
  entryPoints: ["tracker/footfall.js"],
  outfile,
  minify: true,
  target: ["es2017"],
  legalComments: "inline", // keeps only the one-line /*! copyright */ comment
  logLevel: "error",
});

const code = fs.readFileSync(outfile);
const gzip = zlib.gzipSync(code).length;
console.log(`tracker: ${outfile} ${code.length} B (${gzip} B gzipped)`);
