import {requireStaff,staffError} from '../../../../../../lib/mysql-staff-auth.ts';
import {callRuntimeProcedure} from '../../../../../../lib/mysql-client.ts';
export const runtime='nodejs';
export async function POST(request:Request,context:{params:Promise<{reference:string}>}){const actor=await requireStaff(request,'desk');if(!actor)return staffError('FORBIDDEN',403);const {reference}=await context.params;if(!/^[A-Za-z0-9-]{1,64}$/.test(reference))return staffError('INVALID_INPUT',422);try{await callRuntimeProcedure('desk','check_in',[reference,actor.personCode]);return Response.json({reference,outcome:'CONFIRMED',arrivalTime:new Date().toISOString()});}catch{return staffError('CONFLICT',409);}}
