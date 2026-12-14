import {requireStaff,staffError} from '../../../../../../lib/mysql-staff-auth.ts';
import {callRuntimeProcedure} from '../../../../../../lib/mysql-client.ts';
export const runtime='nodejs';
export async function POST(request:Request,context:{params:Promise<{visitCode:string}>}){const actor=await requireStaff(request,'doctor');if(!actor)return staffError('FORBIDDEN',403);const body=await request.json().catch(()=>null);if(typeof body?.plan!=='string')return staffError('INVALID_INPUT',422);const {visitCode}=await context.params;try{await callRuntimeProcedure('doctor','complete_visit',[visitCode,actor.personCode,body.plan]);return Response.json({visitCode,outcome:'COMPLETED',releaseState:'PRIVATE'});}catch{return staffError('CONFLICT',409);}}
