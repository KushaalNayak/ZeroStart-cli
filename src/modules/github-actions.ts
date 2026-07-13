import * as path from 'path';
import { WorkspaceModule } from './types';
import { filesystem } from '../utils/filesystem';
import { logger } from '../utils/logger';

export const githubActionsModule: WorkspaceModule = {
    name: 'github-actions',
    description: 'Add GitHub Actions CI/CD workflows',
    async add(projectPath: string, options: { force?: boolean } = {}) {
        logger.heading('Setting up GitHub Actions workflow...');

        let ciWorkflow = '';
        const packageJsonPath = path.join(projectPath, 'package.json');
        const requirementsPath = path.join(projectPath, 'requirements.txt');
        const pomXmlPath = path.join(projectPath, 'pom.xml');

        if (await filesystem.exists(packageJsonPath)) {
            ciWorkflow = `name: Node.js CI

on:
  push:
    branches: [ main, master, dev ]
  pull_request:
    branches: [ main, master, dev ]

jobs:
  build:
    runs-on: ubuntu-latest

    strategy:
      matrix:
        node-version: [18.x, 20.x]

    steps:
    - uses: actions/checkout@v3
    
    - name: Use Node.js \${{ matrix.node-version }}
      uses: actions/setup-node@v3
      with:
        node-version: \${{ matrix.node-version }}
        cache: 'npm'

    - name: Install dependencies
      run: npm ci

    - name: Run build
      run: npm run build --if-present

    - name: Run tests
      run: npm test --if-present
`;
        } else if (await filesystem.exists(requirementsPath)) {
            ciWorkflow = `name: Python Application CI

on:
  push:
    branches: [ main, master, dev ]
  pull_request:
    branches: [ main, master, dev ]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Python 3.9
      uses: actions/setup-python@v4
      with:
        python-version: "3.9"

    - name: Install dependencies
      run: |
        python -m pip install --upgrade pip
        if [ -f requirements.txt ]; then pip install -r requirements.txt; fi

    - name: Lint with flake8
      run: |
        pip install flake8
        # stop the build if there are Python syntax errors or undefined names
        flake8 . --count --select=E9,F63,F7,F82 --show-source --statistics
        # exit-zero treats all errors as warnings
        flake8 . --count --exit-zero --max-complexity=10 --max-line-length=127 --statistics

    - name: Test with pytest
      run: |
        pip install pytest
        pytest --if-present
`;
        } else if (await filesystem.exists(pomXmlPath)) {
            ciWorkflow = `name: Java CI with Maven

on:
  push:
    branches: [ main, master, dev ]
  pull_request:
    branches: [ main, master, dev ]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v3
    
    - name: Set up JDK 17
      uses: actions/setup-java@v3
      with:
        java-version: '17'
        distribution: 'temurin'
        cache: 'maven'

    - name: Build with Maven
      run: mvn -B package --file pom.xml
`;
        } else {
            ciWorkflow = `name: CI Echo

on: [push, pull_request]

jobs:
  hello:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    - name: Run Greeting
      run: echo "ZeroStart workspace pipeline running!"
`;
        }

        const workflowDir = path.join(projectPath, '.github', 'workflows');
        const workflowPath = path.join(workflowDir, 'ci.yml');

        await filesystem.ensureDir(workflowDir);
        await filesystem.safeWriteFile(workflowPath, ciWorkflow, options.force);

        logger.success('GitHub Actions CI workflow configured!');
    }
};
