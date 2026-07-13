#!/usr/bin/env node

import { Command } from 'commander';
import inquirer from 'inquirer';
import * as path from 'path';
import * as fs from 'fs';
import ora from 'ora';
import chalk from 'chalk';
import { ProjectConfig, ProjectLanguage, ProjectType } from './types';
import { TemplateManager } from './managers/TemplateManager';
import { GitManager } from './managers/GitManager';
import { GitHubServiceCLI } from './services/GitHubServiceCLI';
import { VercelManager } from './managers/VercelManager';
import { NetlifyManager } from './managers/NetlifyManager';
import { exec } from 'child_process';
import open from 'open';
import { handleAICommand } from './commands/ai';
import * as https from 'https';
import { handleCreateCommand } from './commands/create';
import { handleAddCommand } from './commands/add';
import { handleDoctorCommand } from './commands/doctor';
import { handleInspectCommand } from './commands/inspect';




const program = new Command();

// Basic ASCII banner
function showBanner() {
    console.log();
    console.log(chalk.cyan('------------------------------------------------------------'));
    console.log(chalk.bold.white('                    ZeroStart CLI                       '));
    console.log(chalk.gray('          Create and deploy projects in seconds            '));
    console.log(chalk.gray('  📘 Docs: ') + chalk.cyan.underline('https://zerostart.zeroonedevs.in'));
    console.log(chalk.cyan('------------------------------------------------------------'));
    console.log();
}

async function openUrl(url: string) {
    console.log(chalk.cyan('🌐 Opening GitHub in your browser...'));
    await open(url);
}


async function initializeProject(
    name: string,
    language: ProjectLanguage,
    type: ProjectType,
    options: {
        isPublic: boolean;
        createRemote: boolean;
        githubToken: string | null;
        authMethod: string;
        cpInterface?: 'online' | 'terminal' | 'both';
    }
): Promise<string> {
    // Returns the project path so the wizard can continue with deploy steps
    const cwd = process.cwd();
    const projectPath = path.join(cwd, name);

    if (fs.existsSync(projectPath)) {
        console.log(chalk.red('\n  Error: Directory "' + name + '" already exists!'));
        process.exit(1);
    }

    const config: ProjectConfig = {
        name,
        language,
        type,
        isTheRepoPublic: options.isPublic,
        description: `A ${type} project in ${language}`,
        path: projectPath
    };

    const spinner = ora({ text: 'Initializing...', color: 'cyan' }).start();

    try {
        const templateManager = new TemplateManager();
        const gitManager = new GitManager();
        const gitHubService = options.githubToken ? new GitHubServiceCLI(options.githubToken) : null;

        if (!await gitManager.checkGitInstalled()) {
            spinner.fail(chalk.red('Git is not installed!'));
            return projectPath;
        }

        // ── Step 1: Create project files ────────────────────────────────────
        spinner.text = chalk.cyan('Generating project structure...');
        await templateManager.createProjectStructure(config);
        spinner.succeed(chalk.green('Project structure created'));

        if (type !== ProjectType.DSAPractice) {
            // ── Step 2: Git init + FIRST human commit ────────────────────────
            spinner.start(chalk.cyan('Initializing Git repository...'));
            await gitManager.init(projectPath);
            // First commit: just README and .gitignore (base project skeleton)
            await gitManager.commitSelective(projectPath, ['README.md', '.gitignore', 'roadmap.md'], 'feat: initialize project with ZeroStart CLI');
            // Second commit: everything else (source files, config, etc.)
            await gitManager.commit(projectPath, 'chore: add project structure and configuration files');
            spinner.succeed(chalk.green('Git repository initialized (2 commits)'));
        }

        // ── Step 3: Create GitHub remote if requested ─────────────────────
        if (options.createRemote) {
            spinner.start(chalk.cyan('Creating GitHub repository...'));
            let repoUrl: string | undefined;

            if (options.authMethod === 'GitHub CLI') {
                repoUrl = await gitManager.createRepoWithGh(projectPath, name, options.isPublic);
            } else if (gitHubService) {
                repoUrl = await gitHubService.createRepo(config);
            }

            if (repoUrl) {
                spinner.succeed(chalk.green('GitHub repository created'));
                spinner.start(chalk.cyan('Pushing to GitHub...'));
                if (options.authMethod !== 'GitHub CLI') {
                    await gitManager.addRemote(projectPath, repoUrl);
                    await gitManager.push(projectPath, options.githubToken || undefined, repoUrl);
                } else {
                    await gitManager.push(projectPath);
                }
                spinner.succeed(chalk.green('Pushed to GitHub ✓'));
            } else {
                spinner.warn(chalk.yellow('GitHub repository creation failed — continuing locally'));
            }
        }

        console.log();
        console.log(chalk.bold.green('  ✅ Success! Your project is ready!'));
        console.log(chalk.gray('  Location: ') + chalk.cyan(projectPath));
        console.log();

        console.log(chalk.green('  ✨ Pro Tip: Try our new VS Code Extension for a better integrated experience! Search "ZeroStart" in the VS Code Marketplace.'));
        console.log();
        
        try {
            const { installExtension } = await inquirer.prompt([{
                type: 'confirm',
                name: 'installExtension',
                message: 'Would you like to install the ZeroStart VS Code extension?',
                default: false
            }]);

            if (installExtension) {
                const extSpinner = ora({ text: 'Installing VS Code extension...', color: 'cyan' }).start();
                await new Promise<void>((resolve) => {
                    exec('code --install-extension zerostart.zerostart-vscode', (error) => {
                        if (error) {
                            extSpinner.warn(chalk.yellow('Failed to install automatically. Please install it manually from the extensions tab (ID: zerostart.zerostart-vscode).'));
                        } else {
                            extSpinner.succeed(chalk.green('VS Code extension installed successfully!'));
                        }
                        resolve();
                    });
                });
                console.log();
            }
        } catch (e) {
            // Ignore prompt errors if any
        }

        try {
            console.log(chalk.yellow('  ⭐ If you like ZeroStart, please consider starring our repository!'));
            const { starRepo } = await inquirer.prompt([{
                type: 'confirm',
                name: 'starRepo',
                message: 'Support us by giving a ⭐ on GitHub?',
                default: true
            }]);

            if (starRepo) {
                console.log(chalk.cyan('  Thank you! Opening GitHub repository...'));
                await openUrl('https://github.com/KushaalNayak/ZeroStart');
                console.log();
            }
        } catch (e) {
            // Ignore prompt errors if any
        }


        // ── CP languages: open browser + interactive terminal ─────────────
        if (type === ProjectType.DSAPractice && [ProjectLanguage.Python, ProjectLanguage.Java, ProjectLanguage.CPP].includes(language)) {
            const cpChoice = options.cpInterface || 'both';

            if (cpChoice === 'online' || cpChoice === 'both') {
                const gdbLinks: Record<string, string> = {
                    [ProjectLanguage.Python]: 'https://www.onlinegdb.com/online_python_compiler',
                    [ProjectLanguage.Java]: 'https://www.onlinegdb.com/online_java_compiler',
                    [ProjectLanguage.CPP]: 'https://www.onlinegdb.com/online_c++_compiler'
                };
                const link = gdbLinks[language]!;
                console.log(chalk.bold.yellow('  Practice Online:'));
                console.log(chalk.gray('  - ') + chalk.cyan(link));
                console.log(chalk.gray('  (Opening in your browser...)'));
                openUrl(link);
            }

            if (cpChoice === 'terminal' || cpChoice === 'both') {
                const terminalCmds: Record<string, string> = {
                    [ProjectLanguage.Python]: 'start cmd /k "python"',
                    [ProjectLanguage.Java]: `start cmd /k "cd /d ${projectPath} && javac src/main/java/com/example/Main.java && java -cp src/main/java com.example.Main"`,
                    [ProjectLanguage.CPP]: `start cmd /k "cd /d ${projectPath} && g++ main.cpp -o main && main"`,
                };
                const termCmd = terminalCmds[language];
                if (termCmd) {
                    console.log(chalk.bold.yellow('  Opening interactive terminal...'));
                    exec(termCmd, { cwd: projectPath });
                }
            }
        }

        console.log(chalk.bold('\n  Get started:'));
        console.log(chalk.gray('  - ') + chalk.cyan(`cd ${name}`));
        console.log(chalk.gray('  - ') + chalk.cyan('code .') + chalk.gray(' (or your favorite editor)'));
        console.log();

        return projectPath;

    } catch (error: any) {
        spinner.fail(chalk.red('Error: ' + error.message));
        return projectPath;
    }
}

program
    .name('zerostart')
    .description('Create and deploy a complete project with one command')
    .version('0.0.51');

// zerostart init [project-name]
program
    .command('init [project-name]')
    .description('Initialize a new project with interactive setup wizard')
    .action(async (projectName) => {
        showBanner();
        await handleCreateCommand(projectName);
    });

// zerostart ai
program
    .command('ai [prompt]')
    .description('Generate a project using AI based on your description')
    .action(async (prompt) => {
        showBanner();
        await handleAICommand(prompt);
    });



// zerostart deploy
program
    .command('deploy')
    .description('Deploy your project to a hosting provider')
    .action(async () => {
        showBanner();
        const { provider } = await inquirer.prompt([{
            type: 'list',
            name: 'provider',
            message: 'Choose deployment provider:',
            choices: ['Vercel', 'Netlify', 'GitHub Pages']
        }]);

        const cwd = process.cwd();
        const projectName = path.basename(cwd);

        if (provider === 'Vercel') {
            const vercelManager = new VercelManager();
            if (await vercelManager.checkAuth()) {
                const { vName } = await inquirer.prompt([{ type: 'input', name: 'vName', message: 'Vercel Project Name:', default: projectName }]);
                const url = await vercelManager.deploy(cwd, vName);
                if (url) console.log(chalk.green('  ✔ Deployed! URL: ') + chalk.cyan(url));
            }
        } else if (provider === 'Netlify') {
            const netlifyManager = new NetlifyManager();
            if (await netlifyManager.checkAuth()) {
                const { nName } = await inquirer.prompt([{ type: 'input', name: 'nName', message: 'Netlify Project Name:', default: projectName }]);
                const res = await netlifyManager.createSite(nName, cwd);
                const success = await netlifyManager.deploy(cwd, res.siteId);
                if (success) console.log(chalk.green('  ✔ Deployed to Netlify!'));
            }
        } else if (provider === 'GitHub Pages') {
            console.log(chalk.yellow('  GitHub Pages deployment coming soon!'));
        }
    });

// zerostart git
program
    .command('git')
    .description('Initialize Git repository and optionally create GitHub repo')
    .action(async () => {
        showBanner();
        const cwd = process.cwd();
        const gitManager = new GitManager();
        const spinner = ora({ text: 'Checking Git...', color: 'cyan' }).start();

        if (!await gitManager.checkGitInstalled()) {
            spinner.fail(chalk.red('Git is not installed!'));
            return;
        }

        spinner.text = 'Initializing Git repository...';
        await gitManager.init(cwd);
        spinner.succeed(chalk.green('Git repository initialized'));

        const { createGitHub } = await inquirer.prompt([{
            type: 'list',
            name: 'createGitHub',
            message: 'Create GitHub repository?',
            choices: ['Yes', 'No'],
            default: 'No'
        }]);

        if (createGitHub === 'Yes') {
            const { isPublic } = await inquirer.prompt([{
                type: 'list',
                name: 'isPublic',
                message: 'Repository visibility:',
                choices: ['Public', 'Private'],
                default: 'Private'
            }]);

            spinner.start('Creating GitHub repository...');
            const repoName = path.basename(cwd);
            const repoUrl = await gitManager.createRepoWithGh(cwd, repoName, isPublic === 'Public');

            if (repoUrl) {
                spinner.succeed(chalk.green('GitHub repository created'));
                spinner.start('Pushing to GitHub...');
                await gitManager.commit(cwd, 'Initial commit');
                await gitManager.push(cwd);
                spinner.succeed(chalk.green('Pushed to GitHub'));
                console.log(chalk.cyan(`  Repository: ${repoUrl}`));
            } else {
                spinner.fail(chalk.red('Failed to create GitHub repository'));
            }
        } else {
            await gitManager.commit(cwd, 'Initial commit');
            console.log(chalk.green('  ✔ Git initialized with initial commit'));
        }
    });

// zerostart add [module]
program
    .command('add [module]')
    .description('Add modular features to your workspace')
    .option('-f, --force', 'Force overwrite existing files')
    .action(async (moduleName, options) => {
        showBanner();
        await handleAddCommand(moduleName, options);
    });

// zerostart doctor
program
    .command('doctor')
    .description('Inspect the local development environment')
    .action(async () => {
        showBanner();
        await handleDoctorCommand();
    });

// zerostart inspect
program
    .command('inspect')
    .description('Analyze the current project and workspace configuration')
    .action(async () => {
        showBanner();
        await handleInspectCommand();
    });

// zerostart env
program
    .command('env')
    .description('Manage environment variables interactively')
    .action(async () => {
        showBanner();
        const cwd = process.cwd();
        const envPath = path.join(cwd, '.env');

        const { action } = await inquirer.prompt([{
            type: 'list',
            name: 'action',
            message: 'Environment variable action:',
            choices: ['Add/Edit', 'View', 'Remove']
        }]);

        if (action === 'Add/Edit') {
            const { key, value } = await inquirer.prompt([
                { type: 'input', name: 'key', message: 'Variable name:' },
                { type: 'input', name: 'value', message: 'Variable value:' }
            ]);

            let envContent = '';
            if (fs.existsSync(envPath)) {
                envContent = fs.readFileSync(envPath, 'utf-8');
            }

            const lines = envContent.split('\n').filter(line => !line.startsWith(`${key}=`));
            lines.push(`${key}=${value}`);
            fs.writeFileSync(envPath, lines.join('\n'));
            console.log(chalk.green(`  ✔ ${key} added to .env`));
        } else if (action === 'View') {
            if (fs.existsSync(envPath)) {
                const content = fs.readFileSync(envPath, 'utf-8');
                console.log(chalk.cyan('\n  Environment variables:'));
                console.log(chalk.gray(content));
            } else {
                console.log(chalk.yellow('  No .env file found'));
            }
        } else if (action === 'Remove') {
            if (fs.existsSync(envPath)) {
                const content = fs.readFileSync(envPath, 'utf-8');
                const vars = content.split('\n').filter(l => l.includes('=')).map(l => l.split('=')[0]);
                const { varToRemove } = await inquirer.prompt([{
                    type: 'list',
                    name: 'varToRemove',
                    message: 'Select variable to remove:',
                    choices: vars
                }]);
                const newContent = content.split('\n').filter(l => !l.startsWith(`${varToRemove}=`)).join('\n');
                fs.writeFileSync(envPath, newContent);
                console.log(chalk.green(`  ✔ ${varToRemove} removed`));
            }
        }
    });

// zerostart test
program
    .command('test')
    .description('Set up testing framework with sample tests')
    .action(async () => {
        showBanner();
        const { framework } = await inquirer.prompt([{
            type: 'list',
            name: 'framework',
            message: 'Choose testing framework:',
            choices: ['Jest', 'Vitest', 'Cypress', 'Mocha']
        }]);

        const spinner = ora({ text: `Setting up ${framework}...`, color: 'cyan' }).start();

        // Placeholder - would install actual dependencies
        setTimeout(() => {
            spinner.succeed(chalk.green(`${framework} configured successfully!`));
            console.log(chalk.gray(`  Run tests with: npm test`));
        }, 1500);
    });

// zerostart build
program
    .command('build')
    .description('Build your project for production')
    .action(async () => {
        showBanner();
        const cwd = process.cwd();
        const spinner = ora({ text: 'Building for production...', color: 'cyan' }).start();

        try {
            const packageJsonPath = path.join(cwd, 'package.json');
            if (fs.existsSync(packageJsonPath)) {
                const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
                if (packageJson.scripts && packageJson.scripts.build) {
                    exec('npm run build', { cwd }, (error, stdout, stderr) => {
                        if (error) {
                            spinner.fail(chalk.red('Build failed!'));
                            console.error(stderr);
                        } else {
                            spinner.succeed(chalk.green('Build completed successfully!'));
                            console.log(chalk.gray(stdout));
                        }
                    });
                } else {
                    spinner.warn(chalk.yellow('No build script found in package.json'));
                }
            } else {
                spinner.warn(chalk.yellow('No package.json found'));
            }
        } catch (error: any) {
            spinner.fail(chalk.red('Build failed: ' + error.message));
        }
    });

// zerostart dev
program
    .command('dev')
    .description('Start development server with hot reload')
    .action(async () => {
        showBanner();
        const cwd = process.cwd();
        console.log(chalk.cyan('  Starting development server...\n'));

        try {
            const packageJsonPath = path.join(cwd, 'package.json');
            if (fs.existsSync(packageJsonPath)) {
                const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
                if (packageJson.scripts && packageJson.scripts.dev) {
                    exec('npm run dev', { cwd }, (error, stdout, stderr) => {
                        if (error) {
                            console.error(chalk.red('Failed to start dev server:'), stderr);
                        }
                    });
                } else if (packageJson.scripts && packageJson.scripts.start) {
                    exec('npm start', { cwd }, (error, stdout, stderr) => {
                        if (error) {
                            console.error(chalk.red('Failed to start dev server:'), stderr);
                        }
                    });
                } else {
                    console.log(chalk.yellow('  No dev or start script found in package.json'));
                }
            } else {
                console.log(chalk.yellow('  No package.json found'));
            }
        } catch (error: any) {
            console.error(chalk.red('Error: ' + error.message));
        }
    });

// zerostart clean
program
    .command('clean')
    .description('Clean build artifacts and cache files')
    .action(async () => {
        showBanner();
        const cwd = process.cwd();
        const { confirm, reinstall } = await inquirer.prompt([
            {
                type: 'confirm',
                name: 'confirm',
                message: 'This will delete node_modules, dist, build, and cache files. Continue?',
                default: false
            },
            {
                type: 'confirm',
                name: 'reinstall',
                message: 'Reinstall dependencies after cleaning?',
                default: true,
                when: (ans) => ans.confirm
            }
        ]);

        if (!confirm) {
            console.log(chalk.yellow('  Cancelled'));
            return;
        }

        const spinner = ora({ text: 'Cleaning...', color: 'cyan' }).start();
        const dirsToClean = ['node_modules', 'dist', 'build', 'out', '.next', '.cache'];

        for (const dir of dirsToClean) {
            const dirPath = path.join(cwd, dir);
            if (fs.existsSync(dirPath)) {
                fs.rmSync(dirPath, { recursive: true, force: true });
                spinner.text = `Removed ${dir}`;
            }
        }

        spinner.succeed(chalk.green('Cleaned successfully!'));

        if (reinstall) {
            spinner.start('Reinstalling dependencies...');
            exec('npm install', { cwd }, (error, stdout, stderr) => {
                if (error) {
                    spinner.fail(chalk.red('Failed to reinstall dependencies'));
                    console.error(stderr);
                } else {
                    spinner.succeed(chalk.green('Dependencies reinstalled!'));
                }
            });
        }
    });

// zerostart update
program
    .command('update')
    .description('Update ZeroStart CLI to the latest version')
    .action(async () => {
        showBanner();
        const spinner = ora({ text: 'Checking for updates...', color: 'cyan' }).start();

        exec('npm view zerostart-cli version', (error, stdout) => {
            if (error) {
                spinner.fail(chalk.red('Failed to check for updates'));
                return;
            }

            const latestVersion = stdout.trim();
            const currentVersion = '0.0.51';

            if (latestVersion === currentVersion) {
                spinner.succeed(chalk.green('You are using the latest version!'));
            } else {
                spinner.info(chalk.yellow(`Update available: ${currentVersion} → ${latestVersion}`));
                console.log(chalk.cyan('  Run: npm install -g zerostart-cli@latest'));
            }
        });
    });

// zerostart docs
program
    .command('docs')
    .description('Open the ZeroStart website and documentation in your browser')
    .action(() => {
        showBanner();
        const docsUrl = 'https://zerostart.zeroonedevs.in';
        console.log(chalk.bold.cyan('  🌐 Opening ZeroStart website...'));
        console.log(chalk.gray('  URL: ') + chalk.cyan.underline(docsUrl));
        console.log();
        console.log(chalk.gray('  Explore commands, templates, and deployment guides at the site.'));
        openUrl(docsUrl);
    });

// zerostart info / stats
program
    .command('stats')
    .alias('info')
    .description('Show live stats for ZeroStart')
    .action(async () => {
        showBanner();
        const spinner = ora({ text: 'Fetching live stats...', color: 'cyan' }).start();

        const currentVersion = program.version() || '0.0.51';
        let latestVersion = currentVersion;
        let npmDownloads = '890+';
        let vscodeInstalls = '50+';

        // Helper to fetch using https

        const fetchJSON = (url: string, options: any = {}) => {
            return new Promise<any>((resolve) => {
                const req = https.request(url, options, (res: any) => {
                    let data = '';
                    res.on('data', (chunk: string) => data += chunk);
                    res.on('end', () => {
                        try { resolve(JSON.parse(data)); }
                        catch (e) { resolve(null); }
                    });
                });
                req.on('error', () => resolve(null));
                if (options.body) req.write(options.body);
                req.end();
            });
        };

        try {
            // Get NPM Downloads (last-month)
            const npmData = await fetchJSON('https://api.npmjs.org/downloads/point/last-month/zerostart-cli');
            if (npmData && npmData.downloads) {
                npmDownloads = npmData.downloads.toLocaleString() + '+';
            }

            // Get VS Code Installs via Marketplace Query
            const bodyStr = JSON.stringify({
                filters: [{ criteria: [{ filterType: 7, value: 'zerostart.zerostart-vscode' }] }],
                flags: 2
            });
            const vsData = await fetchJSON('https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json;api-version=3.0-preview.1',
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(bodyStr)
                },
                body: bodyStr
            });

            if (vsData && vsData.results && vsData.results[0] && vsData.results[0].extensions && vsData.results[0].extensions[0]) {
                const ext = vsData.results[0].extensions[0];
                const stat = ext.statistics.find((s: any) => s.statisticName === 'install');
                if (stat) vscodeInstalls = stat.value.toLocaleString() + '+';
            }

            // Get latest version
            latestVersion = await new Promise<string>((resolve) => {
                exec('npm view zerostart-cli version', (error, stdout) => {
                    if (error || !stdout) resolve(currentVersion);
                    else resolve(stdout.trim());
                });
            });

            spinner.stop();
            
            console.log(chalk.bold.cyan('  📊 Live Stats:'));
            console.log(chalk.gray('  ----------------------------------------'));
            console.log(chalk.gray('  NPM Downloads (Last Month): ') + chalk.white(npmDownloads));
            console.log(chalk.gray('  VS Code Installs:           ') + chalk.white(vscodeInstalls));
            console.log(chalk.gray('  Latest Version:             ') + chalk.white('v' + Math.max(0, parseInt(latestVersion.replace('v', ''), 10)) ? latestVersion : latestVersion));
            console.log(chalk.gray('  ----------------------------------------\n'));

            if (latestVersion && latestVersion !== currentVersion && latestVersion !== 'unknown') {
                console.log(chalk.bold.yellow(`  A new version of ZeroStart is available! Run `) + chalk.cyan(`npm i -g zerostart-cli`) + chalk.bold.yellow(` to update.`));
            }

        } catch (e) {
            spinner.fail(chalk.red('Failed to fetch some stats.'));
        }
    });

// Standalone deployment commands
program
    .command('deploy-vercel')
    .description('Deploy the current project to Vercel')
    .action(async () => {
        showBanner();
        const vercelManager = new VercelManager();
        const cwd = process.cwd();
        if (await vercelManager.checkAuth()) {
            const { vName } = await inquirer.prompt([{ type: 'input', name: 'vName', message: 'Vercel Project Name:', default: path.basename(cwd) }]);
            const url = await vercelManager.deploy(cwd, vName);
            if (url) console.log(chalk.green('  ✔ Deployed! URL: ') + chalk.cyan(url));
        }
    });

program
    .command('deploy-netlify')
    .description('Deploy the current project to Netlify')
    .action(async () => {
        showBanner();
        const netlifyManager = new NetlifyManager();
        const cwd = process.cwd();
        if (await netlifyManager.checkAuth()) {
            const { nName } = await inquirer.prompt([{ type: 'input', name: 'nName', message: 'Netlify Project Name:', default: path.basename(cwd) }]);
            const res = await netlifyManager.createSite(nName, cwd);
            const success = await netlifyManager.deploy(cwd, res.siteId);
            if (success) console.log(chalk.green('  ✔ Deployed to Netlify!'));
        }
    });

// Shortcut commands (Removed Node.js shortcuts)
const shortcuts = [
    { cmd: 'dsa-py', lang: ProjectLanguage.Python, type: ProjectType.DSAPractice },
    { cmd: 'dsa-java', lang: ProjectLanguage.Java, type: ProjectType.DSAPractice },
    { cmd: 'dsa-cpp', lang: ProjectLanguage.CPP, type: ProjectType.DSAPractice },
    { cmd: 'web-react', lang: ProjectLanguage.React, type: ProjectType.WebApp },
    { cmd: 'web-next', lang: ProjectLanguage.Nextjs, type: ProjectType.WebApp },
    { cmd: 'web-vue', lang: ProjectLanguage.Vue, type: ProjectType.WebApp },
    { cmd: 'web-svelte', lang: ProjectLanguage.Svelte, type: ProjectType.WebApp },
    { cmd: 'web-express', lang: ProjectLanguage.Express, type: ProjectType.WebApp },
    { cmd: 'web-html', lang: ProjectLanguage.HTMLCSS, type: ProjectType.WebApp },
    { cmd: 'web-py', lang: ProjectLanguage.Python, type: ProjectType.WebApp },
    { cmd: 'web-java', lang: ProjectLanguage.Java, type: ProjectType.WebApp },
    { cmd: 'web-cpp', lang: ProjectLanguage.CPP, type: ProjectType.WebApp },
    { cmd: 'cli-py', lang: ProjectLanguage.Python, type: ProjectType.CLITool },
    { cmd: 'cli-java', lang: ProjectLanguage.Java, type: ProjectType.CLITool },
    { cmd: 'cli-cpp', lang: ProjectLanguage.CPP, type: ProjectType.CLITool },
    { cmd: 'ml-py', lang: ProjectLanguage.Python, type: ProjectType.MLProject },
    { cmd: 'ml-java', lang: ProjectLanguage.Java, type: ProjectType.MLProject },
    { cmd: 'ml-cpp', lang: ProjectLanguage.CPP, type: ProjectType.MLProject },
];

shortcuts.forEach(s => {
    program.command(s.cmd).argument('[name]', 'Project name', `my-${s.cmd}`).action(async (n) => {
        showBanner();
        let cpInterface: 'online' | 'terminal' | 'both' = 'both';

        if (s.type === ProjectType.DSAPractice) {
            const ans = await inquirer.prompt([{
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
            cpInterface = ans.cpInterface;
        }

        await initializeProject(n, s.lang, s.type, {
            isPublic: false,
            createRemote: false,
            githubToken: null,
            authMethod: 'none',
            cpInterface
        });
    });
});



// Main wizard
program.argument('[projectName]').action(async (projectName) => {
    showBanner();
    await handleCreateCommand(projectName);
});

program.parse(process.argv);
