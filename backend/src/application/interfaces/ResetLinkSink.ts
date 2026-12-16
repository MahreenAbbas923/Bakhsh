export interface ResetLinkSink { deliver(userEmail:string, token:string):Promise<void>; }
