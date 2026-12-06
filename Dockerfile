FROM debian:trixie-slim

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl wget xz-utils tar sudo \
    xvfb xauth x11-utils openbox dbus \
    mesa-utils libgl1-mesa-dri libglx-mesa0 libegl-mesa0 \
    libstdc++6 libgcc-s1 libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 \
    libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 \
    libxrandr2 libgbm1 libasound2t64 libpango-1.0-0 libcairo2 \
    && (apt-get install -y --no-install-recommends box64 || true) \
    && rm -rf /var/lib/apt/lists/*

# Extract steam.deb into /tmp/steam first so we don't clobber Debian's /lib -> /usr/lib symlink
RUN mkdir -p /opt/steamcmd /tmp/steam && \
    curl -fsSL "https://cdn.akamai.steamstatic.com/client/installer/steam.deb" -o /tmp/steam.deb && \
    dpkg -x /tmp/steam.deb /tmp/steam && \
    if [ -d /tmp/steam/usr ]; then cp -a /tmp/steam/usr/. /usr/; fi && \
    if [ -d /tmp/steam/lib ]; then cp -a /tmp/steam/lib/. /usr/lib/; fi && \
    if [ -d /tmp/steam/etc ]; then cp -a /tmp/steam/etc/. /etc/; fi && \
    rm -rf /tmp/steam /tmp/steam.deb && \
    curl -fsSL "https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz" | tar -xz -C /opt/steamcmd

# Required by unkernel custom distro contract
RUN mkdir -p /usr/lib /usr/local/sbin && \
    echo "debiansteam" > /usr/lib/kw-distro && \
    useradd -m -s /bin/bash user && \
    echo "user ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/user && \
    chmod 0440 /etc/sudoers.d/user

RUN cat <<'EOF' > /usr/local/sbin/kw-init
#!/bin/sh
if [ -x /usr/lib/kw/rc ]; then
  /usr/lib/kw/rc
fi
exec /usr/bin/kwbox tty serve
EOF
RUN chmod +x /usr/local/sbin/kw-init
