import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth, writeAuditLog } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth(request, ['view_applications', 'view_application_documents']);
    if (authResult instanceof NextResponse) return authResult;

    const { id } = await params;
    const app = await prisma.loanApplication.findFirst({
      where: { OR: [{ id }, { applicationNumber: id }] },
      select: { id: true, applicationNumber: true },
    });

    if (!app) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const docs = await prisma.applicationDocument.findMany({
      where: { applicationId: app.id },
      orderBy: { uploadedAt: 'desc' },
    });

    return NextResponse.json(docs);
  } catch (error: any) {
    console.error('API /applications/[id]/documents GET error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth(request, ['upload_application_documents', 'manage_applications']);
    if (authResult instanceof NextResponse) return authResult;
    const { actorUser } = authResult;

    const { id } = await params;
    const body = await request.json();

    const app = await prisma.loanApplication.findFirst({
      where: { OR: [{ id }, { applicationNumber: id }] },
    });

    if (!app) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    if (!body.documentType) {
      return NextResponse.json({ error: 'documentType is required' }, { status: 400 });
    }

    if (!body.fileName) {
      return NextResponse.json({ error: 'File must be selected before uploading' }, { status: 400 });
    }

    const actor = actorUser.name || body.uploadedBy || 'Loan Officer';

    // Find if a document slot already exists for this documentType on this application
    let existingDoc = await prisma.applicationDocument.findFirst({
      where: {
        applicationId: app.id,
        documentType: body.documentType,
      },
    });

    let savedDoc;
    if (existingDoc) {
      savedDoc = await prisma.applicationDocument.update({
        where: { id: existingDoc.id },
        data: {
          fileName: body.fileName,
          fileFormat: body.fileFormat || 'PDF',
          fileSizeKb: Number(body.fileSizeKb) || 0,
          fileUrl: body.fileUrl !== undefined ? body.fileUrl : (existingDoc as any).fileUrl,
          status: 'UNDER_REVIEW',
          uploadedAt: new Date(),
          uploadedBy: actor,
          notes: body.notes || existingDoc.notes,
          rejectionReason: null,
          source: body.source || 'APPLICATION_UPLOAD',
          documentVaultId: body.documentVaultId || existingDoc.documentVaultId,
        },
      });
    } else {
      savedDoc = await prisma.applicationDocument.create({
        data: {
          applicationId: app.id,
          documentType: body.documentType,
          documentTitle: body.documentTitle || body.documentType,
          fileName: body.fileName,
          fileFormat: body.fileFormat || 'PDF',
          fileSizeKb: Number(body.fileSizeKb) || 0,
          fileUrl: body.fileUrl || null,
          status: 'UNDER_REVIEW',
          isMandatory: body.isMandatory !== undefined ? Boolean(body.isMandatory) : true,
          uploadedAt: new Date(),
          uploadedBy: actor,
          notes: body.notes || null,
          source: body.source || 'APPLICATION_UPLOAD',
          documentVaultId: body.documentVaultId || null,
        },
      });
    }

    // Log in application history
    await prisma.applicationHistory.create({
      data: {
        applicationId: app.id,
        eventType: 'DOCUMENT_UPLOADED',
        actor,
        actorRole: actorUser.roleName || 'Loan Officer',
        description: `Uploaded document: "${savedDoc.documentTitle}" (${savedDoc.fileName}).`,
      },
    });

    await writeAuditLog({
      actorUser,
      entityType: 'APPLICATION',
      entityId: app.id,
      entityName: app.applicationNumber,
      action: 'DOCUMENT_UPLOAD',
      details: `Uploaded document "${savedDoc.documentTitle}" (${savedDoc.fileName}) for application ${app.applicationNumber}`,
      request,
    });

    return NextResponse.json(savedDoc, { status: 201 });
  } catch (error: any) {
    console.error('API /applications/[id]/documents POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth(request, ['upload_application_documents', 'manage_applications']);
    if (authResult instanceof NextResponse) return authResult;
    const { actorUser } = authResult;

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const docId = searchParams.get('docId');

    if (!docId) {
      return NextResponse.json({ error: 'docId query param is required' }, { status: 400 });
    }

    const app = await prisma.loanApplication.findFirst({
      where: { OR: [{ id }, { applicationNumber: id }] },
    });

    if (!app) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const updated = await prisma.applicationDocument.update({
      where: { id: docId },
      data: {
        fileName: null,
        fileSizeKb: 0,
        status: 'REQUIRED',
        uploadedAt: null,
        uploadedBy: null,
        rejectionReason: null,
      },
    });

    await writeAuditLog({
      actorUser,
      entityType: 'APPLICATION',
      entityId: app.id,
      entityName: app.applicationNumber,
      action: 'DOCUMENT_REMOVED',
      details: `Removed document "${updated.documentTitle}" from application ${app.applicationNumber}`,
      request,
    });

    return NextResponse.json({ success: true, document: updated });
  } catch (error: any) {
    console.error('API /applications/[id]/documents DELETE error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
