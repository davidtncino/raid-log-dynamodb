# GitHub IaC Setup for DynamoDB Resource Policy

## Overview

This guide explains how to set up Infrastructure as Code (IaC) in a GitHub repository that handles the DynamoDB resource policy circular dependency issue.

## The Problem

When deploying DynamoDB tables with resource-based policies in a single CloudFormation stack, you encounter a circular dependency:
- Table's resource policy needs the Role ARN
- Role's IAM policy needs the Table ARN
- CloudFormation can't determine creation order

## Solutions for GitHub IaC

### Option 1: Custom Resource Lambda (Recommended)

Use a Lambda function (Custom Resource) that adds the resource policy **after** both resources are created. This breaks the circular dependency and works automatically in CI/CD.

**Pros:**
- ✅ Fully automated
- ✅ Works in single deployment
- ✅ No manual steps
- ✅ Idempotent (can update/delete)

**Cons:**
- Requires a Lambda function
- Slightly more complex setup

### Option 2: Two-Step Deployment in GitHub Actions

Deploy the stack without the resource policy first, then add it manually via AWS CLI, then re-deploy.

**Pros:**
- ✅ Simple
- ✅ No additional Lambda

**Cons:**
- ❌ Requires manual step or complex workflow
- ❌ Not fully automated

### Option 3: Separate Stack for Resource Policy

Create a separate CloudFormation stack that only contains the resource policy, deployed after the main stack.

**Pros:**
- ✅ Clean separation
- ✅ Can be updated independently

**Cons:**
- ❌ More stacks to manage
- ❌ Still requires two deployments

## Recommended: Custom Resource Lambda

The Custom Resource Lambda approach is the best for GitHub IaC because:

1. **Single Deployment**: Everything deploys in one `cdk deploy`
2. **Automatic**: No manual steps in CI/CD
3. **Idempotent**: Can update/delete safely
4. **Git-Friendly**: All code in repository

## Implementation

### Step 1: Create Custom Resource Lambda

See `src/lambda-functions/addResourcePolicy/src/handler.ts` for the Lambda function that adds the resource policy.

### Step 2: Update ApplicationStack

Add the Custom Resource to your ApplicationStack:

```typescript
import { Provider } from 'aws-cdk-lib/custom-resources';
import { NodejsFunction } from '@ncino/aws-cdk';

// After creating table and role...
const addResourcePolicyFunction = new NodejsFunction(
  this,
  this.getFullName('AddResourcePolicyFunction'),
  {
    entry: path.join(__dirname, '../../lambda-functions/addResourcePolicy/src/handler.ts'),
    handler: 'main',
    description: 'Adds resource policy to DynamoDB table',
  }
);

// Grant permissions
this.raidLogTable.grantReadWriteData(this.raidLogAccessRole);
this.raidLogTable.grantReadWriteData(addResourcePolicyFunction);

const provider = new Provider(this, this.getFullName('ResourcePolicyProvider'), {
  onEventHandler: addResourcePolicyFunction,
});

new CustomResource(this, this.getFullName('ResourcePolicy'), {
  serviceToken: provider.serviceToken,
  properties: {
    TableArn: this.raidLogTable.tableArn,
    RoleArn: this.raidLogAccessRole.roleArn,
  },
});
```

### Step 3: GitHub Actions Workflow

See `.github/workflows/deploy.yml` for a complete GitHub Actions workflow that:
- Builds the project
- Deploys all stacks
- Handles the resource policy automatically

## GitHub Secrets Required

Set these secrets in your GitHub repository:

- `AWS_ROLE_ARN`: IAM role ARN for GitHub Actions to assume
- `AWS_ACCOUNT_ID`: Your AWS account ID

Or use AWS OIDC for authentication (recommended):

```yaml
- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: ${{ secrets.AWS_ROLE_ARN }}
    aws-region: us-east-1
```

## Workflow Triggers

The workflow runs on:
- Push to `main` or `develop` branches
- Pull requests to `main`
- Manual trigger (`workflow_dispatch`)

## Alternative: Simpler Two-Step Workflow

If you prefer not to use a Custom Resource, you can use a simpler workflow that:
1. Deploys without resource policy
2. Adds resource policy via AWS CLI
3. Re-deploys (no-op, but ensures consistency)

See the fallback steps in `.github/workflows/deploy.yml`.

## Best Practices

1. **Use Custom Resource Lambda** for production
2. **Test locally first** before pushing to GitHub
3. **Use separate environments** (dev/staging/prod) with different stacks
4. **Monitor deployments** via GitHub Actions logs
5. **Use AWS OIDC** instead of access keys for better security

## File Structure

```
raid-log-project/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions workflow
├── src/
│   ├── stacks/
│   │   └── application-stack.ts  # Main stack with Custom Resource
│   └── lambda-functions/
│       └── addResourcePolicy/    # Custom Resource Lambda
│           └── src/
│               └── handler.ts
└── README.md
```

## Next Steps

1. Review `.github/workflows/deploy.yml`
2. Set up GitHub secrets
3. Test the workflow on a feature branch
4. Merge to main to trigger deployment


