# RAID Log DynamoDB Table Schema

## Table Structure

**Table Name:** `Raid-Log-RaidLogTable-{suffix}` (e.g., `Raid-Log-RaidLogTable-davidthompson`)

### Primary Key
- **Partition Key:** `id` (String) - Unique identifier for each RAID entry
- **Sort Key:** `type` (String) - Type of entry: "RISK", "ASSUMPTION", "ISSUE", or "DEPENDENCY"

### Required Fields
- `id` (String) - Unique identifier (part of primary key)
- `type` (String) - RAID category (part of primary key)

### Optional Fields
- `title` (String) - Short title/description
- `description` (String) - Detailed description
- `status` (String) - Status: "OPEN", "CLOSED", "MITIGATED", "RESOLVED", "IN_PROGRESS", etc.
- `assignedTo` (String) - Person/team responsible (email or name)
- `priority` (String) - Priority level: "HIGH", "MEDIUM", "LOW", "CRITICAL"
- `createdDate` (String) - ISO 8601 date string when created
- `updatedDate` (String) - ISO 8601 date string when last updated
- `projectId` (String) - Optional project identifier
- `notes` (String) - Additional notes or comments
- `impact` (String) - Impact description
- `mitigation` (String) - Mitigation strategy (primarily for risks)
- `dueDate` (String) - ISO 8601 date string for target resolution date
- `category` (String) - Additional categorization
- `tags` (List of Strings) - Tags for filtering/organization

## Global Secondary Indexes

### 1. type-status-index
**Purpose:** Query all items by type and status

- **Partition Key:** `type` (String)
- **Sort Key:** `status` (String)
- **Projection:** ALL attributes

**Use Cases:**
- Get all OPEN RISKs
- Get all CLOSED ISSUEs
- Get all MITIGATED ASSUMPTIONs

**Example Query:**
```typescript
{
  TableName: 'Raid-Log-RaidLogTable-davidthompson',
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
}
```

### 2. assignedTo-index
**Purpose:** Query all items assigned to a specific person/team

- **Partition Key:** `assignedTo` (String)
- **Projection:** ALL attributes

**Use Cases:**
- Get all items assigned to a specific person
- Get all items assigned to a team
- Track workload by assignee

**Example Query:**
```typescript
{
  TableName: 'Raid-Log-RaidLogTable-davidthompson',
  IndexName: 'assignedTo-index',
  KeyConditionExpression: 'assignedTo = :assignedTo',
  ExpressionAttributeValues: {
    ':assignedTo': 'john.doe@ncino.com'
  }
}
```

## Example Items

### Risk Entry
```json
{
  "id": "raid-001",
  "type": "RISK",
  "title": "Data loss during migration",
  "description": "Risk of losing customer data during database migration",
  "status": "OPEN",
  "assignedTo": "john.doe@ncino.com",
  "priority": "HIGH",
  "createdDate": "2024-12-19T10:00:00Z",
  "updatedDate": "2024-12-19T10:00:00Z",
  "projectId": "project-123",
  "impact": "Could affect 1000+ customers",
  "mitigation": "Implement comprehensive backup strategy",
  "dueDate": "2024-12-31T23:59:59Z"
}
```

### Issue Entry
```json
{
  "id": "raid-002",
  "type": "ISSUE",
  "title": "API timeout errors",
  "description": "Users experiencing timeout errors when accessing the API",
  "status": "IN_PROGRESS",
  "assignedTo": "jane.smith@ncino.com",
  "priority": "HIGH",
  "createdDate": "2024-12-19T09:00:00Z",
  "updatedDate": "2024-12-19T14:30:00Z",
  "projectId": "project-123",
  "notes": "Investigating root cause",
  "dueDate": "2024-12-20T17:00:00Z"
}
```

### Assumption Entry
```json
{
  "id": "raid-003",
  "type": "ASSUMPTION",
  "title": "Third-party API availability",
  "description": "Assuming third-party API will be available 99.9% of the time",
  "status": "OPEN",
  "assignedTo": "team-lead@ncino.com",
  "priority": "MEDIUM",
  "createdDate": "2024-12-19T08:00:00Z",
  "updatedDate": "2024-12-19T08:00:00Z",
  "projectId": "project-123"
}
```

### Dependency Entry
```json
{
  "id": "raid-004",
  "type": "DEPENDENCY",
  "title": "Database migration completion",
  "description": "Feature X depends on database migration being completed",
  "status": "OPEN",
  "assignedTo": "db-team@ncino.com",
  "priority": "HIGH",
  "createdDate": "2024-12-19T07:00:00Z",
  "updatedDate": "2024-12-19T07:00:00Z",
  "projectId": "project-123",
  "dueDate": "2024-12-25T23:59:59Z"
}
```

## Common Query Patterns

### Get all open risks
```typescript
Query on type-status-index:
- type = "RISK"
- status = "OPEN"
```

### Get all items assigned to a person
```typescript
Query on assignedTo-index:
- assignedTo = "user@example.com"
```

### Get a specific item
```typescript
GetItem:
- id = "raid-001"
- type = "RISK"
```

### Get all items of a type
```typescript
Query on primary table:
- id (begins_with "raid-")
- type = "RISK"
```

## Field Recommendations

### Status Values
- `OPEN` - Newly created, not yet addressed
- `IN_PROGRESS` - Currently being worked on
- `RESOLVED` - Issue resolved
- `CLOSED` - Closed/completed
- `MITIGATED` - Risk has been mitigated
- `DEFERRED` - Deferred to later
- `CANCELLED` - No longer relevant

### Priority Values
- `CRITICAL` - Immediate attention required
- `HIGH` - High priority
- `MEDIUM` - Medium priority
- `LOW` - Low priority

### Type Values
- `RISK` - Potential problems
- `ASSUMPTION` - Things assumed to be true
- `ISSUE` - Current problems
- `DEPENDENCY` - External dependencies


