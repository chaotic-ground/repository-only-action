'use strict';

// A shell case pattern, where * also crosses slashes, as a regular expression over the whole path.
function toRegExp(pattern) {
  const body = pattern
    .split('')
    .map((c) => (c === '*' ? '.*' : c === '?' ? '.' : c.replace(/[.+^${}()|[\]\\/]/g, '\\$&')))
    .join('');
  return new RegExp(`^${body}$`);
}

function parsePatterns(text) {
  return (text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map(toRegExp);
}

// The type is what comes before the first "(", "!" or ":", as in "fix(build):" or "feat!:".
// A title too malformed to have one is for a title linter to complain about.
function typeOf(title) {
  return title.split(/[(!:]/)[0].replace(/\s/g, '').toLowerCase();
}

module.exports = async ({ github, context, core, patterns }) => {
  const name = context.repo.repo;
  const pr = context.payload.pull_request;
  if (!pr) {
    core.info(`${name}: not a pull request; nothing to check.`);
    return;
  }

  const repositoryOnly = parsePatterns(patterns);
  if (repositoryOnly.length === 0) {
    core.setFailed(`${name}: the paths input is empty.`);
    return;
  }

  const type = typeOf(pr.title);
  if (type !== 'feat' && type !== 'fix') {
    core.info(`${name}: '${type}' neither bumps the version nor reaches the changelog; nothing to check.`);
    return;
  }

  const files = await github.paginate(github.rest.pulls.listFiles, {
    ...context.repo,
    pull_number: pr.number,
  });
  if (files.length === 0) {
    core.info(`${name}: this pull request touches no files; nothing to check.`);
    return;
  }

  const own = files.find(({ filename }) => !repositoryOnly.some((re) => re.test(filename)));
  if (own) {
    core.info(`${name}: '${own.filename}' is ${name}'s own; '${type}' is fine here.`);
    return;
  }

  core.setFailed(
    `${name}: this pull request changes the repository and not ${name}, so it cannot be '${type}'. ` +
      `A '${type}' title becomes the squash commit's subject, which release-please reads: the change ` +
      `would be listed in the changelog and would move ${name}'s version, and neither is true of it. ` +
      `Use 'docs:', 'ci:' or 'chore:'.`,
  );
};

module.exports.toRegExp = toRegExp;
module.exports.typeOf = typeOf;
