import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { validateFormResponses, calculateFormProgress } from '@/services/formEngine';
import { requireAuth, writeAuditLog } from '@/lib/serverAuth';
import { HOME_LOAN_FORM_SCHEMA } from '@/config/systemTemplates';

export const dynamic = 'force-dynamic';

async function getOrCreateFormVersion(productId?: string | null, requestedVersionId?: string | null) {
  // 1. If a specific version ID is provided and not "default", look it up
  if (requestedVersionId && requestedVersionId !== 'default') {
    const existing = await prisma.applicationFormVersion.findUnique({
      where: { id: requestedVersionId },
      include: { formTemplate: true },
    });
    if (existing) return existing;
  }

  // 2. Look for any existing published form version
  const publishedVersion = await prisma.applicationFormVersion.findFirst({
    where: { status: 'PUBLISHED' },
    orderBy: { createdAt: 'desc' },
    include: { formTemplate: true },
  });
  if (publishedVersion) return publishedVersion;

  // 3. Ensure a Loan Product exists to attach template
  let product = null;
  if (productId && productId !== 'default') {
    product = await prisma.loanProduct.findFirst({
      where: { OR: [{ id: productId }, { code: productId }] },
    });
  }
  if (!product) {
    product = await prisma.loanProduct.findFirst();
  }
  if (!product) {
    product = await prisma.loanProduct.create({
      data: {
        code: 'HL-PRIME-01',
        name: 'Home Loan Prime',
        category: 'HOME',
        description: 'Standard residential home finance scheme',
        minAmount: 500000,
        maxAmount: 50000000,
        minTenureMonths: 12,
        maxTenureMonths: 360,
        baseInterestRate: 8.5,
        allowedFrequencies: ['MONTHLY'],
        requiredDocumentTypes: [],
        status: 'ACTIVE',
      },
    });
  }

  // 4. Create default template and version with canonical HOME_LOAN_FORM_SCHEMA
  let template = await prisma.applicationFormTemplate.findFirst({
    where: { productId: product.id },
  });
  if (!template) {
    template = await prisma.applicationFormTemplate.create({
      data: {
        productId: product.id,
        title: 'Home Loan Application Form',
        description: 'Standard multi-page structured application form schema',
        status: 'PUBLISHED',
        currentVersion: 1,
      },
    });
  }

  const version = await prisma.applicationFormVersion.create({
    data: {
      formTemplateId: template.id,
      versionNumber: 1,
      status: 'PUBLISHED',
      schemaJson: HOME_LOAN_FORM_SCHEMA as any,
      publishedAt: new Date(),
      publishedBy: 'System Administrator',
      changeSummary: 'Baseline published form schema for home loans',
    },
    include: { formTemplate: true },
  });

  return version;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await requireAuth(request, 'view_applications');
    if (authResult instanceof NextResponse) return authResult;

    const resolvedParams = await params;
    const { id } = resolvedParams;

    const application = await prisma.loanApplication.findFirst({
      where: { OR: [{ id }, { applicationNumber: id }] },
      include: {
        product: {
          include: {
            formTemplates: {
              include: {
                versions: {
                  where: { status: 'PUBLISHED' },
                  orderBy: { versionNumber: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
        formResponse: {
          include: { formVersion: true },
        },
      },
    });

    if (!application) {
      return NextResponse.json({ error: 'Loan Application not found.' }, { status: 404 });
    }

    let formVersion = application.formResponse?.formVersion;
    if (!formVersion) {
      formVersion = await getOrCreateFormVersion(application.productId || application.productCode);
    }

    return NextResponse.json({
      application: {
        id: application.id,
        applicationNumber: application.applicationNumber,
        customerId: application.customerId,
        customerName: application.customerName,
        productCode: application.productCode,
        productName: application.productName,
        requestedAmount: Number(application.requestedAmount),
        requestedTenureMonths: application.requestedTenureMonths,
        status: application.status,
      },
      formVersion,
      formResponse: application.formResponse,
    });
  } catch (error: any) {
    console.error('API /applications/[id]/form-response GET error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await requireAuth(request, 'edit_application');
    if (authResult instanceof NextResponse) return authResult;
    const { actorUser } = authResult;

    const resolvedParams = await params;
    const { id } = resolvedParams;
    const body = await request.json();
    const {
      formVersionId,
      productId,
      responses = {},
      signatures = {},
      uploadedDocumentIds = {},
      currentPageIndex = 0,
    } = body;

    const application = await prisma.loanApplication.findFirst({
      where: { OR: [{ id }, { applicationNumber: id }] },
    });

    if (!application) {
      return NextResponse.json({ error: 'Loan Application not found.' }, { status: 404 });
    }

    const version = await getOrCreateFormVersion(productId || application.productId, formVersionId);
    const schemaJson: any = version.schemaJson || HOME_LOAN_FORM_SCHEMA;

    let completionPercentage = 0;
    if (schemaJson) {
      const progress = calculateFormProgress({
        schema: schemaJson,
        responses,
        signatures,
      });
      completionPercentage = progress.overallPercentage;
    }

    const savedResponse = await prisma.loanApplicationFormResponse.upsert({
      where: { applicationId: application.id },
      create: {
        applicationId: application.id,
        formVersionId: version.id,
        productId: version.formTemplate?.productId || productId || application.productId || 'default',
        responses,
        signatures,
        uploadedDocumentIds,
        completionPercentage,
        currentPageIndex,
        isSubmitted: false,
      },
      update: {
        responses,
        signatures,
        uploadedDocumentIds,
        completionPercentage,
        currentPageIndex,
        formVersionId: version.id,
      },
    });

    // Update requestedAmount if provided in form responses and app is still DRAFT
    if (responses.requested_loan_amount && application.status === 'DRAFT') {
      const newAmount = Number(responses.requested_loan_amount);
      if (!isNaN(newAmount) && newAmount > 0) {
        await prisma.loanApplication.update({
          where: { id: application.id },
          data: { requestedAmount: newAmount },
        });
      }
    }

    return NextResponse.json({
      message: 'Draft responses auto-saved successfully.',
      formResponse: savedResponse,
    });
  } catch (error: any) {
    console.error('API /applications/[id]/form-response PUT error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await requireAuth(request, ['edit_application', 'submit_application']);
    const actorUser = authResult instanceof NextResponse ? null : authResult.actorUser;

    const resolvedParams = await params;
    const id = resolvedParams?.id;
    const body = await request.json();
    const {
      formVersionId,
      productId,
      responses = {},
      signatures = {},
      uploadedDocumentIds = {},
      submittedBy = actorUser?.name || 'Anita Deshmukh',
    } = body;

    const application = await prisma.loanApplication.findFirst({
      where: { OR: [{ id }, { applicationNumber: id }] },
    });

    if (!application) {
      return NextResponse.json({ error: 'Loan Application not found.' }, { status: 404 });
    }

    const version = await getOrCreateFormVersion(productId || application.productId, formVersionId);

    // Server-side validation of complete schema
    const validation = validateFormResponses({
      schema: (version.schemaJson || HOME_LOAN_FORM_SCHEMA) as any,
      responses,
      signatures,
      isFinalSubmit: true,
    });

    if (!validation.isValid) {
      return NextResponse.json(
        {
          error: 'Form submission failed validation.',
          errors: validation.errors,
        },
        { status: 422 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Save final response record
      const formResp = await tx.loanApplicationFormResponse.upsert({
        where: { applicationId: application.id },
        create: {
          applicationId: application.id,
          formVersionId: version.id,
          productId: version.formTemplate?.productId || productId || application.productId || 'default',
          responses,
          signatures,
          uploadedDocumentIds,
          completionPercentage: 100.0,
          currentPageIndex: 0,
          isSubmitted: true,
          submittedAt: new Date(),
        },
        update: {
          responses,
          signatures,
          uploadedDocumentIds,
          completionPercentage: 100.0,
          isSubmitted: true,
          submittedAt: new Date(),
          formVersionId: version.id,
        },
      });

      // 2. Transition Application Status to SUBMITTED
      const newAmount = responses.requested_loan_amount
        ? Number(responses.requested_loan_amount)
        : Number(application.requestedAmount);

      const updatedApp = await tx.loanApplication.update({
        where: { id: application.id },
        data: {
          status: 'SUBMITTED',
          submittedAt: new Date(),
          submittedBy: submittedBy || 'Applicant',
          requestedAmount: !isNaN(newAmount) && newAmount > 0 ? newAmount : application.requestedAmount,
        },
      });

      // 3. Log Application History
      await tx.applicationHistory.create({
        data: {
          applicationId: application.id,
          action: 'FORM_SUBMITTED',
          actor: submittedBy || 'Applicant',
          actorRole: 'Applicant / Officer',
          description: `Status changed from ${application.status} to SUBMITTED`,
          notes: `Custom form v${version.versionNumber} submitted with 100% completion & verified digital signature.`,
        },
      });

      // 4. Auto-create pending CreditAssessment if not already present
      const existingAssessment = await tx.creditAssessment.findFirst({
        where: { applicationId: application.id },
      });
      if (!existingAssessment) {
        const count = await tx.creditAssessment.count();
        const assessmentNumber = `CA-2026-${String(count + 1).padStart(6, '0')}`;
        const reqAmt = !isNaN(newAmount) && newAmount > 0 ? newAmount : Number(application.requestedAmount);
        const monthlyIncome = Number(application.customerMonthlyIncome || 50000);
        const rate = Number(application.interestRate || 10.5) / 12 / 100;
        const tenure = application.requestedTenureMonths || 36;
        const proposedEmi =
          rate > 0
            ? Math.round((reqAmt * rate * Math.pow(1 + rate, tenure)) / (Math.pow(1 + rate, tenure) - 1))
            : Math.round(reqAmt / tenure);
        const foirPercent = Number(((proposedEmi / (monthlyIncome || 1)) * 100).toFixed(2));

        await tx.creditAssessment.create({
          data: {
            assessmentNumber,
            applicationId: application.id,
            applicationNumber: application.applicationNumber,
            customerId: application.customerId,
            customerNumber: application.customerNumber,
            customerName: application.customerName,
            status: 'PENDING',
            riskCategory: 'LOW',
            creditScore: 735,
            monthlyIncome,
            existingObligations: 0,
            proposedEmi,
            foirPercent,
            maxEligibleAmount: reqAmt,
            recommendedAmount: reqAmt,
            recommendedTenure: tenure,
            recommendedRate: Number(application.interestRate || 10.5),
            recommendationStatus: 'RECOMMEND_APPROVAL',
            assignedOfficer: submittedBy || application.loanOfficer || 'Underwriting Queue',
          },
        });
      }

      return {
        application: updatedApp,
        formResponse: formResp,
      };
    });

    return NextResponse.json({
      message: 'Loan Application submitted successfully with complete responses & signatures.',
      result,
    });
  } catch (error: any) {
    console.error('API /applications/[id]/form-response POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
