import type { DiscoverOpportunityTemplate, UserProfileRecord } from '../types/jevild';

export interface HackathonScenario {
  id: 'A' | 'B' | 'C';
  label: string;
  subtitle: string;
  inputType: 'text';
  sourceUrl: string;
  content: string;
  expectedFocus: string;
}

export const HACKATHON_SCENARIOS: HackathonScenario[] = [
  {
    id: 'A',
    label: 'Scenario A — Suspicious Internship',
    subtitle: 'Upfront ₹999 fee & guaranteed placement test input',
    inputType: 'text',
    sourceUrl: '',
    expectedFocus:
      'Flags upfront payment demand, unrealistic salary guarantee, urgency pressure, and webmail contact.',
    content: `URGENT HIRING: Cloud & AI Summer Internship 2026 — ApexFuture Tech Solutions

Congratulations! Your profile has been shortlisted for our remote Cloud & AI Internship Program.
- Stipend: ₹25,000/month during training
- Guaranteed Placement: 100% job guarantee with a minimum ₹12 LPA CTC package upon completing the 4-week module!
- Seat Confirmation: Candidates must pay a refundable ₹999 registration and certification kit fee via UPI within the next 12 hours to lock their offer letter.
- Required Documents: Reply immediately with your Aadhaar scan, PAN copy, and bank passbook front page.

Contact Recruiter: Rahul Sharma (hr.apexfuture.careers@gmail.com)`,
  },
  {
    id: 'B',
    label: 'Scenario B — Legitimate-Looking Opportunity',
    subtitle: 'Consistent details, zero fees, explicit verification limits',
    inputType: 'text',
    sourceUrl: 'https://example.org',
    expectedFocus:
      'Highlights absence of payment/sensitive-data red flags while explicitly stating unverified claims without guaranteeing safety.',
    content: `Role: Software Engineering Intern (Frontend & TypeScript)
Company: Northstar Telemetry Systems Pvt. Ltd.
Location: Bengaluru, Karnataka (Hybrid — 3 days on-site)
Duration: 6 Months (Jan 2027 – Jun 2027)
Stipend: ₹30,000/month

About the Role:
Join our web platform engineering group to build accessible analytics dashboards using React 19, TypeScript, and REST APIs. You will pair with a senior engineer and contribute to automated component testing.

Requirements:
- Final-year B.E./B.Tech or equivalent CS student
- Proficiency in TypeScript, React, Git, and HTTP fundamentals

Selection Process:
1. Online resume screening
2. 45-minute technical coding interview
3. System design & team culture discussion
Note: Northstar Telemetry Systems never charges candidates any registration, training, or assessment fees.
Apply via official careers page or contact university-hiring@northstartelemetry.example before 2026-12-28.`,
  },
  {
    id: 'C',
    label: 'Scenario C — Vague Recruitment Message',
    subtitle: 'Unknown recruiter, missing company & role specifics',
    inputType: 'text',
    sourceUrl: '',
    expectedFocus:
      'Flags missing company identity, vague compensation/responsibilities, and advises verification before sharing personal details.',
    content: `Hello! We found your profile online and want to offer you an immediate part-time / work-from-home opportunity. Weekly payouts between ₹8,000 and ₹18,000 depending on simple daily tasks. No experience required! Message back quickly with your WhatsApp number, current location, and age so our HR coordinator can send onboarding instructions today.`,
  },
];

export const DISCOVER_OPPORTUNITIES: DiscoverOpportunityTemplate[] = [
  {
    id: 'disc-01',
    title: 'Software Engineer Intern — Security & Trust',
    company: 'Cloudflare Careers',
    roleType: 'internship',
    workMode: 'hybrid',
    location: 'Bengaluru, India',
    stipendOrSalary: 'Competitive Monthly Stipend',
    industry: 'Cybersecurity & Cloud',
    skills: ['TypeScript', 'React', 'Go', 'Python', 'Network Security'],
    portalUrl: 'https://www.cloudflare.com/careers/',
    description:
      'Official university internship track listed on Cloudflare’s public careers portal. Involves building abuse-mitigation tooling and edge telemetry interfaces with standard technical interviews and zero candidate fees.',
    verificationNote: 'Public official careers domain (cloudflare.com). Always apply directly on the official portal.',
  },
  {
    id: 'disc-02',
    title: 'Frontend Developer Intern',
    company: 'Razorpay Careers',
    roleType: 'internship',
    workMode: 'onsite',
    location: 'Bengaluru, India',
    stipendOrSalary: 'Paid Internship',
    industry: 'Fintech',
    skills: ['React', 'TypeScript', 'JavaScript', 'CSS', 'REST APIs'],
    portalUrl: 'https://razorpay.com/jobs/',
    description:
      'Work with the merchant dashboard engineering team on accessible checkout and fraud-monitoring components. Official applications are accepted strictly through Razorpay’s careers portal.',
    verificationNote: 'Official corporate portal (razorpay.com). Never pay third-party agencies claiming paid referrals.',
  },
  {
    id: 'disc-03',
    title: 'STEP / Software Engineering Intern',
    company: 'Google Careers',
    roleType: 'internship',
    workMode: 'hybrid',
    location: 'Hyderabad / Bengaluru, India',
    stipendOrSalary: 'Competitive Internship Stipend',
    industry: 'Software & AI',
    skills: ['Python', 'C++', 'Java', 'Data Structures', 'Algorithms'],
    portalUrl: 'https://www.google.com/about/careers/applications/',
    description:
      'University engineering internship focused on core product development, distributed systems, and applied machine learning. Applications open through Google’s official careers portal.',
    verificationNote: 'Official portal (google.com). Google never requests application or training deposits.',
  },
  {
    id: 'disc-04',
    title: 'Data Science & ML Analyst Intern',
    company: 'Postman Careers',
    roleType: 'internship',
    workMode: 'remote',
    location: 'Remote (India)',
    stipendOrSalary: 'Paid Internship',
    industry: 'Developer Tools',
    skills: ['Python', 'SQL', 'Machine Learning', 'Data Analysis', 'Statistics'],
    portalUrl: 'https://www.postman.com/company/careers/',
    description:
      'Collaborate with product analytics engineers on API usage telemetry, anomaly detection, and developer funnel insights. Remote-friendly across India.',
    verificationNote: 'Official corporate portal (postman.com). Verify recruiter emails end in @postman.com.',
  },
  {
    id: 'disc-05',
    title: 'Associate Product & QA Engineer',
    company: 'Zoho Careers',
    roleType: 'full_time',
    workMode: 'onsite',
    location: 'Chennai / Tenkasi, India',
    stipendOrSalary: 'Full-Time Entry Compensation',
    industry: 'Enterprise SaaS',
    skills: ['Java', 'JavaScript', 'Testing', 'Web Development', 'SQL'],
    portalUrl: 'https://www.zoho.com/careers/',
    description:
      'Entry-level engineering and quality assurance role for fresh graduates. Hiring is conducted directly through Zoho’s official recruitment portal and campus drives.',
    verificationNote: 'Official portal (zoho.com). Zoho explicitly warns against fraudulent fee-based offers.',
  },
  {
    id: 'disc-06',
    title: 'Junior Cybersecurity Analyst',
    company: 'Microsoft Careers',
    roleType: 'full_time',
    workMode: 'hybrid',
    location: 'Hyderabad, India',
    stipendOrSalary: 'Full-Time Entry Compensation',
    industry: 'Cybersecurity & Cloud',
    skills: ['Cybersecurity', 'Python', 'Cloud Security', 'SIEM', 'Linux'],
    portalUrl: 'https://careers.microsoft.com/',
    description:
      'Early-career threat intelligence and security operations role supporting enterprise cloud monitoring and incident triage.',
    verificationNote: 'Official corporate portal (careers.microsoft.com).',
  },
];

export function computeProfileRelevance(
  opp: DiscoverOpportunityTemplate,
  profile: UserProfileRecord | null,
): { score: number; reasons: string[] } {
  if (!profile) {
    return { score: 0, reasons: [] };
  }

  let score = 0;
  const reasons: string[] = [];

  const userSkills = new Set(profile.skills.map((s) => s.toLowerCase()));
  const matchedSkills = opp.skills.filter((s) => userSkills.has(s.toLowerCase()));
  if (matchedSkills.length > 0) {
    score += matchedSkills.length * 20;
    reasons.push(`Matches skills: ${matchedSkills.slice(0, 3).join(', ')}`);
  }

  const roleMatches = profile.preferredRoles.some((r) =>
    opp.title.toLowerCase().includes(r.toLowerCase()),
  );
  if (roleMatches) {
    score += 25;
    reasons.push('Matches preferred role');
  }

  const industryMatches = profile.preferredIndustries.some((ind) =>
    opp.industry.toLowerCase().includes(ind.toLowerCase()),
  );
  if (industryMatches) {
    score += 15;
    reasons.push(`Matches industry: ${opp.industry}`);
  }

  if (
    profile.workModePreference !== 'any' &&
    opp.workMode === profile.workModePreference
  ) {
    score += 15;
    reasons.push(`Matches ${opp.workMode} preference`);
  }

  if (
    profile.opportunityTypePreference !== 'both' &&
    opp.roleType === profile.opportunityTypePreference
  ) {
    score += 15;
    reasons.push(
      profile.opportunityTypePreference === 'internship'
        ? 'Matches internship preference'
        : 'Matches full-time preference',
    );
  }

  if (
    profile.locationPreference &&
    opp.location.toLowerCase().includes(profile.locationPreference.toLowerCase())
  ) {
    score += 15;
    reasons.push(`Matches location: ${profile.locationPreference}`);
  }

  return { score: Math.min(score, 100), reasons };
}
