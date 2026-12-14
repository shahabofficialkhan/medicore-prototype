import {logoutStaff,staffCookie,staffToken} from '../../../../lib/mysql-staff-auth.ts';
export const runtime='nodejs';
export async function POST(request:Request){await logoutStaff(staffToken(request));return Response.json({ok:true},{headers:{'Set-Cookie':`${staffCookie}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,'Cache-Control':'no-store'}});}
