import { WorkspaceModule } from './types';
import { dockerModule } from './docker';
import { prismaModule } from './prisma';
import { shadcnModule } from './shadcn';
import { githubActionsModule } from './github-actions';
import { prettierModule } from './prettier';
import { eslintModule } from './eslint';
import { tailwindModule } from './tailwind';

export * from './types';

export const modules: Record<string, WorkspaceModule> = {
    docker: dockerModule,
    prisma: prismaModule,
    shadcn: shadcnModule,
    'github-actions': githubActionsModule,
    prettier: prettierModule,
    eslint: eslintModule,
    tailwind: tailwindModule
};
