import chalk from 'chalk';
import ora from 'ora';

export const logger = {
    info(message: string) {
        console.log(chalk.blue('ℹ ') + chalk.white(message));
    },
    success(message: string) {
        console.log(chalk.green('✔ ') + chalk.bold.green(message));
    },
    warn(message: string) {
        console.log(chalk.yellow('⚠ ') + chalk.yellow(message));
    },
    error(message: string) {
        console.log(chalk.red('✖ ') + chalk.bold.red(message));
    },
    heading(message: string) {
        console.log('\n' + chalk.bold.cyan(message));
    },
    dim(message: string) {
        console.log(chalk.gray(message));
    },
    spinner(text: string) {
        return ora({ text, color: 'cyan' });
    }
};
