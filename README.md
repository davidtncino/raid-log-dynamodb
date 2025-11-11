# RAID Log DynamoDB Project

A simple AWS CDK project that creates a DynamoDB table for tracking RAID (Risks, Assumptions, Issues, Dependencies) log entries with IAM role-based access.

## What This Project Creates

1. **DynamoDB Table** - `Raid-Log-RaidLogTable-{suffix}`
   - Stores RAID log entries
   - Pay-per-request billing
   - Two Global Secondary Indexes for efficient querying

2. **IAM Role** - `Raid-Log-RaidLogAccessRole-{suffix}`
   - Grants read/write access to the DynamoDB table
   - Can be assumed by EC2/ECS instances
   - Role ARN is output in CloudFormation stack outputs

## DynamoDB Table Structure

### Primary Key
- **Partition Key:** `id` (String) - Unique identifier for each RAID entry
- **Sort Key:** `type` (String) - Type of entry: "RISK", "ASSUMPTION", "ISSUE", or "DEPENDENCY"

### Attributes (All Optional)
- `id` (String) - Unique identifier
- `type` (String) - RAID category: "RISK", "ASSUMPTION", "ISSUE", "DEPENDENCY"
- `title` (String) - Short title/description
- `description` (String) - Detailed description
- `status` (String) - Status: "OPEN", "CLOSED", "MITIGATED", "RESOLVED", etc.
- `assignedTo` (String) - Person/team responsible (email or name)
- `priority` (String) - Priority level: "HIGH", "MEDIUM", "LOW"
- `createdDate` (String) - ISO date string when created
- `updatedDate` (String) - ISO date string when last updated
- `projectId` (String) - Optional project identifier
- `notes` (String) - Additional notes
- `impact` (String) - Impact description
- `mitigation` (String) - Mitigation strategy (for risks)

### Global Secondary Indexes

1. **type-status-index**
   - Partition Key: `type`
   - Sort Key: `status`
   - Use case: Query all items by type and status (e.g., all OPEN RISKs)

2. **assignedTo-index**
   - Partition Key: `assignedTo`
   - Use case: Query all items assigned to a specific person/team

## Example Item Structure

```json
{
  "id": "raid-1234567890",
  "type": "RISK",
  "title": "Potential data loss during migration",
  "description": "Risk of losing customer data during the database migration process",
  "status": "OPEN",
  "assignedTo": "john.doe@ncino.com",
  "priority": "HIGH",
  "createdDate": "2024-12-19T10:00:00Z",
  "updatedDate": "2024-12-19T10:00:00Z",
  "projectId": "project-123",
  "impact": "Could result in data loss affecting 1000+ customers",
  "mitigation": "Implement comprehensive backup strategy before migration"
}
```

## Setup

1. **Install dependencies:**
   ```bash
   npm i
   ```

2. **Build the project:**
   ```bash
   npm run build
   ```

3. **Synthesize to verify:**
   ```bash
   npx cdk synth
   ```

4. **Deploy:**
   ```bash
   npm run aws:deploy
   ```

## Using the IAM Role

After deployment, the IAM role ARN will be in the CloudFormation stack outputs.

### From EC2/ECS
Attach the role to your EC2 instance or ECS task. Applications running on that instance can access DynamoDB using the instance's credentials.

### From AWS CLI (assuming the role)
```bash
# Assume the role
aws sts assume-role \
  --role-arn <ROLE_ARN_FROM_OUTPUT> \
  --role-session-name my-session

# Use the temporary credentials to access DynamoDB
aws dynamodb put-item \
  --table-name <TABLE_NAME_FROM_OUTPUT> \
  --item '{"id": {"S": "raid-123"}, "type": {"S": "RISK"}, "status": {"S": "OPEN"}, "assignedTo": {"S": "user@example.com"}}'
```

### From Application Code
```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

// If using IAM role (from EC2/ECS), credentials are automatic
const client = new DynamoDBClient({ region: 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

await docClient.send(new PutCommand({
  TableName: process.env.RAID_LOG_TABLE_NAME,
  Item: {
    id: 'raid-123',
    type: 'RISK',
    title: 'Example Risk',
    status: 'OPEN',
    assignedTo: 'user@example.com',
    priority: 'HIGH',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
  },
}));
```

## Query Examples

### Query by type and status
```typescript
await docClient.send(new QueryCommand({
  TableName: process.env.RAID_LOG_TABLE_NAME,
  IndexName: 'type-status-index',
  KeyConditionExpression: '#type = :type AND #status = :status',
  ExpressionAttributeNames: {
    '#type': 'type',
    '#status': 'status'
  },
  ExpressionAttributeValues: {
    ':type': 'RISK',
    ':status': 'OPEN'
  }
}));
```

### Query by assignedTo
```typescript
await docClient.send(new QueryCommand({
  TableName: process.env.RAID_LOG_TABLE_NAME,
  IndexName: 'assignedTo-index',
  KeyConditionExpression: 'assignedTo = :assignedTo',
  ExpressionAttributeValues: {
    ':assignedTo': 'user@example.com'
  }
}));
```

## Stack Outputs

After deployment, check CloudFormation outputs for:
- `RaidLogAccessRoleArn` - IAM role ARN for accessing the table
- `RaidLogTableName` - DynamoDB table name

## Customizing the IAM Role

To change who can assume the role, edit `src/stacks/application-stack.ts`:

```typescript
// For specific AWS account
assumedBy: new AccountPrincipal('123456789012')

// For specific IAM user
assumedBy: new ArnPrincipal('arn:aws:iam::ACCOUNT:user/username')

// For Lambda functions
assumedBy: new ServicePrincipal('lambda.amazonaws.com')
```

## Cleanup

To destroy all resources:
```bash
npm run aws:destroy
```


