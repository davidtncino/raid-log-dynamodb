# Getting Credentials for DynamoDB Access

## Important: IAM Roles vs IAM Users

**IAM Roles** (what we created) **do NOT have access keys**. They use **temporary credentials** via `AssumeRole`.

**IAM Users** can have access keys (permanent credentials), but they're less secure.

## Option 1: Use the IAM Role (Recommended)

### How to Assume the Role

The role we created (`Raid-Log-RaidLogAccessRole-davidthompson-blue`) can be assumed by EC2/ECS instances. To use it from your local machine or other services:

#### From AWS CLI

```bash
# Assume the role and get temporary credentials
aws sts assume-role \
  --role-arn "arn:aws:iam::343381463316:role/Raid-Log-RaidLogAccessRole-davidthompson-blue" \
  --role-session-name "my-session" \
  --duration-seconds 3600

# Output will look like:
# {
#   "Credentials": {
#     "AccessKeyId": "ASIA...",
#     "SecretAccessKey": "...",
#     "SessionToken": "...",
#     "Expiration": "2024-12-19T..."
#   }
# }

# Export the credentials
export AWS_ACCESS_KEY_ID="<AccessKeyId from output>"
export AWS_SECRET_ACCESS_KEY="<SecretAccessKey from output>"
export AWS_SESSION_TOKEN="<SessionToken from output>"

# Now you can use DynamoDB
aws dynamodb list-tables
aws dynamodb get-item --table-name Raid-Log-RaidLogTable-davidthompson-blue --key '{"id":{"S":"test"},"type":{"S":"RISK"}}'
```

#### From Application Code (Node.js/TypeScript)

```typescript
import { STSClient, AssumeRoleCommand } from '@aws-sdk/client-sts';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

// Assume the role
const stsClient = new STSClient({ region: 'us-east-1' });
const assumeRoleResponse = await stsClient.send(
  new AssumeRoleCommand({
    RoleArn: 'arn:aws:iam::343381463316:role/Raid-Log-RaidLogAccessRole-davidthompson-blue',
    RoleSessionName: 'my-application-session',
    DurationSeconds: 3600,
  })
);

// Use the temporary credentials
const dynamoClient = new DynamoDBClient({
  region: 'us-east-1',
  credentials: {
    accessKeyId: assumeRoleResponse.Credentials!.AccessKeyId!,
    secretAccessKey: assumeRoleResponse.Credentials!.SecretAccessKey!,
    sessionToken: assumeRoleResponse.Credentials!.SessionToken!,
  },
});

const docClient = DynamoDBDocumentClient.from(dynamoClient);

// Now use DynamoDB
const result = await docClient.send(
  new GetCommand({
    TableName: 'Raid-Log-RaidLogTable-davidthompson-blue',
    Key: { id: 'test', type: 'RISK' },
  })
);
```

#### From EC2/ECS Instance

If you attach the role to an EC2 instance or ECS task, the credentials are automatically available:

```typescript
// On EC2/ECS with the role attached, credentials are automatic
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

// No credentials needed - uses instance role automatically
const client = new DynamoDBClient({ region: 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

// Use DynamoDB
const result = await docClient.send(
  new GetCommand({
    TableName: process.env.RAID_LOG_TABLE_NAME,
    Key: { id: 'test', type: 'RISK' },
  })
);
```

## Option 2: Create an IAM User with Access Keys

If you need permanent access keys (not recommended, but sometimes necessary), you can create an IAM user:

### Step 1: Update ApplicationStack to Create a User

Add this to `src/stacks/application-stack.ts`:

```typescript
import { User, AccessKey } from 'aws-cdk-lib/aws-iam';

// In constructor, after creating the role:
// Create IAM user (optional - only if you need permanent access keys)
this.raidLogAccessUser = new User(this, this.getFullName('RaidLogAccessUser'), {
  userName: this.getFullName('RaidLogAccessUser'),
});

// Create access key for the user
this.raidLogAccessKey = new AccessKey(this, this.getFullName('RaidLogAccessKey'), {
  user: this.raidLogAccessUser,
});

// Grant user permissions to access the table
this.raidLogTable.grantReadWriteData(this.raidLogAccessUser);

// Output the access key (⚠️ SECURITY: Store this securely!)
new CfnOutput(this, 'RaidLogAccessKeyId', {
  value: this.raidLogAccessKey.accessKeyId,
  description: 'Access Key ID for RAID log DynamoDB table (store securely!)',
  exportName: `${this.getFullName('RaidLogAccessKey')}-Id`,
});

// Note: Secret access key is only available during creation
// You'll need to retrieve it from CloudFormation or create it manually
```

### Step 2: Get Access Keys After Deployment

**Method A: From CloudFormation Outputs**

```bash
# Get the Access Key ID
aws cloudformation describe-stacks \
  --stack-name Raid-Log-ApplicationStack-davidthompson-blue \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogAccessKeyId`].OutputValue' \
  --output text

# Note: The secret key is only shown once during creation
# You'll need to create it manually or use AWS Console
```

**Method B: Create Access Key via AWS CLI**

```bash
# Create access key for the user
aws iam create-access-key \
  --user-name Raid-Log-RaidLogAccessUser-davidthompson-blue

# Output:
# {
#   "AccessKey": {
#     "UserName": "Raid-Log-RaidLogAccessUser-davidthompson-blue",
#     "AccessKeyId": "AKIA...",
#     "Status": "Active",
#     "SecretAccessKey": "...",  ⚠️ Save this immediately!
#     "CreateDate": "2024-12-19T..."
#   }
# }
```

**Method C: From AWS Console**

1. Go to IAM → Users
2. Find `Raid-Log-RaidLogAccessUser-davidthompson-blue`
3. Click "Security credentials" tab
4. Click "Create access key"
5. Copy the Access Key ID and Secret Access Key (shown only once!)

### Step 3: Use the Access Keys

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
# No session token needed for IAM user access keys

aws dynamodb list-tables
```

## Option 3: Update Role to Allow Your User to Assume It

If you want to assume the role from your personal AWS account/user:

### Update the Role's Trust Policy

Modify `src/stacks/application-stack.ts`:

```typescript
import { AccountPrincipal, ArnPrincipal } from 'aws-cdk-lib/aws-iam';

private createRaidLogAccessRole(): Role {
  return new Role(this, this.getFullName('RaidLogAccessRole'), {
    roleName: this.getFullName('RaidLogAccessRole'),
    description: 'Role for accessing the RAID log DynamoDB table',
    
    // Option 1: Allow your specific user to assume it
    assumedBy: new ArnPrincipal('arn:aws:iam::343381463316:user/your-username'),
    
    // Option 2: Allow your AWS account to assume it
    // assumedBy: new AccountPrincipal('343381463316'),
    
    // Option 3: Allow multiple principals
    // assumedBy: new CompositePrincipal(
    //   new ServicePrincipal('ec2.amazonaws.com'),
    //   new ArnPrincipal('arn:aws:iam::343381463316:user/your-username')
    // ),
  });
}
```

Then assume the role as shown in Option 1.

## Security Best Practices

1. **Use Roles, Not Users** - Roles with temporary credentials are more secure
2. **Rotate Credentials** - Access keys should be rotated regularly
3. **Store Securely** - Never commit access keys to Git
4. **Use Least Privilege** - Only grant necessary permissions
5. **Monitor Usage** - Use CloudTrail to monitor access

## Quick Reference

### Get Role ARN
```bash
aws cloudformation describe-stacks \
  --stack-name Raid-Log-ApplicationStack-davidthompson-blue \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogAccessRoleArn`].OutputValue' \
  --output text
```

### Get Table Name
```bash
aws cloudformation describe-stacks \
  --stack-name Raid-Log-ApplicationStack-davidthompson-blue \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogTableName`].OutputValue' \
  --output text
```

### Test Access
```bash
# After assuming role or setting access keys
aws dynamodb describe-table \
  --table-name Raid-Log-RaidLogTable-davidthompson-blue
```


