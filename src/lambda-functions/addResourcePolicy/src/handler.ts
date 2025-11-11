import { DynamoDBClient, PutResourcePolicyCommand } from '@aws-sdk/client-dynamodb';
import { ALambdaHandler } from '@ncino/aws-sdk';
import { Context } from 'aws-lambda';

interface CustomResourceEvent {
  RequestType: 'Create' | 'Update' | 'Delete';
  ResponseURL: string;
  StackId: string;
  RequestId: string;
  ResourceType: string;
  LogicalResourceId: string;
  PhysicalResourceId?: string;
  ResourceProperties: {
    TableArn: string;
    RoleArn: string;
  };
}

export class Handler extends ALambdaHandler {
  private dynamoClient: DynamoDBClient;

  constructor() {
    super();
    this.dynamoClient = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
  }

  public async main(event: CustomResourceEvent, context: Context): Promise<any> {
    try {
      const { RequestType, ResourceProperties } = event;
      const { TableArn, RoleArn } = ResourceProperties;

      this.log(`RequestType: ${RequestType}, TableArn: ${TableArn}, RoleArn: ${RoleArn}`);

      if (RequestType === 'Delete') {
        // Remove resource policy on delete
        try {
          await this.dynamoClient.send(
            new PutResourcePolicyCommand({
              ResourceArn: TableArn,
              Policy: JSON.stringify({
                Version: '2012-10-17',
                Statement: []
              })
            })
          );
          this.log('Resource policy removed');
        } catch (error: any) {
          // Ignore errors if policy doesn't exist
          if (error.name !== 'ResourceNotFoundException') {
            throw error;
          }
        }
        return { PhysicalResourceId: event.PhysicalResourceId || context.logStreamName };
      }

      // Create or Update: Add resource policy
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'AllowOnlyRaidLogAccessRole',
            Effect: 'Allow',
            Principal: {
              AWS: RoleArn
            },
            Action: [
              'dynamodb:GetItem',
              'dynamodb:PutItem',
              'dynamodb:UpdateItem',
              'dynamodb:DeleteItem',
              'dynamodb:Query',
              'dynamodb:Scan',
              'dynamodb:BatchGetItem',
              'dynamodb:BatchWriteItem',
              'dynamodb:DescribeTable',
              'dynamodb:DescribeTimeToLive',
              'dynamodb:ListTagsOfResource'
            ],
            Resource: [TableArn, `${TableArn}/index/*`]
          }
        ]
      };

      await this.dynamoClient.send(
        new PutResourcePolicyCommand({
          ResourceArn: TableArn,
          Policy: JSON.stringify(policy)
        })
      );

      this.log('Resource policy added successfully');

      return {
        PhysicalResourceId: event.PhysicalResourceId || context.logStreamName,
        Data: {
          Policy: JSON.stringify(policy)
        }
      };
    } catch (error: any) {
      this.log(`Error: ${error.message}`);
      this.throwHttpError(error, 500);
      throw error;
    }
  }
}

export const handler = new Handler();
handler.inputSchema = [];
export const main = handler.execute.bind(handler);

