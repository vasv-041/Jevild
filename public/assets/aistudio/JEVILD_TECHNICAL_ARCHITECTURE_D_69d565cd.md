# JEVILD — TECHNICAL ARCHITECTURE DOCUMENT

**Version:** 1.0

## 1. Architecture overview

Jevild uses a modular client-server architecture.

The web application and Chrome extension communicate with a secure backend. The backend handles authentication verification, input validation, Gemini analysis, report processing and Firestore persistence.

The Gemini API must never be called directly from public frontend or extension code.

## 2. High-level architecture

```text
                    USER
                     |
          +----------+----------+
          |                     |
     WEB APPLICATION      CHROME EXTENSION
       React + TS          Manifest V3
          |                     |
          +----------+----------+
                     |
                HTTPS API
                     |
            FIREBASE BACKEND
             Cloud Functions
                     |
       +-------------+-------------+
       |             |             |
   Auth Check    Input Service   AI Service
       |             |             |
       +-------------+-------------+
                     |
             ANALYSIS PIPELINE
                     |
       +-------------+-------------+
       |             |             |
   Content       Fraud         Verification
 Intelligence  Intelligence    Intelligence
       |             |             |
       +-------------+-------------+
                     |
              Risk Assessment
                     |
              Report Builder
                     |
             CLOUD FIRESTORE
                     |
          +----------+----------+
          |                     |
       Scan History       Opportunities
          |
       Applications
```

## 3. Technology choices

| Component | Technology | Responsibility |
|---|---|---|
| Web frontend | React + TypeScript | User interface |
| Styling | Tailwind CSS | Design system |
| Extension | Chrome Manifest V3 | User-triggered webpage analysis |
| Authentication | Firebase Auth | User identity |
| Database | Cloud Firestore | Application data |
| File storage | Firebase Storage | Uploaded files, if supported |
| Backend | Firebase Cloud Functions | Secure business logic |
| AI | Gemini API | Content analysis |
| Hosting | Firebase Hosting / Vercel | Web deployment |

## 4. Suggested repository structure

```text
jevild/
│
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── layouts/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── context/
│   │   │   ├── types/
│   │   │   └── utils/
│   │   └── package.json
│   │
│   └── extension/
│       ├── src/
│       │   ├── popup/
│       │   ├── content/
│       │   ├── background/
│       │   ├── services/
│       │   └── types/
│       ├── manifest.json
│       └── package.json
│
├── functions/
│   └── src/
│       ├── auth/
│       ├── analysis/
│       ├── verification/
│       ├── opportunities/
│       ├── applications/
│       ├── gemini/
│       ├── validation/
│       └── index.ts
│
├── shared/
│   └── types/
│
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── .gitignore
└── README.md
```

This is a proposed structure. Adjust it to the existing repository rather than creating duplicate projects.

## 5. Firestore data model

Use the following collections.

### users

```text
users/{uid}
    displayName
    email
    education
    skills[]
    experience
    preferredRoles[]
    preferredIndustries[]
    locationPreference
    createdAt
    updatedAt
```

### scans

```text
scans/{scanId}
    userId
    inputType
    submittedContent
    sourceUrl
    status
    riskLevel
    summary
    findings[]
    evidence[]
    verificationResults[]
    unknowns[]
    recommendedActions[]
    createdAt
```

### opportunities

```text
opportunities/{opportunityId}
    userId
    title
    company
    roleType
    description
    sourceUrl
    location
    deadline
    createdAt
```

### saved_opportunities

```text
saved_opportunities/{savedId}
    userId
    opportunityId
    scanId
    savedAt
```

### applications

```text
applications/{applicationId}
    userId
    opportunityId
    status
    notes
    deadline
    appliedAt
    updatedAt
```

### notifications

```text
notifications/{notificationId}
    userId
    title
    message
    type
    read
    createdAt
```

**Data model notes:**

- Use server-generated timestamps.
- Store ownership through `userId`.
- Avoid duplicating large documents unnecessarily.
- Use Firestore indexes for actual query patterns.
- Validate all records on the backend.
- Do not assume Firestore automatically enforces relationships between collections.

## 6. Backend API design

Suggested endpoints:

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/analyze` | POST | Analyse submitted recruitment content |
| `/api/scans` | GET | Retrieve user's scan history |
| `/api/scans/:id` | GET | Retrieve one report |
| `/api/opportunities` | POST | Save an opportunity |
| `/api/opportunities` | GET | Retrieve saved opportunities |
| `/api/applications` | POST | Create application record |
| `/api/applications` | GET | Retrieve application records |
| `/api/profile` | GET/PUT | Retrieve or update profile |

These are logical API routes. Implement them using Firebase HTTPS or callable functions as appropriate.

### Authentication

Every protected endpoint must:
1. Receive a Firebase ID token.
2. Verify the token on the backend.
3. Obtain the authenticated UID.
4. Validate the request.
5. Apply ownership checks.
6. Return only authorised data.

Never trust a client-provided `userId` as proof of identity.

## 7. AI analysis architecture

### Input

```json
{
  "inputType": "text",
  "content": "Submitted recruitment content",
  "sourceUrl": null
}
```

### Processing

1. Validate input.
2. Normalise text.
3. Extract recruitment details.
4. Identify suspicious indicators.
5. Perform supported verification checks.
6. Generate structured risk assessment.
7. Validate the AI response.
8. Store the report.
9. Return the report to the client.

### Suggested response schema

```json
{
  "riskLevel": "medium",
  "summary": "Several details require further verification.",
  "findings": [
    {
      "category": "payment_request",
      "severity": "high",
      "description": "The listing requests an upfront registration fee.",
      "evidence": "Exact supporting text from the submitted content."
    }
  ],
  "verificationResults": [],
  "unknowns": [
    "Recruiter identity could not be independently verified."
  ],
  "recommendedActions": [
    "Do not pay before independently verifying the organisation."
  ]
}
```

This is an illustrative schema, not a predetermined analysis result.

Use schema validation before accepting Gemini output. Handle invalid or incomplete responses safely.

## 8. Verification architecture

Keep verification separate from AI-generated interpretation.

Possible checks:
- Official company website availability.
- Domain and URL information from supported services.
- Consistency between the claimed organisation and available official contact details.
- Independent official sources, where accessible.

Every check must record:
- What was checked.
- Source.
- Result.
- Timestamp.
- Limitations.

If no reliable source is available, return an unknown result.

Do not claim that a company is registered, legitimate or verified unless the relevant authoritative evidence was actually obtained.

## 9. Chrome extension architecture

Use Manifest V3.

Recommended permission approach:
- `activeTab`
- `scripting`
- `storage`

Request optional permissions only when a feature genuinely needs them.

### Extension workflow

```text
User opens job listing
        |
User activates extension
        |
Extract visible page content
        |
Show extracted content preview
        |
User selects Analyse
        |
Send content to backend
        |
Receive risk assessment
        |
Display summary
        |
Open report / Save opportunity
```

Do not silently monitor all tabs.

Do not scrape private messages.

Use an authenticated, secure connection between the extension and backend. Design an explicit and safe authentication flow for the extension.

## 10. Security architecture

- Keep secrets in server-side environment configuration.
- Use Firebase Authentication.
- Apply Firestore Security Rules.
- Validate input and enforce size limits.
- Restrict cross-origin access appropriately.
- Rate-limit expensive analysis operations.
- Avoid logging sensitive submitted content unnecessarily.
- Treat webpage text and user submissions as untrusted input.
- Protect against prompt injection contained in submitted recruitment content.
- Do not execute extracted webpage scripts.
- Do not trust AI output without validation.
- Use minimal extension permissions.

## 11. Testing requirements

### Unit tests
- Input validation.
- Risk classification mapping.
- AI response validation.
- Evidence extraction.
- Ownership checks.

### Integration tests
- Authentication.
- Analysis endpoint.
- Gemini integration.
- Firestore persistence.
- Scan retrieval.

### Security tests
- Unauthenticated requests.
- Cross-user data access.
- Malformed input.
- Prompt injection attempts.
- API key exposure.
- Oversized submissions.

### User acceptance tests
- Submit suspicious internship.
- Submit a low-indicator listing.
- Submit vague recruiter message.
- Review report.
- Save opportunity.
- Retrieve previous scan.

## 12. Deployment

1. Configure Firebase project.
2. Enable Authentication.
3. Configure Firestore and security rules.
4. Configure backend environment secrets.
5. Deploy Cloud Functions.
6. Deploy web frontend.
7. Build and load extension in Chrome.
8. Test the deployed end-to-end workflow.
9. Publish the source repository and deployed link for submission.

Do not publish credentials, private keys or `.env` files.