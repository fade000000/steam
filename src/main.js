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

const wispUrl = new URLSearchParams(location.search).get("wisp");

try {
  const vm = await createKernel({
    distro: "./steam.erofs",
    memoryMiB: 2048,
    ...(wispUrl ? { net: wispBackend(wispUrl) } : {}),
  });

  statusEl.textContent = "Running in browser WASM";

  vm.onOutput((bytes) => {
    log(dec.decode(bytes, { stream: true }));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const cmd = input.value;
    if (!cmd) return;
    vm.write(cmd + "\n");
    input.value = "";
  });

  vm.write(
      [
        'ls -la /usr/bin/steam /opt/steamcmd/steamcmd.sh $(command -v box64 || true) 2>&1',
        'sudo -u user env HOME=/home/user LIBGL_ALWAYS_SOFTWARE=1 STEAMOS=1 STEAM_RUNTIME=1 DBUS_FATAL_WARNINGS=0 xvfb-run -a -s "-screen 0 1280x720x24" /usr/bin/steam -no-cef-sandbox -cef-disable-gpu 2>&1 || true',
      ].join("\n") + "\n"
    );
} catch (err) {
  statusEl.textContent = "boot failed";
  log(`\n[Error] ${err?.stack || err}\n`);
}
