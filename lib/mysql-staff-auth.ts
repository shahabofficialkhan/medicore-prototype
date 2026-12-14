import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { callRuntimeProcedure } from './mysql-client.ts';
import { verifyPasswordProof } from './mysql-credentials.ts';

export const staffCookie = 'swcare-staff-session';
export type StaffActor = { personCode:string; role:'doctor'|'desk'|'admin'; hospitalCode:string|null; branchCode:string|null };
const digest = (token:string) => createHash('sha256').update(Buffer.from(token,'hex')).digest();
export const staffToken = (request:Request) => request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(staffCookie+'='))?.slice(staffCookie.length+1) ?? null;
export async function staffSession(token:string|null):Promise<StaffActor|null> {
 if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
 for(const role of ['doctor','desk','admin'] as const) {
  const row=(await callRuntimeProcedure(role,'app_staff_get_session',[digest(token)]))[0]?.[0];
  if(row && row.role===role && typeof row.personCode==='string') return {personCode:row.personCode,role,hospitalCode:typeof row.hospitalCode==='string'?row.hospitalCode:null,branchCode:typeof row.branchCode==='string'?row.branchCode:null};
 }
 return null;
}
export async function loginStaff(login:string,password:string) {
 if(!login || login.length>320 || login.trim()!==login || !password || password.length>128) return null;
 for(const role of ['doctor','desk','admin'] as const) {
  const row=(await callRuntimeProcedure(role,'app_staff_lookup_login',[login]))[0]?.[0];
  if(!row || !await verifyPasswordProof(password,row.CREDENTIAL_PROOF)) continue;
  if(row.kind==='doctor' && role!=='doctor' || row.kind==='staff' && role==='doctor') continue;
  const token=randomBytes(32).toString('hex');
  try { await callRuntimeProcedure(role,'app_staff_open_session',[row.ACCOUNT_CODE as string,digest(token),role]); }
  catch { continue; }
  const actor=await staffSession(token);
  if(actor) return {token,actor};
 }
 return null;
}
export async function logoutStaff(token:string|null){if(!token || !/^[a-f0-9]{64}$/.test(token))return; for(const role of ['doctor','desk','admin'] as const) await callRuntimeProcedure(role,'app_staff_revoke_session',[digest(token)]);}
export const staffError=(code:string,status:number)=>Response.json({error:{code,message:code.replaceAll('_',' ')}},{status,headers:{'Cache-Control':'no-store'}});
export async function requireStaff(request:Request,role?:StaffActor['role']){const actor=await staffSession(staffToken(request));return actor && (!role || actor.role===role)?actor:null;}
