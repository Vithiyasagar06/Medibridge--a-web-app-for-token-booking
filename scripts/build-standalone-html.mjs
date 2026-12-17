import fs from "node:fs";
import path from "node:path";
import esbuild from "esbuild";
import postcss from "postcss";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

const rootDir = process.cwd();
const cssInputPath = path.join(rootDir, "src", "app", "globals.css");
const entryPath = path.join(rootDir, "src", "standalone.tsx");
const outputHtmlPath = path.join(rootDir, "Medi-Bridge.html");

async function buildStandaloneHtml() {
  const rawCss = fs.readFileSync(cssInputPath, "utf8");
  const cssResult = await postcss([
    tailwindcss(path.join(rootDir, "tailwind.config.ts")),
    autoprefixer(),
  ]).process(rawCss, { from: cssInputPath });

  const bundleResult = await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    minify: true,
    format: "iife",
    platform: "browser",
    target: ["es2020"],
    tsconfig: path.join(rootDir, "tsconfig.json"),
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_SUPABASE_URL": '""',
      "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '""',
    },
    write: false,
  });

  const jsCode = bundleResult.outputFiles[0].text.replace(
    /<\/script>/gi,
    "<\\/script>"
  );
  const cssCode = cssResult.css.replace(/<\/style>/gi, "<\\/style>");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Medi-Bridge — Smart Clinic Token Booking &amp; Live Queue</title>
  <style>${cssCode}</style>
</head>
<body class="min-h-screen bg-[#F4F6F4] font-sans text-[#1A1F1C]">
  <div id="root"></div>
  <script>${jsCode}</script>
</body>
</html>
`;

  fs.writeFileSync(outputHtmlPath, html, "utf8");
  const kb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
  console.log(`Generated ${outputHtmlPath} (${kb} KB)`);
}

buildStandaloneHtml().catch((err) => {
  console.error(err);
  process.exit(1);
});
