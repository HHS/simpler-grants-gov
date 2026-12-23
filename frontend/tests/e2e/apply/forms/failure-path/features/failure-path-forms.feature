
# Shared failure path feature for all grant application forms
# Each form-specific failure spec file references this feature file.

Feature: Apply - Application Form Failure Path

	Background:
		Given the user is able to login with all roles needed
		And the system is available

	Scenario Outline: Application form completion failure path - <scenario slug>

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
		And the user clicks on a form link
		Then the form opens

		# ---- Trigger failure path save ---
		When the user attempts to save with <failure condition>

		# ---- Validate error state ---
		Then required field validation errors are shown on the form
		When the user navigates back to the application landing page
		Then under the <form name> form the status shows "Some issues found. Check your entries."

		Examples:
			| scenario slug                        | form name                                   | failure condition                                 |
			| afri-project-type                    | AFRI Project Type                           | required fields left empty                        |
			| budget-narrative-attachment          | Budget Narrative Attachment                 | no file uploaded for required attachment fields   |
			| cd511                                | CD511                                       | required fields left empty                        |
			| ed-sf424-supplement                  | ED SF424 Supplement (Generated)             | required fields left empty                        |
			| epa-keycontacts                      | EPA Key Contacts                            | partial data entered with required fields missing |
			| epa4700-4                            | EPA Form 4700-4                             | required fields left empty                        |
			| grantsgov-lobbying                   | Grants.gov Lobbying                         | required fields left empty                        |
			| key-contacts                         | Key Contacts                                | required fields left empty                        |
			| nasa-pi-and-aor                      | NASA PI and AOR                             | required fields left empty                        |
			| neh-institutional-profile            | NEH Institutional Profile (Generated)       | required fields left empty                        |
			| neh-state-councils-cover-sheet       | Supplementary Cover Sheet for NEH State Councils (Generated) | required fields left empty                        |
			| nifa-supplemental-information        | NIFA Supplemental Information (Generated)   | required fields left empty                        |
			| nsf-cover-page                       | NSF Cover Page (Generated)                  | required fields left empty                        |
			| other-narrative-attachment           | Other Narrative Attachments                 | no file uploaded for required attachment fields   |
			| phs-assignment-request               | PHS Assignment Request Form                 | required fields left empty                        |
			| phs-research-plan                    | PHS 398 Research Plan                       | Research Strategy attachment missing              |
			| phs-research-training | PHS 398 Research Training Program Plan | required fields left empty |
			| phs-career-development | PHS 398 Career Development Award Supplemental Form | required fields left empty |
			| project-abstract-summary             | Project Abstract Summary                    | required fields left empty                        |
			| project-abstract                     | Project Abstract                            | required fields left empty                        |
			| project-narrative-attachment         | Project Narrative Attachment                | no file uploaded for required attachment fields   |
			| project-performance-site-location    | Project/Performance Site Location(s)        | required fields left empty                        |
			| senior-key-person                    | Senior/Key Person Profile                   | required fields left empty                        |
			| sf424                                | Application for Federal Assistance (SF-424) | required fields left empty                        |
			| sf424-individual                     | SF-424 Individual                           | required fields left empty                        |
			| labor-standards                      | Assurances as to Labor Standards            | required fields left empty                        |
			| fra-f-30                             | FRA F 30                                    | required fields left empty                        |
			| sf424-mandatory                      | SF424 Mandatory Form                        | required fields left empty                        |
			| sf424b-r-r                           | SF-424B (R&R) (Generated)                   | required fields left empty                        |
			| sf424b-mandatory                     | SF-424B Mandatory (Generated)               | required fields left empty                        |
			| sf424b-individual                    | SF-424B Individual (Generated)              | required fields left empty                        |
			| sf424d-mandatory                     | SF-424D Mandatory (Generated)               | required fields left empty                        |
			| sf424-r-r                            | SF-424 (R&R)                                | required fields left empty                        |
			| sf424-r-r-multi-project-cover        | SF-424 R&R Multi-Project Cover              | required fields left empty                        |
			| sf424a                               | SF-424A                                     | required fields left empty                        |
			| sf424b                               | SF-424B                                     | required fields left empty                        |
			| sf424d                               | SF-424D                                     | required fields left empty                        |
			| sf424short                           | SF-424 Short                                | required fields left empty                        |
			| sflll                                | SF-LLL                                      | required fields left empty                        |
			| rr-personal-data | Research & Related Personal Data | required fields left empty |
			| rr-other-project-information | Research And Related Other Project Information | required fields left empty |
			| sbir-sttr-information | SBIR/STTR Information | required fields left empty |
			| nasa-other-project-information | NASA Other Project Information | required fields left empty |
			| suppcoversheet-neh-grantsprogram     | Supplementary Cover Sheet                   | required fields left empty                        |

	# Expected failure path form status on the application landing page:
	# "incomplete" -> displays "Some issues found. Check your entries."

	Scenario Outline: Empty optional Attachments form saves as complete
		Given an applicant opens the <variant> Attachments form
		When the applicant saves without uploading any files
		Then the form and the application page show the form as complete

		Examples:
			| variant     |
			| handwritten |
			| generated   |
