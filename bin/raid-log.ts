#!/usr/bin/env node
import 'source-map-support/register';
import { Feature, ApiStageType } from '@ncino/aws-cdk';
import { RemovalPolicy } from 'aws-cdk-lib';
import { ComputeType } from 'aws-cdk-lib/aws-codebuild';
import { ApplicationStack } from '../src/stacks/application-stack';
// ApiStack not needed - this project only creates DynamoDB table with IAM access
// import { ApiStack } from '../src/stacks/api-stack';

const deployAccount = process.env.CDK_DEPLOY_ACCOUNT || process.env.CDK_DEFAULT_ACCOUNT;
const deployRegion = process.env.CDK_DEPLOY_REGION || process.env.CDK_DEFAULT_REGION;

console.log('🛠 Feature');
const feature = new Feature({
  name: 'raid-log',
  description: ''
});
const stageName = feature.getContext('deploymentStage') || ApiStageType.BLUE;

console.log('⚙️ Checking configuration...');
let removalPolicy: RemovalPolicy = RemovalPolicy.RETAIN;
if (feature.getContext('temporary', false)) {
  removalPolicy = RemovalPolicy.DESTROY;
}

console.log('🛠 Application Stack');
const applicationStack = new ApplicationStack(feature, `${feature.getFullName('ApplicationStack')}-${stageName}`, {
  description: `Required. Contains the application layer for raid-log (DynamoDB table and IAM role).`,
  env: {
    account: deployAccount,
    region: deployRegion
  },
  stageName
});
feature.setStack('applicationStack', applicationStack);

// ApiStack not needed for this project - we're just creating DynamoDB table with IAM access
// console.log('🛠 Api Stack');
// const apiStack = new ApiStack(feature, `${feature.getFullName('ApiStack')}`, {
//   description: 'Required. Contains APIs for raid-log.',
//   env: {
//     account: deployAccount,
//     region: deployRegion
//   },
//   newFunction: applicationStack.newFunction
// });
// apiStack.addDependency(applicationStack);
// feature.setStack('apiStack', apiStack);

feature.createDeploymentPipeline({
  repositoryName: 'aws-onboarding-workshop',
  computeType: ComputeType.MEDIUM,
  isS3Source: true,
  privileged: true,
  branch: 'release',
  backupRegionDeployment: true,
  deployBuildSpecPath: 'config/deploy-buildspec.yml',
  devBuildSpecPath: 'config/dev-buildspec.yml'
});

feature.synth();
