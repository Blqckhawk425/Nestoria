export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantFromBody } from '@/server/http/tenant';
import { addEvidence } from '@/server/maintenance/maintenance.service';

const schema = z.object({
  organizationId: z.string().optional(),
  type: z.enum(['PHOTO', 'VIDEO', 'VOICE', 'DOCUMENT']),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(100),
  sizeBytes: z.number().int().min(1).max(100 * 1024 * 1024),
  storageKey: z.string().trim().min(1).max(500),
});

export async function POST(request: NextRequest, { params }: { params: { maintenanceId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid evidence.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const evidence = await addEvidence(organizationId, params.maintenanceId, userId, {
      type: parsed.data.type as any,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      storageKey: parsed.data.storageKey,
    }, correlationId);
    return success({ evidence }, 201, correlationId);
  });
}
