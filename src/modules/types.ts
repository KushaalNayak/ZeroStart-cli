export interface WorkspaceModule {
    name: string;
    description: string;
    add(projectPath: string, options: { packageManager?: string; force?: boolean }): Promise<void>;
}
