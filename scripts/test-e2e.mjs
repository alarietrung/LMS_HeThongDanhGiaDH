import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, existsSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

if (
  !existsSync("apps/api/dist/main.js") ||
  !existsSync("apps/web/.next/BUILD_ID")
) {
  console.error("Chạy npm run build trước khi chạy test:e2e.");
  process.exit(1);
}

mkdirSync(".data/test-runs", { recursive: true });
const runDir = mkdtempSync(path.join(root, ".data/test-runs/e2e-"));
const apiPort = 4102;
const webInternalPort = 3003;
const proxyPort = 3002;
const baseUrl = `http://localhost:${proxyPort}`;

const apiEnv = {
  ...process.env,
  NODE_ENV: "test",
  DEMO_MODE: "true",
  DATA_DIR: path.join(runDir, "postgres"),
  API_PORT: String(apiPort),
  API_HOST: "127.0.0.1",
  APP_URL: baseUrl,
  DATABASE_URL: "",
  REDIS_URL: "",
};

const api = spawn(process.execPath, ["apps/api/dist/main.js"], {
  cwd: root,
  env: apiEnv,
  stdio: ["ignore", "pipe", "pipe"],
});

const webRequire = createRequire(path.join(root, "apps/web/package.json"));
const web = spawn(
  process.execPath,
  [
    webRequire.resolve("next/dist/bin/next"),
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(webInternalPort),
  ],
  {
    cwd: path.join(root, "apps/web"),
    env: {
      ...process.env,
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);

// Route /api, /auth, /health straight to the isolated E2E API (:4102) so we never
// hit a baked-in build-time rewrite target (:4100) or the live .data/postgres DB.
const proxy = http.createServer((req, res) => {
  const url = req.url || "/";
  const isApi =
    url.startsWith("/api/") ||
    url.startsWith("/auth/") ||
    url.startsWith("/health/");
  const targetPort = isApi ? apiPort : webInternalPort;
  const upstream = http.request(
    {
      hostname: "127.0.0.1",
      port: targetPort,
      path: url,
      method: req.method,
      headers: {
        ...req.headers,
        host: `localhost:${proxyPort}`,
      },
    },
    (upRes) => {
      res.writeHead(upRes.statusCode || 502, upRes.headers);
      upRes.pipe(res);
    },
  );
  upstream.on("error", (err) => {
    if (!res.headersSent) res.writeHead(502);
    res.end(`Proxy error: ${err.message}`);
  });
  req.pipe(upstream);
});

let logs = "";
api.stdout.on("data", (d) => (logs += `[api] ${d}`));
api.stderr.on("data", (d) => (logs += `[api] ${d}`));
web.stdout.on("data", (d) => (logs += `[web] ${d}`));
web.stderr.on("data", (d) => (logs += `[web] ${d}`));

async function waitFor(url, label) {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`${label} did not become ready:\n${logs.slice(-4000)}`);
}

try {
  await new Promise((resolve, reject) => {
    proxy.once("error", reject);
    proxy.listen(proxyPort, "127.0.0.1", resolve);
  });
  await waitFor(`http://127.0.0.1:${apiPort}/health/ready`, "API");
  await waitFor(`http://127.0.0.1:${webInternalPort}/login`, "Web");
  await waitFor(`${baseUrl}/health/ready`, "Proxy->API");
  const pwBin = path.join(root, "node_modules/@playwright/test/cli.js");
  const testProc = spawn(process.execPath, [pwBin, "test"], {
    cwd: path.join(root, "apps/web"),
    env: { ...process.env, E2E_BASE_URL: baseUrl },
    stdio: "inherit",
  });
  const code = await new Promise((resolve) => testProc.on("exit", resolve));
  process.exitCode = code ?? 1;
} finally {
  proxy.close();
  api.kill();
  web.kill();
}
