# @featureArea Apply
# @specFile e2e/apply/submission/specs/collaborator-submission.spec.ts
# @debugNote Runs locally only. Uses the org-member test user, a Collaborator
#   with access to all of the organization's applications.

Feature: Apply - Collaborator submission
  As a Collaborator in an organization
  I want to start, edit, and submit an application
  So that I can apply on behalf of the organization

  Scenario: Collaborator can start, edit, and submit an application
    Given the user is logged in as a Collaborator
    When the user starts an application for their organization
    And the user completes the required form
    And the user chooses not to include the conditional form
    And the user submits the application
    Then the application is submitted successfully
