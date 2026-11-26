import { cp, mkdir } from "node:fs/promises";
import path from "node:path";

// Artefactos de compilacion LaTeX: no se sirven en el sitio y solo duplican archivos en dist.
const latexArtifact = /\.(aux|log|out|synctex\.gz|fls|fdb_latexmk|toc|xdv)$/i;

await mkdir("dist/assets", { recursive: true });
await cp("assets/documentos", "dist/assets/documentos", {
  recursive: true,
  force: true,
  filter: source => path.basename(source) !== "procesamiento tex" && !latexArtifact.test(source),
});
await cp("equipment-data.js", "dist/equipment-data.js", { force: true });
await cp("manual-data.js", "dist/manual-data.js", { force: true });
await cp("script.js", "dist/script.js", { force: true });
