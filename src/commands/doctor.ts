import { terminal } from '../utils/terminal';
import { logger } from '../utils/logger';
import chalk from 'chalk';

interface DoctorCheck {
    name: string;
    command: string;
    versionFlag: string;
    suggestion: string;
}

export async function handleDoctorCommand() {
    logger.heading('ZeroStart Environment Doctor');
    logger.dim('Inspecting local development environment...\n');

    const checks: DoctorCheck[] = [
        { name: 'Node.js', command: 'node', versionFlag: '-v', suggestion: 'Install Node.js from https://nodejs.org' },
        { name: 'npm', command: 'npm', versionFlag: '-v', suggestion: 'npm is bundled with Node.js' },
        { name: 'Git', command: 'git', versionFlag: '--version', suggestion: 'Install Git from https://git-scm.com' },
        { name: 'Docker', command: 'docker', versionFlag: '--version', suggestion: 'Install Docker Desktop from https://www.docker.com' },
        { name: 'pnpm', command: 'pnpm', versionFlag: '-v', suggestion: 'Install pnpm with "npm install -g pnpm"' },
        { name: 'bun', command: 'bun', versionFlag: '-v', suggestion: 'Install bun from https://bun.sh' },
        { name: 'VS Code', command: 'code', versionFlag: '--version', suggestion: 'Install VS Code from https://code.visualstudio.com' }
    ];

    let allOk = true;

    for (const check of checks) {
        const isAvailable = await terminal.isCommandAvailable(check.command);
        if (isAvailable) {
            const version = await terminal.getCommandVersion(check.command, check.versionFlag);
            console.log(`  ${chalk.green('✔')} ${chalk.bold(check.name)}: version ${chalk.cyan(version || 'Installed')}`);
        } else {
            console.log(`  ${chalk.red('✖')} ${chalk.bold(check.name)}: ${chalk.red('Not Found')}`);
            logger.dim(`     💡 Suggestion: ${check.suggestion}`);
            allOk = false;
        }
    }

    console.log();
    if (allOk) {
        logger.success('All checks passed! Your development environment is ready.');
    } else {
        logger.warn('Some development tools are missing. See suggestions above to complete your setup.');
    }
}
