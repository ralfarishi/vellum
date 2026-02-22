# Introduction

<div align="center">

```text
  ██╗   ██╗███████╗██╗     ██╗     ██╗   ██╗███╗   ███╗
  ██║   ██║██╔════╝██║     ██║     ██║   ██║████╗ ████║
  ██║   ██║█████╗  ██║     ██║     ██║   ██║██╔████╔██║
  ╚██╗ ██╔╝██╔══╝  ██║     ██║     ██║   ██║██║╚██╔╝██║
   ╚████╔╝ ███████╗███████╗███████╗╚██████╔╝██║ ╚═╝ ██║
    ╚═══╝  ╚══════╝╚══════╝╚══════╝ ╚═════╝ ╚═╝     ╚═╝
```

</div>

Named after the ancient durable parchment, **Vellum** turns your volatile cloud data into permanent local records. It serves as the essential, private bridge for Supabase users to ensure data longevity through elegant, local execution.

---

## ✨ Features

- 🎨 **Cinematic CLI**: Experience a beautiful, eye-catching terminal interface that feels more like a premium app than a utility tool. Powered by immersive `@clack/prompts` and vibrant `picocolors`.
- 🚀 **Bun-Powered**: Engineered for extreme velocity. Built on the Bun runtime for near-instant execution and zero-bloat.
- 🛡️ **Robust Validation**: Powered by `zod` for surgical precision in connection strings and input verification.
- 🧩 **Modular Modes**:
  - `🍕 Full`: The whole enchilada (Schema + Data).
  - `🥩 Data Only`: Just the juicy records.
  - `🦴 Schema Only`: The structural DNA of your database.
  - `🎯 Selective`: Target specific tables or squad a list of tables.
- 🔒 **Privacy First**: Zero telemetry. Zero middle-men. Your credentials and data are handled locally and never leave your machine. Pure, unadulterated local power.

---

## 🛠️ Requirements

Ensure you have the following installed:

- [Bun](https://bun.sh) (v1.x+)
- `pg_dump` (PostgreSQL client tools)

---

## 🚀 Quick Start

1. **Install Dependencies**

   ```bash
   bun install
   ```

2. **Run Vellum Backup**

   ```bash
   bun backup
   ```

3. **Run Vellum Restore**

   ```bash
   bun restore
   ```

---

## 📜 Design Philosophy

Vellum isn't just a script; it's a piece of craftsmanship. We believe that utility tools should feel as premium as the applications they support. No more ugly, monolithic scripts—just a smooth, interactive experience that respects your time and your data.

Everything happens locally. Vellum doesn't track you, doesn't phone home, and doesn't store your credentials anywhere but where you put them. It's a direct, private handshake between your machine and your database.

---

## 📂 Backup Structure

Backups are stashed in the `./backups` directory by default, timestamped and organized:

- `full_20240101_120000.sql`
- `data_20240101_123045.sql`
- `table_users_20240101_130000.sql`

