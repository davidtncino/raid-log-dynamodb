# DynamoDB Resource Policy - The Circular Dependency Issue

## Yes, DynamoDB Supports Resource-Based Policies!

DynamoDB **does support** resource-based policies (explicit trust policies), similar to S3 bucket policies. You can add them using `table.addToResourcePolicy()`.

## The Problem: Circular Dependency

However, when you try to add a resource-based policy that references an IAM role, and that same role has permissions to the table, CloudFormation sees a circular dependency:

1. **Table's Resource Policy** needs the **Role ARN** (references the role)
2. **Role's IAM Policy** needs the **Table ARN** (references the table)
3. CloudFormation can't determine which to create first → **Circular Dependency Error**

## Workarounds

### Option 1: Two-Step Deployment (Simplest)

1. **First deployment:** Create the table and role WITHOUT the resource policy
2. **Second deployment:** Add the resource policy (both resources already exist, no circular dependency)

This works because once both resources exist, adding the resource policy doesn't create a dependency cycle.

### Option 2: Use Custom Resource Lambda

Create a Lambda function that adds the resource policy after both resources are created. This breaks the circular dependency because the Lambda runs after both resources exist.

### Option 3: Use Separate Stacks

- **Stack 1:** Create table and role
- **Stack 2:** Add resource policy (imports both resources)

### Option 4: Manual Addition via AWS Console/CLI

After deployment, manually add the resource policy using:
- AWS Console: DynamoDB → Table → Access control → Resource-based policy
- AWS CLI: `aws dynamodb put-resource-policy`

## Current Status

The code includes the resource policy, but it causes a circular dependency during deployment. 

**To deploy with the resource policy, you have two options:**

1. **Deploy without resource policy first, then add it:**
   ```bash
   # Deploy without resource policy (comment out addTableResourcePolicy call)
   npm run aws:deploy
   
   # Then uncomment and deploy again
   npm run aws:deploy
   ```

2. **Or manually add it after deployment:**
   ```bash
   aws dynamodb put-resource-policy \
     --resource-arn "arn:aws:dynamodb:us-east-1:343381463316:table/Raid-Log-RaidLogTable-davidthompson-blue" \
     --policy '{
       "Version": "2012-10-17",
       "Statement": [{
         "Sid": "AllowOnlyRaidLogAccessRole",
         "Effect": "Allow",
         "Principal": {
           "AWS": "arn:aws:iam::343381463316:role/Raid-Log-RaidLogAccessRole-davidthompson-blue"
         },
         "Action": [
           "dynamodb:GetItem",
           "dynamodb:PutItem",
           "dynamodb:UpdateItem",
           "dynamodb:DeleteItem",
           "dynamodb:Query",
           "dynamodb:Scan",
           "dynamodb:BatchGetItem",
           "dynamodb:BatchWriteItem",
           "dynamodb:DescribeTable"
         ],
         "Resource": [
           "arn:aws:dynamodb:us-east-1:343381463316:table/Raid-Log-RaidLogTable-davidthompson-blue",
           "arn:aws:dynamodb:us-east-1:343381463316:table/Raid-Log-RaidLogTable-davidthompson-blue/index/*"
         ]
       }]
     }'
   ```

## Why This Happens

CloudFormation's dependency resolution is conservative. Even though logically the resources could be created in order (role first, then table, then add policy), CloudFormation sees the mutual references and flags it as circular.

## Best Practice Recommendation

For production, consider:
1. Deploy table and role first
2. Add resource policy in a second deployment or via separate automation
3. Or use IAM policies at the account level to restrict access (no circular dependency)


