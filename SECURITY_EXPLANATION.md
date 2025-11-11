# DynamoDB Access Control Explanation

## The Problem

You noticed that your normal user can access the DynamoDB table even though we created a specific IAM role. This is because:

1. **IAM Identity-Based Policies** (user/role policies) are evaluated first
2. **Resource-Based Policies** (table policies) are evaluated second
3. If your user has broad DynamoDB permissions (like `dynamodb:*`), they can access the table even if the resource policy only allows the role

## How AWS IAM Evaluation Works

For DynamoDB, access is granted if:
- **Identity policy allows** AND **Resource policy allows** (if resource policy exists)
- OR **Identity policy allows** (if no resource policy exists)

So if your user has `dynamodb:*` in their IAM policy, they can access any table unless:
1. The resource policy explicitly DENIES them
2. Their IAM policy explicitly DENIES access to this specific table

## Solutions

### Option 1: Resource Policy with Explicit Deny (Recommended)

Add a DENY policy to the table that blocks everyone except the role. However, this can cause circular dependency issues in CDK.

### Option 2: IAM Policy That Denies Access (Better for Account-Level Security)

Create an IAM policy that explicitly denies access to this table for all users except those using the role. This should be done at the account/organization level.

### Option 3: Remove Broad DynamoDB Permissions

The best practice is to not grant users `dynamodb:*` permissions. Instead, grant specific table access only when needed.

## Current Implementation

The current code adds a resource-based policy that ALLOWs the role, but this doesn't prevent users with account-level permissions from accessing it.

To truly restrict access, you would need to:
1. Ensure users don't have broad DynamoDB permissions (account-level change)
2. OR add explicit DENY policies (can be complex in CDK)
3. OR use IAM policies that deny access to this specific table ARN

## Testing Access Control

After deploying with the resource policy, test:

```bash
# This should work (using the role)
aws sts assume-role --role-arn <ROLE_ARN> --role-session-name test
# Then try to access the table

# This should fail (using your normal user, if properly restricted)
aws dynamodb get-item --table-name Raid-Log-RaidLogTable-davidthompson-blue --key '{"id":{"S":"test"},"type":{"S":"RISK"}}'
```

If your user can still access it, they likely have account-level DynamoDB permissions that need to be restricted.


