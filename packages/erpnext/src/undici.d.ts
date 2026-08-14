declare module "node:undici" {
  export class Agent {
    constructor(options?: { connect?: { rejectUnauthorized?: boolean } });
  }
}
