# ZeroStart CLI 🚀

> **Create and deploy a complete project — in seconds.**

[![npm version](https://img.shields.io/npm/v/zerostart-cli?color=cyan&label=version&style=flat-square)](https://www.npmjs.com/package/zerostart-cli)
[![npm downloads](https://img.shields.io/npm/dm/zerostart-cli?color=blue&style=flat-square)](https://www.npmjs.com/package/zerostart-cli)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

**ZeroStart** is a complete **Developer Workspace Toolkit** that scaffolds projects via an interactive wizard, monitors environment health, analyzes workspace structures, and manages modular plugins — all with a single interactive tool.

🌐 **Website:** [zerostart.zeroonedevs.in](https://zerostart.zeroonedevs.in)
📦 **npm:** [npmjs.com/package/zerostart-cli](https://www.npmjs.com/package/zerostart-cli)

---

## 📦 Installation

Install globally to use the `zerostart` command anywhere:

```bash
npm install -g zerostart-cli
```

---

## ✨ Features

- **🏆 Workspace Wizard**: Interactive project scaffolding (Name, Framework, Package Manager, Git, ESLint, Prettier, Tailwind, Docker, CI/CD).
- **🔌 Modular "add" System**: Configure Docker, Prisma, Shadcn, ESLint, Prettier, Tailwind, and GitHub Actions in seconds.
- **🩺 Environment Doctor**: Check your local installation status for Node.js, Git, Docker, package managers, and VS Code.
- **🔍 Project Inspector**: Audit your workspace for documentation, licenses, lint rules, and container setups.
- **🆕 AI Architect**: Build custom projects from a single sentence prompt.

---

## ⚡ Quick Start

### 1. Launch the Interactive Workspace Wizard
```bash
zerostart
```

### 2. Add features to an existing project
```bash
zerostart add docker
zerostart add prisma
zerostart add shadcn
```

### 3. Check environment health
```bash
zerostart doctor
```

### 4. Analyze current project configuration
```bash
zerostart inspect
```

---

## 🛠 Commands

### Workspace & Core

| Command | Description |
| :--- | :--- |
| `zerostart` | Launch the interactive workspace creation wizard |
| `zerostart init [name]` | Initialize a project in the current directory or specified folder |
| `zerostart add <module>` | Add and configure a workspace plugin (e.g. docker, prisma, eslint, prettier) |
| `zerostart doctor` | Verify system requirements and development tool status |
| `zerostart inspect` | Audit project files and generate optimization recommendations |
| `zerostart ai [prompt]` | **AI Architect**: Build a project from description |
| `zerostart deploy` | Deploy project (Vercel / Netlify) |

### Shortcut Commands ⚡

Skip the wizard — create a project in one line:

```bash
zerostart dsa-cpp my-solution
zerostart web-react my-portfolio
zerostart ml-py my-model
```

---

## 🔌 Module Development Guide

Adding future modules is simple and only requires creating a single module file under `src/modules/`.

### 1. Define a Workspace Module
Each module implements the `WorkspaceModule` interface:

```typescript
import { WorkspaceModule } from './types';

export const myNewModule: WorkspaceModule = {
    name: 'my-module',
    description: 'Installs and configures my custom feature',
    async add(projectPath, options) {
        // 1. Install packages
        await terminal.installPackages(projectPath, ['my-package'], false, options.packageManager);
        
        // 2. Write configs
        await filesystem.safeWriteFile(
            path.join(projectPath, 'my.config.js'), 
            'module.exports = {}', 
            options.force
        );
    }
};
```

### 2. Register Your Module
Export your module in `src/modules/index.ts`:

```typescript
import { myNewModule } from './my-module';

export const modules: Record<string, WorkspaceModule> = {
    // ... existing modules
    'my-module': myNewModule
};
```

---

## 🔧 Development

```bash
# Clone the repo
git clone https://github.com/KushaalNayak/ZeroStart-cli.git
cd ZeroStart-cli

# Install dependencies
npm install

# Compile & Lint
npm run compile
npm run lint

# Run locally
node ./out/cli.js
```

### Source Code Structure

```
src/
├── cli.ts                    ← CLI Entry & Commander configs
├── types.ts                  ← Global project types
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

> **Made with ❤️ by the ZeroStart team — [zerostart.zeroonedevs.in](https://zerostart.zeroonedevs.in)**

