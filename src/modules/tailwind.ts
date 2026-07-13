import * as path from 'path';
import * as fs from 'fs-extra';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { terminal } from '../utils/terminal';
import { logger } from '../utils/logger';

export const tailwindModule: WorkspaceModule = {
    name: 'tailwind',
    description: 'Install and configure Tailwind CSS',
    async add(projectPath: string, options: { packageManager?: string; force?: boolean } = {}) {
        logger.heading('Setting up Tailwind CSS...');

        const packageJsonPath = path.join(projectPath, 'package.json');
        if (!await filesystem.exists(packageJsonPath)) {
            logger.warn('No package.json found. Skipping npm installation.');
        } else {
            const spinner = logger.spinner('Installing tailwindcss and peers...').start();
            const success = await terminal.installPackages(
                projectPath,
                ['tailwindcss', 'postcss', 'autoprefixer'],
                true,
                options.packageManager
            );
            if (success) {
                spinner.succeed('Tailwind CSS installed successfully.');
            } else {
                spinner.fail('Failed to install tailwindcss.');
                return;
            }
        }

        const isTs = await filesystem.exists(path.join(projectPath, 'tsconfig.json'));
        const configExt = isTs ? 'ts' : 'js';

        // Write tailwind config
        const tailwindConfig = `/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
`;
        const tcPath = path.join(projectPath, `tailwind.config.${configExt}`);
        await filesystem.safeWriteFile(tcPath, tailwindConfig, options.force);

        // Write postcss config
        const postcssConfig = `module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
`;
        const pcPath = path.join(projectPath, 'postcss.config.js');
        await filesystem.safeWriteFile(pcPath, postcssConfig, options.force);

        // Try to inject directives to CSS file
        // Search for main CSS file in src/index.css, src/app/globals.css, index.css
        const possibleCssFiles = [
            'src/index.css',
            'src/app/globals.css',
            'src/globals.css',
            'index.css',
            'src/styles.css'
        ];
        
        const directives = `@tailwind base;
@tailwind components;
@tailwind utilities;
`;

        let cssInjected = false;
        for (const file of possibleCssFiles) {
            const fullPath = path.join(projectPath, file);
            if (await filesystem.exists(fullPath)) {
                try {
                    let content = await fs.readFile(fullPath, 'utf8');
                    if (!content.includes('@tailwind')) {
                        content = directives + '\n' + content;
                        await fs.writeFile(fullPath, content, 'utf8');
                        logger.success(`Injected Tailwind directives into ${file}`);
                        cssInjected = true;
                        break;
                    }
                } catch (e: any) {
                    // Ignore and try next
                }
            }
        }

        if (!cssInjected) {
            // Write a default css file
            const defaultCssPath = path.join(projectPath, 'src', 'index.css');
            await filesystem.safeWriteFile(defaultCssPath, directives, options.force);
            logger.info('Created src/index.css with Tailwind CSS directives');
        }

        logger.success('Tailwind CSS setup completed!');
    }
};
