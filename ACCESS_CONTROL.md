# DynamoDB Access Control - Important Security Note

## Current Implementation

The DynamoDB table is secured using **IAM identity-based policies** only. The IAM role `Raid-Log-RaidLogAccessRole-davidthompson-blue` has explicit permissions to access the table.

## The Security Issue

**If users have account-level DynamoDB permissions** (like `dynamodb:*` in their IAM policies), they can still access this table even though we created a specific role.

This is because:
1. IAM identity-based policies are evaluated first
2. If a user has `dynamodb:*`, they can access any DynamoDB table
3. Resource-based policies (table policies) would help, but cause circular dependency issues in CDK

## Why Resource Policies Cause Circular Dependencies

When we try to add a resource-based policy:
- The table's resource policy needs to reference the role ARN
- The role's IAM policy needs to reference the table ARN
- CloudFormation sees this as a circular dependency

## Solutions to Restrict Access

### Option 1: Remove Account-Level DynamoDB Permissions (Recommended)

Ensure users don't have broad `dynamodb:*` permissions. Instead:
- Grant specific table access only when needed
- Use IAM roles for service access
- Follow least-privilege principles

### Option 2: Add Explicit DENY Policy at Account Level

Create an IAM policy that explicitly denies access to this table for all principals except the role:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Deny",
      "Action": "dynamodb:*",
      "Resource": "arn:aws:dynamodb:us-east-1:343381463316:table/Raid-Log-RaidLogTable-davidthompson-blue",
      "Condition": {
        "StringNotEquals": {
          "aws:PrincipalArn": "arn:aws:iam::343381463316:role/Raid-Log-RaidLogAccessRole-davidthompson-blue"
        }
      }
    }
  ]
}
```

Attach this policy to users/groups that shouldn't have access.

### Option 3: Use AWS Organizations SCP (Service Control Policy)

If using AWS Organizations, create an SCP that restricts DynamoDB access to specific tables.

### Option 4: Use Separate AWS Account

Deploy the table in a separate AWS account with stricter IAM controls.

## Current Access Model

**Who CAN access:**
- The IAM role: `Raid-Log-RaidLogAccessRole-davidthompson-blue`
- Anyone who can assume this role (EC2/ECS instances with the role attached)
- Users with account-level `dynamodb:*` permissions (this is the issue)

**Who SHOULD access:**
- Only services/applications using the IAM role

## Best Practice Recommendation

1. **Review IAM policies** - Ensure users don't have `dynamodb:*` permissions
2. **Use the role** - All access should go through the IAM role
3. **Monitor access** - Use CloudTrail to monitor who accesses the table
4. **Add explicit DENY** - If needed, add account-level DENY policies for this table

## Testing Access

To verify access is properly restricted:

```bash
# This should work (using the role)
aws sts assume-role \
  --role-arn arn:aws:iam::343381463316:role/Raid-Log-RaidLogAccessRole-davidthompson-blue \
  --role-session-name test

# Then with those credentials:
aws dynamodb list-tables  # Should work
aws dynamodb get-item --table-name Raid-Log-RaidLogTable-davidthompson-blue --key '{"id":{"S":"test"},"type":{"S":"RISK"}}'  # Should work

# This should fail (using normal user, if properly restricted)
aws dynamodb get-item --table-name Raid-Log-RaidLogTable-davidthompson-blue --key '{"id":{"S":"test"},"type":{"S":"RISK"}}'
```

If your normal user can still access it, they have account-level DynamoDB permissions that need to be restricted.


