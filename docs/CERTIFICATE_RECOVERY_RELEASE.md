# Certificate Recovery v1 — release gates

Prepared 20 December 2026. Source-only feature branch. NOT live.

## Verified production sources

- Original registration sheet: Form Responses 1; registered email column L, registration ID M, verification N, certificate PDF link O. The header row was read and verified.
- Original certificate Drive folder: existing PDF files named with the donor name and original registration number. Do not regenerate or change sharing settings.
- Live Worker: mamta-donor-desk-launch-new; has currentUser, SOCIAL_BRIDGE_URL and MC_DESK_SHARED_SECRET. Existing Print Studio has its own certificate download, but the notification relay does not establish support for attaching original PDFs.
- Legacy registration source: use CERT_LEGACY_REG_ID only if verified as authoritative. The application fails closed on duplicate registration IDs or mismatched PDFs.

## Install

1. Preserve the current production Worker version, all module source, bindings, routes, settings and deployment metadata. Do not deploy the repository's old bundled Worker over current production. Append only cloudflare/certificate-recovery-v1-addon.mjs to the current main Worker bundle, before/after export as syntax requires. Stage first; preserve every other module and binding.
2. In the existing owner-authorized Google Apps Script project, back up the current code. Add apps-script/MamtaCertificateRecovery.gs as an independent script file.
3. In the existing single doPost dispatcher after authenticated payload parsing, add a narrowly-scoped route before fallback:
   if (payload && ['desk_cert_recovery_health','desk_cert_recovery_search','desk_cert_recovery_pdf','desk_cert_recovery_send','desk_cert_recovery_history'].includes(payload.action)) return mcCertificateRecoveryPost_(payload);
   Keep every other handler and trigger unchanged. Verify the shared secret already matches (never expose or copy it into source). Deploy a new Apps Script version retaining the URL/access policy. Do not enable sending yet.
4. Test authenticated search and original PDF preview/download against a controlled test certificate, not a random donor. Check unauthorized/staff/cross-origin attempts fail and existing registration, verification, certificate generation, tracking, courier, and payments still work. Validate existing and legacy headers and folder/file name checks. If historical PDFs are stored elsewhere, explicitly configure a verified source; do not loosen identity checks.
5. Authorize DriveApp and MailApp in the owner project if needed. After a controlled authorized email test is agreed, activate MC_CERT_RECOVERY_ENABLED=YES, test PDF attachment to the registered test mailbox, validate ledger acceptance and verify Gmail Sent. Never label MailApp acceptance as delivered. Test timeout and repeated request idempotency and check ledger independently.
6. Deploy staged Worker addon to production only after tests, then verify modern Certificates and classic home link. Roll back by restoring the previous Worker version and disabling recovery email property; retain history. No registration or certificate generator data is modified.
7. RESERVE/UNKNOWN records block re-sends; reconcile with Gmail Sent first. The ledger is a separate private hidden tab; there is no automatic send or retry.
8. Current design caps PDFs at 5 MiB and reserves ten daily MailApp recipients for other flows. Records must be uniquely verified, have an original registration-bound Drive PDF in the verified certificate folder, and match the latest registered email. If PDF missing or duplicate, resolve source manually.

## Validation

11 mock checks passed: Indian mobile normalization, Drive URL allowlist, email case normalization, duplicate rejection, no suffix-only phone lookup, rejection of unverified records, unauthenticated denial, staff denial, cross-origin denial and unchanged unrelated request routing. Both addon source files parsed. No live Apps Script changes or real donor email tests were performed. Admin feature release remains blocked until owner-authorized Apps Script is accessible and end-to-end tests pass.
