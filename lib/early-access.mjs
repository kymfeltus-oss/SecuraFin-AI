const PLAN_VALUES = new Set(['developer','pro','business','founding','unsure']);
const TOOL_VALUES = new Set(['codex','claude-code','cursor','copilot','other']);

function clean(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

export function validateEarlyAccess(input) {
  const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const name = clean(body.name, 120);
  const email = clean(body.email, 254).toLowerCase();
  const company = clean(body.company, 160);
  const role = clean(body.role, 120);
  const plan = clean(body.plan, 40).toLowerCase() || 'unsure';
  const projectSummary = clean(body.project_summary, 3000);
  const repoUrl = clean(body.repo_url, 500);
  const website = clean(body.website, 300); // honeypot; legitimate users never fill it
  const aiTools = Array.isArray(body.ai_tools)
    ? [...new Set(body.ai_tools.map(v => clean(v, 40).toLowerCase()).filter(v => TOOL_VALUES.has(v)))].slice(0, 6)
    : [];

  if (website) return {honeypot: true};
  if (name.length < 2) throw new Error('Please enter your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
  if (!PLAN_VALUES.has(plan)) throw new Error('Please choose a valid plan.');
  if (projectSummary.length < 10) throw new Error('Please tell us a little about what you are building.');
  if (repoUrl && !/^https?:\/\//i.test(repoUrl)) throw new Error('Repository URL must start with http:// or https://.');

  return {
    honeypot: false,
    name,
    email,
    company: company || null,
    role: role || null,
    plan,
    ai_tools: aiTools,
    project_summary: projectSummary,
    repo_url: repoUrl || null
  };
}

export const earlyAccessPlans = ['developer','pro','business','founding','unsure'];
