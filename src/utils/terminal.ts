import { exec } from 'child_process';
import * as path from 'path';
import { filesystem } from './filesystem';

export const terminal = {
    execCommand(command: string, cwd: string = process.cwd()): Promise<{ stdout: string; stderr: string; code: number }> {
        return new Promise((resolve) => {
            exec(command, { cwd }, (error, stdout, stderr) => {
                resolve({
                    stdout: stdout.trim(),
                    stderr: stderr.trim(),
                    code: error ? (error.code || 1) : 0
                });
            });
        });
    },

    async isCommandAvailable(command: string): Promise<boolean> {
        const checkCmd = process.platform === 'win32' ? `where ${command}` : `which ${command}`;
        const result = await this.execCommand(checkCmd);
        return result.code === 0;
    },

    async getCommandVersion(command: string, versionFlag: string = '--version'): Promise<string | null> {
        if (!await this.isCommandAvailable(command)) {
            return null;
        }
        const result = await this.execCommand(`${command} ${versionFlag}`);
        if (result.code === 0) {
            // Match typical version output (e.g. 1.2.3 or v1.2.3)
            const match = result.stdout.match(/v?\d+\.\d+\.\d+/);
            return match ? match[0] : result.stdout.split('\n')[0] || 'Unknown';
        }
        return 'Unknown';
    },

    async detectPackageManager(projectPath: string): Promise<string> {
        if (await filesystem.exists(path.join(projectPath, 'pnpm-lock.yaml'))) return 'pnpm';
        if (await filesystem.exists(path.join(projectPath, 'yarn.lock'))) return 'yarn';
        if (await filesystem.exists(path.join(projectPath, 'bun.lockb')) || await filesystem.exists(path.join(projectPath, 'bun.lock'))) return 'bun';
        return 'npm';
    },

    async installPackages(projectPath: string, packages: string[], isDev = false, pm?: string): Promise<boolean> {
        const pkgManager = pm || await this.detectPackageManager(projectPath);
        let command = '';
        
        switch (pkgManager) {
            case 'pnpm':
                command = `pnpm add ${isDev ? '-D' : ''} ${packages.join(' ')}`;
                break;
            case 'yarn':
                command = `yarn add ${isDev ? '-D' : ''} ${packages.join(' ')}`;
                break;
            case 'bun':
                command = `bun add ${isDev ? '-d' : ''} ${packages.join(' ')}`;
                break;
            case 'npm':
            default:
                command = `npm install ${isDev ? '--save-dev' : '--save'} ${packages.join(' ')}`;
                break;
        }

        const result = await this.execCommand(command, projectPath);
        return result.code === 0;
    }
};
