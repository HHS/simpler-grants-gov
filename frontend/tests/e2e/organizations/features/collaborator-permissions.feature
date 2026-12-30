# @featureArea Organizations
# @specFile e2e/organizations/specs/collaborator-permissions.spec.ts
# @debugNote Runs locally and on staging. Locally, each worker uses its own
#   Collaborator from the pool in api/tests/lib/seed_e2e.py. On staging it uses
#   the dedicated orgCollaboratorPermissions user. Each test sets that
#   Collaborator's starting permissions through the API and resets them to the
#   defaults (all applications, not External) afterwards. Applications are started
#   on E2E-SF424B-ORG-IND-01 and are not deleted.

Feature: Manage a Collaborator's permissions
  As an organization admin
  I want to control which applications a Collaborator can access and label them External
  So that people only see the work they are meant to see

  Background:
    Given an organization admin and a Collaborator in the same organization are logged in

  Scenario: Collaborator with one selected application cannot open another
    Given the organization has two applications
    When the admin limits the Collaborator's access to the first application
    Then the Collaborator can open the first application
    And the Collaborator cannot open the second application

  Scenario: Changing from all applications to selected applications removes access
    Given the Collaborator has access to all applications and can open two of them
    When the admin limits the Collaborator's access to the first application
    Then the Collaborator can still open the first application
    And the Collaborator can no longer open the second application

  Scenario: Admin removes access to a previously selected application
    Given the Collaborator has access to two selected applications and can open both
    When the admin deselects the second application
    Then the Collaborator can still open the first application
    And the Collaborator can no longer open the second application

  Scenario: Marking a Collaborator External shows the label on both rosters
    Given the Collaborator is not marked External
    When the admin marks the Collaborator External
    Then the Active Users Roster and the Organization Roster show the External label

  Scenario: Removing the External designation removes the label from both rosters
    Given the Collaborator is marked External
    When the admin removes the External designation
    Then neither the Active Users Roster nor the Organization Roster shows the External label
