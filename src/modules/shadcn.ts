import * as path from 'path';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { terminal } from '../utils/terminal';
import { logger } from '../utils/logger';

export const shadcnModule: WorkspaceModule = {
    name: 'shadcn',
    description: 'Install and configure shadcn/ui components support',
    async add(projectPath: string, options: { packageManager?: string; force?: boolean } = {}) {
        logger.heading('Setting up shadcn/ui...');

        const packageJsonPath = path.join(projectPath, 'package.json');
        if (!await filesystem.exists(packageJsonPath)) {
            logger.error('package.json not found! shadcn/ui requires a Node.js web project.');
            return;
        }

        const isTs = await filesystem.exists(path.join(projectPath, 'tsconfig.json'));
        const ext = isTs ? 'ts' : 'js';

        const spinner = logger.spinner('Installing shadcn dependencies...').start();
        const deps = ['clsx', 'tailwind-merge', 'class-variance-authority', 'tailwindcss-animate', 'lucide-react'];
        const success = await terminal.installPackages(projectPath, deps, false, options.packageManager);
        if (success) {
            spinner.succeed('Dependencies installed successfully.');
        } else {
            spinner.fail('Failed to install dependencies.');
            return;
        }

        // 1. Create components.json
        const componentsJson = {
            "$schema": "https://ui.shadcn.com/schema.json",
            "style": "default",
            "rsc": true,
            "tsx": isTs,
            "tailwind": {
                "config": `tailwind.config.${isTs ? 'ts' : 'js'}`,
                "css": "src/app/globals.css",
                "baseColor": "slate",
                "cssVariables": true,
                "prefix": ""
            },
            "aliases": {
                "components": "@/components",
                "utils": "@/lib/utils",
                "ui": "@/components/ui"
            }
        };

        const compJsonPath = path.join(projectPath, 'components.json');
        await filesystem.safeWriteJson(compJsonPath, componentsJson, options.force);

        // 2. Create lib/utils.ts or lib/utils.js
        const utilsDir = path.join(projectPath, 'src', 'lib');
        const utilsPath = path.join(utilsDir, `utils.${ext}`);
        
        const utilsContent = `import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
`;
        await filesystem.ensureDir(utilsDir);
        await filesystem.safeWriteFile(utilsPath, utilsContent, options.force);

        // 3. Make sure tailwind-merge is setup and we have placeholder directories for components
        await filesystem.ensureDir(path.join(projectPath, 'src', 'components', 'ui'));

        logger.success('shadcn/ui setup completed! You can now run `npx shadcn-ui@latest add <component>` to add components.');
    }
};
