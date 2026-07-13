# ZeroStart CLI 🚀

> **Transform your development workflow from project scaffolding to a complete developer workspace toolkit.**

<div align="center">

[![npm version](https://img.shields.io/npm/v/zerostart-cli?color=00F2FE&label=version&style=for-the-badge)](https://www.npmjs.com/package/zerostart-cli)
[![npm downloads](https://img.shields.io/npm/dm/zerostart-cli?color=4FACFE&style=for-the-badge)](https://www.npmjs.com/package/zerostart-cli)
[![License: MIT](https://img.shields.io/badge/license-MIT-00C9FF?style=for-the-badge)](./LICENSE)

[🌐 Website](https://zerostart.zeroonedevs.in) • [📦 npm Registry](https://www.npmjs.com/package/zerostart-cli) • [🐛 Report Bug](https://github.com/KushaalNayak/ZeroStart-cli/issues)

</div>

---

## 📖 Introduction

**ZeroStart** is an open-source CLI focused on improving the entire developer setup experience. Rather than just creating files and leaving, ZeroStart stays useful throughout the entire workspace lifecycle. 

Scaffold beautiful boilerplates, install and configure features dynamically with the modular plugin system, analyze system dependencies, and inspect projects for best practices.

---

## ✨ Core Features

*   **🧙 Setup Wizard**: An interactive prompt flow to select name, language, package manager, compiler flags, and add-ons.
*   **🔌 Modular "add" System**: Configure Docker, Prisma, Shadcn, ESLint, Prettier, Tailwind CSS, and GitHub Actions in a single command.
*   **🩺 Environment Doctor**: Checks for missing developer dependencies (Git, Node, npm, Docker, pnpm, bun, VS Code) and links solutions.
*   **🔍 Project Inspector**: Audits codebases for READMEs, Licenses, configs, and pipelines with suggestions.
*   **🆕 AI Architect**: Describe a project in natural language and watch the AI scaffold it instantly.

---

## ⚡ Quick Start

### 1. Installation
Install the toolkit globally:
```bash
npm install -g zerostart-cli
```

### 2. Create a Project
Start the workspace creation wizard:
```bash
zerostart
```

### 3. Add Plugins
Supercharge an existing project:
```bash
zerostart add prisma
zerostart add docker
```

---

## 🛠 Command Reference

### Workspace Scaffolding & Setup

| Command | Action |
| :--- | :--- |
| `zerostart` | Starts the interactive creation wizard |
| `zerostart init [project-name]` | Initializes a project in the designated directory |
| `zerostart ai [prompt]` | Scaffolds a custom project structure using generative AI |

### Workspace Toolkit & Diagnostics

| Command | Action |
| :--- | :--- |
| `zerostart add <module>` | Installs & sets up a plugin (e.g. `docker`, `prisma`, `shadcn`) |
| `zerostart doctor` | Runs diagnostics on your local developer environment |
| `zerostart inspect` | Audits the project setup and suggests configurations |

### Shortcuts (Scaffold Instantly) ⚡

Create standard setups in one line:
```bash
zerostart web-react my-portfolio
zerostart dsa-cpp practice-run
zerostart ml-py neural-net
```

---

## 🔌 Modular "add" Extensions

The modular `add` system installs dependencies and generates correct configurations automatically.

*   **`eslint`**: Installs linter rules, configures `.eslintrc.json`, and appends `lint` to `package.json`.
*   **`prettier`**: Installs formatter rules, configures `.prettierrc` / `.prettierignore`, and appends `format`.
*   **`tailwind`**: Installs tailwindcss & peers, configures `tailwind.config` / `postcss.config`, and injects directives.
*   **`docker`**: Configures custom multi-stage Dockerfiles tailored for React, Next.js, Python, or Java.
*   **`github-actions`**: Generates automated CI pipelines under `.github/workflows/ci.yml`.
*   **`prisma`**: Installs Prisma, configures SQLite database provider, and initializes schema models.
*   **`shadcn`**: Non-interactively configures Tailwind UI utilities, creating `components.json` and aliases.

---

## 🔧 Module Development Guide

ZeroStart is designed for future extensibility. Adding a new module is simple:

### 1. Create a Module File
Save your file as `src/modules/my-module.ts`:

```typescript
import * as path from 'path';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { terminal } from '../utils/terminal';
import { logger } from '../utils/logger';

export const myModule: WorkspaceModule = {
    name: 'my-module',
    description: 'Brief description of what this module configures',
    async add(projectPath, options) {
        logger.heading('Setting up My Module...');
        
        // 1. Install packages
        await terminal.installPackages(projectPath, ['my-package'], false, options.packageManager);
        
        // 2. Generate configuration files
        await filesystem.safeWriteFile(
            path.join(projectPath, 'my-config.json'), 
            JSON.stringify({ active: true }, null, 2), 
            options.force
        );
        
        logger.success('My Module configured successfully!');
    }
};
```

### 2. Register Your Module
Export it from `src/modules/index.ts`:

```typescript
import { myModule } from './my-module';

export const modules: Record<string, WorkspaceModule> = {
    // ... existing modules
    'my-module': myModule
};
```

---

## 🗂 Source Code Structure

```
src/
├── cli.ts                    ← CLI Entry & Command configurations
├── types.ts                  ← TypeScript definitions
├── commands/
│   ├── create.ts             ← Setup Wizard
│   ├── add.ts                ← Add Command
│   ├── doctor.ts             ← Environment Doctor
│   └── inspect.ts            ← Project Inspector
├── modules/
│   ├── docker.ts             ← Docker Module
│   ├── prisma.ts             ← Prisma Module
│   ├── shadcn.ts             ← Shadcn/ui Module
│   └── (prettier/eslint...)  ← Formatting and Linting Modules
└── utils/
    ├── terminal.ts           ← Exec & Package helpers
    ├── filesystem.ts         ← Overwrite-safe write helpers
    └── logger.ts             ← Beautiful chalk logging
```

---

## 📄 License

MIT © [ZeroStart](https://zerostart.zeroonedevs.in)
