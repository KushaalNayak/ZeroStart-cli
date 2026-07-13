import * as path from 'path';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { terminal } from '../utils/terminal';
import { logger } from '../utils/logger';

export const eslintModule: WorkspaceModule = {
    name: 'eslint',
    description: 'Install and configure ESLint rules',
    async add(projectPath: string, options: { packageManager?: string; force?: boolean } = {}) {
        logger.heading('Setting up ESLint...');

        const packageJsonPath = path.join(projectPath, 'package.json');
        const tsconfigExists = await filesystem.exists(path.join(projectPath, 'tsconfig.json'));

        if (!await filesystem.exists(packageJsonPath)) {
            logger.warn('No package.json found. Skipping npm installation.');
        } else {
            const deps = ['eslint'];
            if (tsconfigExists) {
                deps.push('@typescript-eslint/parser', '@typescript-eslint/eslint-plugin');
            }
            const spinner = logger.spinner('Installing eslint packages...').start();
            const success = await terminal.installPackages(projectPath, deps, true, options.packageManager);
            if (success) {
                spinner.succeed('ESLint installed successfully.');
                
                // Add lint script to package.json
                try {
                    const pkg = await filesystem.readJson(packageJsonPath);
                    pkg.scripts = pkg.scripts || {};
                    if (!pkg.scripts.lint) {
                        pkg.scripts.lint = "eslint . --ext .js,.ts,.jsx,.tsx";
                        await filesystem.writeJson(packageJsonPath, pkg);
                        logger.success('Added "lint" script to package.json');
                    }
                } catch (e: any) {
                    logger.warn(`Could not add script to package.json: ${e.message}`);
                }
            } else {
                spinner.fail('Failed to install eslint packages.');
            }
        }

        const eslintConfig: any = {
            env: {
                browser: true,
                es2021: true,
                node: true
            },
            extends: [
                "eslint:recommended"
            ],
            parserOptions: {
                ecmaVersion: "latest",
                sourceType: "module"
            },
            rules: {
                "no-unused-vars": "warn",
                "no-console": "off"
            }
        };

        if (tsconfigExists) {
            eslintConfig.parser = "@typescript-eslint/parser";
            eslintConfig.extends.push("plugin:@typescript-eslint/recommended");
        }

        const configPath = path.join(projectPath, '.eslintrc.json');
        await filesystem.safeWriteFile(configPath, JSON.stringify(eslintConfig, null, 2), options.force);

        logger.success('ESLint configuration complete!');
    }
};
