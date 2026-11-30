import * as core from '@actions/core';
import * as github from '@actions/github';
import fs from 'node:fs';
import {candidates, changedDirs, prNumberFromRef} from './lib.js';

async function run() {
  const inputs = {
    token: core.getInput('token') || process.env.GITHUB_TOKEN,
    list: core.getInput('list') || process.env.MATRIX_LIST,
    ref: core.getInput('ref') || process.env.GITHUB_REF_NAME || '',
    repository: core.getInput('repository') || process.env.GITHUB_REPOSITORY || '',
    isSlice: (core.getInput('is_slice') || process.env.IS_SLICE) === 'true',
    filterBy: core.getInput('filter_by') || process.env.FILTER_BY || 'service',
  };

  core.info(`list: ${inputs.list}`);
  core.info(`ref: ${inputs.ref}`);
  core.info(`repository: ${inputs.repository}`);
  core.info(`filter_by: ${inputs.filterBy}`);

  if (!inputs.token) return core.setFailed('No token provided');
  if (!inputs.list) return core.setFailed('No list provided');

  const [owner, repo, ...rest] = inputs.repository.split('/');
  if (!owner || !repo || rest.length) return core.setFailed(`Invalid repository: "${inputs.repository}"`);

  const pairs = candidates(JSON.parse(await fs.promises.readFile(inputs.list, 'utf8')), inputs.filterBy, inputs.isSlice);
  const octokit = github.getOctokit(inputs.token);

  const basehead = await getBaseHead(octokit, owner, repo, inputs.ref);
  if (!basehead) {
    // First release: nothing to diff against, so everything is selected.
    core.info('No tags found in the repository, returning full list');
    core.setOutput('filtered', JSON.stringify(pairs.map(([, value]) => value)));
    return;
  }

  const {data} = await octokit.rest.repos.compareCommitsWithBasehead({owner, repo, basehead});
  // ponytail: compare returns at most 300 files; a bigger diff can miss services.
  if ((data.files?.length ?? 0) >= 300) core.warning('Diff has 300+ files; GitHub truncates the list, some changes may be missed');

  const dirs = changedDirs((data.files ?? []).map((f) => f.filename));
  core.info(`changed dirs: ${[...dirs].join(', ')}`);

  core.setOutput('filtered', JSON.stringify(pairs.filter(([name]) => dirs.has(name)).map(([, value]) => value)));
}

// Returns null when on the default branch and the repo has no tags yet.
async function getBaseHead(octokit, owner, repo, ref) {
  const {data: repoData} = await octokit.rest.repos.get({owner, repo});
  const defaultBranch = repoData.default_branch;
  const reference = await resolveRef(octokit, owner, repo, ref);

  core.info(`defaultBranch: ${defaultBranch}`);
  core.info(`reference: ${reference}`);

  if (reference !== defaultBranch) return `${defaultBranch}...${reference}`;

  // ponytail: first tag the API lists, not necessarily the newest by version or date.
  const {data: tags} = await octokit.rest.repos.listTags({owner, repo, per_page: 1});
  if (tags.length === 0) return null;

  core.info(`lastTag: ${tags[0].name}`);
  return `${tags[0].name}...${defaultBranch}`;
}

// Pull request refs ("123/merge") resolve to the PR head SHA.
async function resolveRef(octokit, owner, repo, ref) {
  const prNumber = prNumberFromRef(ref);
  if (prNumber === null) return ref;

  const {data} = await octokit.rest.pulls.get({owner, repo, pull_number: prNumber});
  return data.head.sha;
}

run().catch((error) => core.setFailed(`Action failed: ${error.message}`));
