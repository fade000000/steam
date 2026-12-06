import { createKernel, wispBackend } from "unkernel/web";

const term = document.getElementById("term");
const statusEl = document.getElementById("status");
const form = document.getElementById("cmd-form");
const input = document.getElementById("cmd-input");

const dec = new TextDecoder();
const log = (msg) => {
  term.textContent += msg;
  term.scrollTop = term.scrollHeight;
};

log("helo unkernel, can u see tis col steam thing?\n");
log("Booting Linux in WASM + mounting steam.erofs...\n\n");

const wispUrl = new URLSearchParams(location.search).get("wisp");

try {
  const vm = await createKernel({
    distro: "./steam.erofs",
    memoryMiB: 2048,
    ...(wispUrl ? { net: wispBackend(wispUrl) } : {}),
  });

  vm.onOutput((bytes) => {
    log(dec.decode(bytes, { stream: true }));
  });

  // Helper to run commands via unkernel's exec RPC
  const run = async (cmd, args = []) => {
    log(`\n$ ${cmd} ${args.join(" ")}\n`);
    try {
      const res = await vm.exec(cmd, args);
      if (res.stdout) log(res.stdout);
      if (res.stderr) log(res.stderr);
      return res;
    } catch (e) {
      log(`[Exec failed] ${e.message}\n`);
    }
  };

  // Wait 1.5s for init / kwbox to mount and start listening
  await new Promise((r) => setTimeout(r, 1500));
  statusEl.textContent = "Ready - Executing Steam check...";

  // 1. Check system and Steam files
  await run("uname", ["-a"]);
  await run("which", ["box64", "steam"]);
  await run("ls", ["-lh", "/usr/bin/steam", "/opt/steamcmd"]);

  // 2. Test box64 binary translation
  await run("box64", ["-v"]);

  // 3. Try launching Steam under Xvfb!
  statusEl.textContent = "Running Steam in browser...";
  await run("bash", [
    "-c",
    "LIBGL_ALWAYS_SOFTWARE=1 STEAMOS=1 STEAM_RUNTIME=1 DBUS_FATAL_WARNINGS=0 xvfb-run -a -s '-screen 0 1280x720x24' /usr/bin/steam -no-cef-sandbox -cef-disable-gpu",
  ]);

  // Hook up the input bar so you can type any command
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const line = input.value.trim();
    if (!line) return;
    input.value = "";
    const parts = line.split(" ");
    await run(parts[0], parts.slice(1));
  });

} catch (err) {
  statusEl.textContent = "Boot failed";
  log(`\n[Error] ${err?.stack || err}\n`);
}
