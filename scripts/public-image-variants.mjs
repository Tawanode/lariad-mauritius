import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = "public/images";
const directory = path.join(root, "responsive");
await fs.mkdir(directory, { recursive: true });
const manifest = {};
for (const file of (await fs.readdir(root)).filter(name => name.endsWith(".webp")).sort()) {
  const source = path.join(root, file);
  const { width, height } = await sharp(source).metadata();
  const candidates = [];
  for (const size of [384, 640, 960]) {
    if (size >= width) continue;
    const name = file.replace(/\.webp$/, "-" + size + ".webp");
    await sharp(source).resize({ width: size }).webp({ quality: 83 }).toFile(path.join(directory, name));
    candidates.push("/images/responsive/" + name + " " + size + "w");
  }
  candidates.push("/images/" + file + " " + width + "w");
  manifest["/images/" + file] = { width, height, srcSet: candidates.join(", ") };
}
await fs.writeFile("data/public-image-variants.json", JSON.stringify(manifest, null, 2) + "\n");
