// Facts about the upstream CADCraft project (github.com/storytold/cadcraft).
/** Release the download links point to. */
export const CADCRAFT_VERSION = '0.22.1';

/**
 * Version of the hosted web build in public/cadcraft-app/. Bump together with
 * that folder; the editor bridge (src/lib/cad-editor.ts) must be re-tested.
 */
export const CADCRAFT_WEB_VERSION = '0.18.0';

const REPO = 'https://github.com/storytold/cadcraft';
const RELEASE = `${REPO}/releases/download/v${CADCRAFT_VERSION}`;

export const cadcraftLinks = {
  repo: REPO,
  wiki: `${REPO}/wiki`,
  releases: `${REPO}/releases/tag/v${CADCRAFT_VERSION}`,
  launcher: 'https://github.com/storytold/craft-launcher/releases/latest',
  checksums: `${RELEASE}/SHA256SUMS.txt`,
  windows: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-windows-x64.msi`,
  macos: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-macos-universal.dmg`,
  linux: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-linux-x86_64.flatpak`,
  freebsd: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-freebsd-x86_64.tar.gz`,
  web: `${RELEASE}/cadcraft-web-${CADCRAFT_VERSION}.zip`,
  /** Self-hosted copy of the official web build (public/cadcraft-app/). */
  app: '/cadcraft-app/index.html',
} as const;

export const cadcraftCliPackages = {
  macOS: [
    {
      label: 'Universal',
      url: `${RELEASE}/cadcraft-cli-${CADCRAFT_VERSION}-macos-universal.zip`,
    },
  ],
  Windows: [
    {
      label: 'x64',
      url: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-windows-x64-portable.zip`,
    },
    {
      label: 'ARM64',
      url: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-windows-arm64-portable.zip`,
    },
  ],
  Linux: [
    {
      label: 'x86_64',
      url: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-linux-x86_64.tar.gz`,
    },
    {
      label: 'ARM64',
      url: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-linux-aarch64.tar.gz`,
    },
    {
      label: 'RISC-V 64',
      url: `${RELEASE}/cadcraft-${CADCRAFT_VERSION}-linux-riscv64.tar.gz`,
    },
  ],
} as const;
