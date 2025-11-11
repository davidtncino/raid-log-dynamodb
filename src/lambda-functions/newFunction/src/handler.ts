import { ALambdaHandler } from '@ncino/aws-sdk';
import { Context } from 'aws-lambda';

export class Handler extends ALambdaHandler {
  public async main(event: any, context: Context): Promise<any> {
    try {
      this.log(event);
    } catch (error: any) {
      this.throwHttpError(error, 500);
    }

    return 'Success';
  }
}

export const handler = new Handler();
//Add your input parameters, if any
handler.inputSchema = [];
export const main = handler.execute.bind(handler);
