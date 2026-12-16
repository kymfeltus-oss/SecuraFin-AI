import {db} from '../../../lib/db.mjs';
import {validateEarlyAccess} from '../../../lib/early-access.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export async function POST(req) {
  try {
    const raw = await req.text();
    if (Buffer.byteLength(raw, 'utf8') > 20_000) return json({ok:false,error:'Request is too large.'}, 413);

    let parsed;
    try { parsed = JSON.parse(raw || '{}'); }
    catch { return json({ok:false,error:'Invalid JSON.'}, 400); }

    const lead = validateEarlyAccess(parsed);
    if (lead.honeypot) return json({ok:true,received:true});

    // Keep the public runtime role insert-only. Do not use RETURNING here:
    // PostgreSQL requires SELECT privilege on columns referenced by RETURNING.
    const result = await db().query(
      `INSERT INTO sf_launch.early_access_leads
        (name,email,company,role,desired_plan,ai_tools,project_summary,repo_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT DO NOTHING`,
      [lead.name,lead.email,lead.company,lead.role,lead.plan,lead.ai_tools,lead.project_summary,lead.repo_url]
    );

    return json({
      ok: true,
      received: true,
      duplicate: result.rowCount === 0
    }, 201);
  } catch (error) {
    if (error?.message && !error?.code) return json({ok:false,error:error.message}, 400);
    console.error('early-access submission failed', error?.code ?? 'unknown');
    return json({ok:false,error:'We could not save your request. Please try again.'}, 500);
  }
}
