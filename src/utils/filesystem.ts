import * as fs from 'fs-extra';
import * as path from 'path';
import inquirer from 'inquirer';
import { logger } from './logger';

export const filesystem = {
    async ensureDir(dirPath: string): Promise<void> {
        await fs.ensureDir(dirPath);
    },

    async safeWriteFile(filePath: string, content: string, force = false): Promise<boolean> {
        if (!force && await fs.pathExists(filePath)) {
            const { overwrite } = await inquirer.prompt([{
                type: 'confirm',
                name: 'overwrite',
                message: `File "${path.basename(filePath)}" already exists. Overwrite?`,
                default: false
            }]);

            if (!overwrite) {
                logger.info(`Skipped writing ${path.basename(filePath)}`);
                return false;
            }
        }

        await fs.ensureDir(path.dirname(filePath));
        await fs.writeFile(filePath, content, 'utf8');
        logger.success(`Wrote ${path.basename(filePath)}`);
        return true;
    },

    async safeWriteJson(filePath: string, content: any, force = false): Promise<boolean> {
        return this.safeWriteFile(filePath, JSON.stringify(content, null, 2), force);
    },

    async exists(filePath: string): Promise<boolean> {
        return fs.pathExists(filePath);
    },

    async readJson(filePath: string): Promise<any> {
        if (await fs.pathExists(filePath)) {
            return fs.readJson(filePath);
        }
        return null;
    },

    async writeJson(filePath: string, content: any): Promise<void> {
        await fs.ensureDir(path.dirname(filePath));
        await fs.writeJson(filePath, content, { spaces: 2 });
    }
};
