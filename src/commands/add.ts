import { modules } from '../modules';
import { logger } from '../utils/logger';
import inquirer from 'inquirer';

export async function handleAddCommand(moduleName?: string, options: { force?: boolean } = {}) {
    let selected = moduleName;

    if (!selected) {
        const choices = Object.keys(modules).map(key => ({
            name: `${key} - ${modules[key].description}`,
            value: key
        }));

        const answer = await inquirer.prompt([{
            type: 'list',
            name: 'module',
            message: 'Select a feature/module to add:',
            choices
        }]);
        selected = answer.module;
    }

    const mod = modules[selected!];
    if (!mod) {
        logger.error(`Unknown module "${selected}". Available modules: ${Object.keys(modules).join(', ')}`);
        process.exit(1);
    }

    try {
        await mod.add(process.cwd(), { force: options.force });
    } catch (error: any) {
        logger.error(`Failed to add module "${selected}": ${error.message}`);
        process.exit(1);
    }
}
