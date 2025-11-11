# Files to Include in GitHub Repository

## Required Files (Must Commit)

### Source Code
```
src/
├── stacks/
│   ├── application-stack.ts      ✅ Commit
│   └── api-stack.ts              ✅ Commit (if used)
└── lambda-functions/
    └── newFunction/               ✅ Commit (if you have Lambda functions)
        └── src/
            └── handler.ts

bin/
└── raid-log.ts                    ✅ Commit (CDK app entry point)
```

### Configuration Files
```
package.json                       ✅ Commit
package-lock.json                 ✅ Commit
tsconfig.json                     ✅ Commit
cdk.json                          ✅ Commit
template.yml                       ✅ Commit (SAM template, if used)
```

### Documentation
```
README.md                         ✅ Commit
TABLE_SCHEMA.md                   ✅ Commit (optional but recommended)
ACCESS_CONTROL.md                 ✅ Commit (optional but recommended)
GITHUB_IAC_SETUP.md               ✅ Commit (optional but recommended)
```

### CI/CD (GitHub Actions)
```
.github/
└── workflows/
    └── deploy.yml                ✅ Commit (if using GitHub Actions)
```

### Build Scripts
```
build/
├── export-app-metadata.sh        ✅ Commit
└── export-swagger.sh             ✅ Commit
```

## Files to EXCLUDE (.gitignore)

### Build Artifacts
```
dist/                             ❌ Don't commit (generated from TypeScript)
cdk.out/                          ❌ Don't commit (CloudFormation templates)
*.js                              ❌ Don't commit (except if needed)
*.d.ts                            ❌ Don't commit (generated)
```

### Dependencies
```
node_modules/                     ❌ Don't commit
```

### Secrets & Credentials
```
.env                              ❌ Don't commit
.env.local                        ❌ Don't commit
*.env                             ❌ Don't commit
aws-credentials-template.env       ❌ Don't commit (has placeholder secrets)
```

### IDE/Editor Files
```
.vscode/                          ❌ Don't commit (personal preference)
.idea/                            ❌ Don't commit
*.swp                             ❌ Don't commit
*.swo                             ❌ Don't commit
.DS_Store                         ❌ Don't commit
```

### Temporary Files
```
*.log                             ❌ Don't commit
*.tmp                             ❌ Don't commit
```

## Recommended .gitignore

```gitignore
# Dependencies
node_modules/
package-lock.json

# Build outputs
dist/
cdk.out/
*.js
!*.config.js
*.d.ts

# Environment variables
.env
.env.local
.env.*.local
*.env

# IDE
.vscode/
.idea/
*.swp
*.swo
.DS_Store

# Logs
*.log
npm-debug.log*

# AWS
.aws/
aws-credentials-template.env

# Temporary
*.tmp
.cache/
```

## Example Repository Structure

```
raid-log-project/
├── .github/
│   └── workflows/
│       └── deploy.yml                    ✅ Commit
├── bin/
│   └── raid-log.ts                      ✅ Commit
├── build/
│   ├── export-app-metadata.sh            ✅ Commit
│   └── export-swagger.sh                 ✅ Commit
├── src/
│   ├── stacks/
│   │   ├── application-stack.ts          ✅ Commit
│   │   └── api-stack.ts                  ✅ Commit
│   └── lambda-functions/                 ✅ Commit (if any)
├── .gitignore                            ✅ Commit
├── cdk.json                              ✅ Commit
├── package.json                          ✅ Commit
├── package-lock.json                     ✅ Commit (or use npm ci)
├── README.md                             ✅ Commit
├── TABLE_SCHEMA.md                        ✅ Commit (optional)
├── ACCESS_CONTROL.md                     ✅ Commit (optional)
├── template.yml                          ✅ Commit
└── tsconfig.json                         ✅ Commit
```

## What About package-lock.json?

**Two schools of thought:**

1. **Commit it** (Recommended for applications)
   - Ensures consistent dependency versions
   - Better for reproducible builds
   - Standard practice for Node.js projects

2. **Don't commit it** (Sometimes used for libraries)
   - Smaller repo size
   - But requires `npm install` which can vary

**For IaC projects, commit it** - you want reproducible infrastructure builds.

## Secrets Management

**Never commit:**
- AWS credentials
- API keys
- Passwords
- Session tokens

**Use instead:**
- GitHub Secrets (for CI/CD)
- AWS IAM roles (for GitHub Actions)
- Environment variables (set in CI/CD, not in code)
- AWS Secrets Manager (for runtime secrets)

## Summary

**Commit:**
- ✅ All source code (`.ts` files)
- ✅ Configuration files (`package.json`, `tsconfig.json`, `cdk.json`)
- ✅ Documentation (`.md` files)
- ✅ CI/CD workflows (`.github/workflows/`)
- ✅ Build scripts (`.sh` files in `build/`)

**Don't commit:**
- ❌ `node_modules/`
- ❌ `dist/` or `cdk.out/`
- ❌ `.env` files
- ❌ AWS credentials
- ❌ IDE-specific files


