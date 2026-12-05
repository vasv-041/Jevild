# JEVILD — PRODUCT REQUIREMENTS DOCUMENT

**Version:** 1.0  
**Project:** Jevild  
**Event:** PromptWars x Quad — Fraud Shield  
**Platform:** Web application + Chrome extension

## 1. Product summary

Jevild is a recruitment-fraud prevention and opportunity intelligence platform designed to help students and job seekers evaluate job and internship opportunities.

It identifies suspicious recruitment patterns, explains potential risks, helps users verify available information and provides recommendations before they act.

The platform also supports opportunity discovery, saving and application management.

## 2. Problem statement

Students and job seekers encounter recruitment scams through:

- Job advertisements.
- Internship listings.
- Emails.
- WhatsApp and social media messages.
- Unsolicited recruiter communications.
- Fake company websites.
- Impersonated recruiters.

Common warning signs include upfront registration fees, fake training charges, unrealistic placement promises, urgency and requests for sensitive information.

Users often lack the time or knowledge to independently investigate these opportunities.

## 3. Target users

Primary users:
- College students.
- First-time job seekers.
- Internship applicants.
- Fresh graduates.
- Early-career professionals.

## 4. Product objectives

1. Help users identify suspicious recruitment activity.
2. Reduce the likelihood of users paying fraudulent fees.
3. Help users recognise risky requests for personal information.
4. Explain why an opportunity may be suspicious.
5. Make available verification evidence understandable.
6. Help users organise relevant opportunities and application deadlines.

## 5. Product scope

### In scope

- Recruitment content analysis.
- Job and internship fraud indicators.
- Risk classification.
- Evidence-based reports.
- Manual text and URL submission.
- Scan history.
- User profiles.
- Opportunity saving.
- Current-page Chrome extension analysis.
- Basic application management.

### Out of scope for the hackathon MVP

- Automatic monitoring of private messages.
- Automatic access to WhatsApp or Instagram inboxes.
- Unrestricted browser monitoring.
- LinkedIn scraping.
- Automatic email inbox integration.
- A complete job marketplace.
- Guaranteed company verification.
- Community-wide fraud reporting.
- Subscription and payment systems.

## 6. Functional requirements

### FR-01: User authentication

Users must be able to:
- Register.
- Log in.
- Log out.
- Access their own account data.

Use Firebase Authentication.

### FR-02: User profile

Users can provide:
- Education.
- Skills.
- Experience.
- Preferred industries.
- Preferred roles.
- Location preferences.
- Remote/on-site preference.
- Internship/job preference.

This information supports opportunity relevance matching.

### FR-03: Recruitment content submission

Users can submit:
- Job descriptions.
- Internship descriptions.
- Recruiter messages.
- Email content.
- URLs.
- Supported document or screenshot attachments, if implemented.

The system must validate submissions and clearly explain unsupported input formats.

### FR-04: Fraud analysis

The system analyses submitted content for:
- Payment requests.
- Suspicious promises.
- Urgency and pressure.
- Sensitive-data requests.
- Impersonation indicators.
- Inconsistent company information.
- Suspicious contact details.
- Suspicious URLs.
- Missing recruitment information.

### FR-05: Risk classification

The system returns one of four classifications:

| Classification | Meaning |
|---|---|
| Low Risk | No major indicators detected in the available evidence |
| Medium Risk | Some warning signs require investigation |
| High Risk | Significant indicators suggest potential fraud |
| Unverified | Insufficient evidence to make a meaningful assessment |

Risk classifications are assessments, not guarantees.

### FR-06: Detailed analysis report

Each report includes:
- Opportunity summary.
- Risk classification.
- Detected warning signs.
- Evidence supporting each warning sign.
- Verification checks performed.
- Unverified information.
- Recommended protective action.

### FR-07: Scan history

Users can:
- View previous scans.
- Open individual reports.
- Review previous risk classifications.
- Access their own scan records.

### FR-08: Opportunity management

Users can save opportunities and organise applications.

Application statuses:
- Discovered.
- Interested.
- Applied.
- Assessment.
- Interview.
- Selected.
- Rejected.

### FR-09: Chrome extension

Users can:
- Activate the extension on a webpage.
- Extract relevant visible content.
- Initiate a scan.
- View the assessment.
- Open a detailed report.
- Save an opportunity.

The extension must require an explicit user action.

### FR-10: Analytics

If implemented, analytics can show:
- Number of scans performed.
- Risk classifications across completed scans.
- Saved opportunities.
- Application activity.
- Upcoming deadlines.

Only calculate values from actual stored records.

## 7. Non-functional requirements

### Security
- Secure authentication.
- Backend API validation.
- Firestore security rules.
- Protected API keys.
- User-level data isolation.
- Minimal Chrome permissions.

### Reliability
- Handle API failures.
- Handle malformed input.
- Handle unavailable verification sources.
- Prevent duplicate submissions where appropriate.
- Preserve completed scan results.

### Usability
- Responsive design.
- Clear risk explanations.
- Simple navigation.
- Understandable language.
- Accessible visual indicators.

### Transparency
- Do not invent evidence.
- Show what was checked.
- Show what could not be checked.
- Distinguish suspicious indicators from confirmed fraud.

## 8. Core user journeys

### Journey A: Analyse an internship

1. User logs in.
2. Opens Safety Centre.
3. Pastes internship details.
4. Selects Analyse.
5. Backend processes the content.
6. Gemini returns structured analysis.
7. Backend validates and stores the result.
8. User sees the report and recommended action.

### Journey B: Analyse a webpage

1. User opens a job listing.
2. Activates Jevild extension.
3. Reviews extracted content.
4. Selects Analyse.
5. Extension sends content to the secure backend.
6. User receives the assessment.
7. User opens the full report or saves the opportunity.

### Journey C: Manage an opportunity

1. User saves an opportunity.
2. Opens Saved Opportunities.
3. Adds application status.
4. Records notes or deadlines.
5. Reviews upcoming activity.

## 9. MVP acceptance criteria

The MVP is acceptable when:

- A user can register and log in.
- A user can submit recruitment content.
- A real backend analysis is performed using Gemini.
- The system returns structured risk assessments.
- Reports explain their findings.
- Unknown information is not represented as verified.
- Completed scans are stored.
- Users can view their own scan history.
- The application has functional navigation and usable states.
- The extension can analyse supported current-page content, if included in the final MVP.
- API keys are not exposed.
- Firebase security rules prevent unauthorised access.

## 10. Success criteria

The primary demonstration should prove that Jevild can:

1. Recognise an upfront payment request.
2. Identify suspicious recruitment promises.
3. Explain the evidence behind its assessment.
4. Identify missing verification information.
5. Recommend a protective next step.

Feature quantity is secondary to reliable fraud prevention.

## 11. Product limitations

Jevild is an assistance and risk-awareness tool, not a legal authority or definitive fraud-detection service.

A low-risk result does not guarantee that an opportunity is legitimate. A high-risk result does not independently establish criminal fraud.

Users should independently verify organisations through trusted official channels before making payments or sharing sensitive information.