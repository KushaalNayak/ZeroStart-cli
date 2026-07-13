import * as path from 'path';
import * as fs from 'fs-extra';
import { logger } from '../utils/logger';
import chalk from 'chalk';

interface InspectionItem {
    name: string;
    passed: boolean;
    description: string;
    recommendation: string;
}

export async function handleInspectCommand() {
    logger.heading('ZeroStart Project Inspector');
    logger.dim('Analyzing current project structure and configurations...\n');

    const cwd = process.cwd();
    const items: InspectionItem[] = [];

    // 1. README
    const readmeExists = fs.existsSync(path.join(cwd, 'README.md')) || fs.existsSync(path.join(cwd, 'readme.md'));
    items.push({
        name: 'README.md',
        passed: readmeExists,
        description: 'Project documentation and setup guide.',
        recommendation: 'Create a README.md to describe your project and installation instructions.'
    });

    // 2. License
    const licenseFiles = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license', 'license.md', 'license.txt'];
    const licenseExists = licenseFiles.some(f => fs.existsSync(path.join(cwd, f)));
    items.push({
        name: 'License',
        passed: licenseExists,
        description: 'Open-source licensing configuration.',
        recommendation: 'Add a LICENSE file (e.g. MIT, Apache 2.0) to specify terms of usage.'
    });

    // 3. GitIgnore
    const gitignoreExists = fs.existsSync(path.join(cwd, '.gitignore'));
    items.push({
        name: '.gitignore',
        passed: gitignoreExists,
        description: 'Excludes temporary files from Git tracking.',
        recommendation: 'Create a .gitignore file to exclude node_modules, build/dist, and environment variables.'
    });

    // 4. Git Initialized
    const gitExists = fs.existsSync(path.join(cwd, '.git'));
    items.push({
        name: 'Git Initialization',
        passed: gitExists,
        description: 'Source control versioning system.',
        recommendation: 'Run "zerostart git" to initialize Git and optionally hook up GitHub.'
    });

    // 5. TypeScript
    const tsconfigExists = fs.existsSync(path.join(cwd, 'tsconfig.json'));
    items.push({
        name: 'TypeScript Setup',
        passed: tsconfigExists,
        description: 'Strongly-typed JavaScript compilation configuration.',
        recommendation: 'Configure TypeScript to add static typing and reduce runtime bugs.'
    });

    // 6. Docker Support
    const dockerExists = fs.existsSync(path.join(cwd, 'Dockerfile'));
    items.push({
        name: 'Docker Support',
        passed: dockerExists,
        description: 'Containerization config for seamless deployment.',
        recommendation: 'Run "zerostart add docker" to add a Dockerfile container configuration.'
    });

    // 7. CI/CD
    const githubCiExists = fs.existsSync(path.join(cwd, '.github', 'workflows'));
    const gitlabCiExists = fs.existsSync(path.join(cwd, '.gitlab-ci.yml'));
    const ciExists = githubCiExists || gitlabCiExists;
    items.push({
        name: 'CI/CD pipeline',
        passed: ciExists,
        description: 'Automated integration and delivery workflows.',
        recommendation: 'Run "zerostart add github-actions" to set up testing and building on GitHub.'
    });

    // 8. Linting
    const eslintConfigs = ['.eslintrc', '.eslintrc.json', '.eslintrc.js', 'eslint.config.js'];
    const eslintExists = eslintConfigs.some(f => fs.existsSync(path.join(cwd, f)));
    items.push({
        name: 'ESLint Config',
        passed: eslintExists,
        description: 'Static code analysis tool to catch errors.',
        recommendation: 'Run "zerostart add eslint" to configure standard code linting rules.'
    });

    // 9. Formatting
    const prettierConfigs = ['.prettierrc', 'prettier.config.js', 'prettier.config.cjs'];
    const prettierExists = prettierConfigs.some(f => fs.existsSync(path.join(cwd, f)));
    items.push({
        name: 'Prettier Config',
        passed: prettierExists,
        description: 'Opinionated code formatter for consistent styles.',
        recommendation: 'Run "zerostart add prettier" to automatically format your codebase.'
    });

    // Output Report
    for (const item of items) {
        if (item.passed) {
            console.log(`  ${chalk.green('✔')} ${chalk.bold(item.name)}: ${chalk.green('Configured')}`);
        } else {
            console.log(`  ${chalk.yellow('⚠')} ${chalk.bold(item.name)}: ${chalk.yellow('Missing/Incomplete')}`);
            logger.dim(`     └─ Recommendation: ${item.recommendation}`);
        }
    }

    const missingCount = items.filter(i => !i.passed).length;
    console.log();
    if (missingCount === 0) {
        logger.success('Excellent! Your project follows all recommended workspace practices.');
    } else {
        logger.info(`Found ${missingCount} recommendation(s) to optimize your developer workspace.`);
    }
}
