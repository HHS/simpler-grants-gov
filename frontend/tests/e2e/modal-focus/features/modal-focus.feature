Feature: Modal focus management
  As a keyboard or screen reader user
  I want modals to open, behave, and close predictably
  So that I can complete or back out of an action without losing my place

  Scenario: Authentication dialog
    Given I am not signed in
    When I open the sign in dialog from an opportunity's save button with the keyboard
    Then focus is on the sign in link
    And Tab and Shift+Tab keep focus inside the dialog
    When I press Escape
    Then the dialog closes and focus returns to the save button

  Scenario: Form dialog
    Given I am signed in on the search page
    When I open the save search dialog with the keyboard
    Then focus is on the name field
    When I press Escape
    Then the dialog closes and focus returns to the save search button

  Scenario: Destructive confirmation dialog
    Given I am signed in and have a saved search
    When I open its delete dialog with the keyboard
    Then focus is on Cancel
    And Tab and Shift+Tab keep focus inside the dialog
    When I press Enter on Cancel
    Then the dialog closes, focus returns to the delete button, and the saved search is kept
    When I reopen the dialog and confirm the delete
    Then while the delete is pending the delete button keeps focus and is marked busy
    And the pending status is announced
    And the dialog cannot be dismissed and the delete is not sent twice
    When the delete finishes
    Then the dialog shows that the query was deleted
