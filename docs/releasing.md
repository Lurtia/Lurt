# Releasing

Lurt is published to npm as `@lurtia/lurt`, from `main`. Versions and the changelog come from the commit messages, which follow [Conventional Commits](https://www.conventionalcommits.org).

## Each release

1. Merge `dev` into `main` with a merge commit.
2. The [release workflow](../.github/workflows/release.yml) opens or updates a release pull request with the next version and its `CHANGELOG.md` entry. Only `feat`, `fix` and breaking changes call for a release.
3. CI on that pull request waits for **Approve workflows to run**, because GitHub Actions opened it. Approve it, and check the changelog.
4. Merge the release pull request. The workflow tags the version, creates the GitHub release and publishes to npm.
5. Merge `main` back into `dev`, so that `dev` has the new version and changelog.

While the version is below 1.0.0, a breaking change raises the minor version, as a feature does.

If publishing fails, fix the cause and use **Re-run failed jobs** on that run: the tag and release already exist.

## Once: the first release

The workflow does nothing until `@lurtia/lurt` is on npm, because npm can only be set up to trust it for a package that exists. So 0.1.0 is published by hand, from the `v0.1.0` tag:

```sh
git fetch --tags
git switch --detach v0.1.0
pnpm install --frozen-lockfile
npm login
npm publish   # type-checks, tests, builds and checks the package first
```

The account needs two-factor authentication and the right to publish in the `@lurtia` organisation.

## Once: GitHub

In **Settings → Actions → General → Workflow permissions**, turn on **Allow GitHub Actions to create and approve pull requests**. If it cannot be changed there, turn it on in the organisation's settings first.

## Once: npm trusted publishing

Do this when the first release pull request is open, not before: npm drops a trusted publisher that has not published successfully within 2 days.

On npmjs.com, open [the settings of the package](https://www.npmjs.com/package/@lurtia/lurt/access), find **Trusted publisher**, choose **GitHub Actions** and enter:

| Field | Value |
|---|---|
| Organization or user | `Lurtia` |
| Repository | `Lurt` |
| Workflow filename | `release.yml` |
| Environment name | leave empty |
| Allowed actions | turn on **npm publish** (new publishers may only stage) |

npm does not check these when you save them: a mistake shows only when publishing. Then merge the release pull request.

After the first release published this way, set **Settings → Publishing access** to **Require two-factor authentication and disallow tokens**.

No token is stored anywhere.

## Provenance

The repository is public, so npm attaches a [provenance statement](https://docs.npmjs.com/generating-provenance-statements) to every release the workflow publishes, with nothing to set up. It ties the package to the commit and the workflow run that built it, and needs `repository.url` in `package.json` to name this repository. 0.1.0, published by hand, has none. Do not set `provenance` in `publishConfig`: publishing by hand would then fail, since provenance can only be made in CI.
