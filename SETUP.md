# RowanSe7en — contribution-square profile

This repository generates a dark, pixel-inspired GitHub profile README.
The cards are SVG files, so GitHub can display them without running JavaScript
inside the README.

## 1. Put this project in your profile repository

Create a **public repository named exactly `RowanSe7en`** (the repository
name must match your GitHub username), then copy these files into it.

If the repository already exists, clone it and copy these files into the
repository root instead.

## 2. Generate the cards locally

Requirements: Node.js 22+, npm, and Git.

```bash
npm install
npm run generate
```

The generator reads `config.json`, fetches public GitHub information, and
writes the SVG cards into `assets/generated/`.

## 3. Enable the full contribution calendar

Create a GitHub personal access token with permission to read your account's
user data. Add it to the profile repository as an Actions secret:

- Repository → Settings → Secrets and variables → Actions
- New repository secret
- Name: `PROFILE_TOKEN`
- Value: your token

The workflow passes this token as `GH_TOKEN`. Do not put the token in
`config.json`, README.md, or commit it to Git.

Without this token, public repository data and basic stats can still be
generated, but the full contribution calendar may be unavailable.

## 4. Enable daily updates

The included workflow runs daily and can also be started manually:

- Repository → Actions
- Select **Update contribution-square profile**
- Select **Run workflow**

Make sure Actions are enabled and the workflow has permission to write
contents. The workflow commits changed SVG cards back to the repository.

## 5. Customize

Edit `config.json`:

- `displayName`, `tagline`, `location`, and `bio`
- `stack` for the technologies shown
- `featuredRepos` for up to four repository names

If `featuredRepos` is empty, the generator automatically selects up to four
public repositories, prioritizing stars and then recent activity.

## Notes and limitations

- GitHub README pages do not execute JavaScript. The generator runs on your
  computer or in GitHub Actions; the README only embeds its generated SVGs.
- SVG animation support can vary across GitHub's rendering and caching
  behavior. The cards remain readable if animation is stripped or paused.
- The language card is calculated from language bytes across your public
  repositories, not from an account-wide private-code breakdown.
- The contribution streak displayed here is calculated from the contribution
  days returned by GitHub's calendar. The longest run is shown; it is not a
  third-party streak service's exact metric.
- The statistics are based on the data the GitHub API exposes. The commit
  count is the current year's contribution count when GraphQL is available,
  not a lifetime commit total.


## Profile details already carried over

The configuration is pre-filled with the profile details from your existing
README: Bilal Rouane, 1337 / 42 Network, your current bio, technology stack,
LinkedIn URL, Gmail address, and the Flexinette 1337 badge. The GitHub username
remains `RowanSe7en`.

The profile's generated SVG cards replace the typing banner, skill bars,
third-party GitHub statistics images, and profile-summary card. The 1337
Flexinette badge is retained as a separate linked image because it is an
external 42-school metric.
