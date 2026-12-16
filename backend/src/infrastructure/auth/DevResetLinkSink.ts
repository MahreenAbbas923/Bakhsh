import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {ResetLinkSink} from '../../application/interfaces/ResetLinkSink.js';

export class DevResetLinkSink implements ResetLinkSink {
  constructor(private readonly frontendUrl:string){}
  async deliver(email:string,token:string){
    const directory=resolve(process.cwd(),'.local');
    await mkdir(directory,{recursive:true,mode:0o700});
    // Development only, local-only, gitignored. Never send this link in a public API response.
    const link=`${this.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    await writeFile(resolve(directory,'password-reset-link.json'),JSON.stringify({email,url:link,expiresInMinutes:15},null,2),{mode:0o600});
  }
}
export class DisabledResetLinkSink implements ResetLinkSink {
  async deliver(_email:string,_token:string):Promise<void>{ /* No production email delivery configured. */ }
}
