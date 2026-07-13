import * as fs from 'fs-extra';
import * as path from 'path';

export const validators = {
    validateProjectName(name: string): string | boolean {
        const trimmed = name.trim();
        if (trimmed.length === 0) {
            return 'Project name cannot be empty.';
        }
        if (!/^[a-zA-Z0-9-_]+$/.test(trimmed)) {
            return 'Project name can only contain letters, numbers, hyphens, and underscores.';
        }
        const targetPath = path.join(process.cwd(), trimmed);
        if (fs.existsSync(targetPath)) {
            return `Directory "${trimmed}" already exists in the current folder.`;
        }
        return true;
    }
};
