import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const viteCli = resolve(projectRoot, "node_modules", "vite", "bin", "vite.js");
const port = Number(process.env.MEALY_LOCKER_PORT || 4178);
const appUrl = `http://127.0.0.1:${port}/`;

function openBrowser() {
  const launcher = spawn("cmd.exe", ["/c", "start", "", appUrl], {
    detached: true,
    stdio: "ignore",
  });
  launcher.unref();
}

async function servesThisApp() {
  try {
    const response = await fetch(appUrl, { signal: AbortSignal.timeout(1200) });
    const html = await response.text();
    return response.ok && html.includes("<title>Mealy Locker Simulator</title>");
  } catch {
    return false;
  }
}

async function waitForServer(server) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`Preview server exited with code ${server.exitCode}.`);
    }
    if (await servesThisApp()) return;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }
  server.kill();
  throw new Error(`Preview server did not become ready at ${appUrl}`);
}

async function main() {
  if (!existsSync(viteCli)) {
    throw new Error("Project dependencies are missing. Connect once and run npm ci, then this launcher will work offline.");
  }

  const existingServer = await servesThisApp();
  if (!existingServer) {
    console.log("Building the app using locally installed packages...");
    const build = spawnSync(process.execPath, [viteCli, "build"], {
      cwd: projectRoot,
      stdio: "inherit",
    });
    if (build.error) throw build.error;
    if (build.status !== 0) throw new Error(`Build failed with exit code ${build.status}.`);

    console.log(`Starting local preview at ${appUrl}`);
    const server = spawn(
      process.execPath,
      [viteCli, "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
      { cwd: projectRoot, stdio: "inherit" },
    );

    server.once("error", (error) => {
      console.error(`Could not start the preview server: ${error.message}`);
    });
    await waitForServer(server);
    process.once("SIGINT", () => server.kill());
    process.once("SIGTERM", () => server.kill());
    server.once("exit", (code) => {
      if (code && code !== 0) console.error(`Preview server stopped with code ${code}.`);
    });
    console.log("App is ready. Close this window to stop the local server.");
  } else {
    console.log(`Using the existing local app at ${appUrl}`);
  }

  openBrowser();
  if (existingServer) return;
  await new Promise((resolvePromise) => {
    process.once("SIGINT", resolvePromise);
    process.once("SIGTERM", resolvePromise);
  });
}

main().catch((error) => {
  console.error(`\nOffline launcher failed: ${error.message}`);
  process.exitCode = 1;
});
