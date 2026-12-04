
# How to Contribute as an External Contributor

🎉 First off, thanks for taking the time to contribute! 🎉

We're so thankful you're considering contributing to an [open source project of the U.S. government](https://code.gov/)! If you're unsure about anything, just ask -- or submit the issue or pull request anyway. The worst that can happen is you'll be politely asked to change something. We appreciate all friendly contributions.

We encourage you to read this project's CONTRIBUTING-EXTERNAL policy (you are here), its [LICENSE](LICENSE.md), and its [README](README.md).


## How Can I Contribute?

There are a number of ways to contribute to this project.

### Report a Bug

If you think you have found a bug in the code or static site, [search our issues list](https://github.com/HHS/simpler-grants-gov/issues) on GitHub for any similar bugs. If you find a similar bug, please update that issue with your details.

If you do not find your bug in our issues list, file a bug report. When reporting the bug, please follow these guidelines:

- **Please use the [Bug Report](https://github.com/HHS/simpler-grants-gov/issues/new?assignees=octocat&labels=bug&projects=&template=bug_report.yml&title=%5BBug%5D%3A+) issue template** This is populated with information and questions that will help grants.gov developers resolve the issue with the right information
- **Use a clear and descriptive issue title** for the issue to identify the problem.
- **Describe the exact steps to reproduce the problem** in as much detail as possible. For example, start by explaining how you got to the page where you encountered the bug and what you were attempting to do when the bug occurred.
- **Describe the behavior you observed after following the steps** and point out what exactly is the problem with that behavior.
- **Explain which behavior you expected to see instead and why.**
- **Include screenshots and animated GIFs** if possible, which show you following the described steps and clearly demonstrate the problem.
- **If the problem wasn't triggered by a specific action**, describe what you were doing before the problem happened.

### Suggest an Enhancement

If you don't have specific language or code to submit but would like to suggest a change, request a feature, or have something addressed, you can open an issue in this repository.

Please open an issue of type [Feature request](https://github.com/HHS/simpler-grants-gov/issues/new?assignees=octocat&labels=enhancement&projects=&template=feature_request.yml&title=%5BFeature+Request%5D%3A+):

In this issue, please describe the use case for the feature you would like to see -, what you need, why you need it, and how it should work. Team members will respond to the Feature request as soon as possible. Often, Feature request suggestions undergo a collaborative discussion with the community to help refine the need for the feature and how it can be implemented.

## Code Contributions

The following guidelines are for code contributions. Please see [DEVELOPMENT.md](./DEVELOPMENT.md) for more information about the software development lifecycle on the project.

### Getting Started

This project is monorepo with several apps. Please see the [api](./api/README.md) and [frontend](./frontend/README.md) READMEs for information on spinning up those projects locally. Also see the project [documentation](./documentation) for more info.

### Workflow and Branching

This project follows [trunk-based development](./DEVELOPMENT.md#branching-model), so all contributions are directed toward the `main` branch.

1.  Fork the project
1.  Check out the `main` branch
1.  Create a feature branch using [the naming convention mentioned here](./DEVELOPMENT.md#branch-naming-convention)
1.  Write code and tests for your change
1.  From your branch, make a pull request against `hhs/simpler-grants-gov/main` using [the naming convention mentioned here](./DEVELOPMENT.md#pull-request-title)
1.  Work with repo maintainers to get your change reviewed
1.  Wait for your change to be pulled into `hhs/simpler-grants-gov/main`

You don't have to enable GitHub Actions on your fork. But if you do for some reason, running the [Fork - Disable Unneeded Actions](.github/workflows/fork-disable-unneeded-actions.yml) action will disabled the scheduled jobs that will regularly run, and fail, on your fork: 

### Testing, Coding Style and Linters

Each application has its own testing and linters. Every commit is tested to adhere to tests and the linting guidelines. It is recommended to run tests and linters locally before committing.

### Issues

External contributors should use the _Bug Report_ or _Feature Request_ [issue templates](https://github.com/HHS/simpler-grants-gov/issues/new/choose).

### Pull Requests

Pull requests should follow the conventions in [DEVELOPMENT.md](./DEVELOPMENT.md) with the following changes:

1. Pull requests should be titled with `[Issue N] Description`. However if there is no issue, use `[External] Description` format.
1. External contributors can't merge their own PRs, so an internal team member will pull in after changes are satisfactory.

### Review Assignment

This repository uses a hybrid review assignment model powered by a GitHub Action rather than the traditional CODEOWNERS file.

**For external contributors (community/fork PRs):**
When you open a pull request from a fork, we request that you tag one or all of our designated maintainers to review your PR prior to us merging it.

Current designated maintainers:

- @btabaska
- @mdragon
- @serverless-mom

### Paid contributions
The Simpler Grants team is excited to offer bounties on key issues. Full terms of service are available in the [paid contributor program Terms of Service](/documentation/bounties/paid-contributor-TOS.md). Some key facts:

* Only US citizens 18 or over can collect bounties. You must not be a current or former employee of Nava PBC, HHS, and must meet other eligibility requirements documented in the [terms of service](/documentation/bounties/paid-contributor-TOS.md).
* Bounties are available on issues identified by the Simpler Grants team as being ready for community contributions
* Bounties are size medium (several hours' work) or larger issues
* Quality expectations for pull requests on bounty issues are high, including the documentation of the pull request. Please follow carefully the standards of PR documentation above.
* While it's fine to use AI tools to work on issues, bounty issues are of a size and complexity that make it unlikely you'll be able to collect a bounty on a PR wholly generated by AI tools. 
* All submissions for bounties MUST include manual test steps, and screenshots of a completed fix.

> :information_source: The paid contributor program was initiated in mid-2026 and refinements to the process are ongoing. Many of the review steps are still currently manual and we appreciate your patience as we review your contributions.

To get started, [see a list of all open bounties.](https://github.com/HHS/simpler-grants-gov/issues?q=state%3Aopen%20label%3A%22status%3A%20open%20bounty%22)

## Non-Technical Contributions

### Documentation

To contribute to documentation you find in this repository, feel free to use the GitHub user interface to submit a pull request for your changes. Find more information about using the GitHub user interface for PRs here.

### Contribute to community discussions

👉 Join or visit our [forum](https://forum.simpler.grants.gov/).

👉 Visit our [wiki](https://wiki.simpler.grants.gov/).

📧 Reach out for support directly using [simpler@grants.gov](mailto:simpler@grants.gov)

### Sharing your story

Sharing how you or your organization have used the Simpler Grants project is an important way for us to raise awareness about the project and its impact. Please tell us your story by [sending us an email at `simpler-grants-gov@hhs.gov`](mailto:simpler-grants-gov@hhs.gov).

## Community Members
The following members of the Simpler Grants community have made significant open source contributions.

* Richard [@RichardGabelman](https://github.com/RichardGabelman), working on frontend issues [large](https://github.com/HHS/simpler-grants-gov/pull/11977) and [small](https://github.com/HHS/simpler-grants-gov/pull/12176).
* Jack [@jackvansickle1](https://github.com/jackvansickle1), who created the features needed for testing email functionality locally, including the [follow-through to work through developer feedback to get these features merged](https://github.com/HHS/simpler-grants-gov/pull/11516).
* Sayed ([@MozamilS](https://github.com/MozamilS)) for work on display filters, including multiple review cycles with our team,  
* Matt ([@mvanhorn](https://github.com/mvanhorn)) for identifying a UI issue and updating testing to go with the update,  
* Arpit ( [Arpitjain099](https://github.com/arpitjain099) ) for contributions to a significant bug fix to [redirect grantor opportunities when a search returns empty data due to query page number parameters](https://github.com/HHS/simpler-grants-gov/pull/10980)

## Policies

### Open Source Policy

We adhere to the [HHS Open Source Policy](https://github.com/CMSGov/cms-open-source-policy). If you have any questions, just [shoot us an email](<mailto:simpler@grants.gov?subject=Question About Open Source Policy>).

### Security and Responsible Disclosure Policy

The Department of Health and Human Services is committed to ensuring the security of the American public by protecting their information from
unwarranted disclosure. We want security researchers to feel comfortable reporting vulnerabilities they have discovered so we can fix them and keep our users safe. We developed our disclosure policy to reflect our values and uphold our sense of responsibility to security researchers who share their expertise with us in good faith.

_Submit a vulnerability:_ Unfortunately, we cannot accept secure submissions via email or via GitHub Issues. Please use our website to submit vulnerabilities at [https://hhs.responsibledisclosure.com](https://hhs.responsibledisclosure.com). HHS maintains an acknowledgements page to recognize your efforts on behalf of the American public, but you are also welcome to submit anonymously.

Review the HHS Disclosure Policy and websites in scope:
[https://www.hhs.gov/vulnerability-disclosure-policy/index.html](https://www.hhs.gov/vulnerability-disclosure-policy/index.html).

This policy describes _what systems and types of research_ are covered under this policy, _how to send_ us vulnerability reports, and _how long_ we ask security researchers to wait before publicly disclosing vulnerabilities.

If you have other cybersecurity related questions, please contact us at [csirc@hhs.gov](mailto:csirc@hhs.gov).

## Public domain

This project is in the public domain within the United States, and copyright and related rights in the work worldwide are waived through the [CC0 1.0 Universal public domain dedication](https://creativecommons.org/publicdomain/zero/1.0/).

All contributions to this project will be released under the CC0 dedication. By submitting a pull request or issue, you are agreeing to comply with this waiver of copyright interest.
