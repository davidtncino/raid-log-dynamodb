import { Feature, StageableStack, StageableStackProps } from '@ncino/aws-cdk';
import { Table, AttributeType, BillingMode, ProjectionType } from 'aws-cdk-lib/aws-dynamodb';
import { Role, ServicePrincipal, User, AccessKey } from 'aws-cdk-lib/aws-iam';
import { RemovalPolicy, CfnOutput } from 'aws-cdk-lib';

export class ApplicationStack extends StageableStack {
  private feature: Feature;
  private devMode: boolean;
  public raidLogTable: Table;
  public raidLogAccessRole: Role;
  public raidLogAccessUser: User;
  public raidLogAccessKey: AccessKey;

  constructor(feature: Feature, id: string, props: StageableStackProps) {
    super(feature, id, props);
    this.feature = feature;
    this.devMode = this.getContext('devMode', false);

    // Create DynamoDB table for RAID log
    this.raidLogTable = this.createRaidLogTable();

    // Create IAM role for accessing the table
    this.raidLogAccessRole = this.createRaidLogAccessRole();

    // Create IAM user with access keys for programmatic access
    this.raidLogAccessUser = this.createRaidLogAccessUser();
    this.raidLogAccessKey = this.createRaidLogAccessKey();

    // Grant permissions to both role and user
    this.raidLogTable.grantReadWriteData(this.raidLogAccessRole);
    this.raidLogTable.grantReadWriteData(this.raidLogAccessUser);

    // Output role ARN for easy reference
    new CfnOutput(this, 'RaidLogAccessRoleArn', {
      value: this.raidLogAccessRole.roleArn,
      description: 'ARN of the IAM role for accessing RAID log DynamoDB table',
      exportName: `${this.getFullName('RaidLogAccessRole')}-Arn`
    });

    new CfnOutput(this, 'RaidLogTableName', {
      value: this.raidLogTable.tableName,
      description: 'Name of the RAID log DynamoDB table',
      exportName: `${this.getFullName('RaidLogTable')}-Name`
    });

    // Output access key ID (secret key is only available during creation)
    new CfnOutput(this, 'RaidLogAccessKeyId', {
      value: this.raidLogAccessKey.accessKeyId,
      description:
        'Access Key ID for RAID log DynamoDB table. Secret key is only available during stack creation - check CloudFormation events or create a new key.',
      exportName: `${this.getFullName('RaidLogAccessKey')}-Id`
    });

    new CfnOutput(this, 'RaidLogAccessUserName', {
      value: this.raidLogAccessUser.userName,
      description: 'IAM username for accessing RAID log DynamoDB table',
      exportName: `${this.getFullName('RaidLogAccessUser')}-Name`
    });
  }

  private createRaidLogTable(): Table {
    const table = new Table(this, this.getFullName('RaidLogTable'), {
      tableName: this.getFullName('RaidLogTable'),
      partitionKey: {
        name: 'id',
        type: AttributeType.STRING
      },
      sortKey: {
        name: 'type',
        type: AttributeType.STRING
      },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: this.devMode ? RemovalPolicy.DESTROY : RemovalPolicy.RETAIN
    });

    // Add Global Secondary Index for querying by type and status
    table.addGlobalSecondaryIndex({
      indexName: 'type-status-index',
      partitionKey: {
        name: 'type',
        type: AttributeType.STRING
      },
      sortKey: {
        name: 'status',
        type: AttributeType.STRING
      },
      projectionType: ProjectionType.ALL
    });

    // Add Global Secondary Index for querying by assignedTo
    table.addGlobalSecondaryIndex({
      indexName: 'assignedTo-index',
      partitionKey: {
        name: 'assignedTo',
        type: AttributeType.STRING
      },
      projectionType: ProjectionType.ALL
    });

    return table;
  }

  private createRaidLogAccessRole(): Role {
    return new Role(this, this.getFullName('RaidLogAccessRole'), {
      roleName: this.getFullName('RaidLogAccessRole'),
      description: 'Role for accessing the RAID log DynamoDB table',
      // Allow EC2/ECS to assume this role
      // Change to AccountPrincipal or ArnPrincipal for other use cases
      assumedBy: new ServicePrincipal('ec2.amazonaws.com')
    });
  }

  private createRaidLogAccessUser(): User {
    return new User(this, this.getFullName('RaidLogAccessUser'), {
      userName: this.getFullName('RaidLogAccessUser')
    });
  }

  private createRaidLogAccessKey(): AccessKey {
    return new AccessKey(this, this.getFullName('RaidLogAccessKey'), {
      user: this.raidLogAccessUser
    });
  }
}
