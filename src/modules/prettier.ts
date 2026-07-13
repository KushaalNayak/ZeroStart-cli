import * as path from 'path';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { terminal } from '../utils/terminal';
import { logger } from '../utils/logger';

export const prettierModule: WorkspaceModule = {
    name: 'prettier',
    description: 'Install and configure Prettier formatting',
    async add(projectPath: string, options: { packageManager?: string; force?: boolean } = {}) {
        logger.heading('Setting up Prettier...');

        const packageJsonPath = path.join(projectPath, 'package.json');
        if (!await filesystem.exists(packageJsonPath)) {
            logger.warn('No package.json found. Skipping npm installation.');
        } else {
            const spinner = logger.spinner('Installing prettier package...').start();
            const success = await terminal.installPackages(projectPath, ['prettier'], true, options.packageManager);
            if (success) {
                spinner.succeed('Prettier installed successfully.');
                
                // Add format script to package.json
                try {
                    const pkg = await filesystem.readJson(packageJsonPath);
                    pkg.scripts = pkg.scripts || {};
                    if (!pkg.scripts.format) {
                        pkg.scripts.format = "prettier --write .";
                        await filesystem.writeJson(packageJsonPath, pkg);
                        logger.success('Added "format" script to package.json');
                    }
                } catch (e: any) {
                    logger.warn(`Could not add script to package.json: ${e.message}`);
                }
            } else {
                spinner.fail('Failed to install prettier package.');
            }
        }

        const prettierConfig = {
            semi: true,
            trailingComma: "all",
            singleQuote: true,
            printWidth: 100,
            tabWidth: 4
        };

        const configPath = path.join(projectPath, '.prettierrc');
        await filesystem.safeWriteFile(configPath, JSON.stringify(prettierConfig, null, 2), options.force);

        const ignoreContent = `node_modules/
dist/
build/
coverage/
.next/
.svelte-kit/
package-lock.json
pnpm-lock.yaml
yarn.lock
`;
        const ignorePath = path.join(projectPath, '.prettierignore');
        await filesystem.safeWriteFile(ignorePath, ignoreContent, options.force);

        logger.success('Prettier configuration complete!');
    }
};
