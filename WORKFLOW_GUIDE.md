# Loan Management System — End-to-End Operations Guide

This guide covers the complete step-by-step workflows for **User Creation**, **Loan Application Origination**, **Loan Creation (Underwriting, Sanction & Disbursement)**, **Repayments**, and **Write-Off / Settlement & Closure**.

---

## 1. Creating a User (Staff / Officer)

1. Open **User Directory** (or **Access Management → Users**) from the sidebar.
2. Click **Create New User** (`+ Add User`).
3. Fill in:
   - **Name** and **Email**
   - **Employee ID** and **Branch**
   - **Role** (e.g., Loan Officer, Credit Underwriter, Operations Manager, System Admin)
   - **Initial Password**
4. Submit to create the user. The user can now sign in and be assigned to applications or underwriting tasks.

---

## 2. Creating & Submitting a Loan Application

1. *(If the borrower does not exist yet)* Open **Customers** → **Create Customer**, fill in KYC, contact, and income details, and verify KYC under **KYC Verification**.
2. Open **Loan Applications** from the sidebar and click **Originate Loan Application**.
3. Select the **Customer**, **Loan Product**, **Requested Amount**, **Tenure (Months)**, **Repayment Frequency**, **Purpose**, and **Branch**, then save to create a `DRAFT` application.
4. Click the application to open its full-page workspace and complete the tabs:
   - **Product Application Form:** Fill in the product's custom form fields and digital signature, then click **Submit** (or **Save Draft**).
   - **Parties:** Add any **Co-Applicants** or **Guarantors** if applicable.
   - **Collateral & Security:** *(Shown when the product requires collateral)* Add pledged asset(s) and complete legal/technical verification.
   - **Documents:** Click **Upload File** (or **Link KYC Vault**) next to each missing mandatory document and click **Verify**.
5. Click **Validate & Submit** to move the application from `DRAFT` to `SUBMITTED`. This automatically queues it for **Credit Assessment**.

---

## 3. Credit Underwriting, Sanction & Loan Creation (Disbursement)

1. **Credit Underwriting:**
   - Open the application's **Credit Workbench** tab (or open **Credit Assessment** from the sidebar).
   - Review the **Checklist**, **Credit Bureau**, **Deviations**, and **Pre-Disbursement Gates**.
   - Click **Make Credit Decision** and choose **Approve** or **Approve with Conditions**.
   - *(Note: Under Maker-Checker policy, a different user from the application originator must sign off on the approval decision unless using System Admin.)*
   - Status transitions to `APPROVED`.
2. **Sanctions:**
   - Open **Sanctions & Underwriting** from the sidebar.
   - **Issue Sanction Letter** for the approved application and record **Borrower Acceptance**.
   - Status transitions to `SANCTIONED`.
3. **Disbursement & Active Loan Creation:**
   - Open **Disbursement Management** from the sidebar.
   - Confirm all **Pre-Disbursement Gates** pass (`isEligible: true`), then initiate and execute the **Disbursement** (NEFT / RTGS / IMPS).
   - Status transitions to `DISBURSED`, and the active **Loan Account** and **Repayment Schedule (EMIs)** are automatically created under **Active Loans & Portfolios**.

---

## 4. Repayment Process

1. Open **Repayments & Dues** from the sidebar (or open the loan in **Active Loans & Portfolios** → **Repayments**).
2. Click **Record Payment / Receipt**:
   - Select the **Loan Account**.
   - Enter **Amount**, **Payment Mode** (UPI / NEFT / IMPS / Cash / Cheque / NACH), **Payment Date**, and **Reference / UTR**.
3. **Verify & Post** the repayment:
   - Posting allocates the payment across **Penalties/Charges → Interest → Principal**, updates EMI schedule statuses (`PAID` / `PARTIALLY_PAID`), reduces the outstanding balance, and posts the double-entry accounting journal.
   - From the same view, you can view/download the **Payment Receipt** or **Reverse** a posted payment if needed.
   - *(Note: Loans with an active **Foreclosure Request** block normal repayment collection until settled or cancelled.)*

---

## 5. Write-Off / Settlement & Closure (NOC) Process

Write-offs and concessions are processed through **Settlement & NOC**:

1. Open **Settlement & NOC** from the sidebar (or initiate **Request Foreclosure / Settlement** from the **Loan Workspace**).
2. **Propose Settlement / Write-Off:**
   - Select the active loan and click **Propose Settlement**.
   - Enter the **Proposed Settlement Amount**. The system calculates the **Fee/Penalty Concession**, **Interest Concession**, **Principal Concession**, and **Total Write-Off / Concession**.
   - Enter the mandatory **Hardship Details & Recommendation Reason** and submit.
3. **Committee Review & Approval:**
   - An authorized approver reviews the proposal and clicks **Approve Settlement** (or **Reject**).
4. **Collect Settlement & Close Loan:**
   - Record/confirm receipt of the approved settlement payment.
   - Click **Reconcile & Close** once the reconciled balance reaches `₹0.00` (with the approved write-off/concession applied).
5. **Issue NOC:**
   - In the **NOC** section, generate and **Issue NOC** (No Objection Certificate) for the closed loan account.
