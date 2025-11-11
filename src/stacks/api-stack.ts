import {
  ApiGateway,
  ApiMethodType,
  ApiStageType,
  ApiStageVariable,
  Feature,
  Stack,
  Utility,
  ApiParameter
} from '@ncino/aws-cdk';
import { StackProps } from 'aws-cdk-lib';
import { Function } from 'aws-cdk-lib/aws-lambda';

export interface ApiStackProps extends StackProps {
  readonly newFunction: Function;
}

export class ApiStack extends Stack {
  private feature: Feature;

  private createStageVariables(lambdaNames: string[]): ApiStageVariable[] {
    const variables: ApiStageVariable[] = [];

    lambdaNames.forEach((lambdaName: string) => {
      variables.push({
        key: lambdaName,
        value: `${this.getFullName(lambdaName)}-${ApiStageType.BLUE}`,
        stage: ApiStageType.BLUE
      });
      variables.push({
        key: lambdaName,
        value: `${this.getFullName(lambdaName)}-${ApiStageType.GREEN}`,
        stage: ApiStageType.GREEN
      });
    });

    return variables;
  }

  constructor(scope: Feature, id: string, props: ApiStackProps) {
    super(scope, id, props);
    this.feature = scope;
    const deploymentStage = this.getContext('deploymentStage') || ApiStageType.BLUE;
    const stageVariables: ApiStageVariable[] = this.createStageVariables(['NewFunction']);

    const gateway: ApiGateway = new ApiGateway(
      this,
      Utility.createResourceName(`raid-log`, this.feature.node.tryGetContext('suffix')),
      {
        name: Utility.createResourceName('raid-log', this.feature.node.tryGetContext('suffix')),
        //TODO: Add description here
        description: 'The API to ....',
        retainDeployments: true,
        targetStageType: deploymentStage,
        stageVariables,
        apiExecutionRole: this.feature.baseStack.apiExecutionRole
      }
    );
    this.feature.registerResource('raid-log', gateway);
    this.createApi(gateway, props.newFunction);
    this.feature.addApiGatewayAccess('RaidLogAPI', gateway.arnForExecuteApi());
  }

  private createApi(gateway: ApiGateway, newFunction: Function): void {
    //TODO: Replace the ResourceName with the proper resource name
    const resource = gateway.addResource(gateway.root, 'raid-log');
    gateway.enableCors(resource);

    //TODO: Adjust parameters list
    const parameters: ApiParameter[] = [];
    gateway.addMethod(ApiMethodType.POST, resource, 'NewFunction', newFunction, parameters, {
      stageVariable: 'NewFunction'
    });
  }
}
