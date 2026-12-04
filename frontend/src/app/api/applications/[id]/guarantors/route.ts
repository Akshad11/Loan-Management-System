import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth, writeAuditLog } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth(request, ['edit_application', 'create_application']);
    if (authResult instanceof NextResponse) return authResult;
    const { actorUser } = authResult;

    const { id: applicationId } = await context.params;
    const body = await request.json();

    const created = await prisma.guarantor.create({
      data: {
        id: body.id || undefined,
        applicationId,
        customerId: body.customerId,
        customerNumber: body.customerNumber || '',
        customerName: body.customerName,
        mobile: body.mobile || '',
        relationship: body.relationship || 'GUARANTOR',
        guaranteeType: body.guaranteeType || 'INDIVIDUAL',
        kycStatus: body.kycStatus || 'PENDING_REVIEW',
        netWorthEstimated: body.netWorthEstimated ?? null,
        panMasked: body.panMasked || null,
        notes: body.notes || null,
        addedBy: body.addedBy || actorUser.name,
      },
    });

    await writeAuditLog({
      actorUser,
      entityType: 'APPLICATION',
      entityId: applicationId,
      entityName: created.customerName,
      action: 'ADD_GUARANTOR',
      details: `Added guarantor ${created.customerName} (${created.guaranteeType}) to application ${applicationId}`,
      request,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/applications/[id]/guarantors error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth(request, ['edit_application', 'create_application']);
    if (authResult instanceof NextResponse) return authResult;
    const { actorUser } = authResult;

    const { id: applicationId } = await context.params;
    const { searchParams } = new URL(request.url);
    const guarantorId = searchParams.get('guarantorId');
    if (!guarantorId) {
      return NextResponse.json({ error: 'guarantorId query param is required' }, { status: 400 });
    }

    await prisma.guarantor.deleteMany({
      where: {
        id: guarantorId,
        applicationId,
      },
    });

    await writeAuditLog({
      actorUser,
      entityType: 'APPLICATION',
      entityId: applicationId,
      entityName: guarantorId,
      action: 'REMOVE_GUARANTOR',
      details: `Removed guarantor ${guarantorId} from application ${applicationId}`,
      request,
    });

    return NextResponse.json({ deleted: true, guarantorId });
  } catch (error: any) {
    console.error('DELETE /api/applications/[id]/guarantors error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
