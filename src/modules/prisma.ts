import * as path from 'path';
import * as fs from 'fs-extra';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { terminal } from '../utils/terminal';
import { logger } from '../utils/logger';

export const prismaModule: WorkspaceModule = {
    name: 'prisma',
    description: 'Install and initialize Prisma ORM with SQLite',
    async add(projectPath: string, options: { packageManager?: string; force?: boolean } = {}) {
        logger.heading('Setting up Prisma ORM...');

        const packageJsonPath = path.join(projectPath, 'package.json');
        if (!await filesystem.exists(packageJsonPath)) {
            logger.error('package.json not found! Prisma ORM requires a Node.js project.');
            return;
        }

        const spinner = logger.spinner('Installing prisma and @prisma/client...').start();
        const devSuccess = await terminal.installPackages(projectPath, ['prisma'], true, options.packageManager);
        const prodSuccess = await terminal.installPackages(projectPath, ['@prisma/client'], false, options.packageManager);

        if (devSuccess && prodSuccess) {
            spinner.succeed('Prisma packages installed.');
        } else {
            spinner.fail('Failed to install Prisma packages.');
            return;
        }

        const schemaPath = path.join(projectPath, 'prisma', 'schema.prisma');
        if (await filesystem.exists(schemaPath) && !options.force) {
            logger.info('Prisma schema already exists. Skipping init.');
            return;
        }

        const initSpinner = logger.spinner('Initializing Prisma schema...').start();
        // Run prisma init via npx
        const initResult = await terminal.execCommand('npx prisma init --datasource-provider sqlite', projectPath);
        if (initResult.code === 0) {
            initSpinner.succeed('Prisma initialized with SQLite provider.');
            
            // Let's add a basic User model to schema.prisma
            try {
                let content = await fs.readFile(schemaPath, 'utf8');
                if (!content.includes('model User')) {
                    content += `\nmodel User {\n  id    Int     @id @default(autoincrement())\n  email String  @unique\n  name  String?\n}\n`;
                    await fs.writeFile(schemaPath, content, 'utf8');
                    logger.success('Added sample User model to prisma/schema.prisma');
                }
            } catch (e: any) {
                logger.warn(`Could not add sample model to schema: ${e.message}`);
            }
        } else {
            initSpinner.fail('Failed to initialize Prisma schema automatically. Creating manual files...');
            // Fallback: write schema.prisma manually
            const fallbackSchema = `datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id    Int     @id @default(autoincrement())
  email String  @unique
  name  String?
}
`;
            await filesystem.safeWriteFile(schemaPath, fallbackSchema, options.force);
            
            const envPath = path.join(projectPath, '.env');
            let envContent = '';
            if (await filesystem.exists(envPath)) {
                envContent = await fs.readFile(envPath, 'utf8');
            }
            if (!envContent.includes('DATABASE_URL')) {
                envContent += `\nDATABASE_URL="file:./dev.db"\n`;
                await fs.writeFile(envPath, envContent, 'utf8');
            }
            logger.success('Manually created prisma/schema.prisma and updated .env');
        }

        logger.success('Prisma configuration complete!');
    }
};
