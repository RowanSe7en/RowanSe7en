const API = "https://api.github.com";
const token = () => process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";

function headers() {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "profile-readme-generator",
    ...(token() ? { Authorization: `Bearer ${token()}` } : {})
  };
}

export const hasToken = () => Boolean(token());

export async function rest(endpoint) {
  const response = await fetch(`${API}${endpoint}`, { headers: headers() });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${endpoint}`);
  return response.json();
}

async function graphql(query, variables) {
  if (!token()) throw new Error("no GH_TOKEN or GITHUB_TOKEN set");
  const response = await fetch(`${API}/graphql`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables })
  });
  if (!response.ok) throw new Error(`GraphQL HTTP ${response.status}`);
  const data = await response.json();
  if (data.errors?.length) throw new Error(`GraphQL: ${data.errors.map((e) => e.message).join("; ")}`);
  return data.data;
}

const PINNED = `query($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes { ... on Repository {
        name description url stargazerCount
        primaryLanguage { name }
        repositoryTopics(first: 10) { nodes { topic { name } } }
      } }
    }
  }
}`;

const CALENDAR = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { contributionCount date } }
      }
    }
  }
}`;

export async function pinnedRepos(login) {
  const data = await graphql(PINNED, { login });
  return data.user.pinnedItems.nodes.filter((r) => r?.name).map((r) => ({
    name: r.name,
    description: r.description ?? "",
    url: r.url,
    stars: r.stargazerCount ?? 0,
    language: r.primaryLanguage?.name ?? "",
    topics: r.repositoryTopics?.nodes?.map((node) => node.topic.name) ?? []
  }));
}

export async function namedRepo(login, name) {
  const r = await rest(`/repos/${encodeURIComponent(login)}/${encodeURIComponent(name)}`);
  return {
    name: r.name,
    description: r.description ?? "",
    url: r.html_url,
    stars: r.stargazers_count ?? 0,
    language: r.language ?? "",
    topics: r.topics ?? []
  };
}

export async function contributionDays(login) {
  const data = await graphql(CALENDAR, { login });
  return data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays);
}
