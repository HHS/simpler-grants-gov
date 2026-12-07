# Shared happy path feature for the grant application forms.
# Each form-specific spec file references this feature file.
 
Feature: Apply - Application Form Happy Path
 
  Background:
    Given the user is able to login with all roles needed
    And the system is available
 
  Scenario: Application form completion happy path - <form name>

    # --- Login ---
    Given the user is logged in

    # --- Navigate to Opportunity page ---
    And the user launches the URL for an opportunity with an open competition

    # --- Starting a new Application ---
    When the user clicks "Start Application" in the opportunity page
    Then the "Start a new application" modal opens
    When the <user type> selects <who is applying> in the "Who's applying" dropdown
    And the user enters the application name
    And the user clicks "Create Application"
    Then a new application is created
    
    # ---- Application Landing page validation ---
    And the Application landing page loads with the <form name> form link visible

    # ---- Completing Form ---
    When the user clicks on a form link
    Then the form opens
    And the user fills out the <form name> form with valid test data

    # ---- Saving the Form ---
    And the user clicks Save

    # ---- Form status validation ---   
    Then the form returns the message "Form was saved No errors were detected"
    When the user navigates back to the application landing page
    Then under the <form name> form the status shows "No issues detected"
    
    Examples:
      | user type    | who is applying            |
      | Organization | Organization A             |
      | Individual   | As an individual (myself)  |
      
    Examples:
      | form name                          |
      | SF424                              |
      | SF424A                             |
      | SF424B                             |
      | SF424D                             |
      | SF-LLL                             |
      | CD511                              |
      | EPA Form 4700-4                    |
      | EPA Key Contacts                   |
      | Grants.gov Lobbying                |
      | Project Abstract                   |
      | Project Abstract Summary           |
      | Project Narrative Attachments      |
      | Other Narrative Attachments        |
      | Budget Narrative Attachment        |
      | Supplemental Cover Sheet NEH       |
      | PHS 398 Research Plan              |
      | PHS 398 Research Training Program Plan |
      | PHS 398 Career Development Award Supplemental Form |
      | Research & Related Personal Data |
      | Research And Related Other Project Information |
      | SBIR/STTR Information |
      | NASA Other Project Information |
      | Attachments                        |
      | SF-424 Individual (Generated)      |
      | Assurances as to Labor Standards (Generated) |
      | FRA F 30 (Generated)               |
      | SF-424 Short                       |
      | SF424 Mandatory (Generated)        |
      | SF-424B (R&R) (Generated)          |
      | SF-424B Mandatory (Generated)      |
      | SF-424B Individual (Generated)     |
      | SF-424D Mandatory (Generated)      |
      | SF-424 (R&R) (Generated)           |
      | SF-424 R&R Multi-Project Cover (Generated)|
      | AFRI Project Type (Generated)      |
      | PHS Assignment Request Form (Generated)|
      | Supplementary Cover Sheet for NEH State Councils (Generated)|
      | NIFA Supplemental Information (Generated)|
      | NSF Cover Page (Generated)         |
      | NEH Institutional Profile (Generated)|
      | ED SF424 Supplement (Generated)    |
 
  # Expected happy path form status on the application landing page:
  # "complete"   -> displays "No issues detected"
 