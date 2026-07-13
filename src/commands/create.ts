import inquirer from 'inquirer';
import chalk from 'chalk';
import * as path from 'path';
import * as fs from 'fs-extra';
import { ProjectConfig, ProjectLanguage, ProjectType } from '../types';
import { TemplateManager } from '../managers/TemplateManager';
import { GitManager } from '../managers/GitManager';
import { validators } from '../utils/validators';
import { logger } from '../utils/logger';
import { modules } from '../modules';
import { terminal } from '../utils/terminal';
import open from 'open';

async function openUrl(url: string) {
    logger.info(`Opening URL: ${url}`);
    await open(url);
}

export async function handleCreateCommand(initialName?: string) {
    // ── STEP 1: What category are you building?
    const CAT_WEB = '🌐 Web & Application Development';
    const CAT_CP = '🏆 Competitive Programming / DSA';

    const { category } = await inquirer.prompt([{
        type: 'list',
        name: 'category',
        message: 'What category are you building?',
        choices: [CAT_WEB, CAT_CP]
    }]);

    if (category === CAT_CP) {
        // --- COMPETITIVE PROGRAMMING FLOW (Preserve original behavior) ---
        const { language } = await inquirer.prompt([{
            type: 'list',
            name: 'language',
            message: 'Select Language:',
            choices: [ProjectLanguage.CPP, ProjectLanguage.Java, ProjectLanguage.Python]
        }]);

        const { name } = await inquirer.prompt([{
            type: 'input',
            name: 'name',
            message: 'Project Name:',
            default: initialName || 'dsa-practice',
            validate: validators.validateProjectName
        }]);

        const { cpInterface } = await inquirer.prompt([{
            type: 'list',
            name: 'cpInterface',
            message: 'Choose Practice Interface:',
            choices: [
                { name: '🌐 Online Compiler (browser)', value: 'online' },
                { name: '💻 Local Terminal (cmd)', value: 'terminal' },
                { name: '🔥 Both', value: 'both' }
            ],
            default: 'both'
        }]);

        const projectPath = path.join(process.cwd(), name);
        const config: ProjectConfig = {
            name,
            language,
            type: ProjectType.DSAPractice,
            isTheRepoPublic: false,
            description: `A DSA Practice project in ${language}`,
            path: projectPath
        };

        const spinner = logger.spinner('Generating structure...').start();
        const templateManager = new TemplateManager();
        await templateManager.createProjectStructure(config);
        spinner.succeed('Structure generated successfully.');

        // Initialize Git for DSA as requested
        const gitManager = new GitManager();
        if (await gitManager.checkGitInstalled()) {
            await gitManager.init(projectPath);
            await gitManager.commitSelective(projectPath, ['README.md', '.gitignore', 'roadmap.md'], 'feat: initialize project with ZeroStart CLI');
            await gitManager.commit(projectPath, 'chore: add project structure and configuration files');
        }

        // Open interfaces if requested
        if (cpInterface === 'online' || cpInterface === 'both') {
            const gdbLinks: Record<string, string> = {
                [ProjectLanguage.Python]: 'https://www.onlinegdb.com/online_python_compiler',
                [ProjectLanguage.Java]: 'https://www.onlinegdb.com/online_java_compiler',
                [ProjectLanguage.CPP]: 'https://www.onlinegdb.com/online_c++_compiler'
            };
            await openUrl(gdbLinks[language]!);
        }

        logger.success('\n✅ Competitive Programming workspace ready!');
        logger.info(`Location: ${projectPath}`);
        return;
    }

    // --- NEW INTERACTIVE WORKSPACE WIZARD (Web/Application development) ---
    // 1. Project Name
    const { name } = await inquirer.prompt([{
        type: 'input',
        name: 'name',
        message: 'Project Name:',
        default: initialName || 'my-app',
        validate: validators.validateProjectName
    }]);

    // 2. Framework
    const { framework } = await inquirer.prompt([{
        type: 'list',
        name: 'framework',
        message: 'Select Framework:',
        choices: [
            ProjectLanguage.React,
            ProjectLanguage.Nextjs,
            ProjectLanguage.Vue,
            ProjectLanguage.Svelte,
            ProjectLanguage.Express,
            ProjectLanguage.TypeScript,
            ProjectLanguage.HTMLCSS
        ]
    }]);

    // 3. Package Manager
    const { packageManager } = await inquirer.prompt([{
        type: 'list',
        name: 'packageManager',
        message: 'Select Package Manager:',
        choices: ['npm', 'pnpm', 'yarn', 'bun'],
        default: 'npm'
    }]);

    // 4. TypeScript (conditionally ask if HTML/CSS or TypeScript itself isn't selected)
    let useTypeScript = false;
    if (framework === ProjectLanguage.TypeScript) {
        useTypeScript = true;
    } else if (framework !== ProjectLanguage.HTMLCSS) {
        const tsAns = await inquirer.prompt([{
            type: 'confirm',
            name: 'useTypeScript',
            message: 'Use TypeScript?',
            default: true
        }]);
        useTypeScript = tsAns.useTypeScript;
    }

    // 5. Git Initialization
    const { initGit } = await inquirer.prompt([{
        type: 'confirm',
        name: 'initGit',
        message: 'Initialize Git Repository?',
        default: true
    }]);

    // 6. Checkbox for Modules/Add-ons
    const { addOns } = await inquirer.prompt([{
        type: 'checkbox',
        name: 'addOns',
        message: 'Select workspace add-ons to configure:',
        choices: [
            { name: 'Prettier (Formatter)', value: 'prettier', checked: true },
            { name: 'ESLint (Linter)', value: 'eslint', checked: true },
            { name: 'Tailwind CSS', value: 'tailwind', checked: true },
            { name: 'Docker support (Dockerfile)', value: 'docker' },
            { name: 'GitHub Actions CI workflow', value: 'github-actions' }
        ]
    }]);

    // 7. Display beautiful summary
    logger.heading('\n--- ZeroStart Workspace Setup Summary ---');
    console.log(`  ${chalk.bold('Project Name:')}    ${chalk.cyan(name)}`);
    console.log(`  ${chalk.bold('Location:')}        ${chalk.cyan(path.join(process.cwd(), name))}`);
    console.log(`  ${chalk.bold('Framework:')}       ${chalk.cyan(framework)}`);
    console.log(`  ${chalk.bold('Package Manager:')} ${chalk.cyan(packageManager)}`);
    console.log(`  ${chalk.bold('TypeScript:')}      ${useTypeScript ? chalk.green('Yes') : chalk.yellow('No')}`);
    console.log(`  ${chalk.bold('Git Init:')}        ${initGit ? chalk.green('Yes') : chalk.yellow('No')}`);
    console.log(`  ${chalk.bold('Add-ons:')}         ${addOns.length > 0 ? chalk.cyan(addOns.join(', ')) : chalk.gray('None')}`);
    console.log(chalk.gray('-------------------------------------------\n'));

    const { confirm } = await inquirer.prompt([{
        type: 'confirm',
        name: 'confirm',
        message: 'Create project with these settings?',
        default: true
    }]);

    if (!confirm) {
        logger.warn('Project creation cancelled.');
        return;
    }

    const projectPath = path.join(process.cwd(), name);
    const config: ProjectConfig = {
        name,
        language: framework,
        type: framework === ProjectLanguage.TypeScript ? ProjectType.CLITool : ProjectType.WebApp,
        isTheRepoPublic: false,
        description: `A ${framework} project setup with ZeroStart`,
        path: projectPath
    };

    // Begin scaffolding
    const genSpinner = logger.spinner('Generating base project structure...').start();
    try {
        const templateManager = new TemplateManager();
        await templateManager.createProjectStructure(config);
        genSpinner.succeed('Base structure generated.');

        // Initialize Git
        if (initGit) {
            const gitManager = new GitManager();
            if (await gitManager.checkGitInstalled()) {
                const gitSpinner = logger.spinner('Initializing Git...').start();
                await gitManager.init(projectPath);
                gitSpinner.succeed('Git initialized.');
            }
        }

        // Install packages if package.json exists
        if (await fs.pathExists(path.join(projectPath, 'package.json'))) {
            // Write package.json updates if TS is requested and framework wasn't typescript already
            if (useTypeScript && framework !== ProjectLanguage.TypeScript) {
                // Ensure typescript config
                const pkg = await fs.readJson(path.join(projectPath, 'package.json'));
                pkg.devDependencies = pkg.devDependencies || {};
                pkg.devDependencies['typescript'] = '^5.3.3';
                pkg.devDependencies['@types/node'] = '^20.11.0';
                await fs.writeJson(path.join(projectPath, 'package.json'), pkg, { spaces: 2 });
                
                const tsConfig = {
                    compilerOptions: {
                        target: "es2020",
                        module: "commonjs",
                        strict: true,
                        esModuleInterop: true,
                        skipLibCheck: true,
                        forceConsistentCasingInFileNames: true
                    }
                };
                await fs.writeJson(path.join(projectPath, 'tsconfig.json'), tsConfig, { spaces: 2 });
            }

            // Install base dependencies
            const installSpinner = logger.spinner(`Running install via ${packageManager}...`).start();
            const instResult = await terminal.execCommand(`${packageManager} install`, projectPath);
            if (instResult.code === 0) {
                installSpinner.succeed('Base dependencies installed.');
            } else {
                installSpinner.warn('Base install completed with warning/errors.');
            }
        }

        // Run chosen add-ons modules
        for (const addOn of addOns) {
            const mod = modules[addOn];
            if (mod) {
                await mod.add(projectPath, { packageManager, force: true });
            }
        }

        // Git commit all after addons
        if (initGit) {
            const gitManager = new GitManager();
            if (await gitManager.checkGitInstalled()) {
                await gitManager.commitSelective(projectPath, ['README.md', '.gitignore', 'roadmap.md'], 'feat: initialize project with ZeroStart CLI');
                await gitManager.commit(projectPath, 'chore: add project structure and configuration files');
            }
        }

        logger.success('\n✅ Workspace toolkit successfully generated your project!');
        logger.info(`Location: ${projectPath}`);
        console.log('\nGet started:');
        console.log(`  cd ${name}`);
        if (framework !== ProjectLanguage.HTMLCSS) {
            console.log(`  ${packageManager} run dev`);
        }
        console.log();

    } catch (err: any) {
        genSpinner.fail(`Failed to generate project: ${err.message}`);
    }
}
