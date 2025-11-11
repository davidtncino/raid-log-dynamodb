# Retrieving Access Keys After Deployment

## Important Security Note

When you deploy the stack, CDK creates an IAM user with access keys. However, **the secret access key is only shown once** during stack creation for security reasons.

## How to Get the Secret Access Key

### Option 1: Check CloudFormation Events (During First Deployment)

When you first deploy the stack, the secret key appears in CloudFormation events:

```bash
# Watch CloudFormation events during deployment
aws cloudformation describe-stack-events \
  --stack-name Raid-Log-ApplicationStack-davidthompson-blue \
  --max-items 50 \
  --query 'StackEvents[?ResourceType==`AWS::IAM::AccessKey`]' \
  --output table
```

Look for the `PhysicalResourceId` in the events - it contains the secret key.

### Option 2: Get from CloudFormation Template (If Available)

If the secret key was captured during creation, you might find it in the stack's physical resource ID:

```bash
# Get the access key resource details
aws cloudformation describe-stack-resource \
  --stack-name Raid-Log-ApplicationStack-davidthompson-blue \
  --logical-resource-id RaidLogRaidLogAccessKeydavidthompsonblue
```

### Option 3: Create a New Access Key (Recommended if Secret is Lost)

If you lost the secret key, create a new one:

```bash
# Get the username from stack outputs
USERNAME=$(aws cloudformation describe-stacks \
  --stack-name Raid-Log-ApplicationStack-davidthompson-blue \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogAccessUserName`].OutputValue' \
  --output text)

# Create a new access key
aws iam create-access-key --user-name "$USERNAME"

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

**Note:** You can have up to 2 access keys per user. If you create a new one, you may want to delete the old one.

### Option 4: Use AWS Console

1. Go to **IAM → Users**
2. Find `Raid-Log-RaidLogAccessUser-davidthompson-blue`
3. Click **Security credentials** tab
4. Under **Access keys**, click **Create access key**
5. Copy both the **Access key ID** and **Secret access key** (shown only once!)

## Getting Access Key ID (Always Available)

The Access Key ID is always available from stack outputs:

```bash
# Get Access Key ID
aws cloudformation describe-stacks \
  --stack-name Raid-Log-ApplicationStack-davidthompson-blue \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogAccessKeyId`].OutputValue' \
  --output text
```

Or from the console:
- Go to CloudFormation → Your Stack → Outputs tab
- Look for `RaidLogAccessKeyId`

## Using the Credentials

Once you have both keys:

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
# No session token needed for IAM user access keys

# Test access
aws dynamodb describe-table \
  --table-name Raid-Log-RaidLogTable-davidthompson-blue

# Use DynamoDB
aws dynamodb put-item \
  --table-name Raid-Log-RaidLogTable-davidthompson-blue \
  --item '{
    "id": {"S": "raid-001"},
    "type": {"S": "RISK"},
    "status": {"S": "OPEN"},
    "assignedTo": {"S": "user@example.com"}
  }'
```

## Security Best Practices

1. **Store Securely**: Never commit access keys to Git
2. **Rotate Regularly**: Create new keys and delete old ones periodically
3. **Use Least Privilege**: The user only has access to this specific table
4. **Monitor Usage**: Check CloudTrail logs for access patterns
5. **Delete When Done**: If you no longer need the user, delete it via CDK

## Deleting Old Access Keys

```bash
# List all access keys for the user
aws iam list-access-keys --user-name "Raid-Log-RaidLogAccessUser-davidthompson-blue"

# Delete an old access key
aws iam delete-access-key \
  --user-name "Raid-Log-RaidLogAccessUser-davidthompson-blue" \
  --access-key-id "AKIA..."
```

## Complete Example: Get All Credentials

```bash
#!/bin/bash

STACK_NAME="Raid-Log-ApplicationStack-davidthompson-blue"

echo "=== Getting Credentials ==="

# Get Access Key ID
ACCESS_KEY_ID=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogAccessKeyId`].OutputValue' \
  --output text)

# Get Username
USERNAME=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogAccessUserName`].OutputValue' \
  --output text)

# Get Table Name
TABLE_NAME=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --query 'Stacks[0].Outputs[?OutputKey==`RaidLogTableName`].OutputValue' \
  --output text)

echo "Access Key ID: $ACCESS_KEY_ID"
echo "Username: $USERNAME"
echo "Table Name: $TABLE_NAME"
echo ""
echo "⚠️  Secret Access Key: Create a new one if you don't have it:"
echo "   aws iam create-access-key --user-name $USERNAME"
```


