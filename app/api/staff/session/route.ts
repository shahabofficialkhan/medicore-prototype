import {requireStaff,staffError} from '../../../../lib/mysql-staff-auth.ts';
export const runtime='nodejs';
export async function GET(request:Request){const actor=await requireStaff(request);return actor?Response.json(actor,{headers:{'Cache-Control':'no-store'}}):staffError('UNAUTHORIZED',401);}
