# matrix-filter-release

Keeps only the services whose top-level directory changed. Use the output as a job matrix in a monorepo.

What it compares:

- On the default branch: the latest tag against the default branch. With no tags yet, every service is returned.
- On other branches and pull requests: the default branch against the ref.

## Usage

```yaml
- id: changed
  uses: coquer/matrix-filter-release@v1.3.0
  with:
    list: ./matrix.json

# later: strategy.matrix.include: ${{ fromJSON(steps.changed.outputs.filtered) }}
```

`matrix.json`, where each `service` is a top-level directory:

```json
[{ "service": "organization", "type": "go" }]
```

Slice mode (`is_slice: true`, `filter_by: services`) reads names from an array or object keys instead, and outputs the names:

```json
{ "services": { "app": {}, "resources": {} } }
```

## Inputs

| Name | Default | Description |
|------|---------|-------------|
| `list` | required | Path to the JSON list file |
| `filter_by` | `service` | Field (dot path allowed) matched against changed directories |
| `is_slice` | `false` | Use slice mode |
| `ref` | `GITHUB_REF_NAME` | Branch or PR ref to compare |
| `repository` | current repo | `owner/repo` |
| `token` | `github.token` | Token for the GitHub API |

## Output

`filtered`: JSON array of the matching items (or names in slice mode).

## Development

```sh
npm ci
npm test         # lint + unit tests
npm run package  # build dist/
```

Pushes to `master` rebuild and commit `dist/` automatically.
