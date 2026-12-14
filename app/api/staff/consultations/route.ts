import {requireStaff,staffError} from '../../../../lib/mysql-staff-auth.ts';
import {callRuntimeProcedure} from '../../../../lib/mysql-client.ts';
export const runtime='nodejs';
export async function POST(request:Request){const actor=await requireStaff(request,'doctor');if(!actor)return staffError('FORBIDDEN',403);const body=await request.json().catch(()=>null);if(!body||typeof body.visitCode!=='string'||typeof body.reference!=='string'||typeof body.complaint!=='string')return staffError('INVALID_INPUT',422);try{await callRuntimeProcedure('doctor','start_visit',[body.visitCode,body.reference,actor.personCode,body.complaint]);return Response.json({visitCode:body.visitCode,reference:body.reference});}catch{return staffError('CONFLICT',409);}}
