# @featureArea Organizations
# @specFile e2e/organizations/specs/collaborator-page-access.spec.ts
# @debugNote Runs locally and on staging, turning the enableExternalCollaborators
#   flag on with the _ff query parameter. Uses the orgCollaborator test user, a
#   Collaborator without MANAGE_ORG_MEMBERS.

Feature: Collaborator access to organization pages
  As a Collaborator
  I want to view my organization's roster without seeing user management pages
  So that only admins can manage members

  Background:
    Given the user is logged in as a Collaborator without the MANAGE_ORG_MEMBERS privilege

  Scenario: Collaborator can view the Organization Roster
    When the user navigates to their organization's detail page
    Then the Organization Roster is shown
    And the Manage Users link is not shown

  Scenario: Collaborator cannot access the Active Users Roster
    When the user navigates to their organization's Manage Users page
    Then the unauthorized message is shown
    And the Active Users Roster is not shown

  Scenario: Collaborator cannot access the Manage Permissions page
    When the user navigates to a member's Manage Permissions page
    Then the unauthorized message is shown
    And the permissions form is not shown
