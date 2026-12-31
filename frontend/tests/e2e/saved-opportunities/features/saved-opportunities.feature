Feature: Saved Opportunities Page
  As a user
  I want to access my saved opportunities
  So that I can quickly revisit opportunities I'm interested in

  Background:
    Given the user navigates to the Simpler Grants Gov

  Scenario: Unauthenticated user accessing Saved Opportunities via direct URL
    Given the user is not logged in
    When the user navigates directly to the "/saved-opportunities" URL
    Then the page should display an alert heading with text "Not signed in"

  Scenario Outline: Logged-in user can access Saved Opportunities from the navigation menu
    Given the user is logged in
    And the viewport is set to "<viewport>"
    And the user opens the navigation menu if on mobile
    When the user clicks the "Workspace" dropdown button
    And the user clicks the "Saved opportunities" item in the Workspace dropdown
    Then the URL should contain "/saved-opportunities"
    And the page title should be "Saved opportunities | Simpler.Grants.gov"

    Examples:
      | viewport |
      | desktop  |
      | mobile   |

  Scenario: Empty state when no saved opportunities exist
    Given the user is logged in
    And the user has no saved opportunities
    When the user navigates directly to the "/saved-opportunities" URL
    Then the page title should be "Saved opportunities | Simpler.Grants.gov"
    And the page should display the "Saved opportunities" heading
    And the page should display the empty state message explaining how to save an opportunity
    And the page should display a "Start a new search" button linking to "/search"
    And no saved opportunity list items should be displayed
    And no error should be displayed

  Scenario: Saved items show expected tags
    Given the user is logged in
    And the user has saved the opportunity "TEST-APPLY-ORG-IND-OT01"
    When the user navigates directly to the "/saved-opportunities" URL
    Then each saved opportunity list item should display a "Shared with:" tag list with at least one tag
    And the saved opportunity should display an "Individual" tag with the text "Saved by you"
    And the saved opportunity should display a "Closing:" status tag with a date
    And the saved opportunity should display a "Posted:" date

  Scenario: Organization saved opportunities displayed in list
    Given the user is logged in as an organization user
    And the user's organization has saved the opportunity "TEST-APPLY-ORG-OT01"
    When the user navigates directly to the "/saved-opportunities" URL
    Then no error should be displayed
    And the organization saved opportunity should be listed
    And the opportunity should display the organization name as a "Shared with:" tag with the text "Saved by <organization name>"
    And the opportunity should not display an "Individual" tag
    When the user filters the list by "Individual"
    Then the organization saved opportunity should not be listed
    When the user filters the list by their organization
    Then the organization saved opportunity should be listed with the organization tag
    When the user clicks the opportunity title link
    Then the URL should navigate to the opportunity detail page
    And the detail page should display the opportunity without errors
