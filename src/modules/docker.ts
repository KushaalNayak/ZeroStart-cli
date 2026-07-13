import * as path from 'path';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { logger } from '../utils/logger';

export const dockerModule: WorkspaceModule = {
    name: 'docker',
    description: 'Add Dockerfile and .dockerignore containerization support',
    async add(projectPath: string, options: { force?: boolean } = {}) {
        logger.heading('Setting up Docker...');

        // Detect project type
        let dockerfileContent = '';
        let dockerIgnoreContent = `node_modules
npm-debug.log
dist
build
.git
`;

        const packageJsonPath = path.join(projectPath, 'package.json');
        const requirementsPath = path.join(projectPath, 'requirements.txt');
        const pomXmlPath = path.join(projectPath, 'pom.xml');

        if (await filesystem.exists(packageJsonPath)) {
            const pkg = await filesystem.readJson(packageJsonPath);
            const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
            
            if (deps['next']) {
                // Next.js Dockerfile
                dockerfileContent = `# Multi-stage Next.js Dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json* ynpm-lock.yaml* pnpm-lock.yaml* bun.lockb* ./
RUN \\
  if [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm i --frozen-lockfile; \\
  elif [ -f package-lock.json ]; then npm ci; \\
  elif [ -f yarn.lock ]; then yarn --frozen-lockfile; \\
  else npm install; \\
  fi

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN \\
  if [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm run build; \\
  elif [ -f package-lock.json ]; then npm run build; \\
  elif [ -f yarn.lock ]; then yarn build; \\
  else npm run build; \\
  fi

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000
CMD ["node", "server.js"]
`;
            } else if (deps['react']) {
                // React build to Nginx
                dockerfileContent = `# React static hosting with NGINX
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:stable-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
`;
            } else {
                // General Node.js Dockerfile
                dockerfileContent = `# Standard Node.js Dockerfile
FROM node:18-alpine
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
`;
            }
        } else if (await filesystem.exists(requirementsPath)) {
            // Python Dockerfile
            dockerfileContent = `# Python Dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["python", "main.py"]
`;
            dockerIgnoreContent = `__pycache__/
*.pyc
venv/
.git
`;
        } else if (await filesystem.exists(pomXmlPath)) {
            // Java Maven Dockerfile
            dockerfileContent = `# Java Maven Dockerfile
FROM maven:3.8.4-openjdk-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

FROM openjdk:17-jdk-slim
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
`;
            dockerIgnoreContent = `target/
.git
`;
        } else {
            // Fallback generic file
            dockerfileContent = `# Generic Dockerfile
FROM alpine:latest
WORKDIR /app
COPY . .
CMD ["echo", "Hello from ZeroStart Workspace Docker Container!"]
`;
        }

        const dfPath = path.join(projectPath, 'Dockerfile');
        await filesystem.safeWriteFile(dfPath, dockerfileContent, options.force);

        const diPath = path.join(projectPath, '.dockerignore');
        await filesystem.safeWriteFile(diPath, dockerIgnoreContent, options.force);

        logger.success('Docker configurations complete!');
    }
};
