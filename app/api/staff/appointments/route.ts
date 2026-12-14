import {requireStaff,staffError} from '../../../../lib/mysql-staff-auth.ts';
import {callRuntimeProcedure} from '../../../../lib/mysql-client.ts';
export const runtime='nodejs';
export async function GET(request:Request){const actor=await requireStaff(request);if(!actor)return staffError('UNAUTHORIZED',401);
 const url=new URL(request.url),date=url.searchParams.get('date'),branch=url.searchParams.get('branch');
 if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return staffError('INVALID_INPUT',422);
 if(actor.role!=='doctor' && (!branch||branch!==actor.branchCode && actor.role!=='admin'))return staffError('FORBIDDEN',403);
 const start=new Date(date+'T00:00:00+05:00');if(Number.isNaN(start.getTime()))return staffError('INVALID_INPUT',422);
 const lo=start.toISOString().slice(0,19).replace('T',' '),hi=new Date(start.getTime()+86400000).toISOString().slice(0,19).replace('T',' ');
 const rows=await callRuntimeProcedure(actor.role,'app_staff_queue',[actor.role,actor.personCode,branch,lo,hi]);return Response.json({appointments:rows[0]??[]},{headers:{'Cache-Control':'no-store'}});
}
